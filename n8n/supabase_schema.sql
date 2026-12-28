-- AutomateYourFlow: Supabase schema replacing Airtable for Constraint-Aware Intake v1
-- Run this once in Supabase -> SQL Editor -> New Query

create table if not exists public.intake_records (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  notes_raw text not null,
  constraint_user text not null,
  constraint_rule text,
  constraint_ai text,
  ai_confidence numeric(4, 2),
  final_constraint text,
  status text not null default 'received',
  last_processed timestamptz default now(),
  created_at timestamptz not null default now()
);

-- Index for quick lookup by email or status
create index if not exists idx_intake_records_email on public.intake_records (email);
create index if not exists idx_intake_records_status on public.intake_records (status);
