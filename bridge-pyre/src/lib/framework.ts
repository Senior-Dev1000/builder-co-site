// Static content of the Bridge Pyre method: stages, gates, source kinds, roles, glossary.
// Wording follows the framework document so the app and the printed method agree.

export type StageId = 0 | 1 | 2 | 3 | 4 | 5;
export const STAGE_IDS: StageId[] = [0, 1, 2, 3, 4, 5];

export interface StageDef {
  id: StageId;
  code: string;
  name: string;
  question: string;
  subtitle: string;
  owner: string;
  time: string;
  actions: string[];
  watchOut: string;
  gates: string[];
  output: string;
  toolPath: string;
  toolLabel: string;
}

export const STAGES: StageDef[] = [
  {
    id: 0,
    code: "00",
    name: "Get ready",
    question: "Are we set up to start?",
    subtitle: "Readiness and mandate",
    owner: "Managing or cost director",
    time: "1 week",
    actions: [
      "Appoint one Data Steward, with hours actually set aside.",
      "Pick one finished project to start on. Not the archive.",
      "Write down what counts as cost data here. One page.",
      "Get written access to archives, servers and senior staff.",
    ],
    watchOut: "A steward with no protected time. This is what stalls first cycles.",
    gates: [
      "Steward named, with hours set aside",
      "One pilot project chosen",
      "Access to records and staff time signed off",
      "Definition of cost data written down",
    ],
    output: "Signed mandate and a named Data Steward",
    toolPath: "/setup",
    toolLabel: "Mandate",
  },
  {
    id: 1,
    code: "01",
    name: "Find it",
    question: "What cost data do we have, and where is it?",
    subtitle: "Identification and inventory",
    owner: "Data Steward and cost manager",
    time: "1–2 weeks",
    actions: [
      "Search all four kinds in turn: people, paper, files, documents.",
      "Log every source in one register: what, where, who holds it, how much, what condition.",
      "Flag what is at risk — a retiring estimator, a damp store, a departed colleague's laptop.",
    ],
    watchOut: "Logging only what is easy to reach. The value is usually in the awkward material.",
    gates: [
      "Every pilot project has a register entry",
      "Every entry names a person, not a department",
      "All four kinds searched, including any that came back empty",
      "At-risk sources flagged for priority",
    ],
    output: "Informal Data Inventory Register",
    toolPath: "/register",
    toolLabel: "Register",
  },
  {
    id: 2,
    code: "02",
    name: "Capture it",
    question: "How do we get it into a computer?",
    subtitle: "Capture and digitisation",
    owner: "Document officer and junior cost staff",
    time: "3–6 weeks",
    actions: [
      "Scan paper and run OCR. Keep scan and text together so the reading can be checked.",
      "Interview senior staff with a fixed question set, so answers can be compared.",
      "Export chats and email; run text extraction for items, quantities, rates, dates.",
    ],
    watchOut: "Clearing a source before its capture is verified. Never delete first.",
    gates: [
      "90% of entries captured, or deferred in writing",
      "Every record traces back to its register entry",
      "Interviews transcribed, not just filed",
      "Nothing deleted before verification",
    ],
    output: "Raw capture set, one file per entry",
    toolPath: "/capture",
    toolLabel: "Capture",
  },
  {
    id: 3,
    code: "03",
    name: "Clean it",
    question: "Is it consistent enough to compare?",
    subtitle: "Structuring and cleaning",
    owner: "Data Steward and cost analyst",
    time: "2–4 weeks",
    actions: [
      "Map everything to one template: project, element, item, unit, quantity, rate, date, location, source.",
      "Remove duplicates. Where rates conflict, pick one and record why.",
      "Standardise units, currency and dates. State your escalation basis.",
      "Turn free text into consistent item labels.",
    ],
    watchOut: "Silent corrections. Every change must trace back to the original.",
    gates: [
      "No duplicate item rows",
      "Units, currency and dates standardised throughout",
      "Missing values under your agreed threshold",
      "A 30-row sample checked by hand and passed by a senior QS",
    ],
    output: "Cleaned master dataset",
    toolPath: "/dataset",
    toolLabel: "Dataset",
  },
  {
    id: 4,
    code: "04",
    name: "Store it",
    question: "Can the right people find it, and trust it?",
    subtitle: "Labelling, governance and storage",
    owner: "Data Steward and IT",
    time: "2–3 weeks",
    actions: [
      "Label records against the classification your firm already uses.",
      "Load into one searchable place. Retire the copies on personal drives.",
      "Set access by role, and switch on the audit trail.",
      "Write a one-page rulebook so new records arrive clean.",
    ],
    watchOut:
      "Leaving shadow copies alive. Two versions of the truth beats one messy version only in the wrong direction.",
    gates: [
      "A rate is findable by element and date in under two minutes",
      "Access set by role, not by person",
      "Audit log on, and someone reviews it",
      "Rulebook issued to project teams",
    ],
    output: "Governed cost data repository",
    toolPath: "/repository",
    toolLabel: "Repository",
  },
  {
    id: 5,
    code: "05",
    name: "Use it",
    question: "Does it forecast better than what we do now?",
    subtitle: "Forecasting model deployment",
    owner: "Analyst or vendor; cost director signs off",
    time: "4–8 weeks",
    actions: [
      "Train on completed projects, holding some back for testing.",
      "Benchmark against your own recent accuracy, not a textbook figure.",
      "Put the forecast inside the workflow estimators already use.",
      "Watch for drift, and agree now who acts when it appears.",
    ],
    watchOut: "Judging the model against anything other than your current baseline.",
    gates: [
      "Beats your baseline on the held-back projects",
      "Estimators have signed off on using it",
      "Drift monitoring and review schedule agreed",
      "Feature importance read and fed back to Stage 01",
    ],
    output: "Deployed model and an accuracy report",
    toolPath: "/forecast",
    toolLabel: "Forecast",
  },
];

export type SourceKind = "tacit" | "analogue" | "fragmented" | "implicit";

export const SOURCE_KINDS: {
  id: SourceKind;
  label: string;
  where: string;
  description: string;
  capturedBy: string;
}[] = [
  {
    id: "tacit",
    label: "Tacit",
    where: "In people's heads",
    description:
      "Judgement built up over years and never written down — the estimator who knows which ground always adds to substructure cost.",
    capturedBy: "Structured interview",
  },
  {
    id: "analogue",
    label: "Analogue",
    where: "On paper",
    description:
      "Site diaries, archived bills of quantities, printed contracts, marked-up drawings, day-work sheets.",
    capturedBy: "Scanning and OCR",
  },
  {
    id: "fragmented",
    label: "Fragmented digital",
    where: "Scattered across files and chats",
    description:
      "Already digital, but nobody can find it: isolated spreadsheets, chat threads, personal email, individual drives.",
    capturedBy: "Export and consolidation",
  },
  {
    id: "implicit",
    label: "Implicit",
    where: "Buried inside documents",
    description:
      "Cost information inside documents written for another purpose — contracts, variation orders, valuations, correspondence.",
    capturedBy: "Text extraction",
  },
];

export type RoleId = "steward" | "sponsor" | "validator" | "document_officer" | "analyst" | "estimator";

export const ROLES: { id: RoleId; label: string; need: string; description: string }[] = [
  {
    id: "steward",
    label: "Data Steward",
    need: "Essential",
    description: "Runs the work and owns the register, dataset and repository. One named person with hours set aside.",
  },
  {
    id: "sponsor",
    label: "Sponsor",
    need: "Essential",
    description:
      "A director who can grant access to archives and people's time, and who sees the accuracy comparison at Stage 05.",
  },
  {
    id: "validator",
    label: "Cost validator",
    need: "Essential",
    description: "Experienced practitioner who checks the cleaned data is believable. Signs off the Stage 03 sample. Not the Steward.",
  },
  {
    id: "document_officer",
    label: "Document officer",
    need: "Helpful",
    description: "Does the volume scanning, exporting and filing at Stage 02. Often the difference between six weeks and six months.",
  },
  {
    id: "analyst",
    label: "Analyst or vendor",
    need: "From Stage 05",
    description: "Builds, tests and monitors the model. Can be external — but the benchmark is signed off internally.",
  },
  {
    id: "estimator",
    label: "Estimator",
    need: "Reader",
    description: "Uses the repository and forecast day to day. Signs off on using the model at Stage 05.",
  },
];

// Permissions are set by role, never by person (Stage 04 gate).
export type Permission =
  | "edit_mandate"
  | "edit_register"
  | "edit_capture"
  | "edit_dataset"
  | "sign_sample"
  | "edit_governance"
  | "review_audit"
  | "edit_forecast"
  | "sign_model"
  | "tick_gates"
  | "view";

export const PERMISSIONS: { id: Permission; label: string }[] = [
  { id: "view", label: "View repository and forecasts" },
  { id: "edit_mandate", label: "Edit the Stage 00 mandate" },
  { id: "edit_register", label: "Edit the source register" },
  { id: "edit_capture", label: "Record capture progress" },
  { id: "edit_dataset", label: "Edit the cost dataset" },
  { id: "sign_sample", label: "Sign off the Stage 03 sample" },
  { id: "edit_governance", label: "Edit rulebook and settings" },
  { id: "review_audit", label: "Review the audit log" },
  { id: "edit_forecast", label: "Run and edit forecasts" },
  { id: "sign_model", label: "Sign off the model for use" },
  { id: "tick_gates", label: "Tick stage gates" },
];

export const DEFAULT_ROLE_PERMISSIONS: Record<RoleId, Permission[]> = {
  steward: ["view", "edit_mandate", "edit_register", "edit_capture", "edit_dataset", "edit_governance", "tick_gates"],
  sponsor: ["view", "edit_mandate", "review_audit", "sign_model", "tick_gates"],
  validator: ["view", "sign_sample", "review_audit"],
  document_officer: ["view", "edit_register", "edit_capture"],
  analyst: ["view", "edit_forecast", "edit_dataset"],
  estimator: ["view", "sign_model"],
};

export const CLASSIFICATIONS = ["Elemental", "NRM", "CESMM", "BEME", "MasterFormat", "In-house"];

export const GLOSSARY: { term: string; meaning: string }[] = [
  { term: "Audit trail", meaning: "Automatic log of who viewed or changed a record, and when." },
  { term: "Baseline", meaning: "How accurate your estimating is now. Stage 05 is judged against this alone." },
  { term: "Data Steward", meaning: "The one person accountable for register, dataset and repository." },
  { term: "Drift", meaning: "A model losing accuracy as the market moves on from its training data." },
  { term: "Feature importance", meaning: "The model's account of which inputs most affected the forecast." },
  { term: "Gate", meaning: "The checklist closing a stage. Not finished until every box is ticked." },
  { term: "Held-back projects", meaning: "Completed jobs kept out of training so the model can be tested honestly." },
  { term: "Informal data", meaning: "Cost information you own but cannot find, query or act on." },
  { term: "OCR", meaning: "Software that reads text off a scanned image so it can be searched." },
  { term: "Register", meaning: "The running list of every source found: what, where, who, condition." },
  { term: "Tacit knowledge", meaning: "What an experienced person knows but has never written down." },
  {
    term: "Text extraction",
    meaning: "Software that pulls items, quantities, rates and dates out of ordinary written language.",
  },
];

export const INTERVIEW_QUESTIONS = [
  "Which projects do you remember best, and what did the final account come to against the estimate?",
  "Which elements most often overrun on cost, and why?",
  "Which ground, site or client conditions change your rates, and by roughly how much?",
  "Which rates do you carry in your head rather than look up? Give the item, unit and rate.",
  "Where do you keep your own records — files, notebooks, email folders?",
  "Who else holds cost knowledge we should talk to before they leave?",
];
