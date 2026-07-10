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

  useEffect(() => {
    document.body.classList.add('login-page-body');
    return () => document.body.classList.remove('login-page-body');
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(ROLE_HOME[user.role] || '/');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="login-bg-decor">
        <div className="blob tl"></div>
        <div className="blob br"></div>
        <div className="blob bl"></div>
        <i className="fas fa-plus" style={{ top: '12%', left: '10%' }}></i>
        <i className="fas fa-plus" style={{ top: '78%', left: '18%' }}></i>
        <i className="fas fa-plus" style={{ top: '20%', right: '12%' }}></i>
        <i className="fas fa-plus" style={{ top: '85%', right: '20%' }}></i>
      </div>

      <div className="login-card-new">
        <div className="login-brand-badge">
          <img src="/Logo/logo.jpg" alt="PAMET Logo" />
        </div>
        <h1>PAMET Cavite Chapter</h1>
        <p className="login-subtitle">Sign in to your account</p>

        {error && <div className="login-error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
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

          <div className="login-options-row">
            <label className="login-remember">
              <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              Remember me
            </label>
            <a href="#forgot" className="login-forgot" onClick={(e) => { e.preventDefault(); setShowForgotModal(true); }}>Forgot password?</a>
          </div>

          <button type="submit" className="login-submit-btn" disabled={submitting}>
            <i className="fas fa-sign-in-alt"></i>
            {submitting ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div className="login-divider">or</div>

        <div className="login-register-row">
          Don't have an account? <Link to="/register">Register here</Link>
        </div>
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
