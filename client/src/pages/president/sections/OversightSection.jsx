import {
  ANALYTICS,
  APPLICATION_STATUS,
  PAYMENT_SUMMARY,
  MEMBERSHIP_APPLICATIONS,
  TRANSACTIONS,
  ANNUAL_BUDGET,
  CPD_SCHEDULE,
} from '../presidentMockData';

const peso = (n) => `₱${n.toLocaleString('en-PH')}`;

const APP_BADGE = {
  approved: { cls: 'adm-badge-active', label: 'Approved' },
  under_review: { cls: 'adm-badge-info', label: 'Under Review' },
  pending: { cls: 'adm-badge-pending', label: 'Pending' },
  rejected: { cls: 'adm-badge-inactive', label: 'Rejected' },
};

const CPD_STATUS = {
  open: { cls: 'adm-badge-active', label: 'Open' },
  filling: { cls: 'adm-badge-pending', label: 'Filling Up' },
  closed: { cls: 'adm-badge-neutral', label: 'Closed' },
};

/**
 * SRS 2.0 — Executive Oversight & Monitoring (read-only home dashboard).
 * 2.1 Membership application metrics + tables.
 * 2.2 Financial overview (transactions, annual budget, fee collection).
 * 2.3 CPD scheduling tracker (upcoming + historical).
 * 2.4 High-level analytics cards reusing the shared chart/progress patterns.
 */
export default function OversightSection({ onNavigate }) {
  const growth = ANALYTICS.membershipGrowth;
  const maxGrowth = Math.max(...growth.map((g) => g.value));
  const minGrowth = Math.min(...growth.map((g) => g.value));
  const totalApps = APPLICATION_STATUS.reduce((s, x) => s + x.value, 0);
  const activeApps = MEMBERSHIP_APPLICATIONS.filter((a) => a.status === 'under_review' || a.status === 'pending').length;
  const budgetPct = Math.round((ANNUAL_BUDGET.utilized / ANNUAL_BUDGET.total) * 100);
  const collectionPct = Math.round(
    (PAYMENT_SUMMARY.validatedAmount / (PAYMENT_SUMMARY.validatedAmount + PAYMENT_SUMMARY.pendingAmount)) * 100
  );

  // 2.4 top metric cards
  const metrics = [
    { key: 'members', label: 'Total Members', value: '512', icon: 'fa-users', tone: 'green' },
    { key: 'active', label: 'Active Applications', value: String(activeApps), icon: 'fa-user-clock', tone: 'amber' },
    { key: 'budget', label: 'Budget Utilized', value: `${budgetPct}%`, icon: 'fa-wallet', tone: 'blue' },
    { key: 'cpd', label: 'CPD Hours Logged', value: '4,820', icon: 'fa-graduation-cap', tone: 'violet' },
  ];

  return (
    <>
      <div className="adm-section-head">
        <div className="adm-titles">
          <h1 className="adm-section-title">Executive Oversight</h1>
          <p className="adm-section-subtitle">
            A high-level, read-only view of membership, finances, and professional development.
          </p>
        </div>
        <span className="adm-readonly-pill"><i className="fas fa-eye"></i> View-only access</span>
      </div>

      {/* 2.4 Metric cards */}
      <div className="adm-stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        {metrics.map((m) => (
          <div className="adm-stat-card" key={m.key}>
            <div className={`adm-stat-icon adm-icon-${m.tone}`}><i className={`fas ${m.icon}`}></i></div>
            <div className="adm-stat-body">
              <div className="adm-stat-value">{m.value}</div>
              <div className="adm-stat-label">{m.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* 2.4 Membership growth + 2.1 application status */}
      <div className="adm-two-col" style={{ marginBottom: 16 }}>
        <div className="adm-panel">
          <div className="adm-panel-head">
            <div className="adm-panel-title"><i className="fas fa-chart-column"></i> Membership Growth</div>
            <span className="adm-panel-hint">Last 6 months</span>
          </div>
          <div className="adm-bars">
            {growth.map((g) => {
              const pct = 20 + ((g.value - minGrowth) / (maxGrowth - minGrowth || 1)) * 78;
              return (
                <div className="adm-bar-col" key={g.label}>
                  <div className="adm-bar-track">
                    <div className="adm-bar-fill" style={{ height: `${pct}%` }}>
                      <span className="adm-bar-value">{g.value}</span>
                    </div>
                  </div>
                  <div className="adm-bar-label">{g.label}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="adm-panel">
          <div className="adm-panel-head">
            <div className="adm-panel-title"><i className="fas fa-clipboard-check"></i> Application Status</div>
            <span className="adm-panel-hint">Registrations</span>
          </div>
          <div className="adm-status-tiles">
            {APPLICATION_STATUS.map((s) => (
              <div className={`adm-status-tile ${s.tone}`} key={s.key}>
                <div className="adm-status-num">{s.value}</div>
                <div className="adm-status-lbl">{s.label}</div>
              </div>
            ))}
          </div>
          <div className="adm-progress-list">
            {APPLICATION_STATUS.map((s) => (
              <div className="adm-progress-row" key={s.key}>
                <div className="adm-progress-top">
                  <span className="adm-progress-name">{s.label}</span>
                  <span className="adm-progress-val">{Math.round((s.value / totalApps) * 100)}%</span>
                </div>
                <div className="adm-progress">
                  <div className={`adm-progress-fill ${s.tone}`} style={{ width: `${(s.value / totalApps) * 100}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2.1 Membership applications table */}
      <div className="adm-panel" style={{ marginBottom: 16 }}>
        <div className="adm-panel-head">
          <div className="adm-panel-title"><i className="fas fa-address-card"></i> Membership Applications</div>
          <span className="adm-panel-hint">Active &amp; pending</span>
        </div>
        <div className="adm-table-wrap" style={{ boxShadow: 'none' }}>
          <table className="adm-table">
            <thead>
              <tr>
                <th>Application #</th>
                <th>Applicant</th>
                <th>Type</th>
                <th>Submitted</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {MEMBERSHIP_APPLICATIONS.map((a) => (
                <tr key={a.id}>
                  <td style={{ fontWeight: 700 }}>{a.id}</td>
                  <td>{a.applicant}</td>
                  <td>{a.type}</td>
                  <td style={{ color: '#6b7280' }}>{formatDate(a.submitted)}</td>
                  <td>
                    <span className={`adm-badge ${APP_BADGE[a.status].cls}`}>{APP_BADGE[a.status].label}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2.2 Financial overview */}
      <div className="adm-two-col" style={{ marginBottom: 16 }}>
        {/* Transaction history */}
        <div className="adm-panel">
          <div className="adm-panel-head">
            <div className="adm-panel-title"><i className="fas fa-receipt"></i> Transaction History</div>
            <span className="adm-panel-hint">Recent activity</span>
          </div>
          <div className="adm-table-wrap" style={{ boxShadow: 'none', border: 'none' }}>
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {TRANSACTIONS.map((t) => (
                  <tr key={t.id}>
                    <td style={{ color: '#6b7280', whiteSpace: 'nowrap' }}>{formatDate(t.date)}</td>
                    <td>{t.description}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: t.type === 'income' ? '#0c4206' : '#dc2626' }}>
                      {t.type === 'income' ? '+' : '−'}{peso(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Annual budget + fee collection */}
        <div className="adm-panel">
          <div className="adm-panel-head">
            <div className="adm-panel-title"><i className="fas fa-sack-dollar"></i> Annual Budget &amp; Collections</div>
            <span className="adm-panel-hint">{ANNUAL_BUDGET.year}</span>
          </div>
          <div className="adm-figure-row">
            <div className="adm-figure">
              <div className="adm-figure-label" style={{ color: 'var(--adm-blue)' }}><i className="fas fa-wallet"></i> Total Budget</div>
              <div className="adm-figure-amount">{peso(ANNUAL_BUDGET.total)}</div>
              <div className="adm-figure-sub">{budgetPct}% utilized</div>
            </div>
            <div className="adm-figure">
              <div className="adm-figure-label" style={{ color: 'var(--adm-green)' }}><i className="fas fa-circle-check"></i> Fees Collected</div>
              <div className="adm-figure-amount">{peso(PAYMENT_SUMMARY.validatedAmount)}</div>
              <div className="adm-figure-sub">{collectionPct}% of expected</div>
            </div>
          </div>
          <div className="adm-progress-list">
            {ANNUAL_BUDGET.categories.map((c) => (
              <div className="adm-progress-row" key={c.name}>
                <div className="adm-progress-top">
                  <span className="adm-progress-name">{c.name}</span>
                  <span className="adm-progress-val">{peso(c.used)} / {peso(c.allocated)}</span>
                </div>
                <div className="adm-progress">
                  <div className="adm-progress-fill blue" style={{ width: `${(c.used / c.allocated) * 100}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2.3 CPD scheduling tracker */}
      <div className="adm-two-col">
        <div className="adm-panel">
          <div className="adm-panel-head">
            <div className="adm-panel-title"><i className="fas fa-calendar-days"></i> Upcoming CPD Seminars</div>
            <span className="adm-panel-hint">Scheduling tracker</span>
          </div>
          <div className="adm-event-list">
            {CPD_SCHEDULE.upcoming.map((ev) => (
              <div className="adm-event-row" key={ev.id}>
                <div className="adm-event-top">
                  <div>
                    <div className="adm-event-name">{ev.title}</div>
                    <div className="adm-event-date">{formatDate(ev.date)}</div>
                  </div>
                  <span className={`adm-badge ${CPD_STATUS[ev.status].cls}`}>{CPD_STATUS[ev.status].label}</span>
                </div>
                <div className="adm-progress">
                  <div className="adm-progress-fill" style={{ width: `${(ev.registered / ev.capacity) * 100}%` }}></div>
                </div>
                <div className="adm-event-date" style={{ marginTop: 4 }}>{ev.registered}/{ev.capacity} registered</div>
              </div>
            ))}
          </div>
        </div>

        <div className="adm-panel">
          <div className="adm-panel-head">
            <div className="adm-panel-title"><i className="fas fa-clock-rotate-left"></i> Historical CPD Logs</div>
            <span className="adm-panel-hint">Completed events</span>
          </div>
          <div className="adm-table-wrap" style={{ boxShadow: 'none', border: 'none' }}>
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right' }}>Attendees</th>
                </tr>
              </thead>
              <tbody>
                {CPD_SCHEDULE.history.map((h) => (
                  <tr key={h.id}>
                    <td>{h.title}</td>
                    <td style={{ color: '#6b7280', whiteSpace: 'nowrap' }}>{formatDate(h.date)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: '#0c4206' }}>{h.attendees}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="adm-btn adm-btn-ghost adm-btn-block" style={{ marginTop: 14 }} onClick={() => onNavigate('reports')}>
            <i className="fas fa-file-export"></i> Generate CPD Report
          </button>
        </div>
      </div>
    </>
  );
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
