export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

export type Factors = Record<string, number>;

export interface CostLine {
  billed_cost_usd: number;
  list_cost_usd: number;
  free_tier?: boolean;
}

export interface EvaluatorInfo {
  role: string;
  model_id: string;
  name: string;
  provider: string;
  is_fallback?: boolean;
}

export interface Attempt {
  model_id: string;
  error: string;
  status?: number;
}

export interface Assessment {
  task_summary: string;
  domain: string;
  subtasks: Array<{
    description: string;
    domain: string;
    difficulty_note: string;
    score: number;
  } & Factors>;
  factors: Factors;
  factor_reasons: Record<string, string>;
  complexity_score: number;
  complexity_level: "low" | "medium" | "high";
  score_check: {
    formula_score: number;
    evaluator_score: number | null;
    difference: number | null;
    consistent: boolean;
    breakdown: { factor: string; rating: number; weight: number; contribution: number }[];
    formula: string;
  };
  required_capabilities: string[];
  recommended_tier: string;
  expected_output_tokens: number;
  confidence: string;
  explanation: string;
}

export interface Evaluator1 {
  evaluator: EvaluatorInfo;
  assessment: Assessment;
  usage: { input_tokens: number; output_tokens: number };
  cost: CostLine;
  failed_attempts: Attempt[];
  mock: boolean;
}

export interface RecCard {
  model_id: string;
  name: string;
  provider: string;
  tier: string;
  input_price: number;
  output_price: number;
  estimated_list_cost_usd: number;
  meets_requirements: boolean;
  shortfalls: Record<string, number>;
  reason: string | null;
  source: string | null;
}

export interface RecCatalogueRow {
  model_id: string;
  capabilities?: Record<string, number>;
  provider: string;
  tier: string;
  price_in_out_per_1M: [number, number];
  est_list_cost_usd: number;
  meets_requirements: boolean;
  shortfalls: Record<string, number>;
}

export interface Recommender {
  evaluator: EvaluatorInfo;
  best_model: RecCard;
  alternatives: RecCard[];
  decision: {
    evaluator_2_choice: string;
    fit_reasoning: string;
    cost_reasoning: string;
    upgrade_reason: string;
    not_recommended: { model_id: string; reason: string }[];
    agrees_with_evaluator_1_tier: boolean | null;
    confidence: string;
    overridden_by_code?: boolean;
  };
  fit_check: { recommended_default: string; basis: string; note: string; default_rule_applied: boolean };
  catalogue: RecCatalogueRow[];
  mode: "open" | "selected";
  estimate: {
    baseline_model_id: string | null;
    best_model_est_cost_usd: number;
    baseline_est_cost_usd: number | null;
    est_savings_pct: number | null;
    note: string;
  };
  usage: { input_tokens: number; output_tokens: number };
  cost: CostLine;
  failed_attempts: Attempt[];
}

export interface RecommendResult {
  mock: boolean;
  mode?: string;
  evaluator_1?: Evaluator1;
  evaluator_2?: Recommender;
  token_estimate?: { input_tokens: number; output_tokens: number };
  decision_latency_ms?: number;
  cost?: {
    evaluator_1: CostLine;
    evaluator_2: CostLine;
    total_billed_cost_usd: number;
    total_list_cost_usd: number;
    note: string;
  };
  logged?: boolean;
}

export async function callRecommend(body: {
  task: string;
  max_cost_usd?: number | null;
  allowed_models?: string[] | null;
}): Promise<{ data: RecommendResult | null; error: ApiError | null }> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/v1/recommend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return { data: null, error: { error: `Cannot reach the RightPick API at ${API_URL}. Is the backend running?` } };
  }
  const json = await res.json().catch(() => null);
  if (res.ok) return { data: json as RecommendResult, error: null };
  const detail = json?.detail;
  if (detail && typeof detail === "object") {
    const { error, stage, attempts, ...partial } = detail;
    return { data: Object.keys(partial).length ? (partial as RecommendResult) : null, error: { error, stage, attempts } };
  }
  return { data: null, error: { error: typeof detail === "string" ? detail : `Request failed (HTTP ${res.status})` } };
}

export interface ApiError {
  error: string;
  stage?: string;
  attempts?: Attempt[];
}

export async function getJSON<T>(path: string): Promise<T | null> {
  try {
    const r = await fetch(`${API_URL}${path}`, { cache: "no-store" });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

export const FACTOR_LABELS: Record<string, string> = {
  reasoning_depth: "Reasoning depth",
  domain_expertise: "Domain expertise",
  accuracy_criticality: "Accuracy criticality",
  multi_step: "Multi-step",
  output_complexity: "Output complexity",
  context_dependency: "Context dependency",
};

export function usd(v: number | null | undefined, digits = 6): string {
  if (v === null || v === undefined) return "—";
  return `$${v.toFixed(digits)}`;
}
