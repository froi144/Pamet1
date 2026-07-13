import { useMemo, useState } from 'react';
import { AUDIT_LOGS, AUDIT_CATEGORIES, AUDIT_ROLE_ACTIONS, USER_CLASSES } from '../adminMockData';

/**
 * SRS 7.0 — View Audit Trail.
 * 7.1 System activity logs table (Timestamp, User/Admin, Action Category,
 *     Description) with a search box + dependent User-Class / Action-Category
 *     filters.
 *
 * Context-aware filtering: picking a role narrows the table to the actions
 * that class is authorized to perform (AUDIT_ROLE_ACTIONS) and rebuilds the
 * Action Category dropdown to only those categories, so no role + category
 * combination ever yields an empty "no results" state.
 */
export default function AuditTrailSection() {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [category, setCategory] = useState('all');

  // Categories offered by the Action dropdown, dependent on the selected role.
  // Limited to the role's authorized categories that actually have log entries.
  const availableCategories = useMemo(() => {
    if (roleFilter === 'all') return AUDIT_CATEGORIES;
    const authorized = AUDIT_ROLE_ACTIONS[roleFilter] || [];
    const present = new Set(
      AUDIT_LOGS.filter((l) => l.role === roleFilter).map((l) => l.category)
    );
    return authorized.filter((c) => present.has(c));
  }, [roleFilter]);

  // Switching role resets a category that's no longer valid for that role,
  // guaranteeing the table never ends up empty from a stale combination.
  function handleRoleChange(nextRole) {
    setRoleFilter(nextRole);
    if (nextRole !== 'all') {
      const authorized = AUDIT_ROLE_ACTIONS[nextRole] || [];
      if (category !== 'all' && !authorized.includes(category)) {
        setCategory('all');
      }
    }
  }

  const filtered = AUDIT_LOGS.filter((log) => {
    const matchesQuery =
      log.user.toLowerCase().includes(query.toLowerCase()) ||
      log.description.toLowerCase().includes(query.toLowerCase());
    const matchesRole = roleFilter === 'all' || log.role === roleFilter;
    // A role only "performs" its authorized actions — enforce that mapping.
    const matchesAuthorized =
      roleFilter === 'all' || (AUDIT_ROLE_ACTIONS[roleFilter] || []).includes(log.category);
    const matchesCategory = category === 'all' || log.category === category;
    return matchesQuery && matchesRole && matchesAuthorized && matchesCategory;
  });

  return (
    <>
      <div className="adm-section-head">
        <div className="adm-titles">
          <h1 className="adm-section-title">Audit Trail</h1>
          <p className="adm-section-subtitle">Chronological log of system and administrator activity.</p>
        </div>
      </div>

      {/* Search + category filter */}
      <div className="adm-toolbar">
        <div className="adm-search">
          <i className="fas fa-search"></i>
          <input
            type="text"
            placeholder="Search by user or description…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {/* User Class filter dropdown — same design/tokens as Manage Users */}
        <div className="adm-filter-select">
          <i className="fas fa-user-tag"></i>
          <select value={roleFilter} onChange={(e) => handleRoleChange(e.target.value)} aria-label="Filter by user class">
            <option value="all">All Roles</option>
            {USER_CLASSES.map((c) => (
              <option key={c.key} value={c.key}>{c.label}</option>
            ))}
          </select>
          <i className="fas fa-chevron-down adm-filter-caret"></i>
        </div>

        {/* Action Category filter — options depend on the selected role */}
        <div className="adm-filter-select">
          <i className="fas fa-layer-group"></i>
          <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by action category">
            <option value="all">All Categories</option>
            {availableCategories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <i className="fas fa-chevron-down adm-filter-caret"></i>
        </div>
      </div>

      {/* Activity logs table */}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th style={{ width: 190 }}>Timestamp</th>
              <th>User / Admin</th>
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
                    <span className="adm-user-name">{log.user}</span>
                  </div>
                </td>
                <td>
                  <span className={`adm-cat-chip adm-cat-${slug(log.category)}`}>{log.category}</span>
                </td>
                <td className="adm-log-desc">{log.description}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4}>
                  <div className="adm-empty">
                    <i className="fas fa-clipboard-list"></i>
                    <p>No log entries match your search or filter.</p>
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

function initials(name) {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}
function slug(category) {
  return category.toLowerCase().replace(/\s+/g, '-');
}
