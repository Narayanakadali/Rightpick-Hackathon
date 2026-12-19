import type { ReactNode } from "react";

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-xl border border-line bg-panel shadow-[0_1px_0_rgba(255,255,255,0.03)_inset]", className)}>
      {children}
    </div>
  );
}

export function CardHeader({
  step,
  title,
  subtitle,
  right,
}: {
  step?: string;
  title: string;
  subtitle?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
      <div className="min-w-0">
        {step && <div className="mb-1 font-mono text-[11px] uppercase tracking-wider text-accent">{step}</div>}
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        {subtitle && <div className="mt-0.5 text-[13px] text-muted">{subtitle}</div>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}

export function CardBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("px-5 py-4", className)}>{children}</div>;
}

const TONES = {
  neutral: "border-line bg-white/[0.03] text-muted",
  blue: "border-accent/30 bg-accent/10 text-accent",
  violet: "border-violet/30 bg-violet/10 text-violet",
  green: "border-ok/30 bg-ok/10 text-ok",
  amber: "border-warn/30 bg-warn/10 text-warn",
  red: "border-bad/30 bg-bad/10 text-bad",
} as const;

export type Tone = keyof typeof TONES;

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11.5px] font-medium", TONES[tone])}>
      {children}
    </span>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div>
      <div className="text-[11.5px] uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-1 font-mono text-[15px] text-ink tabular-nums">{value}</div>
      {hint && <div className="mt-0.5 text-[11.5px] text-muted">{hint}</div>}
    </div>
  );
}

export function FactorBar({ value, max = 10, tone = "blue" }: { value: number; max?: number; tone?: "blue" | "violet" }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
      <div className={cn("h-full rounded-full", tone === "blue" ? "bg-accent" : "bg-violet")} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function levelTone(level?: string): Tone {
  return level === "high" ? "red" : level === "medium" ? "amber" : "green";
}

export function Spinner() {
  return <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/20 border-t-white" />;
}
