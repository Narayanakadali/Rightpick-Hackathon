import Link from "next/link";
import type { ReactNode } from "react";
import { API_URL } from "@/lib/api";

/* ---------- layout helpers ---------- */

function Section({ id, n, kicker, title, lead, children, alt }: {
  id: string; n: string; kicker: string; title: ReactNode; lead?: ReactNode; children?: ReactNode; alt?: boolean;
}) {
  return (
    <section id={id} className={`flex min-h-[92vh] scroll-mt-14 items-center border-b border-line ${alt ? "bg-panel/40" : ""}`}>
      <div className="mx-auto w-full max-w-6xl px-5 py-20">
        <div className="mb-3 flex items-center gap-3 font-mono text-[12px] uppercase tracking-[0.18em] text-accent">
          <span className="text-muted">{n}</span>
          <span className="h-px w-8 bg-line" />
          {kicker}
        </div>
        <h2 className="max-w-4xl text-3xl font-semibold leading-tight tracking-tight text-ink md:text-[42px]">{title}</h2>
        {lead && <p className="mt-4 max-w-3xl text-[16px] leading-relaxed text-muted md:text-[17px]">{lead}</p>}
        {children && <div className="mt-10">{children}</div>}
      </div>
    </section>
  );
}

function Box({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-line bg-panel p-5 ${className}`}>{children}</div>;
}

/* ---------- data ---------- */

const FACTORS = [
  ["Reasoning depth", "How much genuine problem solving the task needs", "lookup → novel proof"],
  ["Domain expertise", "How specialised the knowledge must be", "common → research-level"],
  ["Accuracy criticality", "How costly a mistake would be", "rough is fine → zero tolerance"],
  ["Multi-step", "How many dependent steps the answer requires", "one action → long chain"],
  ["Output complexity", "How large and structured the answer must be", "one word → codebase"],
  ["Context dependency", "How much provided material must be reasoned over", "self-contained → huge docs"],
];

const MATH_W = [0.4, 0.1, 0.3, 0.15, 0.0, 0.05];
const EX = [8, 6, 9, 6, 4, 1];

const MODELS = [
  { p: "Google", items: [["Gemini 3.5 Flash-Lite", "low-cost", true], ["Gemini 4 Hydrogen", "mid", true], ["Gemini 4 Carbon", "high-capability", false]] },
  { p: "Groq (open-weight)", items: [["GPT-OSS 20B", "low-cost", true], ["GPT-OSS 120B", "mid", true]] },
  { p: "Anthropic", items: [["Claude Haiku 5.5", "low-cost", false], ["Claude Opus 5.5", "high-capability", false]] },
  { p: "OpenAI", items: [["GPT-6 Luna", "low-cost", false], ["GPT-6.3 Astra", "high-capability", false]] },
] as const;

/* ---------- page ---------- */

export default function Landing() {
  return (
    <div className="relative -my-8 ml-[calc(50%-50vw)] w-screen overflow-x-hidden">
      {/* 1. HERO */}
      <section className="relative flex min-h-[92vh] items-center overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_20%,rgba(91,140,255,0.14),transparent_55%),radial-gradient(ellipse_at_85%_70%,rgba(160,124,255,0.12),transparent_50%)]" />
        <div className="relative mx-auto w-full max-w-6xl px-5 py-24">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-[12px] text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-ok" /> Intelligent multi-provider AI model routing
          </div>
          <h1 className="max-w-4xl text-4xl font-semibold leading-[1.08] tracking-tight md:text-6xl">
            Every task deserves the <span className="bg-gradient-to-r from-accent to-violet bg-clip-text text-transparent">right model</span> — not the most expensive one.
          </h1>
          <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-muted md:text-[18px]">
            RightPick is an API layer between your application and AI providers. Two AI evaluators understand each task,
            score its real complexity and choose the model that can do it well at the lowest cost — then RightPick runs it and
            reports exactly what it cost.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/playground" className="rounded-lg bg-gradient-to-r from-accent to-violet px-5 py-3 text-[14px] font-semibold text-white hover:opacity-90">
              Try the live playground →
            </Link>
            <a href="#problem" className="rounded-lg border border-line px-5 py-3 text-[14px] font-medium text-ink hover:bg-white/5">
              Read the idea ↓
            </a>
          </div>
          <div className="mt-14 grid max-w-3xl grid-cols-2 gap-6 md:grid-cols-4">
            {[["2", "AI evaluators"], ["6", "complexity factors"], ["9", "model slots"], ["4", "providers"]].map(([v, l]) => (
              <div key={l}>
                <div className="font-mono text-3xl font-semibold text-ink">{v}</div>
                <div className="mt-1 text-[13px] text-muted">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. PROBLEM */}
      <Section id="problem" n="01" kicker="The problem" title="Teams pay frontier prices for tasks a small model could do."
        lead="Most applications send every request to one powerful model. But a sentiment label, a short summary and a formal proof are not the same job — and the price gap between models is enormous.">
        <div className="grid gap-4 md:grid-cols-3">
          <Box>
            <div className="text-[13px] text-muted">Price spread today (per 1M output tokens)</div>
            <div className="mt-2 font-mono text-3xl font-semibold text-ink">$0.30 → $40</div>
            <p className="mt-2 text-[13px] text-muted">From GPT-OSS 20B on Groq to GPT-6.3 Astra — over 100× between models in our catalogue.</p>
          </Box>
          <Box>
            <div className="text-[13px] text-muted">Typical habit</div>
            <div className="mt-2 text-xl font-semibold text-ink">One model for everything</div>
            <p className="mt-2 text-[13px] text-muted">Simple classification, extraction and rewriting get the same expensive model as hard reasoning.</p>
          </Box>
          <Box>
            <div className="text-[13px] text-muted">The opposite mistake</div>
            <div className="mt-2 text-xl font-semibold text-ink">Too cheap costs more</div>
            <p className="mt-2 text-[13px] text-muted">A model too weak for the task produces wrong answers that must be redone — paying twice.</p>
          </Box>
        </div>
      </Section>

      {/* 3. SOLUTION */}
      <Section id="solution" n="02" kicker="The solution" alt title="One API call. RightPick decides which model runs it."
        lead="Developers send tasks to RightPick instead of a fixed model. RightPick analyses the task, chooses the best-fit model across providers, executes it and returns the answer with full cost and decision details.">
        <div className="grid items-center gap-4 md:grid-cols-[1fr_auto_1.3fr_auto_1fr]">
          <Box className="text-center">
            <div className="text-[13px] text-muted">Your app</div>
            <div className="mt-1 font-mono text-[13px] text-ink">POST /v1/route</div>
          </Box>
          <div className="hidden text-2xl text-muted md:block">→</div>
          <div className="rounded-xl border border-accent/40 bg-accent/[0.07] p-5 text-center">
            <div className="text-[15px] font-semibold text-ink">RightPick</div>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5 text-[12px]">
              {["Evaluator 1", "Evaluator 2", "Guardrails", "Execution", "Cost report"].map((s) => (
                <span key={s} className="rounded-md border border-line bg-panel px-2 py-0.5 text-muted">{s}</span>
              ))}
            </div>
          </div>
          <div className="hidden text-2xl text-muted md:block">→</div>
          <Box className="text-center">
            <div className="text-[13px] text-muted">Best-fit model</div>
            <div className="mt-1 text-[13px] text-ink">Google · Groq · Anthropic · OpenAI</div>
          </Box>
        </div>
      </Section>

      {/* 4. WORKFLOW */}
      <Section id="workflow" n="03" kicker="Workflow" title="From task to answer in six steps.">
        <ol className="grid gap-3 md:grid-cols-3">
          {[
            ["Task received", "Your app sends the task. Nothing runs yet."],
            ["Evaluator 1 analyses", "Understands the task, splits it into subtasks, rates six factors, gives a 0–100 complexity score."],
            ["Evaluator 2 selects", "Reads that assessment and the task, weighs every available model, picks the best fit and a runner-up."],
            ["Guardrails verify", "Code checks the pick is available, fits its context window and stays within your cost limit."],
            ["Model executes", "The task runs on the chosen model; if it fails, the runner-up runs and it is labelled."],
            ["Answer + cost report", "Response, provider-reported tokens, and the cost of every step versus a baseline."],
          ].map(([t, b], i) => (
            <li key={t} className="rounded-xl border border-line bg-panel p-5">
              <div className="flex items-center gap-3">
                <span className="grid h-7 w-7 place-items-center rounded-md bg-gradient-to-br from-accent to-violet font-mono text-[13px] font-bold text-white">{i + 1}</span>
                <span className="text-[15px] font-medium text-ink">{t}</span>
              </div>
              <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{b}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* 5. EVALUATOR 1 */}
      <Section id="evaluator-1" n="04" kicker="Evaluator 1 · Task Analyst" alt
        title={<>Complexity comes from what a task <i>demands</i> — never from its length.</>}
        lead="Gemini 4 Hydrogen (fallback: GPT-OSS 120B) reads the task and rates six factors from 0 to 10 using a fixed, anchored rubric. Word count, prompt length and character count are never used: a one-line proof can score far higher than a long text to reformat.">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {FACTORS.map(([f, d, r]) => (
            <Box key={f}>
              <div className="text-[15px] font-medium text-ink">{f}</div>
              <p className="mt-1 text-[13px] text-muted">{d}</p>
              <div className="mt-3 font-mono text-[11.5px] text-accent">0 {r} 10</div>
            </Box>
          ))}
        </div>
      </Section>

      {/* 6. SCORE */}
      <Section id="score" n="05" kicker="Explainable score" title="Every point of the score can be traced."
        lead={<>The score is a weighted sum of the six ratings: <span className="font-mono text-ink">score = 100 × Σ weight(domain, factor) × rating / 10</span>. Weights depend on the domain — maths leans on reasoning and accuracy, writing on output. The backend recomputes Evaluator 1&apos;s score from its ratings and flags any mismatch.</>}>
        <div className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
          <Box>
            <div className="text-[13px] text-muted">Worked example · domain: math</div>
            <div className="mt-1 text-[15px] text-ink">“Prove there are infinitely many primes of the form 4k+3”</div>
            <table className="mt-4 w-full font-mono text-[13px] tabular-nums">
              <tbody>
                {FACTORS.map(([f], i) => (
                  <tr key={f} className="border-t border-line">
                    <td className="py-1.5 font-sans text-muted">{f}</td>
                    <td className="py-1.5 text-right text-muted">{EX[i]} × {MATH_W[i].toFixed(2)}</td>
                    <td className="py-1.5 text-right text-ink">+{((EX[i] * MATH_W[i]) * 10).toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Box>
          <div className="flex flex-col justify-center gap-4">
            <Box className="text-center">
              <div className="text-[13px] text-muted">Complexity score</div>
              <div className="mt-1 font-mono text-6xl font-semibold text-ink">74.5</div>
              <div className="mt-1 text-[13px] text-bad">high complexity</div>
            </Box>
            <p className="text-[13px] text-muted">A very short prompt, a high score: exactly the case length-based routing gets wrong. Illustrative ratings — live ratings come from Evaluator 1.</p>
          </div>
        </div>
      </Section>

      {/* 7. EVALUATOR 2 */}
      <Section id="evaluator-2" n="06" kicker="Evaluator 2 · Model Selector" alt title="Best fit, not simply the cheapest."
        lead="GPT-OSS 120B (fallback: Gemini 3.5 Flash-Lite) — a different provider and model family from Evaluator 1 — reads the full assessment, the task, and every available model's strengths, context window, prices and estimated cost for this task. Its goal: the lowest total cost of getting a satisfactory answer.">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-bad/30 bg-bad/[0.06] p-5">
            <div className="text-[15px] font-semibold text-bad">Too weak</div>
            <p className="mt-2 text-[13.5px] text-muted">Wrong or poor answers have to be redone. Cheap per call, expensive overall.</p>
          </div>
          <div className="rounded-xl border border-ok/30 bg-ok/[0.06] p-5">
            <div className="text-[15px] font-semibold text-ok">Right fit</div>
            <p className="mt-2 text-[13.5px] text-muted">The cheapest model it is confident will do the task well the first time.</p>
          </div>
          <div className="rounded-xl border border-warn/30 bg-warn/[0.06] p-5">
            <div className="text-[15px] font-semibold text-warn">Too strong</div>
            <p className="mt-2 text-[13.5px] text-muted">Frontier prices for a simple task. Works, but wastes money.</p>
          </div>
        </div>
        <p className="mt-6 text-[13.5px] text-muted">Code first runs a fit check: it compares each model&apos;s capability ratings with Evaluator 1&apos;s six factor ratings and marks the cheapest model that meets every requirement as the default. Evaluator 2 can only choose something more expensive by stating a concrete reason — otherwise the default is used. That keeps simple tasks on cheap models and stops any evaluator from favouring itself.</p>
      </Section>

      {/* 8. RELIABILITY */}
      <Section id="reliability" n="07" kicker="Reliability" title="Guardrails and fallbacks at every step."
        lead="The AI makes the decision; code makes sure it is safe to act on. Every fallback is reported, never hidden.">
        <div className="grid gap-3 md:grid-cols-2">
          {[
            ["Verified choice", "Evaluator 2's pick must be a known model with an API key set, fit its context window and stay under the user's cost limit."],
            ["Runner-up", "If the pick fails a check or its API call fails, the runner-up is used — and the response says so."],
            ["Evaluator fallbacks", "Each evaluator has a backup model from the other provider if its primary is unavailable."],
            ["No guessing", "If no valid model remains, RightPick reports a clear error instead of running an unsuitable model."],
          ].map(([t, b]) => (
            <Box key={t}>
              <div className="text-[15px] font-medium text-ink">{t}</div>
              <p className="mt-1.5 text-[13.5px] text-muted">{b}</p>
            </Box>
          ))}
        </div>
      </Section>

      {/* 9. MODELS */}
      <Section id="models" n="08" kicker="Model catalogue" alt title="Four providers, nine model slots, one registry."
        lead="All models live in one configurable registry with verified IDs and prices. Add or remove a model without touching the routing engine. The MVP runs on free tiers; paid slots switch on when their API keys are added.">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {MODELS.map((g) => (
            <Box key={g.p}>
              <div className="text-[14px] font-semibold text-ink">{g.p}</div>
              <div className="mt-3 space-y-2">
                {g.items.map(([name, tier, live]) => (
                  <div key={name} className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[13px] text-ink">{name}</div>
                      <div className="text-[11.5px] text-muted">{tier}</div>
                    </div>
                    <span className={`rounded-md border px-1.5 py-0.5 text-[10.5px] ${live ? "border-ok/30 bg-ok/10 text-ok" : "border-line text-muted"}`}>
                      {live ? "live · free" : "add key"}
                    </span>
                  </div>
                ))}
              </div>
            </Box>
          ))}
        </div>
        <Link href="/models" className="mt-6 inline-block text-[14px] text-accent hover:underline">See live availability and prices →</Link>
      </Section>

      {/* 10. COSTS */}
      <Section id="costs" n="09" kicker="Cost transparency" title="Honest numbers, clearly labelled."
        lead="Cost optimisation only matters if the numbers are real. RightPick separates what you pay from what it would cost, and never claims quality it has not measured.">
        <div className="grid gap-3 md:grid-cols-3">
          <Box>
            <div className="text-[15px] font-medium text-ink">Billed cost</div>
            <p className="mt-1.5 text-[13.5px] text-muted">What you actually pay — $0 on free tiers. Includes both evaluator calls, not just execution.</p>
          </Box>
          <Box>
            <div className="text-[15px] font-medium text-ink">List cost</div>
            <p className="mt-1.5 text-[13.5px] text-muted">The same provider-reported tokens at paid list prices — what this routing would cost in production.</p>
          </Box>
          <Box>
            <div className="text-[15px] font-medium text-ink">Baseline</div>
            <p className="mt-1.5 text-[13.5px] text-muted">GPT-6.3 Astra. Labelled <i>estimated</i> unless the baseline is actually run on the same task.</p>
          </Box>
        </div>
        <p className="mt-6 max-w-3xl text-[13.5px] text-muted">
          Two evaluator calls are a fixed overhead per request, so savings grow with the size of the task. Output quality versus the baseline is not automatically evaluated — RightPick does not claim it.
        </p>
      </Section>

      {/* 11. DEVELOPERS */}
      <Section id="api" n="10" kicker="For developers" alt title="Drop-in API. One endpoint."
        lead="Send a task, get the answer plus the full decision: assessment, chosen model, reasoning, tokens and costs. Use /v1/evaluate for a dry run without execution.">
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <pre className="overflow-x-auto rounded-xl border border-line bg-[#05080f] p-5 font-mono text-[12.5px] leading-relaxed text-ink">
{`curl -X POST ${API_URL}/v1/route \\
  -H "Content-Type: application/json" \\
  -d '{
    "task": "Summarise this contract clause...",
    "max_output_tokens": 1024,
    "max_cost_usd": 0.01
  }'`}
          </pre>
          <div className="space-y-2 font-mono text-[13px]">
            {[
              ["POST", "/v1/route", "full pipeline + cost report"],
              ["POST", "/v1/evaluate", "decision only, no execution"],
              ["GET", "/v1/models", "evaluators + model catalogue"],
              ["GET", "/health", "providers and availability"],
            ].map(([m, p, d]) => (
              <div key={p} className="flex items-center gap-3 rounded-lg border border-line bg-panel px-3 py-2">
                <span className={`w-11 text-[11px] font-semibold ${m === "POST" ? "text-violet" : "text-ok"}`}>{m}</span>
                <span className="text-ink">{p}</span>
                <span className="ml-auto font-sans text-[12px] text-muted">{d}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-6 text-[13px] text-muted">Stack: FastAPI on Render · Next.js on Vercel · Supabase request logs · Gemini and Groq APIs.</p>
      </Section>

      {/* 12. CTA */}
      <section className="flex min-h-[70vh] items-center">
        <div className="mx-auto w-full max-w-6xl px-5 py-24 text-center">
          <h2 className="text-3xl font-semibold tracking-tight md:text-5xl">See it decide, live.</h2>
          <p className="mx-auto mt-4 max-w-xl text-[16px] text-muted">
            Type any task and watch both evaluators reason about it, the model they choose, the answer, and what it cost.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/playground" className="rounded-lg bg-gradient-to-r from-accent to-violet px-6 py-3 text-[14px] font-semibold text-white hover:opacity-90">
              Open the playground →
            </Link>
            <Link href="/how-it-works" className="rounded-lg border border-line px-6 py-3 text-[14px] font-medium text-ink hover:bg-white/5">
              Full method details
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
