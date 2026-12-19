# Deployment

[← Back to README](../README.md)

Live: dashboard on **Vercel**, API on **Render**, request logs on **Supabase**.

## Environment variables (backend)

| Variable | Required | Description |
|---|---|---|
| `GROQ_API_KEY` | yes | Groq key (free) — evaluators run on GPT-OSS models |
| `GEMINI_API_KEY` | recommended | Google AI Studio key (free) — evaluator fallbacks |
| `GEMINI_TIER`, `GROQ_TIER` | no | `free` (default) or `paid`; free-tier calls are billed $0 |
| `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` | no | Only needed for Phase 2 execution on those providers |
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | no | Enables request logging (`sb_secret_…` or legacy service_role key) |
| `ALLOWED_ORIGINS` | yes in production | Comma-separated frontend URLs allowed by CORS |
| `RIGHTPICK_MOCK` | no | `1` = labelled placeholder responses for UI work without keys |
| `MAX_OUTPUT_TOKENS_CAP`, `MAX_RETRY_WAIT_SECONDS` | no | Safety limits |

Never commit `.env`. It is excluded by `.gitignore`; on Render, set variables under **Environment**.

## Supabase

1. Create a project → **SQL Editor** → run [`backend/supabase_schema.sql`](../backend/supabase_schema.sql).
2. Copy the **Project URL** and the **secret** key (Project Settings → API Keys) into the backend's environment.

## Render (API)

1. **New → Blueprint** → select this repository. Render reads [`render.yaml`](../render.yaml)
   (root `backend`, `uvicorn app.main:app`, health check `/health`).
2. Fill in the environment variables above. Set `ALLOWED_ORIGINS` to the Vercel URL.
3. Every push to `main` redeploys automatically.

The free plan sleeps after inactivity; the first request afterwards takes ~50 seconds.

## Vercel (dashboard)

1. **Add New → Project** → import this repository.
2. **Root Directory: `frontend`** (framework: Next.js).
3. Environment variable `NEXT_PUBLIC_API_URL` = the Render URL (type **Config**, not Secret — it is a public URL).
4. Deploy. Every push to `main` redeploys automatically.

## Local

See [README → Run locally](../README.md#9-run-locally).
