import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { BarChart3, Brain, FlaskConical, LayoutDashboard, Megaphone, Menu, ServerOff, Users, X } from "lucide-react";
import { useState } from "react";
import { NavLink, Route, Routes, useLocation } from "react-router-dom";
import { API_URL, api } from "./api";
import { Button, Spinner } from "./components/ui";
import { fmtDate, fmtInt } from "./format";
import Campaigns from "./pages/Campaigns";
import Dashboard from "./pages/Dashboard";
import Model from "./pages/Model";
import UserPage from "./pages/UserPage";
import UsersList from "./pages/UsersList";
import WhatIfPage from "./pages/WhatIf";

const NAV = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/users", label: "Users", icon: Users },
  { to: "/what-if", label: "Simulator", icon: FlaskConical },
  { to: "/campaigns", label: "Campaigns", icon: Megaphone },
  { to: "/model", label: "About the model", icon: Brain },
];

function BackendDown({ onRetry, retrying }: { onRetry: () => void; retrying: boolean }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <ServerOff className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold">Backend is not running</h1>
        <p className="mt-2 text-sm text-slate-600">
          No response from <code className="rounded bg-slate-100 px-1.5 py-0.5">{API_URL}/health</code>.
          Start the backend and click “Check again”.
        </p>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-slate-700">
          <li>
            Put <b>SAPP hackathon.zip</b> into <code className="rounded bg-slate-100 px-1">freedom-backend/data/</code>.
          </li>
          <li>
            Windows: run <code className="rounded bg-slate-100 px-1">start.bat</code>; Mac/Linux:{" "}
            <code className="rounded bg-slate-100 px-1">./start.sh</code> in <code className="rounded bg-slate-100 px-1">freedom-backend/</code>.
          </li>
          <li>The first run takes 5–10 minutes (building features and the database); later runs take seconds.</li>
          <li>
            If the backend runs on another address, set <code className="rounded bg-slate-100 px-1">VITE_API_URL</code> in{" "}
            <code className="rounded bg-slate-100 px-1">.env</code> and restart <code className="rounded bg-slate-100 px-1">npm run dev</code>.
          </li>
        </ol>
        <Button variant="primary" className="mt-6" onClick={onRetry} disabled={retrying}>
          {retrying && <Spinner />}
          Check again
        </Button>
      </div>
    </div>
  );
}

export default function App() {
  const health = useQuery({ queryKey: ["health"], queryFn: api.health, retry: 0, staleTime: 60_000 });
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const inWhatIf = loc.pathname.endsWith("/what-if");
  const navActive = (to: string, isActive: boolean) =>
    to === "/what-if" ? inWhatIf : to === "/users" ? isActive && !inWhatIf : isActive;

  if (health.isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-slate-500">
        <Spinner /> Connecting to the backend…
      </div>
    );
  }
  if (health.isError) return <BackendDown onRetry={() => health.refetch()} retrying={health.isFetching} />;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
          <NavLink to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <div className="text-base font-bold">Freedom Score</div>
              <div className="text-[11px] text-slate-500">ML scoring of SuperApp customers</div>
            </div>
          </NavLink>
          <nav className="hidden flex-1 items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  clsx(
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition",
                    navActive(n.to, isActive) ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                  )
                }
              >
                <n.icon className="h-4 w-4" />
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto hidden items-center gap-2 text-xs text-slate-500 sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {fmtInt(health.data.customers)} customers · as of {fmtDate(health.data.as_of)}
          </div>
          <button className="ml-auto rounded-lg p-2 hover:bg-slate-100 sm:ml-0 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <nav className="border-t border-slate-100 px-4 py-2 lg:hidden">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  clsx("flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold", navActive(n.to, isActive) ? "bg-brand-50 text-brand-700" : "text-slate-600")
                }
              >
                <n.icon className="h-4 w-4" />
                {n.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>
      <main key={loc.pathname.split("/")[1]} className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/users" element={<UsersList />} />
          <Route path="/users/:id" element={<UserPage />} />
          <Route path="/users/:id/what-if" element={<WhatIfPage />} />
          <Route path="/what-if" element={<WhatIfPage />} />
          <Route path="/campaigns" element={<Campaigns />} />
          <Route path="/model" element={<Model />} />
          <Route path="*" element={<div className="py-20 text-center text-slate-500">Page not found</div>} />
        </Routes>
      </main>
      <footer className="mx-auto max-w-7xl px-4 pb-8 text-xs text-slate-400 sm:px-6">
        Freedom Score · FreedomProfile hackathon (SAPP) · LightGBM models · data as of {fmtDate(health.data.as_of)} · API: {API_URL}
      </footer>
    </div>
  );
}
