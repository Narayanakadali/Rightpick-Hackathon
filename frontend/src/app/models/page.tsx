"use client";

import { useEffect, useState } from "react";
import { Badge, Card, CardBody, CardHeader } from "@/components/ui";
import { getJSON } from "@/lib/api";

interface Model {
  id: string;
  name: string;
  provider: string;
  tier?: string;
  input_price: number;
  output_price: number;
  context_window?: number;
  strengths?: string;
  available: boolean;
  unavailable_reason?: string;
  billed_free: boolean;
  free_tier?: boolean;
}

interface ModelsResponse {
  evaluators: Record<string, { role: string; candidates: Model[] }>;
  models: Model[];
  baseline_model_id: string | null;
  meta: { prices_verified_on?: string; price_unit?: string };
}

const PROVIDERS = ["google", "groq", "anthropic", "openai"];

function Avail({ m }: { m: Model }) {
  if (m.available) return <Badge tone="green">{m.billed_free ? "key set · free tier" : "key set"}</Badge>;
  return <Badge>{m.unavailable_reason ?? "no key"}</Badge>;
}

export default function ModelsPage() {
  const [data, setData] = useState<ModelsResponse | null | undefined>(undefined);
  useEffect(() => {
    getJSON<ModelsResponse>("/v1/models").then(setData);
  }, []);

  if (data === undefined) return <p className="text-muted">Loading…</p>;
  if (data === null) return <p className="text-bad">Could not load models — is the API running?</p>;

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-2xl font-semibold tracking-tight">Model catalogue</h1>
        <p className="mt-1 text-[14px] text-muted">
          Prices are paid list prices per 1M tokens (input · output), verified {data.meta.prices_verified_on}. On a provider&apos;s free
          tier the billed cost is $0. Baseline for cost comparison: <span className="font-mono text-ink">{data.baseline_model_id}</span>.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {Object.entries(data.evaluators).map(([key, ev], i) => (
          <Card key={key}>
            <CardHeader step={`Evaluator ${i + 1}`} title={ev.role.split("—")[1]?.split(":")[0]?.trim() || ev.role} subtitle={ev.role.split(":")[1]} />
            <CardBody className="space-y-2">
              {ev.candidates.map((c, j) => (
                <div key={c.id} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-panel2 px-3 py-2">
                  <div>
                    <div className="text-[13px] text-ink">
                      {c.name} <span className="text-muted">· {j === 0 ? "primary" : "fallback"}</span>
                    </div>
                    <div className="font-mono text-[11px] text-muted">{c.id}</div>
                  </div>
                  <Avail m={c} />
                </div>
              ))}
            </CardBody>
          </Card>
        ))}
      </section>

      <section>
        <h2 className="text-[15px] font-semibold">Model catalogue ({data.models.length})</h2>
        <p className="mb-3 mt-1 text-[12.5px] text-muted">
          Every model can be recommended — no API key is needed for that. The key badge only matters for Phase 2, when RightPick
          also runs the task.
        </p>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...data.models]
            .sort((a, b) => PROVIDERS.indexOf(a.provider) - PROVIDERS.indexOf(b.provider))
            .map((m) => (
              <Card key={m.id}>
                <CardBody className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[14px] font-medium text-ink">{m.name}</div>
                      <div className="font-mono text-[11px] text-muted">{m.id}</div>
                    </div>
                    <Badge tone={m.tier === "frontier" || m.tier === "high-capability" ? "violet" : m.tier === "mid" ? "blue" : "neutral"}>{m.tier}</Badge>
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-muted">{m.strengths}</p>
                  <div className="flex items-center justify-between font-mono text-[12px] tabular-nums text-muted">
                    <span>
                      ${m.input_price} · ${m.output_price}
                    </span>
                    <span>{m.context_window?.toLocaleString()} ctx</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{m.provider}</Badge>
                    <Avail m={m} />
                  </div>
                </CardBody>
              </Card>
            ))}
        </div>
      </section>
    </div>
  );
}
