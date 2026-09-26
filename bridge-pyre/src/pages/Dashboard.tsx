import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, RefreshCw } from "lucide-react";
import { STAGES } from "@/lib/framework";
import { captureProgress, driftTriggered, findDuplicates, pct } from "@/lib/data";
import { currentStage, stageComplete, stageUnlocked, useStore } from "@/lib/store";
import { demoData } from "@/lib/demo";
import { Badge, Button, Card, cx, PageHeader, Stat } from "@/components/ui";

export default function Dashboard() {
  const s = useStore();
  const now = currentStage(s.cycle);
  const cap = captureProgress(s.register);
  const atRisk = s.register.filter((e) => e.atRisk && e.captureStatus !== "verified");
  const dupes = findDuplicates(s.records).length;
  const drift = driftTriggered(s.forecast.drift, s.settings.driftTolerancePct);
  const allDone = STAGES.every((st) => stageComplete(s.cycle, st.id));
  const isEmpty = !s.mandate.firm && s.register.length === 0 && s.records.length === 0;

  return (
    <>
      <PageHeader eyebrow={`Cycle ${s.cycle.number}${s.mandate.pilotProject ? ` · Pilot: ${s.mandate.pilotProject}` : ""}`} title="Turning scattered cost records into forecastable data">
        Six stages, each with a question, an owner, a realistic duration and a gate. A stage is finished when every box in its gate
        is ticked — not when the work feels done.
      </PageHeader>

      {isEmpty && (
        <Card className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-700">
              <div className="font-semibold text-slate-900">Starting fresh?</div>
              Begin at Stage 00 with your mandate, or load a sample firm to see how every stage works.
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => s.replaceAll(demoData())}>
                Load sample data
              </Button>
              <Link to="/stage/0">
                <Button>
                  Start Stage 00 <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      <ol className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {STAGES.map((st) => {
          const done = stageComplete(s.cycle, st.id);
          const open = stageUnlocked(s.cycle, st.id);
          const ticked = s.cycle.gates[st.id].filter(Boolean).length;
          return (
            <li key={st.id}>
              <Link
                to={`/stage/${st.id}`}
                className={cx(
                  "block h-full rounded-lg border bg-white p-4 shadow-sm transition hover:shadow-md",
                  st.id === now && !allDone ? "border-ember-400 ring-2 ring-ember-200" : "border-slate-200",
                  !open && "opacity-60",
                )}
              >
                <div className="flex items-start justify-between">
                  <span className="text-3xl font-black text-slate-200">{st.code}</span>
                  {done ? <Badge tone="good">Passed</Badge> : open ? <Badge tone="ember">{ticked}/4</Badge> : <Badge>Locked</Badge>}
                </div>
                <div className="mt-1 font-semibold text-slate-900">{st.name}</div>
                <div className="text-sm text-slate-600">{st.question}</div>
                <div className="mt-3 flex gap-3 text-xs text-slate-500">
                  <span>{st.time}</span>
                  <span className="truncate">{st.owner}</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded bg-slate-100">
                  <div className={cx("h-full", done ? "bg-emerald-500" : "bg-ember-500")} style={{ width: `${(ticked / 4) * 100}%` }} />
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="-mt-3 mb-6 text-xs text-slate-500">
        Stages 01–05 are the pipeline. Stage 00 is the readiness step before it — a precondition, not a sixth stage. Stage 05 loops
        back into Stage 01.
      </p>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Register entries" value={s.register.length} sub={`${atRisk.length} at risk, not yet verified`} />
        <Stat label="Captured or deferred" value={pct(cap.pct, 0)} sub={`Gate needs ${s.settings.captureThresholdPct}%`} tone={cap.total && cap.pct >= s.settings.captureThresholdPct ? "good" : undefined} />
        <Stat label="Cost records" value={s.records.length} sub={dupes ? `${dupes} duplicate groups` : "No duplicates"} tone={dupes ? "bad" : undefined} />
        <Stat label="Past cycles" value={s.pastCycles.length} sub={`Cycle ${s.cycle.number} in progress`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Needs attention">
          <ul className="space-y-2 text-sm">
            {atRisk.slice(0, 5).map((e) => (
              <li key={e.id} className="flex gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <Link to="/register" className="font-medium text-slate-900 hover:underline">
                    {e.code} {e.what}
                  </Link>{" "}
                  — {e.riskNote || "at risk"} ({e.holder || "no holder"})
                </span>
              </li>
            ))}
            {drift && (
              <li className="flex gap-2">
                <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                Forecast accuracy drifted outside {s.settings.driftTolerancePct}% on two consecutive estimates. Start the next cycle.
              </li>
            )}
            {!atRisk.length && !drift && <li className="text-slate-500">Nothing flagged.</li>}
          </ul>
        </Card>
        <Card title="Why it runs more than once">
          <p className="text-sm text-slate-600">
            Every finished project produces new data, and a deployed model tells you which inputs actually move a forecast. Cycle one
            is broad and slow; cycle two is narrow and fast. Start the next cycle when a project reaches final account, or when
            forecast accuracy drifts outside tolerance on two consecutive estimates.
          </p>
          {allDone && (
            <Link to="/stage/5" className="mt-3 inline-block">
              <Button>
                <RefreshCw className="h-4 w-4" /> Start cycle {s.cycle.number + 1}
              </Button>
            </Link>
          )}
        </Card>
      </div>
    </>
  );
}
