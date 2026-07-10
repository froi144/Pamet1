-- PAMET Cavite Chapter — Private message emoji reactions
-- Run this in the Supabase SQL editor.

create table if not exists message_reactions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references messages(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  unique (message_id, user_id)
);

create index if not exists idx_message_reactions_message on message_reactions(message_id);
