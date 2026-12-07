import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import { UsersTable } from "../components/UsersTable";
import { Button, Card, ErrorBox, Field, Pagination, Select, Skeleton, Stat, Tabs } from "../components/ui";
import { fmtInt, fmtPct } from "../format";
import { downloadCsv, useDebounced, useMeta } from "../hooks";
import { PageTitle } from "./Dashboard";

const LIMIT = 50;
type Tab = "churn" | "cross";

export default function Campaigns() {
  const [sp, setSp] = useSearchParams();
  const tab = (sp.get("tab") as Tab) || "churn";
  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    if (!("offset" in patch)) next.delete("offset");
    setSp(next, { replace: true });
  };
  return (
    <div>
      <PageTitle
        title="Campaigns"
        subtitle="Ready-made customer lists for marketing: retention for users at risk of churn, and cross-sell ranked by purchase probability."
        right={
          <Tabs<Tab>
            value={tab}
            onChange={(t) => setSp(new URLSearchParams({ tab: t }), { replace: true })}
            tabs={[
              { id: "churn", label: "Churn risk" },
              { id: "cross", label: "Cross-sell" },
            ]}
          />
        }
      />
      {tab === "churn" ? <ChurnTab sp={sp} set={set} /> : <CrossTab sp={sp} set={set} />}
    </div>
  );
}

type TabProps = { sp: URLSearchParams; set: (p: Record<string, string | null>) => void };

function ChurnTab({ sp, set }: TabProps) {
  const meta = useMeta();
  const segment = sp.get("segment") ?? "";
  const offset = Number(sp.get("offset") ?? 0);
  const urlRisk = Number(sp.get("min_risk") ?? 0);
  const [risk, setRisk] = useState(urlRisk);
  const dRisk = useDebounced(risk, 300);
  useEffect(() => {
    if (dRisk !== urlRisk) set({ min_risk: dRisk ? String(dRisk) : null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dRisk]);

  const params = { segment: segment || undefined, min_risk: urlRisk, limit: LIMIT, offset };
  const q = useQuery({ queryKey: ["churn", params], queryFn: () => api.churnCampaign(params), placeholderData: keepPreviousData });
  const cutoff = meta.data?.churn_high_risk_cutoff ?? 0.65;

  const exportCsv = () => {
    if (!q.data) return;
    downloadCsv(
      `churn-risk_${segment || "all"}_${offset + 1}-${offset + q.data.items.length}.csv`,
      ["customer_id", "city", "gender", "age", "freedom_score", "segment", "churn_risk", "churn_risk_level", "next_best_product", "retention_action"],
      q.data.items.map((u) => [u.customer_id, u.city, u.gender, u.age, u.freedom_score, u.segment, u.churn_risk, u.churn_risk_level, u.next_best_product, u.retention_action]),
    );
  };

  return (
    <>
      <Card className="mb-4 p-4">
        <div className="flex flex-wrap items-end gap-6">
          <Field label="Segment" className="w-44">
            <Select value={segment} onChange={(v) => set({ segment: v })} placeholder="All" options={(meta.data?.segments ?? []).map((s) => ({ value: s, label: s }))} />
          </Field>
          <div className="min-w-[260px] flex-1">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Minimum churn risk</span>
              <span className="text-sm font-bold tabular-nums text-slate-900">{fmtPct(risk, 0)}</span>
            </div>
            <div className="relative mt-2">
              <input type="range" min={0} max={1} step={0.01} value={risk} onChange={(e) => setRisk(Number(e.target.value))} className="w-full" aria-label="Minimum churn risk" />
              <div className="pointer-events-none relative h-5 text-[10px] text-red-600">
                <div className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `${cutoff * 100}%` }}>
                  <div className="h-2 w-px bg-red-500" />
                  high risk ≥ {fmtPct(cutoff, 0)}
                </div>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setRisk(Math.round(cutoff * 100) / 100)}>
              High risk only
            </Button>
            <Button size="sm" onClick={exportCsv} disabled={!q.data?.items.length}>
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
          </div>
        </div>
      </Card>

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {q.isPending ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28" />)
        ) : q.data ? (
          <>
            <Stat label="Customers in list" value={fmtInt(q.data.total)} hint="active in the last 30 days, with filters applied" />
            <Stat label="Average churn risk" value={fmtPct(q.data.avg_churn_risk, 1)} accent="#dc2626" />
            <Stat label="High risk" value={fmtInt(q.data.high_risk_users)} hint={`risk ≥ ${fmtPct(cutoff, 0)}`} accent="#dc2626" />
          </>
        ) : null}
      </div>

      <Card>
        {q.isError ? (
          <ErrorBox className="m-5" error={q.error} onRetry={() => q.refetch()} />
        ) : (
          <div className={q.isPlaceholderData ? "opacity-60" : ""}>
            <UsersTable
              rows={q.data?.items}
              loading={q.isPending}
              extra={[{ header: "Retention action", cell: (u) => <span className="text-xs text-slate-700">{u.retention_action}</span>, className: "min-w-[240px] px-4 py-2.5" }]}
            />
          </div>
        )}
        {q.data && <Pagination total={q.data.total} limit={LIMIT} offset={offset} onChange={(o) => set({ offset: o ? String(o) : null })} />}
      </Card>
    </>
  );
}

function CrossTab({ sp, set }: TabProps) {
  const meta = useMeta();
  const product = sp.get("product") ?? "travel";
  const segment = sp.get("segment") ?? "";
  const offset = Number(sp.get("offset") ?? 0);
  const params = { product, segment: segment || undefined, limit: LIMIT, offset };
  const q = useQuery({ queryKey: ["cross", params], queryFn: () => api.crossSellCampaign(params), placeholderData: keepPreviousData });

  const exportCsv = () => {
    if (!q.data) return;
    downloadCsv(
      `cross-sell_${product}_${segment || "all"}_${offset + 1}-${offset + q.data.items.length}.csv`,
      ["rank", "customer_id", "city", "gender", "age", "freedom_score", "segment", "probability", "churn_risk"],
      q.data.items.map((u, i) => [offset + i + 1, u.customer_id, u.city, u.gender, u.age, u.freedom_score, u.segment, u.probability, u.churn_risk]),
    );
  };

  return (
    <>
      <Card className="mb-4 p-4">
        <div className="flex flex-wrap items-end gap-4">
          <Field label="Product" className="w-64">
            <Select value={product} onChange={(v) => set({ product: v })} options={(meta.data?.products ?? []).map((p) => ({ value: p.id, label: p.name }))} />
          </Field>
          <Field label="Segment" className="w-44">
            <Select value={segment} onChange={(v) => set({ segment: v })} placeholder="All" options={(meta.data?.segments ?? []).map((s) => ({ value: s, label: s }))} />
          </Field>
          <div className="ml-auto">
            <Button size="sm" onClick={exportCsv} disabled={!q.data?.items.length}>
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
          </div>
        </div>
      </Card>

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {q.isPending ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28" />)
        ) : q.data ? (
          <>
            <Stat label="Have not bought yet" value={fmtInt(q.data.total)} hint={q.data.name} />
            <Stat
              label="Model lift, top 10%"
              value={q.data.model_lift_top10 ? `×${q.data.model_lift_top10.toFixed(1)}` : "—"}
              hint="how many times more often the top 10% buy than average"
              accent="#0b8a42"
            />
            <Card className="p-5 text-sm text-slate-600">{q.data.note}</Card>
          </>
        ) : null}
      </div>

      <Card>
        {q.isError ? (
          <ErrorBox className="m-5" error={q.error} onRetry={() => q.refetch()} />
        ) : (
          <div className={q.isPlaceholderData ? "opacity-60" : ""}>
            <UsersTable
              rows={q.data?.items}
              loading={q.isPending}
              extra={[
                {
                  header: "Purchase probability",
                  cell: (u) => (
                    <div className="flex items-center gap-2">
                      <span className="w-12 text-right font-semibold tabular-nums">{fmtPct(u.probability)}</span>
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.min(100, (u.probability / (q.data?.items[0]?.probability || 1)) * 100)}%` }} />
                      </div>
                    </div>
                  ),
                },
              ]}
            />
          </div>
        )}
        {q.data && <Pagination total={q.data.total} limit={LIMIT} offset={offset} onChange={(o) => set({ offset: o ? String(o) : null })} />}
      </Card>
    </>
  );
}
