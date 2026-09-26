import { useState } from "react";
import { AlertTriangle, Pencil, Plus, Trash2 } from "lucide-react";
import { SOURCE_KINDS, type SourceKind } from "@/lib/framework";
import { looksLikeDepartment } from "@/lib/data";
import { useStore } from "@/lib/store";
import type { RegisterEntry } from "@/lib/types";
import { Badge, Button, Card, Empty, Field, Input, ReadOnlyNote, Select, td, th, Textarea } from "@/components/ui";

type Draft = Omit<RegisterEntry, "id" | "code" | "createdAt">;

const blank = (project: string): Draft => ({
  project,
  kind: "tacit",
  what: "",
  where: "",
  holder: "",
  volume: "",
  condition: "",
  atRisk: false,
  riskNote: "",
  captureStatus: "not_started",
  captureRef: "",
  deferReason: "",
  transcribed: false,
  sourceCleared: false,
  notes: "",
});

export const kindLabel = (k: SourceKind) => SOURCE_KINDS.find((x) => x.id === k)?.label ?? k;

function EntryForm({ initial, onSave, onCancel }: { initial: Draft; onSave: (d: Draft) => void; onCancel: () => void }) {
  const [d, setD] = useState(initial);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const dept = d.holder.trim() !== "" && looksLikeDepartment(d.holder);
  return (
    <form
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(d);
      }}
    >
      <Field label="What">
        <Input required value={d.what} onChange={(e) => set({ what: e.target.value })} placeholder="e.g. Priced bills of quantities" />
      </Field>
      <Field label="Kind" hint={SOURCE_KINDS.find((k) => k.id === d.kind)?.capturedBy}>
        <Select value={d.kind} onChange={(e) => set({ kind: e.target.value as SourceKind })}>
          {SOURCE_KINDS.map((k) => (
            <option key={k.id} value={k.id}>
              {k.label} — {k.where.toLowerCase()}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Project">
        <Input value={d.project} onChange={(e) => set({ project: e.target.value })} />
      </Field>
      <Field label="Where">
        <Input value={d.where} onChange={(e) => set({ where: e.target.value })} placeholder="Archive box, laptop, email folder…" />
      </Field>
      <Field
        label="Who holds it"
        hint={dept ? <span className="text-red-700">Name a person, not a department.</span> : "A person, not a department."}
      >
        <Input required value={d.holder} onChange={(e) => set({ holder: e.target.value })} />
      </Field>
      <Field label="How much">
        <Input value={d.volume} onChange={(e) => set({ volume: e.target.value })} placeholder="3 files, 400 emails…" />
      </Field>
      <Field label="Condition">
        <Input value={d.condition} onChange={(e) => set({ condition: e.target.value })} />
      </Field>
      <Field label="At risk?">
        <label className="flex items-center gap-2 py-1.5 text-sm">
          <input type="checkbox" checked={d.atRisk} onChange={(e) => set({ atRisk: e.target.checked })} className="accent-ember-600" />
          Flag for priority capture
        </label>
      </Field>
      <Field label="Why at risk">
        <Input
          value={d.riskNote}
          disabled={!d.atRisk}
          required={d.atRisk}
          onChange={(e) => set({ riskNote: e.target.value })}
          placeholder="Retiring estimator, damp store, departed colleague's laptop…"
        />
      </Field>
      <Field label="Notes" className="sm:col-span-2 lg:col-span-3">
        <Textarea rows={2} value={d.notes} onChange={(e) => set({ notes: e.target.value })} />
      </Field>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
        <Button type="submit">Save entry</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export default function Register() {
  const s = useStore();
  const can = s.can("edit_register");
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [filter, setFilter] = useState<SourceKind | "all" | "risk">("all");
  const rows = s.register.filter((e) => (filter === "all" ? true : filter === "risk" ? e.atRisk : e.kind === filter));
  const editingEntry = s.register.find((e) => e.id === editing);

  return (
    <div className="space-y-4">
      <ReadOnlyNote show={!can} />
      <Card title="Search all four kinds, in turn">
        <p className="mb-3 text-sm text-slate-600">
          Each kind needs a different capture technique — you cannot scan a conversation, and you cannot interview a filing cabinet.
          Tick a kind once searched, even if it came back empty.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SOURCE_KINDS.map((k) => {
            const n = s.register.filter((e) => e.kind === k.id).length;
            return (
              <div key={k.id} className="flex flex-col rounded-md border border-slate-200 p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{k.where}</div>
                <div className="font-semibold text-slate-900">{k.label}</div>
                <p className="mt-1 flex-1 text-xs text-slate-600">{k.description}</p>
                <div className="mt-2 text-xs text-slate-500">
                  Captured by <span className="font-medium text-slate-700">{k.capturedBy}</span> · {n} entries
                </div>
                <label className="mt-2 flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    disabled={!can}
                    checked={s.kinds[k.id].searched}
                    onChange={(e) => s.setKind(k.id, { searched: e.target.checked })}
                    className="accent-emerald-600"
                  />
                  Searched
                </label>
                <Input
                  key={s.kinds[k.id].note}
                  className="mt-1 text-xs"
                  disabled={!can}
                  placeholder="Where you looked"
                  defaultValue={s.kinds[k.id].note}
                  onBlur={(e) => e.target.value !== s.kinds[k.id].note && s.setKind(k.id, { note: e.target.value })}
                />
              </div>
            );
          })}
        </div>
      </Card>

      {(editing === "new" || editingEntry) && (
        <Card title={editing === "new" ? "New register entry" : `Edit ${editingEntry!.code}`}>
          <EntryForm
            key={editing}
            initial={editingEntry ?? blank(s.mandate.pilotProject)}
            onCancel={() => setEditing(null)}
            onSave={(d) => {
              if (editing === "new") s.addEntry(d);
              else s.updateEntry(editing!, d);
              setEditing(null);
            }}
          />
        </Card>
      )}

      <Card
        title={`Informal Data Inventory Register (${s.register.length})`}
        action={
          <div className="flex items-center gap-2">
            <Select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="w-auto py-1 text-xs">
              <option value="all">All kinds</option>
              <option value="risk">At risk only</option>
              {SOURCE_KINDS.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.label}
                </option>
              ))}
            </Select>
            <Button size="sm" disabled={!can} onClick={() => setEditing("new")}>
              <Plus className="h-3.5 w-3.5" /> Add source
            </Button>
          </div>
        }
      >
        {rows.length === 0 ? (
          <Empty>No sources logged yet. Log the awkward material too — that is usually where the value is.</Empty>
        ) : (
          <div className="-mx-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead>
                <tr>
                  <th className={th}>Ref</th>
                  <th className={th}>What</th>
                  <th className={th}>Kind</th>
                  <th className={th}>Where</th>
                  <th className={th}>Holder</th>
                  <th className={th}>How much</th>
                  <th className={th}>Condition</th>
                  <th className={th}></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((e) => (
                  <tr key={e.id}>
                    <td className={td}>
                      <span className="font-mono text-xs">{e.code}</span>
                      {e.atRisk && (
                        <div className="mt-1">
                          <Badge tone="warn">
                            <AlertTriangle className="mr-1 h-3 w-3" /> At risk
                          </Badge>
                        </div>
                      )}
                    </td>
                    <td className={td}>
                      <div className="font-medium">{e.what}</div>
                      <div className="text-xs text-slate-500">{e.project}</div>
                      {e.atRisk && <div className="text-xs text-amber-700">{e.riskNote}</div>}
                    </td>
                    <td className={td}>{kindLabel(e.kind)}</td>
                    <td className={td}>{e.where}</td>
                    <td className={td}>
                      {e.holder}
                      {looksLikeDepartment(e.holder) && <div className="text-xs text-red-700">Not a person</div>}
                    </td>
                    <td className={td}>{e.volume}</td>
                    <td className={td}>{e.condition}</td>
                    <td className={`${td} whitespace-nowrap text-right`}>
                      <Button variant="ghost" size="sm" disabled={!can} onClick={() => setEditing(e.id)} aria-label={`Edit ${e.code}`}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!can}
                        aria-label={`Remove ${e.code}`}
                        onClick={() => {
                          const linked = s.records.filter((r) => r.sourceId === e.id).length;
                          const msg = linked
                            ? `${e.code} has ${linked} cost records traced to it. Removing it breaks that trace. Remove anyway?`
                            : `Remove ${e.code} from the register?`;
                          if (confirm(msg)) s.removeEntry(e.id);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
