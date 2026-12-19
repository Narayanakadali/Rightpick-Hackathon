import type { RecCard, RecommendResult, Recommender } from "@/lib/api";
import { usd } from "@/lib/api";
import { Badge, Card, CardBody, CardHeader, Stat, cn } from "./ui";

const PROVIDER: Record<string, string> = { google: "Google", groq: "Groq", anthropic: "Anthropic", openai: "OpenAI" };

function Shortfall({ c }: { c: { meets_requirements: boolean; shortfalls: Record<string, number> } }) {
  return c.meets_requirements ? (
    <Badge tone="green">meets all requirements</Badge>
  ) : (
    <Badge tone="amber">
      short: {Object.entries(c.shortfalls).map(([k, v]) => `${k} −${v}`).join(", ")}
    </Badge>
  );
}

function ModelCard({ c, rank }: { c: RecCard; rank: "best" | "alt" }) {
  const best = rank === "best";
  return (
    <div
      className={cn(
        "rounded-xl border p-5",
        best ? "border-violet/40 bg-violet/[0.08]" : "border-line bg-panel2",
      )}
    >
      <div className={cn("text-[11.5px] uppercase tracking-wide", best ? "text-violet" : "text-muted")}>
        {best ? "Best model for this task" : "Suitable alternative"}
      </div>
      <div className={cn("mt-1 font-semibold text-ink", best ? "text-2xl" : "text-[17px]")}>{c.name}</div>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11.5px] text-muted">{c.model_id}</span>
        <Badge>{PROVIDER[c.provider] ?? c.provider}</Badge>
        <Badge>{c.tier}</Badge>
      </div>
      {c.reason && <p className={cn("mt-3 leading-relaxed text-ink/90", best ? "text-[13.5px]" : "text-[12.5px]")}>{c.reason}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Shortfall c={c} />
        <span className="font-mono text-[12px] text-muted">
          ${c.input_price} / ${c.output_price} per 1M · est. {usd(c.estimated_list_cost_usd)} for this task
        </span>
      </div>
    </div>
  );
}

export function RecommendationPanel({ r }: { r: Recommender }) {
  const d = r.decision;
  const notRec = (id: string) => d.not_recommended.find((x) => x.model_id === id)?.reason;
  const altIds = r.alternatives.map((a) => a.model_id);
  return (
    <Card>
      <CardHeader
        step="Step 2 · Evaluator 2 — Model Selector"
        title="Recommended models"
        subtitle={
          r.mode === "open"
            ? "Chosen from the full RightPick catalogue. No API key is needed to get a recommendation."
            : "Chosen only from the models you said you have."
        }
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
        <ModelCard c={r.best_model} rank="best" />
        <div className="grid gap-4 md:grid-cols-2">
          {r.alternatives.map((a) => (
            <ModelCard key={a.model_id} c={a} rank="alt" />
          ))}
        </div>

        <div className="grid gap-3 rounded-xl border border-line bg-panel2 p-4 md:grid-cols-[1fr_auto]">
          <div>
            <div className="text-[11.5px] uppercase tracking-wide text-muted">Fit check (code · information for Evaluator 2)</div>
            <div className="mt-1 text-[13px] text-ink">
              Cheapest model meeting every rating: <span className="font-mono">{r.fit_check.recommended_default}</span>
            </div>
            <div className="mt-1 text-[12.5px] text-muted">{r.fit_check.note}</div>
            {d.cost_reasoning && <div className="mt-1 text-[12.5px] text-muted">{d.cost_reasoning}</div>}
          </div>
          <div className="flex flex-wrap content-start gap-1.5 md:justify-end">
            {d.overridden_by_code ? (
              <Badge tone="amber">changed by safety check</Badge>
            ) : (
              <Badge tone="violet">Evaluator 2&apos;s own choice</Badge>
            )}
            {d.confidence && <Badge>confidence: {d.confidence}</Badge>}
          </div>
        </div>

        <div>
          <div className="mb-2 text-[12px] uppercase tracking-wide text-muted">All models considered ({r.catalogue.length})</div>
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[640px] text-[12.5px]">
              <thead className="bg-panel2 text-left text-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Model</th>
                  <th className="px-3 py-2 font-medium">Tier</th>
                  <th className="px-3 py-2 text-right font-medium">$/1M in · out</th>
                  <th className="px-3 py-2 text-right font-medium">Est. cost</th>
                  <th className="px-3 py-2 font-medium">Fit</th>
                  <th className="px-3 py-2 font-medium">Status</th>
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
                          <span className="text-warn">
                            short: {Object.entries(m.shortfalls).map(([k, v]) => `${k} −${v}`).join(", ")}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-muted">
                        {best ? <Badge tone="violet">best</Badge> : alt ? <Badge tone="blue">alternative</Badge> : notRec(m.model_id) || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11.5px] text-muted">
            Sorted cheapest first. Fit compares each model&apos;s capability ratings (RightPick assumptions) with Evaluator 1&apos;s factor
            ratings. Prices are verified list prices.
          </p>
        </div>
      </CardBody>
    </Card>
  );
}

export function RecommendCostPanel({ res }: { res: RecommendResult }) {
  const c = res.cost!;
  const e1 = res.evaluator_1!;
  const e2 = res.evaluator_2!;
  const est = e2.estimate;
  return (
    <Card>
      <CardHeader step="Cost" title="Cost of this recommendation" subtitle="Nothing is executed in the MVP. These are the two evaluator calls, plus an estimate." />
      <CardBody className="space-y-4">
        <table className="w-full text-[13px]">
          <thead className="text-left text-[11.5px] uppercase tracking-wide text-muted">
            <tr>
              <th className="pb-2 font-medium">RightPick call</th>
              <th className="pb-2 text-right font-medium">Billed</th>
              <th className="pb-2 text-right font-medium">List price</th>
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {[
              ["Evaluator 1 · " + e1.evaluator.name, c.evaluator_1],
              ["Evaluator 2 · " + e2.evaluator.name, c.evaluator_2],
            ].map(([l, v]) => (
              <tr key={l as string} className="border-t border-line">
                <td className="py-2 font-sans text-muted">{l as string}</td>
                <td className="py-2 text-right text-ink">{usd((v as { billed_cost_usd: number }).billed_cost_usd)}</td>
                <td className="py-2 text-right text-muted">{usd((v as { list_cost_usd: number }).list_cost_usd)}</td>
              </tr>
            ))}
            <tr className="border-t border-line font-semibold">
              <td className="py-2 font-sans text-ink">Total</td>
              <td className="py-2 text-right text-ink">{usd(c.total_billed_cost_usd)}</td>
              <td className="py-2 text-right text-ink">{usd(c.total_list_cost_usd)}</td>
            </tr>
          </tbody>
        </table>
        <div className="rounded-lg border border-line bg-panel2 p-4">
          <div className="text-[11.5px] uppercase tracking-wide text-muted">Estimated cost to run this task</div>
          <div className="mt-2 grid grid-cols-2 gap-4">
            <Stat label={`Recommended · ${e2.best_model.model_id}`} value={usd(est.best_model_est_cost_usd)} />
            <Stat label={`Baseline · ${est.baseline_model_id}`} value={usd(est.baseline_est_cost_usd)} />
          </div>
          {est.est_savings_pct !== null && (
            <div className={cn("mt-3 font-mono text-lg font-semibold", est.est_savings_pct >= 0 ? "text-ok" : "text-bad")}>
              ≈ {est.est_savings_pct}% {est.est_savings_pct >= 0 ? "cheaper" : "more expensive"} than the baseline (estimated)
            </div>
          )}
          <p className="mt-1 text-[12px] text-muted">{est.note}</p>
        </div>
        <p className="text-[12px] text-muted">Running the task on the recommended model, with actual costs, is Phase 2.</p>
      </CardBody>
    </Card>
  );
}
