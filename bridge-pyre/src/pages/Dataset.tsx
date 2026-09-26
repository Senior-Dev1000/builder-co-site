import { useMemo, useRef, useState } from "react";
import { Download, Pencil, Plus, Upload } from "lucide-react";
import {
  csvToRecords,
  drawSample,
  findDuplicates,
  missingStats,
  money,
  nowIso,
  pct,
  recordsToCsv,
  REQUIRED_FIELDS,
  standardisationIssues,
  toIsoDate,
  uid,
  CSV_COLUMNS,
} from "@/lib/data";
import { useStore } from "@/lib/store";
import type { CostRecord } from "@/lib/types";
import { Badge, Button, Card, cx, download, Empty, Field, Input, ReadOnlyNote, Select, Stat, td, th } from "@/components/ui";

type Tab = "rows" | "duplicates" | "standardise" | "labels" | "sample" | "changes";

const EDITABLE: (keyof CostRecord)[] = [
  "project",
  "element",
  "item",
  "unit",
  "quantity",
  "rate",
  "currency",
  "date",
  "location",
  "sourceId",
  "classificationCode",
];

const LABELS: Record<string, string> = {
  project: "Project",
  element: "Element",
  item: "Item",
  unit: "Unit",
  quantity: "Qty",
  rate: "Rate",
  currency: "Cur.",
  date: "Date",
  location: "Location",
  sourceId: "Source",
  classificationCode: "Class. code",
};

const blankRecord = (project: string, currency: string): CostRecord => ({
  id: uid(),
  project,
  element: "",
  item: "",
  unit: "",
  quantity: null,
  rate: null,
  currency,
  date: "",
  location: "",
  sourceId: "",
  classificationCode: "",
});

function useSourceCode() {
  const register = useStore((s) => s.register);
  return useMemo(() => {
    const byId = new Map(register.map((e) => [e.id, e.code]));
    return (id: string) => byId.get(id) ?? (id ? "?" : "");
  }, [register]);
}

/* ---------- Row editor: new rows, or edits that must carry a reason ---------- */

function RecordEditor({ record, isNew, onDone }: { record: CostRecord; isNew: boolean; onDone: () => void }) {
  const s = useStore();
  const [d, setD] = useState(record);
  const [reason, setReason] = useState("");
  const set = (p: Partial<CostRecord>) => setD((x) => ({ ...x, ...p }));
  const changed = EDITABLE.filter((f) => d[f] !== record[f]);
  const num = (v: string) => (v.trim() === "" ? null : Number(v));

  return (
    <form
      className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (isNew) s.addRecords([d], "manual entry");
        else changed.forEach((f) => s.editRecord(record.id, f, d[f], reason));
        onDone();
      }}
    >
      {(["project", "element", "item", "location", "classificationCode"] as const).map((f) => (
        <Field key={f} label={LABELS[f]}>
          <Input value={d[f]} onChange={(e) => set({ [f]: e.target.value })} required={f === "item"} />
        </Field>
      ))}
      <Field label="Unit">
        <Input list="bp-units" value={d.unit} onChange={(e) => set({ unit: e.target.value })} />
        <datalist id="bp-units">
          {s.settings.allowedUnits.map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
      </Field>
      <Field label="Quantity">
        <Input type="number" step="any" value={d.quantity ?? ""} onChange={(e) => set({ quantity: num(e.target.value) })} />
      </Field>
      <Field label="Rate">
        <Input type="number" step="any" value={d.rate ?? ""} onChange={(e) => set({ rate: num(e.target.value) })} />
      </Field>
      <Field label="Currency">
        <Input value={d.currency} onChange={(e) => set({ currency: e.target.value.toUpperCase() })} />
      </Field>
      <Field label="Date">
        <Input type="date" value={d.date} onChange={(e) => set({ date: e.target.value })} />
      </Field>
      <Field label="Source (register entry)">
        <Select value={d.sourceId} onChange={(e) => set({ sourceId: e.target.value })}>
          <option value="">— none —</option>
          {s.register.map((r) => (
            <option key={r.id} value={r.id}>
              {r.code} {r.what}
            </option>
          ))}
        </Select>
      </Field>
      {!isNew && (
        <Field
          label="Reason for change (required)"
          className="sm:col-span-3 lg:col-span-4"
          hint={changed.length ? `Changing: ${changed.map((f) => LABELS[f]).join(", ")}. Every change is kept in the change log.` : "No changes yet."}
        >
          <Input required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Rate read from scan R-002 p.14; OCR had 1,650" />
        </Field>
      )}
      <div className="flex gap-2 sm:col-span-3 lg:col-span-4">
        <Button type="submit" disabled={!isNew && changed.length === 0}>
          {isNew ? "Add row" : "Save changes"}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/* ---------- Tabs ---------- */

function RowsTab({ can, onEdit }: { can: boolean; onEdit: (id: string) => void }) {
  const records = useStore((s) => s.records);
  const code = useSourceCode();
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(100);
  const rows = records.filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
  if (records.length === 0) return <Empty>No cost records yet. Import a CSV or add rows by hand.</Empty>;
  const empty = (v: unknown) => v === null || v === "" || v === undefined;
  return (
    <>
      <Input className="mb-3 max-w-xs" placeholder="Filter rows…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="-mx-4 overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100 text-sm">
          <thead>
            <tr>
              {EDITABLE.map((f) => (
                <th key={f} className={th}>
                  {LABELS[f]}
                </th>
              ))}
              <th className={th}></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.slice(0, limit).map((r) => (
              <tr key={r.id}>
                {EDITABLE.map((f) => (
                  <td
                    key={f}
                    className={cx(td, "whitespace-nowrap", empty(r[f]) && REQUIRED_FIELDS.includes(f as never) && "bg-red-50")}
                  >
                    {f === "sourceId" ? (
                      <span className="font-mono text-xs">{code(r.sourceId)}</span>
                    ) : f === "rate" ? (
                      money(r.rate)
                    ) : (
                      String(r[f] ?? "")
                    )}
                  </td>
                ))}
                <td className={td}>
                  <Button variant="ghost" size="sm" disabled={!can} onClick={() => onEdit(r.id)} aria-label="Edit row">
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > limit && (
        <Button variant="ghost" size="sm" className="mt-2" onClick={() => setLimit(limit + 200)}>
          Show more ({rows.length - limit} hidden)
        </Button>
      )}
    </>
  );
}

function DuplicatesTab({ can }: { can: boolean }) {
  const s = useStore();
  const groups = findDuplicates(s.records);
  const [reasons, setReasons] = useState<Record<number, string>>({});
  if (groups.length === 0) return <Empty>No duplicate item rows.</Empty>;
  const byId = new Map(s.records.map((r) => [r.id, r]));
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Rows match on project, element, item, unit, date and location. Keep one; where rates conflict, pick one and record why.
      </p>
      {groups.map((g, gi) => {
        const first = byId.get(g[0])!;
        return (
          <div key={g.join()} className="rounded-md border border-slate-200 p-3">
            <div className="mb-2 text-sm font-medium">
              {first.project} · {first.element} · {first.item} ({first.unit}, {first.date})
            </div>
            <Input
              className="mb-2"
              placeholder="Why this one? (required)"
              value={reasons[gi] ?? ""}
              onChange={(e) => setReasons({ ...reasons, [gi]: e.target.value })}
            />
            <ul className="space-y-1">
              {g.map((id) => {
                const r = byId.get(id)!;
                return (
                  <li key={id} className="flex items-center justify-between gap-2 text-sm">
                    <span>
                      Qty {r.quantity ?? "—"} @ {money(r.rate, r.currency)}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={!can || !(reasons[gi] ?? "").trim()}
                      onClick={() => s.removeRecords(g.filter((x) => x !== id), `Duplicate; kept other row. ${reasons[gi]}`)}
                    >
                      Keep this one
                    </Button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function StandardiseTab({ can }: { can: boolean }) {
  const s = useStore();
  const issues = standardisationIssues(s.records, s.settings);
  const [unitMap, setUnitMap] = useState<Record<string, string>>({});
  const [fx, setFx] = useState<Record<string, string>>({});
  const [reason, setReason] = useState("");

  const badUnits = [...new Set(issues.filter((i) => i.field === "unit").map((i) => i.value))];
  const badCurrencies = [...new Set(issues.filter((i) => i.field === "currency").map((i) => i.value))];
  const badDates = issues.filter((i) => i.field === "date");
  const rowsWith = (field: "unit" | "currency", v: string) => s.records.filter((r) => r[field] === v);

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Base currency" value={s.settings.baseCurrency} />
        <Stat label="Agreed units" value={s.settings.allowedUnits.length} sub={s.settings.allowedUnits.join(", ")} />
        <Stat
          label="Escalation basis"
          value={s.settings.escalationIndex ? `${s.settings.escalationRatePct}%/yr` : "Not stated"}
          sub={s.settings.escalationIndex || "Set it in Settings"}
          tone={s.settings.escalationIndex ? undefined : "bad"}
        />
      </div>
      <Field label="Reason recorded against every fix on this tab">
        <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Standardising to agreed unit list, rulebook v1" />
      </Field>
      {issues.length === 0 && <Empty>Units, currency and dates are standardised throughout.</Empty>}

      {badUnits.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold">Units not on the agreed list</h3>
          {badUnits.map((u) => (
            <div key={u} className="mb-2 flex flex-wrap items-center gap-2 text-sm">
              <Badge tone="bad">{u}</Badge> on {rowsWith("unit", u).length} rows →
              <Select className="w-32 py-1" value={unitMap[u] ?? ""} onChange={(e) => setUnitMap({ ...unitMap, [u]: e.target.value })}>
                <option value="">choose…</option>
                {s.settings.allowedUnits.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </Select>
              <Button
                size="sm"
                disabled={!can || !unitMap[u] || !reason.trim()}
                onClick={() => rowsWith("unit", u).forEach((r) => s.editRecord(r.id, "unit", unitMap[u], reason))}
              >
                Apply
              </Button>
            </div>
          ))}
        </div>
      )}

      {badCurrencies.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold">Rates not in {s.settings.baseCurrency}</h3>
          {badCurrencies.map((c) => (
            <div key={c} className="mb-2 flex flex-wrap items-center gap-2 text-sm">
              <Badge tone="bad">{c || "(blank)"}</Badge> on {rowsWith("currency", c).length} rows · 1 {c} =
              <Input className="w-24 py-1" type="number" step="any" value={fx[c] ?? ""} onChange={(e) => setFx({ ...fx, [c]: e.target.value })} />
              {s.settings.baseCurrency}
              <Button
                size="sm"
                disabled={!can || !(Number(fx[c]) > 0) || !reason.trim()}
                onClick={() =>
                  rowsWith("currency", c).forEach((r) => {
                    const why = `${reason} (converted at 1 ${c} = ${fx[c]} ${s.settings.baseCurrency})`;
                    if (r.rate !== null) s.editRecord(r.id, "rate", Math.round(r.rate * Number(fx[c]) * 100) / 100, why);
                    s.editRecord(r.id, "currency", s.settings.baseCurrency, why);
                  })
                }
              >
                Convert
              </Button>
            </div>
          ))}
        </div>
      )}

      {badDates.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold">Dates not in YYYY-MM-DD</h3>
          <ul className="space-y-1 text-sm">
            {badDates.map((i) => {
              const iso = toIsoDate(i.value);
              return (
                <li key={i.recordId} className="flex flex-wrap items-center gap-2">
                  <Badge tone="bad">{i.value}</Badge>
                  {iso ? (
                    <>
                      → {iso}
                      <Button size="sm" disabled={!can || !reason.trim()} onClick={() => s.editRecord(i.recordId, "date", iso, reason)}>
                        Fix
                      </Button>
                    </>
                  ) : (
                    <span className="text-slate-500">Cannot read this date; edit the row by hand.</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function LabelsTab({ can }: { can: boolean }) {
  const s = useStore();
  const [field, setField] = useState<"item" | "element">("item");
  const [renames, setRenames] = useState<Record<string, string>>({});
  const [reason, setReason] = useState("");
  const counts = new Map<string, number>();
  for (const r of s.records) counts.set(r[field], (counts.get(r[field]) ?? 0) + 1);
  const labels = [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">
        Turn free text into consistent labels. Rename a label to merge it with another; each affected row keeps its original value in
        the change log.
      </p>
      <div className="flex flex-wrap gap-3">
        <Select className="w-40" value={field} onChange={(e) => setField(e.target.value as "item" | "element")}>
          <option value="item">Item labels</option>
          <option value="element">Element labels</option>
        </Select>
        <Input className="flex-1" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (required), e.g. Merge synonyms per rulebook" />
      </div>
      <datalist id="bp-labels">
        {labels.map(([l]) => (
          <option key={l} value={l} />
        ))}
      </datalist>
      <div className="-mx-4 overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100">
          <thead>
            <tr>
              <th className={th}>Label</th>
              <th className={th}>Rows</th>
              <th className={th}>Rename to</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {labels.map(([l, n]) => (
              <tr key={l}>
                <td className={td}>{l || <span className="text-red-600">(blank)</span>}</td>
                <td className={td}>{n}</td>
                <td className={td}>
                  <div className="flex gap-2">
                    <Input list="bp-labels" className="py-1" value={renames[l] ?? ""} onChange={(e) => setRenames({ ...renames, [l]: e.target.value })} />
                    <Button
                      size="sm"
                      disabled={!can || !renames[l]?.trim() || renames[l] === l || !reason.trim()}
                      onClick={() => {
                        s.records.filter((r) => r[field] === l).forEach((r) => s.editRecord(r.id, field, renames[l].trim(), reason));
                        setRenames({ ...renames, [l]: "" });
                      }}
                    >
                      Apply
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SampleTab() {
  const s = useStore();
  const canSign = s.can("sign_sample");
  const canDraw = s.can("edit_dataset");
  const sample = s.sample;
  const byId = new Map(s.records.map((r) => [r.id, r]));
  const code = useSourceCode();
  const n = s.settings.sampleSize;
  const isSteward = s.actor.name.trim() !== "" && s.actor.name.trim().toLowerCase() === s.mandate.steward.name.trim().toLowerCase();

  if (!sample)
    return (
      <div className="space-y-3">
        <p className="text-sm text-slate-600">
          Draw {n} rows at random. The cost validator — an experienced practitioner who is not the Steward — checks each against its
          source capture and passes or fails the sample.
        </p>
        <Button disabled={!canDraw || s.records.length === 0} onClick={() => s.setSample({ recordIds: drawSample(s.records, n), drawnAt: nowIso(), rowResults: {}, validator: "", result: null, notes: "", signedAt: "" })}>
          Draw {Math.min(n, s.records.length)}-row sample
        </Button>
      </div>
    );

  const results = sample.rowResults;
  const checked = sample.recordIds.filter((id) => results[id]).length;
  const queries = sample.recordIds.filter((id) => results[id] === "query").length;
  const setRow = (id: string, v: "ok" | "query") => s.setSample({ ...sample, rowResults: { ...results, [id]: v } });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Badge tone={sample.result === "pass" ? "good" : sample.result === "fail" ? "bad" : "info"}>
          {sample.result ? `Sample ${sample.result}ed by ${sample.validator}` : `${checked}/${sample.recordIds.length} checked`}
        </Badge>
        {queries > 0 && <Badge tone="warn">{queries} queried</Badge>}
        <span className="text-slate-500">Drawn {sample.drawnAt.slice(0, 10)}</span>
        <Button size="sm" variant="ghost" disabled={!canDraw} onClick={() => confirm("Discard this sample and its results?") && s.setSample(null)}>
          Discard and redraw
        </Button>
      </div>
      {!canSign && <p className="text-xs text-slate-500">Switch to the Cost validator role to check and sign the sample.</p>}
      <div className="-mx-4 overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100">
          <thead>
            <tr>
              <th className={th}>Project</th>
              <th className={th}>Element / item</th>
              <th className={th}>Qty</th>
              <th className={th}>Rate</th>
              <th className={th}>Date</th>
              <th className={th}>Source</th>
              <th className={th}>Check</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sample.recordIds.map((id) => {
              const r = byId.get(id);
              if (!r)
                return (
                  <tr key={id}>
                    <td className={td} colSpan={7}>
                      <span className="text-red-600">Row removed since the sample was drawn — redraw.</span>
                    </td>
                  </tr>
                );
              return (
                <tr key={id} className={cx(results[id] === "query" && "bg-amber-50")}>
                  <td className={td}>{r.project}</td>
                  <td className={td}>
                    {r.element} / {r.item}
                  </td>
                  <td className={td}>
                    {r.quantity ?? "—"} {r.unit}
                  </td>
                  <td className={td}>{money(r.rate, r.currency)}</td>
                  <td className={td}>{r.date}</td>
                  <td className={td}>
                    <span className="font-mono text-xs">{code(r.sourceId)}</span>
                  </td>
                  <td className={cx(td, "whitespace-nowrap")}>
                    <Button size="sm" variant={results[id] === "ok" ? "primary" : "secondary"} disabled={!canSign || !!sample.result} onClick={() => setRow(id, "ok")}>
                      Believable
                    </Button>{" "}
                    <Button size="sm" variant={results[id] === "query" ? "danger" : "ghost"} disabled={!canSign || !!sample.result} onClick={() => setRow(id, "query")}>
                      Query
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!sample.result && (
        <SignOff
          disabled={!canSign || checked < sample.recordIds.length || isSteward}
          reasonDisabled={isSteward ? "The Steward cannot sign off the sample." : checked < sample.recordIds.length ? "Check every row first." : ""}
          name={s.actor.name}
          onSign={(validator, notes, result) => s.setSample({ ...sample, validator, notes, result, signedAt: nowIso() })}
        />
      )}
      {sample.notes && <p className="text-sm text-slate-600">Validator notes: {sample.notes}</p>}
    </div>
  );
}

function SignOff({
  disabled,
  reasonDisabled,
  name,
  onSign,
}: {
  disabled: boolean;
  reasonDisabled: string;
  name: string;
  onSign: (name: string, notes: string, result: "pass" | "fail") => void;
}) {
  const [notes, setNotes] = useState("");
  return (
    <div className="grid gap-3 rounded-md border border-slate-200 p-3 sm:grid-cols-3">
      <Field label="Signing as (senior QS)" hint="Set your name in the sidebar. A person signs as themselves.">
        <Input value={name} disabled readOnly />
      </Field>
      <Field label="Notes" className="sm:col-span-2">
        <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
        <Button disabled={disabled || !name.trim()} onClick={() => onSign(name.trim(), notes, "pass")}>
          Pass sample
        </Button>
        <Button variant="danger" disabled={disabled || !name.trim()} onClick={() => onSign(name.trim(), notes, "fail")}>
          Fail sample
        </Button>
        {(reasonDisabled || !name.trim()) && <span className="text-xs text-slate-500">{reasonDisabled || "Enter your name in the sidebar first."}</span>}
      </div>
    </div>
  );
}

function ChangesTab() {
  const changes = useStore((s) => s.changes);
  if (changes.length === 0) return <Empty>No changes yet. Every correction will be listed here with its reason.</Empty>;
  return (
    <div className="-mx-4 overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-100">
        <thead>
          <tr>
            <th className={th}>When</th>
            <th className={th}>Who</th>
            <th className={th}>Field</th>
            <th className={th}>From</th>
            <th className={th}>To</th>
            <th className={th}>Why</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {changes.slice(0, 500).map((c) => (
            <tr key={c.id}>
              <td className={cx(td, "whitespace-nowrap text-xs")}>{c.at.slice(0, 16).replace("T", " ")}</td>
              <td className={td}>{c.by}</td>
              <td className={td}>{c.field}</td>
              <td className={cx(td, "text-red-700")}>{c.from}</td>
              <td className={cx(td, "text-emerald-700")}>{c.to}</td>
              <td className={td}>{c.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Page ---------- */

export default function Dataset() {
  const s = useStore();
  const can = s.can("edit_dataset");
  const [tab, setTab] = useState<Tab>("rows");
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [importMsg, setImportMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const code = useSourceCode();

  const dupes = findDuplicates(s.records).length;
  const issues = standardisationIssues(s.records, s.settings).length;
  const miss = missingStats(s.records);

  const resolveSource = (v: string) => {
    const hit = s.register.find((e) => e.code.toLowerCase() === v.toLowerCase() || e.id === v);
    return hit ? hit.id : v;
  };

  const onImport = async (file: File) => {
    const { records, errors } = csvToRecords(await file.text(), resolveSource);
    if (errors.length) return setImportMsg(errors.join(" "));
    s.addRecords(records, `CSV import (${file.name})`);
    const orphan = records.filter((r) => !s.register.some((e) => e.id === r.sourceId)).length;
    setImportMsg(`Imported ${records.length} rows from ${file.name}.${orphan ? ` ${orphan} rows do not name a register entry.` : ""}`);
    setTab("rows");
  };

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "rows", label: "Rows", count: s.records.length },
    { id: "duplicates", label: "Duplicates", count: dupes },
    { id: "standardise", label: "Units, currency, dates", count: issues },
    { id: "labels", label: "Item labels" },
    { id: "sample", label: `${s.settings.sampleSize}-row sample` },
    { id: "changes", label: "Change log", count: s.changes.length },
  ];
  const editingRecord = editing === "new" ? blankRecord(s.mandate.pilotProject, s.settings.baseCurrency) : s.records.find((r) => r.id === editing);

  return (
    <div className="space-y-4">
      <ReadOnlyNote show={!can} />
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Rows" value={s.records.length} sub={`${new Set(s.records.map((r) => r.project)).size} projects`} />
        <Stat label="Duplicate groups" value={dupes} tone={dupes ? "bad" : s.records.length ? "good" : undefined} />
        <Stat label="Standardisation issues" value={issues} tone={issues ? "bad" : s.records.length ? "good" : undefined} />
        <Stat
          label="Missing values"
          value={pct(miss.pct)}
          sub={`Threshold ${s.settings.missingThresholdPct}%`}
          tone={s.records.length ? (miss.pct <= s.settings.missingThresholdPct ? "good" : "bad") : undefined}
        />
      </div>

      <Card
        title="Cleaned master dataset"
        action={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => download("bridge-pyre-template.csv", CSV_COLUMNS.join(",") + "\n", "text/csv")}>
              Template
            </Button>
            <Button size="sm" variant="secondary" disabled={!can} onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Import CSV
            </Button>
            <Button size="sm" variant="secondary" disabled={!s.records.length} onClick={() => download("bridge-pyre-dataset.csv", recordsToCsv(s.records, code), "text/csv")}>
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
            <Button size="sm" disabled={!can} onClick={() => setEditing("new")}>
              <Plus className="h-3.5 w-3.5" /> Add row
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImport(f);
                e.target.value = "";
              }}
            />
          </div>
        }
      >
        <p className="mb-3 text-xs text-slate-500">
          Template: project, element, item, unit, quantity, rate, currency, date, location, source (register ref such as R-001),
          classification code.
        </p>
        {importMsg && <div className="mb-3 rounded-md bg-sky-50 px-3 py-2 text-sm text-sky-900">{importMsg}</div>}
        {editingRecord && (
          <div className="mb-4 rounded-md border border-ember-200 bg-ember-50/40 p-3">
            <RecordEditor key={editing} record={editingRecord} isNew={editing === "new"} onDone={() => setEditing(null)} />
          </div>
        )}
        <div className="mb-4 flex flex-wrap gap-1 border-b border-slate-200">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cx(
                "-mb-px border-b-2 px-3 py-2 text-sm",
                tab === t.id ? "border-ember-600 font-medium text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800",
              )}
            >
              {t.label}
              {t.count !== undefined && t.count > 0 && <span className="ml-1.5 rounded bg-slate-100 px-1.5 text-xs">{t.count}</span>}
            </button>
          ))}
        </div>
        {tab === "rows" && <RowsTab can={can} onEdit={setEditing} />}
        {tab === "duplicates" && <DuplicatesTab can={can} />}
        {tab === "standardise" && <StandardiseTab can={can} />}
        {tab === "labels" && <LabelsTab can={can} />}
        {tab === "sample" && <SampleTab />}
        {tab === "changes" && <ChangesTab />}
      </Card>
    </div>
  );
}
