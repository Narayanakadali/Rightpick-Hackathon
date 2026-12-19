"use client";

import { useEffect, useState } from "react";
import { getJSON } from "@/lib/api";

interface M {
  id: string;
  name: string;
  provider: string;
  tier: string;
  input_price: number;
  output_price: number;
  capabilities?: Record<string, number>;
}

const W = 760;
const H = 360;
const P = { l: 52, r: 24, t: 18, b: 44 };
const X_MIN = 0.2;
const X_MAX = 60;
const Y_MIN = 3;
const Y_MAX = 10.5;

const x = (v: number) => P.l + ((Math.log10(v) - Math.log10(X_MIN)) / (Math.log10(X_MAX) - Math.log10(X_MIN))) * (W - P.l - P.r);
const y = (v: number) => P.t + (1 - (v - Y_MIN) / (Y_MAX - Y_MIN)) * (H - P.t - P.b);

function avg(c?: Record<string, number>) {
  const v = Object.values(c ?? {});
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
}

/** Scatter: average capability rating vs output price (log scale) for every catalogue model. */
export function ModelMap() {
  const [models, setModels] = useState<M[] | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  useEffect(() => {
    getJSON<{ models: M[] }>("/v1/models").then((d) => setModels(d?.models ?? []));
  }, []);

  if (models === null) return <div className="h-[360px] animate-pulse rounded-lg bg-ink/[0.04]" />;
  if (!models.length) return <p className="text-[13px] text-muted">Model data unavailable — is the API running?</p>;

  const pts = models
    .map((m) => ({ ...m, a: avg(m.capabilities) }))
    .sort((p, q) => p.output_price - q.output_price);
  const h = pts.find((p) => p.id === hover);

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[620px]" role="img" aria-label="Average capability versus output price for each model">
        {[4, 5, 6, 7, 8, 9, 10].map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={1} />
            <text x={P.l - 10} y={y(t) + 4} textAnchor="end" fontSize={11} fill="var(--muted)">{t}</text>
          </g>
        ))}
        {[0.3, 1, 3, 10, 40].map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={P.t} y2={H - P.b} stroke="var(--line)" strokeWidth={1} strokeDasharray="2 4" />
            <text x={x(t)} y={H - P.b + 18} textAnchor="middle" fontSize={11} fill="var(--muted)">${t}</text>
          </g>
        ))}
        <text x={(W + P.l) / 2} y={H - 6} textAnchor="middle" fontSize={11.5} fill="var(--muted)">Output price per 1M tokens (log scale) →</text>
        <text x={14} y={(H - P.b) / 2} textAnchor="middle" fontSize={11.5} fill="var(--muted)" transform={`rotate(-90 14 ${(H - P.b) / 2})`}>
          Avg capability (0–10) →
        </text>
        {pts.map((p) => (
          <g key={p.id} onMouseEnter={() => setHover(p.id)} onMouseLeave={() => setHover(null)} style={{ cursor: "default" }}>
            <circle cx={x(p.output_price)} cy={y(p.a)} r={14} fill="transparent" />
            <circle
              cx={x(p.output_price)}
              cy={y(p.a)}
              r={hover === p.id ? 7 : 5.5}
              fill="var(--accent)"
              stroke="var(--panel)"
              strokeWidth={2}
            />
          </g>
        ))}
        {h && (
          <g pointerEvents="none">
            <rect
              x={Math.min(x(h.output_price) + 10, W - 210)}
              y={Math.max(y(h.a) - 46, 4)}
              width={200}
              height={40}
              rx={6}
              fill="var(--panel)"
              stroke="var(--line)"
            />
            <text x={Math.min(x(h.output_price) + 20, W - 200)} y={Math.max(y(h.a) - 28, 22)} fontSize={12} fontWeight={600} fill="var(--ink)">
              {h.name}
            </text>
            <text x={Math.min(x(h.output_price) + 20, W - 200)} y={Math.max(y(h.a) - 13, 37)} fontSize={11} fill="var(--muted)">
              ${h.input_price} / ${h.output_price} per 1M · avg {h.a.toFixed(1)}
            </text>
          </g>
        )}
      </svg>
      <table className="mt-3 w-full text-[12px]">
        <caption className="mb-1 text-left text-[11.5px] text-muted">Same data as a table (hover a point above for details)</caption>
        <thead className="text-left text-muted">
          <tr className="border-b border-line">
            <th className="py-1.5 font-medium">Model</th>
            <th className="py-1.5 font-medium">Provider</th>
            <th className="py-1.5 font-medium">Tier</th>
            <th className="py-1.5 text-right font-medium">$/1M out</th>
            <th className="py-1.5 text-right font-medium">Avg capability</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {pts.map((p) => (
            <tr key={p.id} className={`border-b border-line last:border-0 ${hover === p.id ? "bg-accent/10" : ""}`} onMouseEnter={() => setHover(p.id)} onMouseLeave={() => setHover(null)}>
              <td className="py-1.5 text-ink">{p.name}</td>
              <td className="py-1.5 text-muted">{p.provider}</td>
              <td className="py-1.5 text-muted">{p.tier}</td>
              <td className="py-1.5 text-right font-mono text-ink">${p.output_price}</td>
              <td className="py-1.5 text-right font-mono text-ink">{p.a.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
