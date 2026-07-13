import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ADMIN_CREDENTIALS } from './adminMockData';
import '../../styles/login.css';
import '../../styles/admin.css';

/**
 * SRS 1.0 — Standalone Admin Log-in.
 *
 * A clean, isolated sign-in screen that reuses the project's approved login
 * design language (the `.login-*` classes from login.css) so it matches the
 * member/officer login visually. Auth is handled by `mockLogin` from
 * AuthContext for now (no backend required); swap for the real `login()` /
 * an `/auth/admin-login` call once the endpoint exists.
 */
export default function AdminLoginPage() {
  const { mockLogin } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.body.classList.add('login-page-body');
    return () => document.body.classList.remove('login-page-body');
  }, []);

  function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!identifier.trim() || !password.trim()) {
      setError('Please enter your username/email and password.');
      return;
    }

    setSubmitting(true);
    // Simulate a short network round-trip so the UX feels real before wiring
    // the backend. Validated against the seeded ADMIN_CREDENTIALS for now.
    setTimeout(() => {
      const id = identifier.trim().toLowerCase();
      const matchesId = id === ADMIN_CREDENTIALS.email || id === ADMIN_CREDENTIALS.username;
      const matchesPassword = password === ADMIN_CREDENTIALS.password;

      if (!matchesId || !matchesPassword) {
        setError('Invalid credentials. Please check your username/email and password.');
        setSubmitting(false);
        return;
      }

      mockLogin({
        role: 'admin',
        fullName: ADMIN_CREDENTIALS.fullName,
        email: ADMIN_CREDENTIALS.email,
        rememberMe,
      });
      setSubmitting(false);
      navigate('/admin/dashboard');
    }, 500);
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
            <h1>Admin Control Center</h1>
            <p className="login-brand-tagline">
              Management portal for the Philippine Association of Medical Technologists,
              Cavite Chapter. Administer members, chatrooms, settings, and reports.
            </p>

            <ul className="login-feature-list">
              <li>
                <span className="login-feature-icon"><i className="fas fa-users-cog"></i></span>
                <div>
                  <strong>Manage users</strong>
                  <span>Create accounts, assign roles, and control access status.</span>
                </div>
              </li>
              <li>
                <span className="login-feature-icon"><i className="fas fa-sliders-h"></i></span>
                <div>
                  <strong>Configure the system</strong>
                  <span>General settings, maintenance mode, and security policies.</span>
                </div>
              </li>
              <li>
                <span className="login-feature-icon"><i className="fas fa-comments"></i></span>
                <div>
                  <strong>Moderate chatrooms</strong>
                  <span>Create, edit, and remove community discussion spaces.</span>
                </div>
              </li>
              <li>
                <span className="login-feature-icon"><i className="fas fa-chart-line"></i></span>
                <div>
                  <strong>Generate reports</strong>
                  <span>Membership, CPD, and organizational exports on demand.</span>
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
            <h2>Administrator Sign In</h2>
            <p className="login-subtitle">Enter your credentials to access the admin portal</p>

            {error && <div className="login-error-banner">{error}</div>}

            <form onSubmit={handleSubmit}>
              <fieldset className="login-fieldset">
                <div className="login-field-group">
                  <label htmlFor="identifier">Username or Email</label>
                  <div className="login-input-wrap">
                    <i className="fas fa-user field-icon"></i>
                    <input
                      id="identifier"
                      type="text"
                      autoComplete="username"
                      placeholder="Enter your username or email"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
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
                      autoComplete="current-password"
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
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    Remember me
                  </label>
                  <Link to="/login" className="login-forgot">Member login</Link>
                </div>

                <button type="submit" className="login-submit-btn" disabled={submitting}>
                  <i className="fas fa-sign-in-alt"></i>
                  {submitting ? 'Signing in…' : 'Sign In'}
                </button>
              </fieldset>
            </form>

            <div className="adm-login-hint">
              <i className="fas fa-info-circle"></i> <strong>Demo credentials:</strong><br />
              Email: <strong>admin@pametcavite.org</strong><br />
              Password: <strong>ChangeMe123!</strong>
            </div>

            <p className="login-footnote">
              <i className="fas fa-shield-alt"></i> Restricted area. Authorized personnel only.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
