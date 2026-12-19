<div align="center">

# RightPick

**Every task deserves the right AI model — not the most expensive one.**

RightPick is an intelligent AI model-selection layer. Two AI evaluators analyse a task, score its real
complexity, and recommend the most cost-efficient model that can do it well — plus two suitable alternatives —
from a verified catalogue of 15 models across Anthropic, OpenAI, Google and Groq.

[**Live demo**](https://rightpick-hackathon.vercel.app) ·
[**API docs (Swagger)**](https://rightpick-api-kz0t.onrender.com/docs) ·
[Architecture](docs/ARCHITECTURE.md) ·
[Scoring method](docs/SCORING.md) ·
[API reference](docs/API.md) ·
[Deployment](docs/DEPLOYMENT.md)

</div>

> The API runs on Render's free plan and sleeps when idle. The first request after a pause can take ~50 seconds.

---

## Contents

1. [The problem](#1-the-problem)
2. [The solution](#2-the-solution)
3. [How it works](#3-how-it-works)
4. [How complexity is scored](#4-how-complexity-is-scored)
5. [How the model is chosen](#5-how-the-model-is-chosen)
6. [Model catalogue](#6-model-catalogue)
7. [API](#7-api)
8. [Tech stack & repository layout](#8-tech-stack--repository-layout)
9. [Run locally](#9-run-locally)
10. [Tests](#10-tests)
11. [Honest limitations](#11-honest-limitations)
12. [Roadmap: Phase 2](#12-roadmap-phase-2)

---

## 1. The problem

Teams send every request to one powerful, expensive model — a sentiment label, a short summary and a formal
proof all go to the same frontier model. In our catalogue, output prices range from **$0.30 to $40 per million
tokens**, a gap of more than 100×. Using the strongest model for everything wastes money; using a model that is too
weak produces wrong answers that must be redone, which also wastes money.

## 2. The solution

RightPick sits between an application and the model providers. Before calling a model, the app sends the task to
RightPick and gets back:

- a **complexity score (0–100)** with a factor-by-factor explanation,
- the **recommended model** — strong enough for the task, not stronger than needed,
- **two suitable alternatives**, preferably from other providers,
- the **reasoning** behind the choice and the **estimated cost** compared to a baseline.

Users can let RightPick choose from the **whole catalogue (open mode)** or **only from the models they already have**.
Recommending a model needs **no API key for that model** — only the two evaluators call an AI provider.

## 3. How it works

```mermaid
flowchart LR
    A[Developer app / dashboard] -->|POST /v1/recommend| B[Evaluator 1<br/>Task Analyst]
    B -->|6 factor ratings<br/>+ complexity score| C[Fit check<br/>code, deterministic]
    C -->|which models meet<br/>every rating| D[Evaluator 2<br/>Model Selector]
    D -->|best model<br/>+ 2 alternatives| E[Safety check<br/>code]
    E --> F[Recommendation<br/>score · models · reasoning · cost estimate]
    F --> A
    F -.->|logged| G[(Supabase)]
```

| Step | Who | What happens |
|---|---|---|
| 1 | **Evaluator 1 — Task Analyst** (AI) | Understands the task, picks its domain, splits compound tasks into subtasks, rates six complexity factors 0–10 and gives a 0–100 score. Never performs the task. |
| 2 | **Fit check** (code) | Compares Evaluator 1's ratings with every model's capability ratings, lists shortfalls, and identifies the cheapest model that meets every rating. |
| 3 | **Evaluator 2 — Model Selector** (AI) | Reads the assessment, the task and the fit check, then **makes its own choice**: best model plus two alternatives, with reasons. |
| 4 | **Safety check** (code) | Steps in only if the pick does not exist or is too weak for the task while a capable model is available — and labels the change. |
| 5 | **Response** | Recommendation, all reasoning, the evaluators' own cost, and the estimated cost of running the task vs. a baseline. |

**Evaluator models** (primary → fallbacks). Two different providers/families reduce dependence on one model:

| Role | Model chain |
|---|---|
| Evaluator 1 — Task Analyst | GPT-OSS 120B (Groq) → Gemini 4 Hydrogen → Gemini 3.5 Flash-Lite |
| Evaluator 2 — Model Selector | GPT-OSS 20B (Groq) → Gemini 3.5 Flash-Lite → GPT-OSS 120B (Groq) |

Google's free Gemini tier was over its limits during the hackathon, so both evaluators currently start on Groq
(two different models with separate rate limits). Each evaluator retries once on rate-limit / overload errors and
then falls back to the next model. Every result shows which model actually ran.

## 4. How complexity is scored

Complexity comes from **what a task demands — never from its length**. Word count, prompt length and character
count are not inputs anywhere (a test enforces this). A one-line proof can score far higher than a long text to
reformat.

Evaluator 1 rates six factors on a fixed, anchored rubric:

| Factor | 0–2 | 9–10 |
|---|---|---|
| Reasoning depth | lookup / reformat | novel proofs, hard algorithms |
| Domain expertise | common knowledge | research-level |
| Accuracy criticality | rough is fine | zero tolerance |
| Multi-step dependency | single action | extensive interdependent planning |
| Output complexity | one word | system / codebase scale |
| Context dependency | self-contained | cross-references very large material |

The score is an explainable weighted sum, with weights depending on the task's domain:

```
score = 100 × Σ weight(domain, factor) × rating / 10        (each domain's weights sum to 1)
```

| Domain | Reasoning | Expertise | Accuracy | Multi-step | Output | Context |
|---|---:|---:|---:|---:|---:|---:|
| coding | 0.30 | 0.15 | 0.25 | 0.20 | 0.05 | 0.05 |
| math | 0.40 | 0.10 | 0.30 | 0.15 | 0.00 | 0.05 |
| reasoning | 0.40 | 0.10 | 0.20 | 0.20 | 0.05 | 0.05 |
| analysis | 0.30 | 0.20 | 0.20 | 0.10 | 0.05 | 0.15 |
| writing | 0.15 | 0.15 | 0.15 | 0.10 | 0.35 | 0.10 |
| summarization | 0.15 | 0.10 | 0.25 | 0.05 | 0.15 | 0.30 |
| extraction | 0.10 | 0.10 | 0.40 | 0.05 | 0.10 | 0.25 |
| any other | 0.30 | 0.20 | 0.20 | 0.15 | 0.10 | 0.05 |

**Worked example** — "Prove there are infinitely many primes of the form 4k+3" (domain: math), ratings 8, 6, 9, 6, 4, 1:
`100 × (0.40·0.8 + 0.10·0.6 + 0.30·0.9 + 0.15·0.6 + 0.00·0.4 + 0.05·0.1) = 74.5` → **high complexity**, despite being one sentence.

The backend recomputes every score from the ratings and flags it if the evaluator's own score differs by more than 10.
Full details: [docs/SCORING.md](docs/SCORING.md).

## 5. How the model is chosen

- **The AI decides.** Evaluator 2 is told to think about the actual task — how hard its hardest part is and how
  costly a mistake would be — and to choose a model that will succeed first time without paying for capability the
  task does not need. It must explain why the model fits and why the cost is justified.
- **Code informs.** The fit check gives Evaluator 2 each model's capability ratings, verified prices, estimated cost
  for this task, and whether it meets every rating. This is information, not an instruction.
- **Code protects.** The recommendation is changed only if Evaluator 2 names a model that is not in the
  catalogue/selection, or one that falls short of the task's requirements while a capable model exists. Any such
  change is labelled in the response and the UI.
- **Honest gaps.** If no model meets every requirement, RightPick says so and shows the exact shortfall.

## 6. Model catalogue

15 models with IDs and list prices verified from the providers' official pricing pages (2026-12-19).
Capability ratings (0–10) are **RightPick's own assumptions**, used for the fit check; edit them in
[`backend/app/models.json`](backend/app/models.json) — no engine changes needed to add or remove a model.

| Provider | Model | API ID | Tier | $ / 1M in | $ / 1M out | Context | Reason · Know · Acc · Steps · Gen · Ctx |
|---|---|---|---|---:|---:|---:|---|
| Anthropic | Claude Haiku 5.5 | `claude-haiku-5-5` | low-cost | 0.1 | 0.5 | 100,000 | 5 · 6 · 6 · 5 · 6 · 5 |
| Anthropic | Claude Sonnet 5.5 | `claude-sonnet-5-5` | mid | 2 | 10 | 1,000,000 | 9 · 9 · 9 · 9 · 9 · 9 |
| Anthropic | Claude Opus 5.5 | `claude-opus-5-5` | high-capability | 4 | 20 | 1,000,000 | 10 · 10 · 9 · 10 · 10 · 9 |
| Anthropic | Claude Fable 5.2 | `claude-fable-5-2` | frontier | 8 | 40 | 1,000,000 | 10 · 10 · 10 · 10 · 10 · 10 |
| OpenAI | GPT-6 Luna | `gpt-6-luna` | low-cost | 0.1 | 0.5 | 128,000 | 5 · 5 · 5 · 4 · 5 · 5 |
| OpenAI | GPT-6.1 Terra | `gpt-6.1-terra` | mid | 1 | 5 | 272,000 | 7 · 7 · 7 · 7 · 7 · 7 |
| OpenAI | GPT-6.2 Sol | `gpt-6.2-sol` | mid | 2 | 10 | 272,000 | 8 · 8 · 8 · 8 · 8 · 8 |
| OpenAI | GPT-6.3 Astra | `gpt-6.3-astra` | high-capability | 8 | 40 | 272,000 | 10 · 10 · 9 · 10 · 9 · 8 |
| Google | Gemini 3.5 Flash-Lite | `gemini-3.5-flash-lite` | low-cost | 0.3 | 2.5 | 1,048,576 | 3 · 4 · 4 · 3 · 4 · 7 |
| Google | Gemini 3.8 Flash | `gemini-3.8-flash` | mid | 0.75 | 3.75 | 1,048,576 | 8 · 8 · 8 · 7 · 8 · 9 |
| Google | Gemini 4 Hydrogen | `gemini-4-hydrogen` | mid | 1.5 | 7.5 | 1,048,576 | 8 · 8 · 8 · 8 · 8 · 9 |
| Google | Gemini 4 Neon | `gemini-4-neon` | high-capability | 3 | 15 | 1,048,576 | 9 · 9 · 9 · 9 · 9 · 10 |
| Google | Gemini 4 Carbon | `gemini-4-carbon` | frontier | 4 | 20 | 1,000,000 | 10 · 10 · 9 · 10 · 9 · 10 |
| Groq | GPT-OSS 20B (Groq) | `openai/gpt-oss-20b` | low-cost | 0.075 | 0.3 | 131,072 | 5 · 4 · 5 · 4 · 4 · 5 |
| Groq | GPT-OSS 120B (Groq) | `openai/gpt-oss-120b` | mid | 0.15 | 0.6 | 131,072 | 7 · 6 · 7 · 6 · 6 · 6 |

Baseline for cost comparison: **GPT-6.3 Astra**.

## 7. API

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/v1/recommend` | **MVP.** Score the task, recommend the best model + 2 alternatives |
| `GET` | `/v1/models` | Evaluators and the full catalogue |
| `GET` | `/health` | Provider keys, evaluator availability, Supabase status |
| `GET` | `/v1/logs` | Recent recommendations (Supabase) |
| `POST` | `/v1/route`, `/v1/evaluate` | **Phase 2.** Also execute the task on the chosen model (needs that provider's key) |

```bash
curl -X POST https://rightpick-api-kz0t.onrender.com/v1/recommend \
  -H "Content-Type: application/json" \
  -d '{"task": "Write a Python function that validates an email address, with unit tests",
       "allowed_models": ["claude-haiku-5-5", "gpt-6.2-sol", "openai/gpt-oss-120b"]}'
```

Omit `allowed_models` for open mode. Optional: `max_cost_usd`, `max_output_tokens`.
Request/response reference: [docs/API.md](docs/API.md) · interactive: [`/docs`](https://rightpick-api-kz0t.onrender.com/docs).

## 8. Tech stack & repository layout

| Layer | Technology | Hosted on |
|---|---|---|
| API & engine | Python 3.12, FastAPI, httpx, Pydantic | Render |
| Dashboard | Next.js 16, TypeScript, Tailwind CSS 4 (dark & light themes) | Vercel |
| Request logs | Supabase (Postgres, row-level security on) | Supabase |
| Evaluator providers | Groq (GPT-OSS), Google Gemini — free tiers | — |

```
.
├── backend/
│   ├── app/
│   │   ├── main.py                 API endpoints, error handling, CORS
│   │   ├── models.json             Model registry: evaluators + 15-model catalogue (prices, ratings)
│   │   ├── registry.py             Loads the registry, key/tier availability
│   │   ├── db.py                   Supabase request logging
│   │   ├── engine/
│   │   │   ├── task_analyst.py     Evaluator 1: rubric, scale reference, score formula
│   │   │   ├── fit.py              Deterministic fit check (ratings vs capabilities)
│   │   │   ├── recommender.py      Evaluator 2 (MVP): best model + 2 alternatives, safety check
│   │   │   ├── evaluator_runner.py Primary → fallback models, JSON validation, cost accounting
│   │   │   ├── cost.py             List vs billed cost, token estimate (cost only, never complexity)
│   │   │   ├── model_selector.py   Phase 2: selection for execution
│   │   │   └── executor.py         Phase 2: runs the task, measured costs
│   │   └── providers/              Groq, Gemini, Anthropic, OpenAI adapters; retry; mock mode
│   ├── tests/                      29 pytest tests (no real API calls)
│   ├── supabase_schema.sql
│   └── requirements.txt
├── frontend/                       Next.js dashboard: Overview, Playground, How it works, Models
├── docs/                           Architecture, scoring, API, deployment
└── render.yaml                     Render blueprint
```

## 9. Run locally

Requires Python 3.12+ and Node 20+. Free API keys: [Groq](https://console.groq.com) and
[Google AI Studio](https://aistudio.google.com).

```bash
# backend
cd backend
python -m venv venv && venv\Scripts\activate        # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env                                 # macOS/Linux: cp — then add GROQ_API_KEY and GEMINI_API_KEY
uvicorn app.main:app --env-file .env --port 8000      # http://localhost:8000/docs

# frontend (second terminal)
cd frontend
npm install
copy .env.example .env.local                           # NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev                                            # http://localhost:3000
```

No keys yet? Set `RIGHTPICK_MOCK=1` in `backend/.env` to explore the UI with clearly labelled placeholder data.
Deployment (Render, Vercel, Supabase): [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## 10. Tests

```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest -q
```

29 tests, no network: score formula and weights, the length-is-not-an-input guarantee, catalogue integrity, the fit
check, "Evaluator 2 decides / code only blocks unsafe picks", selected-models mode, no execution in the MVP,
retries, fallbacks and error reporting. Provider calls are simulated in-process.

## 11. Honest limitations

- **Model capability ratings are our assumptions**, not provider-published figures. They are editable and labelled
  as assumptions everywhere they appear.
- **Evaluator ratings can vary slightly between runs**, because they come from AI models. The formula and fit check
  are deterministic for a given set of ratings.
- **Costs of recommended models are estimates** (estimated tokens × verified list price). Measured costs come with
  Phase 2 execution.
- **Output quality versus the baseline is not measured yet**, and RightPick does not claim it.
- **The two evaluator calls are a fixed overhead per request** — savings grow with the size of the task.
- **Free tiers have rate limits** (e.g. Groq ~8K tokens/minute per model), so rapid repeated requests may fall back
  or fail with a clear message.

## 12. Roadmap: Phase 2

| | Feature | Status |
|---|---|---|
| ✅ | Two-evaluator complexity scoring and model recommendation | MVP — live |
| ✅ | Open catalogue or "only models I have" | MVP — live |
| ⏳ | Execute the task on the chosen model with runner-up fallback (`/v1/route` already implemented) | Phase 2 |
| ⏳ | Measured tokens and actual cost; baseline actually executed | Phase 2 |
| ⏳ | Quality scoring against the baseline on a test set | Phase 2 |
| ⏳ | Learn from logged outcomes to tune ratings and calibration | Phase 2+ |

## License

[MIT](LICENSE)
