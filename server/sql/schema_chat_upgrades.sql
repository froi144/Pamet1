    -- PAMET Cavite Chapter — Chat & Profile upgrades
-- Run this after schema_messages.sql in the Supabase SQL editor.

-- Profile photo for any user (member, trustee, treasurer, secretary, or PRO).
-- Shown as a circular avatar in chat instead of initials whenever it's set.
alter table users add column if not exists avatar_path text;

-- Message edit / unsend support.
alter table messages add column if not exists edited_at timestamptz;
alter table messages add column if not exists deleted_at timestamptz;

-- ── Make conversations generic (any user <-> any user) ──────────────────
-- Originally this table only supported PRO <-> Member conversations
-- (pro_user_id / member_user_id). Renaming to generic column names lets
-- every role (trustee, treasurer, secretary, PRO) message members AND
-- each other through the same private messaging system.
do $$
begin
  if exists (select 1 from information_schema.columns where table_name = 'conversations' and column_name = 'pro_user_id') then
    alter table conversations rename column pro_user_id to user_one_id;
  end if;
  if exists (select 1 from information_schema.columns where table_name = 'conversations' and column_name = 'member_user_id') then
    alter table conversations rename column member_user_id to user_two_id;
  end if;
end $$;

create index if not exists idx_conversations_user_one on conversations(user_one_id, last_message_at desc);
create index if not exists idx_conversations_user_two on conversations(user_two_id, last_message_at desc);
