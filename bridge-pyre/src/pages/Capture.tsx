import { INTERVIEW_QUESTIONS, SOURCE_KINDS } from "@/lib/framework";
import { captureProgress, pct } from "@/lib/data";
import { useStore } from "@/lib/store";
import type { CaptureStatus, RegisterEntry } from "@/lib/types";
import { Badge, Button, Card, cx, download, Empty, Input, ReadOnlyNote, Select, Stat, td, th } from "@/components/ui";

const STATUS: { id: CaptureStatus; label: string; tone: "neutral" | "info" | "good" | "warn" }[] = [
  { id: "not_started", label: "Not started", tone: "neutral" },
  { id: "in_progress", label: "In progress", tone: "info" },
  { id: "captured", label: "Captured", tone: "good" },
  { id: "verified", label: "Verified", tone: "good" },
  { id: "deferred", label: "Deferred", tone: "warn" },
];

function Row({ e, can }: { e: RegisterEntry; can: boolean }) {
  const update = useStore((s) => s.updateEntry);
  const done = e.captureStatus === "captured" || e.captureStatus === "verified";
  return (
    <tr className={cx(e.atRisk && !done && "bg-amber-50/60")}>
      <td className={td}>
        <span className="font-mono text-xs">{e.code}</span>
        {e.atRisk && !done && (
          <div className="mt-1">
            <Badge tone="warn">Priority</Badge>
          </div>
        )}
      </td>
      <td className={td}>
        <div className="font-medium">{e.what}</div>
        <div className="text-xs text-slate-500">
          {e.holder} · {SOURCE_KINDS.find((k) => k.id === e.kind)?.capturedBy}
        </div>
      </td>
      <td className={td}>
        <Select
          disabled={!can}
          value={e.captureStatus}
          onChange={(ev) => update(e.id, { captureStatus: ev.target.value as CaptureStatus })}
          className="py-1 text-xs"
        >
          {STATUS.map((st) => (
            <option key={st.id} value={st.id}>
              {st.label}
            </option>
          ))}
        </Select>
        {e.captureStatus === "deferred" && (
          <Input
            key={`d-${e.deferReason}`}
            disabled={!can}
            className={cx("mt-1 text-xs", !e.deferReason.trim() && "border-red-400")}
            placeholder="Reason, in writing (required)"
            defaultValue={e.deferReason}
            onBlur={(ev) => ev.target.value !== e.deferReason && update(e.id, { deferReason: ev.target.value })}
          />
        )}
      </td>
      <td className={td}>
        <Input
          key={`r-${e.captureRef}`}
          disabled={!can}
          className={cx("text-xs", done && !e.captureRef.trim() && "border-red-400")}
          placeholder="capture/R-001-scan.pdf"
          defaultValue={e.captureRef}
          onBlur={(ev) => ev.target.value !== e.captureRef && update(e.id, { captureRef: ev.target.value })}
        />
        <div className="mt-0.5 text-[11px] text-slate-500">One file per entry; keep scan and text together.</div>
      </td>
      <td className={td}>
        {e.kind === "tacit" ? (
          <label className="flex items-center gap-1.5 text-xs">
            <input
              type="checkbox"
              disabled={!can}
              checked={e.transcribed}
              onChange={(ev) => update(e.id, { transcribed: ev.target.checked })}
              className="accent-emerald-600"
            />
            Transcribed
          </label>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        )}
      </td>
      <td className={td}>
        <label
          className="flex items-center gap-1.5 text-xs"
          title={e.captureStatus !== "verified" ? "Never delete first: verify the capture before clearing the source." : undefined}
        >
          <input
            type="checkbox"
            disabled={!can || (!e.sourceCleared && e.captureStatus !== "verified")}
            checked={e.sourceCleared}
            onChange={(ev) => update(e.id, { sourceCleared: ev.target.checked })}
            className="accent-red-600"
          />
          Source cleared
        </label>
        {e.sourceCleared && e.captureStatus !== "verified" && (
          <div className="mt-0.5 text-[11px] font-medium text-red-700">Cleared before verification</div>
        )}
      </td>
    </tr>
  );
}

export default function Capture() {
  const s = useStore();
  const can = s.can("edit_capture");
  const p = captureProgress(s.register);
  const need = s.settings.captureThresholdPct;
  const order = (e: RegisterEntry) => (e.atRisk ? 0 : 1) * 10 + STATUS.findIndex((x) => x.id === e.captureStatus);
  const rows = [...s.register].sort((a, b) => order(a) - order(b) || a.code.localeCompare(b.code));
  const verified = s.register.filter((e) => e.captureStatus === "verified").length;

  const interviewSheet = () =>
    download(
      "bridge-pyre-interview-questions.txt",
      [
        "BRIDGE PYRE — STRUCTURED INTERVIEW (Stage 02)",
        "Ask every interviewee the same questions, in the same order, so answers can be compared.",
        "",
        "Interviewee: ____________________   Register ref: ______   Date: __________   Interviewer: ____________",
        "",
        ...INTERVIEW_QUESTIONS.map((q, i) => `${i + 1}. ${q}\n\n\n`),
        "Transcribe this interview in full. A recording that is filed but not transcribed does not pass the gate.",
      ].join("\n"),
    );

  return (
    <div className="space-y-4">
      <ReadOnlyNote show={!can} />
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Captured or deferred" value={pct(p.pct, 0)} sub={`Gate needs ${need}%`} tone={p.total && p.pct >= need ? "good" : "bad"} />
        <Stat label="Captured" value={p.captured} sub={`${verified} verified`} />
        <Stat label="Deferred in writing" value={p.deferred} />
        <Stat label="Remaining" value={p.total - p.captured - p.deferred} />
      </div>
      <div className="h-2 overflow-hidden rounded bg-slate-200">
        <div className="relative h-full bg-emerald-500" style={{ width: `${Math.min(100, p.pct)}%` }} />
      </div>

      <Card title="Capture log" action={<span className="text-xs text-slate-500">At-risk sources are listed first</span>}>
        {rows.length === 0 ? (
          <Empty>Log sources in the Stage 01 register first.</Empty>
        ) : (
          <div className="-mx-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead>
                <tr>
                  <th className={th}>Ref</th>
                  <th className={th}>Source</th>
                  <th className={`${th} w-40`}>Status</th>
                  <th className={`${th} w-64`}>Capture file</th>
                  <th className={th}>Interview</th>
                  <th className={th}>Original</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((e) => (
                  <Row key={e.id} e={e} can={can} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Fixed interview question set" action={<Button size="sm" variant="secondary" onClick={interviewSheet}>Download sheet</Button>}>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
            {INTERVIEW_QUESTIONS.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </Card>
        <Card title="Technique by kind">
          <ul className="space-y-2 text-sm">
            {SOURCE_KINDS.map((k) => (
              <li key={k.id} className="flex justify-between gap-3">
                <span className="text-slate-700">{k.label}</span>
                <span className="font-medium text-slate-900">{k.capturedBy}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500">
            Paper: scan and run OCR, keeping scan and text together so the reading can be checked. Chats and email: export, then
            extract items, quantities, rates and dates. Load extracted rows into the Stage 03 dataset with the register reference as
            the source.
          </p>
        </Card>
      </div>
    </div>
  );
}
