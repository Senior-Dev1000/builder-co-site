import type { Permission, RoleId, SourceKind, StageId } from "./framework";

export type CaptureStatus = "not_started" | "in_progress" | "captured" | "verified" | "deferred";

export interface RegisterEntry {
  id: string;
  code: string; // R-001
  project: string;
  kind: SourceKind;
  what: string;
  where: string;
  holder: string; // a person, not a department
  volume: string;
  condition: string;
  atRisk: boolean;
  riskNote: string;
  captureStatus: CaptureStatus;
  captureRef: string; // file or folder holding the raw capture
  deferReason: string;
  transcribed: boolean; // tacit sources only
  sourceCleared: boolean; // original deleted / retired
  notes: string;
  createdAt: string;
}

export interface CostRecord {
  id: string;
  project: string;
  element: string;
  item: string;
  unit: string;
  quantity: number | null;
  rate: number | null;
  currency: string;
  date: string; // ISO yyyy-mm-dd
  location: string;
  sourceId: string; // RegisterEntry.id
  classificationCode: string;
}

export type CostField = Exclude<keyof CostRecord, "id">;

export interface ChangeEntry {
  id: string;
  recordId: string;
  field: string;
  from: string;
  to: string;
  reason: string;
  by: string;
  at: string;
}

export interface SampleCheck {
  recordIds: string[];
  drawnAt: string;
  rowResults: Record<string, "ok" | "query">;
  validator: string;
  result: "pass" | "fail" | null;
  notes: string;
  signedAt: string;
}

export interface AuditEvent {
  id: string;
  at: string;
  actor: string;
  role: RoleId;
  action: string;
  detail: string;
}

export interface Person {
  name: string;
  hoursPerWeek: number;
}

export interface Mandate {
  firm: string;
  pilotProject: string;
  started: string;
  steward: Person;
  sponsor: string;
  validator: string;
  documentOfficer: string;
  analyst: string;
  costDataDefinition: string;
  accessSignedBy: string;
  accessSignedAt: string;
}

export interface Settings {
  classification: string;
  baseCurrency: string;
  allowedUnits: string[];
  escalationIndex: string;
  escalationBaseDate: string;
  escalationRatePct: number; // annual
  locationFactors: Record<string, number>;
  captureThresholdPct: number;
  sampleSize: number;
  missingThresholdPct: number;
  driftTolerancePct: number;
  thresholdEvidence: string;
}

export interface Governance {
  rolePermissions: Record<RoleId, Permission[]>;
  auditReviewer: string;
  auditReviewedAt: string;
  rulebook: string;
  rulebookIssuedAt: string;
  shadowCopiesRetired: boolean;
  findabilityTests: { at: string; seconds: number; query: string }[];
}

export interface HeldBackProject {
  project: string;
  baselineEstimate: number | null; // what the estimators forecast at tender
}

export interface DriftEntry {
  id: string;
  date: string;
  project: string;
  errorPct: number;
  note: string;
}

export interface ForecastState {
  heldBack: HeldBackProject[];
  estimatorSignOff: { name: string; at: string }[];
  driftOwner: string;
  reviewSchedule: string;
  drift: DriftEntry[];
  featureNotes: string;
}

export interface Cycle {
  number: number;
  startedAt: string;
  gates: Record<StageId, boolean[]>;
  closedAt?: string;
  trigger?: string;
}

export interface Actor {
  name: string;
  role: RoleId;
}

export interface KindSearch {
  searched: boolean;
  note: string;
}
