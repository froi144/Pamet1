const express = require('express');
const router = express.Router();

const supabase = require('../config/supabase');
const { authenticate, requireRole } = require('../middleware/authenticate');
const upload = require('../middleware/upload');
const { uploadFile, getSignedUrl } = require('../services/storage');
const { generateRenewalNo, calculateAmountDue } = require('../utils/idGenerators');
const attachMessagingRoutes = require('../utils/attachMessagingRoutes');
const {
  getMemberMembershipStatus,
  requireNotLocked,
  requireActiveForRegistration
} = require('../utils/membershipStatus');

router.use(authenticate, requireRole('member'));

/**
 * GET /api/member/profile
 * Returns the logged-in member's auto-generated profile:
 * personal info + how many months they applied for + membership details.
 * All fields here come directly from what the applicant entered in the
 * original registration form (joined via application_id).
 */
router.get('/profile', async (req, res) => {
  try {
    const { data: profile, error } = await supabase
      .from('member_profiles')
      .select(`
        member_id, date_of_birth, gender, prc_license_no, license_expiry,
        specialization, employer, coverage_months, valid_until, created_at,
        applications:application_id (
          application_no, first_name, middle_name, last_name, name_suffix,
          profession_suffix, email, mobile_number, province, city,
          complete_address, chapter, coverage_months, amount_due, filed_at
        )
      `)
      .eq('user_id', req.user.sub)
      .maybeSingle();

    if (error) throw error;
    if (!profile) return res.status(404).json({ error: 'Member profile not found.' });

    const { data: userRow } = await supabase
      .from('users')
      .select('avatar_path')
      .eq('id', req.user.sub)
      .maybeSingle();

    return res.json({ ...profile, avatar_path: userRow?.avatar_path || null });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to load profile.' });
  }
});

/**
 * POST /api/member/profile/avatar
 * multipart/form-data: avatar (image)
 * Members can only change their profile picture — personal identity fields
 * (name, birthdate, email, etc.) come from the approved application and
 * cannot be self-edited.
 */
router.post('/profile/avatar', upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'An image file is required.' });

    const avatarPath = await uploadFile(req.file.buffer, req.file.originalname, req.file.mimetype, 'avatars');

    const { error } = await supabase
      .from('users')
      .update({ avatar_path: avatarPath })
      .eq('id', req.user.sub);

    if (error) throw error;

    return res.json({ message: 'Profile photo updated.', avatar_path: avatarPath });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to update profile photo.' });
  }
});

/**
 * GET /api/member/renewals
 * Returns this member's renewal submissions (most recent first), so
 * Application Tracking only shows a timeline when a real renewal exists.
 */
router.get('/renewals', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('renewals')
      .select('*')
      .eq('member_user_id', req.user.sub)
      .order('submitted_at', { ascending: false });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to load renewals.' });
  }
});

/**
 * GET /api/member/membership-status
 * Where this member stands relative to their 5-year coverage cap and the
 * 7-day post-expiry grace period. Deliberately NOT gated by requireNotLocked
 * — a locked-out member still needs this to know why/what to do.
 */
router.get('/membership-status', async (req, res) => {
  try {
    const status = await getMemberMembershipStatus(req.user.sub);
    return res.json(status);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to load membership status.' });
  }
});

/**
 * GET /api/member/payment-history
 * This member's real payment trail: their original membership application
 * payment, plus every renewal payment they've submitted since.
 */
router.get('/payment-history', requireNotLocked, async (req, res) => {
  try {
    const { data: profile, error: profileErr } = await supabase
      .from('member_profiles')
      .select('applications:application_id (application_no, amount_due, payment_reviewed_at, filed_at)')
      .eq('user_id', req.user.sub)
      .maybeSingle();

    if (profileErr) throw profileErr;

    const { data: renewals, error: renewalsErr } = await supabase
      .from('renewals')
      .select('renewal_no, amount_due, status, submitted_at, payment_reviewed_at, payment_rejection_reason')
      .eq('member_user_id', req.user.sub)
      .order('submitted_at', { ascending: false });

    if (renewalsErr) throw renewalsErr;

    const records = [];

    if (profile?.applications) {
      const app = profile.applications;
      records.push({
        date: app.payment_reviewed_at || app.filed_at,
        description: 'Membership Application',
        referenceNo: app.application_no,
        amount: app.amount_due,
        status: 'paid'
      });
    }

    renewals.forEach((r) => {
      records.push({
        date: r.payment_reviewed_at || r.submitted_at,
        description: 'Membership Renewal',
        referenceNo: r.renewal_no,
        amount: r.amount_due,
        status: r.status === 'completed' ? 'paid' : r.status === 'payment_rejected' ? 'rejected' : 'pending'
      });
    });

    records.sort((a, b) => new Date(b.date) - new Date(a.date));

    return res.json(records);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to load payment history.' });
  }
});

/**
 * POST /api/member/renewals
 * Submits a new membership renewal (proof of payment required, requirements optional).
 */
router.post(
  '/renewals',
  upload.fields([{ name: 'requirements', maxCount: 1 }, { name: 'proofOfPayment', maxCount: 1 }]),
  async (req, res) => {
    try {
      const coverageMonths = parseInt(req.body.coverageMonths, 10);
      if (!Number.isInteger(coverageMonths) || coverageMonths < 12 || coverageMonths > 60 || coverageMonths % 12 !== 0) {
        return res.status(400).json({ error: 'Coverage must be between 1 and 5 years.' });
      }

      // A member can never bank more than 5 years of future coverage — cap
      // how many more months they're allowed to add on top of what they
      // already have banked ahead of today.
      const membershipStatus = await getMemberMembershipStatus(req.user.sub);
      if (coverageMonths > membershipStatus.maxAdditionalMonths) {
        if (membershipStatus.maxAdditionalMonths === 0) {
          return res.status(400).json({
            error: `You already have the maximum 5 years of coverage banked (valid until ${membershipStatus.validUntil}). You can renew again once your remaining coverage drops below 5 years.`
          });
        }
        const maxYears = membershipStatus.maxAdditionalMonths / 12;
        return res.status(400).json({
          error: `You currently have ${(membershipStatus.bankedMonths / 12).toFixed(1).replace(/\.0$/, '')} year(s) of active coverage remaining. You can renew for up to ${maxYears} more year(s) to stay within the 5-year maximum.`
        });
      }

      const proofFile = req.files?.proofOfPayment?.[0];
      if (!proofFile) return res.status(400).json({ error: 'Proof of payment is required.' });

      const proofPath = await uploadFile(proofFile.buffer, proofFile.originalname, proofFile.mimetype, 'renewal-proof-of-payment');

      let requirementsPath = null;
      const requirementsFile = req.files?.requirements?.[0];
      if (requirementsFile) {
        requirementsPath = await uploadFile(requirementsFile.buffer, requirementsFile.originalname, requirementsFile.mimetype, 'renewal-requirements');
      }

      const renewalNo = await generateRenewalNo();
      const amountDue = calculateAmountDue(coverageMonths);

      const { data: renewal, error } = await supabase
        .from('renewals')
        .insert({
          renewal_no: renewalNo,
          member_user_id: req.user.sub,
          status: 'payment_verification',
          coverage_months: coverageMonths,
          amount_due: amountDue,
          requirements_path: requirementsPath,
          proof_of_payment_path: proofPath
        })
        .select()
        .single();

      if (error) throw error;

      return res.status(201).json(renewal);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to submit renewal.' });
    }
  }
);

/**
 * GET /api/member/events
 * GET /api/member/events?scope=past
 * "Upcoming" is based on the real event date so an event automatically moves
 * to past once its date has elapsed. Includes whether the member has
 * volunteered for each (upcoming scope only).
 */
router.get('/events', requireNotLocked, async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const scope = req.query.scope === 'past' ? 'past' : 'upcoming';

    let query = supabase.from('events').select('*').neq('status', 'cancelled');
    if (scope === 'past') {
      query = query.lt('event_date', today).order('event_date', { ascending: false }).limit(12);
    } else {
      query = query.gte('event_date', today).order('event_date', { ascending: true });
    }

    const { data: events, error } = await query;
    if (error) throw error;

    if (scope === 'past') return res.json(events);

    const { data: myVolunteering } = await supabase
      .from('event_volunteers')
      .select('event_id')
      .eq('member_user_id', req.user.sub);

    const registeredIds = new Set((myVolunteering || []).map((v) => v.event_id));
    const withFlag = events.map((e) => ({ ...e, isRegistered: registeredIds.has(e.id) }));

    return res.json(withFlag);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch events.' });
  }
});

/**
 * POST /api/member/events/:id/volunteer
 * Member signs up to volunteer for an event.
 */
router.post('/events/:id/volunteer', requireNotLocked, requireActiveForRegistration, async (req, res) => {
  try {
    const { error } = await supabase
      .from('event_volunteers')
      .insert({ event_id: req.params.id, member_user_id: req.user.sub });

    if (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'You are already registered for this event.' });
      throw error;
    }

    return res.status(201).json({ message: 'You have successfully signed up to volunteer for this event.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to register for the event.' });
  }
});

/**
 * GET /api/member/cpd-activities
 * Open/upcoming CPD activities the member can register for, plus whether
 * they've already registered for each.
 */
router.get('/cpd-activities', requireNotLocked, async (req, res) => {
  try {
    const { data: activities, error } = await supabase
      .from('cpd_activities')
      .select('*')
      .in('status', ['open', 'upcoming'])
      .order('activity_date', { ascending: true });

    if (error) throw error;

    const { data: myRegistrations } = await supabase
      .from('cpd_participants')
      .select('cpd_activity_id')
      .eq('member_user_id', req.user.sub);

    const registeredIds = new Set((myRegistrations || []).map((r) => r.cpd_activity_id));
    const withFlag = activities.map((a) => ({ ...a, isRegistered: registeredIds.has(a.id) }));

    return res.json(withFlag);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch CPD activities.' });
  }
});

/**
 * GET /api/member/cpd-registrations
 * This member's own CPD registrations (for the "My Registered Activities" table).
 */
router.get('/cpd-registrations', requireNotLocked, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('cpd_participants')
      .select('id, attendance_status, certificate_path, created_at, cpd_activities:cpd_activity_id (title, activity_date, units, venue)')
      .eq('member_user_id', req.user.sub)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch CPD registrations.' });
  }
});

/**
 * POST /api/member/cpd-activities/:id/register
 * Member registers for a CPD activity.
 */
router.post('/cpd-activities/:id/register', requireNotLocked, requireActiveForRegistration, async (req, res) => {
  try {
    const { data: activity, error: fetchErr } = await supabase
      .from('cpd_activities')
      .select('id, activity_date')
      .eq('id', req.params.id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!activity) return res.status(404).json({ error: 'CPD activity not found.' });

    const today = new Date().toISOString().slice(0, 10);
    if (activity.activity_date < today) {
      return res.status(409).json({ error: 'This activity has already passed and can no longer be registered for.' });
    }

    const { error } = await supabase
      .from('cpd_participants')
      .insert({ cpd_activity_id: req.params.id, member_user_id: req.user.sub });

    if (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'You are already registered for this CPD activity.' });
      throw error;
    }

    return res.status(201).json({ message: 'You have successfully registered for this CPD activity.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to register for this CPD activity.' });
  }
});

/**
 * PATCH /api/member/renewals/:id/resubmit
 * Member re-uploads proof of payment after a rejection, sending it back to the queue.
 */
router.patch('/renewals/:id/resubmit', upload.single('proofOfPayment'), async (req, res) => {
  try {
    const { data: renewal, error: fetchErr } = await supabase
      .from('renewals')
      .select('id, status, member_user_id')
      .eq('id', req.params.id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!renewal) return res.status(404).json({ error: 'Renewal not found.' });
    if (renewal.member_user_id !== req.user.sub) return res.status(403).json({ error: 'Not your renewal.' });
    if (renewal.status !== 'payment_rejected') {
      return res.status(409).json({ error: 'This renewal is not awaiting correction.' });
    }
    if (!req.file) return res.status(400).json({ error: 'Proof of payment is required.' });

    const proofPath = await uploadFile(req.file.buffer, req.file.originalname, req.file.mimetype, 'renewal-proof-of-payment');

    const { error } = await supabase
      .from('renewals')
      .update({ status: 'payment_verification', proof_of_payment_path: proofPath })
      .eq('id', req.params.id);

    if (error) throw error;

    return res.json({ message: 'Renewal resubmitted for payment verification.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to resubmit renewal.' });
  }
});

/**
 * GET /api/member/announcements
 * Published, non-expired announcements visible to members.
 */
router.get('/announcements', requireNotLocked, async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .eq('status', 'published')
      .lte('publish_date', today)
      .or(`expiry_date.is.null,expiry_date.gte.${today}`)
      .order('publish_date', { ascending: false });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch announcements.' });
  }
});

/**
 * GET /api/member/documents/signed-url?path=...
 * Generic helper to view a signed avatar/document path.
 */
router.get('/documents/signed-url', async (req, res) => {
  try {
    const { path } = req.query;
    if (!path) return res.status(400).json({ error: 'path is required.' });
    const url = await getSignedUrl(path);
    return res.json({ url });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to load document.' });
  }
});

// ── Private Messaging (shared across every role — member, trustee,
// treasurer, secretary, pro) ─────────────────────────────────────────────
// Mounted on a sub-router so it inherits req.user from the routes above but
// still gets the member-only "locked after 7-day grace period" gate, without
// touching the shared attachMessagingRoutes helper other roles also use.
const messagingRouter = express.Router();
messagingRouter.use(requireNotLocked);
attachMessagingRoutes(messagingRouter);
router.use(messagingRouter);

module.exports = router;
