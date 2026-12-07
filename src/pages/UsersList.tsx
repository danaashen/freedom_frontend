import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { RotateCcw, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, type UsersQuery } from "../api";
import { UsersTable } from "../components/UsersTable";
import { Button, Card, ErrorBox, Field, Pagination, Select, inputCls } from "../components/ui";
import { GENDER_RU, SORT_RU } from "../format";
import { useDebounced, useMeta } from "../hooks";
import { PageTitle } from "./Dashboard";

const LIMIT = 25;
const KEYS = ["search", "segment", "city", "gender", "channel", "next_best_product", "active_last_30d", "sort"] as const;

export default function UsersList() {
  const meta = useMeta();
  const [sp, setSp] = useSearchParams();

  const get = (k: string) => sp.get(k) ?? "";
  const minScore = Number(sp.get("min_score") ?? 0);
  const maxScore = Number(sp.get("max_score") ?? 100);
  const offset = Number(sp.get("offset") ?? 0);

  const set = (patch: Record<string, string | number | null>) => {
    const next = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "" || (k === "min_score" && v === 0) || (k === "max_score" && v === 100)) next.delete(k);
      else next.set(k, String(v));
    }
    if (!("offset" in patch)) next.delete("offset");
    setSp(next, { replace: true });
  };

  // local state for typing-heavy inputs, debounced into the URL
  const [search, setSearch] = useState(get("search"));
  const [range, setRange] = useState<[number, number]>([minScore, maxScore]);
  const dSearch = useDebounced(search);
  const dRange = useDebounced(range, 300);
  useEffect(() => {
    if (dSearch !== get("search")) set({ search: dSearch.replace(/\D/g, "") });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dSearch]);
  useEffect(() => {
    if (dRange[0] !== minScore || dRange[1] !== maxScore) set({ min_score: dRange[0], max_score: dRange[1] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dRange]);

  const query: UsersQuery = {
    ...Object.fromEntries(KEYS.map((k) => [k, get(k) || undefined])),
    min_score: minScore,
    max_score: maxScore,
    limit: LIMIT,
    offset,
  };
  const users = useQuery({ queryKey: ["users", query], queryFn: () => api.users(query), placeholderData: keepPreviousData });

  const m = meta.data;
  const reset = () => {
    setSearch("");
    setRange([0, 100]);
    setSp(new URLSearchParams(), { replace: true });
  };

  return (
    <div>
      <PageTitle title="Users" subtitle="Search and filter all customers by Freedom Score, segment, churn risk and recommendations." />

      <Card className="mb-4 p-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
          <Field label="Customer ID" className="col-span-2 md:col-span-1 xl:col-span-1">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                className={inputCls + " w-full pl-8"}
                inputMode="numeric"
                placeholder="Start of ID"
                value={search}
                onChange={(e) => setSearch(e.target.value.replace(/\D/g, ""))}
              />
            </div>
          </Field>
          <Field label="Segment">
            <Select value={get("segment")} onChange={(v) => set({ segment: v })} placeholder="All" options={(m?.segments ?? []).map((s) => ({ value: s, label: s }))} />
          </Field>
          <Field label="City">
            <Select value={get("city")} onChange={(v) => set({ city: v })} placeholder="All" options={(m?.cities ?? []).map((c) => ({ value: c, label: c }))} />
          </Field>
          <Field label="Gender">
            <Select
              value={get("gender")}
              onChange={(v) => set({ gender: v })}
              placeholder="All"
              options={(m?.genders ?? []).map((g) => ({ value: g, label: GENDER_RU[g] ?? g }))}
            />
          </Field>
          <Field label="Acquisition channel">
            <Select value={get("channel")} onChange={(v) => set({ channel: v })} placeholder="All" options={(m?.channels ?? []).map((c) => ({ value: c, label: c }))} />
          </Field>
          <Field label="Next best product">
            <Select
              value={get("next_best_product")}
              onChange={(v) => set({ next_best_product: v })}
              placeholder="All"
              options={(m?.products ?? []).map((p) => ({ value: p.id, label: p.name }))}
            />
          </Field>
          <Field label="Active last 30 days">
            <Select
              value={get("active_last_30d")}
              onChange={(v) => set({ active_last_30d: v })}
              placeholder="All"
              options={[
                { value: "true", label: "Yes" },
                { value: "false", label: "No" },
              ]}
            />
          </Field>
          <Field label="Sort">
            <Select
              value={get("sort") || "score_desc"}
              onChange={(v) => set({ sort: v === "score_desc" ? "" : v })}
              options={(m?.sort_options ?? ["score_desc"]).map((s) => ({ value: s, label: SORT_RU[s] ?? s }))}
            />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <div className="flex min-w-[280px] flex-1 items-center gap-3 text-xs font-medium text-slate-500">
            <span className="whitespace-nowrap">Freedom Score</span>
            <span className="w-8 text-right font-semibold tabular-nums text-slate-800">{range[0]}</span>
            <div className="relative h-6 flex-1">
              <div className="absolute top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-slate-200" />
              <div
                className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-brand-500"
                style={{ left: `${range[0]}%`, width: `${range[1] - range[0]}%` }}
              />
              <input
                type="range"
                min={0}
                max={100}
                value={range[0]}
                aria-label="Minimum score"
                onChange={(e) => setRange([Math.min(Number(e.target.value), range[1]), range[1]])}
                className="range-thumb pointer-events-none absolute inset-0 w-full appearance-none bg-transparent"
              />
              <input
                type="range"
                min={0}
                max={100}
                value={range[1]}
                aria-label="Maximum score"
                onChange={(e) => setRange([range[0], Math.max(Number(e.target.value), range[0])])}
                className="range-thumb pointer-events-none absolute inset-0 w-full appearance-none bg-transparent"
              />
            </div>
            <span className="w-8 font-semibold tabular-nums text-slate-800">{range[1]}</span>
          </div>
          <Button size="sm" variant="ghost" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset filters
          </Button>
        </div>
      </Card>

      <Card>
        {users.isError ? (
          <ErrorBox className="m-5" error={users.error} onRetry={() => users.refetch()} />
        ) : (
          <div className={users.isPlaceholderData ? "opacity-60 transition" : "transition"}>
            <UsersTable rows={users.data?.items} loading={users.isPending} />
          </div>
        )}
        {users.data && <Pagination total={users.data.total} limit={LIMIT} offset={offset} onChange={(o) => set({ offset: o || null })} />}
      </Card>
    </div>
  );
}
