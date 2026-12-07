import clsx from "clsx";
import { AlertTriangle, Inbox, Loader2 } from "lucide-react";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { RiskLevel, Segment } from "../api";
import { RISK_RU, SEGMENT_BADGE, fmtPct } from "../format";
import { useMeta } from "../hooks";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={clsx("rounded-2xl border border-slate-200 bg-white shadow-sm", className)}>{children}</div>;
}

export function CardHeader({ title, subtitle, right }: { title: ReactNode; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
      <div>
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function SegmentBadge({ segment, className }: { segment: Segment; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        SEGMENT_BADGE[segment],
        className,
      )}
    >
      <span
        className={clsx(
          "h-1.5 w-1.5 rounded-full",
          segment === "High" ? "bg-emerald-600" : segment === "Medium" ? "bg-blue-600" : "bg-slate-400",
        )}
      />
      {segment}
    </span>
  );
}

export function RiskBadge({ risk, level }: { risk: number | null; level: RiskLevel | null }) {
  if (risk === null || level === null) return <span className="text-slate-400">—</span>;
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset",
        level === "high" ? "bg-red-50 text-red-700 ring-red-600/20" : "bg-slate-50 text-slate-600 ring-slate-500/20",
      )}
      title={`Churn risk: ${RISK_RU[level]}`}
    >
      {level === "high" && <AlertTriangle className="h-3 w-3" />}
      {fmtPct(risk, 0)}
    </span>
  );
}

export function ScoreBar({ score, segment }: { score: number; segment: Segment }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-10 text-right font-semibold tabular-nums">{score.toFixed(1)}</span>
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
        <div
          className={clsx(
            "h-full rounded-full",
            segment === "High" ? "bg-emerald-600" : segment === "Medium" ? "bg-blue-600" : "bg-slate-400",
          )}
          style={{ width: `${Math.max(2, score)}%` }}
        />
      </div>
    </div>
  );
}

export function ProductTag({ id }: { id: string | null | undefined }) {
  const { productName } = useMeta();
  if (!id) return <span className="text-slate-400">—</span>;
  if (id === "none") return <span className="text-slate-400">all bought</span>;
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700" title={productName(id)}>
      {id}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("animate-pulse rounded-lg bg-slate-200/70", className)} />;
}

export function ErrorBox({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    <div className={clsx("flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800", className)}>
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1">
        <div className="font-semibold">Error</div>
        <div className="mt-0.5 break-words">{msg}</div>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="rounded-lg bg-white px-3 py-1 text-xs font-semibold ring-1 ring-red-200 hover:bg-red-100">
          Retry
        </button>
      )}
    </div>
  );
}

export function Empty({ text = "No data", className }: { text?: string; className?: string }) {
  return (
    <div className={clsx("flex flex-col items-center justify-center gap-2 py-10 text-sm text-slate-400", className)}>
      <Inbox className="h-6 w-6" />
      {text}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={clsx("h-4 w-4 animate-spin", className)} />;
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost"; size?: "sm" | "md" };
export function Button({ variant = "secondary", size = "md", className, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm",
        variant === "primary" && "bg-brand-600 text-white shadow-sm hover:bg-brand-700",
        variant === "secondary" && "bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-50",
        variant === "ghost" && "text-slate-600 hover:bg-slate-100",
        className,
      )}
    />
  );
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={clsx("flex flex-col gap-1 text-xs font-medium text-slate-500", className)}>
      {label}
      {children}
    </label>
  );
}

export const inputCls =
  "h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20";

export function Select({
  value,
  onChange,
  options,
  placeholder,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  className?: string;
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={clsx(inputCls, className)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Stat({ label, value, hint, accent }: { label: string; value: ReactNode; hint?: ReactNode; accent?: string }) {
  return (
    <Card className="p-5">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900" style={accent ? { color: accent } : undefined}>
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </Card>
  );
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={clsx(
            "rounded-lg px-3 py-1.5 text-sm font-semibold transition",
            value === t.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Pagination({
  total,
  limit,
  offset,
  onChange,
}: {
  total: number;
  limit: number;
  offset: number;
  onChange: (offset: number) => void;
}) {
  const page = Math.floor(offset / limit) + 1;
  const pages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
      <div>
        {total === 0 ? "0" : `${(offset + 1).toLocaleString("ru-RU")}–${Math.min(offset + limit, total).toLocaleString("ru-RU")}`} of{" "}
        <span className="font-semibold text-slate-700">{total.toLocaleString("ru-RU")}</span>
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" disabled={offset === 0} onClick={() => onChange(0)}>
          «
        </Button>
        <Button size="sm" disabled={offset === 0} onClick={() => onChange(Math.max(0, offset - limit))}>
          Previous
        </Button>
        <span className="tabular-nums">
          {page.toLocaleString("ru-RU")} / {pages.toLocaleString("ru-RU")}
        </span>
        <Button size="sm" disabled={offset + limit >= total} onClick={() => onChange(offset + limit)}>
          Next
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- toasts

type Toast = { id: number; text: string; kind: "error" | "info" };
const ToastCtx = createContext<(text: string, kind?: Toast["kind"]) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, kind: Toast["kind"] = "error") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(92vw,380px)] flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={clsx(
              "pointer-events-auto flex items-start gap-2 rounded-xl px-4 py-3 text-sm shadow-lg ring-1",
              t.kind === "error" ? "bg-red-600 text-white ring-red-700" : "bg-slate-900 text-white ring-slate-800",
            )}
          >
            {t.kind === "error" && <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
            <span className="break-words">{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
