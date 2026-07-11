const express = require('express');
const router = express.Router();

const supabase = require('../config/supabase');
const { comparePassword, hashPassword, signToken } = require('../services/auth');
const { authenticate } = require('../middleware/authenticate');
const { sendEmail, passwordResetTemplate } = require('../services/mailer');
const { checkIp, checkEmailLock, recordFailedAttempt, resetAttempts } = require('../middleware/loginRateLimit');

/**
 * POST /api/auth/login
 * Body: { email, password }
 * Works for all roles: member, trustee, treasurer, secretary, pro.
 * Protected against brute-force guessing by an IP throttle and a
 * per-email lockout (see middleware/loginRateLimit.js).
 */
router.post('/login', checkIp, checkEmailLock, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, password_hash, role, full_name')
      .eq('email', email.toLowerCase().trim())
      .maybeSingle();

    if (error) throw error;
    if (!user) {
      const { attemptsRemaining, locked, retryAfterSeconds } = recordFailedAttempt(email);
      return res.status(401).json({ error: 'Invalid email or password.', attemptsRemaining, locked, retryAfterSeconds });
    }

    const passwordOk = await comparePassword(password, user.password_hash);
    if (!passwordOk) {
      const { attemptsRemaining, locked, retryAfterSeconds } = recordFailedAttempt(email);
      return res.status(401).json({ error: 'Invalid email or password.', attemptsRemaining, locked, retryAfterSeconds });
    }

    resetAttempts(email);
    const token = signToken(user);

    return res.json({
      token,
      user: { id: user.id, email: user.email, role: user.role, fullName: user.full_name }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Login failed.' });
  }
});

/**
 * POST /api/auth/heartbeat
 * Called periodically by any logged-in dashboard to mark the user as
 * "active now" for the Private Messages online-status dot.
 */
router.post('/heartbeat', authenticate, async (req, res) => {
  try {
    const { error } = await supabase
      .from('users')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', req.user.sub);

    if (error) throw error;
    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to record heartbeat.' });
  }
});

/**
 * POST /api/auth/forgot-password
 * Body: { email }
 * Sends a 6-digit verification code to the registered email if it exists.
 * Always responds generically so this can't be used to probe which emails
 * are registered.
 */
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({ error: 'Email is required.' });
    }

    const genericMessage = 'If an account exists with that email, a verification code has been sent.';

    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, full_name')
      .eq('email', email.toLowerCase().trim())
      .maybeSingle();

    if (error) throw error;
    if (!user) return res.json({ message: genericMessage });

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const { error: insertErr } = await supabase
      .from('password_reset_codes')
      .insert({ user_id: user.id, code, expires_at: expiresAt });

    if (insertErr) throw insertErr;

    try {
      await sendEmail({
        to: user.email,
        toName: user.full_name,
        subject: 'PAMET Cavite — Password Reset Code',
        html: passwordResetTemplate({ fullName: user.full_name, code })
      });
    } catch (emailErr) {
      console.error('Failed to send password reset email:', emailErr.message);
    }

    return res.json({ message: genericMessage });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to process request.' });
  }
});

/**
 * POST /api/auth/reset-password
 * Body: { email, code, newPassword }
 * Verifies the emailed code and sets a new password.
 */
router.post('/reset-password', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ error: 'Email, code, and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const { data: user, error: userErr } = await supabase
      .from('users')
      .select('id')
      .eq('email', email.toLowerCase().trim())
      .maybeSingle();

    if (userErr) throw userErr;
    if (!user) return res.status(400).json({ error: 'Invalid or expired verification code.' });

    const { data: resetCode, error: codeErr } = await supabase
      .from('password_reset_codes')
      .select('id, expires_at, used_at')
      .eq('user_id', user.id)
      .eq('code', code.trim())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (codeErr) throw codeErr;
    if (!resetCode || resetCode.used_at || new Date(resetCode.expires_at) < new Date()) {
      return res.status(400).json({ error: 'Invalid or expired verification code.' });
    }

    const passwordHash = await hashPassword(newPassword);

    const { error: updateErr } = await supabase
      .from('users')
      .update({ password_hash: passwordHash })
      .eq('id', user.id);

    if (updateErr) throw updateErr;

    await supabase
      .from('password_reset_codes')
      .update({ used_at: new Date().toISOString() })
      .eq('id', resetCode.id);

    return res.json({ message: 'Your password has been reset. You can now log in with your new password.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to reset password.' });
  }
});

module.exports = router;
