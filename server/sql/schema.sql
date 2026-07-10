-- PAMET Cavite Chapter — Supabase schema
-- Run this once in the Supabase SQL editor (or via `supabase db push`).

create extension if not exists "pgcrypto";

-- ── Roles ──────────────────────────────────────────────────────────────
create type user_role as enum ('member', 'trustee', 'treasurer', 'secretary', 'pro');

-- ── Application status machine ────────────────────────────────────────
create type application_status as enum (
  'submitted',
  'requirements_review',
  'requirements_rejected',
  'payment_verification',
  'payment_rejected',
  'secretary_check',
  'secretary_rejected',
  'awaiting_email_verification',
  'completed'
);

-- ── Staff / internal users (trustee, treasurer, secretary, pro) ────────
-- Members are created automatically once their application completes.
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  role user_role not null,
  full_name text not null,
  created_at timestamptz not null default now()
);

-- ── Membership applications (submitted by guests via the public form) ──
create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  application_no text unique not null,           -- e.g. 2026-CAV-00123
  status application_status not null default 'submitted',

  -- Personal info
  last_name text not null,
  first_name text not null,
  middle_name text,
  name_suffix text,
  profession_suffix text,

  -- Contact
  email text not null,
  mobile_number text not null,

  -- Address
  province text not null default 'Cavite',
  city text not null,
  complete_address text not null,

  -- Membership details
  chapter text not null default 'Cavite Chapter',
  coverage_months int not null check (coverage_months between 1 and 12),
  amount_due numeric(10,2) not null,

  -- Uploaded documents (Supabase Storage paths)
  id_picture_path text not null,
  proof_of_payment_path text not null,

  -- Workflow decisions
  requirements_reviewed_by uuid references users(id),
  requirements_reviewed_at timestamptz,
  requirements_rejection_reason text,

  payment_reviewed_by uuid references users(id),
  payment_reviewed_at timestamptz,
  payment_rejection_reason text,

  pamet_account_checked_by uuid references users(id),
  pamet_account_checked_at timestamptz,
  pamet_account_status text, -- 'approved' | 'rejected'

  verification_email_sent_by uuid references users(id),
  verification_email_sent_at timestamptz,

  -- Once completed, linked to the generated member account + login credentials
  member_user_id uuid references users(id),
  generated_password text, -- plain temp password shown once in the email; not stored long-term ideally

  filed_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_applications_status on applications(status);
create index if not exists idx_applications_email on applications(email);

-- ── Member profile (created once application completes) ────────────────
create table if not exists member_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references users(id) on delete cascade,
  application_id uuid unique not null references applications(id),
  member_id text unique not null, -- e.g. PAMET-CAV-2026-00123
  date_of_birth date,
  gender text,
  prc_license_no text,
  license_expiry date,
  specialization text,
  employer text,
  coverage_months int not null,
  valid_until date not null,
  created_at timestamptz not null default now()
);

-- ── Audit trail (every status transition, for transparency) ─────────────
create table if not exists application_events (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references applications(id) on delete cascade,
  from_status application_status,
  to_status application_status not null,
  actor_user_id uuid references users(id),
  note text,
  created_at timestamptz not null default now()
);

-- ── updated_at trigger ───────────────────────────────────────────────────
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_applications_updated_at on applications;
create trigger trg_applications_updated_at
  before update on applications
  for each row execute function set_updated_at();

-- ── Storage bucket ───────────────────────────────────────────────────────
-- Create a private bucket named "applications" in Supabase Storage (dashboard or):
-- insert into storage.buckets (id, name, public) values ('applications', 'applications', false);
