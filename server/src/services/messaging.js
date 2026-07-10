const supabase = require('../config/supabase');

/**
 * Generic private-messaging helpers shared by every role's routes
 * (trustee, treasurer, secretary, pro, member). Conversations are stored
 * once as an unordered pair (user_one_id, user_two_id) — these helpers hide
 * the "which side am I on" bookkeeping so each route file stays simple.
 */

// A user counts as "online" if their last heartbeat was within this window
// (heartbeats are sent every ~20s from the client — see shared-chat.js).
const ONLINE_THRESHOLD_MS = 60 * 1000;

function withOnlineFlag(user) {
  if (!user) return user;
  const isOnline = !!user.last_seen_at && Date.now() - new Date(user.last_seen_at).getTime() < ONLINE_THRESHOLD_MS;
  return { ...user, isOnline };
}

/**
 * Lists all conversations the given user belongs to, most recent first,
 * with the other participant's basic info + avatar and an unread count.
 */
async function listConversationsForUser(userId) {
  const { data, error } = await supabase
    .from('conversations')
    .select(`
      id, user_one_id, user_two_id, last_message_at,
      userOne:user_one_id (id, full_name, email, role, avatar_path, last_seen_at),
      userTwo:user_two_id (id, full_name, email, role, avatar_path, last_seen_at)
    `)
    .or(`user_one_id.eq.${userId},user_two_id.eq.${userId}`)
    .order('last_message_at', { ascending: false });

  if (error) throw error;

  const withOtherUser = (data || []).map((c) => {
    const otherUser = c.user_one_id === userId ? c.userTwo : c.userOne;
    return { id: c.id, last_message_at: c.last_message_at, otherUser: withOnlineFlag(otherUser) };
  });

  return Promise.all(
    withOtherUser.map(async (c) => {
      const { count } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('conversation_id', c.id)
        .neq('sender_user_id', userId)
        .is('read_at', null);
      return { ...c, unreadCount: count || 0 };
    })
  );
}

/**
 * Starts (or returns the existing) conversation between two users,
 * regardless of which one is stored as user_one_id / user_two_id.
 */
async function startOrGetConversation(userId, otherUserId) {
  const { data: existing, error: findErr } = await supabase
    .from('conversations')
    .select('*')
    .or(
      `and(user_one_id.eq.${userId},user_two_id.eq.${otherUserId}),` +
      `and(user_one_id.eq.${otherUserId},user_two_id.eq.${userId})`
    )
    .maybeSingle();

  if (findErr) throw findErr;
  if (existing) return existing;

  const { data, error } = await supabase
    .from('conversations')
    .insert({ user_one_id: userId, user_two_id: otherUserId })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Confirms the conversation exists and the given user is a participant. */
async function getConversationForParticipant(conversationId, userId) {
  const { data: convo, error } = await supabase
    .from('conversations')
    .select('id, user_one_id, user_two_id')
    .eq('id', conversationId)
    .maybeSingle();

  if (error) throw error;
  if (!convo || (convo.user_one_id !== userId && convo.user_two_id !== userId)) return null;
  return convo;
}

async function listMessages(conversationId, userId) {
  let { data, error } = await supabase
    .from('messages')
    .select('*, message_reactions (user_id, emoji)')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  // Falls back to plain messages (no reactions) if message_reactions hasn't
  // been migrated in yet, so chat keeps working either way.
  if (error) {
    const fallback = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });
    if (fallback.error) throw fallback.error;
    data = fallback.data;
    error = null;
  }

  await supabase
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('conversation_id', conversationId)
    .neq('sender_user_id', userId)
    .is('read_at', null);

  return data.map((m) => ({ ...m, reactions: m.message_reactions || [], message_reactions: undefined }));
}

/**
 * Sets (or clears, if emoji is falsy) the reacting user's emoji reaction on
 * a message. Each user has at most one reaction per message — reacting again
 * with a different emoji replaces the old one.
 */
async function reactToMessage(messageId, userId, emoji) {
  if (!emoji) {
    const { error } = await supabase
      .from('message_reactions')
      .delete()
      .eq('message_id', messageId)
      .eq('user_id', userId);
    if (error) throw error;
    return;
  }

  const { error } = await supabase
    .from('message_reactions')
    .upsert({ message_id: messageId, user_id: userId, emoji }, { onConflict: 'message_id,user_id' });
  if (error) throw error;
}

async function sendMessage(conversationId, senderId, body) {
  const { data, error } = await supabase
    .from('messages')
    .insert({ conversation_id: conversationId, sender_user_id: senderId, body: body.trim() })
    .select()
    .single();

  if (error) throw error;

  await supabase
    .from('conversations')
    .update({ last_message_at: new Date().toISOString() })
    .eq('id', conversationId);

  return data;
}

async function editMessage(conversationId, messageId, senderId, body) {
  const { data: msg, error: fetchErr } = await supabase
    .from('messages')
    .select('id, sender_user_id, conversation_id, deleted_at')
    .eq('id', messageId)
    .eq('conversation_id', conversationId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!msg || msg.sender_user_id !== senderId) return { notFound: true };
  if (msg.deleted_at) return { alreadyDeleted: true };

  const { data, error } = await supabase
    .from('messages')
    .update({ body: body.trim(), edited_at: new Date().toISOString() })
    .eq('id', messageId)
    .select()
    .single();

  if (error) throw error;
  return { data };
}

async function unsendMessage(conversationId, messageId, senderId) {
  const { data: msg, error: fetchErr } = await supabase
    .from('messages')
    .select('id, sender_user_id, conversation_id')
    .eq('id', messageId)
    .eq('conversation_id', conversationId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!msg || msg.sender_user_id !== senderId) return { notFound: true };

  const { data, error } = await supabase
    .from('messages')
    .update({ deleted_at: new Date().toISOString(), body: '' })
    .eq('id', messageId)
    .select()
    .single();

  if (error) throw error;
  return { data };
}

/** Search all users (optionally excluding a role, e.g. don't list yourself). */
async function searchUsers(search, excludeUserId) {
  let query = supabase
    .from('users')
    .select('id, full_name, email, role, avatar_path, last_seen_at')
    .neq('id', excludeUserId)
    .order('full_name', { ascending: true })
    .limit(50);

  if (search && search.trim()) {
    query = query.or(`full_name.ilike.%${search.trim()}%,email.ilike.%${search.trim()}%`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map(withOnlineFlag);
}

module.exports = {
  listConversationsForUser,
  startOrGetConversation,
  getConversationForParticipant,
  listMessages,
  sendMessage,
  editMessage,
  unsendMessage,
  reactToMessage,
  searchUsers
};
