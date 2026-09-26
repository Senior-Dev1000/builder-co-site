import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { BookOpen, Flame, LayoutDashboard, Menu, Printer, Settings as SettingsIcon, X } from "lucide-react";
import { ROLES, STAGES, type RoleId } from "@/lib/framework";
import { stageComplete, stageUnlocked, useStore } from "@/lib/store";
import { cx, Input, Select } from "./ui";

const link = ({ isActive }: { isActive: boolean }) =>
  cx(
    "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm",
    isActive ? "bg-slate-800 text-white" : "text-slate-300 hover:bg-slate-800/60 hover:text-white",
  );

function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const cycle = useStore((s) => s.cycle);
  const actor = useStore((s) => s.actor);
  const setActor = useStore((s) => s.setActor);
  const firm = useStore((s) => s.mandate.firm);

  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto p-4">
      <div className="flex items-center gap-2 text-white">
        <Flame className="h-6 w-6 text-ember-500" />
        <div>
          <div className="font-bold leading-tight">Bridge Pyre</div>
          <div className="text-xs text-slate-400">{firm || "Cost data method"}</div>
        </div>
      </div>

      <nav className="space-y-1" onClick={onNavigate}>
        <NavLink to="/" end className={link}>
          <LayoutDashboard className="h-4 w-4" /> Overview
        </NavLink>
        <div className="px-2.5 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Cycle {cycle.number} stages
        </div>
        {STAGES.map((s) => {
          const done = stageComplete(cycle, s.id);
          const open = stageUnlocked(cycle, s.id);
          return (
            <NavLink key={s.id} to={`/stage/${s.id}`} className={link}>
              <span
                className={cx(
                  "flex h-5 w-7 items-center justify-center rounded text-[11px] font-bold",
                  done ? "bg-emerald-600 text-white" : open ? "bg-ember-600 text-white" : "bg-slate-700 text-slate-400",
                )}
              >
                {s.code}
              </span>
              <span className="flex-1">{s.name}</span>
              <span className="text-xs text-slate-500">{s.toolLabel}</span>
            </NavLink>
          );
        })}
        <div className="px-2.5 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Reference</div>
        <NavLink to="/glossary" className={link}>
          <BookOpen className="h-4 w-4" /> Method and glossary
        </NavLink>
        <NavLink to="/print" className={link}>
          <Printer className="h-4 w-4" /> One-page checklist
        </NavLink>
        <NavLink to="/settings" className={link}>
          <SettingsIcon className="h-4 w-4" /> Settings and data
        </NavLink>
      </nav>

      <div className="mt-auto space-y-2 rounded-lg bg-slate-800 p-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Working as</div>
        <Input
          aria-label="Your name"
          placeholder="Your name"
          value={actor.name}
          onChange={(e) => useStore.setState((s) => ({ actor: { ...s.actor, name: e.target.value } }))}
          className="border-slate-600 bg-slate-900 text-white"
        />
        <Select
          aria-label="Your role"
          value={actor.role}
          onChange={(e) => setActor({ role: e.target.value as RoleId })}
          className="border-slate-600 bg-slate-900 text-white"
        >
          {ROLES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </Select>
        <p className="text-[11px] leading-snug text-slate-400">
          Access is set by role. Every change is written to the audit log under this name.
        </p>
      </div>
    </div>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <aside className="hidden w-64 shrink-0 bg-slate-900 lg:sticky lg:top-0 lg:block lg:h-screen print:hidden">
        <Sidebar onNavigate={() => {}} />
      </aside>

      <div className="sticky top-0 z-20 flex items-center justify-between bg-slate-900 px-4 py-3 text-white lg:hidden print:hidden">
        <div className="flex items-center gap-2 font-bold">
          <Flame className="h-5 w-5 text-ember-500" /> Bridge Pyre
        </div>
        <button aria-label="Open menu" onClick={() => setOpen(true)}>
          <Menu className="h-6 w-6" />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-30 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-slate-900">
            <button aria-label="Close menu" className="absolute right-3 top-3 text-slate-300" onClick={() => setOpen(false)}>
              <X className="h-5 w-5" />
            </button>
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 print:p-0">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
