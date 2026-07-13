import { useEffect, useRef, useState } from 'react';
import { USER_CLASSES } from '../adminMockData';

/**
 * SRS 2.0 — Manage Users.
 * 2.1 Users data table with status badges + Actions dropdown + a User Class
 *     filter dropdown above the table.
 * 2.2 Create/Edit user modal (name, email, status, required Assign Role) +
 *     Assign Role interface.
 * 2.3 Reset Password action with a confirmation state.
 *
 * Each user belongs to exactly one class (role) drawn from USER_CLASSES.
 */
export default function UsersSection({ users, setUsers, notify }) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [openMenuId, setOpenMenuId] = useState(null);

  // Modal state: { mode: 'create' | 'edit', user } | null
  const [editing, setEditing] = useState(null);
  // Assign-role modal: user | null
  const [rolingUser, setRolingUser] = useState(null);
  // Confirmation dialog: { type, user } | null
  const [confirming, setConfirming] = useState(null);

  const filtered = users.filter((u) => {
    const matchesQuery =
      u.name.toLowerCase().includes(query.toLowerCase()) ||
      u.email.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesQuery && matchesStatus && matchesRole;
  });

  function handleSaveUser(form) {
    if (editing.mode === 'create') {
      const id = Math.max(0, ...users.map((u) => u.id)) + 1;
      setUsers((prev) => [
        { id, joined: new Date().toISOString().slice(0, 10), ...form },
        ...prev,
      ]);
      notify(`User "${form.name}" created as ${roleLabel(form.role)}.`);
    } else {
      setUsers((prev) => prev.map((u) => (u.id === editing.user.id ? { ...u, ...form } : u)));
      notify(`User "${form.name}" updated.`);
    }
    setEditing(null);
  }

  function handleSaveRole(userId, role) {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
    notify(`Role updated to ${roleLabel(role)}.`);
    setRolingUser(null);
  }

  function toggleStatus(user) {
    const next = user.status === 'active' ? 'deactivated' : 'active';
    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, status: next } : u)));
    notify(`${user.name} is now ${next === 'active' ? 'active' : 'deactivated'}.`);
  }

  function handleConfirm() {
    const { type, user } = confirming;
    if (type === 'reset') {
      notify(`Password reset link sent to ${user.email}.`);
    } else if (type === 'delete') {
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      notify(`User "${user.name}" deleted.`);
    }
    setConfirming(null);
  }

  return (
    <>
      <div className="adm-section-head">
        <div className="adm-titles">
          <h1 className="adm-section-title">Manage Users</h1>
          <p className="adm-section-subtitle">Create accounts, assign roles, and control access status.</p>
        </div>
        <button
          className="adm-btn adm-btn-primary"
          onClick={() => setEditing({ mode: 'create', user: null })}
        >
          <i className="fas fa-user-plus"></i> Create User
        </button>
      </div>

      {/* Toolbar: search + user class dropdown + status filter */}
      <div className="adm-toolbar">
        <div className="adm-search">
          <i className="fas fa-search"></i>
          <input
            type="text"
            placeholder="Search by name or email…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {/* User Class filter dropdown */}
        <div className="adm-filter-select">
          <i className="fas fa-user-tag"></i>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter by user class"
          >
            <option value="all">All Roles</option>
            {USER_CLASSES.map((c) => (
              <option key={c.key} value={c.key}>{c.label}</option>
            ))}
          </select>
          <i className="fas fa-chevron-down adm-filter-caret"></i>
        </div>

        <div className="adm-filter-group">
          {['all', 'active', 'deactivated'].map((s) => (
            <button
              key={s}
              className={`adm-btn adm-btn-sm ${statusFilter === s ? 'adm-btn-primary' : 'adm-btn-ghost'}`}
              onClick={() => setStatusFilter(s)}
            >
              {s === 'all' ? 'All' : s === 'active' ? 'Active' : 'Deactivated'}
            </button>
          ))}
        </div>
      </div>

      {/* Data table */}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Status</th>
              <th>Joined</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="adm-user-cell">
                    <div className="adm-user-avatar">{initials(u.name)}</div>
                    <div>
                      <div className="adm-user-name">{u.name}</div>
                      <div className="adm-user-email">{u.email}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={`adm-role-chip role-${u.role}`}>{roleLabel(u.role)}</span>
                </td>
                <td>
                  <span className={`adm-badge ${u.status === 'active' ? 'adm-badge-active' : 'adm-badge-inactive'}`}>
                    {u.status === 'active' ? 'Active' : 'Deactivated'}
                  </span>
                </td>
                <td style={{ color: '#6b7280' }}>{formatDate(u.joined)}</td>
                <td style={{ textAlign: 'right' }}>
                  <ActionsMenu
                    open={openMenuId === u.id}
                    onToggle={() => setOpenMenuId((id) => (id === u.id ? null : u.id))}
                    onClose={() => setOpenMenuId(null)}
                    user={u}
                    onEdit={() => setEditing({ mode: 'edit', user: u })}
                    onRoles={() => setRolingUser(u)}
                    onToggleStatus={() => toggleStatus(u)}
                    onReset={() => setConfirming({ type: 'reset', user: u })}
                    onDelete={() => setConfirming({ type: 'delete', user: u })}
                  />
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5}>
                  <div className="adm-empty">
                    <i className="fas fa-user-slash"></i>
                    <p>No users match your search or filters.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <UserModal
          mode={editing.mode}
          user={editing.user}
          onClose={() => setEditing(null)}
          onSave={handleSaveUser}
        />
      )}

      {rolingUser && (
        <RoleModal
          user={rolingUser}
          onClose={() => setRolingUser(null)}
          onSave={handleSaveRole}
        />
      )}

      {confirming && (
        <ConfirmModal
          confirming={confirming}
          onCancel={() => setConfirming(null)}
          onConfirm={handleConfirm}
        />
      )}
    </>
  );
}

/* ── Actions dropdown ─────────────────────────────────────────────────── */
function ActionsMenu({ open, onToggle, onClose, user, onEdit, onRoles, onToggleStatus, onReset, onDelete }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    function handleOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open, onClose]);

  return (
    <div className="adm-actions" ref={ref}>
      <button className="adm-actions-btn" onClick={onToggle} aria-label="User actions" aria-expanded={open}>
        <i className="fas fa-ellipsis-vertical"></i>
      </button>
      {open && (
        <div className="adm-actions-menu">
          <button className="adm-actions-item" onClick={() => { onClose(); onEdit(); }}>
            <i className="fas fa-pen"></i> Edit User
          </button>
          <button className="adm-actions-item" onClick={() => { onClose(); onRoles(); }}>
            <i className="fas fa-user-tag"></i> Assign Role
          </button>
          <button className="adm-actions-item" onClick={() => { onClose(); onReset(); }}>
            <i className="fas fa-key"></i> Reset Password
          </button>
          <button className="adm-actions-item" onClick={() => { onClose(); onToggleStatus(); }}>
            <i className={`fas ${user.status === 'active' ? 'fa-user-slash' : 'fa-user-check'}`}></i>
            {user.status === 'active' ? 'Deactivate' : 'Activate'}
          </button>
          <div className="adm-actions-divider"></div>
          <button className="adm-actions-item danger" onClick={() => { onClose(); onDelete(); }}>
            <i className="fas fa-trash"></i> Delete User
          </button>
        </div>
      )}
    </div>
  );
}

/* ── Create/Edit user modal ───────────────────────────────────────────── */
function UserModal({ mode, user, onClose, onSave }) {
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [status, setStatus] = useState(user?.status || 'active');
  const [role, setRole] = useState(user?.role || '');
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setError('Name and email are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!role) {
      setError('Please assign a role.');
      return;
    }
    onSave({ name: name.trim(), email: email.trim(), status, role });
  }

  return (
    <ModalShell onClose={onClose} title={mode === 'create' ? 'Create User' : 'Edit User'}
      subtitle={mode === 'create' ? 'Add a new account to the portal.' : `Update ${user.name}'s details.`}>
      <form onSubmit={handleSubmit} id="adm-user-form">
        {error && <div className="login-error-banner" style={{ marginBottom: 14 }}>{error}</div>}
        <div className="adm-field">
          <label htmlFor="u-name">Full Name</label>
          <input id="u-name" type="text" value={name} placeholder="e.g. Maria Santos"
            onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="adm-field">
          <label htmlFor="u-email">Email Address</label>
          <input id="u-email" type="email" value={email} placeholder="name@pametcavite.org"
            onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="adm-field-row">
          <div className="adm-field">
            <label htmlFor="u-role">Assign Role <span style={{ color: '#dc2626' }}>*</span></label>
            <select id="u-role" value={role} onChange={(e) => setRole(e.target.value)} required>
              <option value="" disabled>Select a role…</option>
              {USER_CLASSES.map((c) => (
                <option key={c.key} value={c.key}>{c.label}</option>
              ))}
            </select>
          </div>
          <div className="adm-field">
            <label htmlFor="u-status">Account Status</label>
            <select id="u-status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="active">Active</option>
              <option value="deactivated">Deactivated</option>
            </select>
          </div>
        </div>
      </form>
      <div className="adm-modal-foot">
        <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="adm-user-form" className="adm-btn adm-btn-primary">
          <i className="fas fa-check"></i> {mode === 'create' ? 'Create User' : 'Save Changes'}
        </button>
      </div>
    </ModalShell>
  );
}

/* ── Assign Role modal (single user class) ────────────────────────────── */
function RoleModal({ user, onClose, onSave }) {
  const [selected, setSelected] = useState(user.role || '');

  return (
    <ModalShell onClose={onClose} title="Assign Role"
      subtitle={`Choose the user class for ${user.name}.`}>
      <div className="adm-check-list">
        {USER_CLASSES.map((role) => {
          const checked = selected === role.key;
          return (
            <label className={`adm-check ${checked ? 'checked' : ''}`} key={role.key}>
              <input
                type="radio"
                name="assign-role"
                checked={checked}
                onChange={() => setSelected(role.key)}
              />
              <div className="adm-check-body">
                <div className="adm-check-title">{role.label}</div>
                <div className="adm-check-desc">{role.desc}</div>
              </div>
            </label>
          );
        })}
      </div>
      <div className="adm-modal-foot">
        <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose}>Cancel</button>
        <button
          type="button"
          className="adm-btn adm-btn-primary"
          disabled={!selected}
          onClick={() => onSave(user.id, selected)}
        >
          <i className="fas fa-check"></i> Save Role
        </button>
      </div>
    </ModalShell>
  );
}

/* ── Confirmation dialog (reset password / delete) ────────────────────── */
function ConfirmModal({ confirming, onCancel, onConfirm }) {
  const { type, user } = confirming;
  const isDelete = type === 'delete';
  return (
    <div className="adm-modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="adm-modal adm-modal-sm">
        <div className="adm-modal-body" style={{ textAlign: 'center' }}>
          <div className={`adm-modal-icon ${isDelete ? 'danger' : 'warn'}`}>
            <i className={`fas ${isDelete ? 'fa-trash' : 'fa-key'}`}></i>
          </div>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: '#1f2937', marginBottom: 8 }}>
            {isDelete ? 'Delete this user?' : 'Reset password?'}
          </h3>
          <p style={{ fontSize: 14, color: '#6b7280', lineHeight: 1.55 }}>
            {isDelete
              ? <>This will permanently remove <strong>{user.name}</strong> from the portal. This action cannot be undone.</>
              : <>A password reset link will be sent to <strong>{user.email}</strong>. Their current password stays active until they choose a new one.</>}
          </p>
        </div>
        <div className="adm-modal-foot" style={{ justifyContent: 'center' }}>
          <button type="button" className="adm-btn adm-btn-ghost" onClick={onCancel}>Cancel</button>
          <button
            type="button"
            className={`adm-btn ${isDelete ? 'adm-btn-danger-solid' : 'adm-btn-primary'}`}
            onClick={onConfirm}
          >
            <i className={`fas ${isDelete ? 'fa-trash' : 'fa-paper-plane'}`}></i>
            {isDelete ? 'Delete User' : 'Send Reset Link'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Shared modal shell ───────────────────────────────────────────────── */
function ModalShell({ title, subtitle, children, onClose }) {
  return (
    <div className="adm-modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="adm-modal">
        <div className="adm-modal-head">
          <div>
            <h3>{title}</h3>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="adm-modal-close" onClick={onClose} aria-label="Close">
            <i className="fas fa-times"></i>
          </button>
        </div>
        <div className="adm-modal-body">{children}</div>
      </div>
    </div>
  );
}

/* ── helpers ──────────────────────────────────────────────────────────── */
function initials(name) {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}
function roleLabel(key) {
  return (USER_CLASSES.find((r) => r.key === key) || {}).label || key;
}
function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
