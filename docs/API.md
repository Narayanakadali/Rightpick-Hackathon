# API reference

[← Back to README](../README.md) · Interactive docs: <https://rightpick-api-kz0t.onrender.com/docs>

Base URL: `https://rightpick-api-kz0t.onrender.com` (or `http://localhost:8000` locally). All bodies are JSON.

## `POST /v1/recommend` — MVP

Scores the task and recommends the best model plus two alternatives. Nothing is executed, so no API key is needed
for the recommended models.

### Request

| Field | Type | Required | Description |
|---|---|---|---|
| `task` | string (1–100,000 chars) | yes | The task you want an AI model to do |
| `allowed_models` | string[] | no | Only consider these model IDs (the models you have). Omit for open mode |
| `max_cost_usd` | number | no | Exclude models whose estimated cost for this task exceeds this |
| `max_output_tokens` | integer | no | Upper bound used for the output-token estimate (default 2048) |

```bash
curl -X POST $API/v1/recommend -H "Content-Type: application/json" \
  -d '{"task": "Write a Python function that validates an email address, with unit tests"}'
```

### Response (abridged)

Example produced by the real code path with simulated provider responses:

```json
{
  "mode": "open",
  "evaluator_1": {
    "evaluator": {
      "model_id": "openai/gpt-oss-120b",
      "name": "GPT-OSS 120B (Groq)",
      "is_fallback": false
    },
    "assessment": {
      "task_summary": "Write an email-validation function in Python with unit tests",
      "domain": "coding",
      "complexity_score": 46.5,
      "complexity_level": "medium",
      "factors": {
        "reasoning_depth": 4,
        "domain_expertise": 4,
        "accuracy_criticality": 7,
        "multi_step": 4,
        "output_complexity": 5,
        "context_dependency": 1
      },
      "score_check": {
        "formula_score": 46.5,
        "evaluator_score": null,
        "consistent": true
      },
      "subtasks": "[...]",
      "explanation": "..."
    },
    "cost": {
      "billed_cost_usd": 0.0,
      "list_cost_usd": 0.0003,
      "free_tier": true
    }
  },
  "evaluator_2": {
    "evaluator": {
      "model_id": "openai/gpt-oss-20b",
      "name": "GPT-OSS 20B (Groq)"
    },
    "best_model": {
      "model_id": "openai/gpt-oss-120b",
      "name": "GPT-OSS 120B (Groq)",
      "provider": "groq",
      "tier": "mid",
      "estimated_list_cost_usd": 0.0003057,
      "meets_requirements": true,
      "shortfalls": {},
      "reason": "Regex plus tests needs correct output (accuracy 7) but only moderate reasoning; GPT-OSS 120B meets every rating."
    },
    "alternatives": [
      {
        "model_id": "gemini-3.8-flash",
        "name": "Gemini 3.8 Flash",
        "provider": "google",
        "meets_requirements": true,
        "reason": "Google option with more headroom on reasoning."
      },
      {
        "model_id": "gpt-6.1-terra",
        "name": "GPT-6.1 Terra",
        "provider": "openai",
        "meets_requirements": true,
        "reason": "OpenAI mid-tier with balanced ratings."
      }
    ],
    "decision": {
      "fit_reasoning": "Regex plus tests needs correct output (accuracy 7) but only moderate reasoning; GPT-OSS 120B meets every rating.",
      "cost_reasoning": "Far cheaper than frontier models; stronger models would add cost without improving this result.",
      "overridden_by_code": false,
      "confidence": "high"
    },
    "fit_check": {
      "recommended_default": "openai/gpt-oss-120b",
      "note": "Evaluator 2's choice is also the cheapest model that meets every requirement."
    },
    "catalogue": "[15 models with capabilities, prices, est. cost, meets_requirements, shortfalls]",
    "estimate": {
      "baseline_model_id": "gpt-6.3-astra",
      "best_model_est_cost_usd": 0.0003057,
      "baseline_est_cost_usd": 0.020304,
      "est_savings_pct": 98.5,
      "note": "Estimated: same estimated tokens priced at each model's list price. Nothing is executed in this mode."
    }
  },
  "cost": {
    "total_billed_cost_usd": 0.0,
    "total_list_cost_usd": 0.00045
  },
  "decision_latency_ms": 2,
  "logged": false
}
```

Key fields:

| Field | Meaning |
|---|---|
| `evaluator_2.best_model` | The recommendation, with fit (`meets_requirements`, `shortfalls`) and estimated cost |
| `evaluator_2.alternatives` | Two other suitable models, with reasons |
| `evaluator_2.decision.overridden_by_code` | `true` only if the safety check replaced Evaluator 2's pick |
| `evaluator_1.assessment` | Domain, subtasks, six ratings, score, formula check, explanation |
| `evaluator_*.evaluator.is_fallback` | `true` if the primary evaluator model failed and a fallback ran |
| `cost` | RightPick's own cost (the evaluator calls): billed (free tier = $0) and at list price |
| `evaluator_2.estimate` | Estimated cost of running the task on the recommended model vs the baseline |

### Errors

| Status | When | Body |
|---|---|---|
| 422 | `allowed_models` contains no known model, or invalid input | `{"detail": {"error", "stage"}}` |
| 503 | An evaluator failed on every configured model | `{"detail": {"error", "stage", "attempts": [...]}}` |
| 500 | Unexpected server error (returned as JSON) | `{"detail": {"error", "stage": "server"}}` |

## `GET /v1/models`

Evaluator chains and the full catalogue: IDs, names, providers, tiers, prices, context windows, capability ratings,
and whether this deployment has a key for each provider.

## `GET /health`

Service status, provider keys present and their tier (free/paid), evaluator availability, catalogue size, Supabase
logging status.

## `GET /v1/logs?limit=20`

Most recent logged requests from Supabase (when configured).

## Phase 2 endpoints

`POST /v1/route` and `POST /v1/evaluate` run the execution flow: evaluator decision, then (for `/v1/route`) the task
is executed on the chosen model with runner-up fallback, and measured tokens and costs are returned. They require
the chosen provider's API key and are not used by the MVP dashboard.
