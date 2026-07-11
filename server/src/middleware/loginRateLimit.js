/**
 * Lightweight in-memory brute-force protection for the login endpoint.
 * Two layers:
 *  - Per-IP throttle: caps total login attempts from one device/network.
 *  - Per-email lockout: locks a specific account after repeated bad passwords,
 *    escalating the lockout the more times it happens in a row (30s, then 60s,
 *    then 60s again...), so an attacker can't just keep guessing one person's
 *    password forever.
 * State is process-local (no Redis/DB), which is fine for this app's scale;
 * it resets on server restart.
 */

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes — window for counting failed attempts
const MAX_ATTEMPTS_PER_IP = 20; // generous ceiling across all emails from one IP
const MAX_ATTEMPTS_PER_EMAIL = 5; // failed passwords allowed before a lockout kicks in
const LOCK_DURATIONS_MS = [30 * 1000, 60 * 1000]; // 1st lockout 30s, 2nd+ lockout 60s
const DORMANT_RESET_MS = 60 * 60 * 1000; // fully forget an email after an hour of no activity

const ipHits = new Map(); // ip -> { count, resetAt }
const emailFails = new Map(); // email -> { count, lockedUntil, lockoutLevel, lastActivityAt }

function normalizeEmail(email) {
  return (email || '').toLowerCase().trim();
}

function lockDurationFor(level) {
  const index = Math.min(level - 1, LOCK_DURATIONS_MS.length - 1);
  return LOCK_DURATIONS_MS[index];
}

/** Throttles total login attempts coming from a single IP address. */
function checkIp(req, res, next) {
  const ip = req.ip;
  const now = Date.now();

  let entry = ipHits.get(ip);
  if (!entry || entry.resetAt < now) {
    entry = { count: 0, resetAt: now + WINDOW_MS };
    ipHits.set(ip, entry);
  }

  entry.count += 1;
  if (entry.count > MAX_ATTEMPTS_PER_IP) {
    const retryAfterSeconds = Math.ceil((entry.resetAt - now) / 1000);
    res.set('Retry-After', String(retryAfterSeconds));
    return res.status(429).json({
      error: 'Too many login attempts from this device. Please try again later.',
      retryAfterSeconds
    });
  }

  return next();
}

/** Blocks login attempts for an email that is currently locked out. */
function checkEmailLock(req, res, next) {
  const email = normalizeEmail(req.body.email);
  if (!email) return next();

  const now = Date.now();
  const entry = emailFails.get(email);
  if (entry && entry.lockedUntil && entry.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil((entry.lockedUntil - now) / 1000);
    res.set('Retry-After', String(retryAfterSeconds));
    return res.status(423).json({
      error: 'Too many failed attempts. This account is temporarily locked.',
      locked: true,
      retryAfterSeconds
    });
  }

  return next();
}

/** Call after a failed password check. Returns attempts left / lockout info. */
function recordFailedAttempt(email) {
  const key = normalizeEmail(email);
  if (!key) return { attemptsRemaining: MAX_ATTEMPTS_PER_EMAIL, locked: false };

  const now = Date.now();
  let entry = emailFails.get(key);
  if (!entry || entry.lastActivityAt + DORMANT_RESET_MS < now) {
    entry = { count: 0, lockedUntil: null, lockoutLevel: 0, lastActivityAt: now };
  }

  entry.count += 1;
  entry.lastActivityAt = now;

  let locked = false;
  let retryAfterSeconds;
  if (entry.count >= MAX_ATTEMPTS_PER_EMAIL) {
    entry.lockoutLevel += 1;
    const durationMs = lockDurationFor(entry.lockoutLevel);
    entry.lockedUntil = now + durationMs;
    entry.count = 0; // next lockout cycle starts counting from zero again
    locked = true;
    retryAfterSeconds = Math.ceil(durationMs / 1000);
  }

  emailFails.set(key, entry);

  return {
    attemptsRemaining: Math.max(0, MAX_ATTEMPTS_PER_EMAIL - entry.count),
    locked,
    retryAfterSeconds
  };
}

/** Call after a successful login to clear any tracked failures/lockout level. */
function resetAttempts(email) {
  emailFails.delete(normalizeEmail(email));
}

// Periodic cleanup so the maps don't grow unbounded.
setInterval(() => {
  const now = Date.now();
  for (const [key, val] of ipHits) {
    if (val.resetAt < now) ipHits.delete(key);
  }
  for (const [key, val] of emailFails) {
    if (val.lastActivityAt + DORMANT_RESET_MS < now) emailFails.delete(key);
  }
}, 5 * 60 * 1000).unref();

module.exports = { checkIp, checkEmailLock, recordFailedAttempt, resetAttempts };
