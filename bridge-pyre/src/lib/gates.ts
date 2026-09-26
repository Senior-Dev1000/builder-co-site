// Evidence behind each gate box. Where the app can check a box from the data, it does, and a box
// with failing evidence cannot be ticked. Boxes with `ok: null` rely on the owner's judgement.
import type { StageId } from "./framework";
import {
  backtest,
  captureProgress,
  findDuplicates,
  looksLikeDepartment,
  missingStats,
  pct,
  standardisationIssues,
  summariseBacktest,
} from "./data";
import type { Data } from "./store";

export interface Evidence {
  ok: boolean | null;
  detail: string;
}

type Check = (d: Data) => Evidence;

const manual = (detail: string): Evidence => ({ ok: null, detail });

export const GATE_CHECKS: Record<StageId, Check[]> = {
  0: [
    (d) => {
      const s = d.mandate.steward;
      if (!s.name.trim()) return { ok: false, detail: "No Data Steward named on the mandate." };
      if (!(s.hoursPerWeek > 0)) return { ok: false, detail: `${s.name} has no protected hours set.` };
      return { ok: true, detail: `${s.name}, ${s.hoursPerWeek} h/week protected.` };
    },
    (d) =>
      d.mandate.pilotProject.trim()
        ? { ok: true, detail: `Pilot: ${d.mandate.pilotProject}` }
        : { ok: false, detail: "No pilot project chosen." },
    (d) =>
      d.mandate.accessSignedBy.trim() && d.mandate.accessSignedAt
        ? { ok: true, detail: `Signed by ${d.mandate.accessSignedBy} on ${d.mandate.accessSignedAt}.` }
        : { ok: false, detail: "Written access not yet signed off." },
    (d) => {
      const n = d.mandate.costDataDefinition.trim().split(/\s+/).filter(Boolean).length;
      return n >= 20
        ? { ok: true, detail: `Definition written (${n} words).` }
        : { ok: false, detail: `Definition too short (${n} words; aim for a page, at least 20 words).` };
    },
  ],
  1: [
    (d) => {
      const pilot = d.mandate.pilotProject.trim();
      if (!pilot) return { ok: false, detail: "Choose a pilot project at Stage 00 first." };
      const n = d.register.filter((e) => e.project.trim() === pilot).length;
      return n > 0 ? { ok: true, detail: `${n} entries for ${pilot}.` } : { ok: false, detail: `No entries for ${pilot}.` };
    },
    (d) => {
      if (d.register.length === 0) return { ok: false, detail: "Register is empty." };
      const bad = d.register.filter((e) => looksLikeDepartment(e.holder));
      return bad.length === 0
        ? { ok: true, detail: "Every entry names a holder." }
        : { ok: false, detail: `${bad.length} entries name a department or nobody: ${bad.map((e) => e.code).join(", ")}.` };
    },
    (d) => {
      const missing = Object.entries(d.kinds).filter(([, v]) => !v.searched);
      return missing.length === 0
        ? { ok: true, detail: "All four kinds searched." }
        : { ok: false, detail: `Not yet searched: ${missing.map(([k]) => k).join(", ")}.` };
    },
    (d) => {
      const risk = d.register.filter((e) => e.atRisk);
      const unexplained = risk.filter((e) => !e.riskNote.trim());
      if (unexplained.length) return { ok: false, detail: `${unexplained.length} at-risk entries have no reason recorded.` };
      return manual(`${risk.length} sources flagged at risk. Confirm the rest were reviewed.`);
    },
  ],
  2: [
    (d) => {
      const p = captureProgress(d.register);
      const need = d.settings.captureThresholdPct;
      return {
        ok: p.total > 0 && p.pct >= need,
        detail: `${p.captured} captured + ${p.deferred} deferred in writing of ${p.total} (${pct(p.pct, 0)}; need ${need}%).`,
      };
    },
    (d) => {
      const done = d.register.filter((e) => e.captureStatus === "captured" || e.captureStatus === "verified");
      const noRef = done.filter((e) => !e.captureRef.trim());
      const ids = new Set(d.register.map((e) => e.id));
      const orphans = d.records.filter((r) => !ids.has(r.sourceId)).length;
      if (noRef.length) return { ok: false, detail: `${noRef.length} captured entries have no capture file reference.` };
      if (orphans) return { ok: false, detail: `${orphans} cost records do not point at a register entry.` };
      return { ok: true, detail: "Every capture and record traces to a register entry." };
    },
    (d) => {
      const tacit = d.register.filter(
        (e) => e.kind === "tacit" && (e.captureStatus === "captured" || e.captureStatus === "verified"),
      );
      const untranscribed = tacit.filter((e) => !e.transcribed);
      return untranscribed.length === 0
        ? { ok: true, detail: `${tacit.length} captured interviews, all transcribed.` }
        : { ok: false, detail: `${untranscribed.length} interviews filed but not transcribed.` };
    },
    (d) => {
      const bad = d.register.filter((e) => e.sourceCleared && e.captureStatus !== "verified");
      return bad.length === 0
        ? { ok: true, detail: "No source cleared before its capture was verified." }
        : { ok: false, detail: `Cleared before verification: ${bad.map((e) => e.code).join(", ")}.` };
    },
  ],
  3: [
    (d) => {
      if (d.records.length === 0) return { ok: false, detail: "Dataset is empty." };
      const g = findDuplicates(d.records);
      return g.length === 0 ? { ok: true, detail: "No duplicate rows." } : { ok: false, detail: `${g.length} duplicate groups.` };
    },
    (d) => {
      const issues = standardisationIssues(d.records, d.settings);
      if (!d.settings.escalationIndex.trim()) return { ok: false, detail: "Escalation basis not stated in Settings." };
      return issues.length === 0
        ? { ok: true, detail: `All rows in ${d.settings.baseCurrency}, agreed units, ISO dates.` }
        : { ok: false, detail: `${issues.length} unit, currency or date issues.` };
    },
    (d) => {
      const m = missingStats(d.records);
      return {
        ok: d.records.length > 0 && m.pct <= d.settings.missingThresholdPct,
        detail: `${pct(m.pct)} of required cells missing (threshold ${d.settings.missingThresholdPct}%).`,
      };
    },
    (d) => {
      const s = d.sample;
      if (!s) return { ok: false, detail: "No sample drawn." };
      if (s.recordIds.length < Math.min(d.settings.sampleSize, d.records.length))
        return { ok: false, detail: "Sample smaller than the agreed size." };
      if (s.result !== "pass") return { ok: false, detail: s.result === "fail" ? "Sample failed." : "Sample not yet signed." };
      if (s.validator.trim().toLowerCase() === d.mandate.steward.name.trim().toLowerCase())
        return { ok: false, detail: "Signed by the Steward — the validator must be someone else." };
      return { ok: true, detail: `${s.recordIds.length} rows passed by ${s.validator}.` };
    },
  ],
  4: [
    (d) => {
      const t = d.governance.findabilityTests[0];
      if (!t) return { ok: false, detail: "Run a findability test on the Repository page." };
      return { ok: t.seconds < 120, detail: `Last test: ${t.seconds}s for "${t.query}".` };
    },
    () => manual("Permissions are held by role in this app. Confirm your real systems match."),
    (d) =>
      d.governance.auditReviewer.trim() && d.governance.auditReviewedAt
        ? { ok: true, detail: `Reviewed by ${d.governance.auditReviewer} on ${d.governance.auditReviewedAt.slice(0, 10)}.` }
        : { ok: false, detail: "No audit reviewer or no review recorded." },
    (d) =>
      d.governance.rulebook.trim() && d.governance.rulebookIssuedAt
        ? { ok: true, detail: `Issued ${d.governance.rulebookIssuedAt}.` }
        : { ok: false, detail: "Rulebook not written or not issued." },
  ],
  5: [
    (d) => {
      if (d.forecast.heldBack.length === 0) return { ok: false, detail: "No held-back projects chosen." };
      const s = summariseBacktest(backtest(d.records, d.forecast.heldBack, d.settings));
      if (s.projects === 0) return { ok: false, detail: "Enter baseline estimates for the held-back projects." };
      return {
        ok: s.beatsBaseline,
        detail: `Model ${pct(s.modelMape)} vs baseline ${pct(s.baselineMape)} mean error on ${s.projects} projects.`,
      };
    },
    (d) =>
      d.forecast.estimatorSignOff.length
        ? { ok: true, detail: `Signed by ${d.forecast.estimatorSignOff.map((x) => x.name).join(", ")}.` }
        : { ok: false, detail: "No estimator sign-off yet." },
    (d) =>
      d.forecast.driftOwner.trim() && d.forecast.reviewSchedule.trim()
        ? { ok: true, detail: `${d.forecast.driftOwner} acts on drift; review ${d.forecast.reviewSchedule}.` }
        : { ok: false, detail: "Name who acts on drift and the review schedule." },
    (d) =>
      d.forecast.featureNotes.trim()
        ? { ok: true, detail: "Feedback to Stage 01 recorded." }
        : { ok: false, detail: "Record what the feature importance says to chase next cycle." },
  ],
};

export const gateEvidence = (d: Data, stage: StageId): Evidence[] => GATE_CHECKS[stage].map((c) => c(d));
