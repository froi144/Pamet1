const express = require('express');
const router = express.Router();

const supabase = require('../config/supabase');
const upload = require('../middleware/upload');
const { uploadFile, getSignedUrl } = require('../services/storage');
const { generateApplicationNo, calculateAmountDue } = require('../utils/idGenerators');
const { logEvent } = require('../utils/events');
const env = require('../config/env');
const { sendEmail, applicationSubmittedTemplate } = require('../services/mailer');

const REQUIRED_FIELDS = [
  'lastName', 'firstName', 'email', 'mobileNumber',
  'city', 'completeAddress', 'coverage'
];

/**
 * POST /api/public/applications
 * Guest submits the membership application form (multipart/form-data).
 */
router.post(
  '/applications',
  upload.fields([{ name: 'idPicture', maxCount: 1 }, { name: 'proofOfPayment', maxCount: 1 }]),
  async (req, res) => {
    try {
      const body = req.body;

      for (const field of REQUIRED_FIELDS) {
        if (!body[field] || String(body[field]).trim() === '') {
          return res.status(400).json({ error: `Missing required field: ${field}` });
        }
      }

      if (body.consent !== 'true' && body.consent !== 'on') {
        return res.status(400).json({ error: 'You must agree to the Privacy Policy to submit this form.' });
      }

      const idPictureFile = req.files?.idPicture?.[0];
      const proofFile = req.files?.proofOfPayment?.[0];

      if (!idPictureFile) return res.status(400).json({ error: 'ID Picture is required.' });
      if (!proofFile) return res.status(400).json({ error: 'Proof of Payment is required.' });

      const coverageMonths = parseInt(body.coverage, 10);
      if (!Number.isInteger(coverageMonths) || coverageMonths < 12 || coverageMonths > 60 || coverageMonths % 12 !== 0) {
        return res.status(400).json({ error: 'Coverage must be between 1 and 5 years.' });
      }

      const applicationNo = await generateApplicationNo();
      const amountDue = calculateAmountDue(coverageMonths);

      const idPicturePath = await uploadFile(
        idPictureFile.buffer, idPictureFile.originalname, idPictureFile.mimetype, 'id-pictures'
      );
      const proofPath = await uploadFile(
        proofFile.buffer, proofFile.originalname, proofFile.mimetype, 'proof-of-payment'
      );

      const { data: application, error } = await supabase
        .from('applications')
        .insert({
          application_no: applicationNo,
          status: 'submitted',
          last_name: body.lastName,
          first_name: body.firstName,
          middle_name: body.middleName || null,
          name_suffix: body.nameSuffix || null,
          profession_suffix: body.professionSuffix || null,
          email: body.email,
          mobile_number: body.mobileNumber,
          province: body.province || 'Cavite',
          city: body.city,
          complete_address: body.completeAddress,
          chapter: body.chapter || 'Cavite Chapter',
          coverage_months: coverageMonths,
          amount_due: amountDue,
          id_picture_path: idPicturePath,
          proof_of_payment_path: proofPath
        })
        .select()
        .single();

      if (error) throw error;

      await logEvent({
        applicationId: application.id,
        fromStatus: null,
        toStatus: 'submitted',
        note: 'Application submitted by guest.'
      });

      // Move to requirements_review immediately (submission itself is step 1; review starts now)
      await supabase
        .from('applications')
        .update({ status: 'requirements_review' })
        .eq('id', application.id);

      await logEvent({
        applicationId: application.id,
        fromStatus: 'submitted',
        toStatus: 'requirements_review',
        note: 'Queued for trustee review.'
      });

      const trackingUrl = `${env.appTrackingBaseUrl}?applicationNo=${encodeURIComponent(applicationNo)}`;

      try {
        await sendEmail({
          to: body.email,
          toName: body.firstName,
          subject: `PAMET Cavite — Application Received (${applicationNo})`,
          html: applicationSubmittedTemplate({
            applicantName: body.firstName,
            applicationNo,
            trackingUrl
          })
        });
      } catch (emailErr) {
        // Don't fail the whole request if email delivery has an issue — log and continue.
        console.error('Failed to send submission email:', emailErr.message);
      }

      return res.status(201).json({
        applicationNo,
        filedAt: application.filed_at,
        trackingUrl
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to submit application.' });
    }
  }
);

/**
 * GET /api/public/applications/:applicationNo
 * Guest/applicant tracking lookup — no auth, but only returns non-sensitive status info.
 */
router.get('/applications/:applicationNo', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .select(`
        application_no, status, first_name, filed_at, coverage_months, amount_due,
        requirements_rejection_reason, payment_rejection_reason, pamet_account_status
      `)
      .eq('application_no', req.params.applicationNo)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Application not found.' });

    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch application status.' });
  }
});

/**
 * GET /api/public/applications/:applicationNo/details
 * Returns the full editable form fields so the applicant can fix and resubmit.
 * Only allowed while the application is in a rejected state.
 */
router.get('/applications/:applicationNo/details', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .select(`
        id, application_no, status, last_name, first_name, middle_name, name_suffix,
        profession_suffix, email, mobile_number, province, city, complete_address,
        chapter, coverage_months, amount_due, requirements_rejection_reason, payment_rejection_reason
      `)
      .eq('application_no', req.params.applicationNo)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Application not found.' });

    if (!['requirements_rejected', 'payment_rejected'].includes(data.status)) {
      return res.status(403).json({ error: 'Editing is only available while corrections are requested.' });
    }

    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch application details.' });
  }
});

/**
 * PATCH /api/public/applications/:applicationNo/resubmit
 * Applicant fixes their details (and optionally re-uploads documents) after a rejection.
 * Sends the application back into the review queue it was rejected from.
 */
router.patch(
  '/applications/:applicationNo/resubmit',
  upload.fields([{ name: 'idPicture', maxCount: 1 }, { name: 'proofOfPayment', maxCount: 1 }]),
  async (req, res) => {
    try {
      const { data: application, error: fetchErr } = await supabase
        .from('applications')
        .select('id, status')
        .eq('application_no', req.params.applicationNo)
        .maybeSingle();

      if (fetchErr) throw fetchErr;
      if (!application) return res.status(404).json({ error: 'Application not found.' });

      if (!['requirements_rejected', 'payment_rejected'].includes(application.status)) {
        return res.status(409).json({ error: 'This application is not awaiting correction.' });
      }

      const body = req.body;
      for (const field of REQUIRED_FIELDS) {
        if (!body[field] || String(body[field]).trim() === '') {
          return res.status(400).json({ error: `Missing required field: ${field}` });
        }
      }

      const coverageMonths = parseInt(body.coverage, 10);
      if (!Number.isInteger(coverageMonths) || coverageMonths < 12 || coverageMonths > 60 || coverageMonths % 12 !== 0) {
        return res.status(400).json({ error: 'Coverage must be between 1 and 5 years.' });
      }

      const updates = {
        last_name: body.lastName,
        first_name: body.firstName,
        middle_name: body.middleName || null,
        name_suffix: body.nameSuffix || null,
        profession_suffix: body.professionSuffix || null,
        email: body.email,
        mobile_number: body.mobileNumber,
        city: body.city,
        complete_address: body.completeAddress,
        coverage_months: coverageMonths,
        amount_due: calculateAmountDue(coverageMonths)
      };

      const idPictureFile = req.files?.idPicture?.[0];
      const proofFile = req.files?.proofOfPayment?.[0];

      if (idPictureFile) {
        updates.id_picture_path = await uploadFile(
          idPictureFile.buffer, idPictureFile.originalname, idPictureFile.mimetype, 'id-pictures'
        );
      }
      if (proofFile) {
        updates.proof_of_payment_path = await uploadFile(
          proofFile.buffer, proofFile.originalname, proofFile.mimetype, 'proof-of-payment'
        );
      }

      // Send back to the stage it was rejected from. Keep the rejection reason as a
      // record of what was corrected — it's cleared later when the reviewer approves.
      const returnStatus = application.status === 'payment_rejected' ? 'payment_verification' : 'requirements_review';
      updates.status = returnStatus;

      const { error: updateErr } = await supabase
        .from('applications')
        .update(updates)
        .eq('id', application.id);

      if (updateErr) throw updateErr;

      await logEvent({
        applicationId: application.id,
        fromStatus: application.status,
        toStatus: returnStatus,
        note: 'Applicant corrected and resubmitted their application.'
      });

      return res.json({ message: 'Application updated and resubmitted for review.', status: returnStatus });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to resubmit application.' });
    }
  }
);

/**
 * GET /api/public/announcements
 * Published, non-expired announcements visible to everyone (guest homepage).
 */
router.get('/announcements', async (req, res) => {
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
 * GET /api/public/events
 * GET /api/public/events?scope=past
 * Events visible to everyone (guest homepage). "Upcoming" is determined by
 * the real event date (not just status), so an event automatically moves to
 * "past" once its date has elapsed, and no example/mock data is ever mixed in.
 */
router.get('/events', async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const scope = req.query.scope === 'past' ? 'past' : 'upcoming';

    let query = supabase.from('events').select('*').neq('status', 'cancelled');
    if (scope === 'past') {
      query = query.lt('event_date', today).order('event_date', { ascending: false }).limit(12);
    } else {
      query = query.gte('event_date', today).order('event_date', { ascending: true });
    }

    const { data, error } = await query;
    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch events.' });
  }
});

/**
 * GET /api/public/documents/signed-url?path=...
 * Generic helper to view public-facing announcement/event images.
 */
router.get('/documents/signed-url', async (req, res) => {
  try {
    const { path } = req.query;
    if (!path) return res.status(400).json({ error: 'path is required.' });
    const url = await getSignedUrl(path);
    return res.json({ url });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to generate signed URL.' });
  }
});

module.exports = router;
