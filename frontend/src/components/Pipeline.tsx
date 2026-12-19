import type { Attempt, CostBreakdown, Evaluator1, Evaluator2, Execution } from "@/lib/api";
import { FACTOR_LABELS, usd } from "@/lib/api";
import { Badge, Card, CardBody, CardHeader, FactorBar, Stat, cn, levelTone } from "./ui";

function Attempts({ items }: { items?: Attempt[] }) {
  if (!items?.length) return null;
  return (
    <div className="mt-3 rounded-lg border border-warn/25 bg-warn/5 px-3 py-2 text-[12.5px] text-warn">
      {items.map((a, i) => (
        <div key={i}>
          <span className="font-mono">{a.model_id}</span>: {a.error}
        </div>
      ))}
    </div>
  );
}

function ModelTag({ name, id, fallback }: { name: string; id: string; fallback?: boolean }) {
  return (
    <div className="text-right">
      <div className="text-[13px] font-medium text-ink">{name}</div>
      <div className="font-mono text-[11px] text-muted">{id}</div>
      {fallback && (
        <div className="mt-1">
          <Badge tone="amber">fallback model</Badge>
        </div>
      )}
    </div>
  );
}

export function Evaluator1Panel({ e1 }: { e1: Evaluator1 }) {
  const a = e1.assessment;
  return (
    <Card>
      <CardHeader
        step="Step 1 · Evaluator 1 — Task Analyst"
        title="Task understanding & complexity"
        subtitle={a.task_summary}
        right={<ModelTag name={e1.evaluator.name} id={e1.evaluator.model_id} fallback={e1.evaluator.is_fallback} />}
      />
      <CardBody className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <div className="space-y-4">
          <div className="rounded-xl border border-line bg-panel2 p-4 text-center">
            <div className="text-[11.5px] uppercase tracking-wide text-muted">Complexity score</div>
            <div className="mt-1 font-mono text-5xl font-semibold tabular-nums text-ink">{Math.round(a.complexity_score)}</div>
            <div className="text-[12px] text-muted">out of 100</div>
            <div className="mt-2">
              <Badge tone={levelTone(a.complexity_level)}>{a.complexity_level} complexity</Badge>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Domain" value={a.domain} />
            <Stat label="Confidence" value={a.confidence} />
            <Stat label="Suggested tier" value={a.recommended_tier} />
            <Stat label="Expected output" value={`${a.expected_output_tokens} tok`} />
          </div>
          <div
            className={cn(
              "rounded-lg border px-3 py-2 text-[12px]",
              a.score_check.consistent ? "border-ok/25 bg-ok/5 text-ok" : "border-warn/25 bg-warn/5 text-warn",
            )}
          >
            Formula check: {a.score_check.formula_score}
            {a.score_check.evaluator_score !== null && <> vs evaluator {a.score_check.evaluator_score}</>}
            {a.score_check.consistent ? " · consistent" : " · differs by more than 10"}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between text-[12px] text-muted">
            <span>Factor ratings (0–10) with domain weights</span>
            <span className="font-mono">{a.score_check.formula}</span>
          </div>
          <div className="space-y-3">
            {a.score_check.breakdown.map((b) => (
              <div key={b.factor}>
                <div className="flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="text-ink">{FACTOR_LABELS[b.factor] ?? b.factor}</span>
                  <span className="font-mono text-[12px] text-muted tabular-nums">
                    {b.rating}/10 × {b.weight} → <span className="text-ink">+{b.contribution}</span>
                  </span>
                </div>
                <div className="mt-1.5">
                  <FactorBar value={b.rating} />
                </div>
                {a.factor_reasons?.[b.factor] && <p className="mt-1 text-[12px] text-muted">{a.factor_reasons[b.factor]}</p>}
              </div>
            ))}
          </div>

          {a.subtasks.length > 0 && (
            <div className="mt-6">
              <div className="mb-2 text-[12px] uppercase tracking-wide text-muted">Subtasks ({a.subtasks.length})</div>
              <div className="space-y-2">
                {a.subtasks.map((s, i) => (
                  <div key={i} className="flex items-start justify-between gap-4 rounded-lg border border-line bg-panel2 px-3 py-2">
                    <div className="min-w-0">
                      <div className="text-[13px] text-ink">{s.description}</div>
                      {s.difficulty_note && <div className="text-[12px] text-muted">{s.difficulty_note}</div>}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge>{s.domain}</Badge>
                      <span className="font-mono text-[13px] tabular-nums text-ink">{s.score}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {a.required_capabilities.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-1.5">
              {a.required_capabilities.map((c) => (
                <Badge key={c} tone="blue">
                  {c}
                </Badge>
              ))}
            </div>
          )}
          {a.explanation && <p className="mt-4 text-[13px] leading-relaxed text-muted">{a.explanation}</p>}
          <Attempts items={e1.failed_attempts} />
        </div>
      </CardBody>
    </Card>
  );
}

export function Evaluator2Panel({ e2 }: { e2: Evaluator2 }) {
  const d = e2.decision;
  const finalId = e2.final_model?.model_id;
  const rejectedReason = (id: string) => d.rejected.find((r) => r.model_id === id)?.reason;
  return (
    <Card>
      <CardHeader
        step="Step 2 · Evaluator 2 — Model Selector"
        title="Best-fit model decision"
        subtitle="Reads Evaluator 1's assessment and the task, then weighs capability against cost."
        right={<ModelTag name={e2.evaluator.name} id={e2.evaluator.model_id} fallback={e2.evaluator.is_fallback} />}
      />
      <CardBody className="space-y-5">
        <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
          <div className="rounded-xl border border-violet/30 bg-violet/[0.07] p-4">
            <div className="text-[11.5px] uppercase tracking-wide text-violet">Selected model</div>
            <div className="mt-1 text-xl font-semibold text-ink">{e2.final_model?.name ?? "None — checks failed"}</div>
            {e2.final_model && (
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="font-mono text-[12px] text-muted">{e2.final_model.model_id}</span>
                <Badge>{e2.final_model.tier}</Badge>
                {e2.final_model.free_tier && <Badge tone="green">free tier</Badge>}
                {e2.guardrails.used === "runner_up" && <Badge tone="amber">runner-up used</Badge>}
              </div>
            )}
            <p className="mt-3 text-[13px] leading-relaxed text-ink/90">{d.fit_reasoning}</p>
            {d.cost_reasoning && <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{d.cost_reasoning}</p>}
            {d.upgrade_reason && <p className="mt-2 text-[12.5px] text-warn">Reason for choosing above the default: {d.upgrade_reason}</p>}
          </div>
          <div className="grid grid-cols-2 content-start gap-4">
            <Stat label="Runner-up" value={<span className="text-[13px]">{d.runner_up_model_id || "—"}</span>} />
            <Stat label="Confidence" value={d.confidence || "—"} />
            <Stat label="Expected quality" value={d.expected_quality || "—"} />
            <Stat
              label="Agrees with E1 tier"
              value={d.agrees_with_evaluator_1_tier === null || d.agrees_with_evaluator_1_tier === undefined ? "—" : d.agrees_with_evaluator_1_tier ? "yes" : "no"}
            />
            <div className="col-span-2 rounded-lg border border-line bg-panel2 px-3 py-2 text-[12px] text-muted">
              Guardrail: <span className="text-ink">{e2.guardrails.selected_check}</span>
              {e2.guardrails.runner_up_check && (
                <>
                  {" "}· runner-up: <span className="text-ink">{e2.guardrails.runner_up_check}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {e2.fit_check && (
          <div className="grid gap-3 rounded-xl border border-line bg-panel2 p-4 md:grid-cols-[1fr_auto]">
            <div>
              <div className="text-[11.5px] uppercase tracking-wide text-muted">Fit check (code)</div>
              <div className="mt-1 text-[13px] text-ink">
                Recommended default: <span className="font-mono">{e2.fit_check.recommended_default ?? "—"}</span>
                <span className="text-muted"> · {e2.fit_check.basis}</span>
              </div>
              <div className="mt-1 text-[12.5px] text-muted">{e2.fit_check.note}</div>
            </div>
            <div className="flex flex-wrap content-start gap-1.5 md:justify-end">
              {e2.fit_check.final_meets_requirements ? (
                <Badge tone="green">meets all requirements</Badge>
              ) : (
                <Badge tone="amber">
                  short by {Object.entries(e2.fit_check.final_shortfalls ?? {}).map(([k, v]) => `${k} ${v}`).join(", ") || "—"}
                </Badge>
              )}
              {e2.fit_check.default_rule_applied && <Badge tone="blue">default applied</Badge>}
              {!!e2.fit_check.extra_list_cost_vs_default_usd && e2.fit_check.extra_list_cost_vs_default_usd > 0 && (
                <Badge tone="amber">+{usd(e2.fit_check.extra_list_cost_vs_default_usd)} vs default</Badge>
              )}
            </div>
          </div>
        )}

        <div>
          <div className="mb-2 text-[12px] uppercase tracking-wide text-muted">Models considered</div>
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-[12.5px]">
              <thead className="bg-panel2 text-left text-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Model</th>
                  <th className="px-3 py-2 font-medium">Tier</th>
                  <th className="px-3 py-2 text-right font-medium">$/1M in · out</th>
                  <th className="px-3 py-2 text-right font-medium">Est. list cost</th>
                  <th className="px-3 py-2 font-medium">Fit</th>
                  <th className="px-3 py-2 font-medium">Evaluator 2&apos;s view</th>
                </tr>
              </thead>
              <tbody>
                {e2.catalogue.map((m) => {
                  const chosen = m.model_id === finalId;
                  return (
                    <tr key={m.model_id} className={cn("border-t border-line", chosen && "bg-violet/[0.08]")}>
                      <td className="px-3 py-2">
                        <div className="text-ink">{m.name}</div>
                        <div className="font-mono text-[11px] text-muted">{m.model_id}</div>
                      </td>
                      <td className="px-3 py-2 text-muted">{m.tier}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-muted">
                        {m.input_price_per_1M} · {m.output_price_per_1M}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-ink">{usd(m.estimated_list_cost_usd_for_this_task)}</td>
                      <td className="px-3 py-2">
                        {m.meets_requirements === undefined ? (
                          "—"
                        ) : m.meets_requirements ? (
                          <span className="text-ok">✓ meets</span>
                        ) : (
                          <span className="text-warn" title="capability shortfall vs Evaluator 1's ratings">
                            short: {Object.entries(m.shortfalls ?? {}).map(([k, v]) => `${k} −${v}`).join(", ")}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-muted">
                        {chosen ? <Badge tone="violet">selected</Badge> : rejectedReason(m.model_id) || (m.model_id === d.runner_up_model_id ? "runner-up" : "—")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11.5px] text-muted">
            Sorted cheapest first. Fit compares each model&apos;s capability ratings (RightPick assumptions) with Evaluator 1&apos;s
            factor ratings. Only models you selected and can access are shown to Evaluator 2.
          </p>
        </div>
        <Attempts items={e2.failed_attempts} />
      </CardBody>
    </Card>
  );
}

export function ExecutionPanel({ ex }: { ex: Execution }) {
  return (
    <Card>
      <CardHeader
        step="Step 3 · Execution"
        title={ex.success ? `Response from ${ex.name}` : "Execution failed"}
        subtitle={ex.success ? `${ex.provider} · ${ex.latency_ms} ms · tokens reported by provider` : ex.error}
        right={
          ex.success && (
            <div className="flex gap-2">
              {ex.is_fallback && <Badge tone="amber">runner-up after failure</Badge>}
              {ex.cost?.free_tier && <Badge tone="green">free tier</Badge>}
            </div>
          )
        }
      />
      <CardBody>
        {ex.success ? (
          <>
            <div className="max-h-[480px] overflow-auto whitespace-pre-wrap rounded-lg border border-line bg-panel2 p-4 text-[13.5px] leading-relaxed text-ink">
              {ex.output || <span className="text-warn">{ex.empty_output_note}</span>}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-4">
              <Stat label="Input tokens" value={ex.usage?.input_tokens ?? "—"} />
              <Stat label="Output tokens" value={ex.usage?.output_tokens ?? "—"} />
              <Stat label="List cost" value={usd(ex.cost?.list_cost_usd)} />
            </div>
          </>
        ) : null}
        <Attempts items={ex.failed_attempts} />
      </CardBody>
    </Card>
  );
}

export function CostPanel({ cost, e1, e2, ex }: { cost: CostBreakdown; e1: Evaluator1; e2: Evaluator2; ex?: Execution }) {
  const rows = [
    { label: "Evaluator 1 · " + e1.evaluator.name, c: cost.lines.evaluator_1 },
    { label: "Evaluator 2 · " + e2.evaluator.name, c: cost.lines.evaluator_2 },
    { label: "Execution · " + (ex?.success ? ex.name : "not run"), c: cost.lines.execution },
  ];
  const saved = cost.savings_vs_baseline_list_pct;
  return (
    <Card>
      <CardHeader step="Cost" title="Cost breakdown" subtitle="Billed = what you pay (free tier = $0). List = same tokens at paid list prices." />
      <CardBody className="space-y-4">
        <table className="w-full text-[13px]">
          <thead className="text-left text-[11.5px] uppercase tracking-wide text-muted">
            <tr>
              <th className="pb-2 font-medium">Item</th>
              <th className="pb-2 text-right font-medium">Billed</th>
              <th className="pb-2 text-right font-medium">List price</th>
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {rows.map((r) => (
              <tr key={r.label} className="border-t border-line">
                <td className="py-2 font-sans text-muted">{r.label}</td>
                <td className="py-2 text-right text-ink">{usd(r.c.billed_cost_usd)}</td>
                <td className="py-2 text-right text-muted">{usd(r.c.list_cost_usd)}</td>
              </tr>
            ))}
            <tr className="border-t border-line font-semibold">
              <td className="py-2 font-sans text-ink">RightPick total</td>
              <td className="py-2 text-right text-ink">{usd(cost.total_billed_cost_usd)}</td>
              <td className="py-2 text-right text-ink">{usd(cost.total_list_cost_usd)}</td>
            </tr>
            {cost.baseline_cost_usd != null && (
              <tr className="border-t border-line">
                <td className="py-2 font-sans text-muted">
                  Baseline · {cost.baseline_model_id} <Badge tone={cost.baseline_cost_type === "actual" ? "green" : "amber"}>{cost.baseline_cost_type}</Badge>
                </td>
                <td className="py-2 text-right text-muted">—</td>
                <td className="py-2 text-right text-ink">{usd(cost.baseline_cost_usd)}</td>
              </tr>
            )}
          </tbody>
        </table>
        {saved !== undefined && (
          <div className={cn("rounded-lg border px-4 py-3", saved >= 0 ? "border-ok/25 bg-ok/5" : "border-bad/25 bg-bad/5")}>
            <div className={cn("font-mono text-lg font-semibold tabular-nums", saved >= 0 ? "text-ok" : "text-bad")}>
              {saved >= 0 ? `${saved}% cheaper` : `${Math.abs(saved)}% more expensive`} than baseline ({cost.baseline_cost_type})
            </div>
            <div className="mt-1 text-[12px] text-muted">{cost.savings_basis}</div>
          </div>
        )}
        {cost.baseline_note && <p className="text-[12px] text-muted">{cost.baseline_note}</p>}
        {cost.quality_note && <p className="text-[12px] text-muted">{cost.quality_note}</p>}
      </CardBody>
    </Card>
  );
}
