// ── Real API helpers (bridges this legacy UI to the real backend) ──
function trusteeApiBase() {
    return (window.__PAMET_API_BASE__ || 'http://localhost:4000/api');
}

async function trusteeApiFetch(path, options) {
    options = options || {};
    const token = localStorage.getItem('pamet_token');
    const headers = options.headers || {};
    if (token) headers['Authorization'] = 'Bearer ' + token;
    if (options.json) {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(options.json);
        delete options.json;
    }
    const res = await fetch(trusteeApiBase() + path, Object.assign({}, options, { headers }));
    let data = null;
    try { data = await res.json(); } catch (e) { /* no body */ }
    if (!res.ok) throw new Error((data && data.error) || 'Request failed.');
    return data;
}

function trusteeApplicantName(app) {
    return [app.first_name, app.middle_name, app.last_name].filter(Boolean).join(' ');
}

function trusteeFormatDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

// In-memory cache of the currently loaded applications, keyed by id, so the
// review modal / filter buttons can look up full records without refetching.
let trusteeApplicationsCache = [];
let trusteeCorrectionsCache = [];

// Ripple effect function
function createRipple(event) {
    const button = event.currentTarget;
    const circle = document.createElement('span');
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;

    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${event.clientX - button.getBoundingClientRect().left - radius}px`;
    circle.style.top = `${event.clientY - button.getBoundingClientRect().top - radius}px`;
    circle.classList.add('ripple');

    const ripple = button.getElementsByClassName('ripple')[0];
    if (ripple) {
        ripple.remove();
    }

    button.appendChild(circle);
}

// Add ripple event listeners to all interactive elements
function addRippleEffects() {
    const interactiveElements = document.querySelectorAll('button, a, .expanded-nav-item, .home-panel-button, .action-button, .slider-arrow, .slider-dot, .modal-close, .quick-link, .content-card, .value-item, .info-card, .ethics-item, .benefit-box, .activity-item, .spotlight-card');
    interactiveElements.forEach(element => {
        element.addEventListener('click', createRipple);
    });
}

// ── Shared Info Modal ──
function showModal(title, message, type) {
    type = type || 'success';
    const icons = { success:'fa-check-circle', error:'fa-times-circle', warning:'fa-exclamation-circle', info:'fa-info-circle' };
    let el = document.getElementById('sharedInfoModal');
    if (!el) {
        el = document.createElement('div');
        el.id = 'sharedInfoModal';
        el.innerHTML = `
            <div class="sim-box">
                <div class="sim-icon" id="simIcon"></div>
                <div class="sim-title" id="simTitle"></div>
                <div class="sim-message" id="simMessage"></div>
                <button class="sim-ok-btn" onclick="closeSharedModal()">OK</button>
            </div>`;
        document.body.appendChild(el);
        el.addEventListener('click', function(e){ if(e.target===el) closeSharedModal(); });
    }
    el.querySelector('#simIcon').className = 'sim-icon ' + type;
    el.querySelector('#simIcon').innerHTML = '<i class="fas ' + icons[type] + '"></i>';
    el.querySelector('#simTitle').textContent = title;
    el.querySelector('#simMessage').textContent = message;
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
}
function closeSharedModal() {
    const el = document.getElementById('sharedInfoModal');
    if (el) { el.classList.remove('open'); document.body.style.overflow = 'auto'; }
}

// Trustee Login Handler
function handleTrusteeLogin(event) {
    event.preventDefault();
    const username = document.getElementById('username').value;
    localStorage.setItem('trusteeName', username);
    localStorage.setItem('trusteeLoggedIn', 'true');
    window.location.href = 'trustee-dashboard.html';
}

// Auth check
function checkTrusteeAuth() {
    const isLoggedIn = localStorage.getItem('trusteeLoggedIn');
    if (!isLoggedIn && window.location.pathname.includes('trustee-dashboard')) {
        window.location.href = 'trustee-login.html';
    }
}

document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('trustee-dashboard')) {
        checkTrusteeAuth();
        initializeTrusteeDashboard();
    }
    
    // Add ripple effects to all interactive elements
    setTimeout(addRippleEffects, 100);
});

function initializeTrusteeDashboard() {
    const trusteeName = localStorage.getItem('trusteeName') || 'Trustee';
    const nameEl = document.getElementById('trusteeName');
    if (nameEl) nameEl.textContent = trusteeName;
    const n1 = document.getElementById('trusteeNameDisplay');
    const n2 = document.getElementById('trusteeNameDisplay2');
    if (n1) n1.textContent = trusteeName;
    if (n2) n2.textContent = trusteeName;

    // Hover dropdown with delay
    const dropdown = document.querySelector('.member-profile-dropdown');
    if (dropdown) {
        let closeTimer = null;
        dropdown.addEventListener('mouseenter', () => {
            clearTimeout(closeTimer);
            dropdown.classList.add('pdm-open');
        });
        dropdown.addEventListener('mouseleave', () => {
            closeTimer = setTimeout(() => dropdown.classList.remove('pdm-open'), 300);
        });
    }

    const navItems = document.querySelectorAll('.expanded-nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
            const href = this.getAttribute('href');
            loadTrusteeSection(href.substring(1));
        });
    });

    loadTrusteeSection('dashboard');
}

function loadTrusteeSection(section) {
    const contentArea = document.getElementById('trusteeContent');
    switch(section) {
        case 'dashboard':       contentArea.innerHTML = getTrusteeDashboard(); break;
        case 'applications':    contentArea.innerHTML = getReviewApplications(); break;
        case 'validate':        contentArea.innerHTML = getValidateRequirements(); break;
        case 'approve-reject':  contentArea.innerHTML = getApproveReject(); break;
        case 'corrections':     contentArea.innerHTML = getRequestCorrections(); break;
        case 'update-status':   contentArea.innerHTML = getUpdateStatus(); break;
        case 'reports':         contentArea.innerHTML = getScreeningReports(); break;
        case 'chatroom':        contentArea.innerHTML = getTrusteeChatroom(); break;
        case 'messages':        contentArea.innerHTML = getTrusteeMessages(); break;
        case 'profile':         contentArea.innerHTML = getTrusteeProfile(); break;
        default:                contentArea.innerHTML = getTrusteeDashboard();
    }
    
    // Re-add ripple effects to newly created elements
    setTimeout(addRippleEffects, 50);
}

// ── DASHBOARD ──
function getTrusteeDashboard() {
    setTimeout(trusteeLoadDashboardSummary, 0);
    return `
        <!-- STAT CARDS: 5 cards, populated from real data -->
        <div class="mdb-stats-row" style="grid-template-columns:repeat(4,1fr);" id="tdbStatsRow">
            <p style="color:#6b7280;font-size:13px;">Loading dashboard…</p>
        </div>

        <!-- MIDDLE ROW: Recent Applications | Screening Summary | Recent Activity -->
        <div class="mdb-middle-row" style="grid-template-columns:1.1fr 1fr 1fr;">

            <!-- Recent Applications -->
            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-clock"></i> Recent Applications</span>
                    <a class="mdb-view-all" onclick="loadTrusteeSection('applications')">View all →</a>
                </div>
                <div class="ofc-cpd-list tdb-list-scroll" id="tdbRecentApplications"></div>
                <a class="mdb-view-all" style="display:block;margin-top:12px;font-size:13px;" onclick="loadTrusteeSection('applications')">View all applications →</a>
            </div>

            <!-- Screening Summary -->
            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-chart-pie"></i> Screening Summary</span>
                    <a class="mdb-view-all" onclick="loadTrusteeSection('applications')">View report →</a>
                </div>
                <div id="tdbScreeningSummary"></div>
                <button class="mdb-cpd-btn" style="margin-top:14px;width:100%;" onclick="loadTrusteeSection('applications')">
                    <i class="fas fa-folder-open"></i> View All Applications
                </button>
            </div>

            <!-- Recent Activity -->
            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-history"></i> Recent Activity</span>
                    <a class="mdb-view-all" onclick="loadTrusteeSection('applications')">View all →</a>
                </div>
                <div class="ofc-cpd-list tdb-list-scroll" id="tdbRecentActivity"></div>
            </div>
        </div>

        <!-- BOTTOM ROW: Monthly Overview | Action Required -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:0;">

            <!-- Monthly Overview -->
            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-calendar-alt"></i> Monthly Overview</span>
                    <a class="mdb-view-all" onclick="loadTrusteeSection('applications')">View report →</a>
                </div>
                <div id="tdbMonthlyOverview"></div>
            </div>

            <!-- Action Required -->
            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-exclamation-triangle" style="color:#d97706;"></i> Action Required</span>
                    <a class="mdb-view-all" onclick="loadTrusteeSection('applications')">View all →</a>
                </div>
                <div class="ofc-qa-list tdb-list-scroll" id="tdbActionRequired"></div>
            </div>
        </div>
    `;
}

async function trusteeLoadDashboardSummary() {
    try {
        const data = await trusteeApiFetch('/trustee/dashboard-summary');
        trusteeRenderDashboardStats(data.stats);
        trusteeRenderRecentApplications(data.recentApplications);
        trusteeRenderScreeningSummary(data.screeningSummary);
        trusteeRenderActionRequired(data.actionRequired);
        trusteeRenderMonthlyOverview(data.monthlyOverview);
        trusteeRenderRecentActivity(data.recentActivity);

        // Keep the sidebar badge in sync with the real pending count.
        const badge = document.getElementById('reviewApplicationsBadge');
        if (badge) badge.textContent = data.stats.pending;
    } catch (err) {
        const row = document.getElementById('tdbStatsRow');
        if (row) row.innerHTML = '<p style="color:#dc2626;font-size:13px;">Failed to load dashboard: ' + err.message + '</p>';
    }
}

function trusteeRenderDashboardStats(stats) {
    const el = document.getElementById('tdbStatsRow');
    if (!el) return;
    el.innerHTML = `
        <div class="mdb-stat-card" style="flex-direction:column;align-items:flex-start;gap:6px;">
            <div style="display:flex;align-items:center;gap:12px;">
                <div class="mdb-stat-icon" style="background:#fff7ed;color:#ea580c;"><i class="fas fa-file-alt"></i></div>
                <div class="mdb-stat-body">
                    <div class="mdb-stat-value">${stats.pending}</div>
                    <div class="mdb-stat-label">Pending Applications</div>
                    <span class="mdb-stat-sub" style="background:#fff7ed;color:#ea580c;">${stats.pendingNewToday} new today</span>
                </div>
            </div>
            <a class="mdb-stat-link" onclick="loadTrusteeSection('applications')">View Pending →</a>
        </div>
        <div class="mdb-stat-card" style="flex-direction:column;align-items:flex-start;gap:6px;">
            <div style="display:flex;align-items:center;gap:12px;">
                <div class="mdb-stat-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-check-double"></i></div>
                <div class="mdb-stat-body">
                    <div class="mdb-stat-value" style="color:#0c4206;">${stats.approvedThisMonth}</div>
                    <div class="mdb-stat-label">Approved This Month</div>
                    <span class="mdb-stat-sub" style="background:#ecfdf5;color:#0c4206;">Requirements approved</span>
                </div>
            </div>
            <a class="mdb-stat-link" onclick="loadTrusteeSection('update-status')">View Approved →</a>
        </div>
        <div class="mdb-stat-card" style="flex-direction:column;align-items:flex-start;gap:6px;">
            <div style="display:flex;align-items:center;gap:12px;">
                <div class="mdb-stat-icon" style="background:#fef2f2;color:#dc2626;"><i class="fas fa-times-circle"></i></div>
                <div class="mdb-stat-body">
                    <div class="mdb-stat-value">${stats.correctionsRequested}</div>
                    <div class="mdb-stat-label">Rejected</div>
                    <span class="mdb-stat-sub" style="background:#fef2f2;color:#dc2626;">Waiting for resubmission</span>
                </div>
            </div>
            <a class="mdb-stat-link" style="color:#dc2626;" onclick="loadTrusteeSection('corrections')">View Reject History →</a>
        </div>
        <div class="mdb-stat-card" style="flex-direction:column;align-items:flex-start;gap:6px;">
            <div style="display:flex;align-items:center;gap:12px;">
                <div class="mdb-stat-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-users"></i></div>
                <div class="mdb-stat-body">
                    <div class="mdb-stat-value">${stats.totalMembers}</div>
                    <div class="mdb-stat-label">Total Members</div>
                    <span class="mdb-stat-sub" style="background:#ecfdf5;color:#0c4206;">Registered members</span>
                </div>
            </div>
        </div>
    `;
}

function trusteeInitials(name) {
    return (name || 'U').split(' ').map((n) => n[0]).filter(Boolean).join('').toUpperCase().slice(0, 2) || 'U';
}

function trusteeFormatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) +
        ' · ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function trusteeDashboardStatusBadge(status) {
    const map = {
        requirements_review: { label: 'UNDER REVIEW', badge: 'badge-review' },
        requirements_rejected: { label: 'CORRECTION NEEDED', badge: 'badge-correction' },
        payment_rejected: { label: 'REJECTED', badge: 'badge-rejected' },
        secretary_rejected: { label: 'REJECTED', badge: 'badge-rejected' }
    };
    return map[status] || { label: 'APPROVED', badge: 'badge-approved' };
}

function trusteeRenderRecentApplications(apps) {
    const el = document.getElementById('tdbRecentApplications');
    if (!el) return;
    if (!apps.length) {
        el.innerHTML = '<p style="font-size:12px;color:#6b7280;padding:10px 0;">No applications yet.</p>';
        return;
    }
    el.innerHTML = apps.map((app) => {
        const name = trusteeApplicantName(app);
        const status = trusteeDashboardStatusBadge(app.status);
        return '<div class="ofc-cpd-item"><div class="trd-avatar">' + trusteeInitials(name) + '</div><div class="ofc-cpd-body"><div class="ofc-cpd-title">' + name + '</div><div class="ofc-cpd-meta">New Member · ' + trusteeFormatDateTime(app.filed_at) + '</div><span class="trustee-badge ' + status.badge + '" style="font-size:10px;">' + status.label + '</span></div></div>';
    }).join('');
}

function trusteeRenderScreeningSummary(summary) {
    const el = document.getElementById('tdbScreeningSummary');
    if (!el) return;
    const total = summary.total || 0;
    const percent = total ? Math.round((summary.processed / total) * 100) : 0;

    const segments = [
        { key: 'approved', color: '#0c4206', label: 'Approved', dotClass: 'green' },
        { key: 'underReview', color: '#2563eb', label: 'Under Review', dotClass: 'blue' },
        { key: 'rejected', color: '#dc2626', label: 'Rejected', dotClass: '' }
    ];
    const circumference = 2 * Math.PI * 38;
    let cumulative = 0;
    const circles = segments.map((seg) => {
        const fraction = total ? summary[seg.key] / total : 0;
        const dash = fraction * circumference;
        const rotate = -90 + cumulative * 360;
        cumulative += fraction;
        return '<circle cx="50" cy="50" r="38" fill="none" stroke="' + seg.color + '" stroke-width="16" stroke-dasharray="' + dash.toFixed(1) + ' ' + (circumference - dash).toFixed(1) + '" transform="rotate(' + rotate.toFixed(1) + ' 50 50)"/>';
    }).join('');

    const legend = segments.map((seg) => {
        const count = summary[seg.key] || 0;
        const pct = total ? Math.round((count / total) * 100) : 0;
        const dot = seg.dotClass ? '<span class="ofc-dot ' + seg.dotClass + '"></span>' : '<span class="ofc-dot" style="background:#dc2626;"></span>';
        return '<div style="display:flex;justify-content:space-between;"><span>' + dot + ' ' + seg.label + '</span><span style="font-weight:700;">' + count + ' (' + pct + '%)</span></div>';
    }).join('');

    el.innerHTML = `
        <div style="font-size:13px;color:#6b7280;margin-bottom:6px;">Applications Processed</div>
        <div class="mdb-cpd-bar-wrap" style="margin-bottom:4px;">
            <div class="mdb-cpd-bar-fill" style="width:${percent}%;"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:12px;">
            <span style="color:#6b7280;">${summary.processed} of ${total} total applications processed this month.</span>
            <span style="font-weight:700;color:#0c4206;">${percent}%</span>
        </div>

        <div style="font-size:13px;font-weight:700;color:#1f2937;margin-bottom:10px;">Screening Status Breakdown</div>
        <div style="display:flex;align-items:center;gap:18px;">
            <div style="position:relative;width:90px;height:90px;flex-shrink:0;">
                <svg viewBox="0 0 100 100" style="width:100%;height:100%;">
                    <circle cx="50" cy="50" r="38" fill="none" stroke="#e5e7eb" stroke-width="16"/>
                    ${circles}
                </svg>
                <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;">
                    <span style="font-size:18px;font-weight:800;color:#1f2937;">${total}</span>
                    <span style="font-size:10px;color:#6b7280;">Total</span>
                </div>
            </div>
            <div style="flex:1;font-size:12px;display:flex;flex-direction:column;gap:5px;">
                ${legend}
            </div>
        </div>

        <div style="height:1px;background:#f3f4f6;margin:16px 0;"></div>

        <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
                <span style="display:flex;align-items:center;gap:8px;font-size:13px;color:#6b7280;"><i class="fas fa-stopwatch" style="color:#2563eb;"></i> Avg. time to first review</span>
                <span style="font-size:14px;font-weight:800;color:#1f2937;">${summary.avgReviewDays !== null ? summary.avgReviewDays + ' day' + (summary.avgReviewDays === 1 ? '' : 's') : '—'}</span>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;">
                <span style="display:flex;align-items:center;gap:8px;font-size:13px;color:#6b7280;"><i class="fas fa-calendar-week" style="color:#6b7280;"></i> Vs. last month</span>
                <span style="font-size:14px;font-weight:800;color:${summary.vsLastMonth >= 0 ? '#0c4206' : '#dc2626'};">${summary.vsLastMonth >= 0 ? '+' : ''}${summary.vsLastMonth} (${summary.lastMonthTotal} last month)</span>
            </div>
        </div>
    `;
}

function trusteeRenderActionRequired(items) {
    const el = document.getElementById('tdbActionRequired');
    if (!el) return;
    if (!items.length) {
        el.innerHTML = '<p style="font-size:12px;color:#6b7280;padding:10px 0;">All caught up — nothing needs action right now.</p>';
        return;
    }
    el.innerHTML = items.map((item) => `
        <button class="ofc-qa-btn" onclick="loadTrusteeSection('${item.section}')">
            <div class="ofc-qa-icon" style="background:${item.bg};color:${item.color};"><i class="fas ${item.icon}"></i></div>
            <div style="text-align:left;"><div style="font-size:13px;font-weight:700;">${item.title}</div><div style="font-size:11px;color:#6b7280;font-weight:400;">${item.subtitle}</div></div>
            <i class="fas fa-chevron-right ofc-qa-arrow"></i>
        </button>
    `).join('');
}

function trusteeRenderMonthlyOverview(overview) {
    const el = document.getElementById('tdbMonthlyOverview');
    if (!el) return;
    const total = overview.total || 0;
    const approvedPct = total ? Math.round((overview.approved / total) * 100) : 0;
    const rejectedPct = total ? Math.round((overview.rejected / total) * 100) : 0;
    el.innerHTML = `
        <div style="display:flex;align-items:center;gap:28px;">
            <div style="text-align:center;">
                <div style="font-size:32px;font-weight:800;color:#1f2937;">${total}</div>
                <div style="font-size:12px;color:#6b7280;">Total Applications</div>
                <div style="font-size:11px;color:#9ca3af;">This month</div>
            </div>
            <div style="flex:1;display:flex;flex-direction:column;gap:10px;">
                <div style="display:flex;align-items:center;justify-content:space-between;">
                    <span style="display:flex;align-items:center;gap:8px;font-size:13px;color:#6b7280;"><i class="fas fa-check-circle" style="color:#0c4206;"></i> Approved</span>
                    <span style="font-size:16px;font-weight:800;color:#0c4206;">${overview.approved}</span>
                </div>
                <div style="height:1px;background:#f3f4f6;"></div>
                <div style="display:flex;align-items:center;justify-content:space-between;">
                    <span style="display:flex;align-items:center;gap:8px;font-size:13px;color:#6b7280;"><i class="fas fa-search" style="color:#2563eb;"></i> Under Review</span>
                    <span style="font-size:16px;font-weight:800;color:#2563eb;">${overview.underReview}</span>
                </div>
                <div style="height:1px;background:#f3f4f6;"></div>
                <div style="display:flex;align-items:center;justify-content:space-between;">
                    <span style="display:flex;align-items:center;gap:8px;font-size:13px;color:#6b7280;"><i class="fas fa-times-circle" style="color:#dc2626;"></i> Rejected</span>
                    <span style="font-size:16px;font-weight:800;color:#dc2626;">${overview.rejected}</span>
                </div>
            </div>
            <div style="text-align:center;">
                <div style="font-size:32px;font-weight:800;color:#1f2937;">${approvedPct}%</div>
                <div style="font-size:12px;color:#6b7280;">Approved</div>
                <div style="font-size:11px;color:#9ca3af;">${rejectedPct}% Rejected</div>
            </div>
        </div>

        <div style="height:1px;background:#f3f4f6;margin:16px 0;"></div>

        <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
                <span style="display:flex;align-items:center;gap:8px;font-size:13px;color:#6b7280;"><i class="fas fa-stopwatch" style="color:#2563eb;"></i> Avg. time to first review</span>
                <span style="font-size:14px;font-weight:800;color:#1f2937;">${overview.avgReviewDays !== null ? overview.avgReviewDays + ' day' + (overview.avgReviewDays === 1 ? '' : 's') : '—'}</span>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;">
                <span style="display:flex;align-items:center;gap:8px;font-size:13px;color:#6b7280;"><i class="fas fa-calendar-week" style="color:#6b7280;"></i> Vs. last month</span>
                <span style="font-size:14px;font-weight:800;color:${overview.vsLastMonth >= 0 ? '#0c4206' : '#dc2626'};">${overview.vsLastMonth >= 0 ? '+' : ''}${overview.vsLastMonth} (${overview.lastMonthTotal} last month)</span>
            </div>
        </div>
    `;
}

function trusteeRenderRecentActivity(activity) {
    const el = document.getElementById('tdbRecentActivity');
    if (!el) return;
    if (!activity.length) {
        el.innerHTML = '<p style="font-size:12px;color:#6b7280;padding:10px 0;">No recent activity yet.</p>';
        return;
    }
    el.innerHTML = activity.map((item) => `
        <div class="ofc-cpd-item">
            <div class="ofc-cpd-icon" style="background:${item.bg};color:${item.color};"><i class="fas ${item.icon}"></i></div>
            <div class="ofc-cpd-body">
                <div class="ofc-cpd-title">${item.text}</div>
                <div class="ofc-cpd-meta">${trusteeFormatDateTime(item.created_at)}</div>
            </div>
        </div>
    `).join('');
}

// ── REVIEW APPLICATIONS (real data) ──
let trusteeReviewSortOrder = 'old-to-new';
let trusteeReviewSearchQuery = '';
let trusteeReviewTypeFilter = 'all';

// Every application on this page comes from the `applications` table, which
// only ever holds new-member submissions — renewals are a separate feature
// (member submits ID + receipt again on expiry) that goes straight to the
// treasurer for payment verification and never reaches trustee review.
function trusteeApplicationType() {
    return 'new';
}

function getReviewApplications() {
    // Defer the fetch until after this HTML has been inserted into the DOM,
    // otherwise #reviewApplicationsBody won't exist yet when we look it up.
    setTimeout(trusteeLoadReviewApplications, 0);
    setTimeout(trusteeLoadApplicationStats, 0);
    return `
        <h1 class="page-title">Review Applications</h1>
        <p class="page-subtitle">Screen and review submitted membership applications.</p>

        <div class="member-stats-grid" style="margin-bottom:20px;">
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#fff7ed;color:#ea580c;"><i class="fas fa-hourglass-start"></i></div>
                <div class="stat-details"><div class="stat-value" id="statNotYetReviewed">—</div><div class="stat-label">Not Yet Reviewed</div></div>
            </div>
        </div>

        <div style="display:flex;justify-content:flex-start;align-items:center;gap:12px;margin-bottom:12px;flex-wrap:wrap;">
            <input type="text" id="reviewApplicationsSearch" placeholder="Search by applicant name or app no..." class="msg-search" style="width:280px;" oninput="trusteeFilterReviewApplications(this.value)">
            <select id="reviewApplicationsTypeFilter" class="trustee-select" onchange="trusteeFilterReviewApplicationsByType(this.value)">
                <option value="all" selected>All Types</option>
                <option value="new">New Member</option>
                <option value="renewal">Renewal Member</option>
            </select>
            <label for="reviewApplicationsSort" style="font-size:13px;color:#6b7280;font-weight:600;">Sort by submitted:</label>
            <select id="reviewApplicationsSort" class="trustee-select" onchange="trusteeSortReviewApplications(this.value)">
                <option value="old-to-new" selected>Old to New</option>
                <option value="new-to-old">New to Old</option>
            </select>
        </div>

        <div class="trustee-table-wrapper trustee-table-scroll">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>App No.</th>
                        <th>Applicant</th>
                        <th>Type</th>
                        <th>Coverage</th>
                        <th>Submitted</th>
                        <th>Days Pending</th>
                        <th>Status</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="reviewApplicationsBody">
                    <tr><td colspan="8" style="text-align:center;color:#6b7280;padding:24px;">Loading applications…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

function trusteeDaysPending(iso) {
    if (!iso) return 0;
    const diffMs = Date.now() - new Date(iso).getTime();
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

function trusteeRenderReviewApplicationsRows(apps) {
    const tbody = document.getElementById('reviewApplicationsBody');
    if (!tbody) return;
    if (!apps.length) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#6b7280;padding:24px;">No applications are currently awaiting requirements review.</td></tr>';
        return;
    }
    tbody.innerHTML = apps.map(app => {
        const days = trusteeDaysPending(app.filed_at);
        const pendingColor = days >= 6 ? '#dc2626' : days >= 3 ? '#d97706' : '#16a34a';
        const pendingLabel = days < 1
            ? '<span class="trustee-badge badge-review" style="font-size:11px;">New</span>'
            : '<span style="color:' + pendingColor + ';font-weight:600;">' + days + ' day' + (days === 1 ? '' : 's') + '</span>';
        return `
            <tr>
                <td>${app.application_no}</td>
                <td>${trusteeApplicantName(app)}</td>
                <td>New Member</td>
                <td>${app.coverage_months} month(s)</td>
                <td>${trusteeFormatDate(app.filed_at)}</td>
                <td>${pendingLabel}</td>
                <td><span class="trustee-badge badge-review">Under Review</span></td>
                <td><button class="trustee-action-btn" onclick="openAppModal('${app.id}')"><i class="fas fa-eye"></i> Review</button></td>
            </tr>
        `;
    }).join('');
}

function trusteeSortReviewApplications(order) {
    trusteeReviewSortOrder = order;
    trusteeApplyReviewApplicationsFilters();
}

function trusteeFilterReviewApplications(query) {
    trusteeReviewSearchQuery = (query || '').trim().toLowerCase();
    trusteeApplyReviewApplicationsFilters();
}

function trusteeFilterReviewApplicationsByType(type) {
    trusteeReviewTypeFilter = type;
    trusteeApplyReviewApplicationsFilters();
}

function trusteeApplyReviewApplicationsFilters() {
    let apps = trusteeApplicationsCache;
    if (trusteeReviewTypeFilter !== 'all') {
        apps = apps.filter((app) => trusteeApplicationType(app) === trusteeReviewTypeFilter);
    }
    if (trusteeReviewSearchQuery) {
        apps = apps.filter((app) =>
            trusteeApplicantName(app).toLowerCase().includes(trusteeReviewSearchQuery) ||
            (app.application_no || '').toLowerCase().includes(trusteeReviewSearchQuery)
        );
    }

    const sorted = [...apps].sort((a, b) => {
        const ta = new Date(a.filed_at).getTime();
        const tb = new Date(b.filed_at).getTime();
        return trusteeReviewSortOrder === 'new-to-old' ? tb - ta : ta - tb;
    });
    trusteeRenderReviewApplicationsRows(sorted);
}

async function trusteeLoadApplicationStats() {
    try {
        const stats = await trusteeApiFetch('/trustee/application-stats');
        const notYetReviewedEl = document.getElementById('statNotYetReviewed');
        if (notYetReviewedEl) notYetReviewedEl.textContent = stats.notYetReviewed;
    } catch (err) { /* leave the placeholder as-is */ }
}

async function trusteeLoadReviewApplications() {
    const tbody = document.getElementById('reviewApplicationsBody');
    try {
        const apps = await trusteeApiFetch('/trustee/applications');
        trusteeApplicationsCache = apps;

        const badge = document.getElementById('reviewApplicationsBadge');
        if (badge) badge.textContent = apps.length;

        if (!tbody) return;
        trusteeSortReviewApplications(trusteeReviewSortOrder);
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#dc2626;padding:24px;">Failed to load applications: ' + err.message + '</td></tr>';
    }
}

// ── APPLICATION REVIEW MODAL (real data + real approve/reject) ──
let trusteeCurrentAppId = null;

async function openAppModal(appId) {
    if (!document.getElementById('appReviewModal')) createAppReviewModal();

    const app = trusteeApplicationsCache.find(a => a.id === appId) ||
                trusteeCorrectionsCache.find(a => a.id === appId);
    if (!app) return;

    trusteeCurrentAppId = appId;

    document.getElementById('armApplicant').textContent = trusteeApplicantName(app);
    document.getElementById('armAppNo').textContent = app.application_no;
    document.getElementById('armEmail').textContent = app.email;
    document.getElementById('armMobile').textContent = app.mobile_number;
    document.getElementById('armAddress').textContent = app.complete_address + ', ' + app.city + ', ' + app.province;
    document.getElementById('armCoverage').textContent = app.coverage_months + ' month(s) — ₱' + Number(app.amount_due).toLocaleString();
    document.getElementById('armDate').textContent = trusteeFormatDate(app.filed_at);
    document.getElementById('armStatus').textContent = app.status === 'requirements_rejected' ? 'Correction Needed' : 'Under Review';
    document.getElementById('armRemarks').value = '';

    const idPictureImg = document.getElementById('armIdPicture');
    idPictureImg.src = '';
    idPictureImg.style.display = 'none';
    document.getElementById('armIdPictureLoading').style.display = 'block';

    document.getElementById('appReviewModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';

    try {
        const docs = await trusteeApiFetch('/trustee/applications/' + appId + '/documents');
        idPictureImg.src = docs.idPictureUrl;
        idPictureImg.style.display = 'block';
        document.getElementById('armIdPictureLoading').style.display = 'none';
    } catch (err) {
        document.getElementById('armIdPictureLoading').textContent = 'Failed to load ID picture.';
    }
}

function closeAppModal() {
    document.getElementById('appReviewModal').style.display = 'none';
    document.body.style.overflow = 'auto';
    trusteeCurrentAppId = null;
}

function createAppReviewModal() {
    const html = `
        <div id="appReviewModal" class="modal" onclick="if(event.target===this)closeAppModal()">
            <div class="modal-content" style="max-width:720px;">
                <button class="modal-close" onclick="closeAppModal()"><i class="fas fa-times"></i></button>
                <div style="padding:35px 40px;max-height:85vh;overflow-y:auto;">
                    <h2 style="font-size:22px;font-weight:700;color:#1f2937;margin-bottom:5px;">
                        <i class="fas fa-file-alt" style="color:#0c4206;margin-right:8px;"></i>Application Review
                    </h2>
                    <p style="color:#6b7280;margin-bottom:25px;font-size:14px;">Review details and the uploaded ID picture, then take action on this application.</p>

                    <div class="info-grid" style="margin-bottom:20px;">
                        <div class="info-item"><label>Applicant</label><p id="armApplicant"></p></div>
                        <div class="info-item"><label>Application No.</label><p id="armAppNo"></p></div>
                        <div class="info-item"><label>Email</label><p id="armEmail"></p></div>
                        <div class="info-item"><label>Mobile Number</label><p id="armMobile"></p></div>
                        <div class="info-item"><label>Address</label><p id="armAddress"></p></div>
                        <div class="info-item"><label>Coverage</label><p id="armCoverage"></p></div>
                        <div class="info-item"><label>Submitted</label><p id="armDate"></p></div>
                        <div class="info-item"><label>Current Status</label><p id="armStatus"></p></div>
                    </div>

                    <div style="margin-bottom:20px;">
                        <label style="font-size:13px;font-weight:600;color:#374151;display:block;margin-bottom:8px;">
                            Uploaded ID Picture
                        </label>
                        <div style="border:1px solid #e5e7eb;border-radius:10px;padding:10px;background:#f9fafb;min-height:120px;display:flex;align-items:center;justify-content:center;">
                            <span id="armIdPictureLoading" style="color:#6b7280;font-size:13px;">Loading ID picture…</span>
                            <img id="armIdPicture" alt="Uploaded ID" style="max-width:100%;max-height:340px;border-radius:8px;display:none;cursor:zoom-in;" title="Click to view full size" onclick="openImageLightbox(this.src)">
                        </div>
                    </div>

                    <div style="margin-bottom:20px;">
                        <label style="font-size:13px;font-weight:600;color:#374151;display:block;margin-bottom:8px;">
                            Rejection Reason (required if rejecting)
                        </label>
                        <textarea id="armRemarks" rows="3" style="width:100%;border:1px solid #d1d5db;border-radius:8px;padding:10px;font-size:14px;resize:vertical;" placeholder="Explain what needs to be corrected..."></textarea>
                    </div>

                    <div class="modal-actions" style="flex-wrap:wrap;gap:10px;">
                        <button class="action-button primary-action" onclick="submitDecision('approve')">
                            <i class="fas fa-check"></i> Approve
                        </button>
                        <button class="action-button" style="background:#fef2f2;color:#dc2626;border:1px solid #fca5a5;" onclick="submitDecision('reject')">
                            <i class="fas fa-times"></i> Reject / Request Correction
                        </button>
                        <button class="action-button secondary-action" onclick="closeAppModal()">
                            <i class="fas fa-times"></i> Close
                        </button>
                    </div>
                </div>
            </div>
        </div>`;
    document.body.insertAdjacentHTML('beforeend', html);
}

async function submitDecision(action) {
    if (!trusteeCurrentAppId) return;
    const remarks = document.getElementById('armRemarks').value.trim();

    if (action === 'reject' && !remarks) {
        showModal('Reason Required', 'Please enter a rejection reason before rejecting this application.', 'warning');
        return;
    }

    try {
        if (action === 'approve') {
            await trusteeApiFetch('/trustee/applications/' + trusteeCurrentAppId + '/approve', { method: 'POST' });
            showModal('Application Approved', 'Application has been approved and moved to Payment Verification for the Treasurer.', 'success');
        } else {
            await trusteeApiFetch('/trustee/applications/' + trusteeCurrentAppId + '/reject', { method: 'POST', json: { reason: remarks } });
            showModal('Correction Requested', 'The applicant has been notified by email to fix and resubmit their application.', 'warning');
        }
        closeAppModal();
        trusteeLoadReviewApplications();
    } catch (err) {
        showModal('Action Failed', err.message, 'error');
    }
}

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const m = document.getElementById('appReviewModal');
        if (m && m.style.display === 'flex') closeAppModal();
    }
});

// ── VALIDATE REQUIREMENTS ──
function getValidateRequirements() {
    return `
        <h1 class="page-title">Validate Requirements</h1>
        <p class="page-subtitle">Double-check submitted documents and requirements per application.</p>

        <div class="trustee-table-wrapper">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>App No.</th>
                        <th>Applicant</th>
                        <th>PRC License</th>
                        <th>Valid ID</th>
                        <th>Proof of Payment</th>
                        <th>Photo</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>2026-CAV-00128</td>
                        <td>Maria Santos</td>
                        <td><span class="trustee-badge badge-approved"><i class="fas fa-check"></i> Submitted</span></td>
                        <td><span class="trustee-badge badge-approved"><i class="fas fa-check"></i> Submitted</span></td>
                        <td><span class="trustee-badge badge-pending"><i class="fas fa-clock"></i> Pending</span></td>
                        <td><span class="trustee-badge badge-approved"><i class="fas fa-check"></i> Submitted</span></td>
                        <td><button class="trustee-action-btn" onclick="openAppModal('Maria Santos','2026-CAV-00128','Renewal','June 28, 2026','Pending')"><i class="fas fa-tasks"></i> Validate</button></td>
                    </tr>
                    <tr>
                        <td>2026-CAV-00127</td>
                        <td>Pedro Garcia</td>
                        <td><span class="trustee-badge badge-approved"><i class="fas fa-check"></i> Submitted</span></td>
                        <td><span class="trustee-badge badge-correction"><i class="fas fa-exclamation"></i> Invalid</span></td>
                        <td><span class="trustee-badge badge-approved"><i class="fas fa-check"></i> Submitted</span></td>
                        <td><span class="trustee-badge badge-approved"><i class="fas fa-check"></i> Submitted</span></td>
                        <td><button class="trustee-action-btn" onclick="openAppModal('Pedro Garcia','2026-CAV-00127','New Member','June 27, 2026','Under Review')"><i class="fas fa-tasks"></i> Validate</button></td>
                    </tr>
                    <tr>
                        <td>2026-CAV-00126</td>
                        <td>Ana Reyes</td>
                        <td><span class="trustee-badge badge-pending"><i class="fas fa-clock"></i> Missing</span></td>
                        <td><span class="trustee-badge badge-approved"><i class="fas fa-check"></i> Submitted</span></td>
                        <td><span class="trustee-badge badge-pending"><i class="fas fa-clock"></i> Missing</span></td>
                        <td><span class="trustee-badge badge-approved"><i class="fas fa-check"></i> Submitted</span></td>
                        <td><button class="trustee-action-btn" onclick="openAppModal('Ana Reyes','2026-CAV-00126','Renewal','June 25, 2026','Correction Needed')"><i class="fas fa-tasks"></i> Validate</button></td>
                    </tr>
                </tbody>
            </table>
        </div>
    `;
}

// ── APPROVE / REJECT ──
function getApproveReject() {
    return `
        <h1 class="page-title">Approve / Reject Applications</h1>
        <p class="page-subtitle">Make final decisions on validated membership applications.</p>

        <div class="trustee-table-wrapper">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>App No.</th>
                        <th>Applicant</th>
                        <th>Type</th>
                        <th>Requirements</th>
                        <th>Payment</th>
                        <th>Decision</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>2026-CAV-00128</td>
                        <td>Maria Santos</td>
                        <td>Renewal</td>
                        <td><span class="trustee-badge badge-review">Incomplete</span></td>
                        <td><span class="trustee-badge badge-pending">Pending</span></td>
                        <td>
                            <div style="display:flex;gap:6px;">
                                <button class="trustee-action-btn approve-btn" onclick="quickDecision(this,'approve')"><i class="fas fa-check"></i></button>
                                <button class="trustee-action-btn reject-btn" onclick="quickDecision(this,'reject')"><i class="fas fa-times"></i></button>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td>2026-CAV-00127</td>
                        <td>Pedro Garcia</td>
                        <td>New Member</td>
                        <td><span class="trustee-badge badge-correction">Has Issues</span></td>
                        <td><span class="trustee-badge badge-approved">Verified</span></td>
                        <td>
                            <div style="display:flex;gap:6px;">
                                <button class="trustee-action-btn approve-btn" onclick="quickDecision(this,'approve')"><i class="fas fa-check"></i></button>
                                <button class="trustee-action-btn reject-btn" onclick="quickDecision(this,'reject')"><i class="fas fa-times"></i></button>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td>2026-CAV-00125</td>
                        <td>Juan Cruz</td>
                        <td>Renewal</td>
                        <td><span class="trustee-badge badge-approved">Complete</span></td>
                        <td><span class="trustee-badge badge-approved">Verified</span></td>
                        <td>
                            <div style="display:flex;gap:6px;">
                                <button class="trustee-action-btn approve-btn" onclick="quickDecision(this,'approve')"><i class="fas fa-check"></i></button>
                                <button class="trustee-action-btn reject-btn" onclick="quickDecision(this,'reject')"><i class="fas fa-times"></i></button>
                            </div>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    `;
}

function quickDecision(btn, action) {
    const row = btn.closest('tr');
    const name = row.cells[1].textContent;
    if (action === 'approve') {
        showModal('Application Approved', 'Application for ' + name + ' has been APPROVED.\nApplicant will be notified.', 'success');
    } else {
        showModal('Application Rejected', 'Application for ' + name + ' has been REJECTED.\nApplicant will be notified with reason.', 'error');
    }
}

// ── REQUEST CORRECTIONS ──
function getRequestCorrections() {
    // Same deferred-fetch fix as getReviewApplications — wait for the DOM insert.
    setTimeout(trusteeLoadCorrections, 0);
    return `
        <h1 class="page-title">Request Corrections</h1>
        <p class="page-subtitle">Applications that have been resubmitted and are ready for another look.</p>

        <div class="trustee-table-wrapper">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>App No.</th>
                        <th>Applicant</th>
                        <th>Issue Found</th>
                        <th>Date Flagged</th>
                        <th>Status</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="correctionsBody">
                    <tr><td colspan="6" style="text-align:center;color:#6b7280;padding:24px;">Loading correction requests…</td></tr>
                </tbody>
            </table>
        </div>

        <h1 class="page-title" style="font-size:20px;margin-top:30px;">Reject History</h1>
        <p class="page-subtitle">Rejected applications still waiting on the applicant to resubmit.</p>

        <div class="trustee-table-wrapper">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>App No.</th>
                        <th>Applicant</th>
                        <th>Issue Found</th>
                        <th>Date Flagged</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody id="rejectHistoryBody">
                    <tr><td colspan="5" style="text-align:center;color:#6b7280;padding:24px;">Loading reject history…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

async function trusteeLoadCorrections() {
    const tbody = document.getElementById('correctionsBody');
    const historyBody = document.getElementById('rejectHistoryBody');
    try {
        const apps = await trusteeApiFetch('/trustee/corrections');
        trusteeCorrectionsCache = apps;

        const resubmitted = apps.filter((app) => app.status !== 'requirements_rejected');
        const awaitingResubmission = apps.filter((app) => app.status === 'requirements_rejected');

        if (tbody) {
            tbody.innerHTML = resubmitted.length ? resubmitted.map(app => `
                <tr>
                    <td>${app.application_no}</td>
                    <td>${trusteeApplicantName(app)}</td>
                    <td>${app.requirements_rejection_reason || '—'}</td>
                    <td>${trusteeFormatDate(app.requirements_reviewed_at)}</td>
                    <td><span class="trustee-badge badge-approved">Resubmitted</span></td>
                    <td><button class="trustee-action-btn" onclick="openAppModal('${app.id}')"><i class="fas fa-eye"></i> Review</button></td>
                </tr>
            `).join('') : '<tr><td colspan="6" style="text-align:center;color:#6b7280;padding:24px;">No resubmitted applications right now.</td></tr>';
        }

        if (historyBody) {
            historyBody.innerHTML = awaitingResubmission.length ? awaitingResubmission.map(app => `
                <tr>
                    <td>${app.application_no}</td>
                    <td>${trusteeApplicantName(app)}</td>
                    <td>${app.requirements_rejection_reason || '—'}</td>
                    <td>${trusteeFormatDate(app.requirements_reviewed_at)}</td>
                    <td><span class="trustee-badge badge-correction">Awaiting Resubmission</span></td>
                </tr>
            `).join('') : '<tr><td colspan="5" style="text-align:center;color:#6b7280;padding:24px;">No rejected applications awaiting resubmission.</td></tr>';
        }
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#dc2626;padding:24px;">Failed to load corrections: ' + err.message + '</td></tr>';
        if (historyBody) historyBody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#dc2626;padding:24px;">Failed to load reject history.</td></tr>';
    }
}

// ── UPDATE STATUS (real data) ──
let trusteeManageableCache = [];

const TRUSTEE_STATUS_LABELS = {
    requirements_review: { label: 'Under Review', badge: 'badge-review' },
    requirements_rejected: { label: 'Correction Needed', badge: 'badge-correction' },
    payment_verification: { label: 'Approved', badge: 'badge-approved' }
};

function getUpdateStatus() {
    setTimeout(trusteeLoadManageableApplications, 0);
    return `
        <h1 class="page-title">Update Application Status</h1>
        <p class="page-subtitle">Manually update the status of membership applications as they progress.</p>

        <div class="trustee-table-wrapper trustee-table-scroll">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>App No.</th>
                        <th>Applicant</th>
                        <th>Current Status</th>
                        <th>Update To</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="updateStatusBody">
                    <tr><td colspan="5" style="text-align:center;color:#6b7280;padding:24px;">Loading applications…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

async function trusteeLoadManageableApplications() {
    const tbody = document.getElementById('updateStatusBody');
    try {
        const apps = await trusteeApiFetch('/trustee/applications/manageable');
        trusteeManageableCache = apps;
        if (!tbody) return;
        if (!apps.length) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#6b7280;padding:24px;">No applications to manage right now.</td></tr>';
            return;
        }
        tbody.innerHTML = apps.map((app) => {
            const current = TRUSTEE_STATUS_LABELS[app.status] || { label: app.status, badge: 'badge-pending' };
            const reasonVisible = app.status === 'requirements_rejected';
            return `
                <tr data-app-id="${app.id}">
                    <td>${app.application_no}</td>
                    <td>${trusteeApplicantName(app)}</td>
                    <td><span class="trustee-badge ${current.badge}">${current.label}</span></td>
                    <td>
                        <select class="trustee-select" onchange="trusteeToggleStatusReason(this)">
                            <option value="requirements_review" ${app.status === 'requirements_review' ? 'selected' : ''}>Under Review</option>
                            <option value="requirements_rejected" ${app.status === 'requirements_rejected' ? 'selected' : ''}>Correction Needed</option>
                            <option value="payment_verification" ${app.status === 'payment_verification' ? 'selected' : ''}>Approved</option>
                        </select>
                        <textarea class="trustee-status-reason" style="display:${reasonVisible ? 'block' : 'none'};margin-top:6px;width:100%;font-size:12px;padding:6px;border:1px solid #d1d5db;border-radius:6px;resize:vertical;" rows="2" placeholder="Explain what needs to be corrected...">${reasonVisible ? (app.requirements_rejection_reason || '') : ''}</textarea>
                    </td>
                    <td><button class="trustee-action-btn" onclick="trusteeSaveStatus(this)"><i class="fas fa-save"></i> Save</button></td>
                </tr>
            `;
        }).join('');
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#dc2626;padding:24px;">Failed to load applications: ' + err.message + '</td></tr>';
    }
}

function trusteeToggleStatusReason(selectEl) {
    const textarea = selectEl.closest('td').querySelector('.trustee-status-reason');
    textarea.style.display = selectEl.value === 'requirements_rejected' ? 'block' : 'none';
}

async function trusteeSaveStatus(btn) {
    const row = btn.closest('tr');
    const appId = row.getAttribute('data-app-id');
    const targetStatus = row.querySelector('.trustee-select').value;
    const reason = row.querySelector('.trustee-status-reason').value.trim();

    if (targetStatus === 'requirements_rejected' && !reason) {
        showModal('Reason Required', 'Please explain what the applicant needs to correct before saving.', 'warning');
        return;
    }

    try {
        await trusteeApiFetch('/trustee/applications/' + appId + '/set-status', {
            method: 'POST',
            json: { targetStatus, reason }
        });
        showModal('Status Updated', 'The application status has been updated.', 'success');
        trusteeLoadManageableApplications();
        trusteeLoadApplicationStats();
    } catch (err) {
        showModal('Update Failed', err.message || 'Failed to update status.', 'error');
    }
}

// ── SCREENING REPORTS ──
function getScreeningReports() {
    return `
        <h1 class="page-title">Screening Reports</h1>
        <p class="page-subtitle">Generate and view summary reports for membership screening activities.</p>

        <div class="member-stats-grid" style="margin-bottom:30px;">
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-users"></i></div>
                <div class="stat-details"><div class="stat-value">22</div><div class="stat-label">Total Applications</div></div>
            </div>
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#ecfdf5;color:#16a34a;"><i class="fas fa-check-circle"></i></div>
                <div class="stat-details"><div class="stat-value">14</div><div class="stat-label">Approved</div></div>
            </div>
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#fef2f2;color:#dc2626;"><i class="fas fa-times-circle"></i></div>
                <div class="stat-details"><div class="stat-value">2</div><div class="stat-label">Rejected</div></div>
            </div>
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#fef3c7;color:#d97706;"><i class="fas fa-hourglass-half"></i></div>
                <div class="stat-details"><div class="stat-value">6</div><div class="stat-label">Still Pending</div></div>
            </div>
        </div>

        <div class="renewal-container">
            <div class="renewal-form-card">
                <h3>Generate Report</h3>
                <form class="member-form" onsubmit="generateReport(event)">
                    <div class="form-row">
                        <div class="form-group">
                            <label>Report Type</label>
                            <select required>
                                <option>Monthly Screening Summary</option>
                                <option>Approved Applications</option>
                                <option>Rejected Applications</option>
                                <option>Pending Applications</option>
                                <option>Corrections Requested</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Period</label>
                            <select required>
                                <option>June 2026</option>
                                <option>May 2026</option>
                                <option>April 2026</option>
                                <option>Q2 2026</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label>Format</label>
                            <select>
                                <option>PDF</option>
                                <option>Excel (.xlsx)</option>
                                <option>CSV</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Include Status Breakdown</label>
                            <select>
                                <option>Yes</option>
                                <option>No</option>
                            </select>
                        </div>
                    </div>
                    <button type="submit" class="action-button primary-action">
                        <i class="fas fa-file-download"></i> Generate Report
                    </button>
                </form>
            </div>
        </div>
    `;
}

function generateReport(e) {
    e.preventDefault();
    showModal('Report Generated', 'Your screening report has been generated successfully.\n\nIt is ready for download.', 'success');
}

// ── CHATROOM ──
function getTrusteeChatroom() {
    return `
        <h1 class="page-title">Group Chat</h1>
        <p class="page-subtitle">Communicate with members and fellow trustees.</p>

        <div class="chatroom-container">
            <div class="chatroom-sidebar">
                <h3>Available Chatrooms</h3>
                <div class="chatroom-list">
                    <div class="chatroom-item active">
                        <i class="fas fa-user-shield"></i>
                        <div><h4>Trustees Channel</h4><p>8 trustees</p></div>
                        <span class="chat-badge">3</span>
                    </div>
                    <div class="chatroom-item">
                        <i class="fas fa-users"></i>
                        <div><h4>General Discussion</h4><p>125 members</p></div>
                    </div>
                    <div class="chatroom-item">
                        <i class="fas fa-clipboard-check"></i>
                        <div><h4>Screening Team</h4><p>12 members</p></div>
                        <span class="chat-badge">2</span>
                    </div>
                </div>
            </div>

            <div class="chatroom-main">
                <div class="chatroom-header">
                    <h3><i class="fas fa-user-shield"></i> Trustees Channel</h3>
                    <span>8 trustees online</span>
                </div>
                <div class="chatroom-messages">
                    <div class="chat-message">
                        <div class="chat-avatar">RP</div>
                        <div class="chat-content">
                            <div class="chat-author">Ramon Pascual <span class="chat-time">9:00 AM</span></div>
                            <div class="chat-text">Good morning! There are 8 pending applications to review today.</div>
                        </div>
                    </div>
                    <div class="chat-message">
                        <div class="chat-avatar">ES</div>
                        <div class="chat-content">
                            <div class="chat-author">Elena Santos <span class="chat-time">9:05 AM</span></div>
                            <div class="chat-text">I'll take the first 3. The ones with incomplete docs I'll flag for corrections.</div>
                        </div>
                    </div>
                    <div class="chat-message">
                        <div class="chat-avatar">MG</div>
                        <div class="chat-content">
                            <div class="chat-author">Manuel Garcia <span class="chat-time">9:10 AM</span></div>
                            <div class="chat-text">Noted. I'll cover the rest. Let's sync again by noon.</div>
                        </div>
                    </div>
                </div>
                <div class="chatroom-input">
                    <input type="text" placeholder="Type your message...">
                    <button class="send-btn"><i class="fas fa-paper-plane"></i></button>
                </div>
            </div>
        </div>
    `;
}

// ── MESSAGES (shared real-data chat module — see shared-chat.js) ──
function getTrusteeMessages() {
    setTimeout(() => PametChat.init(trusteeApiFetch, '/trustee', 'Trustee'), 0);
    return PametChat.getMessagesHtml();
}

function openNewMessageModal() {
    showModal('New Message', 'Search for a member or officer in Private Messages to start a conversation.', 'info');
}

// ── PROFILE (shared real-data profile module — see shared-profile.js) ──
function getTrusteeProfile() {
    setTimeout(() => PametProfile.init(trusteeApiFetch, '/trustee', { icon: 'fa-user-shield', title: 'Board of Trustees' }), 0);
    return PametProfile.getProfileHtml();
}


