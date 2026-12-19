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

export interface CatalogueEntry {
  model_id: string;
  name: string;
  provider: string;
  tier: string;
  input_price_per_1M: number;
  output_price_per_1M: number;
  context_window: number;
  strengths: string;
  estimated_list_cost_usd_for_this_task: number;
  capabilities?: Record<string, number>;
  meets_requirements?: boolean;
  shortfalls?: Record<string, number>;
}

export interface Evaluator2 {
  evaluator: EvaluatorInfo;
  decision: {
    selected_model_id: string;
    runner_up_model_id: string;
    fit_reasoning: string;
    cost_reasoning: string;
    agrees_with_evaluator_1_tier: boolean | null;
    rejected: { model_id: string; reason: string }[];
    expected_quality: string;
    confidence: string;
    upgrade_reason?: string;
  };
  fit_check?: {
    recommended_default: string | null;
    basis: string;
    any_model_meets_all_requirements: boolean;
    final_meets_requirements: boolean;
    final_shortfalls: Record<string, number> | null;
    extra_list_cost_vs_default_usd: number | null;
    default_rule_applied: boolean;
    note: string;
  };
  guardrails: { selected_check: string; used: string; runner_up_check?: string };
  final_model: null | {
    model_id: string;
    name: string;
    provider: string;
    tier: string;
    estimated_list_cost_usd: number;
    free_tier: boolean;
  };
  catalogue: CatalogueEntry[];
  usage: { input_tokens: number; output_tokens: number };
  cost: CostLine;
  failed_attempts: Attempt[];
}

export interface Execution {
  success: boolean;
  model_id?: string;
  name?: string;
  provider?: string;
  output?: string;
  empty_output_note?: string | null;
  latency_ms?: number;
  usage?: { input_tokens: number; output_tokens: number; source: string };
  cost?: CostLine;
  is_fallback?: boolean;
  failed_attempts?: Attempt[];
  error?: string;
}

export interface CostBreakdown {
  lines: { evaluator_1: CostLine; evaluator_2: CostLine; execution: CostLine };
  total_billed_cost_usd: number;
  total_list_cost_usd: number;
  baseline_model_id: string | null;
  baseline_cost_usd?: number | null;
  baseline_cost_type?: string | null;
  baseline_note?: string;
  savings_vs_baseline_list_usd?: number;
  savings_vs_baseline_list_pct?: number;
  savings_basis?: string;
  quality_note?: string;
}

export interface RouteResult {
  mock: boolean;
  evaluator_1?: Evaluator1;
  evaluator_2?: Evaluator2;
  token_estimate?: { input_tokens: number; output_tokens: number };
  decision_latency_ms?: number;
  execution?: Execution;
  baseline_run?: Execution | null;
  cost?: CostBreakdown;
  logged?: boolean;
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

export interface RouteRequest {
  task: string;
  max_output_tokens?: number;
  max_cost_usd?: number | null;
  compare_baseline?: boolean;
  allowed_models?: string[] | null;
}

/** Calls the API. On HTTP errors, returns any partial pipeline data the backend included. */
export async function callRoute(
  path: "/v1/route" | "/v1/evaluate",
  body: RouteRequest,
): Promise<{ data: RouteResult | null; error: ApiError | null }> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return { data: null, error: { error: `Cannot reach the RightPick API at ${API_URL}. Is the backend running?` } };
  }
  const json = await res.json().catch(() => null);
  if (res.ok) return { data: json as RouteResult, error: null };
  const detail = json?.detail;
  if (detail && typeof detail === "object") {
    const { error, stage, attempts, ...partial } = detail;
    return { data: Object.keys(partial).length ? (partial as RouteResult) : null, error: { error, stage, attempts } };
  }
  return { data: null, error: { error: typeof detail === "string" ? detail : `Request failed (HTTP ${res.status})` } };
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
