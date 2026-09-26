import { useEffect, useState } from "react";
import { Search, Timer } from "lucide-react";
import { PERMISSIONS, ROLES, type Permission, type RoleId } from "@/lib/framework";
import { median, money, nowIso, searchRates, today } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Badge, Button, Card, cx, download, Empty, Field, Input, ReadOnlyNote, td, Textarea, th } from "@/components/ui";

const rulebookTemplate = (firm: string, classification: string, currency: string, units: string[], escalation: string) =>
  `${firm || "Our firm"} — Cost data rulebook (one page)

1. Every cost record carries: project, element, item, unit, quantity, rate, currency, date, location, source.
2. Classify every record against ${classification}. Use the code, not a free-text description.
3. Rates are in ${currency}. If a rate arrives in another currency, record the original and the conversion used.
4. Units come from this list only: ${units.join(", ")}.
5. Dates are YYYY-MM-DD and are the date the rate applied, not the date it was typed in.
6. Escalation basis: ${escalation || "(state the index and base date)"}.
7. Never overwrite a rate silently. Record the old value, the new value and why.
8. The repository is the only copy. Do not keep cost spreadsheets on personal drives.
9. At final account, send the priced record to the Data Steward within four weeks.
10. Questions go to the Data Steward.`;

function RateSearch() {
  const s = useStore();
  const [q, setQ] = useState({ element: "", text: "", from: "", to: "" });
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const results = searchRates(s.records, q);
  const med = median(results.map((r) => r.rate).filter((x): x is number => x !== null));
  const last = s.governance.findabilityTests[0];

  useEffect(() => {
    if (startedAt === null) return;
    const t = setInterval(() => setElapsed(Math.round((Date.now() - startedAt) / 1000)), 250);
    return () => clearInterval(t);
  }, [startedAt]);

  const found = () => {
    if (startedAt === null) return;
    const seconds = Math.round((Date.now() - startedAt) / 1000);
    const query = [q.element, q.text, q.from && `from ${q.from}`, q.to && `to ${q.to}`].filter(Boolean).join(", ") || "(no filter)";
    s.updateGovernance({ findabilityTests: [{ at: nowIso(), seconds, query }, ...s.governance.findabilityTests].slice(0, 50) });
    setStartedAt(null);
  };

  return (
    <Card
      title="Find a rate by element and date"
      action={
        startedAt === null ? (
          <Button size="sm" variant="secondary" onClick={() => { setQ({ element: "", text: "", from: "", to: "" }); setElapsed(0); setStartedAt(Date.now()); }}>
            <Timer className="h-3.5 w-3.5" /> Start findability test
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <Badge tone={elapsed < 120 ? "info" : "bad"}>{elapsed}s</Badge>
            <Button size="sm" onClick={found}>Found it</Button>
            <Button size="sm" variant="ghost" onClick={() => setStartedAt(null)}>Cancel</Button>
          </div>
        )
      }
    >
      <p className="mb-3 text-xs text-slate-500">
        Gate: a rate is findable by element and date in under two minutes. Ask someone who did not build the dataset to run the test.
        {last && (
          <>
            {" "}Last test: <span className={cx("font-medium", last.seconds < 120 ? "text-emerald-700" : "text-red-700")}>{last.seconds}s</span> for “{last.query}”.
          </>
        )}
      </p>
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="Element">
          <Input value={q.element} onChange={(e) => setQ({ ...q, element: e.target.value })} placeholder="e.g. Roof" />
        </Field>
        <Field label="Item, code or project">
          <Input value={q.text} onChange={(e) => setQ({ ...q, text: e.target.value })} />
        </Field>
        <Field label="From">
          <Input type="date" value={q.from} onChange={(e) => setQ({ ...q, from: e.target.value })} />
        </Field>
        <Field label="To">
          <Input type="date" value={q.to} onChange={(e) => setQ({ ...q, to: e.target.value })} />
        </Field>
      </div>
      <div className="mt-3 text-sm text-slate-600">
        <Search className="mr-1 inline h-4 w-4" />
        {results.length} rates{med !== null && results.length > 1 && <> · median {money(med, s.settings.baseCurrency)}</>}
      </div>
      {results.length > 0 && (
        <div className="-mx-4 mt-2 max-h-80 overflow-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="sticky top-0 bg-white">
              <tr>
                <th className={th}>Date</th>
                <th className={th}>Element</th>
                <th className={th}>Item</th>
                <th className={th}>Rate</th>
                <th className={th}>Project</th>
                <th className={th}>Location</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.slice(0, 200).map((r) => (
                <tr key={r.id}>
                  <td className={cx(td, "whitespace-nowrap")}>{r.date}</td>
                  <td className={td}>{r.element}</td>
                  <td className={td}>
                    {r.item}
                    {r.classificationCode && <span className="ml-1 font-mono text-xs text-slate-500">{r.classificationCode}</span>}
                  </td>
                  <td className={cx(td, "whitespace-nowrap")}>
                    {money(r.rate, r.currency)} / {r.unit}
                  </td>
                  <td className={td}>{r.project}</td>
                  <td className={td}>{r.location}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function Classification({ can }: { can: boolean }) {
  const s = useStore();
  const [codes, setCodes] = useState<Record<string, string>>({});
  const elements = [...new Set(s.records.map((r) => r.element))].sort();
  const unlabelled = s.records.filter((r) => !r.classificationCode.trim()).length;
  return (
    <Card title={`Label against ${s.settings.classification}`} action={<Badge tone={unlabelled ? "warn" : "good"}>{unlabelled} rows unlabelled</Badge>}>
      <p className="mb-3 text-xs text-slate-500">Use the classification your firm already uses (change it in Settings). Set a code per element to label every row in it.</p>
      {elements.length === 0 ? (
        <Empty>No records yet.</Empty>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {elements.map((el) => {
            const rows = s.records.filter((r) => r.element === el);
            const current = [...new Set(rows.map((r) => r.classificationCode).filter(Boolean))].join(", ");
            return (
              <div key={el} className="flex items-center gap-2 text-sm">
                <span className="w-40 truncate" title={el}>{el || "(blank)"}</span>
                <Input className="py-1" placeholder={current || "code"} value={codes[el] ?? ""} onChange={(e) => setCodes({ ...codes, [el]: e.target.value })} />
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!can || !codes[el]?.trim()}
                  onClick={() => {
                    rows.forEach((r) => s.editRecord(r.id, "classificationCode", codes[el].trim(), `Labelled against ${s.settings.classification}`));
                    setCodes({ ...codes, [el]: "" });
                  }}
                >
                  Label {rows.length}
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function Access({ can }: { can: boolean }) {
  const s = useStore();
  const perms = s.governance.rolePermissions;
  const toggle = (role: RoleId, p: Permission) => {
    const has = perms[role].includes(p);
    s.updateGovernance({ rolePermissions: { ...perms, [role]: has ? perms[role].filter((x) => x !== p) : [...perms[role], p] } });
  };
  return (
    <Card title="Access by role, not by person">
      <div className="-mx-4 overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100">
          <thead>
            <tr>
              <th className={th}>Permission</th>
              {ROLES.map((r) => (
                <th key={r.id} className={cx(th, "text-center")}>{r.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {PERMISSIONS.map((p) => (
              <tr key={p.id}>
                <td className={td}>{p.label}</td>
                {ROLES.map((r) => (
                  <td key={r.id} className={cx(td, "text-center")}>
                    <input
                      type="checkbox"
                      aria-label={`${r.label}: ${p.label}`}
                      className="accent-ember-600"
                      disabled={!can || (r.id === "steward" && p.id === "edit_governance")}
                      checked={perms[r.id].includes(p.id)}
                      onChange={() => toggle(r.id, p.id)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <label className="mt-4 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          disabled={!can}
          className="accent-emerald-600"
          checked={s.governance.shadowCopiesRetired}
          onChange={(e) => s.updateGovernance({ shadowCopiesRetired: e.target.checked })}
        />
        Copies on personal drives retired — this repository is the one version of the truth
      </label>
    </Card>
  );
}

function AuditLog() {
  const s = useStore();
  const canReview = s.can("review_audit");
  const [reviewer, setReviewer] = useState(s.governance.auditReviewer || s.actor.name);
  const [limit, setLimit] = useState(50);
  return (
    <Card
      title="Audit trail"
      action={
        <div className="flex items-center gap-2">
          <Input className="w-40 py-1 text-xs" value={reviewer} onChange={(e) => setReviewer(e.target.value)} placeholder="Reviewer" disabled={!canReview} />
          <Button size="sm" disabled={!canReview || !reviewer.trim()} onClick={() => s.updateGovernance({ auditReviewer: reviewer.trim(), auditReviewedAt: nowIso() })}>
            Mark reviewed
          </Button>
        </div>
      }
    >
      <p className="mb-3 text-xs text-slate-500">
        Always on: every change in this app is logged with who, what and when.{" "}
        {s.governance.auditReviewedAt
          ? `Last reviewed by ${s.governance.auditReviewer} on ${s.governance.auditReviewedAt.slice(0, 10)}.`
          : "Not yet reviewed. The Sponsor or Cost validator should review it regularly."}
      </p>
      {s.audit.length === 0 ? (
        <Empty>No events yet.</Empty>
      ) : (
        <div className="-mx-4 max-h-96 overflow-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <tbody className="divide-y divide-slate-100">
              {s.audit.slice(0, limit).map((a) => (
                <tr key={a.id}>
                  <td className={cx(td, "whitespace-nowrap text-xs text-slate-500")}>{a.at.slice(0, 19).replace("T", " ")}</td>
                  <td className={cx(td, "whitespace-nowrap")}>
                    {a.actor} <span className="text-xs text-slate-500">({ROLES.find((r) => r.id === a.role)?.label})</span>
                  </td>
                  <td className={td}>{a.action}</td>
                  <td className={cx(td, "text-xs text-slate-600")}>{a.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {s.audit.length > limit && (
            <Button size="sm" variant="ghost" onClick={() => setLimit(limit + 100)}>Show more</Button>
          )}
        </div>
      )}
    </Card>
  );
}

function Rulebook({ can }: { can: boolean }) {
  const s = useStore();
  const g = s.governance;
  const [text, setText] = useState(g.rulebook);
  useEffect(() => setText(g.rulebook), [g.rulebook]);
  const escalation = s.settings.escalationIndex ? `${s.settings.escalationIndex}, base ${s.settings.escalationBaseDate}` : "";
  return (
    <Card
      title="One-page rulebook"
      action={
        <div className="flex flex-wrap gap-2">
          {g.rulebookIssuedAt && <Badge tone="good">Issued {g.rulebookIssuedAt}</Badge>}
          <Button size="sm" variant="ghost" disabled={!can} onClick={() => setText(rulebookTemplate(s.mandate.firm, s.settings.classification, s.settings.baseCurrency, s.settings.allowedUnits, escalation))}>
            Use template
          </Button>
          <Button size="sm" variant="secondary" disabled={!can || text === g.rulebook} onClick={() => s.updateGovernance({ rulebook: text })}>
            Save
          </Button>
          <Button size="sm" variant="secondary" disabled={!text.trim()} onClick={() => download("cost-data-rulebook.txt", text)}>
            Download
          </Button>
          <Button size="sm" disabled={!can || !g.rulebook.trim() || text !== g.rulebook} onClick={() => s.updateGovernance({ rulebookIssuedAt: today() })}>
            Issue to project teams
          </Button>
        </div>
      }
    >
      <Textarea rows={12} disabled={!can} value={text} onChange={(e) => setText(e.target.value)} placeholder="So new records arrive clean." className="font-mono text-xs" />
    </Card>
  );
}

export default function Repository() {
  const can = useStore((s) => s.can("edit_governance"));
  return (
    <div className="space-y-4">
      <ReadOnlyNote show={!can} />
      <RateSearch />
      <Classification can={can} />
      <div className="grid gap-4 xl:grid-cols-2">
        <Access can={can} />
        <AuditLog />
      </div>
      <Rulebook can={can} />
    </div>
  );
}
