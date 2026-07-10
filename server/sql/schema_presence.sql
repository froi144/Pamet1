-- PAMET Cavite Chapter — Online presence
-- Run this after schema_chat_upgrades.sql in the Supabase SQL editor.

-- Updated by the /api/auth/heartbeat endpoint every ~20s while a dashboard
-- tab is open. A user is considered "online" if this timestamp is recent
-- (see ONLINE_THRESHOLD_MS in server/src/services/messaging.js).
alter table users add column if not exists last_seen_at timestamptz;
