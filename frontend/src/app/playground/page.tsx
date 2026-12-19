"use client";

import { useState } from "react";
import { ModelPicker } from "@/components/ModelPicker";
import { CostPanel, Evaluator1Panel, Evaluator2Panel, ExecutionPanel } from "@/components/Pipeline";
import { Badge, Card, CardBody, Spinner, cn } from "@/components/ui";
import type { ApiError, RouteResult } from "@/lib/api";
import { callRoute } from "@/lib/api";

const EXAMPLES = [
  { label: "Simple", task: "Classify the sentiment of this review as positive, negative or neutral: \"The delivery was late but the product works great.\"" },
  { label: "Medium", task: "Write a Python function that validates an email address with a regex, plus three unit tests." },
  { label: "Hard", task: "Prove that there are infinitely many primes of the form 4k+3, then explain where the same argument fails for 4k+1." },
  { label: "Compound", task: "Summarise the trade-offs between SQL and NoSQL databases for a startup, then recommend one for a real-time chat app and design its core schema." },
];

export default function PlaygroundPage() {
  const [task, setTask] = useState("");
  const [maxCost, setMaxCost] = useState("");
  const [baseline, setBaseline] = useState(false);
  const [allowed, setAllowed] = useState<string[]>([]);
  const [busy, setBusy] = useState<null | "evaluate" | "route">(null);
  const [result, setResult] = useState<RouteResult | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  async function run(mode: "evaluate" | "route") {
    if (!task.trim() || busy || allowed.length === 0) return;
    setBusy(mode);
    setResult(null);
    setError(null);
    const { data, error } = await callRoute(mode === "route" ? "/v1/route" : "/v1/evaluate", {
      task,
      max_cost_usd: maxCost ? Number(maxCost) : null,
      compare_baseline: mode === "route" && baseline,
      allowed_models: allowed,
    });
    setResult(data);
    setError(error);
    setBusy(null);
  }

  const r = result;
  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-semibold tracking-tight">Route a task</h1>
        <p className="mt-1 max-w-3xl text-[14px] text-muted">
          Evaluator 1 understands the task and scores its complexity. Evaluator 2 reads that assessment and picks the best-fit
          model — strong enough to succeed first time, not stronger than needed. Then the task runs on that model.
        </p>
      </section>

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
          <ModelPicker selected={allowed} onChange={setAllowed} />
          <div className="flex flex-wrap items-center gap-4 border-t border-line pt-3">
            <label className="flex items-center gap-2 text-[12.5px] text-muted">
              Max cost (USD, optional)
              <input
                value={maxCost}
                onChange={(e) => setMaxCost(e.target.value.replace(/[^0-9.]/g, ""))}
                placeholder="e.g. 0.01"
                className="w-24 rounded-md border border-line bg-panel2 px-2 py-1 font-mono text-[12.5px] text-ink focus:border-accent/60 focus:outline-none"
              />
            </label>
            <label className="flex items-center gap-2 text-[12.5px] text-muted" title="Also runs the baseline model for an actual (not estimated) comparison. Needs that provider's key.">
              <input type="checkbox" checked={baseline} onChange={(e) => setBaseline(e.target.checked)} className="accent-accent" />
              Also run baseline model
            </label>
            {allowed.length === 0 && <span className="text-[12px] text-warn">Select at least one model</span>}
            <div className="ml-auto flex gap-2">
              <button
                onClick={() => run("evaluate")}
                disabled={!task.trim() || !!busy || allowed.length === 0}
                className="flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-[13px] font-medium text-ink hover:bg-white/5 disabled:opacity-40"
              >
                {busy === "evaluate" && <Spinner />} Evaluate only
              </button>
              <button
                onClick={() => run("route")}
                disabled={!task.trim() || !!busy || allowed.length === 0}
                className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-accent to-violet px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-40"
              >
                {busy === "route" && <Spinner />} Route &amp; run
              </button>
            </div>
          </div>
        </CardBody>
      </Card>

      {busy && (
        <div className="flex items-center gap-3 text-[13px] text-muted">
          <Spinner /> Evaluator 1 is analysing the task, then Evaluator 2 will choose a model{busy === "route" ? ", then it runs" : ""}…
        </div>
      )}

      {r?.mock && (
        <div className="rounded-lg border border-warn/40 bg-warn/10 px-4 py-3 text-[13px] text-warn">
          <b>MOCK MODE</b> — these results are fixed placeholders, not real AI evaluations. Set RIGHTPICK_MOCK=0 and add API keys.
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
          {(r.decision_latency_ms !== undefined || r.execution) && (
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
              <Pipe active={!!r.evaluator_1}>Evaluator 1</Pipe>→<Pipe active={!!r.evaluator_2}>Evaluator 2</Pipe>→
              <Pipe active={!!r.evaluator_2?.final_model}>Guardrails</Pipe>→<Pipe active={!!r.execution?.success}>Execution</Pipe>
              {r.decision_latency_ms !== undefined && <span className="ml-2 font-mono">decision in {r.decision_latency_ms} ms</span>}
              {r.logged && <Badge tone="blue">logged to Supabase</Badge>}
            </div>
          )}
          {r.evaluator_1 && <Evaluator1Panel e1={r.evaluator_1} />}
          {r.evaluator_2 && <Evaluator2Panel e2={r.evaluator_2} />}
          <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
            {r.execution && <ExecutionPanel ex={r.execution} />}
            {r.cost && r.evaluator_1 && r.evaluator_2 && (
              <div className={cn(!r.execution && "lg:col-span-2")}>
                <CostPanel cost={r.cost} e1={r.evaluator_1} e2={r.evaluator_2} ex={r.execution} />
              </div>
            )}
          </div>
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
