# RightPick API (backend)

FastAPI service: Evaluator 1 scores a task's complexity, Evaluator 2 recommends the best-fit model plus two
alternatives. See the [main README](../README.md) for the idea and [docs/](../docs) for details.

```bash
python -m venv venv && venv\Scripts\activate      # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env                             # add GROQ_API_KEY (and GEMINI_API_KEY)
uvicorn app.main:app --env-file .env --port 8000  # interactive docs: http://localhost:8000/docs
```

| Path | What it is |
|---|---|
| `app/main.py` | Endpoints, error handling, CORS |
| `app/models.json` | Registry: evaluator chains + 15-model catalogue (verified prices, capability ratings) |
| `app/engine/task_analyst.py` | Evaluator 1: rubric, scale reference, score formula |
| `app/engine/fit.py` | Deterministic fit check |
| `app/engine/recommender.py` | Evaluator 2 (MVP) and the safety check |
| `app/engine/evaluator_runner.py` | Fallback chain, retries, JSON validation, cost accounting |
| `app/engine/model_selector.py`, `executor.py` | Phase 2: selection for execution, running the task |
| `app/providers/` | Groq, Gemini, Anthropic, OpenAI adapters; mock mode |
| `tests/` | `python -m pytest -q` — 29 tests, no network |
| `supabase_schema.sql` | Request-log table (run once in Supabase) |
