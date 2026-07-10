const express = require('express');
const router = express.Router();

const supabase = require('../config/supabase');
const { authenticate, requireRole } = require('../middleware/authenticate');
const { getSignedUrl, uploadFile } = require('../services/storage');
const { logEvent } = require('../utils/events');
const { sendEmail, rejectionTemplate } = require('../services/mailer');
const env = require('../config/env');
const upload = require('../middleware/upload');
const attachMessagingRoutes = require('../utils/attachMessagingRoutes');

router.use(authenticate, requireRole('treasurer'));

/**
 * GET /api/treasurer/profile
 */
router.get('/profile', async (req, res) => {
  try {
    const { data: userRow, error } = await supabase
      .from('users')
      .select('email, full_name, role, avatar_path, created_at')
      .eq('id', req.user.sub)
      .maybeSingle();

    if (error) throw error;
    return res.json({
      email: userRow?.email || req.user.email,
      fullName: userRow?.full_name || req.user.name,
      role: userRow?.role || req.user.role,
      avatar_path: userRow?.avatar_path || null,
      created_at: userRow?.created_at || null
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to load profile.' });
  }
});

/**
 * POST /api/treasurer/profile/avatar
 * multipart/form-data: avatar (image) — updates just the profile photo.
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
 * GET /api/treasurer/documents/signed-url?path=...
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

/**
 * GET /api/treasurer/applications
 * List applications currently awaiting payment verification.
 */
router.get('/applications', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .eq('status', 'payment_verification')
      .order('filed_at', { ascending: true });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch applications.' });
  }
});

/**
 * GET /api/treasurer/renewals
 * List membership renewals currently awaiting payment verification.
 */
router.get('/renewals', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('renewals')
      .select('*, users:member_user_id (full_name, email)')
      .eq('status', 'payment_verification')
      .order('submitted_at', { ascending: true });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch renewals.' });
  }
});

/**
 * GET /api/treasurer/renewals/:id/documents
 * Signed URLs for the renewal's proof of payment (and requirements, if any).
 */
router.get('/renewals/:id/documents', async (req, res) => {
  try {
    const { data: renewal, error } = await supabase
      .from('renewals')
      .select('proof_of_payment_path, requirements_path, amount_due, coverage_months')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) throw error;
    if (!renewal) return res.status(404).json({ error: 'Renewal not found.' });

    const proofOfPaymentUrl = await getSignedUrl(renewal.proof_of_payment_path);
    const requirementsUrl = renewal.requirements_path ? await getSignedUrl(renewal.requirements_path) : null;

    return res.json({
      proofOfPaymentUrl,
      requirementsUrl,
      amountDue: renewal.amount_due,
      coverageMonths: renewal.coverage_months
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to load documents.' });
  }
});

/**
 * POST /api/treasurer/renewals/:id/approve
 * Marks the renewal completed and extends the member's profile validity.
 */
router.post('/renewals/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: renewal, error: fetchErr } = await supabase
      .from('renewals')
      .select('id, status, member_user_id, coverage_months')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!renewal) return res.status(404).json({ error: 'Renewal not found.' });
    if (renewal.status !== 'payment_verification') {
      return res.status(409).json({ error: 'Renewal is not awaiting payment verification.' });
    }

    const { error } = await supabase
      .from('renewals')
      .update({
        status: 'completed',
        payment_reviewed_by: req.user.sub,
        payment_reviewed_at: new Date().toISOString(),
        payment_rejection_reason: null
      })
      .eq('id', id);

    if (error) throw error;

    // Extend the member's profile validity by the renewal's coverage months.
    const { data: profile } = await supabase
      .from('member_profiles')
      .select('id, valid_until')
      .eq('user_id', renewal.member_user_id)
      .maybeSingle();

    if (profile) {
      const base = new Date(profile.valid_until) > new Date() ? new Date(profile.valid_until) : new Date();
      base.setMonth(base.getMonth() + renewal.coverage_months);
      await supabase
        .from('member_profiles')
        .update({ coverage_months: renewal.coverage_months, valid_until: base.toISOString().slice(0, 10) })
        .eq('id', profile.id);
    }

    return res.json({ message: 'Renewal payment verified. Membership has been extended.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to approve renewal.' });
  }
});

/**
 * POST /api/treasurer/renewals/:id/reject
 * Body: { reason }
 */
router.post('/renewals/:id/reject', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ error: 'A rejection reason is required.' });
    }

    const { data: renewal, error: fetchErr } = await supabase
      .from('renewals')
      .select('id, status')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!renewal) return res.status(404).json({ error: 'Renewal not found.' });
    if (renewal.status !== 'payment_verification') {
      return res.status(409).json({ error: 'Renewal is not awaiting payment verification.' });
    }

    const { error } = await supabase
      .from('renewals')
      .update({
        status: 'payment_rejected',
        payment_reviewed_by: req.user.sub,
        payment_reviewed_at: new Date().toISOString(),
        payment_rejection_reason: reason.trim()
      })
      .eq('id', id);

    if (error) throw error;

    return res.json({ message: 'Renewal payment rejected. The member has been notified to resubmit.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to reject renewal.' });
  }
});

/**
 * GET /api/treasurer/rejected
 * List applications the treasurer rejected, and whether the applicant has
 * resubmitted (back in payment_verification) or is still fixing it.
 */
router.get('/rejected', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .eq('payment_reviewed_by', req.user.sub)
      .not('payment_rejection_reason', 'is', null)
      .order('payment_reviewed_at', { ascending: false });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch rejected payments.' });
  }
});

/**
 * GET /api/treasurer/applications/:id/documents
 * Returns a signed URL for the uploaded proof of payment.
 */
router.get('/applications/:id/documents', async (req, res) => {
  try {
    const { data: application, error } = await supabase
      .from('applications')
      .select('proof_of_payment_path, amount_due, coverage_months')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) throw error;
    if (!application) return res.status(404).json({ error: 'Application not found.' });

    const proofOfPaymentUrl = await getSignedUrl(application.proof_of_payment_path);
    return res.json({
      proofOfPaymentUrl,
      amountDue: application.amount_due,
      coverageMonths: application.coverage_months
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to load documents.' });
  }
});

/**
 * POST /api/treasurer/applications/:id/approve
 * Advances the application to secretary_check.
 */
router.post('/applications/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: application, error: fetchErr } = await supabase
      .from('applications')
      .select('id, status')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!application) return res.status(404).json({ error: 'Application not found.' });
    if (application.status !== 'payment_verification') {
      return res.status(409).json({ error: 'Application is not awaiting payment verification.' });
    }

    const { error } = await supabase
      .from('applications')
      .update({
        status: 'secretary_check',
        payment_reviewed_by: req.user.sub,
        payment_reviewed_at: new Date().toISOString(),
        payment_rejection_reason: null
      })
      .eq('id', id);

    if (error) throw error;

    await logEvent({
      applicationId: id,
      fromStatus: 'payment_verification',
      toStatus: 'secretary_check',
      actorUserId: req.user.sub,
      note: 'Payment verified by treasurer.'
    });

    return res.json({ message: 'Payment verified. Application moved to secretary check.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to approve payment.' });
  }
});

/**
 * POST /api/treasurer/applications/:id/reject
 * Body: { reason }
 */
router.post('/applications/:id/reject', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ error: 'A rejection reason is required.' });
    }

    const { data: application, error: fetchErr } = await supabase
      .from('applications')
      .select('id, status, email, first_name, application_no')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!application) return res.status(404).json({ error: 'Application not found.' });
    if (application.status !== 'payment_verification') {
      return res.status(409).json({ error: 'Application is not awaiting payment verification.' });
    }

    const { error } = await supabase
      .from('applications')
      .update({
        status: 'payment_rejected',
        payment_reviewed_by: req.user.sub,
        payment_reviewed_at: new Date().toISOString(),
        payment_rejection_reason: reason.trim()
      })
      .eq('id', id);

    if (error) throw error;

    await logEvent({
      applicationId: id,
      fromStatus: 'payment_verification',
      toStatus: 'payment_rejected',
      actorUserId: req.user.sub,
      note: reason.trim()
    });

    const trackingUrl = `${env.appTrackingBaseUrl}?applicationNo=${encodeURIComponent(application.application_no)}`;

    try {
      await sendEmail({
        to: application.email,
        toName: application.first_name,
        subject: `Action Needed — Application ${application.application_no}`,
        html: rejectionTemplate({
          applicantName: application.first_name,
          applicationNo: application.application_no,
          stage: 'Payment Verification',
          reason: reason.trim(),
          trackingUrl
        })
      });
    } catch (emailErr) {
      console.error('Failed to send rejection email:', emailErr.message);
    }

    return res.json({ message: 'Payment rejected. Applicant has been notified to resubmit proof of payment.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to reject payment.' });
  }
});

/**
 * GET /api/treasurer/payment-history
 * Every payment decision any treasurer has ever made — both new-member
 * applications and renewals — approved or rejected. Powers Payment Records
 * (which shows only the approved ones) and Search Transaction History
 * (which searches everything).
 */
router.get('/payment-history', async (req, res) => {
  try {
    const [apps, renewals] = await Promise.all([
      supabase.from('applications')
        .select('id, application_no, first_name, middle_name, last_name, amount_due, payment_reviewed_at, payment_rejection_reason')
        .not('payment_reviewed_by', 'is', null)
        .order('payment_reviewed_at', { ascending: false }),
      supabase.from('renewals')
        .select('id, renewal_no, amount_due, payment_reviewed_at, payment_rejection_reason, users:member_user_id (full_name)')
        .not('payment_reviewed_by', 'is', null)
        .order('payment_reviewed_at', { ascending: false })
    ]);

    if (apps.error) throw apps.error;
    if (renewals.error) throw renewals.error;

    const records = [
      ...apps.data.map((app) => ({
        type: 'new',
        referenceNo: app.application_no,
        memberName: [app.first_name, app.middle_name, app.last_name].filter(Boolean).join(' '),
        purpose: 'New Member Application',
        amount: app.amount_due,
        date: app.payment_reviewed_at,
        status: app.payment_rejection_reason ? 'rejected' : 'verified'
      })),
      ...renewals.data.map((r) => ({
        type: 'renewal',
        referenceNo: r.renewal_no,
        memberName: r.users ? r.users.full_name : 'Member',
        purpose: 'Membership Renewal',
        amount: r.amount_due,
        date: r.payment_reviewed_at,
        status: r.payment_rejection_reason ? 'rejected' : 'verified'
      }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    return res.json(records);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch payment history.' });
  }
});

// ── Private Messaging (shared across every role — member, trustee,
// treasurer, secretary, pro) ─────────────────────────────────────────────
attachMessagingRoutes(router);

module.exports = router;
