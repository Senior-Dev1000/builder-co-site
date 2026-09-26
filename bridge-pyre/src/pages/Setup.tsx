import { useEffect, useState } from "react";
import { ROLES } from "@/lib/framework";
import { today } from "@/lib/data";
import { useStore } from "@/lib/store";
import type { Mandate } from "@/lib/types";
import { Badge, Button, Card, Field, Input, ReadOnlyNote, Textarea } from "@/components/ui";

export default function Setup() {
  const mandate = useStore((s) => s.mandate);
  const update = useStore((s) => s.updateMandate);
  const can = useStore((s) => s.can("edit_mandate"));
  const [d, setD] = useState<Mandate>(mandate);
  useEffect(() => setD(mandate), [mandate]);
  const dirty = JSON.stringify(d) !== JSON.stringify(mandate);
  const set = (p: Partial<Mandate>) => setD((x) => ({ ...x, ...p }));
  const words = d.costDataDefinition.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="space-y-4">
      <ReadOnlyNote show={!can} />
      <Card
        title="Mandate"
        action={
          <div className="flex items-center gap-2">
            {dirty && <Badge tone="warn">Unsaved</Badge>}
            <Button disabled={!can || !dirty} onClick={() => update(d)}>
              Save mandate
            </Button>
          </div>
        }
      >
        <fieldset disabled={!can} className="grid gap-4 sm:grid-cols-2">
          <Field label="Firm">
            <Input value={d.firm} onChange={(e) => set({ firm: e.target.value })} placeholder="Your company" />
          </Field>
          <Field label="Pilot project" hint="One finished project. Not the archive.">
            <Input value={d.pilotProject} onChange={(e) => set({ pilotProject: e.target.value })} />
          </Field>
          <Field label="Data Steward" hint="One named person — runs the work and owns register, dataset and repository.">
            <Input value={d.steward.name} onChange={(e) => set({ steward: { ...d.steward, name: e.target.value } })} />
          </Field>
          <Field label="Protected hours per week" hint="A steward with no protected time is what stalls first cycles.">
            <Input
              type="number"
              min={0}
              value={d.steward.hoursPerWeek || ""}
              onChange={(e) => set({ steward: { ...d.steward, hoursPerWeek: Number(e.target.value) } })}
            />
          </Field>
          <Field label="Sponsor (director)">
            <Input value={d.sponsor} onChange={(e) => set({ sponsor: e.target.value })} />
          </Field>
          <Field label="Cost validator" hint="Signs off the Stage 03 sample. Not the Steward.">
            <Input value={d.validator} onChange={(e) => set({ validator: e.target.value })} />
          </Field>
          <Field label="Document officer (helpful)">
            <Input value={d.documentOfficer} onChange={(e) => set({ documentOfficer: e.target.value })} />
          </Field>
          <Field label="Analyst or vendor (from Stage 05)">
            <Input value={d.analyst} onChange={(e) => set({ analyst: e.target.value })} />
          </Field>
          <Field label="Cycle started">
            <Input type="date" value={d.started} onChange={(e) => set({ started: e.target.value })} />
          </Field>
        </fieldset>
      </Card>

      <Card title="What counts as cost data here">
        <fieldset disabled={!can}>
          <Textarea
            rows={7}
            value={d.costDataDefinition}
            onChange={(e) => set({ costDataDefinition: e.target.value })}
            placeholder="One page. What is in, what is out, and what every record must carry (project, date, location, currency…)."
          />
          <div className="mt-1 text-xs text-slate-500">{words} words</div>
        </fieldset>
      </Card>

      <Card title="Written access to archives, servers and senior staff">
        <fieldset disabled={!can} className="grid gap-4 sm:grid-cols-3">
          <Field label="Signed off by">
            <Input value={d.accessSignedBy} onChange={(e) => set({ accessSignedBy: e.target.value })} placeholder="Sponsor's name" />
          </Field>
          <Field label="Date signed">
            <Input type="date" value={d.accessSignedAt} onChange={(e) => set({ accessSignedAt: e.target.value })} />
          </Field>
          <div className="flex items-end">
            <Button variant="secondary" onClick={() => set({ accessSignedBy: d.sponsor, accessSignedAt: today() })} disabled={!d.sponsor}>
              Sponsor signs today
            </Button>
          </div>
        </fieldset>
      </Card>

      <Card title="The people you need">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ROLES.filter((r) => r.id !== "estimator").map((r) => (
            <div key={r.id} className="rounded-md border border-slate-200 p-3">
              <div className="flex items-center justify-between">
                <div className="font-medium text-slate-900">{r.label}</div>
                <Badge tone={r.need === "Essential" ? "ember" : "neutral"}>{r.need}</Badge>
              </div>
              <p className="mt-1 text-xs text-slate-600">{r.description}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
