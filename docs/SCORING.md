# Scoring method

[← Back to README](../README.md)

## Principle

Complexity is what a task **demands**, not how long it is. `formula_score(factors, domain)` takes only factor ratings
and a domain — there is no length input to misuse (enforced by `tests/test_scoring.py`). Prompt length is used in
exactly one place: estimating tokens for the **cost** estimate and the context-window check.

## Step 1 — Evaluator 1 rates six factors (0–10)

| Factor | 0–2 | 3–4 | 5–6 | 7–8 | 9–10 |
|---|---|---|---|---|---|
| Reasoning depth | lookup / reformat | simple inference | multi-hop logic, trade-offs | non-trivial problem solving, debugging, design | novel proofs, hard algorithms |
| Domain expertise | common knowledge | general professional | specialist | expert | research-level |
| Accuracy criticality | rough is fine | should be correct | errors are costly | must be exactly right | zero tolerance |
| Multi-step | single action | 2–3 steps | several dependent steps | long dependent chain | extensive planning |
| Output complexity | word / short fact | paragraph or list | structured multi-part | long document or working program | system / codebase scale |
| Context dependency | self-contained | a few given facts | integrates many details | reasons across large material | cross-references very large material |

Compound tasks are split into subtasks; each subtask is rated, and the overall ratings reflect what the hardest parts
demand.

**Scale reference.** To keep different evaluator models on the same scale, the prompt includes six reference tasks
with ratings (e.g. "Translate a product name into French" → 1,1,2,1,1,1; "Prove a new theorem in algebraic topology"
→ 10,10,10,9,8,4). They are deliberately **unrelated to the dashboard's example tasks**, and the prompt states they are
not the task being rated — so the evaluator cannot copy an answer.

## Step 2 — Weighted score

```
score = 100 × Σ weight(domain, factor) × rating / 10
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

Levels: below 35 = low, 35–65 = medium, above 65 = high. The levels are labels only — model choice uses the six
ratings, not these thresholds.

**Consistency check.** Evaluator 1 also reports its own score. The backend recomputes the formula score from the
ratings and marks the result inconsistent if they differ by more than 10.

### Worked example

"Prove there are infinitely many primes of the form 4k+3" — domain math, ratings 8, 6, 9, 6, 4, 1:

| Factor | Rating | Weight (math) | Contribution |
|---|---:|---:|---:|
| Reasoning depth | 8 | 0.40 | 32.0 |
| Domain expertise | 6 | 0.10 | 6.0 |
| Accuracy criticality | 9 | 0.30 | 27.0 |
| Multi-step | 6 | 0.15 | 9.0 |
| Output complexity | 4 | 0.00 | 0.0 |
| Context dependency | 1 | 0.05 | 0.5 |
| **Score** | | | **74.5 (high)** |

## Step 3 — Fit check

Each model has capability ratings on the same six dimensions (reasoning, knowledge, accuracy, multi-step,
generation, context). A model **meets requirements** when every capability ≥ the matching factor rating; otherwise
the shortfalls are listed (e.g. `accuracy −2`). The fit check also identifies the cheapest model, by estimated list
cost for this task, that meets every rating. If none does, it reports the closest fit (smallest total shortfall).

This is passed to Evaluator 2 as **information**. Evaluator 2 makes the recommendation; code only replaces it if the
pick does not exist or falls short while a capable model is available.

## Capability ratings

Ratings are RightPick's assumptions (not provider-published), chosen to reflect each model's tier and positioning.
They live in [`backend/app/models.json`](../backend/app/models.json) and can be tuned without code changes. Phase 2
plans to calibrate them from logged outcomes.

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
