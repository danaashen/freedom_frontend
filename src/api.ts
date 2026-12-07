// Typed client for the Freedom Score backend (FastAPI). Field names follow the backend exactly.

export const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

export type Segment = "High" | "Medium" | "Low";
export type ProductId = "travel" | "groceries" | "ticketon" | "fmedia" | "telecom";
export type RiskLevel = "high" | "low";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function formatDetail(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    // FastAPI 422 validation errors: [{loc, msg, ...}]
    return detail
      .map((d) => {
        const loc = Array.isArray(d?.loc) ? d.loc.filter((x: unknown) => x !== "body" && x !== "query").join(".") : "";
        return loc ? `${loc}: ${d?.msg}` : String(d?.msg ?? JSON.stringify(d));
      })
      .join("; ");
  }
  return JSON.stringify(detail);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      ...init,
      headers: { Accept: "application/json", ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers },
    });
  } catch {
    throw new ApiError(0, `Could not connect to the backend (${API_URL})`);
  }
  if (!res.ok) {
    let message = `${res.status} ${res.statusText}`;
    try {
      const body = await res.json();
      if (body?.detail !== undefined) message = formatDetail(body.detail);
    } catch {
      /* not JSON */
    }
    throw new ApiError(res.status, message);
  }
  return res.json() as Promise<T>;
}

function qs(params: Record<string, string | number | boolean | null | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

// ---------------------------------------------------------------- types

export interface Health {
  status: string;
  customers: number;
  as_of: string;
  models_loaded: string[];
}

export interface Product {
  id: ProductId;
  name: string;
}

export interface Meta {
  as_of: string;
  data_period: { from: string; to: string };
  n_customers: number;
  segments: Segment[];
  segment_rule: string;
  products: Product[];
  cities: string[];
  channels: string[];
  genders: string[];
  sort_options: string[];
  churn_high_risk_cutoff: number;
}

export interface UserSummary {
  customer_id: number;
  city: string | null;
  gender: string | null;
  age: number | null;
  freedom_score: number;
  segment: Segment;
  p_active_30d: number;
  was_active_30d: boolean;
  churn_risk: number | null;
  churn_risk_level: RiskLevel | null;
  next_best_product: string | null;
  cross_sell_product: string | null;
}

export interface Paged<T> {
  total: number;
  limit: number;
  offset: number;
  items: T[];
}

export interface UsersQuery {
  search?: string;
  segment?: string;
  city?: string;
  gender?: string;
  channel?: string;
  next_best_product?: string;
  min_score?: number;
  max_score?: number;
  active_last_30d?: string;
  sort?: string;
  limit?: number;
  offset?: number;
}

export interface Reason {
  feature: string;
  label: string;
  value: number | string | null;
  impact: number;
  effect: "raises" | "lowers";
  text: string;
}

export interface Propensity {
  product: string;
  name: string;
  probability: number;
}

export interface UserProfile {
  customer_id: number;
  as_of: string;
  profile: {
    city: string | null;
    gender: string | null;
    age: number | null;
    registered_on: string | null;
    main_channel: string | null;
    all_channels: string[];
  };
  freedom_score: { score: number; segment: Segment; p_active_30d: number; meaning: string };
  churn: {
    was_active_30d: boolean;
    churn_risk: number | null;
    risk_level: RiskLevel | null;
    retention_action: string | null;
    note: string | null;
  };
  next_best_action: { product: string; name: string; propensity: number };
  cross_sell: { product: string; name: string; propensity: number | null; note: string | null };
  propensities: Propensity[];
  reasons: Reason[];
  reasons_note: string;
  activity: {
    partner_purchases: { count: number; total_amount: number | null; total_cashback: number | null; last_date: string | null };
    card_transactions: { successful: number; failed: number; total_amount: number | null; last_date: string | null };
    app_processes: {
      count: number;
      completed: number;
      last_at: string | null;
      identity_verified: boolean;
      card_opened: boolean;
    };
  };
}

export interface MonthRow {
  month: string;
  partner_purchases: number;
  partner_spend: number;
  card_transactions: number;
  card_spend: number;
  app_processes: number;
}

export interface Purchase {
  date: string;
  app_name: string | null;
  product_group: string | null;
  amount: number | null;
  cashback: number | null;
  items: number | null;
  payment_type: string | null;
}

export interface Transaction {
  date: string;
  transaction_id: string;
  operation_type: string | null;
  amount: number | null;
  status: string | null;
  success: boolean;
  mcc: string | null;
  terminal_type: string | null;
}

export interface AppActivity {
  process_code: string;
  status: string | null;
  lang: string | null;
  started_at: string | null;
  completed_at: string | null;
}

export interface Scenario {
  id: string;
  name: string;
  description: string;
  params: string[];
}

export interface FeatureDef {
  feature: string;
  label: string;
  type: "number" | "category";
  allowed_values?: string[];
}

export interface WhatIfRequest {
  scenario?: string;
  product?: string;
  amount?: number;
  changes?: Record<string, number | string | null>;
}

export interface ScoreState {
  freedom_score: number;
  segment: Segment;
  p_active_30d: number;
  churn_risk: number | null;
  churn_risk_level: RiskLevel | null;
  retention_action: string | null;
  next_best_product: string | null;
  cross_sell_product: string | null;
  propensities: Record<string, number>;
}

export interface WhatIfResponse {
  customer_id: number;
  scenario: string | null;
  scenario_description: string | null;
  warning: string | null;
  before: ScoreState;
  after: ScoreState;
  change: { freedom_score: number; p_active_30d: number; segment_changed: boolean };
  changed_features: { feature: string; label: string; before: number | string | null; after: number | string | null }[];
  reasons_after: Reason[];
  note: string;
}

export interface SegmentStats {
  segment: Segment;
  users: number;
  share: number;
  avg_score: number;
  avg_p_active_30d: number;
  share_active_last_30d: number;
  high_churn_risk_users: number;
  most_common_next_product: string;
  avg_age: number;
  recommended_play: string;
  validated_on_test_month: {
    segment: Segment;
    users: number;
    avg_p_active: number;
    actual_active_rate: number;
    avg_future_spend: number;
    avg_past_spend: number;
    avg_past_purchases: number;
    share_of_future_spend: number;
  } | null;
}

export interface SegmentsResponse {
  as_of: string;
  segments: SegmentStats[];
  validated_on_test_month_note: string;
}

export type ChurnItem = UserSummary & { retention_action: string };
export interface ChurnCampaign extends Paged<ChurnItem> {
  min_risk: number;
  avg_churn_risk: number | null;
  high_risk_users: number;
}

export type CrossSellItem = UserSummary & { probability: number };
export interface CrossSellCampaign extends Paged<CrossSellItem> {
  product: string;
  name: string;
  model_lift_top10: number | null;
  note: string;
}

export interface MetricBlock {
  n: number;
  base_rate: number;
  roc_auc: number;
  pr_auc: number;
  precision: number;
  recall: number;
  f1: number;
  threshold: number;
  lift_top10: number;
  [k: string]: number;
}

export interface Metrics {
  plain_english: string[];
  products: { product: string; name: string; auc: number; lift_top10: number }[];
  raw: {
    n_features?: number;
    freedom_score_oot?: MetricBlock;
    churn_oot?: MetricBlock;
    [k: string]: unknown;
  };
  charts: { shap_bar: string; shap_beeswarm: string };
}

export interface FeatureImportance {
  rank: number;
  feature: string;
  label: string;
  mean_abs_shap: number;
}

// ---------------------------------------------------------------- endpoints

export const api = {
  health: () => request<Health>("/health"),
  meta: () => request<Meta>("/meta"),
  users: (q: UsersQuery) => request<Paged<UserSummary>>("/users" + qs({ ...q })),
  randomUser: (segment?: Segment) => request<UserSummary>("/users/random" + qs({ segment })),
  user: (id: number | string) => request<UserProfile>(`/users/${id}`),
  monthly: (id: number | string) => request<MonthRow[]>(`/users/${id}/monthly`),
  purchases: (id: number | string, limit: number, offset: number) =>
    request<Purchase[]>(`/users/${id}/purchases` + qs({ limit, offset })),
  transactions: (id: number | string, limit: number, offset: number, onlySuccessful = false) =>
    request<Transaction[]>(`/users/${id}/transactions` + qs({ limit, offset, only_successful: onlySuccessful })),
  appActivity: (id: number | string, limit: number, offset: number) =>
    request<AppActivity[]>(`/users/${id}/app-activity` + qs({ limit, offset })),
  scenarios: () => request<Scenario[]>("/what-if/scenarios"),
  features: () => request<FeatureDef[]>("/what-if/features"),
  whatIf: (id: number | string, body: WhatIfRequest) =>
    request<WhatIfResponse>(`/users/${id}/what-if`, { method: "POST", body: JSON.stringify(body) }),
  segments: () => request<SegmentsResponse>("/segments"),
  churnCampaign: (q: { segment?: string; min_risk?: number; limit?: number; offset?: number }) =>
    request<ChurnCampaign>("/campaigns/churn-risk" + qs(q)),
  crossSellCampaign: (q: { product: string; segment?: string; limit?: number; offset?: number }) =>
    request<CrossSellCampaign>("/campaigns/cross-sell" + qs(q)),
  metrics: () => request<Metrics>("/metrics"),
  featureImportance: (top = 20) => request<FeatureImportance[]>("/feature-importance" + qs({ top })),
};

export const staticUrl = (path: string) => (path.startsWith("http") ? path : API_URL + path);
