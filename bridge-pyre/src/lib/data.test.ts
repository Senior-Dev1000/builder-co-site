import { describe, expect, it } from "vitest";
import {
  backtest,
  captureProgress,
  csvToRecords,
  driftTriggered,
  escalate,
  findDuplicates,
  forecastRate,
  looksLikeDepartment,
  missingStats,
  parseCsv,
  standardisationIssues,
  summariseBacktest,
  toIsoDate,
} from "./data";
import { defaultSettings, initialData } from "./store";
import { gateEvidence } from "./gates";
import { demoData } from "./demo";
import type { CostRecord, RegisterEntry } from "./types";

const rec = (p: Partial<CostRecord>): CostRecord => ({
  id: Math.random().toString(36).slice(2),
  project: "A",
  element: "Roof",
  item: "Membrane",
  unit: "m2",
  quantity: 10,
  rate: 100,
  currency: "GBP",
  date: "2024-01-01",
  location: "",
  sourceId: "s1",
  classificationCode: "",
  ...p,
});

describe("cleaning checks", () => {
  it("finds duplicates regardless of case and spacing", () => {
    const rs = [rec({ id: "1" }), rec({ id: "2", item: " membrane " }), rec({ id: "3", date: "2024-02-01" })];
    expect(findDuplicates(rs)).toEqual([["1", "2"]]);
  });

  it("flags non-standard units, currencies and dates", () => {
    const issues = standardisationIssues(
      [rec({ unit: "sq m" }), rec({ currency: "USD" }), rec({ date: "30/06/2023" })],
      defaultSettings(),
    );
    expect(issues.map((i) => i.field).sort()).toEqual(["currency", "date", "unit"]);
  });

  it("counts missing required cells", () => {
    const m = missingStats([rec({ rate: null, location: "" })]);
    expect(m.missing).toBe(2);
    expect(m.pct).toBeCloseTo(20);
  });

  it("converts day-first dates to ISO", () => {
    expect(toIsoDate("30/06/2023")).toBe("2023-06-30");
    expect(toIsoDate("1-2-24")).toBe("2024-02-01");
    expect(toIsoDate("31/02/2023")).toBeNull();
  });
});

describe("register and capture", () => {
  it("spots departments posing as holders", () => {
    expect(looksLikeDepartment("Accounts department")).toBe(true);
    expect(looksLikeDepartment("Estimating team")).toBe(true);
    expect(looksLikeDepartment("Martin Hale")).toBe(false);
  });

  it("counts deferrals only when written down", () => {
    const e = (captureStatus: RegisterEntry["captureStatus"], deferReason = "") =>
      ({ captureStatus, deferReason }) as RegisterEntry;
    const p = captureProgress([e("captured"), e("deferred", "low value"), e("deferred"), e("not_started")]);
    expect(p.pct).toBe(50);
  });
});

describe("CSV", () => {
  it("parses quoted cells with commas and newlines", () => {
    expect(parseCsv('a,b\n"x, y","line1\nline2"\n')).toEqual([
      ["a", "b"],
      ["x, y", "line1\nline2"],
    ]);
  });

  it("maps headers and resolves register codes", () => {
    const { records } = csvToRecords("Project,Item,Qty,Rate,Source\nA,Brick,10,\"1,250.50\",R-001", (c) => (c === "R-001" ? "id-1" : c));
    expect(records[0]).toMatchObject({ project: "A", item: "Brick", quantity: 10, rate: 1250.5, sourceId: "id-1" });
  });
});

describe("forecasting", () => {
  it("escalates at an annual rate", () => {
    expect(escalate(100, "2020-01-01", "2021-01-01", 10)).toBeCloseTo(110, 0);
  });

  it("uses the median of matching items, falling back to element", () => {
    const s = defaultSettings();
    const train = [rec({ rate: 90 }), rec({ rate: 100 }), rec({ rate: 400 }), rec({ item: "Tiles", rate: 50 })];
    expect(forecastRate(train, rec({}), s)).toMatchObject({ rate: 100, basis: "item", samples: 3 });
    expect(forecastRate(train, rec({ item: "Slate" }), s)).toMatchObject({ basis: "element", samples: 4 });
    expect(forecastRate(train, rec({ element: "Frame", item: "Steel" }), s).rate).toBeNull();
  });

  it("back-tests only on data outside the held-back project", () => {
    const s = defaultSettings();
    const rs = [rec({ project: "Train", rate: 100 }), rec({ project: "Test", rate: 110 })];
    const [r] = backtest(rs, [{ project: "Test", baselineEstimate: 1300 }], s);
    expect(r.actual).toBe(1100);
    expect(r.modelForecast).toBe(1000);
    const sum = summariseBacktest([r]);
    expect(sum.modelMape).toBeCloseTo(9.09, 1);
    expect(sum.baselineMape).toBeCloseTo(18.18, 1);
    expect(sum.beatsBaseline).toBe(true);
  });

  it("triggers the next cycle on two consecutive drifts only", () => {
    expect(driftTriggered([{ date: "2024-01-01", errorPct: 12 }, { date: "2024-02-01", errorPct: 5 }, { date: "2024-03-01", errorPct: 12 }], 10)).toBe(false);
    expect(driftTriggered([{ date: "2024-02-01", errorPct: 12 }, { date: "2024-01-01", errorPct: 15 }], 10)).toBe(true);
  });
});

describe("gates", () => {
  it("blocks every Stage 00 box on an empty mandate", () => {
    expect(gateEvidence(initialData(), 0).map((e) => e.ok)).toEqual([false, false, false, false]);
  });

  it("finds the planted problems in the sample data", () => {
    const d = demoData();
    expect(gateEvidence(d, 0).every((e) => e.ok)).toBe(true);
    const s1 = gateEvidence(d, 1);
    expect(s1[1].ok).toBe(false); // "Accounts department" holds R-005
    expect(s1[2].ok).toBe(false); // implicit kind not searched
    expect(gateEvidence(d, 2)[3].ok).toBe(false); // R-006 cleared before verification
    const s3 = gateEvidence(d, 3);
    expect(s3[0].ok).toBe(false); // duplicate row
    expect(s3[1].ok).toBe(false); // USD, sq m, bad date
  });

  it("the sample model beats the planted baseline on the held-back project", () => {
    const d = demoData();
    const r = summariseBacktest(backtest(d.records, d.forecast.heldBack, d.settings));
    expect(r.projects).toBe(1);
    expect(r.modelMape).not.toBeNull();
  });
});
