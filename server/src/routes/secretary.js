const express = require('express');
const router = express.Router();

const supabase = require('../config/supabase');
const { authenticate, requireRole } = require('../middleware/authenticate');
const { logEvent } = require('../utils/events');
const { hashPassword, generateTempPassword } = require('../services/auth');
const { memberIdFromApplicationNo } = require('../utils/idGenerators');
const { sendEmail, accountCreatedTemplate, rejectionTemplate } = require('../services/mailer');
const env = require('../config/env');
const { getSignedUrl, uploadFile } = require('../services/storage');
const upload = require('../middleware/upload');
const attachMessagingRoutes = require('../utils/attachMessagingRoutes');

router.use(authenticate, requireRole('secretary'));

/**
 * GET /api/secretary/profile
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
 * POST /api/secretary/profile/avatar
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
 * GET /api/secretary/documents/signed-url?path=...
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
 * GET /api/secretary/applications/pamet-check
 * Applications awaiting PAMET Inc. account verification (Step 4).
 */
router.get('/applications/pamet-check', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .in('status', ['secretary_check', 'secretary_rejected'])
      .order('filed_at', { ascending: true });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch applications.' });
  }
});

/**
 * GET /api/secretary/applications/awaiting-email
 * Applications approved at step 4, awaiting the verification email (Step 5).
 */
router.get('/applications/awaiting-email', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .eq('status', 'awaiting_email_verification')
      .order('filed_at', { ascending: true });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch applications.' });
  }
});

/**
 * POST /api/secretary/applications/:id/pamet-account/approve
 * Confirms the applicant has an active PAMET Inc. portal account.
 * Advances to awaiting_email_verification.
 */
router.post('/applications/:id/pamet-account/approve', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: application, error: fetchErr } = await supabase
      .from('applications')
      .select('id, status')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!application) return res.status(404).json({ error: 'Application not found.' });
    if (!['secretary_check', 'secretary_rejected'].includes(application.status)) {
      return res.status(409).json({ error: 'Application is not awaiting PAMET Inc. account check.' });
    }

    const { error } = await supabase
      .from('applications')
      .update({
        status: 'awaiting_email_verification',
        pamet_account_checked_by: req.user.sub,
        pamet_account_checked_at: new Date().toISOString(),
        pamet_account_status: 'approved'
      })
      .eq('id', id);

    if (error) throw error;

    await logEvent({
      applicationId: id,
      fromStatus: application.status,
      toStatus: 'awaiting_email_verification',
      actorUserId: req.user.sub,
      note: 'PAMET Inc. account verified by secretary.'
    });

    return res.json({ message: 'PAMET Inc. account verified. Ready to send verification email.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to approve PAMET Inc. account.' });
  }
});

/**
 * POST /api/secretary/applications/:id/pamet-account/reject
 * Applicant does not yet have a PAMET Inc. account — they must create one first.
 */
router.post('/applications/:id/pamet-account/reject', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: application, error: fetchErr } = await supabase
      .from('applications')
      .select('id, status, email, first_name, application_no')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!application) return res.status(404).json({ error: 'Application not found.' });
    if (application.status !== 'secretary_check') {
      return res.status(409).json({ error: 'Application is not awaiting PAMET Inc. account check.' });
    }

    const { error } = await supabase
      .from('applications')
      .update({
        status: 'secretary_rejected',
        pamet_account_checked_by: req.user.sub,
        pamet_account_checked_at: new Date().toISOString(),
        pamet_account_status: 'rejected'
      })
      .eq('id', id);

    if (error) throw error;

    await logEvent({
      applicationId: id,
      fromStatus: 'secretary_check',
      toStatus: 'secretary_rejected',
      actorUserId: req.user.sub,
      note: 'No PAMET Inc. account found. Applicant must register first.'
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
          stage: 'PAMET Inc. Account Verification',
          reason: 'We could not find an active account for you on the official PAMET Inc. portal (welcome-chapter.pametinc.ph). Please create your account there, then confirm from your application status page.',
          trackingUrl
        })
      });
    } catch (emailErr) {
      console.error('Failed to send rejection email:', emailErr.message);
    }

    return res.json({ message: 'Marked as no PAMET Inc. account found. Applicant notified.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to reject PAMET Inc. account check.' });
  }
});

/**
 * POST /api/secretary/applications/:id/send-verification-email
 * Step 5 — creates the member's user + profile records, generates a temp password,
 * and emails their account details (member ID, login email, temp password, coverage info).
 */
router.post('/applications/:id/send-verification-email', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: application, error: fetchErr } = await supabase
      .from('applications')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!application) return res.status(404).json({ error: 'Application not found.' });
    if (application.status !== 'awaiting_email_verification') {
      return res.status(409).json({ error: 'Application is not awaiting the verification email step.' });
    }

    const memberId = memberIdFromApplicationNo(application.application_no);
    const tempPassword = generateTempPassword();
    const passwordHash = await hashPassword(tempPassword);
    const fullName = [application.first_name, application.middle_name, application.last_name]
      .filter(Boolean)
      .join(' ');

    // 1. Create the member's login account
    const { data: newUser, error: userErr } = await supabase
      .from('users')
      .insert({
        email: application.email,
        password_hash: passwordHash,
        role: 'member',
        full_name: fullName
      })
      .select()
      .single();

    if (userErr) throw userErr;

    // 2. Compute validity date from coverage months
    const validUntil = new Date();
    validUntil.setMonth(validUntil.getMonth() + application.coverage_months);

    // 3. Create the member profile, auto-filled from the application
    const { error: profileErr } = await supabase
      .from('member_profiles')
      .insert({
        user_id: newUser.id,
        application_id: application.id,
        member_id: memberId,
        coverage_months: application.coverage_months,
        valid_until: validUntil.toISOString().slice(0, 10)
      });

    if (profileErr) throw profileErr;

    // 4. Mark the application as completed and link the member account
    const { error: updateErr } = await supabase
      .from('applications')
      .update({
        status: 'completed',
        verification_email_sent_by: req.user.sub,
        verification_email_sent_at: new Date().toISOString(),
        member_user_id: newUser.id,
        generated_password: tempPassword
      })
      .eq('id', id);

    if (updateErr) throw updateErr;

    await logEvent({
      applicationId: id,
      fromStatus: 'awaiting_email_verification',
      toStatus: 'completed',
      actorUserId: req.user.sub,
      note: `Member account created (${memberId}). Verification email sent.`
    });

    const loginUrl = env.appTrackingBaseUrl.replace('/application-status', '/login');

    await sendEmail({
      to: application.email,
      toName: application.first_name,
      subject: 'Your PAMET Cavite Chapter Account is Ready',
      html: accountCreatedTemplate({
        applicantName: application.first_name,
        memberId,
        email: application.email,
        tempPassword,
        coverageMonths: application.coverage_months,
        validUntil: validUntil.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
        loginUrl
      })
    });

    return res.json({ message: 'Verification email sent. Member account created.', memberId });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to send verification email.' });
  }
});

// ── Private Messaging (shared across every role — member, trustee,
// treasurer, secretary, pro) ─────────────────────────────────────────────
attachMessagingRoutes(router);

module.exports = router;
