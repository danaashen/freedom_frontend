import { useMutation, useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { AlertTriangle, ArrowLeft, ArrowRight, Plus, Play, Settings2, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api, type FeatureDef, type ScoreState, type WhatIfRequest, type WhatIfResponse } from "../api";
import { Button, Card, CardHeader, Empty, ErrorBox, Field, ProductTag, RiskBadge, SegmentBadge, Select, Skeleton, Spinner, inputCls, useToast } from "../components/ui";
import { PropensityBars, ReasonsChart, ScoreGauge, useAnimatedNumber } from "../components/viz";
import { SEGMENT_COLOR, fmtNum, fmtPct } from "../format";
import { useMeta } from "../hooks";
import { PageTitle } from "./Dashboard";

const DEMOS = [
  { id: 474716, scenario: "card_purchase", amount: 20000, title: "474716 pays 20,000 ₸ by card", hint: "Low → High" },
  { id: 1312096, scenario: "goes_quiet_30_days", title: "1312096 goes quiet for 30 days", hint: "High → Medium" },
];

function demoHref(d: (typeof DEMOS)[number]) {
  return `/users/${d.id}/what-if?scenario=${d.scenario}${d.amount ? `&amount=${d.amount}` : ""}&run=1`;
}

function PickUser() {
  const [id, setId] = useState("");
  const navigate = useNavigate();
  const toast = useToast();
  const random = useMutation({
    mutationFn: () => api.randomUser(),
    onSuccess: (u) => navigate(`/users/${u.customer_id}/what-if`),
    onError: (e) => toast(e.message),
  });
  return (
    <div>
      <PageTitle title="What-if simulator" subtitle="Pick a customer: the model re-scores their Freedom Score, churn risk and offers after a hypothetical event." />
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <div className="font-semibold">Customer by ID</div>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (id) navigate(`/users/${id}/what-if`);
            }}
          >
            <input className={inputCls + " flex-1"} inputMode="numeric" placeholder="e.g. 474716" value={id} onChange={(e) => setId(e.target.value.replace(/\D/g, ""))} />
            <Button variant="primary" type="submit" disabled={!id}>
              Open
            </Button>
          </form>
          <Button className="mt-3" onClick={() => random.mutate()} disabled={random.isPending}>
            {random.isPending && <Spinner />} Random customer
          </Button>
        </Card>
        <Card className="p-6">
          <div className="font-semibold">Ready-made demos</div>
          <div className="mt-3 grid gap-2">
            {DEMOS.map((d) => (
              <Link key={d.id} to={demoHref(d)} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:border-brand-500 hover:bg-brand-50/40">
                <div>
                  <div className="font-semibold">{d.title}</div>
                  <div className="text-sm text-slate-500">{d.hint}</div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

type ChangeRow = { feature: string; value: string };

export default function WhatIfPage() {
  const { id } = useParams();
  if (!id) return <PickUser />;
  return <Simulator key={id} id={id} />;
}

function Simulator({ id }: { id: string }) {
  const [sp, setSp] = useSearchParams();
  const meta = useMeta();
  const user = useQuery({ queryKey: ["user", id], queryFn: () => api.user(id) });
  const scenarios = useQuery({ queryKey: ["scenarios"], queryFn: api.scenarios, staleTime: Infinity });
  const features = useQuery({ queryKey: ["features"], queryFn: api.features, staleTime: Infinity });

  const [scenario, setScenario] = useState<string>(sp.get("scenario") ?? "");
  const [amount, setAmount] = useState<string>(sp.get("amount") ?? "");
  const [product, setProduct] = useState<string>(sp.get("product") ?? "travel");
  const [advanced, setAdvanced] = useState(false);
  const [changes, setChanges] = useState<ChangeRow[]>([]);

  const sc = scenarios.data?.find((s) => s.id === scenario);
  const featMap = useMemo(() => new Map((features.data ?? []).map((f) => [f.feature, f])), [features.data]);

  const run = useMutation({ mutationFn: (body: WhatIfRequest) => api.whatIf(id, body) });

  const buildBody = (): WhatIfRequest | string => {
    const body: WhatIfRequest = {};
    if (scenario) {
      body.scenario = scenario;
      if (sc?.params.includes("amount") && amount) {
        const n = Number(amount);
        if (!(n > 0)) return "Amount must be greater than zero";
        body.amount = n;
      }
      if (sc?.params.includes("product")) body.product = product;
    }
    if (advanced) {
      const ch: Record<string, number | string | null> = {};
      for (const c of changes) {
        if (!c.feature) continue;
        const def = featMap.get(c.feature);
        if (c.value === "") ch[c.feature] = null;
        else if (def?.type === "number") {
          const n = Number(c.value.replace(",", "."));
          if (Number.isNaN(n)) return `“${def.label}”: a number is required`;
          ch[c.feature] = n;
        } else ch[c.feature] = c.value;
      }
      if (Object.keys(ch).length) body.changes = ch;
    }
    if (!body.scenario && !body.changes) return "Choose a scenario or set some feature changes";
    return body;
  };

  const submit = () => {
    const b = buildBody();
    if (typeof b === "string") {
      run.reset();
      setLocalError(b);
      return;
    }
    setLocalError(null);
    run.mutate(b);
    const next = new URLSearchParams();
    if (b.scenario) next.set("scenario", b.scenario);
    if (b.amount) next.set("amount", String(b.amount));
    if (b.product) next.set("product", b.product);
    setSp(next, { replace: true });
  };
  const [localError, setLocalError] = useState<string | null>(null);

  // auto-run demo links (?run=1) once scenarios are loaded
  const autoRan = useRef(false);
  useEffect(() => {
    if (autoRan.current || sp.get("run") !== "1" || !scenarios.data) return;
    autoRan.current = true;
    submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarios.data]);

  return (
    <div>
      <Link to={`/users/${id}`} className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" /> Customer profile #{id}
      </Link>
      <PageTitle
        title="What-if simulator"
        subtitle="The customer is re-scored live with all 6 models, as if the event happened yesterday."
        right={
          user.data && (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm">
              <span className="font-semibold">#{user.data.customer_id}</span>
              <span className="text-slate-500">
                {user.data.profile.city}, age {user.data.profile.age}
              </span>
              <span className="font-bold tabular-nums">{user.data.freedom_score.score.toFixed(1)}</span>
              <SegmentBadge segment={user.data.freedom_score.segment} />
            </div>
          )
        }
      />
      {user.isError && <ErrorBox className="mb-4" error={user.error} />}

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        {/* Controls */}
        <Card className="h-fit p-5">
          <div className="text-sm font-semibold">Scenario</div>
          {scenarios.isPending ? (
            <div className="mt-3 space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : scenarios.isError ? (
            <ErrorBox className="mt-3" error={scenarios.error} />
          ) : (
            <div className="mt-3 grid gap-2">
              {scenarios.data.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setScenario(scenario === s.id ? "" : s.id)}
                  className={clsx(
                    "rounded-xl border p-3 text-left transition",
                    scenario === s.id ? "border-brand-500 bg-brand-50 ring-2 ring-brand-500/20" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50",
                  )}
                >
                  <div className="text-sm font-semibold">{s.name}</div>
                  <div className="mt-0.5 text-xs text-slate-500">{s.description}</div>
                </button>
              ))}
            </div>
          )}

          {sc && sc.params.length > 0 && (
            <div className="mt-4 grid gap-3">
              {sc.params.includes("product") && (
                <Field label="Product">
                  <Select value={product} onChange={setProduct} options={(meta.data?.products ?? []).map((p) => ({ value: p.id, label: p.name }))} />
                </Field>
              )}
              {sc.params.includes("amount") && (
                <Field label="Amount, ₸ (empty = default)">
                  <input className={inputCls} inputMode="decimal" placeholder="e.g. 20000" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} />
                </Field>
              )}
            </div>
          )}

          <button onClick={() => setAdvanced((a) => !a)} className="mt-5 flex items-center gap-1.5 text-left text-sm font-semibold text-slate-600 hover:text-slate-900">
            <Settings2 className="h-4 w-4 shrink-0" /> {advanced ? "Hide advanced mode" : "Advanced mode: edit features"}
          </button>
          {advanced && (
            <AdvancedEditor features={features.data} loading={features.isPending} rows={changes} onChange={setChanges} featMap={featMap} />
          )}

          <Button variant="primary" className="mt-5 w-full" onClick={submit} disabled={run.isPending}>
            {run.isPending ? <Spinner /> : <Play className="h-4 w-4" />} Re-score
          </Button>
          {localError && <div className="mt-3 text-sm text-red-600">{localError}</div>}
        </Card>

        {/* Result */}
        <div className="min-w-0">
          {run.isError && <ErrorBox className="mb-4" error={run.error} />}
          {run.isPending && <Skeleton className="h-[480px]" />}
          {!run.isPending && run.data && <WhatIfResult r={run.data} />}
          {!run.isPending && !run.data && !run.isError && (
            <Card className="flex h-80 flex-col items-center justify-center gap-2 text-center text-slate-500">
              <Play className="h-8 w-8 text-slate-300" />
              <div className="font-medium">Choose a scenario and click “Re-score”</div>
              <div className="text-sm text-slate-400">The result shows the score before and after, any segment change and the new reasons.</div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function AdvancedEditor({
  features,
  loading,
  rows,
  onChange,
  featMap,
}: {
  features: FeatureDef[] | undefined;
  loading: boolean;
  rows: ChangeRow[];
  onChange: (r: ChangeRow[]) => void;
  featMap: Map<string, FeatureDef>;
}) {
  if (loading) return <Skeleton className="mt-3 h-20" />;
  const upd = (i: number, patch: Partial<ChangeRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="mt-3 space-y-3 rounded-xl bg-slate-50 p-3">
      {rows.length === 0 && <div className="text-xs text-slate-500">Set any of the {features?.length ?? 152} model features directly.</div>}
      {rows.map((r, i) => {
        const def = featMap.get(r.feature);
        return (
          <div key={i} className="space-y-1.5 rounded-lg bg-white p-2 ring-1 ring-slate-200">
            <div className="flex gap-1.5">
              <select className={inputCls + " min-w-0 flex-1 text-xs"} value={r.feature} onChange={(e) => upd(i, { feature: e.target.value, value: "" })}>
                <option value="">— feature —</option>
                {features?.map((f) => (
                  <option key={f.feature} value={f.feature}>
                    {f.label}
                  </option>
                ))}
              </select>
              <button className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={() => onChange(rows.filter((_, j) => j !== i))} aria-label="Remove">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            {def &&
              (def.type === "category" ? (
                <select className={inputCls + " w-full text-xs"} value={r.value} onChange={(e) => upd(i, { value: e.target.value })}>
                  <option value="">— value —</option>
                  {def.allowed_values?.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              ) : (
                <input className={inputCls + " w-full text-xs"} inputMode="decimal" placeholder="Number (empty = no value)" value={r.value} onChange={(e) => upd(i, { value: e.target.value })} />
              ))}
            {def && <div className="font-mono text-[10px] text-slate-400">{def.feature}</div>}
          </div>
        );
      })}
      <Button size="sm" onClick={() => onChange([...rows, { feature: "", value: "" }])}>
        <Plus className="h-3.5 w-3.5" /> Add feature
      </Button>
    </div>
  );
}

function Delta({ value, suffix = "", digits = 1 }: { value: number; suffix?: string; digits?: number }) {
  const v = useAnimatedNumber(value);
  const up = value > 0;
  const zero = Math.abs(value) < 10 ** -digits / 2;
  return (
    <span className={clsx("inline-flex items-center gap-1 font-bold tabular-nums", zero ? "text-slate-500" : up ? "text-emerald-600" : "text-red-600")}>
      {!zero && (up ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />)}
      {up ? "+" : ""}
      {v.toFixed(digits)}
      {suffix}
    </span>
  );
}

function BeforeAfterRow({ label, before, after }: { label: string; before: React.ReactNode; after: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 border-b border-slate-100 py-2.5 text-sm last:border-0">
      <span className="text-slate-500">{label}</span>
      <span>{before}</span>
      <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
      <span>{after}</span>
    </div>
  );
}

function WhatIfResult({ r }: { r: WhatIfResponse }) {
  const b = r.before;
  const a = r.after;
  const changedProps = (s: ScoreState) => Object.entries(s.propensities).map(([product, probability]) => ({ product, probability }));
  const afterProps = changedProps(a).sort((x, y) => y.probability - x.probability);

  return (
    <div className="space-y-6">
      {r.warning && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <div className="font-semibold">Warning</div>
            {r.warning}
          </div>
        </div>
      )}

      <Card className="overflow-hidden">
        {r.change.segment_changed && (
          <div
            className="px-5 py-2 text-center text-sm font-semibold text-white"
            style={{ background: `linear-gradient(90deg, ${SEGMENT_COLOR[b.segment]}, ${SEGMENT_COLOR[a.segment]})` }}
          >
            Segment change: {b.segment} → {a.segment}
          </div>
        )}
        <div className="p-5">
          {r.scenario_description && <div className="mb-3 text-sm text-slate-500">{r.scenario_description}</div>}
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-8">
            <div className="flex flex-col items-center">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Before</div>
              <ScoreGauge score={b.freedom_score} segment={b.segment} size={200} />
              <SegmentBadge segment={b.segment} />
            </div>
            <div className="flex flex-col items-center gap-1">
              <ArrowRight className="h-8 w-8 text-slate-300" />
              <div className="text-3xl">
                <Delta value={r.change.freedom_score} />
              </div>
              <div className="text-xs text-slate-500">
                P(active): <Delta value={r.change.p_active_30d * 100} suffix=" pp" />
              </div>
            </div>
            <div className="flex flex-col items-center">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">After</div>
              <ScoreGauge score={a.freedom_score} segment={a.segment} size={200} />
              <SegmentBadge segment={a.segment} />
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="p-5">
          <div className="mb-2 text-sm font-semibold">Before and after</div>
          <BeforeAfterRow label="P(active 30d)" before={fmtPct(b.p_active_30d)} after={<b>{fmtPct(a.p_active_30d)}</b>} />
          <BeforeAfterRow
            label="Churn risk"
            before={<RiskBadge risk={b.churn_risk} level={b.churn_risk_level} />}
            after={<RiskBadge risk={a.churn_risk} level={a.churn_risk_level} />}
          />
          <BeforeAfterRow label="Next best" before={<ProductTag id={b.next_best_product} />} after={<ProductTag id={a.next_best_product} />} />
          <BeforeAfterRow label="Cross-sell" before={<ProductTag id={b.cross_sell_product} />} after={<ProductTag id={a.cross_sell_product} />} />
          <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">
            <div className="text-xs font-semibold text-slate-500">Retention action</div>
            {b.retention_action !== a.retention_action ? (
              <>
                <div className="mt-1 text-slate-400 line-through">{b.retention_action}</div>
                <div className="font-medium text-slate-800">{a.retention_action}</div>
              </>
            ) : (
              <div className="mt-1 font-medium text-slate-800">{a.retention_action ?? "—"}</div>
            )}
          </div>
        </Card>
        <Card className="p-5">
          <div className="mb-3 text-sm font-semibold">Product purchase probability</div>
          <PropensityBars items={afterProps} compareTo={b.propensities} />
          <div className="mt-3 text-xs text-slate-400">Grey = before, colour = after.</div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Changed features" subtitle={`${r.changed_features.length} model features changed`} />
        <div className="mt-3 overflow-x-auto">
          {r.changed_features.length === 0 ? (
            <Empty text="No features changed" />
          ) : (
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-2">Feature</th>
                  <th className="px-5 py-2 text-right">Before</th>
                  <th className="px-5 py-2 text-right">After</th>
                </tr>
              </thead>
              <tbody>
                {r.changed_features.map((f) => (
                  <tr key={f.feature} className="border-b border-slate-50">
                    <td className="px-5 py-2">
                      {f.label}
                      <div className="font-mono text-[10px] text-slate-400">{f.feature}</div>
                    </td>
                    <td className="px-5 py-2 text-right tabular-nums text-slate-500">{fmtNum(f.before)}</td>
                    <td className="px-5 py-2 text-right font-semibold tabular-nums">{fmtNum(f.after)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title="Why this score after the change" subtitle="Top 8 factors (SHAP) for the customer's new state" />
        <div className="p-5">{r.reasons_after.length ? <ReasonsChart reasons={r.reasons_after} /> : <Empty />}</div>
      </Card>

      {r.note && <div className="text-xs text-slate-400">{r.note}</div>}
    </div>
  );
}
