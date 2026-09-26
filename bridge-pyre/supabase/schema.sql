-- Bridge Pyre: the same data model as src/lib/types.ts, for a shared Postgres/Supabase repository.
-- Enable row-level security and write policies by role (Stage 04: access by role, not by person).

create table firm_settings (
  id int primary key default 1 check (id = 1),
  mandate jsonb not null default '{}',
  settings jsonb not null default '{}',
  kinds jsonb not null default '{}',
  governance jsonb not null default '{}',
  forecast jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create table cycles (
  number int primary key,
  started_at timestamptz not null default now(),
  closed_at timestamptz,
  trigger text,
  gates jsonb not null -- {"0":[true,false,...], ...}
);

create type source_kind as enum ('tacit', 'analogue', 'fragmented', 'implicit');
create type capture_status as enum ('not_started', 'in_progress', 'captured', 'verified', 'deferred');

create table register_entries (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  project text not null,
  kind source_kind not null,
  what text not null,
  "where" text,
  holder text not null,
  volume text,
  condition text,
  at_risk boolean not null default false,
  risk_note text,
  capture_status capture_status not null default 'not_started',
  capture_ref text,
  defer_reason text,
  transcribed boolean not null default false,
  source_cleared boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  -- Stage 02: never delete first
  constraint cleared_only_when_verified check (not source_cleared or capture_status = 'verified')
);

create table cost_records (
  id uuid primary key default gen_random_uuid(),
  project text,
  element text,
  item text,
  unit text,
  quantity numeric,
  rate numeric,
  currency char(3),
  date date,
  location text,
  source_id uuid references register_entries (id),
  classification_code text
);
create index cost_records_element_date on cost_records (element, date);

-- Stage 03: no silent corrections
create table change_log (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null,
  field text not null,
  from_value text,
  to_value text,
  reason text not null,
  changed_by text not null,
  changed_at timestamptz not null default now()
);

create table sample_checks (
  id uuid primary key default gen_random_uuid(),
  record_ids uuid[] not null,
  drawn_at timestamptz not null default now(),
  row_results jsonb not null default '{}',
  validator text,
  result text check (result in ('pass', 'fail')),
  notes text,
  signed_at timestamptz
);

-- Stage 04: audit trail
create table audit_events (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  actor text not null,
  role text not null,
  action text not null,
  detail text
);

create table drift_log (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  project text not null,
  error_pct numeric not null,
  note text
);
