# Architecture

[← Back to README](../README.md)

## Components

```mermaid
flowchart TB
    subgraph Client
        UI[Next.js dashboard<br/>Vercel]
        APP[Any developer app]
    end
    subgraph API[RightPick API · FastAPI on Render]
        EP[/v1/recommend/]
        E1[Evaluator 1<br/>task_analyst.py]
        FIT[Fit check<br/>fit.py]
        E2[Evaluator 2<br/>recommender.py]
        RUN[Evaluator runner<br/>retry · fallback · JSON validation · cost]
        REG[(models.json<br/>registry)]
    end
    subgraph Providers
        GROQ[Groq<br/>GPT-OSS 120B / 20B]
        GEM[Google Gemini<br/>Hydrogen / Flash-Lite]
    end
    DB[(Supabase<br/>routing_logs)]

    UI --> EP
    APP --> EP
    EP --> E1 --> FIT --> E2
    E1 & E2 --> RUN
    RUN --> GROQ
    RUN -. fallback .-> GEM
    FIT --- REG
    E2 --- REG
    EP --> DB
```

## Request lifecycle (`POST /v1/recommend`)

```mermaid
sequenceDiagram
    participant C as Client
    participant A as API
    participant E1 as Evaluator 1 (AI)
    participant F as Fit check (code)
    participant E2 as Evaluator 2 (AI)
    participant S as Supabase

    C->>A: task, allowed_models?, max_cost_usd?
    A->>A: validate selection (unknown models → 422, before any AI call)
    A->>E1: task + rubric + scale reference
    E1-->>A: domain, subtasks, 6 ratings, score, explanation (JSON)
    A->>A: normalise, recompute score with the formula, flag mismatch > 10
    A->>F: ratings vs every model's capabilities
    F-->>A: meets/shortfalls per model, cheapest model meeting all ratings
    A->>E2: assessment + task + catalogue with fit check
    E2-->>A: best model, 2 alternatives, reasoning (JSON)
    A->>A: safety check (invented or too-weak pick → replaced, labelled)
    A->>S: log (task, score, models, costs)
    A-->>C: recommendation + both evaluations + costs
```

## Evaluators

| Role | Model chain (primary → fallbacks) |
|---|---|
| Evaluator 1 — Task Analyst | GPT-OSS 120B (Groq) → Gemini 4 Hydrogen → Gemini 3.5 Flash-Lite |
| Evaluator 2 — Model Selector | GPT-OSS 20B (Groq) → Gemini 3.5 Flash-Lite → GPT-OSS 120B (Groq) |

`evaluator_runner.py` handles each evaluator call:

1. Skips models whose provider key is missing.
2. Calls the model with JSON output requested. Rate-limit / overload responses (429, 5xx) are retried once on the same
   model if the provider asks for a short wait (≤ 8 s); longer waits fail over immediately.
3. Validates the JSON. Malformed output is retried once; then the next model in the chain is tried.
4. Counts every attempt's tokens in the cost, including failed ones.
5. Returns which model actually ran and every failed attempt, so the UI can show fallbacks honestly.

Google's free Gemini tier was over its limits during the build, so both chains start on Groq. The two evaluators use
**different Groq models**, so they do not share a per-model rate limit.

## Decision responsibilities

| Concern | Decided by | Why |
|---|---|---|
| How hard is the task? | Evaluator 1 (AI) | Only a model can judge that a one-line proof is hard |
| Score arithmetic | Code | Reproducible and explainable |
| Which models can meet the ratings? | Code (fit check) | Deterministic; given to Evaluator 2 as information |
| Which model to recommend | **Evaluator 2 (AI)** | Judgement about the specific task |
| Blocking invented / too-weak picks | Code (safety check) | Never recommend a model that does not exist or cannot do the job |

## Failure handling

| Situation | Behaviour | HTTP |
|---|---|---|
| Unknown models in `allowed_models` | Rejected before any AI call | 422 |
| Evaluator primary rate-limited / down | Retry or fall back; shown as "fallback model" | 200 |
| All models of an evaluator fail | Error with every attempt listed | 503 |
| Evaluator 2 names a model not offered | Fit check's choice shown, labelled | 200 |
| Evaluator 2 picks a model too weak | Cheapest capable model recommended, labelled | 200 |
| No model meets every rating | Closest fit recommended, shortfall shown | 200 |
| Unexpected server error | JSON error with CORS headers (readable by the dashboard) | 500 |

## Data stored (Supabase `routing_logs`)

Task text (first 2,000 characters), complexity score, domain, both evaluator models, recommended model, estimated
tokens, evaluator costs (billed and list) and the estimated baseline cost. Row-level security is enabled; only the
backend's service key can read or write. Logging is optional — the API works without Supabase.

## Phase 2 path

`/v1/route` already implements execution: the same decision, then `executor.py` runs the task on the chosen model
(runner-up on failure) and reports provider-measured tokens and cost. It needs the chosen provider's API key and is
not used by the dashboard in the MVP.
