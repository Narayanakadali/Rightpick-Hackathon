import { Badge, Card, CardBody, CardHeader } from "@/components/ui";

const STEPS = [
  {
    n: "1",
    title: "Task received",
    who: "RightPick API",
    body: "A developer app (or this dashboard) sends the task to POST /v1/route. Nothing is sent to an execution model yet.",
  },
  {
    n: "2",
    title: "Evaluator 1 — Task Analyst",
    who: "Gemini 4 Hydrogen · fallback GPT-OSS 120B",
    body: "Understands what is really being asked, picks the domain, splits compound tasks into subtasks, rates six complexity factors on a fixed rubric and gives a 0–100 complexity score. It never performs the task.",
  },
  {
    n: "3",
    title: "Evaluator 2 — Model Selector",
    who: "GPT-OSS 120B · fallback Gemini 3.5 Flash-Lite",
    body: "Reads Evaluator 1's full assessment plus the original task and the catalogue of available models (strengths, context window, prices, estimated cost for this task). Picks the best-fit model and a runner-up, and explains why every other model was rejected.",
  },
  {
    n: "4",
    title: "Guardrails (code)",
    who: "Deterministic checks",
    body: "Verifies the pick: it must be a known model, its API key must be set, the task must fit its context window and stay under the user's cost limit. If it fails, the runner-up is used; if both fail, RightPick reports it instead of guessing.",
  },
  {
    n: "5",
    title: "Execution",
    who: "Selected model",
    body: "The task runs on the chosen model. If that API call fails, the runner-up runs and the response is marked as a fallback.",
  },
  {
    n: "6",
    title: "Response + cost report",
    who: "RightPick API",
    body: "Returns the model's answer, provider-reported token usage, and the cost of Evaluator 1, Evaluator 2 and execution, compared against the baseline model.",
  },
];

const FACTORS = [
  ["Reasoning depth", "lookup / reformat", "simple inference", "multi-hop logic, trade-offs", "non-trivial problem solving, debugging", "novel proofs, hard algorithms"],
  ["Domain expertise", "common knowledge", "general professional", "specialist", "expert", "research-level"],
  ["Accuracy criticality", "rough is fine", "should be correct", "errors are costly", "must be exactly right", "zero tolerance"],
  ["Multi-step", "single action", "2–3 steps", "several dependent steps", "long dependent chain", "extensive planning"],
  ["Output complexity", "a word / short fact", "paragraph or list", "structured multi-part", "long document or working program", "system / codebase scale"],
  ["Context dependency", "self-contained", "a few given facts", "integrates many details", "reasons across large material", "cross-references very large material"],
];

const KEYS = ["reasoning_depth", "domain_expertise", "accuracy_criticality", "multi_step", "output_complexity", "context_dependency"];
const DEFAULT_W = [0.3, 0.2, 0.2, 0.15, 0.1, 0.05];
const WEIGHTS: [string, number[]][] = [
  ["coding", [0.3, 0.15, 0.25, 0.2, 0.05, 0.05]],
  ["math", [0.4, 0.1, 0.3, 0.15, 0.0, 0.05]],
  ["reasoning", [0.4, 0.1, 0.2, 0.2, 0.05, 0.05]],
  ["analysis", [0.3, 0.2, 0.2, 0.1, 0.05, 0.15]],
  ["writing", [0.15, 0.15, 0.15, 0.1, 0.35, 0.1]],
  ["summarization", [0.15, 0.1, 0.25, 0.05, 0.15, 0.3]],
  ["extraction", [0.1, 0.1, 0.4, 0.05, 0.1, 0.25]],
  ["other domains", DEFAULT_W],
];

// Worked example: "Prove there are infinitely many primes of the form 4k+3" (math)
const EX = [8, 6, 9, 6, 4, 1];
const MATH = WEIGHTS[1][1];
const EX_SCORE = EX.reduce((s, v, i) => s + (MATH[i] * v) / 10, 0) * 100;

export default function HowItWorks() {
  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-2xl font-semibold tracking-tight">How RightPick decides</h1>
        <p className="mt-1 max-w-3xl text-[14px] text-muted">
          Two AI evaluators from different providers make the decision in sequence: the first understands and scores the task, the
          second chooses the model. Code only verifies the choice and reports costs honestly.
        </p>
      </section>

      {/* Workflow */}
      <Card>
        <CardHeader step="Workflow" title="From task to answer" />
        <CardBody>
          <ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="rounded-xl border border-line bg-panel2 p-4">
                <div className="flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-md bg-gradient-to-br from-accent to-violet font-mono text-[12px] font-bold text-white">
                    {s.n}
                  </span>
                  <span className="text-[14px] font-medium text-ink">{s.title}</span>
                </div>
                <div className="mt-1 font-mono text-[11.5px] text-accent">{s.who}</div>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </CardBody>
      </Card>

      {/* Evaluator 1 */}
      <Card>
        <CardHeader
          step="Evaluator 1"
          title="Complexity rubric (0–10 per factor)"
          subtitle="Complexity comes from what the task demands — never from word count, prompt length or characters. A one-line proof can score higher than a long text to reformat."
        />
        <CardBody className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[12.5px]">
            <thead className="text-left text-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-3 font-medium">Factor</th>
                <th className="py-2 pr-3 font-medium">0–2</th>
                <th className="py-2 pr-3 font-medium">3–4</th>
                <th className="py-2 pr-3 font-medium">5–6</th>
                <th className="py-2 pr-3 font-medium">7–8</th>
                <th className="py-2 font-medium">9–10</th>
              </tr>
            </thead>
            <tbody>
              {FACTORS.map(([f, ...levels]) => (
                <tr key={f} className="border-b border-line last:border-0">
                  <td className="py-2 pr-3 font-medium text-ink">{f}</td>
                  {levels.map((l, i) => (
                    <td key={i} className="py-2 pr-3 text-muted">
                      {l}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>

      {/* Score formula */}
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr] [&>*]:min-w-0">
        <Card>
          <CardHeader
            step="Score"
            title="Complexity score formula"
            subtitle={
              <span className="font-mono text-[12.5px] text-ink">score = 100 × Σ weight(domain, factor) × rating / 10</span>
            }
          />
          <CardBody className="overflow-x-auto">
            <p className="mb-3 text-[12.5px] text-muted">
              Weights depend on the domain and each row sums to 1. Evaluator 1 gives the score; the backend recomputes it from the
              ratings and flags it if the two differ by more than 10.
            </p>
            <table className="w-full min-w-[560px] font-mono text-[12px] tabular-nums">
              <thead className="text-left text-muted">
                <tr className="border-b border-line">
                  <th className="py-1.5 pr-2 font-sans font-medium">Domain</th>
                  {["Reason", "Expert", "Accur.", "Steps", "Output", "Context"].map((h) => (
                    <th key={h} className="py-1.5 pr-2 text-right font-sans font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {WEIGHTS.map(([d, w]) => (
                  <tr key={d} className="border-b border-line last:border-0">
                    <td className="py-1.5 pr-2 font-sans text-ink">{d}</td>
                    {w.map((v, i) => (
                      <td key={KEYS[i]} className={`py-1.5 pr-2 text-right ${v === Math.max(...w) ? "text-accent" : "text-muted"}`}>
                        {v.toFixed(2)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>

        <Card>
          <CardHeader step="Worked example" title="“Prove there are infinitely many primes of the form 4k+3”" subtitle="Short prompt, high difficulty · domain: math" />
          <CardBody>
            <table className="w-full font-mono text-[12.5px] tabular-nums">
              <tbody>
                {FACTORS.map(([f], i) => (
                  <tr key={f} className="border-b border-line last:border-0">
                    <td className="py-1.5 font-sans text-muted">{f}</td>
                    <td className="py-1.5 text-right text-muted">
                      {EX[i]} × {MATH[i].toFixed(2)}
                    </td>
                    <td className="py-1.5 text-right text-ink">+{((MATH[i] * EX[i]) / 10 * 100).toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 flex items-center justify-between rounded-lg border border-line bg-panel2 px-3 py-2">
              <span className="text-[13px] text-muted">Complexity score</span>
              <span className="font-mono text-xl font-semibold text-ink">{EX_SCORE.toFixed(1)}</span>
            </div>
            <p className="mt-2 text-[11.5px] text-muted">Illustrative ratings; live ratings come from Evaluator 1.</p>
          </CardBody>
        </Card>
      </div>

      {/* Evaluator 2 */}
      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <CardHeader step="Evaluator 2" title="Best fit, not simply the cheapest" />
          <CardBody className="space-y-3 text-[13px] leading-relaxed text-muted">
            <p>
              Goal: the <span className="text-ink">lowest total cost of getting a satisfactory answer</span>.
            </p>
            <ul className="space-y-2">
              <li>
                <Badge tone="red">too weak</Badge> a poor or wrong answer has to be redone — that costs more overall.
              </li>
              <li>
                <Badge tone="amber">too strong</Badge> paying frontier prices for a simple task wastes money.
              </li>
              <li>
                <Badge tone="green">right fit</Badge> the cheapest model it is confident will do the task well first time.
              </li>
            </ul>
            <p>
              It weighs Evaluator 1&apos;s score and factor ratings, domain, accuracy needs, each model&apos;s strengths, context window,
              prices and the estimated cost for this task. It may disagree with Evaluator 1&apos;s suggested tier, but must say why.
            </p>
            <p>
              <span className="text-ink">Fit check:</span> code compares each model&apos;s capability ratings with Evaluator 1&apos;s factor
              ratings and marks the cheapest model meeting every requirement as the default. Choosing anything pricier needs a
              stated reason, otherwise the default is used — so no evaluator can quietly favour itself or the strongest model.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader step="Reliability & honesty" title="Guardrails, fallbacks and costs" />
          <CardBody className="space-y-3 text-[13px] leading-relaxed text-muted">
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Each evaluator has a fallback model from the other provider if its API call fails.</li>
              <li>Malformed evaluator output is retried once; every attempt is counted in cost.</li>
              <li>Evaluator 2&apos;s choice is verified in code; the runner-up is used only if the choice fails a check.</li>
              <li>Execution failures fall back to the runner-up and are labelled.</li>
            </ul>
            <div className="rounded-lg border border-line bg-panel2 p-3 text-[12.5px]">
              <div>
                <span className="text-ink">Billed cost</span> — what you actually pay ($0 on free tiers).
              </div>
              <div>
                <span className="text-ink">List cost</span> — the same tokens at paid list prices.
              </div>
              <div>
                <span className="text-ink">Baseline</span> — GPT-6.3 Astra; <i>estimated</i> unless the baseline is actually run.
              </div>
            </div>
            <p className="text-[12px]">
              Token counts come from the providers. Output quality versus the baseline is not automatically evaluated, and RightPick
              does not claim it.
            </p>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
