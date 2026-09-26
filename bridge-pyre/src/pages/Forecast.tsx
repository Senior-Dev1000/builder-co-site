import { useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { STAGES } from "@/lib/framework";
import {
  backtest,
  driftTriggered,
  errorContributions,
  forecastRate,
  money,
  pct,
  pctError,
  summariseBacktest,
  today,
} from "@/lib/data";
import { stageComplete, useStore } from "@/lib/store";
import { Badge, Button, Card, cx, download, Empty, Field, Input, ReadOnlyNote, Select, Stat, td, Textarea, th } from "@/components/ui";

function HeldBack({ can }: { can: boolean }) {
  const s = useStore();
  const projects = [...new Set(s.records.map((r) => r.project))].filter(Boolean).sort();
  const held = s.forecast.heldBack;
  const isHeld = (p: string) => held.some((h) => h.project === p);
  const toggle = (p: string) =>
    s.updateForecast({ heldBack: isHeld(p) ? held.filter((h) => h.project !== p) : [...held, { project: p, baselineEstimate: null }] });
  const setBaseline = (p: string, v: string) =>
    s.updateForecast({ heldBack: held.map((h) => (h.project === p ? { ...h, baselineEstimate: v.trim() === "" ? null : Number(v) } : h)) });

  return (
    <Card title="1 · Hold back completed projects for testing">
      <p className="mb-3 text-xs text-slate-500">
        Held-back projects are kept out of training. For each, enter what your estimators forecast at the time — that is your
        baseline, and the only thing the model is judged against.
      </p>
      {projects.length === 0 ? (
        <Empty>No projects in the dataset yet.</Empty>
      ) : (
        <ul className="divide-y divide-slate-100">
          {projects.map((p) => (
            <li key={p} className="flex flex-wrap items-center gap-3 py-2">
              <label className="flex flex-1 items-center gap-2 text-sm">
                <input type="checkbox" className="accent-ember-600" disabled={!can} checked={isHeld(p)} onChange={() => toggle(p)} />
                {p}
              </label>
              {isHeld(p) && (
                <Input
                  key={`${p}-${held.find((h) => h.project === p)?.baselineEstimate}`}
                  className="w-48 py-1"
                  type="number"
                  step="any"
                  disabled={!can}
                  placeholder="Baseline estimate"
                  defaultValue={held.find((h) => h.project === p)?.baselineEstimate ?? ""}
                  onBlur={(e) => setBaseline(p, e.target.value)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {projects.length > 0 && held.length === projects.length && (
        <p className="mt-2 text-xs text-red-700">Every project is held back — nothing is left to train on.</p>
      )}
    </Card>
  );
}

function Results() {
  const s = useStore();
  const cur = s.settings.baseCurrency;
  const results = useMemo(() => backtest(s.records, s.forecast.heldBack, s.settings), [s.records, s.forecast.heldBack, s.settings]);
  const sum = summariseBacktest(results);

  return (
    <>
      <Card title="2 · Benchmark against your own baseline">
        {results.length === 0 ? (
          <Empty>Choose at least one held-back project.</Empty>
        ) : (
          <>
            <div className="mb-4 grid gap-3 sm:grid-cols-3">
              <Stat label="Model mean error" value={pct(sum.modelMape)} tone={sum.projects ? (sum.beatsBaseline ? "good" : "bad") : undefined} />
              <Stat label="Baseline mean error" value={pct(sum.baselineMape)} sub="Your estimators, at tender" />
              <Stat
                label="Verdict"
                value={sum.projects === 0 ? "—" : sum.beatsBaseline ? "Beats baseline" : "Does not beat baseline"}
                sub={`${sum.projects} project${sum.projects === 1 ? "" : "s"} with a baseline`}
                tone={sum.projects ? (sum.beatsBaseline ? "good" : "bad") : undefined}
              />
            </div>
            <div className="-mx-4 overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100">
                <thead>
                  <tr>
                    <th className={th}>Project</th>
                    <th className={th}>Actual</th>
                    <th className={th}>Model</th>
                    <th className={th}>Baseline</th>
                    <th className={th}>Model err.</th>
                    <th className={th}>Baseline err.</th>
                    <th className={th}>Coverage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.map((r) => (
                    <tr key={r.project}>
                      <td className={td}>{r.project}</td>
                      <td className={td}>{money(r.actual, cur)}</td>
                      <td className={td}>{money(r.modelForecast, cur)}</td>
                      <td className={td}>{money(r.baselineEstimate, cur)}</td>
                      <td className={cx(td, r.baselineErrorPct !== null && (r.modelErrorPct < r.baselineErrorPct ? "text-emerald-700" : "text-red-700"))}>
                        {pct(r.modelErrorPct)}
                      </td>
                      <td className={td}>{pct(r.baselineErrorPct)}</td>
                      <td className={cx(td, r.coveragePct < 90 && "text-amber-700")}>{pct(r.coveragePct, 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Model: for each item, the median of comparable rates from the training projects (same item and unit, else same element
              and unit), normalised by location factor and escalated at {s.settings.escalationRatePct}% a year to the project date.
              Coverage is the share of actual cost the model could price; unpriced rows count as error. Replace this model with your
              analyst's or vendor's — the benchmark stays the same.
            </p>
          </>
        )}
      </Card>
    </>
  );
}

function FeatureImportance() {
  const s = useStore();
  const contrib = useMemo(
    () => errorContributions(backtest(s.records, s.forecast.heldBack, s.settings)),
    [s.records, s.forecast.heldBack, s.settings],
  );
  const can = s.can("edit_forecast");
  const [notes, setNotes] = useState(s.forecast.featureNotes);
  useEffect(() => setNotes(s.forecast.featureNotes), [s.forecast.featureNotes]);
  return (
    <Card title="4 · Feature importance, fed back to Stage 01">
      {contrib.length === 0 ? (
        <Empty>Run a benchmark to see which elements drive forecast error.</Empty>
      ) : (
        <ul className="mb-4 space-y-1.5">
          {contrib.slice(0, 10).map((c) => (
            <li key={c.element} className="flex items-center gap-3 text-sm">
              <span className="w-44 truncate" title={c.element}>{c.element}</span>
              <div className="h-3 flex-1 overflow-hidden rounded bg-slate-100">
                <div className="h-full bg-ember-500" style={{ width: `${c.share}%` }} />
              </div>
              <span className="w-12 text-right text-xs text-slate-600">{pct(c.share, 0)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mb-2 text-xs text-slate-500">
        Share of forecast error by element. The biggest bars tell you which data to chase next cycle, and which to leave alone.
      </p>
      <Textarea rows={3} disabled={!can} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Next cycle, chase… Leave alone…" />
      <Button className="mt-2" size="sm" variant="secondary" disabled={!can || notes === s.forecast.featureNotes} onClick={() => s.updateForecast({ featureNotes: notes })}>
        Save feedback to Stage 01
      </Button>
    </Card>
  );
}

function RateTool() {
  const s = useStore();
  const [t, setT] = useState({ element: "", item: "", unit: "", date: today(), location: "" });
  const held = new Set(s.forecast.heldBack.map((h) => h.project));
  const training = s.records.filter((r) => !held.has(r.project));
  const f = t.item || t.element ? forecastRate(training, t, s.settings) : null;
  const items = [...new Set(training.map((r) => `${r.element}|${r.item}|${r.unit}`))].sort();

  const exportLibrary = () => {
    const lines = ["element,item,unit,forecast_rate,currency,as_at,location,samples"];
    for (const key of items) {
      const [element, item, unit] = key.split("|");
      const r = forecastRate(training, { element, item, unit, date: t.date, location: t.location }, s.settings);
      if (r.rate !== null)
        lines.push([element, item, unit, r.rate.toFixed(2), s.settings.baseCurrency, t.date, t.location || "neutral", r.samples].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
    }
    download(`rate-library-${t.date}.csv`, lines.join("\n"), "text/csv");
  };

  return (
    <Card
      title="3 · Put the forecast where estimators already work"
      action={<Button size="sm" variant="secondary" disabled={!items.length} onClick={exportLibrary}>Export rate library CSV</Button>}
    >
      <p className="mb-3 text-xs text-slate-500">
        Price a single item here, or export the whole rate library (as at the date and location below) into the spreadsheet or
        estimating software your team already uses.
      </p>
      <div className="grid gap-3 sm:grid-cols-5">
        <Field label="Pick a known item" className="sm:col-span-5">
          <Select
            value=""
            onChange={(e) => {
              const [element, item, unit] = e.target.value.split("|");
              setT({ ...t, element, item, unit });
            }}
          >
            <option value="">—</option>
            {items.map((k) => (
              <option key={k} value={k}>{k.split("|").join(" · ")}</option>
            ))}
          </Select>
        </Field>
        <Field label="Element"><Input value={t.element} onChange={(e) => setT({ ...t, element: e.target.value })} /></Field>
        <Field label="Item"><Input value={t.item} onChange={(e) => setT({ ...t, item: e.target.value })} /></Field>
        <Field label="Unit"><Input value={t.unit} onChange={(e) => setT({ ...t, unit: e.target.value })} /></Field>
        <Field label="As at"><Input type="date" value={t.date} onChange={(e) => setT({ ...t, date: e.target.value })} /></Field>
        <Field label="Location">
          <Input list="bp-locs" value={t.location} onChange={(e) => setT({ ...t, location: e.target.value })} placeholder="neutral 1.00" />
          <datalist id="bp-locs">
            {Object.keys(s.settings.locationFactors).map((l) => <option key={l} value={l} />)}
          </datalist>
        </Field>
      </div>
      {f && (
        <div className="mt-4 rounded-md bg-slate-50 p-3 text-sm">
          {f.rate === null ? (
            <span className="text-slate-600">No comparable rates in the training data. That is a gap worth logging at Stage 01.</span>
          ) : (
            <>
              <span className="text-2xl font-semibold">{money(f.rate, s.settings.baseCurrency)}</span> / {t.unit}{" "}
              <span className="text-slate-600">
                — median of {f.samples} {f.basis === "item" ? "matching items" : "rates in the same element (no exact item match)"}
              </span>
            </>
          )}
        </div>
      )}
    </Card>
  );
}

function SignOffAndDrift() {
  const s = useStore();
  const canSign = s.can("sign_model");
  const canEdit = s.can("edit_forecast") || s.can("edit_governance");
  const [signer, setSigner] = useState(s.actor.name);
  const [owner, setOwner] = useState(s.forecast.driftOwner);
  const [schedule, setSchedule] = useState(s.forecast.reviewSchedule);
  const [entry, setEntry] = useState({ date: today(), project: "", forecast: "", actual: "", note: "" });
  const tol = s.settings.driftTolerancePct;
  const triggered = driftTriggered(s.forecast.drift, tol);
  useEffect(() => {
    setOwner(s.forecast.driftOwner);
    setSchedule(s.forecast.reviewSchedule);
  }, [s.forecast.driftOwner, s.forecast.reviewSchedule]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Estimators sign off on using it">
        <ul className="mb-3 space-y-1 text-sm">
          {s.forecast.estimatorSignOff.map((x) => (
            <li key={x.name + x.at}>
              <Badge tone="good">Signed</Badge> {x.name} · {x.at.slice(0, 10)}
            </li>
          ))}
          {s.forecast.estimatorSignOff.length === 0 && <li className="text-slate-500">No sign-offs yet.</li>}
        </ul>
        <div className="flex gap-2">
          <Input value={signer} onChange={(e) => setSigner(e.target.value)} placeholder="Estimator's name" disabled={!canSign} />
          <Button
            disabled={!canSign || !signer.trim() || s.forecast.estimatorSignOff.some((x) => x.name === signer.trim())}
            onClick={() => s.updateForecast({ estimatorSignOff: [...s.forecast.estimatorSignOff, { name: signer.trim(), at: new Date().toISOString() }] })}
          >
            Sign off
          </Button>
        </div>
        {!canSign && <p className="mt-2 text-xs text-slate-500">Switch to the Estimator or Sponsor role to sign.</p>}
      </Card>

      <Card title="Drift monitoring and review schedule">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Who acts when drift appears">
            <Input value={owner} disabled={!canEdit} onChange={(e) => setOwner(e.target.value)} />
          </Field>
          <Field label="Review schedule">
            <Input value={schedule} disabled={!canEdit} onChange={(e) => setSchedule(e.target.value)} placeholder="e.g. Monthly, first Monday" />
          </Field>
        </div>
        <Button
          className="mt-2"
          size="sm"
          variant="secondary"
          disabled={!canEdit || (owner === s.forecast.driftOwner && schedule === s.forecast.reviewSchedule)}
          onClick={() => s.updateForecast({ driftOwner: owner, reviewSchedule: schedule })}
        >
          Save
        </Button>
        <p className="mt-2 text-xs text-slate-500">Tolerance: {tol}% (change in Settings).</p>
      </Card>

      <Card title="Accuracy log" className="lg:col-span-2" action={triggered ? <Badge tone="bad">Drift trigger hit</Badge> : <Badge tone="good">Within tolerance</Badge>}>
        <form
          className="mb-3 grid gap-2 sm:grid-cols-6"
          onSubmit={(e) => {
            e.preventDefault();
            const f = Number(entry.forecast);
            const a = Number(entry.actual);
            s.addDrift({ date: entry.date, project: entry.project, errorPct: Math.round(pctError(f, a) * 10) / 10, note: entry.note });
            setEntry({ ...entry, project: "", forecast: "", actual: "", note: "" });
          }}
        >
          <Input type="date" required value={entry.date} onChange={(e) => setEntry({ ...entry, date: e.target.value })} disabled={!canEdit} />
          <Input required placeholder="Project" value={entry.project} onChange={(e) => setEntry({ ...entry, project: e.target.value })} disabled={!canEdit} />
          <Input required type="number" step="any" placeholder="Forecast" value={entry.forecast} onChange={(e) => setEntry({ ...entry, forecast: e.target.value })} disabled={!canEdit} />
          <Input required type="number" step="any" min="0.01" placeholder="Actual / tender" value={entry.actual} onChange={(e) => setEntry({ ...entry, actual: e.target.value })} disabled={!canEdit} />
          <Input placeholder="Note" value={entry.note} onChange={(e) => setEntry({ ...entry, note: e.target.value })} disabled={!canEdit} />
          <Button type="submit" disabled={!canEdit}>Log</Button>
        </form>
        {s.forecast.drift.length === 0 ? (
          <Empty>Log each live estimate's forecast against the outcome to watch for drift.</Empty>
        ) : (
          <table className="min-w-full divide-y divide-slate-100">
            <tbody className="divide-y divide-slate-100">
              {[...s.forecast.drift].sort((a, b) => b.date.localeCompare(a.date)).map((d) => (
                <tr key={d.id}>
                  <td className={td}>{d.date}</td>
                  <td className={td}>{d.project}</td>
                  <td className={cx(td, d.errorPct > tol ? "font-medium text-red-700" : "text-emerald-700")}>{pct(d.errorPct)}</td>
                  <td className={cx(td, "text-slate-600")}>{d.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

function NextCycle() {
  const s = useStore();
  const [trigger, setTrigger] = useState("A project reached final account");
  const allDone = STAGES.every((st) => stageComplete(s.cycle, st.id));
  const drift = driftTriggered(s.forecast.drift, s.settings.driftTolerancePct);
  const canStart = s.can("tick_gates") && (allDone || drift);
  return (
    <Card title="Then go back to Stage 01">
      <p className="mb-3 text-sm text-slate-600">
        Start the next cycle when a project reaches final account, or when forecast accuracy drifts outside tolerance on two consecutive
        estimates. Read the feature importance first — it tells you which data to chase this time. Stage 00 and all your data carry
        over; the gates for Stages 01–05 reopen.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Select className="w-auto" value={trigger} onChange={(e) => setTrigger(e.target.value)}>
          <option>A project reached final account</option>
          <option>Accuracy drifted outside tolerance twice running</option>
        </Select>
        <Button
          disabled={!canStart}
          onClick={() => confirm(`Close cycle ${s.cycle.number} and start cycle ${s.cycle.number + 1}?`) && s.startNextCycle(trigger)}
        >
          <RefreshCw className="h-4 w-4" /> Start cycle {s.cycle.number + 1}
        </Button>
        {!allDone && !drift && <span className="text-xs text-slate-500">Pass every gate (or hit the drift trigger) first.</span>}
      </div>
      {s.pastCycles.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-slate-500">
          {s.pastCycles.map((c) => (
            <li key={c.number}>
              Cycle {c.number}: {c.startedAt.slice(0, 10)} → {c.closedAt?.slice(0, 10)} · {c.trigger}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function Forecast() {
  const can = useStore((s) => s.can("edit_forecast"));
  return (
    <div className="space-y-4">
      <ReadOnlyNote show={!can} />
      <HeldBack can={can} />
      <Results />
      <RateTool />
      <FeatureImportance />
      <SignOffAndDrift />
      <NextCycle />
    </div>
  );
}
