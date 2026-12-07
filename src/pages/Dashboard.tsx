import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowRight, Dices, FlaskConical, TrendingDown } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { api, type Segment } from "../api";
import { Button, Card, CardHeader, ErrorBox, SegmentBadge, Skeleton, Spinner, Stat, useToast } from "../components/ui";
import { SEGMENT_COLOR, fmtDate, fmtInt, fmtKzt, fmtPct } from "../format";
import { useMeta } from "../hooks";

export function PageTitle({ title, subtitle, right }: { title: string; subtitle?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-3xl text-sm text-slate-500">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

function RandomUserButtons() {
  const navigate = useNavigate();
  const toast = useToast();
  const m = useMutation({
    mutationFn: (s: Segment) => api.randomUser(s),
    onSuccess: (u) => navigate(`/users/${u.customer_id}`),
    onError: (e) => toast(e.message),
  });
  return (
    <div className="flex flex-wrap gap-2">
      {(["High", "Medium", "Low"] as Segment[]).map((s) => (
        <Button key={s} onClick={() => m.mutate(s)} disabled={m.isPending}>
          {m.isPending && m.variables === s ? <Spinner /> : <Dices className="h-4 w-4" style={{ color: SEGMENT_COLOR[s] }} />}
          Random {s}
        </Button>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const meta = useMeta();
  const segs = useQuery({ queryKey: ["segments"], queryFn: api.segments });
  const metrics = useQuery({ queryKey: ["metrics"], queryFn: api.metrics });
  const churn = useQuery({
    queryKey: ["churn", { segment: "Medium", limit: 1 }],
    queryFn: () => api.churnCampaign({ segment: "Medium", limit: 1 }),
  });

  const segList = segs.data?.segments ?? [];
  const auc = metrics.data?.raw.freedom_score_oot?.roc_auc;
  const high = segList.find((s) => s.segment === "High");
  const low = segList.find((s) => s.segment === "Low");

  return (
    <div>
      <PageTitle
        title="Overview"
        subtitle={
          meta.data ? (
            <>
              Freedom Score is the probability that a customer is active in the next 30 days, turned into a 0–100 percentile.
              Data from {fmtDate(meta.data.data_period.from)} to {fmtDate(meta.data.data_period.to)}.
            </>
          ) : undefined
        }
        right={<RandomUserButtons />}
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {meta.isPending || segs.isPending ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)
        ) : (
          <>
            <Stat label="Total customers" value={fmtInt(meta.data?.n_customers)} hint={`Scored as of ${fmtDate(meta.data?.as_of)}`} />
            <Stat
              label="Segments"
              value={
                <div className="flex items-baseline gap-3 text-xl">
                  {segList.map((s) => (
                    <span key={s.segment} style={{ color: SEGMENT_COLOR[s.segment] }}>
                      {fmtPct(s.share, 0)}
                    </span>
                  ))}
                </div>
              }
              hint="High · Medium · Low"
            />
            <Stat
              label="Model AUC"
              value={auc ? auc.toFixed(2) : "—"}
              hint="Tested on a month the model never saw"
              accent="#0b8a42"
            />
            <Stat
              label="High share of future spend"
              value={high?.validated_on_test_month ? fmtPct(high.validated_on_test_month.share_of_future_spend, 0) : "—"}
              hint={high ? `from ${fmtPct(high.share, 0)} of customers` : undefined}
            />
          </>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Donut */}
        <Card className="lg:col-span-1">
          <CardHeader title="Segment distribution" subtitle={meta.data?.segment_rule} />
          <div className="p-5">
            {segs.isPending ? (
              <Skeleton className="mx-auto h-56 w-56 rounded-full" />
            ) : segs.isError ? (
              <ErrorBox error={segs.error} onRetry={() => segs.refetch()} />
            ) : (
              <>
                <div className="relative h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={segList}
                        dataKey="users"
                        nameKey="segment"
                        innerRadius="62%"
                        outerRadius="95%"
                        paddingAngle={1.5}
                        stroke="#fff"
                        strokeWidth={2}
                        isAnimationActive={false}
                      >
                        {segList.map((s) => (
                          <Cell key={s.segment} fill={SEGMENT_COLOR[s.segment]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(v: number, n: string) => [`${fmtInt(v)} customers`, n]}
                        contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 13 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <div className="text-2xl font-bold tabular-nums">{fmtInt(meta.data?.n_customers)}</div>
                    <div className="text-xs text-slate-500">customers</div>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  {segList.map((s) => (
                    <Link
                      key={s.segment}
                      to={`/users?segment=${s.segment}`}
                      className="flex items-center justify-between rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50"
                    >
                      <span className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded" style={{ background: SEGMENT_COLOR[s.segment] }} />
                        {s.segment}
                      </span>
                      <span className="tabular-nums text-slate-600">
                        {fmtInt(s.users)} · <b className="text-slate-900">{fmtPct(s.share, 1)}</b>
                      </span>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        </Card>

        {/* Segment cards with validation */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Segments validated on the test month"
            subtitle="How each segment actually behaved in a month the model never saw (13 Apr – 13 May 2026)"
          />
          <div className="grid gap-4 p-5 md:grid-cols-3">
            {segs.isPending &&
              Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-72" />)}
            {segList.map((s) => {
              const v = s.validated_on_test_month;
              return (
                <div key={s.segment} className="flex flex-col rounded-xl border border-slate-200 p-4" style={{ borderTop: `4px solid ${SEGMENT_COLOR[s.segment]}` }}>
                  <div className="flex items-center justify-between">
                    <SegmentBadge segment={s.segment} />
                    <span className="text-xs text-slate-500">avg score {s.avg_score.toFixed(0)}</span>
                  </div>
                  {v && (
                    <div className="mt-4 space-y-3">
                      <div>
                        <div className="text-xs text-slate-500">Actually active</div>
                        <div className="text-2xl font-bold tabular-nums">{fmtPct(v.actual_active_rate, 1)}</div>
                        <div className="text-xs text-slate-400">model forecast: {fmtPct(v.avg_p_active, 1)}</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500">Share of next-month spend</div>
                        <div className="text-2xl font-bold tabular-nums">{fmtPct(v.share_of_future_spend, 0)}</div>
                        <div className="text-xs text-slate-400">avg spend: {fmtKzt(v.avg_future_spend)}</div>
                      </div>
                    </div>
                  )}
                  <div className="mt-4 border-t border-slate-100 pt-3 text-xs">
                    <div className="font-semibold text-slate-500">Recommended play</div>
                    <p className="mt-1 text-slate-700">{s.recommended_play}</p>
                  </div>
                  <div className="mt-auto pt-3 text-xs text-slate-500">
                    Most common next best: <b className="text-slate-700">{s.most_common_next_product}</b> · avg age {s.avg_age.toFixed(0)}
                  </div>
                </div>
              );
            })}
          </div>
          {high?.validated_on_test_month && low?.validated_on_test_month && (
            <div className="mx-5 mb-5 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-900">
              In the test month <b>{fmtPct(high.validated_on_test_month.actual_active_rate, 0)}</b> of High customers were active vs{" "}
              <b>{fmtPct(low.validated_on_test_month.actual_active_rate, 1)}</b> of Low, and High brought in{" "}
              <b>{fmtPct(high.validated_on_test_month.share_of_future_spend, 0)}</b> of all next-month spend.
            </div>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Churn headline */}
        <Card className="overflow-hidden">
          <div className="flex h-full flex-col bg-gradient-to-br from-red-50 to-white p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
              <TrendingDown className="h-4 w-4" /> Churn risk · Medium segment
            </div>
            {churn.isPending ? (
              <Skeleton className="mt-4 h-16 w-3/4" />
            ) : churn.isError ? (
              <ErrorBox className="mt-4" error={churn.error} onRetry={() => churn.refetch()} />
            ) : (
              <>
                <div className="mt-3 text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
                  {fmtInt(churn.data.total)} Medium customers
                </div>
                <div className="mt-1 text-lg text-slate-700">
                  with an average churn risk of <b className="text-red-600">{fmtPct(churn.data.avg_churn_risk, 0)}</b>
                </div>
                <p className="mt-2 text-sm text-slate-500">
                  {fmtInt(churn.data.high_risk_users)} of them are high risk. This is the battleground: win-back pushes and time-limited cashback.
                </p>
              </>
            )}
            <div className="mt-auto pt-5">
              <Link to="/campaigns?tab=churn&segment=Medium">
                <Button variant="primary">
                  Open retention campaign <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </Card>

        {/* Demo what-if */}
        <Card>
          <div className="flex h-full flex-col p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-brand-700">
              <FlaskConical className="h-4 w-4" /> What-if simulator
            </div>
            <p className="mt-3 text-lg text-slate-800">The model re-scores a customer live with all 6 models.</p>
            <div className="mt-4 grid gap-3">
              <Link
                to="/users/474716/what-if?scenario=card_purchase&amount=20000&run=1"
                className="group flex items-center justify-between rounded-xl border border-slate-200 p-4 hover:border-brand-500 hover:bg-brand-50/40"
              >
                <div>
                  <div className="font-semibold">Customer 474716 pays 20,000 ₸ by card</div>
                  <div className="text-sm text-slate-500">Low → High with one purchase</div>
                </div>
                <ArrowRight className="h-5 w-5 text-slate-400 group-hover:text-brand-600" />
              </Link>
              <Link
                to="/users/1312096/what-if?scenario=goes_quiet_30_days&run=1"
                className="group flex items-center justify-between rounded-xl border border-slate-200 p-4 hover:border-brand-500 hover:bg-brand-50/40"
              >
                <div>
                  <div className="font-semibold">Customer 1312096 goes quiet for 30 days</div>
                  <div className="text-sm text-slate-500">High → Medium: how fast the score decays</div>
                </div>
                <ArrowRight className="h-5 w-5 text-slate-400 group-hover:text-brand-600" />
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
