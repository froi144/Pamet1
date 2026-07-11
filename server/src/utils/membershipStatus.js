const supabase = require('../config/supabase');

// A member may never bank more than 5 years (60 months) of future coverage —
// renewing early is fine, but it can't stack past this ceiling.
const MAX_COVERAGE_MONTHS = 60;

// Once membership lapses, the member keeps most access for 7 days (minus CPD/
// event registration) before the dashboard locks down to renewal-only.
const GRACE_PERIOD_DAYS = 7;

/**
 * Pure date-math version — given a member_profiles.valid_until value, works
 * out where they stand relative to the 5-year cap and the 7-day grace window.
 */
function computeMembershipStatus(validUntilStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (!validUntilStr) {
    return {
      validUntil: null,
      daysUntilExpiry: null,
      isExpired: false,
      isInGracePeriod: false,
      isLocked: false,
      bankedMonths: 0,
      maxAdditionalMonths: MAX_COVERAGE_MONTHS
    };
  }

  const expiry = new Date(validUntilStr);
  expiry.setHours(0, 0, 0, 0);

  const daysUntilExpiry = Math.round((expiry - today) / 86400000);
  const isExpired = daysUntilExpiry <= 0;
  const isInGracePeriod = isExpired && daysUntilExpiry > -GRACE_PERIOD_DAYS;
  const isLocked = isExpired && daysUntilExpiry <= -GRACE_PERIOD_DAYS;

  // Months of coverage still "banked" ahead of today — this is what the
  // 5-year renewal cap is measured against, not a running lifetime total.
  let bankedMonths = 0;
  if (!isExpired) {
    bankedMonths = (expiry.getFullYear() - today.getFullYear()) * 12 + (expiry.getMonth() - today.getMonth());
    if (expiry.getDate() < today.getDate()) bankedMonths -= 1;
    bankedMonths = Math.max(0, bankedMonths);
  }
  const maxAdditionalMonths = Math.max(0, MAX_COVERAGE_MONTHS - bankedMonths);

  return { validUntil: validUntilStr, daysUntilExpiry, isExpired, isInGracePeriod, isLocked, bankedMonths, maxAdditionalMonths };
}

/** Looks up a member's valid_until and returns their computed status. */
async function getMemberMembershipStatus(userId) {
  const { data: profile, error } = await supabase
    .from('member_profiles')
    .select('valid_until')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return computeMembershipStatus(profile ? profile.valid_until : null);
}

/**
 * Route middleware — blocks access once the 7-day grace period has fully
 * elapsed. Apply to everything EXCEPT profile / renewals / membership-status
 * itself, since those three must stay reachable so a locked-out member can
 * still renew.
 */
async function requireNotLocked(req, res, next) {
  try {
    const status = await getMemberMembershipStatus(req.user.sub);
    req.membershipStatus = status;
    if (status.isLocked) {
      return res.status(403).json({
        error: 'Your membership has been expired for more than 7 days. Please renew your membership to regain access to this feature.',
        membershipLocked: true
      });
    }
    return next();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to verify membership status.' });
  }
}

/**
 * Route middleware — blocks CPD/event registration as soon as membership
 * expires (day 0), even during the 7-day grace window where everything else
 * still works.
 */
async function requireActiveForRegistration(req, res, next) {
  try {
    const status = req.membershipStatus || await getMemberMembershipStatus(req.user.sub);
    req.membershipStatus = status;
    if (status.isExpired) {
      return res.status(403).json({
        error: 'Your membership has expired. Please renew your membership before registering for CPD activities or events.',
        membershipExpired: true
      });
    }
    return next();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to verify membership status.' });
  }
}

module.exports = {
  MAX_COVERAGE_MONTHS,
  GRACE_PERIOD_DAYS,
  computeMembershipStatus,
  getMemberMembershipStatus,
  requireNotLocked,
  requireActiveForRegistration
};
