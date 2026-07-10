// ── Real API helpers (bridges this legacy UI to the real backend) ──
function secretaryApiBase() {
    return (window.__PAMET_API_BASE__ || 'http://localhost:4000/api');
}

async function secretaryApiFetch(path, options) {
    options = options || {};
    const token = localStorage.getItem('pamet_token');
    const headers = options.headers || {};
    if (token) headers['Authorization'] = 'Bearer ' + token;
    if (options.json) {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(options.json);
        delete options.json;
    }
    const res = await fetch(secretaryApiBase() + path, Object.assign({}, options, { headers }));
    let data = null;
    try { data = await res.json(); } catch (e) { /* no body */ }
    if (!res.ok) throw new Error((data && data.error) || 'Request failed.');
    return data;
}

function secretaryApplicantName(app) {
    return [app.first_name, app.middle_name, app.last_name].filter(Boolean).join(' ');
}

function secretaryFormatDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

// In-memory caches so action handlers can look up full records without refetching.
let secretaryPametCheckCache = [];
let secretaryAwaitingEmailCache = [];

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

// Shared info modal
function showModal(title, message, type) {
    type = type || 'success';
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-times-circle',
        warning: 'fa-exclamation-circle',
        info: 'fa-info-circle'
    };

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
        el.addEventListener('click', function(e) {
            if (e.target === el) closeSharedModal();
        });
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
    if (el) {
        el.classList.remove('open');
        document.body.style.overflow = 'auto';
    }
}

// Secretary login handler
function handleSecretaryLogin(event) {
    event.preventDefault();
    const username = document.getElementById('username').value;
    localStorage.setItem('secretaryName', username);
    localStorage.setItem('secretaryLoggedIn', 'true');
    window.location.href = 'secretary-dashboard.html';
}

// Auth check
function checkSecretaryAuth() {
    const isLoggedIn = localStorage.getItem('secretaryLoggedIn');
    if (!isLoggedIn && window.location.pathname.includes('secretary-dashboard')) {
        window.location.href = 'secretary-login.html';
    }
}

document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('secretary-dashboard')) {
        checkSecretaryAuth();
        initializeSecretaryDashboard();
    }

    setTimeout(addRippleEffects, 100);
});

function initializeSecretaryDashboard() {
    const secretaryName = localStorage.getItem('secretaryName') || 'Secretary';
    const n1 = document.getElementById('secretaryNameDisplay');
    const n2 = document.getElementById('secretaryNameDisplay2');

    if (n1) n1.textContent = secretaryName;
    if (n2) n2.textContent = secretaryName;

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
            loadSecretarySection(href.substring(1));
        });
    });

    loadSecretarySection('dashboard');
}

function loadSecretarySection(section) {
    const contentArea = document.getElementById('secretaryContent');

    switch (section) {
        case 'dashboard':
            contentArea.innerHTML = getSecretaryDashboard();
            break;
        case 'encode-applications':
            contentArea.innerHTML = getEncodeApprovedApplications();
            break;
        case 'update-records':
            contentArea.innerHTML = getUpdateMembershipRecords();
            break;
        case 'renewals':
            contentArea.innerHTML = getProcessRenewals();
            break;
        case 'verify-pamet-account':
            contentArea.innerHTML = getPametAccountVerification();
            break;
        case 'update-progress':
            contentArea.innerHTML = getUpdateApplicationProgress();
            break;
        case 'monitor-records':
            contentArea.innerHTML = getMonitorMembershipRecords();
            break;
        case 'reports':
            contentArea.innerHTML = getMembershipReports();
            break;
        case 'chatroom':
            contentArea.innerHTML = getSecretaryChatroom();
            break;
        case 'messages':
            contentArea.innerHTML = getSecretaryMessages();
            break;
        case 'profile':
            contentArea.innerHTML = getSecretaryProfile();
            break;
        default:
            contentArea.innerHTML = getSecretaryDashboard();
    }

    setTimeout(addRippleEffects, 50);
}

function getSecretaryDashboard() {
    return `
        <div class="mdb-stats-row" style="grid-template-columns:repeat(6,1fr);">
            <div class="mdb-stat-card" style="flex-direction:column;align-items:flex-start;gap:6px;">
                <div style="display:flex;align-items:center;gap:12px;">
                    <div class="mdb-stat-icon" style="background:#dbeafe;color:#2563eb;"><i class="fas fa-keyboard"></i></div>
                    <div class="mdb-stat-body">
                        <div class="mdb-stat-value">8</div>
                        <div class="mdb-stat-label">Approved Applications</div>
                        <span class="mdb-stat-sub" style="background:#dbeafe;color:#2563eb;">Trustee and payment validated</span>
                    </div>
                </div>
                <a class="mdb-stat-link" onclick="loadSecretarySection('encode-applications')">View approved →</a>
            </div>
            <div class="mdb-stat-card" style="flex-direction:column;align-items:flex-start;gap:6px;">
                <div style="display:flex;align-items:center;gap:12px;">
                    <div class="mdb-stat-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-folder-open"></i></div>
                    <div class="mdb-stat-body">
                        <div class="mdb-stat-value" style="color:#0c4206;">34</div>
                        <div class="mdb-stat-label">Records Updated</div>
                        <span class="mdb-stat-sub" style="background:#ecfdf5;color:#0c4206;">This week</span>
                    </div>
                </div>
                <a class="mdb-stat-link" onclick="loadSecretarySection('update-records')">View records →</a>
            </div>
            <div class="mdb-stat-card" style="flex-direction:column;align-items:flex-start;gap:6px;">
                <div style="display:flex;align-items:center;gap:12px;">
                    <div class="mdb-stat-icon" style="background:#fff7ed;color:#ea580c;"><i class="fas fa-sync-alt"></i></div>
                    <div class="mdb-stat-body">
                        <div class="mdb-stat-value">12</div>
                        <div class="mdb-stat-label">Renewals to Process</div>
                        <span class="mdb-stat-sub" style="background:#fff7ed;color:#ea580c;">4 expiring soon</span>
                    </div>
                </div>
                <a class="mdb-stat-link" style="color:#ea580c;" onclick="loadSecretarySection('renewals')">Process renewals →</a>
            </div>
            <div class="mdb-stat-card" style="flex-direction:column;align-items:flex-start;gap:6px;">
                <div style="display:flex;align-items:center;gap:12px;">
                    <div class="mdb-stat-icon" style="background:#fef3c7;color:#d97706;"><i class="fas fa-route"></i></div>
                    <div class="mdb-stat-body">
                        <div class="mdb-stat-value">9</div>
                        <div class="mdb-stat-label">Progress Updates</div>
                        <span class="mdb-stat-sub" style="background:#fef3c7;color:#d97706;">Awaiting update</span>
                    </div>
                </div>
                <a class="mdb-stat-link" style="color:#d97706;" onclick="loadSecretarySection('update-progress')">Update status →</a>
            </div>
            <div class="mdb-stat-card" style="flex-direction:column;align-items:flex-start;gap:6px;">
                <div style="display:flex;align-items:center;gap:12px;">
                    <div class="mdb-stat-icon" style="background:#ede9fe;color:#7c3aed;"><i class="fas fa-user-check"></i></div>
                    <div class="mdb-stat-body">
                        <div class="mdb-stat-value" style="color:#7c3aed;" id="dashPametPendingCount">3</div>
                        <div class="mdb-stat-label">PAMET Inc. Account Checks</div>
                        <span class="mdb-stat-sub" style="background:#ede9fe;color:#7c3aed;">Awaiting your approval</span>
                    </div>
                </div>
                <a class="mdb-stat-link" style="color:#7c3aed;" onclick="loadSecretarySection('verify-pamet-account')">Verify accounts →</a>
            </div>
            <div class="mdb-stat-card" style="flex-direction:column;align-items:flex-start;gap:6px;">
                <div style="display:flex;align-items:center;gap:12px;">
                    <div class="mdb-stat-icon" style="background:#fce7f3;color:#db2777;"><i class="fas fa-comments"></i></div>
                    <div class="mdb-stat-body">
                        <div class="mdb-stat-value">6</div>
                        <div class="mdb-stat-label">Unread Messages</div>
                        <span class="mdb-stat-sub" style="background:#fce7f3;color:#db2777;">2 direct messages</span>
                    </div>
                </div>
                <a class="mdb-stat-link" style="color:#db2777;" onclick="loadSecretarySection('messages')">Open inbox →</a>
            </div>
        </div>

        <div class="mdb-middle-row" style="grid-template-columns:1.1fr 1fr 1fr;">
            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-clock"></i> Approved Applications</span>
                    <a class="mdb-view-all" onclick="loadSecretarySection('encode-applications')">View all →</a>
                </div>
                <div class="ofc-cpd-list">
                    <div class="ofc-cpd-item"><div class="trd-avatar">MS</div><div class="ofc-cpd-body"><div class="ofc-cpd-title">Maria Santos</div><div class="ofc-cpd-meta">Renewal · Trustee approved and payment validated · July 7, 2026</div><span class="trustee-badge badge-approved" style="font-size:10px;">READY TO EMAIL</span></div></div>
                    <div class="ofc-cpd-item"><div class="trd-avatar">PG</div><div class="ofc-cpd-body"><div class="ofc-cpd-title">Pedro Garcia</div><div class="ofc-cpd-meta">New Member · Trustee approved and payment validated · July 7, 2026</div><span class="trustee-badge badge-approved" style="font-size:10px;">READY TO EMAIL</span></div></div>
                    <div class="ofc-cpd-item"><div class="trd-avatar">AR</div><div class="ofc-cpd-body"><div class="ofc-cpd-title">Ana Reyes</div><div class="ofc-cpd-meta">Renewal · Trustee approved and payment validated · July 6, 2026</div><span class="trustee-badge badge-approved" style="font-size:10px;">READY TO EMAIL</span></div></div>
                    <div class="ofc-cpd-item"><div class="trd-avatar">JC</div><div class="ofc-cpd-body"><div class="ofc-cpd-title">Juan Cruz</div><div class="ofc-cpd-meta">New Member · Trustee approved and payment validated · July 6, 2026</div><span class="trustee-badge badge-approved" style="font-size:10px;">READY TO EMAIL</span></div></div>
                </div>
                <a class="mdb-view-all" style="display:block;margin-top:12px;font-size:13px;" onclick="loadSecretarySection('encode-applications')">Open approved applications →</a>
            </div>

            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-chart-pie"></i> Membership Processing Summary</span>
                    <a class="mdb-view-all" onclick="loadSecretarySection('reports')">View report →</a>
                </div>
                <div style="font-size:13px;color:#6b7280;margin-bottom:6px;">Monthly Processing Completion</div>
                <div class="mdb-cpd-bar-wrap" style="margin-bottom:4px;">
                    <div class="mdb-cpd-bar-fill" style="width:78%;"></div>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:14px;">
                    <span style="color:#6b7280;">39 of 50 membership tasks completed this month.</span>
                    <span style="font-weight:700;color:#0c4206;">78%</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;">
                    <div style="display:flex;justify-content:space-between;"><span><span class="ofc-dot green"></span> Encoded Records</span><span style="font-weight:700;">21</span></div>
                    <div style="display:flex;justify-content:space-between;"><span><span class="ofc-dot blue"></span> Updated Records</span><span style="font-weight:700;">13</span></div>
                    <div style="display:flex;justify-content:space-between;"><span><span class="ofc-dot orange"></span> Renewals Processed</span><span style="font-weight:700;">5</span></div>
                    <div style="display:flex;justify-content:space-between;"><span><span class="ofc-dot" style="background:#dc2626;"></span> Delayed Cases</span><span style="font-weight:700;">2</span></div>
                </div>
                <button class="mdb-cpd-btn" style="margin-top:14px;width:100%;" onclick="loadSecretarySection('monitor-records')">
                    <i class="fas fa-users"></i> Monitor Membership Records
                </button>
            </div>

            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-exclamation-triangle" style="color:#d97706;"></i> Action Required</span>
                    <a class="mdb-view-all" onclick="loadSecretarySection('update-progress')">View all →</a>
                </div>
                <div class="ofc-qa-list">
                    <button class="ofc-qa-btn" onclick="loadSecretarySection('verify-pamet-account')">
                        <div class="ofc-qa-icon" style="background:#ede9fe;color:#7c3aed;"><i class="fas fa-user-check"></i></div>
                        <div style="text-align:left;"><div style="font-size:13px;font-weight:700;">3 PAMET Inc. accounts to verify</div><div style="font-size:11px;color:#6b7280;font-weight:400;">Approve members who have created their PAMET Inc. account</div></div>
                        <i class="fas fa-chevron-right ofc-qa-arrow"></i>
                    </button>
                    <button class="ofc-qa-btn" onclick="loadSecretarySection('encode-applications')">
                        <div class="ofc-qa-icon" style="background:#dbeafe;color:#2563eb;"><i class="fas fa-keyboard"></i></div>
                        <div style="text-align:left;"><div style="font-size:13px;font-weight:700;">8 approved applications are ready</div><div style="font-size:11px;color:#6b7280;font-weight:400;">Send verification links to registered emails</div></div>
                        <i class="fas fa-chevron-right ofc-qa-arrow"></i>
                    </button>
                    <button class="ofc-qa-btn" onclick="loadSecretarySection('renewals')">
                        <div class="ofc-qa-icon" style="background:#fff7ed;color:#ea580c;"><i class="fas fa-sync-alt"></i></div>
                        <div style="text-align:left;"><div style="font-size:13px;font-weight:700;">4 renewals expire this week</div><div style="font-size:11px;color:#6b7280;font-weight:400;">Process documents and update expiry dates</div></div>
                        <i class="fas fa-chevron-right ofc-qa-arrow"></i>
                    </button>
                    <button class="ofc-qa-btn" onclick="loadSecretarySection('update-progress')">
                        <div class="ofc-qa-icon" style="background:#fef3c7;color:#d97706;"><i class="fas fa-route"></i></div>
                        <div style="text-align:left;"><div style="font-size:13px;font-weight:700;">3 applications need progress updates</div><div style="font-size:11px;color:#6b7280;font-weight:400;">Applicants are waiting for status changes</div></div>
                        <i class="fas fa-chevron-right ofc-qa-arrow"></i>
                    </button>
                    <button class="ofc-qa-btn" onclick="loadSecretarySection('messages')">
                        <div class="ofc-qa-icon" style="background:#fce7f3;color:#db2777;"><i class="fas fa-envelope"></i></div>
                        <div style="text-align:left;"><div style="font-size:13px;font-weight:700;">2 direct messages from members</div><div style="font-size:11px;color:#6b7280;font-weight:400;">Membership record inquiries pending response</div></div>
                        <i class="fas fa-chevron-right ofc-qa-arrow"></i>
                    </button>
                </div>
            </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:0;">
            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-id-card"></i> Renewal Tracker</span>
                    <a class="mdb-view-all" onclick="loadSecretarySection('renewals')">View renewals →</a>
                </div>
                <div class="ofc-cpd-list">
                    <div class="ofc-cpd-item"><div class="ofc-cpd-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-check-circle"></i></div><div class="ofc-cpd-body"><div class="ofc-cpd-title">5 renewals completed</div><div class="ofc-cpd-meta">Membership validity updated today</div></div></div>
                    <div class="ofc-cpd-item"><div class="ofc-cpd-icon" style="background:#fff7ed;color:#ea580c;"><i class="fas fa-clock"></i></div><div class="ofc-cpd-body"><div class="ofc-cpd-title">4 renewals pending payment confirmation</div><div class="ofc-cpd-meta">Awaiting final posting to records</div></div></div>
                    <div class="ofc-cpd-item"><div class="ofc-cpd-icon" style="background:#dbeafe;color:#2563eb;"><i class="fas fa-calendar-check"></i></div><div class="ofc-cpd-body"><div class="ofc-cpd-title">12 members expire this month</div><div class="ofc-cpd-meta">Send reminders and monitor deadlines</div></div></div>
                </div>
            </div>

            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-history"></i> Recent Record Activity</span>
                    <a class="mdb-view-all" onclick="loadSecretarySection('update-records')">View records →</a>
                </div>
                <div class="ofc-cpd-list">
                    <div class="ofc-cpd-item"><div class="ofc-cpd-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-user-plus"></i></div><div class="ofc-cpd-body"><div class="ofc-cpd-title">Pedro Garcia was added to the membership masterlist</div><div class="ofc-cpd-meta">July 7, 2026 · 10:12 AM</div></div></div>
                    <div class="ofc-cpd-item"><div class="ofc-cpd-icon" style="background:#dbeafe;color:#2563eb;"><i class="fas fa-folder-open"></i></div><div class="ofc-cpd-body"><div class="ofc-cpd-title">Ana Reyes record was updated with corrected PRC details</div><div class="ofc-cpd-meta">July 7, 2026 · 9:35 AM</div></div></div>
                    <div class="ofc-cpd-item"><div class="ofc-cpd-icon" style="background:#fff7ed;color:#ea580c;"><i class="fas fa-sync-alt"></i></div><div class="ofc-cpd-body"><div class="ofc-cpd-title">Maria Santos renewal posted until December 31, 2027</div><div class="ofc-cpd-meta">July 6, 2026 · 4:18 PM</div></div></div>
                    <div class="ofc-cpd-item"><div class="ofc-cpd-icon" style="background:#fce7f3;color:#db2777;"><i class="fas fa-comment-dots"></i></div><div class="ofc-cpd-body"><div class="ofc-cpd-title">Member inquiry replied in Direct Messages</div><div class="ofc-cpd-meta">July 6, 2026 · 3:02 PM</div></div></div>
                </div>
            </div>
        </div>
    `;
}

async function loadSecretaryAwaitingEmailApplications() {
    const tbody = document.getElementById('secretaryApprovedApplicationsBody');
    try {
        const apps = await secretaryApiFetch('/secretary/applications/awaiting-email');
        secretaryAwaitingEmailCache = apps;
        if (!tbody) return;
        if (!apps.length) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#6b7280;padding:18px;">No applications are currently ready for the verification email.</td></tr>`;
            return;
        }
        tbody.innerHTML = apps.map(app => `
            <tr>
                <td>${app.application_no}</td>
                <td>${secretaryApplicantName(app)}</td>
                <td>${app.coverage_months} month(s)</td>
                <td>${app.email}</td>
                <td>${secretaryFormatDate(app.pamet_account_checked_at)}</td>
                <td><button class="trustee-action-btn" onclick="confirmSecretaryApprovedAction('${app.id}')"><i class="fas fa-paper-plane"></i> Send Verification Email</button></td>
            </tr>
        `).join('');
    } catch (err) {
        if (tbody) tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#dc2626;padding:18px;">Failed to load applications: ${err.message}</td></tr>`;
    }
}

function showSecretaryConfirmModal(title, message, confirmLabel, onConfirm) {
    let el = document.getElementById('secretaryConfirmModal');
    if (!el) {
        el = document.createElement('div');
        el.id = 'secretaryConfirmModal';
        el.innerHTML = `
            <div style="width:min(460px, calc(100vw - 32px));background:#ffffff;border-radius:18px;padding:24px;box-shadow:0 20px 60px rgba(0,0,0,0.2);">
                <div style="width:56px;height:56px;border-radius:50%;background:#fff7ed;color:#ea580c;display:flex;align-items:center;justify-content:center;font-size:24px;margin:0 auto 14px;">
                    <i class="fas fa-triangle-exclamation"></i>
                </div>
                <div id="secretaryConfirmTitle" style="font-size:22px;font-weight:800;color:#1f2937;text-align:center;margin-bottom:10px;"></div>
                <div id="secretaryConfirmMessage" style="font-size:14px;line-height:1.6;color:#4b5563;text-align:center;margin-bottom:18px;"></div>
                <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
                    <button type="button" class="trustee-action-btn" style="border-color:#d1d5db;color:#4b5563;" onclick="closeSecretaryConfirmModal()">Cancel</button>
                    <button type="button" class="trustee-action-btn" id="secretaryConfirmButton"></button>
                </div>
            </div>`;
        el.style.display = 'none';
        el.style.position = 'fixed';
        el.style.inset = '0';
        el.style.background = 'rgba(0,0,0,0.45)';
        el.style.zIndex = '9999';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'center';
        document.body.appendChild(el);
        el.addEventListener('click', function(e) {
            if (e.target === el) closeSecretaryConfirmModal();
        });
    }

    window.secretaryApprovedActionConfirm = onConfirm;
    document.getElementById('secretaryConfirmTitle').textContent = title;
    document.getElementById('secretaryConfirmMessage').textContent = message;

    const confirmBtn = document.getElementById('secretaryConfirmButton');
    confirmBtn.innerHTML = '<i class="fas fa-check"></i> ' + confirmLabel;
    confirmBtn.onclick = function() {
        if (typeof window.secretaryApprovedActionConfirm === 'function') {
            window.secretaryApprovedActionConfirm();
        }
        closeSecretaryConfirmModal();
    };

    el.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeSecretaryConfirmModal() {
    const el = document.getElementById('secretaryConfirmModal');
    if (el) {
        el.style.display = 'none';
    }
    window.secretaryApprovedActionConfirm = null;
    document.body.style.overflow = 'auto';
}

function confirmSecretaryApprovedAction(appId) {
    const app = secretaryAwaitingEmailCache.find(a => a.id === appId);
    if (!app) return;
    const name = secretaryApplicantName(app);

    showSecretaryConfirmModal(
        'Confirm Verification Email',
        `You are about to send a verification email to ${app.email} for ${name}. This will create their member account with the details from their application (${app.coverage_months} month coverage).`,
        'Send Verification Email',
        function() {
            sendSecretaryVerificationLink(appId, name);
        }
    );
}

async function sendSecretaryVerificationLink(appId, name) {
    try {
        const result = await secretaryApiFetch('/secretary/applications/' + appId + '/send-verification-email', { method: 'POST' });
        showModal(
            'Verification Email Sent',
            `${name}'s account has been created (Member ID: ${result.memberId}) and their login credentials were emailed to their registered address.`,
            'success'
        );
        loadSecretaryAwaitingEmailApplications();
    } catch (err) {
        showModal('Action Failed', err.message, 'error');
    }
}

// ── PAMET Inc. Account Verification (real data) ──
function getPametAccountVerification() {
    setTimeout(loadSecretaryPametCheckApplications, 0);
    const pending = 0, approved = 0, rejected = 0;

    return `
        <h1 class="page-title">PAMET Inc. Account Verification</h1>
        <p class="page-subtitle">
            Check each applicant's account on the official PAMET Inc. portal
            (<a href="https://welcome-chapter.pametinc.ph/home/" target="_blank" rel="noopener noreferrer"
                style="color:#0c4206;font-weight:700;">welcome-chapter.pametinc.ph</a>).
            Once verified, click <strong>Approve</strong> to advance the applicant's status to the next step.
            The change will reflect on their Application Status page.
        </p>

        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:20px;">
            <div class="mdb-panel" style="padding:18px;display:flex;align-items:center;gap:14px;">
                <div style="width:46px;height:46px;border-radius:12px;background:#fef3c7;color:#d97706;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">
                    <i class="fas fa-hourglass-half"></i>
                </div>
                <div>
                    <div style="font-size:26px;font-weight:800;color:#d97706;" id="pametPendingCount">${pending}</div>
                    <div style="font-size:12px;color:#6b7280;">Awaiting Verification</div>
                </div>
            </div>
            <div class="mdb-panel" style="padding:18px;display:flex;align-items:center;gap:14px;">
                <div style="width:46px;height:46px;border-radius:12px;background:#d5f4e6;color:#0c6b58;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">
                    <i class="fas fa-check-circle"></i>
                </div>
                <div>
                    <div style="font-size:26px;font-weight:800;color:#0c6b58;" id="pametApprovedCount">${approved}</div>
                    <div style="font-size:12px;color:#6b7280;">Account Verified</div>
                </div>
            </div>
            <div class="mdb-panel" style="padding:18px;display:flex;align-items:center;gap:14px;">
                <div style="width:46px;height:46px;border-radius:12px;background:#fee2e2;color:#dc2626;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">
                    <i class="fas fa-times-circle"></i>
                </div>
                <div>
                    <div style="font-size:26px;font-weight:800;color:#dc2626;" id="pametRejectedCount">${rejected}</div>
                    <div style="font-size:12px;color:#6b7280;">No Account Found</div>
                </div>
            </div>
        </div>

        <div style="background:#f0fdf4;border-left:4px solid #0c6b58;border-radius:10px;padding:14px 18px;margin-bottom:16px;display:flex;align-items:flex-start;gap:12px;">
            <i class="fas fa-info-circle" style="color:#0c6b58;font-size:18px;margin-top:2px;flex-shrink:0;"></i>
            <div style="font-size:13px;color:#374151;font-family:'Segoe UI',sans-serif;line-height:1.6;">
                <strong>How to verify:</strong> Click <em>Open PAMET Inc.</em> next to each applicant to open the portal in a new tab.
                Search for the applicant by name or email. If the account exists and is active, click <strong style="color:#0c4206;">Approve</strong>.
                If not found, click <strong style="color:#dc2626;">Reject</strong> — the applicant must complete their PAMET Inc. registration first.
                Approved applicants will automatically advance to <em>Awaiting Verification Link via Email</em> on their Application Status page.
            </div>
        </div>

        <div class="trustee-table-wrapper">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>Applicant No.</th>
                        <th>Applicant</th>
                        <th>Submitted On</th>
                        <th>PAMET Inc. Portal</th>
                        <th>Account Status</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="pametVerifyTableBody">
                    <tr><td colspan="6" style="text-align:center;color:#6b7280;padding:18px;">Loading applicants…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

async function loadSecretaryPametCheckApplications() {
    const tbody = document.getElementById('pametVerifyTableBody');
    try {
        const apps = await secretaryApiFetch('/secretary/applications/pamet-check');
        secretaryPametCheckCache = apps;

        const pending = apps.filter(a => a.status === 'secretary_check').length;
        const rejected = apps.filter(a => a.status === 'secretary_rejected').length;
        const pc = document.getElementById('pametPendingCount');
        const rc = document.getElementById('pametRejectedCount');
        const ac = document.getElementById('pametApprovedCount');
        const badge = document.getElementById('pametVerifyBadge');
        if (pc) pc.textContent = pending;
        if (rc) rc.textContent = rejected;
        if (ac) ac.textContent = 0;
        if (badge) badge.textContent = pending;

        if (!tbody) return;
        if (!apps.length) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#6b7280;padding:18px;">No applicants are currently awaiting PAMET Inc. account verification.</td></tr>`;
            return;
        }

        tbody.innerHTML = apps.map(app => {
            const isRejectedState = app.status === 'secretary_rejected';
            const badgeHtml = isRejectedState
                ? `<span class="trustee-badge badge-rejected"><i class="fas fa-times-circle"></i> No Account Found</span>`
                : `<span class="trustee-badge badge-pending"><i class="fas fa-hourglass-half"></i> Awaiting Check</span>`;
            const actionHtml = `
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button class="trustee-action-btn" style="background:#0c4206;color:#fff;border-color:#0c4206;"
                        onclick="confirmPametAccountAction('${app.id}', 'approve')">
                        <i class="fas fa-check-circle"></i> Approve
                    </button>
                    <button class="trustee-action-btn" style="background:#dc2626;color:#fff;border-color:#dc2626;"
                        onclick="confirmPametAccountAction('${app.id}', 'reject')">
                        <i class="fas fa-times-circle"></i> Reject
                    </button>
                </div>`;
            return `
                <tr>
                    <td>${app.application_no}</td>
                    <td>
                        <div style="font-weight:700;font-size:13px;">${secretaryApplicantName(app)}</div>
                        <div style="font-size:11px;color:#6b7280;">${app.email}</div>
                    </td>
                    <td>${secretaryFormatDate(app.filed_at)}</td>
                    <td>
                        <a href="https://welcome-chapter.pametinc.ph/home/" target="_blank" rel="noopener noreferrer"
                           style="font-size:12px;color:#0c4206;font-weight:600;text-decoration:underline;">
                            <i class="fas fa-external-link-alt"></i> Open PAMET Inc.
                        </a>
                    </td>
                    <td>${badgeHtml}</td>
                    <td>${actionHtml}</td>
                </tr>`;
        }).join('');
    } catch (err) {
        if (tbody) tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#dc2626;padding:18px;">Failed to load applicants: ${err.message}</td></tr>`;
    }
}

function confirmPametAccountAction(appId, action) {
    const app = secretaryPametCheckCache.find(a => a.id === appId);
    if (!app) return;
    const name = secretaryApplicantName(app);
    const isApprove = action === 'approve';
    const title   = isApprove ? 'Approve PAMET Inc. Account' : 'Reject — No Account Found';
    const message = isApprove
        ? `You are confirming that ${name} already has an active account on the PAMET Inc. portal. Their application will advance to "Awaiting Verification Link via Email".`
        : `You are marking that ${name} does NOT have an account on the PAMET Inc. portal. They will need to create one before proceeding.`;
    const label = isApprove ? 'Yes, Approve' : 'Yes, Reject';

    showSecretaryConfirmModal(title, message, label, function() {
        savePametAccountDecision(appId, name, action);
    });
}

async function savePametAccountDecision(appId, applicantName, action) {
    try {
        if (action === 'approve') {
            await secretaryApiFetch('/secretary/applications/' + appId + '/pamet-account/approve', { method: 'POST' });
        } else {
            await secretaryApiFetch('/secretary/applications/' + appId + '/pamet-account/reject', { method: 'POST' });
        }

        showModal(
            action === 'approve' ? 'Account Verified' : 'Account Rejected',
            action === 'approve'
                ? `${applicantName}'s PAMET Inc. account has been verified. Their application status has been updated to "Awaiting Verification Link via Email".`
                : `${applicantName} has been marked as no PAMET Inc. account found. They need to register at welcome-chapter.pametinc.ph before proceeding.`,
            action === 'approve' ? 'success' : 'warning'
        );

        loadSecretaryPametCheckApplications();
    } catch (err) {
        showModal('Action Failed', err.message, 'error');
    }
}

function getEncodeApprovedApplications() {
    setTimeout(loadSecretaryAwaitingEmailApplications, 0);
    return `
        <h1 class="page-title">Approved Applications</h1>
        <p class="page-subtitle">Applicants already validated by the trustee and treasurer, and confirmed to have a PAMET Inc. account. Sending the verification email creates their member account using the details from their original application form.</p>

        <div class="trustee-table-wrapper">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>Applicant No.</th>
                        <th>Applicant</th>
                        <th>Coverage</th>
                        <th>Registered Email</th>
                        <th>Account Verified On</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="secretaryApprovedApplicationsBody">
                    <tr><td colspan="6" style="text-align:center;color:#6b7280;padding:18px;">Loading approved applications…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

function getUpdateMembershipRecords() {
    return `
        <h1 class="page-title">Update Membership Records</h1>
        <p class="page-subtitle">Edit member profile data, update chapter records, and maintain the master membership registry.</p>

        <div class="trustee-table-wrapper">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>Member ID</th>
                        <th>Name</th>
                        <th>Membership Type</th>
                        <th>Last Updated</th>
                        <th>Record Status</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>PAMET-CAV-2024-0184</td>
                        <td>Pedro Garcia</td>
                        <td>Regular Member</td>
                        <td>July 7, 2026</td>
                        <td><span class="trustee-badge badge-approved">Current</span></td>
                        <td><button class="trustee-action-btn" onclick="secretaryAction('Record Saved', 'Pedro Garcia membership record has been updated.', 'success')"><i class="fas fa-save"></i> Save Update</button></td>
                    </tr>
                    <tr>
                        <td>PAMET-CAV-2023-0158</td>
                        <td>Ana Reyes</td>
                        <td>Regular Member</td>
                        <td>July 7, 2026</td>
                        <td><span class="trustee-badge badge-review">Needs Review</span></td>
                        <td><button class="trustee-action-btn" onclick="secretaryAction('Record Flagged', 'Ana Reyes record has been marked for document verification.', 'warning')"><i class="fas fa-flag"></i> Flag</button></td>
                    </tr>
                    <tr>
                        <td>PAMET-CAV-2022-0101</td>
                        <td>Maria Santos</td>
                        <td>Life Member</td>
                        <td>July 6, 2026</td>
                        <td><span class="trustee-badge badge-approved">Current</span></td>
                        <td><button class="trustee-action-btn" onclick="secretaryAction('Details Reviewed', 'Maria Santos record is complete and current.', 'info')"><i class="fas fa-eye"></i> Review</button></td>
                    </tr>
                    <tr>
                        <td>PAMET-CAV-2021-0086</td>
                        <td>Rosa Dela Cruz</td>
                        <td>Regular Member</td>
                        <td>July 5, 2026</td>
                        <td><span class="trustee-badge badge-correction">Correction Needed</span></td>
                        <td><button class="trustee-action-btn" onclick="secretaryAction('Correction Request Sent', 'Rosa Dela Cruz was asked to confirm mailing address details.', 'warning')"><i class="fas fa-paper-plane"></i> Request Fix</button></td>
                    </tr>
                </tbody>
            </table>
        </div>
    `;
}

function getProcessRenewals() {
    return `
        <h1 class="page-title">Process Membership Renewals</h1>
        <p class="page-subtitle">Handle approved renewals, update validity dates, and keep renewal history complete.</p>

        <div class="trustee-table-wrapper">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>Renewal No.</th>
                        <th>Member</th>
                        <th>Coverage</th>
                        <th>Expiry Date</th>
                        <th>Renewal Status</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>REN-2026-0064</td>
                        <td>Maria Santos</td>
                        <td>12 Months</td>
                        <td>July 12, 2026</td>
                        <td><span class="trustee-badge badge-approved">Approved</span></td>
                        <td><button class="trustee-action-btn" onclick="secretaryAction('Renewal Posted', 'Maria Santos validity is now extended to December 31, 2027.', 'success')"><i class="fas fa-sync-alt"></i> Post Renewal</button></td>
                    </tr>
                    <tr>
                        <td>REN-2026-0063</td>
                        <td>Juan Cruz</td>
                        <td>6 Months</td>
                        <td>July 10, 2026</td>
                        <td><span class="trustee-badge badge-pending">Pending Posting</span></td>
                        <td><button class="trustee-action-btn" onclick="secretaryAction('Renewal Scheduled', 'Juan Cruz renewal was queued for the next posting batch.', 'info')"><i class="fas fa-clock"></i> Queue</button></td>
                    </tr>
                    <tr>
                        <td>REN-2026-0062</td>
                        <td>Ana Reyes</td>
                        <td>12 Months</td>
                        <td>July 9, 2026</td>
                        <td><span class="trustee-badge badge-review">Need Confirmation</span></td>
                        <td><button class="trustee-action-btn" onclick="secretaryAction('Confirmation Needed', 'Awaiting final chapter confirmation for Ana Reyes renewal.', 'warning')"><i class="fas fa-file-circle-check"></i> Confirm</button></td>
                    </tr>
                </tbody>
            </table>
        </div>
    `;
}

function getUpdateApplicationProgress() {
    return `
        <h1 class="page-title">Update Application Progress</h1>
        <p class="page-subtitle">Keep applicants informed by updating progress stages from approval through record posting.</p>

        <div class="trustee-table-wrapper">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>Application No.</th>
                        <th>Applicant</th>
                        <th>Current Stage</th>
                        <th>Update To</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>2026-CAV-00128</td>
                        <td>Maria Santos</td>
                        <td><span class="trustee-badge badge-approved">Approved</span></td>
                        <td>
                            <select class="trustee-select">
                                <option>Approved</option>
                                <option selected>For Encoding</option>
                                <option>Record Posted</option>
                                <option>Completed</option>
                            </select>
                        </td>
                        <td><button class="trustee-action-btn" onclick="saveSecretaryStatus(this, 'Maria Santos')"><i class="fas fa-save"></i> Save</button></td>
                    </tr>
                    <tr>
                        <td>2026-CAV-00127</td>
                        <td>Pedro Garcia</td>
                        <td><span class="trustee-badge badge-review">For Encoding</span></td>
                        <td>
                            <select class="trustee-select">
                                <option>Approved</option>
                                <option selected>For Encoding</option>
                                <option>Record Posted</option>
                                <option>Completed</option>
                            </select>
                        </td>
                        <td><button class="trustee-action-btn" onclick="saveSecretaryStatus(this, 'Pedro Garcia')"><i class="fas fa-save"></i> Save</button></td>
                    </tr>
                    <tr>
                        <td>2026-CAV-00126</td>
                        <td>Ana Reyes</td>
                        <td><span class="trustee-badge badge-correction">Need Confirmation</span></td>
                        <td>
                            <select class="trustee-select">
                                <option>Need Confirmation</option>
                                <option>Approved</option>
                                <option>For Encoding</option>
                                <option>Completed</option>
                            </select>
                        </td>
                        <td><button class="trustee-action-btn" onclick="saveSecretaryStatus(this, 'Ana Reyes')"><i class="fas fa-save"></i> Save</button></td>
                    </tr>
                </tbody>
            </table>
        </div>
    `;
}

function getMonitorMembershipRecords() {
    return `
        <h1 class="page-title">Monitor Membership Records</h1>
        <p class="page-subtitle">Track active, expiring, inactive, and archived member records across the chapter masterlist.</p>

        <div class="mdb-middle-row" style="grid-template-columns:1fr 1fr 1fr 1fr;margin-bottom:16px;">
            <div class="mdb-panel" style="padding:18px;"><div style="font-size:12px;color:#6b7280;">Active Members</div><div style="font-size:28px;font-weight:800;color:#0c4206;">156</div></div>
            <div class="mdb-panel" style="padding:18px;"><div style="font-size:12px;color:#6b7280;">Expiring This Month</div><div style="font-size:28px;font-weight:800;color:#ea580c;">12</div></div>
            <div class="mdb-panel" style="padding:18px;"><div style="font-size:12px;color:#6b7280;">Inactive Records</div><div style="font-size:28px;font-weight:800;color:#dc2626;">7</div></div>
            <div class="mdb-panel" style="padding:18px;"><div style="font-size:12px;color:#6b7280;">Archived Records</div><div style="font-size:28px;font-weight:800;color:#2563eb;">19</div></div>
        </div>

        <div class="trustee-table-wrapper">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>Member ID</th>
                        <th>Name</th>
                        <th>Category</th>
                        <th>Validity</th>
                        <th>Record Condition</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>PAMET-CAV-2024-0184</td>
                        <td>Pedro Garcia</td>
                        <td>Regular Member</td>
                        <td>Dec 31, 2027</td>
                        <td><span class="trustee-badge badge-approved">Active</span></td>
                    </tr>
                    <tr>
                        <td>PAMET-CAV-2023-0158</td>
                        <td>Ana Reyes</td>
                        <td>Regular Member</td>
                        <td>Jul 09, 2026</td>
                        <td><span class="trustee-badge badge-pending">Expiring Soon</span></td>
                    </tr>
                    <tr>
                        <td>PAMET-CAV-2021-0086</td>
                        <td>Rosa Dela Cruz</td>
                        <td>Regular Member</td>
                        <td>Jun 30, 2025</td>
                        <td><span class="trustee-badge badge-rejected">Inactive</span></td>
                    </tr>
                    <tr>
                        <td>PAMET-CAV-2019-0043</td>
                        <td>Mario Lopez</td>
                        <td>Life Member</td>
                        <td>N/A</td>
                        <td><span class="trustee-badge badge-approved">Permanent</span></td>
                    </tr>
                </tbody>
            </table>
        </div>
    `;
}

function getMembershipReports() {
    return `
        <h1 class="page-title">Generate Membership Reports</h1>
        <p class="page-subtitle">Prepare monthly summaries for membership records, renewals, processing volume, and status tracking.</p>

        <div class="mdb-middle-row" style="grid-template-columns:1fr 1fr;">
            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-file-alt"></i> Report Summary</span>
                </div>
                <div class="ofc-cpd-list">
                    <div class="ofc-cpd-item" style="padding:8px 0;"><div class="ofc-cpd-body"><div style="color:#6b7280;font-size:13px;">New records encoded</div></div><div style="font-weight:700;font-size:14px;color:#1f2937;">21</div></div>
                    <div class="ofc-cpd-item" style="padding:8px 0;"><div class="ofc-cpd-body"><div style="color:#6b7280;font-size:13px;">Records updated</div></div><div style="font-weight:700;font-size:14px;color:#1f2937;">13</div></div>
                    <div class="ofc-cpd-item" style="padding:8px 0;"><div class="ofc-cpd-body"><div style="color:#6b7280;font-size:13px;">Renewals completed</div></div><div style="font-weight:700;font-size:14px;color:#0c4206;">5</div></div>
                    <div class="ofc-cpd-item" style="padding:8px 0;"><div class="ofc-cpd-body"><div style="color:#6b7280;font-size:13px;">Applications awaiting posting</div></div><div style="font-weight:700;font-size:14px;color:#ea580c;">8</div></div>
                </div>
                <button class="mdb-cpd-btn" style="margin-top:14px;width:100%;" onclick="secretaryAction('Report Generated', 'Monthly membership processing summary has been generated.', 'success')">
                    <i class="fas fa-chart-bar"></i> Generate Summary Report
                </button>
            </div>

            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-download"></i> Export Options</span>
                </div>
                <div class="ofc-qa-list">
                    <button class="ofc-qa-btn" onclick="secretaryAction('Export Ready', 'Membership masterlist export is ready for download.', 'success')">
                        <div class="ofc-qa-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-file-excel"></i></div>
                        <div style="text-align:left;"><div style="font-size:13px;font-weight:700;">Masterlist Export</div><div style="font-size:11px;color:#6b7280;font-weight:400;">Excel file for all membership records</div></div>
                        <i class="fas fa-chevron-right ofc-qa-arrow"></i>
                    </button>
                    <button class="ofc-qa-btn" onclick="secretaryAction('Export Ready', 'Renewal processing report is ready for download.', 'success')">
                        <div class="ofc-qa-icon" style="background:#dbeafe;color:#2563eb;"><i class="fas fa-file-pdf"></i></div>
                        <div style="text-align:left;"><div style="font-size:13px;font-weight:700;">Renewal Report</div><div style="font-size:11px;color:#6b7280;font-weight:400;">PDF summary for completed and pending renewals</div></div>
                        <i class="fas fa-chevron-right ofc-qa-arrow"></i>
                    </button>
                    <button class="ofc-qa-btn" onclick="secretaryAction('Export Ready', 'Application progress report has been queued.', 'info')">
                        <div class="ofc-qa-icon" style="background:#fff7ed;color:#ea580c;"><i class="fas fa-file-lines"></i></div>
                        <div style="text-align:left;"><div style="font-size:13px;font-weight:700;">Progress Tracking Report</div><div style="font-size:11px;color:#6b7280;font-weight:400;">Application stage updates and backlog view</div></div>
                        <i class="fas fa-chevron-right ofc-qa-arrow"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

function getSecretaryChatroom() {
    return `
        <h1 class="page-title">Group Chat</h1>
        <p class="page-subtitle">Communicate with officers and secretariat teams.</p>

        <div class="chatroom-container">
            <div class="chatroom-sidebar">
                <h3>Available Chatrooms</h3>
                <div class="chatroom-list">
                    <div class="chatroom-item active">
                        <i class="fas fa-address-book"></i>
                        <div><h4>Secretary Channel</h4><p>Secretariat team</p></div>
                        <span class="chat-badge">2</span>
                    </div>
                    <div class="chatroom-item">
                        <i class="fas fa-users"></i>
                        <div><h4>General Discussion</h4><p>125 members</p></div>
                    </div>
                    <div class="chatroom-item">
                        <i class="fas fa-folder-open"></i>
                        <div><h4>Records & Encoding</h4><p>Officers</p></div>
                        <span class="chat-badge">1</span>
                    </div>
                    <div class="chatroom-item">
                        <i class="fas fa-sync-alt"></i>
                        <div><h4>Renewals Desk</h4><p>Membership team</p></div>
                    </div>
                </div>
            </div>

            <div class="chatroom-main">
                <div class="chatroom-header">
                    <h3><i class="fas fa-address-book"></i> Secretary Channel</h3>
                    <span>Secretariat team online</span>
                </div>
                <div class="chatroom-messages">
                    <div class="chat-message">
                        <div class="chat-avatar">TW</div>
                        <div class="chat-content">
                            <div class="chat-author">Trustee Elena Santos <span class="chat-time">9:00 AM</span></div>
                            <div class="chat-text">Three approved applications are ready for encoding this morning.</div>
                        </div>
                    </div>
                    <div class="chat-message">
                        <div class="chat-avatar">SC</div>
                        <div class="chat-content">
                            <div class="chat-author">Secretary <span class="chat-time">9:06 AM</span></div>
                            <div class="chat-text">Noted. I will update the member records and prepare the IDs after validation.</div>
                        </div>
                    </div>
                    <div class="chat-message">
                        <div class="chat-avatar">TR</div>
                        <div class="chat-content">
                            <div class="chat-author">Treasurer <span class="chat-time">9:12 AM</span></div>
                            <div class="chat-text">Payments for four renewals are already verified and posted.</div>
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
function getSecretaryMessages() {
    setTimeout(() => PametChat.init(secretaryApiFetch, '/secretary', 'Secretary'), 0);
    return PametChat.getMessagesHtml();
}

// ── PROFILE (shared real-data profile module — see shared-profile.js) ──
function getSecretaryProfile() {
    setTimeout(() => PametProfile.init(secretaryApiFetch, '/secretary', { icon: 'fa-address-book', title: 'Chapter Secretary' }), 0);
    return PametProfile.getProfileHtml();
}

function secretaryAction(title, message, type) {
    showModal(title, message, type || 'success');
}

function saveSecretaryStatus(button, applicantName) {
    const row = button.closest('tr');
    const selected = row.querySelector('select').value;
    showModal('Progress Updated', applicantName + ' is now marked as "' + selected + '".', 'success');
}
