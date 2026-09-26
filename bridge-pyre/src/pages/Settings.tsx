import { useEffect, useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { CLASSIFICATIONS } from "@/lib/framework";
import { pickData, useStore, type Data } from "@/lib/store";
import { demoData } from "@/lib/demo";
import type { Settings as SettingsT } from "@/lib/types";
import { Badge, Button, Card, download, Field, Input, PageHeader, ReadOnlyNote, Select, Textarea } from "@/components/ui";

const factorsToText = (f: Record<string, number>) =>
  Object.entries(f)
    .map(([k, v]) => `${k} = ${v}`)
    .join("\n");

const textToFactors = (t: string) =>
  Object.fromEntries(
    t
      .split("\n")
      .map((l) => l.split("="))
      .filter((p) => p.length === 2 && p[0].trim() && Number.isFinite(Number(p[1])))
      .map(([k, v]) => [k.trim(), Number(v)]),
  );

export default function Settings() {
  const s = useStore();
  const can = s.can("edit_governance");
  const [d, setD] = useState<SettingsT>(s.settings);
  const [units, setUnits] = useState(s.settings.allowedUnits.join(", "));
  const [factors, setFactors] = useState(factorsToText(s.settings.locationFactors));
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setD(s.settings);
    setUnits(s.settings.allowedUnits.join(", "));
    setFactors(factorsToText(s.settings.locationFactors));
  }, [s.settings]);

  const set = (p: Partial<SettingsT>) => setD((x) => ({ ...x, ...p }));
  const num = (v: string) => (v === "" ? 0 : Number(v));

  const save = () =>
    s.updateSettings({
      ...d,
      allowedUnits: units.split(",").map((u) => u.trim()).filter(Boolean),
      locationFactors: textToFactors(factors),
    });

  const importJson = async (f: File) => {
    try {
      const data = JSON.parse(await f.text()) as Data;
      if (!data.cycle || !Array.isArray(data.register)) throw new Error("Not a Bridge Pyre export");
      if (confirm("Replace everything in this browser with the imported file?")) {
        s.replaceAll(data);
        setMsg(`Imported ${f.name}.`);
      }
    } catch (e) {
      setMsg(`Could not import: ${(e as Error).message}`);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Settings" title="Set these yourself">
        Left deliberately open so the method travels. Do not inherit these from a tool without checking them against your own evidence.
      </PageHeader>
      <ReadOnlyNote show={!can} />
      <div className="space-y-4">
        <Card title="Standards" action={<Button disabled={!can} onClick={save}>Save settings</Button>}>
          <fieldset disabled={!can} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Cost classification" hint="Whatever your market already uses. Pick one and apply it consistently.">
              <Select value={d.classification} onChange={(e) => set({ classification: e.target.value })}>
                {CLASSIFICATIONS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Field label="Base currency" hint="A dataset that does not say which currency it is in is not a dataset.">
              <Input value={d.baseCurrency} onChange={(e) => set({ baseCurrency: e.target.value.toUpperCase() })} />
            </Field>
            <Field label="Agreed units" hint="Comma-separated.">
              <Input value={units} onChange={(e) => setUnits(e.target.value)} />
            </Field>
            <Field label="Escalation index" hint="State which index…">
              <Input value={d.escalationIndex} onChange={(e) => set({ escalationIndex: e.target.value })} placeholder="e.g. BCIS All-in TPI" />
            </Field>
            <Field label="…and from what date">
              <Input type="date" value={d.escalationBaseDate} onChange={(e) => set({ escalationBaseDate: e.target.value })} />
            </Field>
            <Field label="Annual escalation used by the model (%)">
              <Input type="number" step="0.1" value={d.escalationRatePct} onChange={(e) => set({ escalationRatePct: num(e.target.value) })} />
            </Field>
            <Field
              label="Location factors"
              className="sm:col-span-2 lg:col-span-3"
              hint="One per line, e.g. Leeds = 1.00. Unlisted locations are neutral at 1.00. Derive them from your own completed projects — an imported factor is a guess wearing a number."
            >
              <Textarea rows={4} value={factors} onChange={(e) => setFactors(e.target.value)} className="font-mono text-xs" />
            </Field>
          </fieldset>
        </Card>

        <Card title="Gate thresholds" action={<Button disabled={!can} onClick={save}>Save settings</Button>}>
          <fieldset disabled={!can} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Stage 02 capture (%)">
              <Input type="number" value={d.captureThresholdPct} onChange={(e) => set({ captureThresholdPct: num(e.target.value) })} />
            </Field>
            <Field label="Stage 03 sample size (rows)">
              <Input type="number" value={d.sampleSize} onChange={(e) => set({ sampleSize: num(e.target.value) })} />
            </Field>
            <Field label="Stage 03 missing values (%)">
              <Input type="number" step="0.1" value={d.missingThresholdPct} onChange={(e) => set({ missingThresholdPct: num(e.target.value) })} />
            </Field>
            <Field label="Stage 05 drift tolerance (%)">
              <Input type="number" step="0.1" value={d.driftTolerancePct} onChange={(e) => set({ driftTolerancePct: num(e.target.value) })} />
            </Field>
            <Field
              label="Evidence for these thresholds"
              className="sm:col-span-2 lg:col-span-4"
              hint="90% capture and a 30-row sample are starting positions, not findings. Replace them with your own evidence and cite it."
            >
              <Textarea rows={2} value={d.thresholdEvidence} onChange={(e) => set({ thresholdEvidence: e.target.value })} />
            </Field>
          </fieldset>
        </Card>

        <Card title="Your data">
          <p className="mb-3 text-sm text-slate-600">
            Everything is stored in this browser. Export a backup regularly, or connect a database (see README) so the whole team shares
            one repository.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => download(`bridge-pyre-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(pickData(s), null, 2), "application/json")}>
              <Download className="h-4 w-4" /> Export backup (JSON)
            </Button>
            <Button variant="secondary" disabled={!can} onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4" /> Import backup
            </Button>
            <Button variant="secondary" disabled={!can} onClick={() => confirm("Replace everything with the sample firm?") && s.replaceAll(demoData())}>
              Load sample data
            </Button>
            <Button variant="danger" disabled={!can} onClick={() => confirm("Delete everything in this browser? Export a backup first.") && s.reset()}>
              Reset
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importJson(f);
                e.target.value = "";
              }}
            />
          </div>
          {msg && (
            <div className="mt-3">
              <Badge tone="info">{msg}</Badge>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
