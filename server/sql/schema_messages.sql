-- PAMET Cavite Chapter — PRO Private Messaging schema
-- Run this after schema_events.sql in the Supabase SQL editor.

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  pro_user_id uuid not null references users(id),
  member_user_id uuid not null references users(id),
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  unique (pro_user_id, member_user_id)
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender_user_id uuid not null references users(id),
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists idx_messages_conversation on messages(conversation_id, created_at);
create index if not exists idx_conversations_pro on conversations(pro_user_id, last_message_at desc);
create index if not exists idx_conversations_member on conversations(member_user_id, last_message_at desc);
