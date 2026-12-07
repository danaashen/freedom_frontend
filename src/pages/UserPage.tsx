import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { ArrowLeft, CheckCircle2, CreditCard, FlaskConical, ShoppingBag, Smartphone, Sparkles, Target, XCircle } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, type AppActivity, type Purchase, type Transaction } from "../api";
import { Button, Card, CardHeader, Empty, ErrorBox, SegmentBadge, Skeleton, Spinner, Tabs } from "../components/ui";
import { PropensityBars, ReasonsChart, ScoreGauge } from "../components/viz";
import { GENDER_RU, SEGMENT_COLOR, fmtDate, fmtDateTime, fmtInt, fmtKzt, fmtMonth, fmtPct } from "../format";

const tooltipStyle = { borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 13 };

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-0.5 font-semibold text-slate-800">{children}</div>
    </div>
  );
}

function Flag({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className={clsx("flex items-center gap-1.5 text-sm font-medium", ok ? "text-emerald-700" : "text-slate-400")}>
      {ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
      {label}
    </div>
  );
}

export default function UserPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const user = useQuery({ queryKey: ["user", id], queryFn: () => api.user(id), enabled: /^\d+$/.test(id) });

  if (!/^\d+$/.test(id)) return <ErrorBox error={`Invalid customer ID: ${id}`} />;
  if (user.isError)
    return (
      <div>
        <BackLink />
        <ErrorBox error={user.error} onRetry={() => user.refetch()} />
      </div>
    );
  if (user.isPending) return <UserSkeleton />;

  const u = user.data;
  const fs = u.freedom_score;
  const a = u.activity;

  return (
    <div>
      <BackLink />
      {/* Header */}
      <Card className="mb-6 overflow-hidden">
        <div className="h-1.5" style={{ background: SEGMENT_COLOR[fs.segment] }} />
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight">Customer #{u.customer_id}</h1>
              <SegmentBadge segment={fs.segment} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
              <Info label="City">{u.profile.city ?? "—"}</Info>
              <Info label="Gender">{u.profile.gender ? GENDER_RU[u.profile.gender] ?? u.profile.gender : "—"}</Info>
              <Info label="Age">{u.profile.age ?? "—"}</Info>
              <Info label="Registered">{fmtDate(u.profile.registered_on)}</Info>
              <Info label="Main channel">{u.profile.main_channel ?? "—"}</Info>
              <Info label="All channels">{u.profile.all_channels.length ? u.profile.all_channels.join(", ") : "—"}</Info>
            </div>
          </div>
          <Button variant="primary" onClick={() => navigate(`/users/${u.customer_id}/what-if`)}>
            <FlaskConical className="h-4 w-4" /> Try what-if
          </Button>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Score */}
        <Card className="flex flex-col items-center p-6 text-center">
          <div className="mb-2 text-sm font-semibold text-slate-500">Freedom Score</div>
          <ScoreGauge score={fs.score} segment={fs.segment} size={260} />
          <div className="mt-1 text-sm text-slate-500">
            P(active 30d) = <b className="text-slate-800">{fmtPct(fs.p_active_30d)}</b>
          </div>
          <p className="mt-3 max-w-xs text-sm text-slate-700">{fs.meaning}</p>
          <div className="mt-2 text-xs text-slate-400">as of {fmtDate(u.as_of)}</div>
        </Card>

        {/* Churn */}
        <Card className="p-6">
          <div className="text-sm font-semibold text-slate-500">Churn risk</div>
          {u.churn.churn_risk !== null ? (
            <>
              <div className="mt-3 flex items-baseline gap-3">
                <span className={clsx("text-5xl font-bold tabular-nums", u.churn.risk_level === "high" ? "text-red-600" : "text-slate-900")}>
                  {fmtPct(u.churn.churn_risk, 0)}
                </span>
              </div>
              <div className="mt-1 text-sm text-slate-500">
                level: <b>{u.churn.risk_level === "high" ? "high" : "low"}</b>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={clsx("h-full rounded-full", u.churn.risk_level === "high" ? "bg-red-500" : "bg-slate-400")}
                  style={{ width: `${u.churn.churn_risk * 100}%` }}
                />
              </div>
            </>
          ) : (
            <div className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              <div className="font-semibold text-slate-800">Not active in the last 30 days</div>
              <div className="mt-1">{u.churn.note ?? "Churn risk only applies to recently active users."}</div>
            </div>
          )}
          {u.churn.retention_action && (
            <div className="mt-5 rounded-xl border border-slate-200 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Target className="h-3.5 w-3.5" /> Retention action
              </div>
              <div className="mt-1 font-medium text-slate-800">{u.churn.retention_action}</div>
            </div>
          )}
        </Card>

        {/* Offers */}
        <Card className="p-6">
          <div className="text-sm font-semibold text-slate-500">Offers</div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-brand-50 p-3">
              <div className="flex items-center gap-1 text-xs font-semibold text-brand-700">
                <Sparkles className="h-3.5 w-3.5" /> Next best
              </div>
              <div className="mt-1 font-semibold leading-snug">{u.next_best_action.name}</div>
              <div className="text-sm text-slate-600">{fmtPct(u.next_best_action.propensity)}</div>
            </div>
            <div className="rounded-xl bg-blue-50 p-3">
              <div className="flex items-center gap-1 text-xs font-semibold text-blue-700">
                <ShoppingBag className="h-3.5 w-3.5" /> Cross-sell
              </div>
              <div className="mt-1 font-semibold leading-snug">{u.cross_sell.product === "none" ? "All products bought" : u.cross_sell.name}</div>
              <div className="text-sm text-slate-600">{fmtPct(u.cross_sell.propensity)}</div>
            </div>
          </div>
          {u.cross_sell.note && <div className="mt-2 text-xs text-slate-400">{u.cross_sell.note}</div>}
          <div className="mt-5">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Purchase probability, 30 days</div>
            <PropensityBars items={u.propensities} highlight={[u.next_best_action.product, u.cross_sell.product]} />
          </div>
        </Card>
      </div>

      {/* Reasons */}
      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Why this score" subtitle={u.reasons_note} />
          <div className="p-5">{u.reasons.length ? <ReasonsChart reasons={u.reasons} /> : <Empty />}</div>
        </Card>

        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card className="p-5">
            <div className="mb-3 text-sm font-semibold text-slate-900">Activity</div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              <ActivityTile icon={<ShoppingBag className="h-4 w-4" />} title="Partner purchases" value={fmtInt(a.partner_purchases.count)}>
                {fmtKzt(a.partner_purchases.total_amount)}
                <br />
                cashback {fmtKzt(a.partner_purchases.total_cashback)}
                <br />
                last: {fmtDate(a.partner_purchases.last_date)}
              </ActivityTile>
              <ActivityTile icon={<CreditCard className="h-4 w-4" />} title="Card transactions" value={fmtInt(a.card_transactions.successful)}>
                failed: {fmtInt(a.card_transactions.failed)}
                <br />
                {fmtKzt(a.card_transactions.total_amount)}
                <br />
                last: {fmtDate(a.card_transactions.last_date)}
              </ActivityTile>
              <ActivityTile icon={<Smartphone className="h-4 w-4" />} title="In-app processes" value={fmtInt(a.app_processes.count)}>
                completed: {fmtInt(a.app_processes.completed)}
                <br />
                last: {fmtDateTime(a.app_processes.last_at)}
              </ActivityTile>
            </div>
            <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-3">
              <Flag ok={a.app_processes.identity_verified} label="Identity verified" />
              <Flag ok={a.app_processes.card_opened} label="Card opened" />
            </div>
          </Card>
          <MonthlyCharts id={id} />
        </div>
      </div>

      <HistoryTabs id={id} />
    </div>
  );
}

function BackLink() {
  return (
    <Link to="/users" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
      <ArrowLeft className="h-4 w-4" /> All users
    </Link>
  );
}

function ActivityTile({ icon, title, value, children }: { icon: ReactNode; title: string; value: string; children: ReactNode }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        {icon}
        {title}
      </div>
      <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
      <div className="mt-1 text-xs leading-relaxed text-slate-500">{children}</div>
    </div>
  );
}

function MonthlyCharts({ id }: { id: string }) {
  const q = useQuery({ queryKey: ["monthly", id], queryFn: () => api.monthly(id) });
  const data = q.data?.map((m) => ({ ...m, label: fmtMonth(m.month) }));
  return (
    <Card className="p-5">
      <div className="text-sm font-semibold text-slate-900">Monthly activity</div>
      {q.isPending ? (
        <Skeleton className="mt-3 h-64" />
      ) : q.isError ? (
        <ErrorBox className="mt-3" error={q.error} />
      ) : (
        <>
          <div className="mt-3 text-xs font-medium text-slate-500">Number of operations</div>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 4, left: -24, bottom: 0 }} barGap={2}>
                <CartesianGrid vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#f8fafc" }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="card_transactions" name="Card transactions" fill="#257de0" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="partner_purchases" name="Partner purchases" fill="#f47230" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="app_processes" name="App processes" fill="#00b894" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 text-xs font-medium text-slate-500">Spend, ₸</div>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                  tickFormatter={(v: number) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}k` : String(v))}
                />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#f8fafc" }} formatter={(v: number) => fmtKzt(v)} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="card_spend" name="Card" stackId="s" fill="#257de0" isAnimationActive={false} />
                <Bar dataKey="partner_spend" name="Partners" stackId="s" fill="#f47230" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </Card>
  );
}

const PAGE = 50;
type HistTab = "purchases" | "transactions" | "app";

function useHistory<T>(key: string, id: string, fetcher: (limit: number, offset: number) => Promise<T[]>, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: [key, id],
    queryFn: ({ pageParam }) => fetcher(PAGE, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, all) => (last.length < PAGE ? undefined : all.length * PAGE),
    enabled,
  });
}

function HistoryTabs({ id }: { id: string }) {
  const [tab, setTab] = useState<HistTab>("purchases");
  const p = useHistory<Purchase>("purchases", id, (l, o) => api.purchases(id, l, o), tab === "purchases");
  const t = useHistory<Transaction>("transactions", id, (l, o) => api.transactions(id, l, o), tab === "transactions");
  const a = useHistory<AppActivity>("app", id, (l, o) => api.appActivity(id, l, o), tab === "app");
  const q = tab === "purchases" ? p : tab === "transactions" ? t : a;
  const rows = q.data?.pages.flat() ?? [];

  return (
    <Card className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
        <h3 className="text-base font-semibold">History</h3>
        <Tabs<HistTab>
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "purchases", label: "Partner purchases" },
            { id: "transactions", label: "Transactions" },
            { id: "app", label: "App activity" },
          ]}
        />
      </div>
      <div className="mt-4 overflow-x-auto">
        {q.isPending ? (
          <div className="space-y-2 p-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-6" />
            ))}
          </div>
        ) : q.isError ? (
          <ErrorBox className="m-5" error={q.error} onRetry={() => q.refetch()} />
        ) : rows.length === 0 ? (
          <Empty text="No records" />
        ) : (
          <table className="w-full min-w-[720px] text-sm">
            {tab === "purchases" && (
              <>
                <Thead cols={["Date", "App", "Product", "Amount", "Cashback", "Items", "Payment"]} />
                <tbody>
                  {(rows as Purchase[]).map((r, i) => (
                    <tr key={i} className="border-b border-slate-50">
                      <Td>{fmtDate(r.date)}</Td>
                      <Td>{r.app_name ?? "—"}</Td>
                      <Td>{r.product_group ?? "—"}</Td>
                      <Td num>{fmtKzt(r.amount)}</Td>
                      <Td num>{fmtKzt(r.cashback)}</Td>
                      <Td num>{r.items ?? "—"}</Td>
                      <Td>{r.payment_type === "in_app" ? "in app" : r.payment_type === "remote" ? "remote" : r.payment_type ?? "—"}</Td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}
            {tab === "transactions" && (
              <>
                <Thead cols={["Date", "Transaction ID", "Operation type", "Amount", "Status", "MCC", "Terminal"]} />
                <tbody>
                  {(rows as Transaction[]).map((r) => (
                    <tr key={r.transaction_id} className="border-b border-slate-50">
                      <Td>{fmtDate(r.date)}</Td>
                      <Td>
                        <span className="font-mono text-xs">{r.transaction_id}</span>
                      </Td>
                      <Td>{r.operation_type ?? "—"}</Td>
                      <Td num>{fmtKzt(r.amount)}</Td>
                      <Td>
                        <span
                          className={clsx(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
                            r.success ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700",
                          )}
                        >
                          {r.success ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                          {r.status ?? (r.success ? "success" : "failed")}
                        </span>
                      </Td>
                      <Td>{r.mcc ?? "—"}</Td>
                      <Td>{r.terminal_type ?? "—"}</Td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}
            {tab === "app" && (
              <>
                <Thead cols={["Process", "Status", "Language", "Started", "Completed"]} />
                <tbody>
                  {(rows as AppActivity[]).map((r, i) => (
                    <tr key={i} className="border-b border-slate-50">
                      <Td>
                        <span className="font-mono text-xs">{r.process_code}</span>
                      </Td>
                      <Td>
                        <span
                          className={clsx(
                            "rounded-full px-2 py-0.5 text-xs font-semibold",
                            r.status === "COMPLETED"
                              ? "bg-emerald-50 text-emerald-700"
                              : r.status === "ERROR" || r.status === "DECLINED"
                                ? "bg-red-50 text-red-700"
                                : "bg-slate-100 text-slate-600",
                          )}
                        >
                          {r.status ?? "—"}
                        </span>
                      </Td>
                      <Td>{r.lang ?? "—"}</Td>
                      <Td>{fmtDateTime(r.started_at)}</Td>
                      <Td>{fmtDateTime(r.completed_at)}</Td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}
          </table>
        )}
      </div>
      {q.hasNextPage && (
        <div className="flex justify-center border-t border-slate-100 p-4">
          <Button onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage}>
            {q.isFetchingNextPage && <Spinner />} Load more
          </Button>
        </div>
      )}
      {!q.hasNextPage && rows.length > 0 && <div className="p-4 text-center text-xs text-slate-400">Records shown: {rows.length}</div>}
    </Card>
  );
}

function Thead({ cols }: { cols: string[] }) {
  return (
    <thead>
      <tr className="border-b border-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
        {cols.map((c) => (
          <th key={c} className="whitespace-nowrap px-5 py-2.5">
            {c}
          </th>
        ))}
      </tr>
    </thead>
  );
}

function Td({ children, num }: { children: ReactNode; num?: boolean }) {
  return <td className={clsx("whitespace-nowrap px-5 py-2.5", num && "tabular-nums")}>{children}</td>;
}

function UserSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-28" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
      <Skeleton className="h-96" />
    </div>
  );
}
