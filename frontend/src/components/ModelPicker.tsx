"use client";

import { useEffect, useState } from "react";
import { getJSON } from "@/lib/api";
import { cn } from "./ui";

export interface PickerModel {
  id: string;
  name: string;
  provider: string;
  tier: string;
  input_price: number;
  output_price: number;
  available: boolean;
  unavailable_reason?: string;
  billed_free: boolean;
}

const PROVIDER_LABEL: Record<string, string> = {
  google: "Google",
  groq: "Groq",
  anthropic: "Anthropic",
  openai: "OpenAI",
};
const ORDER = ["google", "groq", "anthropic", "openai"];

/** Lets the user choose which execution models RightPick may route to. */
export function ModelPicker({ selected, onChange }: { selected: string[]; onChange: (ids: string[]) => void }) {
  const [models, setModels] = useState<PickerModel[] | null>(null);
  const [evaluators, setEvaluators] = useState<{ label: string; chain: string[] }[]>([]);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    getJSON<{
      models: PickerModel[];
      evaluators: Record<string, { candidates: { name: string; available: boolean }[] }>;
    }>("/v1/models").then((d) => {
      if (!d) return;
      setModels(d.models);
      setEvaluators(
        Object.entries(d.evaluators).map(([k, v], i) => ({
          label: `Evaluator ${i + 1}${k === "task_analyst" ? " · analyses" : " · selects"}`,
          chain: v.candidates.filter((c) => c.available).map((c) => c.name),
        })),
      );
      onChange(d.models.filter((m) => m.available).map((m) => m.id));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!models) return <div className="text-[12.5px] text-muted">Loading models…</div>;

  const available = models.filter((m) => m.available);
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const groups = ORDER.map((p) => ({ p, items: models.filter((m) => m.provider === p) })).filter((g) => g.items.length);

  return (
    <div className="rounded-lg border border-line bg-panel2/60">
      <div className="flex flex-wrap items-center gap-3 px-3 py-2">
        <button onClick={() => setOpen(!open)} className="text-[12.5px] font-medium text-ink">
          {open ? "▾" : "▸"} Models you have access to
        </button>
        <span className="font-mono text-[12px] text-muted">
          {selected.length}/{available.length} selected
        </span>
        <span className="text-[12px] text-muted">RightPick chooses the best fit only among these.</span>
        <div className="ml-auto flex gap-1.5">
          <button
            onClick={() => onChange(available.map((m) => m.id))}
            className="rounded-md border border-line px-2 py-0.5 text-[11.5px] text-muted hover:text-ink"
          >
            All
          </button>
          <button
            onClick={() => onChange([])}
            className="rounded-md border border-line px-2 py-0.5 text-[11.5px] text-muted hover:text-ink"
          >
            None
          </button>
        </div>
      </div>
      {evaluators.length > 0 && (
        <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line px-3 py-2 text-[11.5px] text-muted">
          <span>Evaluators always run (separate from your selection):</span>
          {evaluators.map((e) => (
            <span key={e.label}>
              <span className="text-ink">{e.label}:</span> {e.chain.join(" → fallback ")}
            </span>
          ))}
        </div>
      )}
      {open && (
        <div className="grid gap-3 border-t border-line px-3 py-3 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map((g) => (
            <div key={g.p}>
              <div className="mb-1.5 text-[11px] uppercase tracking-wide text-muted">{PROVIDER_LABEL[g.p] ?? g.p}</div>
              <div className="space-y-1.5">
                {g.items.map((m) => {
                  const on = selected.includes(m.id);
                  return (
                    <label
                      key={m.id}
                      title={m.available ? `$${m.input_price} in · $${m.output_price} out per 1M` : m.unavailable_reason}
                      className={cn(
                        "flex items-center gap-2 rounded-md border px-2 py-1.5 text-[12.5px]",
                        !m.available
                          ? "cursor-not-allowed border-line text-muted/50"
                          : on
                            ? "cursor-pointer border-accent/40 bg-accent/10 text-ink"
                            : "cursor-pointer border-line text-muted hover:text-ink",
                      )}
                    >
                      <input
                        type="checkbox"
                        className="accent-accent"
                        checked={on}
                        disabled={!m.available}
                        onChange={() => toggle(m.id)}
                      />
                      <span className="min-w-0 flex-1 truncate">{m.name}</span>
                      <span className="shrink-0 text-[10.5px] text-muted">
                        {!m.available ? "no key" : m.billed_free ? "free" : m.tier}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
