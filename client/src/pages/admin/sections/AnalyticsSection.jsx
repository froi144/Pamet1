import {
  ANALYTICS,
  APPLICATION_STATUS,
  CPD_PARTICIPATION,
  PAYMENT_SUMMARY,
  RECENT_ACTIVITIES,
} from '../adminMockData';

const peso = (n) => `₱${n.toLocaleString('en-PH')}`;

/**
 * SRS 6.0 — Dashboard Analytics (default/home view).
 * High-level metric cards + mock charts (SVG donut, styled progress/bar charts)
 * for Membership Growth and CPD Activity statistics. Live counts for members
 * and active chatrooms are derived from the shared mock state so they stay in
 * sync as you edit those sections.
 */
export default function AnalyticsSection({ users, chatrooms, onNavigate }) {
  const totalMembers = users.length;
  const activeChatrooms = chatrooms.filter((c) => c.active).length;

  // Derive live values for the two data-driven metric cards.
  const metrics = ANALYTICS.metrics.map((m) => {
    if (m.key === 'members') return { ...m, value: String(totalMembers) };
    if (m.key === 'chatrooms') return { ...m, value: String(activeChatrooms) };
    return m;
  });

  const growth = ANALYTICS.membershipGrowth;
  const maxGrowth = Math.max(...growth.map((g) => g.value));
  const minGrowth = Math.min(...growth.map((g) => g.value));

  const cpd = ANALYTICS.cpdActivity;
  const maxCpd = Math.max(...cpd.map((c) => c.value));

  const types = ANALYTICS.membershipTypes;

  return (
    <>
      <div className="adm-section-head">
        <div className="adm-titles">
          <h1 className="adm-section-title">Dashboard</h1>
          <p className="adm-section-subtitle">
            Overview of membership, engagement, and professional development activity.
          </p>
        </div>
        <button className="adm-btn adm-btn-ghost" onClick={() => onNavigate('reports')}>
          <i className="fas fa-file-export"></i> Generate Reports
        </button>
      </div>

      {/* ── Metric cards ── */}
      <div className="adm-stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        {metrics.map((m) => (
          <div className="adm-stat-card" key={m.key}>
            <div className={`adm-stat-icon adm-icon-${m.tone}`}>
              <i className={`fas ${m.icon}`}></i>
            </div>
            <div className="adm-stat-body">
              <div className="adm-stat-value">{m.value}</div>
              <div className="adm-stat-label">{m.label}</div>
              <div className={`adm-stat-trend ${m.trendUp ? 'adm-trend-up' : 'adm-trend-down'}`}>
                <i className={`fas ${m.trendUp ? 'fa-arrow-trend-up' : 'fa-arrow-trend-down'}`}></i>
                {m.trend}% <span style={{ color: '#9ca3af', fontWeight: 500 }}>vs last month</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Charts row ── */}
      <div className="adm-two-col" style={{ marginBottom: 16 }}>
        {/* Membership Growth — vertical bar chart */}
        <div className="adm-panel">
          <div className="adm-panel-head">
            <div className="adm-panel-title"><i className="fas fa-chart-column"></i> Membership Growth</div>
            <span className="adm-panel-hint">Last 6 months</span>
          </div>
          <div className="adm-bars">
            {growth.map((g) => {
              // Scale bar heights against the range for a readable chart.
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

        {/* CPD Activity — horizontal progress bars */}
        <div className="adm-panel">
          <div className="adm-panel-head">
            <div className="adm-panel-title"><i className="fas fa-graduation-cap"></i> CPD Activity Statistics</div>
            <span className="adm-panel-hint">Sessions this year</span>
          </div>
          <div className="adm-progress-list">
            {cpd.map((c) => (
              <div className="adm-progress-row" key={c.label}>
                <div className="adm-progress-top">
                  <span className="adm-progress-name">{c.label}</span>
                  <span className="adm-progress-val">{c.value}</span>
                </div>
                <div className="adm-progress">
                  <div
                    className={`adm-progress-fill ${c.tone}`}
                    style={{ width: `${(c.value / maxCpd) * 100}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── 6.2 Application Status + 6.4 Payment Summaries ── */}
      <div className="adm-two-col" style={{ marginBottom: 16 }}>
        {/* 6.2 Application Status Summary */}
        <div className="adm-panel">
          <div className="adm-panel-head">
            <div className="adm-panel-title"><i className="fas fa-clipboard-check"></i> Application Status Summary</div>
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
            {APPLICATION_STATUS.map((s) => {
              const totalApps = APPLICATION_STATUS.reduce((sum, x) => sum + x.value, 0);
              return (
                <div className="adm-progress-row" key={s.key}>
                  <div className="adm-progress-top">
                    <span className="adm-progress-name">{s.label}</span>
                    <span className="adm-progress-val">{Math.round((s.value / totalApps) * 100)}%</span>
                  </div>
                  <div className="adm-progress">
                    <div className={`adm-progress-fill ${s.tone}`} style={{ width: `${(s.value / totalApps) * 100}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 6.4 Payment Summaries */}
        <div className="adm-panel">
          <div className="adm-panel-head">
            <div className="adm-panel-title"><i className="fas fa-peso-sign"></i> Payment Summaries</div>
            <span className="adm-panel-hint">Dues collection</span>
          </div>
          <div className="adm-figure-row">
            <div className="adm-figure">
              <div className="adm-figure-label" style={{ color: 'var(--adm-green)' }}>
                <i className="fas fa-circle-check"></i> Validated
              </div>
              <div className="adm-figure-amount">{peso(PAYMENT_SUMMARY.validatedAmount)}</div>
              <div className="adm-figure-sub">{PAYMENT_SUMMARY.validatedCount} payments</div>
            </div>
            <div className="adm-figure">
              <div className="adm-figure-label" style={{ color: 'var(--adm-amber)' }}>
                <i className="fas fa-hourglass-half"></i> Pending
              </div>
              <div className="adm-figure-amount">{peso(PAYMENT_SUMMARY.pendingAmount)}</div>
              <div className="adm-figure-sub">{PAYMENT_SUMMARY.pendingCount} payments</div>
            </div>
          </div>
          {(() => {
            const total = PAYMENT_SUMMARY.validatedAmount + PAYMENT_SUMMARY.pendingAmount;
            const validatedPct = Math.round((PAYMENT_SUMMARY.validatedAmount / total) * 100);
            return (
              <div className="adm-progress-row">
                <div className="adm-progress-top">
                  <span className="adm-progress-name">Validated vs. Pending</span>
                  <span className="adm-progress-val">{validatedPct}% validated</span>
                </div>
                <div className="adm-progress">
                  <div className="adm-progress-fill green" style={{ width: `${validatedPct}%` }}></div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* ── 6.3 CPD Participation + 6.5 Recent Activities ── */}
      <div className="adm-two-col" style={{ marginBottom: 16 }}>
        {/* 6.3 CPD Participation Summary */}
        <div className="adm-panel">
          <div className="adm-panel-head">
            <div className="adm-panel-title"><i className="fas fa-people-group"></i> CPD Participation Summary</div>
            <span className="adm-panel-hint">Recent event attendance</span>
          </div>
          <div className="adm-event-list">
            {CPD_PARTICIPATION.map((ev) => (
              <div className="adm-event-row" key={ev.id}>
                <div className="adm-event-top">
                  <div>
                    <div className="adm-event-name">{ev.event}</div>
                    <div className="adm-event-date">{ev.date}</div>
                  </div>
                  <div className="adm-event-count">{ev.attendees}/{ev.capacity}</div>
                </div>
                <div className="adm-progress">
                  <div className="adm-progress-fill" style={{ width: `${(ev.attendees / ev.capacity) * 100}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 6.5 Recent Organizational Activities */}
        <div className="adm-panel">
          <div className="adm-panel-head">
            <div className="adm-panel-title"><i className="fas fa-clock-rotate-left"></i> Recent Organizational Activities</div>
          </div>
          <div className="adm-feed">
            {RECENT_ACTIVITIES.map((a) => (
              <div className="adm-feed-item" key={a.id}>
                <div className={`adm-feed-icon adm-icon-${a.tone}`}><i className={`fas ${a.icon}`}></i></div>
                <div className="adm-feed-body">
                  <div className="adm-feed-title">{a.title}</div>
                  <div className="adm-feed-time"><i className="fas fa-clock" style={{ fontSize: 10, marginRight: 4 }}></i>{a.time}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Membership breakdown — SVG donut ── */}
      <div className="adm-panel">
        <div className="adm-panel-head">
          <div className="adm-panel-title"><i className="fas fa-chart-pie"></i> Membership Breakdown</div>
          <span className="adm-panel-hint">By membership type</span>
        </div>
        <div className="adm-donut-wrap">
          <Donut segments={types} />
          <div className="adm-donut-legend">
            {types.map((t) => (
              <div className="adm-legend-item" key={t.label}>
                <span className="adm-legend-dot" style={{ background: t.color }}></span>
                <strong style={{ color: '#1f2937' }}>{t.value}</strong>
                <span>{t.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

/** Pure-SVG donut chart — no external charting library, matches the brand palette. */
function Donut({ segments, size = 160, stroke = 26 }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Membership breakdown">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#f1f5f4" strokeWidth={stroke} />
      {segments.map((s) => {
        const fraction = s.value / total;
        const dash = fraction * circumference;
        const circle = (
          <circle
            key={s.label}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={s.color}
            strokeWidth={stroke}
            strokeDasharray={`${dash} ${circumference - dash}`}
            strokeDashoffset={-offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            strokeLinecap="butt"
          />
        );
        offset += dash;
        return circle;
      })}
      <text x="50%" y="47%" textAnchor="middle" fontSize="26" fontWeight="800" fill="#1f2937">{total}</text>
      <text x="50%" y="60%" textAnchor="middle" fontSize="11" fontWeight="600" fill="#6b7280">Members</text>
    </svg>
  );
}
