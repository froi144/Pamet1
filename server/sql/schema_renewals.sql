-- PAMET Cavite Chapter — Membership Renewals schema
-- Run this after schema.sql in the Supabase SQL editor.

create type renewal_status as enum (
  'submitted',
  'payment_verification',
  'payment_rejected',
  'completed'
);

create table if not exists renewals (
  id uuid primary key default gen_random_uuid(),
  renewal_no text unique not null,              -- e.g. 2026-REN-00123
  member_user_id uuid not null references users(id) on delete cascade,
  status renewal_status not null default 'payment_verification',

  coverage_months int not null check (coverage_months between 1 and 12),
  amount_due numeric(10,2) not null,

  requirements_path text,       -- optional combined requirements upload
  proof_of_payment_path text not null,

  payment_reviewed_by uuid references users(id),
  payment_reviewed_at timestamptz,
  payment_rejection_reason text,

  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_renewals_member on renewals(member_user_id);
create index if not exists idx_renewals_status on renewals(status);

drop trigger if exists trg_renewals_updated_at on renewals;
create trigger trg_renewals_updated_at
  before update on renewals
  for each row execute function set_updated_at();
