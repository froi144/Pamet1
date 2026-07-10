const express = require('express');
const router = express.Router();

const supabase = require('../config/supabase');
const { authenticate, requireRole } = require('../middleware/authenticate');
const upload = require('../middleware/upload');
const { uploadFile, getSignedUrl } = require('../services/storage');
const attachMessagingRoutes = require('../utils/attachMessagingRoutes');

router.use(authenticate, requireRole('pro'));

/**
 * GET /api/pro/profile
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
 * POST /api/pro/profile/avatar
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

// ── CPD Activities ────────────────────────────────────────────────────────

/**
 * GET /api/pro/cpd-activities
 */
router.get('/cpd-activities', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('cpd_activities')
      .select('*')
      .order('activity_date', { ascending: true });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch CPD activities.' });
  }
});

/**
 * POST /api/pro/cpd-activities
 * multipart/form-data: title, description, venue, activityDate, startTime, endTime,
 *                       units, capacity, status, image (optional)
 */
router.post('/cpd-activities', upload.single('image'), async (req, res) => {
  try {
    const { title, description, venue, activityDate, startTime, endTime, units, capacity, status } = req.body;

    if (!title || !venue || !activityDate || !units) {
      return res.status(400).json({ error: 'Title, venue, activity date, and units are required.' });
    }

    let imagePath = null;
    if (req.file) {
      imagePath = await uploadFile(req.file.buffer, req.file.originalname, req.file.mimetype, 'cpd-activities');
    }

    const { data, error } = await supabase
      .from('cpd_activities')
      .insert({
        title,
        description: description || null,
        venue,
        activity_date: activityDate,
        start_time: startTime || null,
        end_time: endTime || null,
        units: parseFloat(units),
        capacity: capacity ? parseInt(capacity, 10) : null,
        status: status || 'upcoming',
        image_path: imagePath,
        created_by: req.user.sub
      })
      .select()
      .single();

    if (error) throw error;
    return res.status(201).json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to create CPD activity.' });
  }
});

/**
 * PATCH /api/pro/cpd-activities/:id
 */
router.patch('/cpd-activities/:id', upload.single('image'), async (req, res) => {
  try {
    const { title, description, venue, activityDate, startTime, endTime, units, capacity, status } = req.body;
    const updates = {};

    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (venue !== undefined) updates.venue = venue;
    if (activityDate !== undefined) updates.activity_date = activityDate;
    if (startTime !== undefined) updates.start_time = startTime;
    if (endTime !== undefined) updates.end_time = endTime;
    if (units !== undefined) updates.units = parseFloat(units);
    if (capacity !== undefined) updates.capacity = capacity ? parseInt(capacity, 10) : null;
    if (status !== undefined) updates.status = status;

    if (req.file) {
      updates.image_path = await uploadFile(req.file.buffer, req.file.originalname, req.file.mimetype, 'cpd-activities');
    }

    const { data, error } = await supabase
      .from('cpd_activities')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'CPD activity not found.' });
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to update CPD activity.' });
  }
});

/**
 * DELETE /api/pro/cpd-activities/:id
 * (Used for "Cancel Activity" — cancels rather than hard-deletes if participants exist.)
 */
router.delete('/cpd-activities/:id', async (req, res) => {
  try {
    const { error } = await supabase
      .from('cpd_activities')
      .update({ status: 'closed' })
      .eq('id', req.params.id);

    if (error) throw error;
    return res.json({ message: 'CPD activity cancelled.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to cancel CPD activity.' });
  }
});

/**
 * GET /api/pro/cpd-participants
 * All participants across all CPD activities (for the Participant Records list + dashboard stats).
 */
router.get('/cpd-participants', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('cpd_participants')
      .select('id, attendance_status, certificate_path, member_user_id, cpd_activity_id, users:member_user_id (full_name, email), cpd_activities:cpd_activity_id (title, activity_date, units)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch participants.' });
  }
});

/**
 * GET /api/pro/stats
 * Aggregate real numbers for the PRO dashboard overview cards.
 */
router.get('/stats', async (req, res) => {
  try {
    const [{ count: totalMembers }, { count: activeCpdCount }, { count: totalParticipants }, { count: announcementsCount }, { count: eventsCount }] = await Promise.all([
      supabase.from('users').select('id', { count: 'exact', head: true }).eq('role', 'member'),
      supabase.from('cpd_activities').select('id', { count: 'exact', head: true }).in('status', ['open', 'upcoming']),
      supabase.from('cpd_participants').select('id', { count: 'exact', head: true }),
      supabase.from('announcements').select('id', { count: 'exact', head: true }).eq('status', 'published'),
      supabase.from('events').select('id', { count: 'exact', head: true }).in('status', ['upcoming', 'active', 'planning'])
    ]);

    return res.json({
      totalMembers: totalMembers || 0,
      activeCpdCount: activeCpdCount || 0,
      totalParticipants: totalParticipants || 0,
      announcementsCount: announcementsCount || 0,
      eventsCount: eventsCount || 0
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch stats.' });
  }
});

/**
 * GET /api/pro/cpd-activities/:id/participants
 */
router.get('/cpd-activities/:id/participants', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('cpd_participants')
      .select('id, attendance_status, certificate_path, member_user_id, users:member_user_id (full_name, email)')
      .eq('cpd_activity_id', req.params.id);

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch participants.' });
  }
});

/**
 * PATCH /api/pro/cpd-participants/:id
 * Body: { attendanceStatus }  -- 'registered' | 'attended' | 'absent'
 */
router.patch('/cpd-participants/:id', async (req, res) => {
  try {
    const { attendanceStatus } = req.body;
    const { data, error } = await supabase
      .from('cpd_participants')
      .update({ attendance_status: attendanceStatus })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to update attendance.' });
  }
});

/**
 * POST /api/pro/cpd-participants/:id/certificate
 * multipart/form-data: certificate (image/pdf)
 */
router.post('/cpd-participants/:id/certificate', upload.single('certificate'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Certificate file is required.' });

    const path = await uploadFile(req.file.buffer, req.file.originalname, req.file.mimetype, 'cpd-certificates');

    const { data, error } = await supabase
      .from('cpd_participants')
      .update({ certificate_path: path })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to upload certificate.' });
  }
});

// ── Announcements ────────────────────────────────────────────────────────

/**
 * GET /api/pro/announcements
 */
router.get('/announcements', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .order('publish_date', { ascending: false });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch announcements.' });
  }
});

/**
 * POST /api/pro/announcements
 * multipart/form-data: title, category, body, visibility, publishDate, expiryDate,
 *                       status ('draft' | 'published'), image (optional)
 */
router.post('/announcements', upload.single('image'), async (req, res) => {
  try {
    const { title, category, body, visibility, publishDate, expiryDate, status } = req.body;

    if (!title || !body || !publishDate) {
      return res.status(400).json({ error: 'Title, body, and publish date are required.' });
    }

    let imagePath = null;
    if (req.file) {
      imagePath = await uploadFile(req.file.buffer, req.file.originalname, req.file.mimetype, 'announcements');
    }

    const { data, error } = await supabase
      .from('announcements')
      .insert({
        title,
        category: category || 'General Announcement',
        body,
        visibility: visibility || 'Visible to All',
        publish_date: publishDate,
        expiry_date: expiryDate || null,
        status: status === 'draft' ? 'draft' : 'published',
        image_path: imagePath,
        created_by: req.user.sub
      })
      .select()
      .single();

    if (error) throw error;
    return res.status(201).json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to create announcement.' });
  }
});

/**
 * PATCH /api/pro/announcements/:id
 */
router.patch('/announcements/:id', upload.single('image'), async (req, res) => {
  try {
    const { title, category, body, visibility, publishDate, expiryDate, status } = req.body;
    const updates = {};

    if (title !== undefined) updates.title = title;
    if (category !== undefined) updates.category = category;
    if (body !== undefined) updates.body = body;
    if (visibility !== undefined) updates.visibility = visibility;
    if (publishDate !== undefined) updates.publish_date = publishDate;
    if (expiryDate !== undefined) updates.expiry_date = expiryDate || null;
    if (status !== undefined) updates.status = status;

    if (req.file) {
      updates.image_path = await uploadFile(req.file.buffer, req.file.originalname, req.file.mimetype, 'announcements');
    }

    const { data, error } = await supabase
      .from('announcements')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Announcement not found.' });
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to update announcement.' });
  }
});

/**
 * POST /api/pro/announcements/:id/unpublish
 */
router.post('/announcements/:id/unpublish', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('announcements')
      .update({ status: 'unpublished' })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to unpublish announcement.' });
  }
});

/**
 * GET /api/pro/documents/signed-url?path=...
 * Generic helper to view uploaded CPD/announcement images or certificates.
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

// ── Events (Manage Events / "Add Event") ────────────────────────────────────

/**
 * GET /api/pro/events
 */
router.get('/events', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('event_date', { ascending: true });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch events.' });
  }
});

/**
 * POST /api/pro/events
 * multipart/form-data: title, description, location, eventDate, volunteersNeeded, status, image (optional)
 */
router.post('/events', upload.single('image'), async (req, res) => {
  try {
    const { title, description, location, eventDate, volunteersNeeded, status } = req.body;

    if (!title || !location || !eventDate) {
      return res.status(400).json({ error: 'Title, location, and event date are required.' });
    }

    let imagePath = null;
    if (req.file) {
      imagePath = await uploadFile(req.file.buffer, req.file.originalname, req.file.mimetype, 'events');
    }

    const { data, error } = await supabase
      .from('events')
      .insert({
        title,
        description: description || null,
        location,
        event_date: eventDate,
        volunteers_needed: volunteersNeeded ? parseInt(volunteersNeeded, 10) : null,
        status: status || 'upcoming',
        image_path: imagePath,
        created_by: req.user.sub
      })
      .select()
      .single();

    if (error) throw error;
    return res.status(201).json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to create event.' });
  }
});

/**
 * PATCH /api/pro/events/:id
 */
router.patch('/events/:id', upload.single('image'), async (req, res) => {
  try {
    const { title, description, location, eventDate, volunteersNeeded, status } = req.body;
    const updates = {};

    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (location !== undefined) updates.location = location;
    if (eventDate !== undefined) updates.event_date = eventDate;
    if (volunteersNeeded !== undefined) updates.volunteers_needed = volunteersNeeded ? parseInt(volunteersNeeded, 10) : null;
    if (status !== undefined) updates.status = status;

    if (req.file) {
      updates.image_path = await uploadFile(req.file.buffer, req.file.originalname, req.file.mimetype, 'events');
    }

    const { data, error } = await supabase
      .from('events')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Event not found.' });
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to update event.' });
  }
});

/**
 * GET /api/pro/events/:id/volunteers
 * Members who registered/volunteered for this event.
 */
router.get('/events/:id/volunteers', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('event_volunteers')
      .select('id, registered_at, member_user_id, users:member_user_id (full_name, email)')
      .eq('event_id', req.params.id)
      .order('registered_at', { ascending: true });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch volunteers.' });
  }
});

/**
 * GET /api/pro/volunteers
 * All volunteer sign-ups across all events (for the "Manage Volunteer" list + filter).
 */
router.get('/volunteers', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('event_volunteers')
      .select('id, registered_at, event_id, member_user_id, users:member_user_id (full_name, email), events:event_id (title, event_date)')
      .order('registered_at', { ascending: false });

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch volunteers.' });
  }
});

// ── Private Messaging (shared across every role — member, trustee,
// treasurer, secretary, pro) ─────────────────────────────────────────────
attachMessagingRoutes(router);

module.exports = router;
