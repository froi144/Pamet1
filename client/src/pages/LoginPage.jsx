import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';
import '../styles/login.css';

const ROLE_HOME = {
  member: '/member/dashboard',
  trustee: '/trustee/dashboard',
  treasurer: '/treasurer/dashboard',
  secretary: '/secretary/dashboard',
  pro: '/pro/dashboard'
};

// Show a human-verification prompt after this many failed attempts in a row.
const CAPTCHA_THRESHOLD = 2;

// Excludes visually-ambiguous characters (0/O, 1/I).
const CAPTCHA_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomCaptcha() {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)];
  }
  const glyphs = code.split('').map((ch) => ({
    ch,
    rotate: Math.floor(Math.random() * 30) - 15,
    offsetY: Math.floor(Math.random() * 10) - 5
  }));
  return { code, glyphs };
}

function formatCountdown(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  // Brute-force friction: local fail streak, a math verification challenge,
  // and a countdown when the server reports a lockout (per-account or per-IP).
  const [failCount, setFailCount] = useState(0);
  const [captcha, setCaptcha] = useState(null);
  const [captchaInput, setCaptchaInput] = useState('');
  const [attemptsRemaining, setAttemptsRemaining] = useState(null);
  const [lockedUntil, setLockedUntil] = useState(null);
  const [lockSecondsLeft, setLockSecondsLeft] = useState(0);

  useEffect(() => {
    document.body.classList.add('login-page-body');
    return () => document.body.classList.remove('login-page-body');
  }, []);

  useEffect(() => {
    if (failCount >= CAPTCHA_THRESHOLD && !captcha) {
      setCaptcha(randomCaptcha());
    }
  }, [failCount, captcha]);

  useEffect(() => {
    if (!lockedUntil) return undefined;
    const tick = () => {
      const secs = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000));
      setLockSecondsLeft(secs);
      if (secs <= 0) {
        setLockedUntil(null);
        setFailCount(0);
        setCaptcha(null);
        setAttemptsRemaining(null);
        setError('');
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lockedUntil]);

  const isLocked = Boolean(lockedUntil) && lockSecondsLeft > 0;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (isLocked) return;

    if (captcha && captchaInput.trim().toUpperCase() !== captcha.code) {
      setError('Verification failed — the code you entered did not match.');
      setCaptcha(randomCaptcha());
      setCaptchaInput('');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email, password);
      setFailCount(0);
      setCaptcha(null);
      setCaptchaInput('');
      setAttemptsRemaining(null);
      navigate(ROLE_HOME[user.role] || '/');
    } catch (err) {
      const data = err.response?.data;
      const status = err.response?.status;
      setCaptchaInput('');
      if (captcha) setCaptcha(randomCaptcha());

      if (status === 423 || data?.locked) {
        setLockedUntil(Date.now() + (data?.retryAfterSeconds || 30) * 1000);
        setError('Too many failed attempts. This account is temporarily locked.');
      } else if (status === 429) {
        setLockedUntil(Date.now() + (data?.retryAfterSeconds || 900) * 1000);
        setError(data?.error || 'Too many login attempts from this device. Please try again later.');
      } else {
        setFailCount((c) => c + 1);
        setAttemptsRemaining(typeof data?.attemptsRemaining === 'number' ? data.attemptsRemaining : null);
        setError(data?.error || 'Login failed. Please check your credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="login-page-decor">
        <div className="page-blob tl"></div>
        <div className="page-blob br"></div>
        <div className="page-blob mid"></div>
        <i className="fas fa-plus" style={{ top: '8%', left: '6%' }}></i>
        <i className="fas fa-plus" style={{ top: '18%', right: '10%' }}></i>
        <i className="fas fa-plus" style={{ top: '50%', left: '4%' }}></i>
        <i className="fas fa-plus" style={{ top: '88%', left: '14%' }}></i>
        <i className="fas fa-plus" style={{ top: '72%', right: '6%' }}></i>
        <i className="fas fa-plus" style={{ top: '92%', right: '18%' }}></i>
      </div>

      <div className="login-shell">
        <aside className="login-brand-panel">
          <Link to="/" className="login-back-home">
            <i className="fas fa-arrow-left"></i> Back to Home
          </Link>

          <div className="login-bg-decor">
            <div className="blob tl"></div>
            <div className="blob br"></div>
            <i className="fas fa-plus" style={{ top: '14%', left: '12%' }}></i>
            <i className="fas fa-plus" style={{ top: '82%', left: '20%' }}></i>
            <i className="fas fa-plus" style={{ top: '24%', right: '14%' }}></i>
            <i className="fas fa-plus" style={{ top: '70%', right: '10%' }}></i>
          </div>

          <div className="login-brand-content">
            <div className="login-brand-badge">
              <img src="/Logo/logo.jpg" alt="PAMET Logo" />
            </div>
            <h1>PAMET Cavite Chapter</h1>
            <p className="login-brand-tagline">
              The official portal of the Philippine Association of Medical Technologists,
              Cavite Chapter — serving members since 1963.
            </p>

            <ul className="login-feature-list">
              <li>
                <span className="login-feature-icon"><i className="fas fa-id-card"></i></span>
                <div>
                  <strong>Manage your membership</strong>
                  <span>View your profile, dues, and CPD credit records anytime.</span>
                </div>
              </li>
              <li>
                <span className="login-feature-icon"><i className="fas fa-calendar-check"></i></span>
                <div>
                  <strong>Stay in the loop</strong>
                  <span>Get updates on chapter events, seminars, and activities.</span>
                </div>
              </li>
              <li>
                <span className="login-feature-icon"><i className="fas fa-users"></i></span>
                <div>
                  <strong>Connect with the community</strong>
                  <span>Network with fellow medical technologists across Cavite.</span>
                </div>
              </li>
              <li>
                <span className="login-feature-icon"><i className="fas fa-bullhorn"></i></span>
                <div>
                  <strong>Never miss an announcement</strong>
                  <span>Official news and headlines, delivered straight to your dashboard.</span>
                </div>
              </li>
            </ul>

            <div className="login-stats-row">
              <div className="login-stat">
                <strong>60+</strong>
                <span>Years of Service</span>
              </div>
              <div className="login-stat">
                <strong>500+</strong>
                <span>Active Members</span>
              </div>
              <div className="login-stat">
                <strong>PRC</strong>
                <span>Accredited Chapter</span>
              </div>
            </div>
          </div>
        </aside>

        <section className="login-form-panel">
          <div className="login-card-new">
            <div className="login-brand-badge login-brand-badge-mobile">
              <img src="/Logo/logo.jpg" alt="PAMET Logo" />
            </div>
            <h2>Welcome back</h2>
            <p className="login-subtitle">Sign in to your account to continue</p>

            {error && <div className="login-error-banner">{error}</div>}

            {isLocked && (
              <div className="login-lockout-banner">
                <i className="fas fa-lock"></i>
                Try again in <strong>{formatCountdown(lockSecondsLeft)}</strong>
              </div>
            )}

            {!isLocked && attemptsRemaining !== null && attemptsRemaining <= 3 && (
              <div className="login-attempts-banner">
                <i className="fas fa-triangle-exclamation"></i>
                {attemptsRemaining > 0
                  ? `${attemptsRemaining} attempt${attemptsRemaining === 1 ? '' : 's'} remaining before this account is temporarily locked.`
                  : 'Account locked due to too many failed attempts.'}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <fieldset className="login-fieldset" disabled={isLocked}>
                <div className="login-field-group">
                  <label htmlFor="email">Email Address</label>
                  <div className="login-input-wrap">
                    <i className="fas fa-envelope field-icon"></i>
                    <input
                      id="email"
                      type="email"
                      placeholder="Enter your email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="login-field-group">
                  <label htmlFor="password">Password</label>
                  <div className="login-input-wrap">
                    <i className="fas fa-lock field-icon"></i>
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="toggle-visibility"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                    </button>
                  </div>
                </div>

                {captcha && (
                  <div className="login-field-group">
                    <label htmlFor="captchaInput">
                      <i className="fas fa-shield-halved"></i> Verify you're human — enter the code below
                    </label>
                    <div className="login-captcha-row">
                      <div className="login-captcha-code" aria-hidden="true">
                        {captcha.glyphs.map((g, i) => (
                          <span key={i} style={{ transform: `rotate(${g.rotate}deg) translateY(${g.offsetY}px)` }}>
                            {g.ch}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="login-captcha-refresh"
                        onClick={() => { setCaptcha(randomCaptcha()); setCaptchaInput(''); }}
                        aria-label="Get a new code"
                      >
                        <i className="fas fa-rotate"></i>
                      </button>
                    </div>
                    <div className="login-input-wrap">
                      <i className="fas fa-keyboard field-icon"></i>
                      <input
                        id="captchaInput"
                        type="text"
                        autoComplete="off"
                        autoCapitalize="characters"
                        placeholder="Type the code shown above"
                        value={captchaInput}
                        onChange={(e) => setCaptchaInput(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                )}

                <div className="login-options-row">
                  <label className="login-remember">
                    <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                    Remember me
                  </label>
                  <a href="#forgot" className="login-forgot" onClick={(e) => { e.preventDefault(); setShowForgotModal(true); }}>Forgot password?</a>
                </div>

                <button type="submit" className="login-submit-btn" disabled={submitting || isLocked}>
                  <i className="fas fa-sign-in-alt"></i>
                  {submitting ? 'Signing in…' : isLocked ? `Locked (${formatCountdown(lockSecondsLeft)})` : 'Sign In'}
                </button>
              </fieldset>
            </form>

            <div className="login-divider">or</div>

            <div className="login-register-row">
              Don't have an account? <Link to="/register">Register here</Link>
            </div>

            <p className="login-footnote">
              <i className="fas fa-shield-alt"></i> Your information is kept secure and confidential.
            </p>
          </div>
        </section>
      </div>

      {showForgotModal && <ForgotPasswordModal onClose={() => setShowForgotModal(false)} />}
    </>
  );
}

function ForgotPasswordModal({ onClose }) {
  const [step, setStep] = useState('email'); // 'email' | 'reset' | 'done'
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSendCode(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiClient.post('/auth/forgot-password', { email });
      setStep('reset');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send verification code.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.post('/auth/reset-password', { email, code, newPassword });
      setStep('done');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{ background: '#fff', borderRadius: 16, padding: '36px 32px', maxWidth: 420, width: '100%', boxShadow: '0 20px 60px rgba(0,0,0,0.2)', position: 'relative' }}>
        <button
          onClick={onClose}
          aria-label="Close"
          style={{ position: 'absolute', top: 14, right: 14, background: 'none', border: 'none', fontSize: 20, color: '#6b7280', cursor: 'pointer' }}
        >
          <i className="fas fa-times"></i>
        </button>

        {step === 'email' && (
          <>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: '#1f2937', marginBottom: 6 }}>Forgot Password</h2>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>Enter your registered email address. We'll send a verification code to reset your password.</p>
            {error && <div className="login-error-banner" style={{ marginBottom: 14 }}>{error}</div>}
            <form onSubmit={handleSendCode}>
              <div className="login-field-group">
                <label htmlFor="forgotEmail">Email Address</label>
                <div className="login-input-wrap">
                  <i className="fas fa-envelope field-icon"></i>
                  <input
                    id="forgotEmail"
                    type="email"
                    placeholder="Enter your registered email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>
              <button type="submit" className="login-submit-btn" disabled={submitting} style={{ marginTop: 10 }}>
                {submitting ? 'Sending…' : 'Send Verification Code'}
              </button>
            </form>
          </>
        )}

        {step === 'reset' && (
          <>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: '#1f2937', marginBottom: 6 }}>Enter Verification Code</h2>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>
              We sent a 6-digit code to <strong>{email}</strong>. Enter it below along with your new password.
            </p>
            {error && <div className="login-error-banner" style={{ marginBottom: 14 }}>{error}</div>}
            <form onSubmit={handleResetPassword}>
              <div className="login-field-group">
                <label htmlFor="resetCode">Verification Code</label>
                <div className="login-input-wrap">
                  <i className="fas fa-key field-icon"></i>
                  <input
                    id="resetCode"
                    type="text"
                    placeholder="6-digit code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    maxLength={6}
                    required
                  />
                </div>
              </div>
              <div className="login-field-group">
                <label htmlFor="newPassword">New Password</label>
                <div className="login-input-wrap">
                  <i className="fas fa-lock field-icon"></i>
                  <input
                    id="newPassword"
                    type="password"
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>
              </div>
              <div className="login-field-group">
                <label htmlFor="confirmPassword">Confirm New Password</label>
                <div className="login-input-wrap">
                  <i className="fas fa-lock field-icon"></i>
                  <input
                    id="confirmPassword"
                    type="password"
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>
              </div>
              <button type="submit" className="login-submit-btn" disabled={submitting} style={{ marginTop: 10 }}>
                {submitting ? 'Resetting…' : 'Reset Password'}
              </button>
            </form>
          </>
        )}

        {step === 'done' && (
          <>
            <div style={{ textAlign: 'center' }}>
              <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#ecfdf5', color: '#0c4206', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto 16px' }}>
                <i className="fas fa-check"></i>
              </div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#1f2937', marginBottom: 8 }}>Password Reset</h2>
              <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>Your password has been reset successfully. You can now log in with your new password.</p>
              <button type="button" className="login-submit-btn" onClick={onClose}>Back to Login</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
