// App state. Persisted to localStorage so it works offline with no backend.
// See supabase/schema.sql for the same model as database tables.
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_ROLE_PERMISSIONS, STAGE_IDS, STAGES, type Permission, type SourceKind, type StageId } from "./framework";
import { nextRegisterCode, nowIso, today, uid } from "./data";
import type {
  Actor,
  AuditEvent,
  ChangeEntry,
  CostRecord,
  Cycle,
  DriftEntry,
  ForecastState,
  Governance,
  KindSearch,
  Mandate,
  RegisterEntry,
  SampleCheck,
  Settings,
} from "./types";

const emptyGates = (): Record<StageId, boolean[]> =>
  Object.fromEntries(STAGE_IDS.map((id) => [id, STAGES[id].gates.map(() => false)])) as Record<StageId, boolean[]>;

export const defaultMandate = (): Mandate => ({
  firm: "",
  pilotProject: "",
  started: today(),
  steward: { name: "", hoursPerWeek: 0 },
  sponsor: "",
  validator: "",
  documentOfficer: "",
  analyst: "",
  costDataDefinition: "",
  accessSignedBy: "",
  accessSignedAt: "",
});

export const defaultSettings = (): Settings => ({
  classification: "Elemental",
  baseCurrency: "GBP",
  allowedUnits: ["m", "m2", "m3", "t", "kg", "nr", "item", "hr", "day", "sum"],
  escalationIndex: "",
  escalationBaseDate: today(),
  escalationRatePct: 0,
  locationFactors: {},
  captureThresholdPct: 90,
  sampleSize: 30,
  missingThresholdPct: 5,
  driftTolerancePct: 10,
  thresholdEvidence: "",
});

const defaultGovernance = (): Governance => ({
  rolePermissions: structuredClone(DEFAULT_ROLE_PERMISSIONS),
  auditReviewer: "",
  auditReviewedAt: "",
  rulebook: "",
  rulebookIssuedAt: "",
  shadowCopiesRetired: false,
  findabilityTests: [],
});

const defaultForecast = (): ForecastState => ({
  heldBack: [],
  estimatorSignOff: [],
  driftOwner: "",
  reviewSchedule: "",
  drift: [],
  featureNotes: "",
});

const defaultKinds = (): Record<SourceKind, KindSearch> => ({
  tacit: { searched: false, note: "" },
  analogue: { searched: false, note: "" },
  fragmented: { searched: false, note: "" },
  implicit: { searched: false, note: "" },
});

export interface Data {
  actor: Actor;
  mandate: Mandate;
  settings: Settings;
  kinds: Record<SourceKind, KindSearch>;
  register: RegisterEntry[];
  records: CostRecord[];
  changes: ChangeEntry[];
  sample: SampleCheck | null;
  governance: Governance;
  forecast: ForecastState;
  audit: AuditEvent[];
  cycle: Cycle;
  pastCycles: Cycle[];
}

export const initialData = (): Data => ({
  actor: { name: "", role: "steward" },
  mandate: defaultMandate(),
  settings: defaultSettings(),
  kinds: defaultKinds(),
  register: [],
  records: [],
  changes: [],
  sample: null,
  governance: defaultGovernance(),
  forecast: defaultForecast(),
  audit: [],
  cycle: { number: 1, startedAt: nowIso(), gates: emptyGates() },
  pastCycles: [],
});

interface Actions {
  can: (p: Permission) => boolean;
  log: (action: string, detail?: string) => void;
  setActor: (a: Partial<Actor>) => void;
  updateMandate: (m: Partial<Mandate>) => void;
  updateSettings: (s: Partial<Settings>) => void;
  setKind: (k: SourceKind, v: Partial<KindSearch>) => void;
  addEntry: (e: Omit<RegisterEntry, "id" | "code" | "createdAt">) => void;
  updateEntry: (id: string, e: Partial<RegisterEntry>) => void;
  removeEntry: (id: string) => void;
  addRecords: (rs: CostRecord[], how: string) => void;
  editRecord: (id: string, field: keyof CostRecord, value: CostRecord[keyof CostRecord], reason: string) => void;
  removeRecords: (ids: string[], reason: string) => void;
  setSample: (s: SampleCheck | null) => void;
  updateGovernance: (g: Partial<Governance>) => void;
  updateForecast: (f: Partial<ForecastState>) => void;
  addDrift: (d: Omit<DriftEntry, "id">) => void;
  setGate: (stage: StageId, index: number, value: boolean) => void;
  startNextCycle: (trigger: string) => void;
  replaceAll: (d: Data) => void;
  reset: () => void;
}

export type Store = Data & Actions;

const actorLabel = (a: Actor) => a.name || "Unnamed user";

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...initialData(),

      can: (p) => get().governance.rolePermissions[get().actor.role]?.includes(p) ?? false,

      log: (action, detail = "") =>
        set((s) => ({
          audit: [
            { id: uid(), at: nowIso(), actor: actorLabel(s.actor), role: s.actor.role, action, detail },
            ...s.audit,
          ].slice(0, 2000),
        })),

      setActor: (a) => {
        set((s) => ({ actor: { ...s.actor, ...a } }));
        get().log("Switched user", `${actorLabel(get().actor)} as ${get().actor.role}`);
      },

      updateMandate: (m) => {
        set((s) => ({ mandate: { ...s.mandate, ...m, steward: { ...s.mandate.steward, ...(m.steward ?? {}) } } }));
        get().log("Edited mandate", Object.keys(m).join(", "));
      },

      updateSettings: (st) => {
        set((s) => ({ settings: { ...s.settings, ...st } }));
        get().log("Edited settings", Object.keys(st).join(", "));
      },

      setKind: (k, v) => {
        set((s) => ({ kinds: { ...s.kinds, [k]: { ...s.kinds[k], ...v } } }));
        get().log("Updated search of kind", k);
      },

      addEntry: (e) => {
        const entry: RegisterEntry = { ...e, id: uid(), code: nextRegisterCode(get().register), createdAt: nowIso() };
        set((s) => ({ register: [...s.register, entry] }));
        get().log("Added register entry", `${entry.code} ${entry.what}`);
      },

      updateEntry: (id, e) => {
        const before = get().register.find((r) => r.id === id);
        set((s) => ({ register: s.register.map((r) => (r.id === id ? { ...r, ...e } : r)) }));
        get().log("Updated register entry", `${before?.code ?? id}: ${Object.keys(e).join(", ")}`);
      },

      removeEntry: (id) => {
        const before = get().register.find((r) => r.id === id);
        set((s) => ({ register: s.register.filter((r) => r.id !== id) }));
        get().log("Removed register entry", before?.code ?? id);
      },

      addRecords: (rs, how) => {
        set((s) => ({ records: [...s.records, ...rs] }));
        get().log("Added cost records", `${rs.length} via ${how}`);
      },

      // No silent corrections: every edit is written to the change log with a reason.
      editRecord: (id, field, value, reason) => {
        const r = get().records.find((x) => x.id === id);
        if (!r || r[field] === value) return;
        const change: ChangeEntry = {
          id: uid(),
          recordId: id,
          field: String(field),
          from: String(r[field] ?? ""),
          to: String(value ?? ""),
          reason,
          by: actorLabel(get().actor),
          at: nowIso(),
        };
        set((s) => ({
          records: s.records.map((x) => (x.id === id ? { ...x, [field]: value } : x)),
          changes: [change, ...s.changes],
        }));
        get().log("Edited cost record", `${String(field)}: "${change.from}" → "${change.to}" (${reason})`);
      },

      removeRecords: (ids, reason) => {
        const idSet = new Set(ids);
        const removed = get().records.filter((r) => idSet.has(r.id));
        const by = actorLabel(get().actor);
        const at = nowIso();
        set((s) => ({
          records: s.records.filter((r) => !idSet.has(r.id)),
          changes: [
            ...removed.map((r) => ({
              id: uid(),
              recordId: r.id,
              field: "(row removed)",
              from: `${r.project} / ${r.element} / ${r.item} @ ${r.rate ?? ""}`,
              to: "",
              reason,
              by,
              at,
            })),
            ...s.changes,
          ],
        }));
        get().log("Removed cost records", `${removed.length} (${reason})`);
      },

      setSample: (sm) => {
        set({ sample: sm });
        get().log("Updated Stage 03 sample", sm?.result ? `result: ${sm.result}` : sm ? "sample drawn" : "cleared");
      },

      updateGovernance: (g) => {
        set((s) => ({ governance: { ...s.governance, ...g } }));
        get().log("Updated governance", Object.keys(g).join(", "));
      },

      updateForecast: (f) => {
        set((s) => ({ forecast: { ...s.forecast, ...f } }));
        get().log("Updated forecast", Object.keys(f).join(", "));
      },

      addDrift: (d) => {
        set((s) => ({ forecast: { ...s.forecast, drift: [...s.forecast.drift, { ...d, id: uid() }] } }));
        get().log("Logged forecast accuracy", `${d.project}: ${d.errorPct}%`);
      },

      setGate: (stage, index, value) => {
        set((s) => {
          const gates = { ...s.cycle.gates, [stage]: s.cycle.gates[stage].map((g, i) => (i === index ? value : g)) };
          return { cycle: { ...s.cycle, gates } };
        });
        get().log(value ? "Ticked gate" : "Unticked gate", `Stage ${STAGES[stage].code}: ${STAGES[stage].gates[index]}`);
      },

      // Stage 05 loops back into Stage 01: keep Stage 00 and all data, reopen gates 01–05.
      startNextCycle: (trigger) => {
        set((s) => {
          const closed: Cycle = { ...s.cycle, closedAt: nowIso(), trigger };
          const gates = emptyGates();
          gates[0] = [...s.cycle.gates[0]];
          return {
            pastCycles: [...s.pastCycles, closed],
            cycle: { number: s.cycle.number + 1, startedAt: nowIso(), gates },
            sample: null,
            forecast: { ...s.forecast, estimatorSignOff: [] },
          };
        });
        get().log("Started next cycle", trigger);
      },

      replaceAll: (d) => set({ ...initialData(), ...d }),
      reset: () => set(initialData()),
    }),
    { name: "bridge-pyre", version: 1 },
  ),
);

/** Is every box ticked for this stage in the current cycle? */
export const stageComplete = (cycle: Cycle, id: StageId) => cycle.gates[id].every(Boolean);

/** A stage is open once every earlier stage's gate is complete. */
export const stageUnlocked = (cycle: Cycle, id: StageId) => STAGE_IDS.filter((s) => s < id).every((s) => stageComplete(cycle, s));

export const currentStage = (cycle: Cycle): StageId => STAGE_IDS.find((s) => !stageComplete(cycle, s)) ?? 5;

export const pickData = (s: Store): Data => ({
  actor: s.actor,
  mandate: s.mandate,
  settings: s.settings,
  kinds: s.kinds,
  register: s.register,
  records: s.records,
  changes: s.changes,
  sample: s.sample,
  governance: s.governance,
  forecast: s.forecast,
  audit: s.audit,
  cycle: s.cycle,
  pastCycles: s.pastCycles,
});
