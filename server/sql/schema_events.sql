-- PAMET Cavite Chapter — Events & Volunteers schema
-- Run this after schema_pro.sql in the Supabase SQL editor.

create type event_status as enum ('planning', 'upcoming', 'active', 'completed', 'cancelled');

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  location text not null,
  event_date date not null,
  volunteers_needed int,
  status event_status not null default 'upcoming',
  image_path text,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_events_status on events(status);
create index if not exists idx_events_date on events(event_date);

-- Members who signed up / volunteered for an event.
create table if not exists event_volunteers (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  member_user_id uuid not null references users(id),
  registered_at timestamptz not null default now(),
  unique (event_id, member_user_id)
);

drop trigger if exists trg_events_updated_at on events;
create trigger trg_events_updated_at
  before update on events
  for each row execute function set_updated_at();
