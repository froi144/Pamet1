import { useState } from 'react';
import { USER_CLASSES, AUDIT_LOGS, OFFICER_ROLES } from '../presidentMockData';

const AUTH_BADGE = {
  pending: { cls: 'adm-badge-pending', label: 'Pending Review' },
  authorized: { cls: 'adm-badge-info', label: 'Authorized — Pending Admin' },
  declined: { cls: 'adm-badge-inactive', label: 'Declined' },
};

/**
 * SRS 3.0 — Officer Management (internal tabs).
 * 3.1 Authorization Panel: review/authorize officer role & permission changes.
 *     The President authorizes; final execution is passed to the Administrator
 *     (reflected by the "Authorized — Pending Admin" state).
 * 3.2 Officer Logs: audit table filtered to officer roles only.
 */
export default function OfficerManagementSection({ requests, setRequests, notify }) {
  const [tab, setTab] = useState('authorization');

  return (
    <>
      <div className="adm-section-head">
        <div className="adm-titles">
          <h1 className="adm-section-title">Officer Management</h1>
          <p className="adm-section-subtitle">Review officer authorizations and monitor officer activity.</p>
        </div>
      </div>

      <div className="adm-tabs">
        <button
          className={`adm-btn adm-btn-sm ${tab === 'authorization' ? 'adm-btn-primary' : 'adm-btn-ghost'}`}
          onClick={() => setTab('authorization')}
        >
          <i className="fas fa-user-shield"></i> Authorization Panel
        </button>
        <button
          className={`adm-btn adm-btn-sm ${tab === 'logs' ? 'adm-btn-primary' : 'adm-btn-ghost'}`}
          onClick={() => setTab('logs')}
        >
          <i className="fas fa-clipboard-list"></i> Officer Logs
        </button>
      </div>

      {tab === 'authorization'
        ? <AuthorizationPanel requests={requests} setRequests={setRequests} notify={notify} />
        : <OfficerLogs />}
    </>
  );
}

/* ── 3.1 Authorization Panel ──────────────────────────────────────────── */
function AuthorizationPanel({ requests, setRequests, notify }) {
  function act(id, status) {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    notify(
      status === 'authorized'
        ? 'Authorized. Final execution passed to the Administrator.'
        : 'Request declined.'
    );
  }

  return (
    <>
      <div className="adm-panel" style={{ marginBottom: 16, borderLeft: '4px solid var(--adm-blue)' }}>
        <div className="adm-panel-title" style={{ marginBottom: 6 }}>
          <i className="fas fa-circle-info"></i> How authorization works
        </div>
        <p style={{ fontSize: 13, color: '#6b7280', lineHeight: 1.5, margin: 0 }}>
          As President, you review and <strong>authorize</strong> officer role and permission changes. Authorized
          requests are then handed to the <strong>Administrator</strong> for final execution in the system.
        </p>
      </div>

      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Officer</th>
              <th>Requested Change</th>
              <th>Requested By</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id}>
                <td>
                  <div className="adm-user-cell">
                    <div className="adm-user-avatar">{initials(r.name)}</div>
                    <div>
                      <div className="adm-user-name">{r.name}</div>
                      <div className="adm-user-email">
                        {roleLabel(r.current)}
                        {r.proposed !== r.current && <> → {roleLabel(r.proposed)}</>}
                      </div>
                    </div>
                  </div>
                </td>
                <td>{r.change}</td>
                <td style={{ color: '#6b7280' }}>{r.requestedBy}</td>
                <td><span className={`adm-badge ${AUTH_BADGE[r.status].cls}`}>{AUTH_BADGE[r.status].label}</span></td>
                <td style={{ textAlign: 'right' }}>
                  {r.status === 'pending' ? (
                    <div style={{ display: 'inline-flex', gap: 8 }}>
                      <button className="adm-btn adm-btn-primary adm-btn-sm" onClick={() => act(r.id, 'authorized')}>
                        <i className="fas fa-check"></i> Authorize
                      </button>
                      <button className="adm-btn adm-btn-danger adm-btn-sm" onClick={() => act(r.id, 'declined')}>
                        <i className="fas fa-xmark"></i> Decline
                      </button>
                    </div>
                  ) : (
                    <span style={{ fontSize: 12, color: '#9ca3af', fontWeight: 600 }}>
                      <i className="fas fa-lock" style={{ marginRight: 5 }}></i>Reviewed
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ── 3.2 Officer Logs ─────────────────────────────────────────────────── */
function OfficerLogs() {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const officerClasses = USER_CLASSES.filter((c) => OFFICER_ROLES.includes(c.key));
  const officerLogs = AUDIT_LOGS.filter((l) => OFFICER_ROLES.includes(l.role));

  const filtered = officerLogs.filter((log) => {
    const matchesQuery =
      log.user.toLowerCase().includes(query.toLowerCase()) ||
      log.description.toLowerCase().includes(query.toLowerCase());
    const matchesRole = roleFilter === 'all' || log.role === roleFilter;
    return matchesQuery && matchesRole;
  });

  return (
    <>
      <div className="adm-toolbar">
        <div className="adm-search">
          <i className="fas fa-search"></i>
          <input
            type="text"
            placeholder="Search officer activity…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="adm-filter-select">
          <i className="fas fa-user-tag"></i>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} aria-label="Filter by officer role">
            <option value="all">All Officers</option>
            {officerClasses.map((c) => (
              <option key={c.key} value={c.key}>{c.label}</option>
            ))}
          </select>
          <i className="fas fa-chevron-down adm-filter-caret"></i>
        </div>
      </div>

      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th style={{ width: 190 }}>Timestamp</th>
              <th>Officer</th>
              <th>Action Category</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((log) => (
              <tr key={log.id}>
                <td className="adm-log-time">{log.timestamp}</td>
                <td>
                  <div className="adm-user-cell">
                    <div className="adm-user-avatar">{initials(log.user)}</div>
                    <div>
                      <div className="adm-user-name">{log.user}</div>
                      <div className="adm-user-email">{roleLabel(log.role)}</div>
                    </div>
                  </div>
                </td>
                <td><span className={`adm-cat-chip adm-cat-${slug(log.category)}`}>{log.category}</span></td>
                <td className="adm-log-desc">{log.description}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4}>
                  <div className="adm-empty">
                    <i className="fas fa-clipboard-list"></i>
                    <p>No officer activity matches your search or filter.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ── helpers ──────────────────────────────────────────────────────────── */
function initials(name) {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}
function roleLabel(key) {
  return (USER_CLASSES.find((c) => c.key === key) || {}).label || key;
}
function slug(category) {
  return category.toLowerCase().replace(/\s+/g, '-');
}
