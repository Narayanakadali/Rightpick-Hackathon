"use client";

import { useEffect, useState } from "react";
import { API_URL, getJSON } from "@/lib/api";
import { cn } from "./ui";

interface Health {
  mock_mode: boolean;
  models_available: number;
  models_total: number;
  models_in_catalogue?: number;
  evaluators: Record<string, { model_id: string; available: boolean }[]>;
}

export function StatusPill() {
  const [h, setH] = useState<Health | null | undefined>(undefined);
  useEffect(() => {
    getJSON<Health>("/health").then(setH);
  }, []);

  const evOk = h && Object.values(h.evaluators).every((c) => c.some((x) => x.available));
  const label =
    h === undefined ? "Checking API…" : h === null ? "API offline" : h.mock_mode ? "MOCK MODE" : evOk ? "API online" : "Evaluators unavailable";
  const tone = h === undefined ? "bg-muted" : h === null || !evOk ? "bg-bad" : h.mock_mode ? "bg-warn" : "bg-ok";

  return (
    <div className="flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-[12px] text-muted" title={API_URL}>
      <span className={cn("h-2 w-2 rounded-full", tone)} />
      <span className="text-ink">{label}</span>
      {h && (
        <span className="hidden font-mono sm:inline">
          · {h.models_in_catalogue ?? h.models_total} models
        </span>
      )}
    </div>
  );
}
