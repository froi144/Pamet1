-- PAMET Cavite Chapter — Forgot Password (email verification code)
-- Run this in the Supabase SQL editor.

create table if not exists password_reset_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  code text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_password_reset_codes_user on password_reset_codes(user_id);
