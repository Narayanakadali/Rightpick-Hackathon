"use client";

import { useState } from "react";
import { ModelPicker } from "@/components/ModelPicker";
import { Evaluator1Panel } from "@/components/Evaluator1Panel";
import { Evaluator2Details, RecommendCostPanel, RecommendSummary } from "@/components/Recommendation";
import { Badge, Card, CardBody, Spinner, cn } from "@/components/ui";
import type { ApiError, RecommendResult } from "@/lib/api";
import { callRecommend } from "@/lib/api";

const EXAMPLES = [
  { label: "Simple", task: "Classify the sentiment of this review as positive, negative or neutral: \"The delivery was late but the product works great.\"" },
  { label: "Medium", task: "Write a Python function that validates an email address with a regex, plus three unit tests." },
  { label: "Hard", task: "Prove that there are infinitely many primes of the form 4k+3, then explain where the same argument fails for 4k+1." },
  { label: "Compound", task: "Summarise the trade-offs between SQL and NoSQL databases for a startup, then recommend one for a real-time chat app and design its core schema." },
];

export default function PlaygroundPage() {
  const [task, setTask] = useState("");
  const [maxCost, setMaxCost] = useState("");
  const [mode, setMode] = useState<"open" | "mine">("open");
  const [mine, setMine] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RecommendResult | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  const blocked = mode === "mine" && mine.length === 0;

  async function run() {
    if (!task.trim() || busy || blocked) return;
    setBusy(true);
    setResult(null);
    setError(null);
    const { data, error } = await callRecommend({
      task,
      max_cost_usd: maxCost ? Number(maxCost) : null,
      allowed_models: mode === "mine" ? mine : null,
    });
    setResult(data);
    setError(error);
    setBusy(false);
  }

  const r = result;
  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-semibold tracking-tight">Find the right model for a task</h1>
        <p className="mt-1 max-w-3xl text-[14px] text-muted">
          Evaluator 1 understands the task and scores its complexity. Evaluator 2 reads that assessment and recommends the best-fit
          model plus two suitable alternatives — strong enough to do the job, not stronger than needed.
        </p>
      </section>

      <div className="flex gap-3 rounded-lg border border-warn/30 bg-warn/[0.07] px-4 py-3 text-[12.5px] leading-relaxed text-ink">
        <span className="text-warn">ⓘ</span>
        <div>
          <b>Evaluator status:</b> Google&apos;s free Gemini tier is currently over its limits (high demand / quota), so both
          evaluators run on Groq: <b>Evaluator 1 = GPT-OSS 120B</b>, <b>Evaluator 2 = GPT-OSS 20B</b> — two different models with
          separate rate limits. Gemini stays configured as a fallback. Each result shows which model actually ran.
        </div>
      </div>

      <Card>
        <CardBody className="space-y-3">
          <textarea
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder="Describe the task you want an AI model to do…"
            rows={5}
            className="w-full resize-y rounded-lg border border-line bg-panel2 px-4 py-3 text-[14px] text-ink placeholder:text-muted/70 focus:border-accent/60 focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] text-muted">Examples:</span>
            {EXAMPLES.map((e) => (
              <button
                key={e.label}
                onClick={() => setTask(e.task)}
                className="rounded-md border border-line px-2.5 py-1 text-[12px] text-muted hover:border-accent/40 hover:text-ink"
              >
                {e.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
            <span className="text-[12.5px] text-muted">Choose from:</span>
            <div className="inline-flex rounded-lg border border-line p-0.5">
              {(
                [
                  ["open", "Open — all models"],
                  ["mine", "Only models I have"],
                ] as const
              ).map(([k, l]) => (
                <button
                  key={k}
                  onClick={() => setMode(k)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-[12.5px] font-medium",
                    mode === k ? "bg-accent/15 text-ink" : "text-muted hover:text-ink",
                  )}
                >
                  {l}
                </button>
              ))}
            </div>
            <span className="text-[12px] text-muted">
              {mode === "open"
                ? "RightPick picks from its whole verified catalogue."
                : "RightPick picks only among the models you tick."}
            </span>
          </div>
          {mode === "mine" && <ModelPicker selected={mine} onChange={setMine} />}

          <div className="flex flex-wrap items-center gap-4 border-t border-line pt-3">
            <label className="flex items-center gap-2 text-[12.5px] text-muted">
              Max cost per run (USD, optional)
              <input
                value={maxCost}
                onChange={(e) => setMaxCost(e.target.value.replace(/[^0-9.]/g, ""))}
                placeholder="e.g. 0.01"
                className="w-24 rounded-md border border-line bg-panel2 px-2 py-1 font-mono text-[12.5px] text-ink focus:border-accent/60 focus:outline-none"
              />
            </label>
            {blocked && <span className="text-[12px] text-warn">Tick at least one model</span>}
            <button
              onClick={run}
              disabled={!task.trim() || busy || blocked}
              className="ml-auto flex items-center gap-2 rounded-lg bg-gradient-to-r from-accent to-violet px-5 py-2 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-40"
            >
              {busy && <Spinner />} Find the right model
            </button>
          </div>
        </CardBody>
      </Card>

      {busy && (
        <div className="flex items-center gap-3 text-[13px] text-muted">
          <Spinner /> Evaluator 1 is analysing the task, then Evaluator 2 will recommend models…
        </div>
      )}

      {r?.mock && (
        <div className="rounded-lg border border-warn/40 bg-warn/10 px-4 py-3 text-[13px] text-warn">
          <b>MOCK MODE</b> — these results are fixed placeholders, not real AI evaluations.
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-bad/30 bg-bad/10 px-4 py-3 text-[13px] text-bad">
          <b>{error.stage ? `${error.stage}: ` : ""}</b>
          {error.error}
          {error.attempts?.map((a, i) => (
            <div key={i} className="mt-1 font-mono text-[12px] opacity-90">
              {a.model_id}: {a.error}
            </div>
          ))}
        </div>
      )}

      {r && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
            <Pipe active={!!r.evaluator_1}>Evaluator 1 · analyse</Pipe>→<Pipe active={!!r.evaluator_2}>Evaluator 2 · recommend</Pipe>→
            <Pipe active={false}>Run task (Phase 2)</Pipe>
            {r.decision_latency_ms !== undefined && <span className="ml-2 font-mono">{(r.decision_latency_ms / 1000).toFixed(1)} s</span>}
            {r.logged && <Badge tone="blue">logged to Supabase</Badge>}
          </div>
          {r.evaluator_1 && r.evaluator_2 && <RecommendSummary res={r} />}
          {r.evaluator_1 && <Evaluator1Panel e1={r.evaluator_1} />}
          {r.evaluator_2 && <Evaluator2Details r={r.evaluator_2} />}
          {r.cost && r.evaluator_1 && r.evaluator_2 && <RecommendCostPanel res={r} />}
        </div>
      )}
    </div>
  );
}

function Pipe({ active, children }: { active: boolean; children: React.ReactNode }) {
  return (
    <span className={cn("rounded-md border px-2 py-0.5", active ? "border-accent/40 bg-accent/10 text-accent" : "border-line text-muted")}>
      {children}
    </span>
  );
}
