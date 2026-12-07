import type { RiskLevel, Segment } from "./api";

const nbsp = " ";

export function fmtInt(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return Math.round(n).toLocaleString("ru-RU").replace(/\s/g, nbsp);
}

export function fmtScore(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return n.toFixed(1);
}

export function fmtPct(p: number | null | undefined, digits = 1): string {
  if (p === null || p === undefined) return "—";
  return `${(p * 100).toFixed(digits)}%`;
}

export function fmtKzt(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return `${fmtInt(n)}${nbsp}₸`;
}

export function fmtNum(n: number | string | null | undefined): string {
  if (n === null || n === undefined) return "—";
  if (typeof n === "string") return n;
  if (Number.isInteger(n)) return fmtInt(n);
  return Math.abs(n) >= 100 ? fmtInt(n) : n.toLocaleString("en-US", { maximumFractionDigits: 3 });
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_NOM = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtDate(s: string | null | undefined): string {
  if (!s) return "—";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (!m) return s;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

export function fmtDateTime(s: string | null | undefined): string {
  if (!s) return "—";
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(s);
  if (!m) return fmtDate(s);
  return `${fmtDate(s)}, ${m[4]}:${m[5]}`;
}

export function fmtMonth(s: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(s);
  if (!m) return s;
  return `${MONTHS_NOM[Number(m[2]) - 1]} ${m[1].slice(2)}`;
}

export const SEGMENT_RU: Record<Segment, string> = { High: "High", Medium: "Medium", Low: "Low" };

export const SEGMENT_COLOR: Record<Segment, string> = {
  High: "#0b8a42",
  Medium: "#257de0",
  Low: "#94a3b8",
};

export const SEGMENT_BADGE: Record<Segment, string> = {
  High: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Medium: "bg-blue-50 text-blue-700 ring-blue-600/20",
  Low: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

export const RISK_RU: Record<RiskLevel, string> = { high: "high", low: "low" };

export const GENDER_RU: Record<string, string> = { F: "F", M: "M" };

export const PRODUCT_COLOR: Record<string, string> = {
  travel: "#257de0",
  groceries: "#00b894",
  ticketon: "#f47230",
  fmedia: "#6a4ce2",
  telecom: "#ee7fac",
};

export const SORT_RU: Record<string, string> = {
  score_desc: "Score ↓ (highest first)",
  score_asc: "Score ↑ (lowest first)",
  churn_desc: "Churn risk ↓",
  age_asc: "Age ↑",
  id: "ID",
};

