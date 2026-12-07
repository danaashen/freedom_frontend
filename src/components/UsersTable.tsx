import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import type { UserSummary } from "../api";
import { GENDER_RU } from "../format";
import { Empty, ProductTag, RiskBadge, ScoreBar, SegmentBadge, Skeleton } from "./ui";

export interface ExtraCol<T> {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

export function UsersTable<T extends UserSummary>({
  rows,
  loading,
  extra = [],
  emptyText = "No users found",
  skeletonRows = 10,
}: {
  rows: T[] | undefined;
  loading?: boolean;
  extra?: ExtraCol<T>[];
  emptyText?: string;
  skeletonRows?: number;
}) {
  const navigate = useNavigate();
  const head = ["ID", "City", "Gender", "Age", "Freedom Score", "Segment", "Churn risk", "Next best", "Cross-sell"];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            {head.map((h) => (
              <th key={h} className="whitespace-nowrap px-4 py-3">
                {h}
              </th>
            ))}
            {extra.map((c) => (
              <th key={c.header} className="whitespace-nowrap px-4 py-3">
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading &&
            Array.from({ length: skeletonRows }).map((_, i) => (
              <tr key={i} className="border-b border-slate-50">
                {Array.from({ length: head.length + extra.length }).map((__, j) => (
                  <td key={j} className="px-4 py-3">
                    <Skeleton className="h-4 w-full" />
                  </td>
                ))}
              </tr>
            ))}
          {!loading &&
            rows?.map((u) => (
              <tr
                key={u.customer_id}
                onClick={() => navigate(`/users/${u.customer_id}`)}
                className="cursor-pointer border-b border-slate-50 transition hover:bg-brand-50/50"
              >
                <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-700">{u.customer_id}</td>
                <td className="px-4 py-2.5">{u.city ?? "—"}</td>
                <td className="px-4 py-2.5">{u.gender ? GENDER_RU[u.gender] ?? u.gender : "—"}</td>
                <td className="px-4 py-2.5 tabular-nums">{u.age ?? "—"}</td>
                <td className="px-4 py-2.5">
                  <ScoreBar score={u.freedom_score} segment={u.segment} />
                </td>
                <td className="px-4 py-2.5">
                  <SegmentBadge segment={u.segment} />
                </td>
                <td className="px-4 py-2.5">
                  <RiskBadge risk={u.churn_risk} level={u.churn_risk_level} />
                </td>
                <td className="px-4 py-2.5">
                  <ProductTag id={u.next_best_product} />
                </td>
                <td className="px-4 py-2.5">
                  <ProductTag id={u.cross_sell_product} />
                </td>
                {extra.map((c) => (
                  <td key={c.header} className={c.className ?? "px-4 py-2.5"}>
                    {c.cell(u)}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
      {!loading && rows && rows.length === 0 && <Empty text={emptyText} />}
    </div>
  );
}
