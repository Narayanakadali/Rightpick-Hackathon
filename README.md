# RightPick — two-evaluator AI model routing

**Evaluator 1 (Task Analyst)** understands the task and scores its complexity (0–100, from six factors; never from prompt length).
**Evaluator 2 (Model Selector)** reads that assessment plus the task and picks the best-fit model: strong enough to succeed first time, not stronger than needed.
Code guardrails verify the pick (available, fits context, within cost limit), the task runs, and the API returns the response with a full cost breakdown.

| | Primary | Fallback |
|---|---|---|
| Evaluator 1 | Gemini 4 Hydrogen (Google, free tier) | GPT-OSS 120B (Groq, free) |
| Evaluator 2 | GPT-OSS 120B (Groq, free) | Gemini 3.5 Flash-Lite (Google, free) |

Execution models: 4 free (Gemini 3.5 Flash-Lite, Gemini 4 Hydrogen, GPT-OSS 20B, GPT-OSS 120B) + 5 paid slots (Claude Haiku/Opus 5.5, GPT-6 Luna/6.3 Astra, Gemini 4 Carbon) that switch on when paid keys are added. Edit `backend/app/models.json` to change any model.

## Run locally (Windows)
Backend:
```
cd backend
copy .env.example .env          # add GEMINI_API_KEY and GROQ_API_KEY
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --env-file .env --port 8000     # docs: http://localhost:8000/docs
```
Frontend (second terminal):
```
cd frontend
npm install
copy .env.example .env.local
npm run dev                     # http://localhost:3000
```
No keys yet? Set `RIGHTPICK_MOCK=1` in `backend/.env` to try the UI with clearly labelled fake data.

## API
| Method | Path | |
|---|---|---|
| GET | /health | providers, evaluator availability, Supabase status |
| GET | /v1/models | evaluators + all execution models |
| POST | /v1/evaluate | Evaluator 1 + Evaluator 2 decision, no execution |
| POST | /v1/route | full pipeline + cost breakdown |
| GET | /v1/logs | recent requests (Supabase) |

Body: `{"task": "...", "max_output_tokens": 2048, "max_cost_usd": null, "compare_baseline": false}`

## Deploy
1. **Supabase** – SQL Editor → run `backend/supabase_schema.sql`. Copy Project URL + service_role key.
2. **Render** – New → Blueprint → this repo (`render.yaml`). Set GEMINI_API_KEY, GROQ_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_KEY, ALLOWED_ORIGINS.
3. **Vercel** – Import repo → Root Directory `frontend` → env `NEXT_PUBLIC_API_URL` = Render URL. Then set Render's ALLOWED_ORIGINS to the Vercel URL.

## Cost honesty
Billed cost = what you pay ($0 on free tiers). List cost = same tokens at paid list prices. Baseline (GPT-6.3 Astra) is *estimated* unless "run baseline" is used. Output quality vs baseline is not automatically evaluated.
