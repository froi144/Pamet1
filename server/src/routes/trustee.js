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

router.use(authenticate, requireRole('trustee'));

/**
 * GET /api/trustee/profile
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
 * POST /api/trustee/profile/avatar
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
 * GET /api/trustee/documents/signed-url?path=...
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
 * GET /api/trustee/applications
 * List fresh applications awaiting requirements review for the first time.
 * Applications that were rejected and later resubmitted stay out of this
 * queue — they show up in /trustee/corrections (as "Resubmitted") instead,
 * so a given application is never listed in both places at once.
 */
router.get('/applications', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .eq('status', 'requirements_review')
      .is('requirements_reviewed_by', null)
      .order('filed_at', { ascending: true });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch applications.' });
  }
});

/**
 * GET /api/trustee/application-stats
 * Count of fresh submissions no trustee has looked at yet, for the Review
 * Applications stat card.
 */
router.get('/application-stats', async (req, res) => {
  try {
    const { count, error } = await supabase
      .from('applications')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'requirements_review')
      .is('requirements_reviewed_by', null);

    if (error) throw error;
    return res.json({ notYetReviewed: count || 0 });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch application stats.' });
  }
});

/**
 * GET /api/trustee/corrections
 * Every application any trustee has ever sent back for correction — whether
 * still awaiting resubmission or already resubmitted — so the whole trustee
 * team can see this history, not just whoever issued the original rejection.
 */
router.get('/corrections', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .not('requirements_rejection_reason', 'is', null)
      .order('requirements_reviewed_at', { ascending: false });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch correction requests.' });
  }
});

/**
 * GET /api/trustee/applications/:id/documents
 * Returns short-lived signed URLs for the uploaded ID picture (trustees review identity + info here).
 */
router.get('/applications/:id/documents', async (req, res) => {
  try {
    const { data: application, error } = await supabase
      .from('applications')
      .select('id_picture_path')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) throw error;
    if (!application) return res.status(404).json({ error: 'Application not found.' });

    const idPictureUrl = await getSignedUrl(application.id_picture_path);
    return res.json({ idPictureUrl });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to load documents.' });
  }
});

/**
 * POST /api/trustee/applications/:id/approve
 * Advances the application to payment_verification.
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
    if (application.status !== 'requirements_review') {
      return res.status(409).json({ error: 'Application is not awaiting requirements review.' });
    }

    const { error } = await supabase
      .from('applications')
      .update({
        status: 'payment_verification',
        requirements_reviewed_by: req.user.sub,
        requirements_reviewed_at: new Date().toISOString(),
        requirements_rejection_reason: null
      })
      .eq('id', id);

    if (error) throw error;

    await logEvent({
      applicationId: id,
      fromStatus: 'requirements_review',
      toStatus: 'payment_verification',
      actorUserId: req.user.sub,
      note: 'Requirements approved by trustee.'
    });

    return res.json({ message: 'Application approved and moved to payment verification.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to approve application.' });
  }
});

/**
 * POST /api/trustee/applications/:id/reject
 * Body: { reason }
 * Sends the applicant back to fix their details; applicant must resubmit.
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
    if (application.status !== 'requirements_review') {
      return res.status(409).json({ error: 'Application is not awaiting requirements review.' });
    }

    const { error } = await supabase
      .from('applications')
      .update({
        status: 'requirements_rejected',
        requirements_reviewed_by: req.user.sub,
        requirements_reviewed_at: new Date().toISOString(),
        requirements_rejection_reason: reason.trim()
      })
      .eq('id', id);

    if (error) throw error;

    await logEvent({
      applicationId: id,
      fromStatus: 'requirements_review',
      toStatus: 'requirements_rejected',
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
          stage: 'Requirements Review',
          reason: reason.trim(),
          trackingUrl
        })
      });
    } catch (emailErr) {
      console.error('Failed to send rejection email:', emailErr.message);
    }

    return res.json({ message: 'Application rejected. Applicant has been notified to resubmit.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to reject application.' });
  }
});

// Statuses a trustee may still hand-adjust from the Update Status page —
// once the treasurer/secretary act further (payment_rejected, secretary_check,
// completed, ...) it's out of the trustee's hands.
const TRUSTEE_MANAGEABLE_STATUSES = ['requirements_review', 'requirements_rejected', 'payment_verification'];

/**
 * GET /api/trustee/applications/manageable
 * Every application still within the trustee's reach — Under Review,
 * Correction Needed, or Approved (sitting at payment verification, not yet
 * touched by the treasurer) — for the Update Status page.
 */
router.get('/applications/manageable', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .in('status', TRUSTEE_MANAGEABLE_STATUSES)
      .order('filed_at', { ascending: true });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch applications.' });
  }
});

/**
 * POST /api/trustee/applications/:id/set-status
 * Body: { targetStatus: 'requirements_review' | 'requirements_rejected' | 'payment_verification', reason? }
 * Manual override for the Update Status page — moves an application between
 * Under Review / Correction Needed / Approved, reusing the same notification
 * + audit-log behavior as the normal Approve/Reject actions.
 */
router.post('/applications/:id/set-status', async (req, res) => {
  try {
    const { id } = req.params;
    const { targetStatus, reason } = req.body;

    if (!TRUSTEE_MANAGEABLE_STATUSES.includes(targetStatus)) {
      return res.status(400).json({ error: 'Invalid target status.' });
    }
    if (targetStatus === 'requirements_rejected' && (!reason || !reason.trim())) {
      return res.status(400).json({ error: 'A rejection reason is required for Correction Needed.' });
    }

    const { data: application, error: fetchErr } = await supabase
      .from('applications')
      .select('id, status, email, first_name, application_no')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!application) return res.status(404).json({ error: 'Application not found.' });
    if (!TRUSTEE_MANAGEABLE_STATUSES.includes(application.status)) {
      return res.status(409).json({ error: 'This application is no longer manageable by a trustee.' });
    }

    const updates = { status: targetStatus };
    if (targetStatus === 'requirements_review') {
      updates.requirements_reviewed_by = null;
      updates.requirements_reviewed_at = null;
      updates.requirements_rejection_reason = null;
    } else if (targetStatus === 'requirements_rejected') {
      updates.requirements_reviewed_by = req.user.sub;
      updates.requirements_reviewed_at = new Date().toISOString();
      updates.requirements_rejection_reason = reason.trim();
    } else if (targetStatus === 'payment_verification') {
      updates.requirements_reviewed_by = req.user.sub;
      updates.requirements_reviewed_at = new Date().toISOString();
      updates.requirements_rejection_reason = null;
    }

    const { error } = await supabase.from('applications').update(updates).eq('id', id);
    if (error) throw error;

    await logEvent({
      applicationId: id,
      fromStatus: application.status,
      toStatus: targetStatus,
      actorUserId: req.user.sub,
      note: targetStatus === 'requirements_rejected' ? reason.trim() : 'Manually updated by trustee.'
    });

    if (targetStatus === 'requirements_rejected') {
      const trackingUrl = `${env.appTrackingBaseUrl}?applicationNo=${encodeURIComponent(application.application_no)}`;
      try {
        await sendEmail({
          to: application.email,
          toName: application.first_name,
          subject: `Action Needed — Application ${application.application_no}`,
          html: rejectionTemplate({
            applicantName: application.first_name,
            applicationNo: application.application_no,
            stage: 'Requirements Review',
            reason: reason.trim(),
            trackingUrl
          })
        });
      } catch (emailErr) {
        console.error('Failed to send rejection email:', emailErr.message);
      }
    }

    return res.json({ message: 'Status updated.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to update status.' });
  }
});

// Coarse status → dashboard bucket. 'submitted' is transient (public.js
// advances it to 'requirements_review' in the same request) so it's folded
// into "Under Review" here. "Rejected" means the same thing as Reject
// History — sent back for correction and not yet resubmitted. Anything past
// requirements review (payment verification onward, including downstream
// payment/secretary rejections) counts as "Approved" since the trustee's own
// requirements-review decision was a yes.
function trusteeStatusBucket(status) {
  if (status === 'requirements_rejected') return 'rejected';
  if (status === 'requirements_review' || status === 'submitted') return 'underReview';
  return 'approved';
}

/**
 * GET /api/trustee/dashboard-summary
 * Every real number/list shown on the trustee dashboard, in one round trip.
 */
router.get('/dashboard-summary', async (req, res) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      pendingAll,
      pendingToday,
      approvedThisMonth,
      correctionsRequested,
      totalMembers,
      unreviewedStale,
      unreviewedOverdue,
      monthCohort,
      lastMonthCohort,
      recentApplications,
      recentEvents
    ] = await Promise.all([
      supabase.from('applications').select('id', { count: 'exact', head: true }).eq('status', 'requirements_review'),
      supabase.from('applications').select('id', { count: 'exact', head: true }).eq('status', 'requirements_review').gte('filed_at', startOfToday.toISOString()),
      supabase.from('applications').select('id', { count: 'exact', head: true })
        .not('requirements_reviewed_by', 'is', null).is('requirements_rejection_reason', null)
        .gte('requirements_reviewed_at', startOfMonth.toISOString()),
      supabase.from('applications').select('id', { count: 'exact', head: true }).eq('status', 'requirements_rejected'),
      supabase.from('users').select('id', { count: 'exact', head: true }).eq('role', 'member'),
      supabase.from('applications').select('id', { count: 'exact', head: true })
        .eq('status', 'requirements_review').is('requirements_reviewed_by', null).lte('filed_at', threeDaysAgo.toISOString()),
      supabase.from('applications').select('id', { count: 'exact', head: true })
        .eq('status', 'requirements_review').is('requirements_reviewed_by', null).lte('filed_at', sevenDaysAgo.toISOString()),
      supabase.from('applications').select('status, filed_at, requirements_reviewed_at').gte('filed_at', startOfMonth.toISOString()),
      supabase.from('applications').select('id', { count: 'exact', head: true })
        .gte('filed_at', startOfLastMonth.toISOString()).lt('filed_at', startOfMonth.toISOString()),
      supabase.from('applications').select('id, application_no, first_name, middle_name, last_name, status, filed_at')
        .order('filed_at', { ascending: false }).limit(5),
      supabase.from('application_events')
        .select('id, from_status, to_status, created_at, applications(first_name, middle_name, last_name)')
        .order('created_at', { ascending: false }).limit(15)
    ]);

    const errored = [pendingAll, pendingToday, approvedThisMonth, correctionsRequested, totalMembers,
      unreviewedStale, unreviewedOverdue, monthCohort, lastMonthCohort, recentApplications, recentEvents]
      .find((r) => r.error);
    if (errored) throw errored.error;

    // This month's submitted-application cohort, bucketed by current status
    // — powers the Screening Summary and Monthly Overview panels.
    const buckets = { underReview: 0, approved: 0, rejected: 0 };
    monthCohort.data.forEach((app) => { buckets[trusteeStatusBucket(app.status)]++; });
    const totalThisMonth = monthCohort.data.length;
    const processedThisMonth = buckets.approved + buckets.rejected;

    // Average calendar days from submission to the trustee's first review
    // decision, for this month's applications that have been reviewed.
    const reviewDurations = monthCohort.data
      .filter((app) => app.requirements_reviewed_at)
      .map((app) => (new Date(app.requirements_reviewed_at) - new Date(app.filed_at)) / (24 * 60 * 60 * 1000));
    const avgReviewDays = reviewDurations.length
      ? Math.round((reviewDurations.reduce((a, b) => a + b, 0) / reviewDurations.length) * 10) / 10
      : null;

    const lastMonthTotal = lastMonthCohort.count || 0;
    const vsLastMonth = totalThisMonth - lastMonthTotal;

    const actionRequired = [
      correctionsRequested.count > 0 && {
        key: 'corrections', count: correctionsRequested.count,
        title: `${correctionsRequested.count} application${correctionsRequested.count === 1 ? '' : 's'} need${correctionsRequested.count === 1 ? 's' : ''} corrections`,
        subtitle: 'Awaiting resubmission from applicants', icon: 'fa-file-upload', bg: '#fef3c7', color: '#d97706', section: 'corrections'
      },
      unreviewedStale.count > 0 && {
        key: 'unreviewed', count: unreviewedStale.count,
        title: `${unreviewedStale.count} application${unreviewedStale.count === 1 ? '' : 's'} unreviewed`,
        subtitle: 'Submitted 3+ days ago', icon: 'fa-clock', bg: '#fff7ed', color: '#ea580c', section: 'applications'
      },
      unreviewedOverdue.count > 0 && {
        key: 'overdue', count: unreviewedOverdue.count,
        title: `${unreviewedOverdue.count} application${unreviewedOverdue.count === 1 ? '' : 's'} overdue`,
        subtitle: 'Submitted 7+ days ago, needs initial review', icon: 'fa-exclamation-circle', bg: '#fef2f2', color: '#dc2626', section: 'applications'
      }
    ].filter(Boolean);

    // Recent Activity — skip the automatic submitted→requirements_review
    // hop (logged twice within the same request; the "submitted" entry
    // already tells that story) so the feed reads as real human actions.
    const activityLabels = {
      submitted: { icon: 'fa-user-plus', bg: '#ecfdf5', color: '#0c4206', text: (n) => `${n}'s application was submitted` },
      requirements_rejected: { icon: 'fa-exclamation-circle', bg: '#fef3c7', color: '#d97706', text: (n) => `${n} requested correction` },
      payment_verification: { icon: 'fa-check-double', bg: '#ecfdf5', color: '#0c4206', text: (n) => `${n}'s application approved` },
      payment_rejected: { icon: 'fa-times-circle', bg: '#fef2f2', color: '#dc2626', text: (n) => `${n}'s payment was rejected` },
      secretary_rejected: { icon: 'fa-times-circle', bg: '#fef2f2', color: '#dc2626', text: (n) => `${n}'s account check failed` },
      completed: { icon: 'fa-user-check', bg: '#ecfdf5', color: '#0c4206', text: (n) => `${n} is now a full member` }
    };
    const recentActivity = recentEvents.data
      .filter((ev) => !(ev.to_status === 'requirements_review' && ev.from_status === 'submitted'))
      .filter((ev) => activityLabels[ev.to_status])
      .slice(0, 5)
      .map((ev) => {
        const app = ev.applications || {};
        const name = [app.first_name, app.middle_name, app.last_name].filter(Boolean).join(' ') || 'An applicant';
        const cfg = activityLabels[ev.to_status];
        return { icon: cfg.icon, bg: cfg.bg, color: cfg.color, text: cfg.text(name), created_at: ev.created_at };
      });

    return res.json({
      stats: {
        pending: pendingAll.count || 0,
        pendingNewToday: pendingToday.count || 0,
        approvedThisMonth: approvedThisMonth.count || 0,
        correctionsRequested: correctionsRequested.count || 0,
        totalMembers: totalMembers.count || 0
      },
      recentApplications: recentApplications.data,
      screeningSummary: {
        total: totalThisMonth, processed: processedThisMonth, avgReviewDays, lastMonthTotal, vsLastMonth, ...buckets
      },
      actionRequired,
      monthlyOverview: {
        total: totalThisMonth,
        approved: buckets.approved,
        underReview: buckets.underReview,
        rejected: buckets.rejected,
        avgReviewDays,
        lastMonthTotal,
        vsLastMonth
      },
      recentActivity
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to load dashboard summary.' });
  }
});

// ── Private Messaging (shared across every role — member, trustee,
// treasurer, secretary, pro) ─────────────────────────────────────────────
attachMessagingRoutes(router);

module.exports = router;
