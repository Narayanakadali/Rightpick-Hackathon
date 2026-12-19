import { ModelMap } from "@/components/ModelMap";
import { Badge, Card, CardBody, CardHeader } from "@/components/ui";

const STEPS = [
  { n: "1", title: "Task received", who: "RightPick API",
    body: "A developer app (or this dashboard) sends the task to POST /v1/recommend, optionally with the list of models it has." },
  { n: "2", title: "Evaluator 1 — Task Analyst", who: "GPT-OSS 120B (Groq) · fallbacks Gemini 4 Hydrogen, Gemini Flash-Lite",
    body: "Understands what is really being asked, picks the domain, splits compound tasks into subtasks, rates six complexity factors on a fixed rubric and gives a 0–100 complexity score. It never performs the task." },
  { n: "3", title: "Fit check (code)", who: "Deterministic",
    body: "Compares Evaluator 1's ratings with every model's capability ratings and marks the cheapest model that meets every requirement as the default." },
  { n: "4", title: "Evaluator 2 — Model Selector", who: "GPT-OSS 20B · fallbacks Gemini Flash-Lite, GPT-OSS 120B",
    body: "Reads the assessment, the task and the fit check. Recommends the best model (a pricier one only with a stated reason) and two suitable alternatives, and says why others were not chosen." },
  { n: "5", title: "Recommendation", who: "RightPick API",
    body: "Returns the best model, two alternatives, the complexity score, all reasoning, and the estimated cost versus a baseline. No API key is needed for the recommended models." },
  { n: "6", title: "Phase 2 · Execution", who: "Coming next",
    body: "RightPick will also run the task on the chosen model and report the actual tokens and cost." },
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
          second recommends the model and two alternatives. Code runs the fit check and keeps every number honest.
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
              Weights depend on the domain and each row sums to 1 — darker cells matter more. Evaluator 1 gives the score; the
              backend recomputes it from the ratings and flags it if the two differ by more than 10.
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
                      <td key={KEYS[i]} className="py-1 pr-1 text-right" title={`${d} · weight ${v.toFixed(2)}`}>
                        <span
                          className="inline-block w-full rounded px-1.5 py-1 text-ink"
                          style={{ background: `color-mix(in oklab, var(--accent) ${Math.round((v / 0.4) * 55)}%, transparent)` }}
                        >
                          {v.toFixed(2)}
                        </span>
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
            <div className="mt-3" aria-label="Contribution of each factor to the score">
              <div className="flex h-4 w-full overflow-hidden rounded bg-ink/[0.07]">
                {FACTORS.map(([f], i) => {
                  const c = (MATH[i] * EX[i]) / 10 * 100;
                  return c > 0 ? (
                    <div
                      key={f}
                      title={`${f}: +${c.toFixed(1)}`}
                      className="h-full border-r-2 border-panel last:border-r-0"
                      style={{ width: `${c}%`, background: `color-mix(in oklab, var(--accent) ${40 + i * 10}%, var(--violet))` }}
                    />
                  ) : null;
                })}
              </div>
              <div className="mt-1 flex justify-between text-[10.5px] text-muted">
                <span>0</span>
                <span>score out of 100 · each segment = one factor&apos;s contribution (hover)</span>
                <span>100</span>
              </div>
            </div>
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
              <span className="text-ink">Fit check:</span> code compares each model&apos;s capability ratings with Evaluator 1&apos;s
              ratings and tells Evaluator 2 which model is the cheapest that meets them all. That is information, not an order:
              Evaluator 2 makes the choice and explains it. Code only steps in if the pick does not exist or is too weak for the task.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader step="Reliability & honesty" title="Guardrails, fallbacks and costs" />
          <CardBody className="space-y-3 text-[13px] leading-relaxed text-muted">
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Each evaluator has backup models from another provider, with an automatic retry on rate limits.</li>
              <li>Malformed evaluator output is retried once; every attempt is counted in cost.</li>
              <li>Evaluator 2 can only recommend listed models that fit the context window and your cost limit.</li>
              <li>If no model meets every requirement, the exact capability shortfall is shown.</li>
            </ul>
            <div className="rounded-lg border border-line bg-panel2 p-3 text-[12.5px]">
              <div>
                <span className="text-ink">RightPick cost</span> — the two evaluator calls, billed ($0 on free tiers) and at list price.
              </div>
              <div>
                <span className="text-ink">Estimated task cost</span> — the recommended model at its list price for this task.
              </div>
              <div>
                <span className="text-ink">Baseline</span> — GPT-6.3 Astra at the same estimated tokens; always <i>estimated</i>.
              </div>
            </div>
            <p className="text-[12px]">
              Token counts come from the providers. Output quality versus the baseline is not measured in the MVP, and RightPick
              does not claim it.
            </p>
          </CardBody>
        </Card>
      </div>

      {/* Model map */}
      <Card>
        <CardHeader
          step="Catalogue"
          title="Capability vs price: the trade-off RightPick navigates"
          subtitle="Each point is a model in the catalogue. Higher = more capable, right = more expensive (log scale). The goal is to stay as far left as the task allows."
        />
        <CardBody>
          <ModelMap />
          <p className="mt-2 text-[11.5px] text-muted">Capability = average of the six capability ratings (RightPick assumptions). Prices are verified list prices.</p>
        </CardBody>
      </Card>

      {/* Bands */}
      <Card>
        <CardHeader
          step="Illustration"
          title="How difficulty usually maps to models"
          subtitle="Not a fixed rule — the real choice comes from the six factor ratings and Evaluator 2's judgement. This shows the typical pattern."
        />
        <CardBody className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[13px]">
            <thead className="text-left text-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-3 font-medium">Score</th>
                <th className="py-2 pr-3 font-medium">Typical task</th>
                <th className="py-2 pr-3 font-medium">What it needs</th>
                <th className="py-2 font-medium">Typical fit</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["0–30", "Classify, extract, translate a phrase", "Instruction following, low accuracy risk", "Low-cost: GPT-OSS 20B, Claude Haiku 5.5, GPT-6 Luna"],
                ["30–60", "Write a function with tests, summarise a report", "Solid reasoning, correct output", "Mid: GPT-OSS 120B, Gemini 3.8 Flash, GPT-6.1 Terra"],
                ["60–80", "Formal proofs, debugging concurrency, security reviews", "Deep reasoning, near-zero error tolerance", "Upper: Claude Sonnet 5.5, Gemini 4 Neon, GPT-6.2 Sol"],
                ["80–100", "Research-level problems, large multi-part systems", "Frontier reasoning and expertise", "Frontier: Claude Fable 5.2, Opus 5.5, Gemini 4 Carbon"],
              ].map(([a, b, c, d]) => (
                <tr key={a} className="border-b border-line last:border-0">
                  <td className="py-2 pr-3 font-mono text-ink">{a}</td>
                  <td className="py-2 pr-3 text-ink">{b}</td>
                  <td className="py-2 pr-3 text-muted">{c}</td>
                  <td className="py-2 text-muted">{d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>

      {/* Phase 2 */}
      <Card>
        <CardHeader step="Roadmap" title="Phase 2: from recommendation to execution" subtitle="The MVP recommends. Phase 2 closes the loop." />
        <CardBody>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {[
              ["Run the task", "Execute on the recommended model through each provider's API, with the runner-up as automatic fallback. The engine for this already exists (/v1/route)."],
              ["Measured cost", "Replace estimates with provider-reported tokens and actual cost, compared to a baseline that is really executed."],
              ["Quality checks", "Score answers against the baseline on a test set, so savings can be shown together with quality — not claimed without it."],
              ["Learning router", "Use logged outcomes in Supabase to tune capability ratings and the evaluators' calibration over time."],
            ].map(([t, b], i) => (
              <div key={t} className="rounded-xl border border-line bg-panel2 p-4">
                <div className="font-mono text-[11px] text-accent">2.{i + 1}</div>
                <div className="mt-1 text-[14px] font-medium text-ink">{t}</div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{b}</p>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
