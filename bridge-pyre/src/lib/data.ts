// Pure data functions: cleaning checks, CSV, forecasting. No React, no store — easy to test.
import type { CostField, CostRecord, HeldBackProject, RegisterEntry, Settings } from "./types";

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const nowIso = () => new Date().toISOString();
export const today = () => new Date().toISOString().slice(0, 10);

/* ---------- Stage 01: register ---------- */

const DEPARTMENT_WORDS = /\b(department|dept|team|office|division|accounts|finance|estimating|admin|group|unit|it)\b/i;

/** Heuristic: a holder that looks like a department, not a named person. */
export function looksLikeDepartment(holder: string): boolean {
  const h = holder.trim();
  return h === "" || DEPARTMENT_WORDS.test(h);
}

export function nextRegisterCode(entries: RegisterEntry[]): string {
  const max = entries.reduce((m, e) => Math.max(m, parseInt(e.code.replace(/\D/g, ""), 10) || 0), 0);
  return `R-${String(max + 1).padStart(3, "0")}`;
}

/* ---------- Stage 02: capture ---------- */

export function captureProgress(entries: RegisterEntry[]) {
  const total = entries.length;
  const captured = entries.filter((e) => e.captureStatus === "captured" || e.captureStatus === "verified").length;
  const deferred = entries.filter((e) => e.captureStatus === "deferred" && e.deferReason.trim() !== "").length;
  const pct = total === 0 ? 0 : ((captured + deferred) / total) * 100;
  return { total, captured, deferred, pct };
}

/* ---------- Stage 03: cleaning ---------- */

export const REQUIRED_FIELDS: CostField[] = [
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
];

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export function duplicateKey(r: CostRecord): string {
  return [r.project, r.element, r.item, r.unit, r.date, r.location].map((v) => norm(String(v ?? ""))).join("|");
}

/** Groups of record ids that share a duplicate key (only groups of 2+). */
export function findDuplicates(records: CostRecord[]): string[][] {
  const groups = new Map<string, string[]>();
  for (const r of records) {
    const k = duplicateKey(r);
    groups.set(k, [...(groups.get(k) ?? []), r.id]);
  }
  return [...groups.values()].filter((g) => g.length > 1);
}

const isEmpty = (v: unknown) => v === null || v === undefined || (typeof v === "string" && v.trim() === "") || (typeof v === "number" && Number.isNaN(v));

export function missingStats(records: CostRecord[]) {
  const cells = records.length * REQUIRED_FIELDS.length;
  const byField: Partial<Record<CostField, number>> = {};
  let missing = 0;
  for (const r of records) {
    for (const f of REQUIRED_FIELDS) {
      if (isEmpty(r[f])) {
        missing++;
        byField[f] = (byField[f] ?? 0) + 1;
      }
    }
  }
  return { cells, missing, pct: cells === 0 ? 0 : (missing / cells) * 100, byField };
}

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(s: string): boolean {
  if (!ISO_DATE.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export interface StandardisationIssue {
  recordId: string;
  field: "unit" | "currency" | "date";
  value: string;
  message: string;
}

export function standardisationIssues(records: CostRecord[], settings: Settings): StandardisationIssue[] {
  const units = new Set(settings.allowedUnits.map((u) => u.trim()));
  const out: StandardisationIssue[] = [];
  for (const r of records) {
    if (r.unit && !units.has(r.unit.trim()))
      out.push({ recordId: r.id, field: "unit", value: r.unit, message: `"${r.unit}" is not in the agreed unit list` });
    if (r.currency && r.currency !== settings.baseCurrency)
      out.push({
        recordId: r.id,
        field: "currency",
        value: r.currency,
        message: `Currency ${r.currency} differs from base ${settings.baseCurrency}`,
      });
    if (r.date && !isValidIsoDate(r.date))
      out.push({ recordId: r.id, field: "date", value: r.date, message: `"${r.date}" is not a YYYY-MM-DD date` });
  }
  return out;
}

/** Draw n distinct records at random for the hand-check sample. */
export function drawSample<T extends { id: string }>(records: T[], n: number, rand: () => number = Math.random): string[] {
  const ids = records.map((r) => r.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids.slice(0, Math.min(n, ids.length));
}

/* ---------- CSV ---------- */

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const CSV_COLUMNS: CostField[] = [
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

export function recordsToCsv(records: CostRecord[], sourceCode: (id: string) => string = (id) => id): string {
  const lines = [CSV_COLUMNS.join(",")];
  for (const r of records)
    lines.push(CSV_COLUMNS.map((c) => csvCell(c === "sourceId" ? sourceCode(r.sourceId) : r[c])).join(","));
  return lines.join("\n");
}

const toNum = (s: string): number | null => {
  const t = s.replace(/[,\s£$€]/g, "");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

/**
 * Map CSV rows (with header) to cost records. Header names are matched case-insensitively;
 * `source` may be a register code (R-001) or id and is resolved via `resolveSource`.
 */
export function csvToRecords(
  text: string,
  resolveSource: (codeOrId: string) => string,
): { records: CostRecord[]; errors: string[] } {
  const rows = parseCsv(text);
  if (rows.length < 2) return { records: [], errors: ["The file needs a header row and at least one data row."] };
  const header = rows[0].map((h) => h.trim().toLowerCase().replace(/[^a-z]/g, ""));
  const aliases: Record<string, CostField> = {
    project: "project",
    element: "element",
    item: "item",
    description: "item",
    unit: "unit",
    quantity: "quantity",
    qty: "quantity",
    rate: "rate",
    currency: "currency",
    date: "date",
    location: "location",
    source: "sourceId",
    sourceid: "sourceId",
    register: "sourceId",
    classification: "classificationCode",
    classificationcode: "classificationCode",
    code: "classificationCode",
  };
  const map = header.map((h) => aliases[h]);
  const errors: string[] = [];
  if (!map.includes("item")) errors.push('No "item" column found.');
  const records: CostRecord[] = rows.slice(1).map((cells) => {
    const r: CostRecord = {
      id: uid(),
      project: "",
      element: "",
      item: "",
      unit: "",
      quantity: null,
      rate: null,
      currency: "",
      date: "",
      location: "",
      sourceId: "",
      classificationCode: "",
    };
    map.forEach((field, i) => {
      if (!field) return;
      const v = (cells[i] ?? "").trim();
      if (field === "quantity" || field === "rate") r[field] = toNum(v);
      else if (field === "sourceId") r.sourceId = v ? resolveSource(v) : "";
      else r[field] = v;
    });
    return r;
  });
  return { records, errors };
}

/* ---------- Stage 04: search ---------- */

export function searchRates(
  records: CostRecord[],
  q: { element: string; text: string; from: string; to: string },
): CostRecord[] {
  const el = norm(q.element);
  const tx = norm(q.text);
  return records
    .filter((r) => (el ? norm(r.element).includes(el) : true))
    .filter((r) => (tx ? norm(`${r.item} ${r.classificationCode} ${r.project}`).includes(tx) : true))
    .filter((r) => (q.from ? r.date >= q.from : true))
    .filter((r) => (q.to ? r.date <= q.to : true))
    .sort((a, b) => b.date.localeCompare(a.date));
}

/* ---------- Stage 05: forecasting ---------- */

export function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const YEAR_MS = 365.25 * 24 * 3600 * 1000;

/** Escalate a rate from one date to another at an annual percentage. */
export function escalate(rate: number, fromDate: string, toDate: string, annualPct: number): number {
  if (!isValidIsoDate(fromDate) || !isValidIsoDate(toDate) || !annualPct) return rate;
  const years = (Date.parse(toDate) - Date.parse(fromDate)) / YEAR_MS;
  return rate * Math.pow(1 + annualPct / 100, years);
}

const factor = (settings: Settings, loc: string) => settings.locationFactors[loc.trim()] ?? 1;

const usable = (r: CostRecord) =>
  r.quantity !== null && r.rate !== null && r.item.trim() !== "" && r.unit.trim() !== "" && isValidIsoDate(r.date);

export interface RateForecast {
  rate: number | null;
  basis: "item" | "element" | "none";
  samples: number;
}

/**
 * Forecast a unit rate from training records: median of comparable rates, each normalised to
 * location 1.00 and escalated to the target date, then re-applied at the target location.
 * Falls back from matching item+unit to element+unit.
 */
export function forecastRate(
  training: CostRecord[],
  target: Pick<CostRecord, "element" | "item" | "unit" | "date" | "location">,
  settings: Settings,
): RateForecast {
  const good = training.filter(usable);
  const normalised = (rs: CostRecord[]) =>
    rs.map((r) => escalate(r.rate! / factor(settings, r.location), r.date, target.date, settings.escalationRatePct));
  const byItem = good.filter((r) => norm(r.item) === norm(target.item) && norm(r.unit) === norm(target.unit));
  if (byItem.length) {
    return { rate: median(normalised(byItem))! * factor(settings, target.location), basis: "item", samples: byItem.length };
  }
  const byEl = good.filter((r) => norm(r.element) === norm(target.element) && norm(r.unit) === norm(target.unit));
  if (byEl.length) {
    return { rate: median(normalised(byEl))! * factor(settings, target.location), basis: "element", samples: byEl.length };
  }
  return { rate: null, basis: "none", samples: 0 };
}

export interface ElementError {
  element: string;
  actual: number;
  forecast: number;
  absError: number;
}

export interface ProjectBacktest {
  project: string;
  actual: number;
  modelForecast: number;
  baselineEstimate: number | null;
  modelErrorPct: number;
  baselineErrorPct: number | null;
  coveragePct: number; // share of actual cost the model could price
  elements: ElementError[];
}

export const pctError = (forecast: number, actual: number) => (actual === 0 ? 0 : (Math.abs(forecast - actual) / actual) * 100);

/**
 * Back-test the model on held-back projects. Training data excludes all held-back projects.
 * Rows the model cannot price are forecast at zero, so data gaps show up as error and are
 * reported through coverage rather than hidden.
 */
export function backtest(records: CostRecord[], heldBack: HeldBackProject[], settings: Settings): ProjectBacktest[] {
  const held = new Set(heldBack.map((h) => h.project));
  const training = records.filter((r) => !held.has(r.project));
  return heldBack.map((h) => {
    const rows = records.filter((r) => r.project === h.project && usable(r));
    const els = new Map<string, ElementError>();
    let actual = 0;
    let forecast = 0;
    let covered = 0;
    for (const r of rows) {
      const a = r.quantity! * r.rate!;
      const f = forecastRate(training, r, settings);
      const fv = f.rate === null ? 0 : r.quantity! * f.rate;
      actual += a;
      forecast += fv;
      if (f.rate !== null) covered += a;
      const e = els.get(r.element) ?? { element: r.element, actual: 0, forecast: 0, absError: 0 };
      e.actual += a;
      e.forecast += fv;
      e.absError = Math.abs(e.forecast - e.actual);
      els.set(r.element, e);
    }
    return {
      project: h.project,
      actual,
      modelForecast: forecast,
      baselineEstimate: h.baselineEstimate,
      modelErrorPct: pctError(forecast, actual),
      baselineErrorPct: h.baselineEstimate === null ? null : pctError(h.baselineEstimate, actual),
      coveragePct: actual === 0 ? 0 : (covered / actual) * 100,
      elements: [...els.values()].sort((a, b) => b.absError - a.absError),
    };
  });
}

export function summariseBacktest(results: ProjectBacktest[]) {
  const withBaseline = results.filter((r) => r.baselineErrorPct !== null && r.actual > 0);
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const modelMape = mean(withBaseline.map((r) => r.modelErrorPct));
  const baselineMape = mean(withBaseline.map((r) => r.baselineErrorPct!));
  return {
    projects: withBaseline.length,
    modelMape,
    baselineMape,
    beatsBaseline: modelMape !== null && baselineMape !== null && modelMape < baselineMape,
  };
}

/** Element-level feature importance: share of total absolute error each element contributes. */
export function errorContributions(results: ProjectBacktest[]) {
  const totals = new Map<string, number>();
  for (const r of results) for (const e of r.elements) totals.set(e.element, (totals.get(e.element) ?? 0) + e.absError);
  const sum = [...totals.values()].reduce((a, b) => a + b, 0);
  return [...totals.entries()]
    .map(([element, err]) => ({ element, share: sum === 0 ? 0 : (err / sum) * 100 }))
    .sort((a, b) => b.share - a.share);
}

/** Next-cycle trigger: drift outside tolerance on two consecutive estimates. */
export function driftTriggered(drift: { date: string; errorPct: number }[], tolerancePct: number): boolean {
  const s = [...drift].sort((a, b) => a.date.localeCompare(b.date));
  for (let i = 1; i < s.length; i++) if (s[i - 1].errorPct > tolerancePct && s[i].errorPct > tolerancePct) return true;
  return false;
}

export const money = (n: number | null | undefined, currency = "") =>
  n === null || n === undefined
    ? "—"
    : `${currency ? currency + " " : ""}${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

export const pct = (n: number | null | undefined, dp = 1) => (n === null || n === undefined ? "—" : `${n.toFixed(dp)}%`);

/** Best-effort conversion of common day-first dates (30/06/2023, 30-06-23, 2023/06/30) to ISO. */
export function toIsoDate(s: string): string | null {
  const t = s.trim();
  if (isValidIsoDate(t)) return t;
  let m = t.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/);
  let iso: string | null = null;
  if (m) iso = `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
  if (m) {
    const y = m[3].length === 2 ? `20${m[3]}` : m[3];
    iso = `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  return iso && isValidIsoDate(iso) ? iso : null;
}
