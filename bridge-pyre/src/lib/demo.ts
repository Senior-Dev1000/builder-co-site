// Sample data for trying the app. Deliberately includes a few problems for Stage 03 to catch:
// a duplicate row, a USD rate, a non-standard unit, a badly formatted date and a missing rate.
import { initialData, type Data } from "./store";
import type { CostRecord, RegisterEntry } from "./types";

let seed = 42;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const entry = (i: number, e: Partial<RegisterEntry>): RegisterEntry => ({
  id: `demo-src-${i}`,
  code: `R-${String(i).padStart(3, "0")}`,
  project: "Riverside Primary School",
  kind: "analogue",
  what: "",
  where: "",
  holder: "",
  volume: "",
  condition: "Good",
  atRisk: false,
  riskNote: "",
  captureStatus: "not_started",
  captureRef: "",
  deferReason: "",
  transcribed: false,
  sourceCleared: false,
  notes: "",
  createdAt: "2026-06-02T09:00:00.000Z",
  ...e,
});

const PROJECTS = [
  { name: "Riverside Primary School", date: "2022-09-30", location: "Leeds", scale: 1.0 },
  { name: "Canal Street Offices", date: "2021-03-31", location: "Manchester", scale: 1.3 },
  { name: "Hillside Care Home", date: "2023-06-30", location: "Leeds", scale: 0.8 },
  { name: "Northgate Retail Unit", date: "2020-11-30", location: "York", scale: 0.6 },
  { name: "Mill Lane Housing (24 units)", date: "2024-02-29", location: "Leeds", scale: 1.1 },
];

const ITEMS = [
  { element: "Substructure", item: "Excavate to reduce levels", unit: "m3", qty: 900, rate: 14 },
  { element: "Substructure", item: "Reinforced concrete strip foundation", unit: "m3", qty: 180, rate: 210 },
  { element: "Frame", item: "Structural steel frame", unit: "t", qty: 85, rate: 2900 },
  { element: "Upper floors", item: "Precast concrete floor planks", unit: "m2", qty: 1400, rate: 78 },
  { element: "Roof", item: "Single-ply membrane roof", unit: "m2", qty: 1200, rate: 96 },
  { element: "External walls", item: "Facing brick cavity wall", unit: "m2", qty: 1600, rate: 165 },
  { element: "Windows and doors", item: "Aluminium windows", unit: "m2", qty: 320, rate: 540 },
  { element: "Internal walls", item: "Metal stud partition", unit: "m2", qty: 2100, rate: 58 },
  { element: "Finishes", item: "Vinyl floor finish", unit: "m2", qty: 2600, rate: 38 },
  { element: "Services", item: "Mechanical and electrical installation", unit: "sum", qty: 1, rate: 1250000 },
];

function buildRecords(): CostRecord[] {
  const out: CostRecord[] = [];
  let n = 0;
  const sourceFor = (p: string) =>
    ({
      "Riverside Primary School": "demo-src-2",
      "Canal Street Offices": "demo-src-4",
      "Hillside Care Home": "demo-src-3",
      "Northgate Retail Unit": "demo-src-6",
      "Mill Lane Housing (24 units)": "demo-src-7",
    })[p] ?? "demo-src-2";
  const yearFactor = (d: string) => Math.pow(1.045, parseInt(d.slice(0, 4), 10) - 2020);
  const locFactor: Record<string, number> = { Leeds: 1.0, Manchester: 1.06, York: 0.97 };
  for (const p of PROJECTS) {
    for (const it of ITEMS) {
      const noise = 0.88 + rand() * 0.24;
      out.push({
        id: `demo-rec-${++n}`,
        project: p.name,
        element: it.element,
        item: it.item,
        unit: it.unit,
        quantity: Math.round(it.qty * p.scale),
        rate: Math.round(it.rate * yearFactor(p.date) * locFactor[p.location] * noise * 100) / 100,
        currency: "GBP",
        date: p.date,
        location: p.location,
        sourceId: sourceFor(p.name),
        classificationCode: "",
      });
    }
  }
  // Problems for Stage 03 to find.
  out.push({ ...out[2], id: `demo-rec-${++n}` }); // duplicate
  out[12] = { ...out[12], currency: "USD", rate: 3900 };
  out[23] = { ...out[23], unit: "sq m" };
  out[31] = { ...out[31], date: "30/06/2023" };
  out[45] = { ...out[45], rate: null };
  return out;
}

export function demoData(): Data {
  seed = 42;
  const base = initialData();
  return {
    ...base,
    actor: { name: "Sam Okafor", role: "steward" },
    mandate: {
      firm: "Harlow & Reed Construction",
      pilotProject: "Riverside Primary School",
      started: "2026-06-01",
      steward: { name: "Sam Okafor", hoursPerWeek: 12 },
      sponsor: "Dana Whitfield (Cost Director)",
      validator: "Priya Nair (Senior QS)",
      documentOfficer: "Leo Grant",
      analyst: "",
      costDataDefinition:
        "Cost data is any record of what we priced, tendered, paid or agreed for work on our projects: rates, quantities, " +
        "lump sums, day-work, variations and final account figures, with the date, location and project they belong to. " +
        "It includes estimators' remembered rates and adjustments. It excludes overheads and head-office running costs.",
      accessSignedBy: "Dana Whitfield",
      accessSignedAt: "2026-06-05",
    },
    settings: {
      ...base.settings,
      baseCurrency: "GBP",
      escalationIndex: "BCIS All-in TPI",
      escalationBaseDate: "2026-06-01",
      escalationRatePct: 4.5,
      locationFactors: { Leeds: 1.0, Manchester: 1.06, York: 0.97 },
    },
    kinds: {
      tacit: { searched: true, note: "Two senior estimators interviewed." },
      analogue: { searched: true, note: "Basement archive and site cabins." },
      fragmented: { searched: true, note: "Shared drive, three laptops, WhatsApp groups." },
      implicit: { searched: false, note: "" },
    },
    register: [
      entry(1, {
        kind: "tacit",
        what: "Ground-condition adjustments to substructure rates",
        where: "Head of estimating",
        holder: "Martin Hale",
        volume: "~2 hours interview",
        atRisk: true,
        riskNote: "Retiring in March",
        captureStatus: "captured",
        captureRef: "capture/R-001-hale-interview.docx",
        transcribed: true,
      }),
      entry(2, {
        kind: "analogue",
        what: "Priced bills of quantities",
        where: "Basement archive, box 14",
        holder: "Leo Grant",
        volume: "3 lever-arch files",
        condition: "Some water damage",
        atRisk: true,
        riskNote: "Damp store",
        captureStatus: "verified",
        captureRef: "capture/R-002-bq-scan.pdf",
      }),
      entry(3, {
        project: "Hillside Care Home",
        kind: "fragmented",
        what: "Estimator's personal rate spreadsheet",
        where: "Laptop",
        holder: "Aisha Khan",
        volume: "1 workbook, 14 sheets",
        captureStatus: "captured",
        captureRef: "capture/R-003-khan-rates.xlsx",
      }),
      entry(4, {
        project: "Canal Street Offices",
        kind: "analogue",
        what: "Final account and valuations",
        where: "Records room",
        holder: "Leo Grant",
        volume: "2 boxes",
        captureStatus: "captured",
        captureRef: "capture/R-004-final-account.pdf",
      }),
      entry(5, {
        kind: "implicit",
        what: "Variation orders and correspondence",
        where: "Project email folder",
        holder: "Accounts department",
        volume: "~400 emails",
        captureStatus: "in_progress",
      }),
      entry(6, {
        project: "Northgate Retail Unit",
        kind: "fragmented",
        what: "Site WhatsApp group with day-work prices",
        where: "Phone",
        holder: "Tom Barker",
        volume: "2 years of messages",
        atRisk: true,
        riskNote: "Left the firm; phone returned",
        captureStatus: "captured",
        captureRef: "capture/R-006-whatsapp-export.txt",
        sourceCleared: true,
      }),
      entry(7, {
        project: "Mill Lane Housing (24 units)",
        kind: "fragmented",
        what: "Tender pricing workbook",
        where: "Shared drive /Tenders/2023",
        holder: "Aisha Khan",
        volume: "1 workbook",
        captureStatus: "verified",
        captureRef: "capture/R-007-tender.xlsx",
      }),
      entry(8, {
        kind: "analogue",
        what: "Site diaries",
        where: "Site cabin, then archive",
        holder: "Leo Grant",
        volume: "6 notebooks",
        captureStatus: "deferred",
        deferReason: "Low cost content; revisit in cycle two.",
      }),
    ],
    records: buildRecords(),
    forecast: {
      ...base.forecast,
      heldBack: [{ project: "Mill Lane Housing (24 units)", baselineEstimate: 2780000 }],
    },
  };
}
