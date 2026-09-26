import { Printer } from "lucide-react";
import { STAGES } from "@/lib/framework";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui";

/** The tear-out page: every gate, in order, filled in from the current cycle. */
export default function PrintChecklist() {
  const { mandate, cycle } = useStore();
  return (
    <div className="bg-white p-6 shadow-sm print:shadow-none sm:p-10">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-ember-700">Bridge Pyre · Tear this page out</div>
          <h1 className="text-2xl font-bold">The whole method on one page</h1>
          <p className="text-sm text-slate-600">Every gate, in order. Print it, put it on the wall, tick as you go.</p>
        </div>
        <Button variant="secondary" className="print:hidden" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Print
        </Button>
      </div>
      <div className="mb-6 grid gap-2 border-y border-slate-200 py-3 text-sm sm:grid-cols-3">
        <div>
          Pilot project: <span className="font-medium">{mandate.pilotProject || "______________"}</span>
        </div>
        <div>
          Started: <span className="font-medium">{mandate.started || "________"}</span> · Cycle {cycle.number}
        </div>
        <div>
          Steward: <span className="font-medium">{mandate.steward.name || "______________"}</span>
        </div>
      </div>
      <ol className="space-y-5">
        {STAGES.map((s) => (
          <li key={s.id} className="break-inside-avoid">
            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-black text-ember-600">{s.code}</span>
              <span className="font-semibold">{s.name}</span>
              <span className="text-sm text-slate-600">{s.question}</span>
              <span className="ml-auto text-xs font-semibold uppercase text-slate-500">{s.time}</span>
            </div>
            <ul className="ml-10 mt-1 space-y-1">
              {s.gates.map((g, i) => (
                <li key={g} className="flex items-center gap-2 text-sm">
                  <span className="flex h-4 w-4 items-center justify-center border border-slate-400 text-xs leading-none">
                    {cycle.gates[s.id][i] ? "✓" : ""}
                  </span>
                  {g}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <p className="mt-6 border-t border-slate-200 pt-3 text-sm text-slate-700">
        <span className="font-semibold">Then go back to Stage 01.</span> Trigger the next cycle at final account, or when accuracy drifts
        outside tolerance twice running. Read the Stage 05 feature importance first — it tells you which data to chase this time, and
        which to leave alone.
      </p>
    </div>
  );
}
