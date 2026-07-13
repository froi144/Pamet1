import { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { ADMIN_PROFILE, USER_CLASSES } from '../adminMockData';

/**
 * SRS 8.0 — Manage Account.
 * Presented with the shared profile-dashboard layout (prof-* family from
 * legacy.css): a hero banner with avatar, a read-only account information
 * list, and the password/security form — matching the other dashboards'
 * "My Profile" presentation.
 *
 * 8.1 Manage own profile — name and email are editable (draft + save/discard);
 *     role, title, and status stay system-managed.
 * 8.2 Security form (change password: current / new / confirm) — retained.
 */
export default function AccountSection({ notify }) {
  const { user } = useAuth();

  // 8.1 Editable profile fields. Role/title/status are system-managed.
  const [profile, setProfile] = useState({
    name: user?.fullName || ADMIN_PROFILE.name,
    email: user?.email || ADMIN_PROFILE.email,
  });
  const [draft, setDraft] = useState(profile);
  const [profileError, setProfileError] = useState('');
  const dirty = draft.name !== profile.name || draft.email !== profile.email;

  const account = {
    role: user?.role || ADMIN_PROFILE.role,
    title: ADMIN_PROFILE.title,
    status: ADMIN_PROFILE.status,
    created: ADMIN_PROFILE.created,
  };
  const roleLabel = (USER_CLASSES.find((c) => c.key === account.role) || {}).label || account.role;

  const [pwd, setPwd] = useState({ current: '', next: '', confirm: '' });
  const [pwdError, setPwdError] = useState('');

  function setDraftField(key, value) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  function saveProfile(e) {
    e.preventDefault();
    setProfileError('');
    const name = draft.name.trim();
    const email = draft.email.trim();
    if (!name || !email) {
      setProfileError('Name and email are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setProfileError('Please enter a valid email address.');
      return;
    }
    setProfile({ name, email });
    setDraft({ name, email });
    notify('Profile updated.');
  }

  function discardProfile() {
    setDraft(profile);
    setProfileError('');
  }

  function setPwdField(key, value) {
    setPwd((p) => ({ ...p, [key]: value }));
  }

  function changePhoto() {
    notify('Photo upload is mocked for now.');
  }

  function changePassword(e) {
    e.preventDefault();
    setPwdError('');
    if (!pwd.current || !pwd.next || !pwd.confirm) {
      setPwdError('All password fields are required.');
      return;
    }
    if (pwd.next.length < 8) {
      setPwdError('New password must be at least 8 characters.');
      return;
    }
    if (pwd.next !== pwd.confirm) {
      setPwdError('New password and confirmation do not match.');
      return;
    }
    setPwd({ current: '', next: '', confirm: '' });
    notify('Password changed successfully.');
  }

  return (
    <>
      <div className="adm-section-head">
        <div className="adm-titles">
          <h1 className="adm-section-title">Manage Account</h1>
          <p className="adm-section-subtitle">Your administrator profile and account security.</p>
        </div>
      </div>

      {/* ── 1. Top profile banner ── */}
      <div className="prof-hero-card">
        <div className="prof-hero-bg"></div>
        <div className="prof-hero-content">
          <div className="prof-avatar-wrap">
            <div className="prof-avatar-circle"><i className="fas fa-user-shield"></i></div>
            <button
              type="button"
              className="prof-avatar-edit-btn"
              onClick={changePhoto}
              aria-label="Change profile photo"
              title="Change photo"
            >
              <i className="fas fa-camera"></i>
            </button>
          </div>
          <div className="prof-hero-info">
            <div className="prof-greeting">Good Day, {profile.name}!</div>
            <div className="prof-title-text">System Administrator</div>
            <div className="prof-since">
              <i className="fas fa-calendar-alt" style={{ marginRight: 6 }}></i>
              Account created {account.created}
            </div>
          </div>
        </div>
      </div>

      {/* Status pill badges */}
      <div className="prof-badges-row">
        <span className={`adm-badge ${account.status === 'active' ? 'adm-badge-active' : 'adm-badge-inactive'}`}>
          {account.status === 'active' ? 'Active' : 'Deactivated'}
        </span>
        <span className={`adm-role-chip role-${account.role}`}>{roleLabel}</span>
      </div>

      {/* ── 2 + 3. Info list + security form ── */}
      <div className="prof-grid">
        {/* Account Information — 8.1 manage own profile */}
        <div className="prof-section-card">
          <div className="prof-section-header">
            <i className="fas fa-id-badge"></i>
            <h3>Account Information</h3>
          </div>

          <form onSubmit={saveProfile}>
            {profileError && <div className="login-error-banner" style={{ marginBottom: 14 }}>{profileError}</div>}
            <div className="adm-field">
              <label htmlFor="pr-name">Full Name</label>
              <input
                id="pr-name"
                type="text"
                value={draft.name}
                placeholder="Your full name"
                onChange={(e) => setDraftField('name', e.target.value)}
              />
            </div>
            <div className="adm-field">
              <label htmlFor="pr-email">Email Address</label>
              <input
                id="pr-email"
                type="email"
                value={draft.email}
                placeholder="name@pametcavite.org"
                onChange={(e) => setDraftField('email', e.target.value)}
              />
            </div>

            <div className="prof-info-list">
              <div className="prof-info-row">
                <span className="prof-info-label">Role</span>
                <span className="prof-info-val">{roleLabel}</span>
              </div>
              <div className="prof-info-row">
                <span className="prof-info-label">Title</span>
                <span className="prof-info-val">{account.title}</span>
              </div>
              <div className="prof-info-row">
                <span className="prof-info-label">Status</span>
                <span className="prof-info-val" style={{ color: account.status === 'active' ? '#0c4206' : '#dc2626' }}>
                  {account.status === 'active' ? 'Active' : 'Deactivated'}
                </span>
              </div>
            </div>

            <div style={{ marginTop: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="submit" className="adm-btn adm-btn-primary" disabled={!dirty}>
                <i className="fas fa-floppy-disk"></i> Save Changes
              </button>
              <button type="button" className="adm-btn adm-btn-ghost" onClick={discardProfile} disabled={!dirty}>
                <i className="fas fa-rotate-left"></i> Discard
              </button>
              <button type="button" className="adm-btn adm-btn-ghost" onClick={changePhoto}>
                <i className="fas fa-camera"></i> Change Profile Photo
              </button>
            </div>
          </form>

          <div className="prof-locked-note">
            <i className="fas fa-lock"></i>
            <span>Role and account status are managed at the system level and can't be edited here.</span>
          </div>
        </div>

        {/* Security & Password */}
        <div className="prof-section-card">
          <div className="prof-section-header">
            <i className="fas fa-lock"></i>
            <h3>Security</h3>
          </div>

          <form onSubmit={changePassword}>
            {pwdError && <div className="login-error-banner" style={{ marginBottom: 14 }}>{pwdError}</div>}
            <div className="adm-field">
              <label htmlFor="p-current">Current Password</label>
              <input
                id="p-current"
                type="password"
                autoComplete="current-password"
                value={pwd.current}
                placeholder="Enter current password"
                onChange={(e) => setPwdField('current', e.target.value)}
              />
            </div>
            <div className="adm-field">
              <label htmlFor="p-next">New Password</label>
              <input
                id="p-next"
                type="password"
                autoComplete="new-password"
                value={pwd.next}
                placeholder="At least 8 characters"
                onChange={(e) => setPwdField('next', e.target.value)}
              />
            </div>
            <div className="adm-field">
              <label htmlFor="p-confirm">Confirm New Password</label>
              <input
                id="p-confirm"
                type="password"
                autoComplete="new-password"
                value={pwd.confirm}
                placeholder="Re-enter new password"
                onChange={(e) => setPwdField('confirm', e.target.value)}
              />
            </div>
            <button type="submit" className="adm-btn adm-btn-primary">
              <i className="fas fa-key"></i> Update Password
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
