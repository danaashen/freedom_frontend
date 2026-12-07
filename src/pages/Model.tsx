import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, staticUrl } from "../api";
import { Card, CardHeader, ErrorBox, Skeleton } from "../components/ui";
import { PRODUCT_COLOR } from "../format";
import { useMeta } from "../hooks";
import { PageTitle } from "./Dashboard";

const PIPELINE = [
  { t: "Data", d: "5 CSVs: users, channels, partner purchases, transactions, in-app processes" },
  { t: "152 features", d: "recency, frequency, amounts, 7/14/30-day windows, MCC, processes" },
  { t: "LightGBM", d: "6 models: activity + 5 products" },
  { t: "Probability", d: "p_active_30d: chance of being active in the next 30 days" },
  { t: "Percentile 0–100", d: "Freedom Score = rank among all users" },
  { t: "Segments", d: "High > 80 · Medium 50–80 · Low ≤ 50" },
];

export default function Model() {
  const metrics = useQuery({ queryKey: ["metrics"], queryFn: api.metrics });
  const fi = useQuery({ queryKey: ["fi", 20], queryFn: () => api.featureImportance(20) });
  const meta = useMeta();
  const m = metrics.data;
  const fs = m?.raw.freedom_score_oot;

  return (
    <div>
      <PageTitle title="About the model" subtitle="How the Freedom Score is calculated, how accurate it is, and which factors matter most." />

      {/* Pipeline */}
      <Card className="mb-6 p-5">
        <div className="text-sm font-semibold">How it works</div>
        <div className="mt-4 flex flex-col gap-2 lg:flex-row lg:items-stretch">
          {PIPELINE.map((s, i) => (
            <div key={s.t} className="flex flex-1 items-center gap-2 lg:flex-col lg:items-stretch">
              <div className="flex flex-1 items-center gap-2">
                <div className="h-full flex-1 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs font-bold text-brand-700">{i + 1}</div>
                  <div className="text-sm font-semibold">{s.t}</div>
                  <div className="mt-0.5 text-xs text-slate-500">{s.d}</div>
                </div>
                {i < PIPELINE.length - 1 && <ArrowRight className="hidden h-4 w-4 shrink-0 text-slate-300 lg:block" />}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-3 text-sm md:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3">
            <b>Stored scores.</b> Score, segment, churn risk and recommendations for all {meta.data?.n_customers.toLocaleString("ru-RU") ?? ""} users
            are pre-computed and stored in DuckDB, so lists and filters are instant.
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <b>Live computation.</b> The reasons (SHAP) on the user page and the what-if simulator are computed on request with the saved LightGBM models.
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Model quality" subtitle="Tested on a month the model never saw in training" />
          <div className="p-5">
            {metrics.isPending ? (
              <Skeleton className="h-48" />
            ) : metrics.isError ? (
              <ErrorBox error={metrics.error} onRetry={() => metrics.refetch()} />
            ) : (
              <>
                {fs && (
                  <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      ["ROC AUC", fs.roc_auc.toFixed(3)],
                      ["Precision", `${(fs.precision * 100).toFixed(0)}%`],
                      ["Recall", `${(fs.recall * 100).toFixed(0)}%`],
                      ["Lift top 10%", `×${fs.lift_top10.toFixed(1)}`],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-xl bg-brand-50 p-3 text-center">
                        <div className="text-xl font-bold tabular-nums text-brand-700">{v}</div>
                        <div className="text-xs text-slate-600">{k}</div>
                      </div>
                    ))}
                  </div>
                )}
                <ul className="space-y-2">
                  {m!.plain_english.map((s) => (
                    <li key={s} className="flex gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                      {s}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Product models (next best / cross-sell)" subtitle="AUC and top-10% lift on the test month" />
          <div className="overflow-x-auto p-5">
            {metrics.isPending ? (
              <Skeleton className="h-48" />
            ) : m ? (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="py-2">Product</th>
                    <th className="py-2 text-right">AUC</th>
                    <th className="py-2 text-right">Lift top 10%</th>
                  </tr>
                </thead>
                <tbody>
                  {m.products.map((p) => (
                    <tr key={p.product} className="border-b border-slate-50">
                      <td className="py-2.5">
                        <span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: PRODUCT_COLOR[p.product] ?? "#64748b" }} />
                        {p.name}
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{p.auc.toFixed(3)}</td>
                      <td className="py-2.5 text-right font-semibold tabular-nums">×{p.lift_top10.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Feature importance (top 20)" subtitle="Mean |SHAP| across all users: how strongly each feature moves the score on average" />
        <div className="p-5">
          {fi.isPending ? (
            <Skeleton className="h-[520px]" />
          ) : fi.isError ? (
            <ErrorBox error={fi.error} onRetry={() => fi.refetch()} />
          ) : (
            <div style={{ height: fi.data.length * 26 + 40 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fi.data} layout="vertical" margin={{ top: 0, right: 24, left: 8, bottom: 0 }} barCategoryGap={4}>
                  <CartesianGrid horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={300}
                    interval={0}
                    tick={{ fontSize: 12, fill: "#334155" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: string) => (v.length > 46 ? v.slice(0, 45) + "…" : v)}
                  />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 13 }}
                    formatter={(v: number) => [v.toFixed(4), "mean |SHAP|"]}
                  />
                  <Bar dataKey="mean_abs_shap" fill="#0b8a42" radius={[0, 4, 4, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </Card>

      {m && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="SHAP: feature importance" />
            <div className="p-5">
              <img src={staticUrl(m.charts.shap_bar)} alt="SHAP bar chart" className="mx-auto w-full rounded-lg" loading="lazy" />
            </div>
          </Card>
          <Card>
            <CardHeader title="SHAP: impact distribution" subtitle="Each dot is a user; colour is the feature value" />
            <div className="p-5">
              <img src={staticUrl(m.charts.shap_beeswarm)} alt="SHAP beeswarm chart" className="mx-auto w-full rounded-lg" loading="lazy" />
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
