# RightPick dashboard (frontend)

Next.js 16 + TypeScript + Tailwind CSS 4, with dark and light themes. Talks to the RightPick API.
See the [main README](../README.md).

```bash
npm install
copy .env.example .env.local     # NEXT_PUBLIC_API_URL=http://localhost:8000 (or your Render URL)
npm run dev                      # http://localhost:3000
```

| Page | Path | Content |
|---|---|---|
| Overview | `/` | The idea: problem, solution, workflow, scoring, models, costs, Phase 2 |
| Playground | `/playground` | Enter a task → recommended model, alternatives, both evaluations, charts, costs |
| How it works | `/how-it-works` | Rubric, weights heatmap, worked example, capability-vs-price map, roadmap |
| Models | `/models` | The full catalogue with prices and evaluator chains |

Deploy on Vercel with **Root Directory = `frontend`** and `NEXT_PUBLIC_API_URL` set to the API URL.
