import type { RecCard, RecommendResult, Recommender } from "@/lib/api";
import { usd } from "@/lib/api";
import { Badge, Card, CardBody, CardHeader, Stat, cn } from "./ui";

const PROVIDER: Record<string, string> = { google: "Google", groq: "Groq", anthropic: "Anthropic", openai: "OpenAI" };
const DIMS: [string, string, string][] = [
  ["reasoning_depth", "reasoning", "Reasoning"],
  ["domain_expertise", "knowledge", "Expertise"],
  ["accuracy_criticality", "accuracy", "Accuracy"],
  ["multi_step", "multi_step", "Multi-step"],
  ["output_complexity", "generation", "Output"],
  ["context_dependency", "context", "Context"],
];

function Fit({ c }: { c: { meets_requirements: boolean; shortfalls: Record<string, number> } }) {
  return c.meets_requirements ? (
    <Badge tone="green">✓ meets all requirements</Badge>
  ) : (
    <Badge tone="amber">⚠ short: {Object.entries(c.shortfalls).map(([k, v]) => `${k} −${v}`).join(", ")}</Badge>
  );
}

/* ---------------- 1. Recommendation summary (shown first) ---------------- */

export function RecommendSummary({ res }: { res: RecommendResult }) {
  const r = res.evaluator_2!;
  const b = r.best_model;
  const a = res.evaluator_1!.assessment;
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-violet/30 bg-violet/[0.07] px-6 py-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[12px] font-medium uppercase tracking-wider text-violet">Recommended model</div>
            <div className="mt-1 text-3xl font-semibold tracking-tight text-ink">{b.name}</div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="font-mono text-[12px] text-muted">{b.model_id}</span>
              <Badge>{PROVIDER[b.provider] ?? b.provider}</Badge>
              <Badge>{b.tier}</Badge>
              <Fit c={b} />
              {r.decision.overridden_by_code ? (
                <Badge tone="amber">changed by safety check</Badge>
              ) : (
                <Badge tone="violet">Evaluator 2&apos;s own choice</Badge>
              )}
            </div>
          </div>
          <div className="flex gap-6">
            <Stat label="Task complexity" value={<span className="text-2xl">{Math.round(a.complexity_score)}<span className="text-[13px] text-muted">/100</span></span>} hint={`${a.complexity_level} · ${a.domain}`} />
            <Stat label="Est. cost / run" value={usd(b.estimated_list_cost_usd)} hint={`$${b.input_price} / $${b.output_price} per 1M`} />
          </div>
        </div>
        {b.reason && <p className="mt-4 max-w-4xl text-[14px] leading-relaxed text-ink/90">{b.reason}</p>}
      </div>

      <CardBody className="space-y-6">
        <div>
          <div className="mb-3 text-[12px] uppercase tracking-wide text-muted">Suitable alternatives</div>
          <div className="grid gap-4 md:grid-cols-2">
            {r.alternatives.map((c) => (
              <AltCard key={c.model_id} c={c} />
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
          <NeedsVsHas res={res} />
          <CostBars res={res} />
        </div>
      </CardBody>
    </Card>
  );
}

function AltCard({ c }: { c: RecCard }) {
  return (
    <div className="rounded-xl border border-line bg-panel2 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="text-[16px] font-semibold text-ink">{c.name}</div>
        <span className="font-mono text-[12px] text-muted">{usd(c.estimated_list_cost_usd)} / run</span>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11.5px] text-muted">{c.model_id}</span>
        <Badge>{PROVIDER[c.provider] ?? c.provider}</Badge>
        <Badge>{c.tier}</Badge>
      </div>
      {c.reason && <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{c.reason}</p>}
      <div className="mt-2">
        <Fit c={c} />
      </div>
    </div>
  );
}

/** Chart: Evaluator 1's requirement per factor (tick) vs the recommended model's capability (bar). */
function NeedsVsHas({ res }: { res: RecommendResult }) {
  const f = res.evaluator_1!.assessment.factors;
  const r = res.evaluator_2!;
  const caps = r.catalogue.find((m) => m.model_id === r.best_model.model_id)?.capabilities ?? {};
  return (
    <div className="rounded-xl border border-line bg-panel2 p-4">
      <div className="text-[13px] font-medium text-ink">What the task needs vs what {r.best_model.name} has</div>
      <div className="mt-1 flex flex-wrap gap-4 text-[11.5px] text-muted">
        <span className="flex items-center gap-1.5"><span className="inline-block h-2 w-4 rounded-sm bg-accent" />Model capability</span>
        <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-[2px] bg-ink" />Task needs (Evaluator 1)</span>
      </div>
      <div className="mt-3 space-y-2.5">
        {DIMS.map(([fk, ck, label]) => {
          const need = f[fk] ?? 0;
          const have = caps[ck] ?? 0;
          const short = have < need;
          return (
            <div key={fk} className="grid grid-cols-[84px_1fr_58px] items-center gap-2" title={`${label}: task needs ${need}/10, model has ${have}/10`}>
              <span className="text-[12px] text-muted">{label}</span>
              <div className="relative h-3 rounded-sm bg-ink/[0.07]">
                <div className={cn("absolute inset-y-0 left-0 rounded-sm", short ? "bg-warn" : "bg-accent")} style={{ width: `${have * 10}%` }} />
                <div className="absolute -inset-y-1 w-[2px] bg-ink" style={{ left: `calc(${need * 10}% - 1px)` }} />
              </div>
              <span className="text-right font-mono text-[11.5px] tabular-nums text-ink">
                {have}<span className="text-muted"> / {need}</span>
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-[11px] text-muted">Bar = model rating (RightPick assumption) · line = Evaluator 1&apos;s rating of the task · 0–10.</p>
    </div>
  );
}

/** Chart: estimated cost of one run on each recommended model vs the baseline. */
function CostBars({ res }: { res: RecommendResult }) {
  const r = res.evaluator_2!;
  const rows = [
    { label: r.best_model.name, v: r.best_model.estimated_list_cost_usd, kind: "best" },
    ...r.alternatives.map((a) => ({ label: a.name, v: a.estimated_list_cost_usd, kind: "alt" })),
    ...(r.estimate.baseline_est_cost_usd != null
      ? [{ label: `Baseline · ${r.estimate.baseline_model_id}`, v: r.estimate.baseline_est_cost_usd, kind: "base" }]
      : []),
  ];
  const max = Math.max(...rows.map((x) => x.v), 1e-9);
  return (
    <div className="rounded-xl border border-line bg-panel2 p-4">
      <div className="text-[13px] font-medium text-ink">Estimated cost of one run</div>
      <div className="mt-1 text-[11.5px] text-muted">Same estimated tokens, each model&apos;s verified list price</div>
      <div className="mt-3 space-y-2.5">
        {rows.map((x) => (
          <div key={x.label} className="grid grid-cols-[132px_1fr_78px] items-center gap-2" title={`${x.label}: ${usd(x.v)}`}>
            <span className={cn("truncate text-[12px]", x.kind === "best" ? "font-medium text-ink" : "text-muted")}>{x.label}</span>
            <div className="h-3 rounded-sm bg-ink/[0.07]">
              <div
                className={cn("h-full rounded-sm", x.kind === "best" ? "bg-violet" : x.kind === "alt" ? "bg-accent" : "bg-muted")}
                style={{ width: `max(${(x.v / max) * 100}%, 2px)` }}
              />
            </div>
            <span className="text-right font-mono text-[11.5px] tabular-nums text-ink">{usd(x.v)}</span>
          </div>
        ))}
      </div>
      {r.estimate.est_savings_pct != null && (
        <div className={cn("mt-3 font-mono text-[14px] font-semibold", r.estimate.est_savings_pct >= 0 ? "text-ok" : "text-bad")}>
          ≈ {Math.abs(r.estimate.est_savings_pct)}% {r.estimate.est_savings_pct >= 0 ? "cheaper" : "more expensive"} than the baseline
        </div>
      )}
      <p className="mt-1 text-[11px] text-muted">Estimated, not measured. Measured costs come with Phase 2 execution.</p>
    </div>
  );
}

/* ---------------- 3. Evaluator 2 details (shown after Evaluator 1) ---------------- */

export function Evaluator2Details({ r }: { r: Recommender }) {
  const d = r.decision;
  const notRec = (id: string) => d.not_recommended.find((x) => x.model_id === id)?.reason;
  const altIds = r.alternatives.map((a) => a.model_id);
  return (
    <Card>
      <CardHeader
        step="Step 2 · Evaluator 2 — Model Selector"
        title="How the model was chosen"
        subtitle={r.mode === "open" ? "Chosen from the full verified catalogue." : "Chosen only from the models you said you have."}
        right={
          <div className="text-right">
            <div className="text-[13px] font-medium text-ink">{r.evaluator.name}</div>
            <div className="font-mono text-[11px] text-muted">{r.evaluator.model_id}</div>
            {r.evaluator.is_fallback && (
              <div className="mt-1">
                <Badge tone="amber">fallback model</Badge>
              </div>
            )}
          </div>
        }
      />
      <CardBody className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-line bg-panel2 p-4">
            <div className="text-[11.5px] uppercase tracking-wide text-muted">Why this model fits</div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink">{d.fit_reasoning || "—"}</p>
          </div>
          <div className="rounded-xl border border-line bg-panel2 p-4">
            <div className="text-[11.5px] uppercase tracking-wide text-muted">Why the cost is justified</div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink">{d.cost_reasoning || "—"}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-line bg-panel2 p-4">
          <div className="min-w-0">
            <div className="text-[11.5px] uppercase tracking-wide text-muted">Fit check (code · information for Evaluator 2)</div>
            <div className="mt-1 text-[13px] text-ink">
              Cheapest model meeting every rating: <span className="font-mono">{r.fit_check.recommended_default}</span>
            </div>
            <div className="mt-1 text-[12.5px] text-muted">{r.fit_check.note}</div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {d.confidence && <Badge>confidence: {d.confidence}</Badge>}
            {d.agrees_with_evaluator_1_tier != null && (
              <Badge>{d.agrees_with_evaluator_1_tier ? "agrees with E1 tier" : "differs from E1 tier"}</Badge>
            )}
          </div>
        </div>

        <div>
          <div className="mb-2 text-[12px] uppercase tracking-wide text-muted">All models considered ({r.catalogue.length})</div>
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[680px] text-[12.5px]">
              <thead className="bg-panel2 text-left text-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Model</th>
                  <th className="px-3 py-2 font-medium">Tier</th>
                  <th className="px-3 py-2 text-right font-medium">$/1M in · out</th>
                  <th className="px-3 py-2 text-right font-medium">Est. cost</th>
                  <th className="px-3 py-2 font-medium">Fit</th>
                  <th className="px-3 py-2 font-medium">Evaluator 2&apos;s view</th>
                </tr>
              </thead>
              <tbody>
                {r.catalogue.map((m) => {
                  const best = m.model_id === r.best_model.model_id;
                  const alt = altIds.includes(m.model_id);
                  return (
                    <tr key={m.model_id} className={cn("border-t border-line", best && "bg-violet/[0.08]", alt && "bg-accent/[0.05]")}>
                      <td className="px-3 py-2">
                        <div className="font-mono text-[12px] text-ink">{m.model_id}</div>
                        <div className="text-[11px] text-muted">{PROVIDER[m.provider] ?? m.provider}</div>
                      </td>
                      <td className="px-3 py-2 text-muted">{m.tier}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-muted">
                        {m.price_in_out_per_1M[0]} · {m.price_in_out_per_1M[1]}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-ink">{usd(m.est_list_cost_usd)}</td>
                      <td className="px-3 py-2">
                        {m.meets_requirements ? (
                          <span className="text-ok">✓ meets</span>
                        ) : (
                          <span className="text-warn">⚠ {Object.entries(m.shortfalls).map(([k, v]) => `${k} −${v}`).join(", ")}</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-muted">
                        {best ? <Badge tone="violet">recommended</Badge> : alt ? <Badge tone="blue">alternative</Badge> : notRec(m.model_id) || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11.5px] text-muted">
            Sorted cheapest first. Fit compares each model&apos;s capability ratings (RightPick assumptions) with Evaluator 1&apos;s ratings.
          </p>
        </div>
      </CardBody>
    </Card>
  );
}

/* ---------------- 4. Cost of the recommendation itself ---------------- */

export function RecommendCostPanel({ res }: { res: RecommendResult }) {
  const c = res.cost!;
  const e1 = res.evaluator_1!;
  const e2 = res.evaluator_2!;
  return (
    <Card>
      <CardHeader step="Cost" title="What this recommendation cost" subtitle="The two evaluator calls. Billed = what you pay (free tier = $0); list = same tokens at paid prices." />
      <CardBody>
        <table className="w-full text-[13px]">
          <thead className="text-left text-[11.5px] uppercase tracking-wide text-muted">
            <tr>
              <th className="pb-2 font-medium">Call</th>
              <th className="pb-2 text-right font-medium">Tokens in / out</th>
              <th className="pb-2 text-right font-medium">Billed</th>
              <th className="pb-2 text-right font-medium">List price</th>
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {[
              { l: `Evaluator 1 · ${e1.evaluator.name}`, u: e1.usage, v: c.evaluator_1 },
              { l: `Evaluator 2 · ${e2.evaluator.name}`, u: e2.usage, v: c.evaluator_2 },
            ].map((x) => (
              <tr key={x.l} className="border-t border-line">
                <td className="py-2 font-sans text-muted">{x.l}</td>
                <td className="py-2 text-right text-muted">
                  {x.u.input_tokens} / {x.u.output_tokens}
                </td>
                <td className="py-2 text-right text-ink">{usd(x.v.billed_cost_usd)}</td>
                <td className="py-2 text-right text-muted">{usd(x.v.list_cost_usd)}</td>
              </tr>
            ))}
            <tr className="border-t border-line font-semibold">
              <td className="py-2 font-sans text-ink">Total</td>
              <td />
              <td className="py-2 text-right text-ink">{usd(c.total_billed_cost_usd)}</td>
              <td className="py-2 text-right text-ink">{usd(c.total_list_cost_usd)}</td>
            </tr>
          </tbody>
        </table>
      </CardBody>
    </Card>
  );
}
