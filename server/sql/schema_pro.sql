-- PAMET Cavite Chapter — PRO module schema (CPD Activities + Announcements)
-- Run this after schema.sql in the Supabase SQL editor.

create type cpd_status as enum ('open', 'upcoming', 'closed');
create type announcement_status as enum ('draft', 'published', 'unpublished');

-- ── CPD Activities ───────────────────────────────────────────────────────
create table if not exists cpd_activities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  venue text not null,
  activity_date date not null,
  start_time text,
  end_time text,
  units numeric(4,1) not null default 0,
  capacity int,
  status cpd_status not null default 'upcoming',
  image_path text,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cpd_activities_date on cpd_activities(activity_date);
create index if not exists idx_cpd_activities_status on cpd_activities(status);

-- ── CPD Participants (member enrollment / attendance per activity) ───────
create table if not exists cpd_participants (
  id uuid primary key default gen_random_uuid(),
  cpd_activity_id uuid not null references cpd_activities(id) on delete cascade,
  member_user_id uuid not null references users(id),
  attendance_status text not null default 'registered', -- registered | attended | absent
  certificate_path text,
  created_at timestamptz not null default now(),
  unique (cpd_activity_id, member_user_id)
);

-- ── Announcements ────────────────────────────────────────────────────────
create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'General Announcement',
  body text not null,
  image_path text,
  visibility text not null default 'Visible to All',
  publish_date date not null,
  expiry_date date,
  status announcement_status not null default 'draft',
  views int not null default 0,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_announcements_status on announcements(status);
create index if not exists idx_announcements_publish_date on announcements(publish_date);

-- ── updated_at triggers ───────────────────────────────────────────────────
drop trigger if exists trg_cpd_activities_updated_at on cpd_activities;
create trigger trg_cpd_activities_updated_at
  before update on cpd_activities
  for each row execute function set_updated_at();

drop trigger if exists trg_announcements_updated_at on announcements;
create trigger trg_announcements_updated_at
  before update on announcements
  for each row execute function set_updated_at();
