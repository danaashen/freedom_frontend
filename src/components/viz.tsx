import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import type { Reason, Segment } from "../api";
import { PRODUCT_COLOR, SEGMENT_COLOR, fmtNum, fmtPct } from "../format";
import { useMeta } from "../hooks";

/** Animate a number from its previous value to `value`. */
export function useAnimatedNumber(value: number, ms = 900) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      const v = a + (value - a) * e;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      from.current = value;
    };
  }, [value, ms]);
  return shown;
}

/** Semicircle 0–100 gauge, coloured by segment, with the 50/80 segment boundaries marked. */
export function ScoreGauge({ score, segment, size = 240, label }: { score: number; segment: Segment; size?: number; label?: string }) {
  const v = useAnimatedNumber(score);
  const r = 90;
  const cx = 110;
  const cy = 105;
  const len = Math.PI * r;
  const arc = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`;
  const tick = (p: number) => {
    const ang = Math.PI * (1 - p / 100);
    const x1 = cx + (r - 16) * Math.cos(ang);
    const y1 = cy - (r - 16) * Math.sin(ang);
    const x2 = cx + (r + 16) * Math.cos(ang);
    const y2 = cy - (r + 16) * Math.sin(ang);
    return { x1, y1, x2, y2, tx: cx + (r + 26) * Math.cos(ang), ty: cy - (r + 26) * Math.sin(ang) };
  };
  const color = SEGMENT_COLOR[segment];
  return (
    <div className="flex flex-col items-center" style={{ width: size }}>
      <svg viewBox="0 -22 220 147" width={size} height={(size * 147) / 220} role="img" aria-label={`Freedom Score ${score.toFixed(1)}`}>
        <path d={arc} fill="none" stroke="#eef2f6" strokeWidth={18} strokeLinecap="round" />
        <path
          d={arc}
          fill="none"
          stroke={color}
          strokeWidth={18}
          strokeLinecap="round"
          strokeDasharray={len}
          strokeDashoffset={len * (1 - Math.max(0.5, v) / 100)}
        />
        {[50, 80].map((p) => {
          const t = tick(p);
          return (
            <g key={p}>
              <line x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke="#fff" strokeWidth={2.5} />
              <text x={t.tx} y={t.ty} fontSize={9} fill="#94a3b8" textAnchor="middle" dominantBaseline="middle">
                {p}
              </text>
            </g>
          );
        })}
        <text x={cx} y={cy - 18} textAnchor="middle" fontSize={40} fontWeight={800} fill="#0f172a" className="tabular-nums">
          {v.toFixed(1)}
        </text>
        <text x={cx} y={cy + 2} textAnchor="middle" fontSize={10} fill="#64748b">
          {label ?? "out of 100"}
        </text>
      </svg>
    </div>
  );
}

/** Diverging bar chart of SHAP reasons: green = raises, red = lowers, length = |impact|. */
export function ReasonsChart({ reasons, compact }: { reasons: Reason[]; compact?: boolean }) {
  const max = Math.max(...reasons.map((r) => Math.abs(r.impact)), 0.0001);
  return (
    <div className="flex flex-col gap-1">
      <div className="grid grid-cols-[1fr_1fr] gap-2 px-1 pb-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">
        <span className="text-right">← lowers</span>
        <span>raises →</span>
      </div>
      {reasons.map((r) => {
        const w = (Math.abs(r.impact) / max) * 100;
        const up = r.impact > 0;
        return (
          <div key={r.feature} className="group rounded-lg px-1 py-1.5 hover:bg-slate-50" title={`${r.feature}: impact ${r.impact.toFixed(3)}`}>
            <div className="grid grid-cols-[1fr_1fr] items-center gap-0">
              <div className="flex justify-end border-r border-slate-300 pr-0">
                {!up && <div className="h-3.5 rounded-l bg-red-500" style={{ width: `${w}%` }} />}
              </div>
              <div className="flex">{up && <div className="h-3.5 rounded-r bg-emerald-600" style={{ width: `${w}%` }} />}</div>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="text-slate-700">{compact ? r.label : r.text}</span>
              <span className={clsx("shrink-0 text-xs font-semibold tabular-nums", up ? "text-emerald-700" : "text-red-600")}>
                {up ? "+" : "−"}
                {Math.abs(r.impact).toFixed(2)}
              </span>
            </div>
            {compact && <div className="text-xs text-slate-400">value: {fmtNum(r.value)}</div>}
          </div>
        );
      })}
    </div>
  );
}

/** Horizontal bars of purchase probability per product. */
export function PropensityBars({
  items,
  highlight,
  compareTo,
}: {
  items: { product: string; probability: number }[];
  highlight?: string[];
  compareTo?: Record<string, number>;
}) {
  const { productName } = useMeta();
  const max = Math.max(...items.map((i) => i.probability), ...(compareTo ? Object.values(compareTo) : []), 0.0001);
  return (
    <div className="flex flex-col gap-3">
      {items.map((i) => (
        <div key={i.product}>
          <div className="mb-1 flex items-baseline justify-between text-sm">
            <span className={clsx("text-slate-700", highlight?.includes(i.product) && "font-semibold text-slate-900")}>
              {productName(i.product)}
            </span>
            <span className="tabular-nums text-slate-600">
              {compareTo && compareTo[i.product] !== undefined && (
                <span className="mr-1 text-slate-400">{fmtPct(compareTo[i.product])} →</span>
              )}
              <span className="font-semibold text-slate-900">{fmtPct(i.probability)}</span>
            </span>
          </div>
          <div className="relative h-2.5 overflow-hidden rounded-full bg-slate-100">
            {compareTo && compareTo[i.product] !== undefined && (
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-slate-300"
                style={{ width: `${(compareTo[i.product] / max) * 100}%` }}
              />
            )}
            <div
              className="absolute inset-y-0 left-0 rounded-full transition-all duration-700"
              style={{ width: `${Math.max(1, (i.probability / max) * 100)}%`, background: PRODUCT_COLOR[i.product] ?? "#64748b", opacity: compareTo ? 0.85 : 1 }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
