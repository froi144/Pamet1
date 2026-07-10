const supabase = require('../config/supabase');

/**
 * Records a status transition in the application_events audit trail.
 */
async function logEvent({ applicationId, fromStatus, toStatus, actorUserId, note }) {
  const { error } = await supabase.from('application_events').insert({
    application_id: applicationId,
    from_status: fromStatus || null,
    to_status: toStatus,
    actor_user_id: actorUserId || null,
    note: note || null
  });
  if (error) throw error;
}

module.exports = { logEvent };
