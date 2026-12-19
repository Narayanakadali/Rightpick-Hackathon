/** Evaluator 1 (Task Analyst) panel: complexity score, factor breakdown, subtasks and reasoning. */
import type { Attempt, Evaluator1 } from "@/lib/api";
import { FACTOR_LABELS } from "@/lib/api";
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
