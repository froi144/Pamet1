// ── Real API helpers (bridges this legacy UI to the real backend) ──
function treasurerApiBase() {
    return (window.__PAMET_API_BASE__ || 'http://localhost:4000/api');
}

async function treasurerApiFetch(path, options) {
    options = options || {};
    const token = localStorage.getItem('pamet_token');
    const headers = options.headers || {};
    if (token) headers['Authorization'] = 'Bearer ' + token;
    if (options.json) {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(options.json);
        delete options.json;
    }
    const res = await fetch(treasurerApiBase() + path, Object.assign({}, options, { headers }));
    let data = null;
    try { data = await res.json(); } catch (e) { /* no body */ }
    if (!res.ok) throw new Error((data && data.error) || 'Request failed.');
    return data;
}

function treasurerApplicantName(app) {
    return [app.first_name, app.middle_name, app.last_name].filter(Boolean).join(' ');
}

function treasurerFormatDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function treasurerDaysWaiting(iso) {
    if (!iso) return 0;
    const diffMs = Date.now() - new Date(iso).getTime();
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

// In-memory caches so the modal can look up full records without refetching.
let treasurerApplicationsCache = [];
let treasurerRejectedCache = [];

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

// Treasurer Login Handler
function handleTreasurerLogin(event) {
    event.preventDefault();
    const username = document.getElementById('username').value;
    localStorage.setItem('treasurerName', username);
    localStorage.setItem('treasurerLoggedIn', 'true');
    window.location.href = 'treasurer-dashboard.html';
}

function checkTreasurerAuth() {
    const isLoggedIn = localStorage.getItem('treasurerLoggedIn');
    if (!isLoggedIn && window.location.pathname.includes('treasurer-dashboard')) {
        window.location.href = 'treasurer-login.html';
    }
}

document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('treasurer-dashboard')) {
        checkTreasurerAuth();
        initializeTreasurerDashboard();
    }
    
    // Add ripple effects to all interactive elements
    setTimeout(addRippleEffects, 100);
});

function initializeTreasurerDashboard() {
    const name = localStorage.getItem('treasurerName') || 'Treasurer';
    const nameEl = document.getElementById('treasurerName');
    if (nameEl) nameEl.textContent = name;
    const n1 = document.getElementById('treasurerNameDisplay');
    const n2 = document.getElementById('treasurerNameDisplay2');
    if (n1) n1.textContent = name;
    if (n2) n2.textContent = name;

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
            loadTreasurerSection(this.getAttribute('href').substring(1));
        });
    });

    loadTreasurerSection('dashboard');
}

function loadTreasurerSection(section) {
    const c = document.getElementById('treasurerContent');
    switch(section) {
        case 'dashboard':            c.innerHTML = getTreasurerDashboard(); break;
        case 'pending-verifications':c.innerHTML = getPendingVerifications(); break;
        case 'reject-payments':      c.innerHTML = getRejectedPayments(); break;
        case 'update-status':        c.innerHTML = getUpdatePaymentStatus(); break;
        case 'payment-records':      c.innerHTML = getPaymentRecords(); break;
        case 'search-history':       c.innerHTML = getSearchHistory(); break;
        case 'annual-budget':        c.innerHTML = getAnnualBudget(); break;
        case 'member-contributions': c.innerHTML = getMemberContributions(); break;
        case 'reports':              c.innerHTML = getPaymentReports(); break;
        case 'collection-summary':   c.innerHTML = getCollectionSummary(); break;
        case 'chatroom':             c.innerHTML = getTreasurerChatroom(); break;
        case 'messages':             c.innerHTML = getTreasurerMessages(); break;
        case 'profile':              c.innerHTML = getTreasurerProfile(); break;
        default:                     c.innerHTML = getTreasurerDashboard();
    }
    
    // Re-add ripple effects to newly created elements
    setTimeout(addRippleEffects, 50);
}

// ── DASHBOARD ──
function getTreasurerDashboard() {
    const name = localStorage.getItem('treasurerName') || 'Treasurer';
    return `
        <div class="mdb-stats-row">
            <div class="mdb-stat-card" style="flex-direction:column;align-items:flex-start;gap:6px;">
                <div style="display:flex;align-items:center;gap:14px;">
                    <div class="mdb-stat-icon" style="background:#fff7ed;color:#ea580c;"><i class="fas fa-hourglass-half"></i></div>
                    <div class="mdb-stat-body">
                        <div class="mdb-stat-value">5</div>
                        <div class="mdb-stat-label">Awaiting Verification</div>
                        <span class="mdb-stat-sub" style="background:#fff7ed;color:#ea580c;">5 new today</span>
                    </div>
                </div>
                <a class="mdb-stat-link" onclick="loadTreasurerSection('pending-verifications')">View Pending →</a>
            </div>
            <div class="mdb-stat-card" style="flex-direction:column;align-items:flex-start;gap:6px;">
                <div style="display:flex;align-items:center;gap:14px;">
                    <div class="mdb-stat-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-check-circle"></i></div>
                    <div class="mdb-stat-body">
                        <div class="mdb-stat-value" style="color:#0c4206;">₱64,800</div>
                        <div class="mdb-stat-label">Verified This Month</div>
                        <span class="mdb-stat-sub" style="background:#ecfdf5;color:#0c4206;">12 payments</span>
                    </div>
                </div>
            </div>
            <div class="mdb-stat-card" style="flex-direction:column;align-items:flex-start;gap:6px;">
                <div style="display:flex;align-items:center;gap:14px;">
                    <div class="mdb-stat-icon" style="background:#fef2f2;color:#dc2626;"><i class="fas fa-ban"></i></div>
                    <div class="mdb-stat-body">
                        <div class="mdb-stat-value">2</div>
                        <div class="mdb-stat-label">Rejected Payments</div>
                        <span class="mdb-stat-sub" style="background:#fef2f2;color:#dc2626;">2 need attention</span>
                    </div>
                </div>
                <a class="mdb-stat-link" style="color:#dc2626;" onclick="loadTreasurerSection('reject-payments')">View Rejected →</a>
            </div>
            <div class="mdb-stat-card" style="flex-direction:column;align-items:flex-start;gap:6px;">
                <div style="display:flex;align-items:center;gap:14px;">
                    <div class="mdb-stat-icon" style="background:#dbeafe;color:#2563eb;"><i class="fas fa-receipt"></i></div>
                    <div class="mdb-stat-body">
                        <div class="mdb-stat-value">19</div>
                        <div class="mdb-stat-label">Total Transactions</div>
                        <span class="mdb-stat-sub" style="background:#dbeafe;color:#2563eb;">This month</span>
                    </div>
                </div>
                <a class="mdb-stat-link" onclick="loadTreasurerSection('payment-records')">View All Transactions →</a>
            </div>
        </div>

        <div class="mdb-middle-row" style="grid-template-columns:1fr 1fr;">
            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-chart-bar"></i> Payment Verification Summary</span>
                    <a class="mdb-view-all" onclick="loadTreasurerSection('reports')">View report →</a>
                </div>
                <div class="trd-summary-list">
                    <div class="trd-summary-row"><div style="display:flex;align-items:center;gap:10px;"><div class="trd-sum-icon" style="background:#fff7ed;color:#ea580c;"><i class="fas fa-hourglass-half"></i></div><div><div class="trd-sum-label">Awaiting Verification</div><div class="trd-sum-sub">5 payments</div></div></div><div class="trd-sum-amount">₱27,000.00</div></div>
                    <div class="trd-summary-row"><div style="display:flex;align-items:center;gap:10px;"><div class="trd-sum-icon" style="background:#dbeafe;color:#2563eb;"><i class="fas fa-search"></i></div><div><div class="trd-sum-label">Under Review</div><div class="trd-sum-sub">2 payments</div></div></div><div class="trd-sum-amount">₱10,800.00</div></div>
                    <div class="trd-summary-row"><div style="display:flex;align-items:center;gap:10px;"><div class="trd-sum-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-check-circle"></i></div><div><div class="trd-sum-label">Verified</div><div class="trd-sum-sub">12 payments</div></div></div><div class="trd-sum-amount" style="color:#0c4206;">₱64,800.00</div></div>
                    <div class="trd-summary-row"><div style="display:flex;align-items:center;gap:10px;"><div class="trd-sum-icon" style="background:#fef2f2;color:#dc2626;"><i class="fas fa-ban"></i></div><div><div class="trd-sum-label">Rejected</div><div class="trd-sum-sub">2 payments</div></div></div><div class="trd-sum-amount" style="color:#dc2626;">₱5,400.00</div></div>
                    <div class="trd-summary-row"><div style="display:flex;align-items:center;gap:10px;"><div class="trd-sum-icon" style="background:#fef3c7;color:#d97706;"><i class="fas fa-exclamation-circle"></i></div><div><div class="trd-sum-label">Missing Information</div><div class="trd-sum-sub">3 payments</div></div></div><div class="trd-sum-amount" style="color:#d97706;">₱2,700.00</div></div>
                </div>
            </div>

            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-exclamation-triangle" style="color:#d97706;"></i> Action Required</span>
                    <a class="mdb-view-all" onclick="loadTreasurerSection('pending-verifications')">View all →</a>
                </div>
                <div class="ofc-qa-list">
                    <button class="ofc-qa-btn" onclick="loadTreasurerSection('pending-verifications')"><div class="ofc-qa-icon" style="background:#fff7ed;color:#ea580c;"><i class="fas fa-hourglass-half"></i></div><div style="text-align:left;"><div style="font-size:13px;font-weight:700;">6 payments need verification</div><div style="font-size:11px;color:#6b7280;font-weight:400;">Submitted within 48 hours</div></div><i class="fas fa-chevron-right ofc-qa-arrow"></i></button>
                    <button class="ofc-qa-btn" onclick="loadTreasurerSection('reject-payments')"><div class="ofc-qa-icon" style="background:#fef2f2;color:#dc2626;"><i class="fas fa-ban"></i></div><div style="text-align:left;"><div style="font-size:13px;font-weight:700;">2 payments rejected</div><div style="font-size:11px;color:#6b7280;font-weight:400;">Members need to resubmit</div></div><i class="fas fa-chevron-right ofc-qa-arrow"></i></button>
                    <button class="ofc-qa-btn" onclick="loadTreasurerSection('pending-verifications')"><div class="ofc-qa-icon" style="background:#fef3c7;color:#d97706;"><i class="fas fa-exclamation-circle"></i></div><div style="text-align:left;"><div style="font-size:13px;font-weight:700;">3 payments with missing info</div><div style="font-size:11px;color:#6b7280;font-weight:400;">Require additional details</div></div><i class="fas fa-chevron-right ofc-qa-arrow"></i></button>
                    <button class="ofc-qa-btn" onclick="loadTreasurerSection('pending-verifications')"><div class="ofc-qa-icon" style="background:#fef2f2;color:#dc2626;"><i class="fas fa-bell"></i></div><div style="text-align:left;"><div style="font-size:13px;font-weight:700;">1 payment overdue</div><div style="font-size:11px;color:#6b7280;font-weight:400;">Follow up required</div></div><i class="fas fa-chevron-right ofc-qa-arrow"></i></button>
                    <button class="ofc-qa-btn" onclick="loadTreasurerSection('messages')"><div class="ofc-qa-icon" style="background:#dbeafe;color:#2563eb;"><i class="fas fa-envelope"></i></div><div style="text-align:left;"><div style="font-size:13px;font-weight:700;">12 payment reminders to send</div><div style="font-size:11px;color:#6b7280;font-weight:400;">Pending notifications</div></div><i class="fas fa-chevron-right ofc-qa-arrow"></i></button>
                </div>
            </div>
        </div>

        <div class="ofc-bottom-row" style="grid-template-columns:1fr 1fr;">
            <div class="mdb-panel">
                <div class="mdb-panel-header"><span><i class="fas fa-wallet"></i> Payment Methods</span></div>
                <div style="display:flex;align-items:center;gap:16px;margin-bottom:14px;">
                    <div class="ofc-donut-wrap" style="width:100px;height:100px;">
                        <svg viewBox="0 0 100 100" class="ofc-donut-svg">
                            <circle cx="50" cy="50" r="38" fill="none" stroke="#e5e7eb" stroke-width="14"/>
                            <circle cx="50" cy="50" r="38" fill="none" stroke="#0c4206" stroke-width="14" stroke-dasharray="129 109.76" transform="rotate(-90 50 50)"/>
                            <circle cx="50" cy="50" r="38" fill="none" stroke="#2563eb" stroke-width="14" stroke-dasharray="69 169.76" transform="rotate(42 50 50)"/>
                        </svg>
                        <div class="ofc-donut-text"><span class="ofc-donut-pct" style="font-size:18px;">24</span><span class="ofc-donut-label">Transactions</span></div>
                    </div>
                    <div style="flex:1;font-size:12px;display:flex;flex-direction:column;gap:6px;">
                        <div style="display:flex;justify-content:space-between;"><span><span class="ofc-dot green"></span> GCash</span><span style="font-weight:700;">13 (54%)</span></div>
                        <div style="display:flex;justify-content:space-between;"><span><span class="ofc-dot blue"></span> Bank Transfer</span><span style="font-weight:700;">7 (29%)</span></div>
                        <div style="display:flex;justify-content:space-between;"><span><span class="ofc-dot" style="background:#6b7280;"></span> Cash</span><span style="font-weight:700;">3 (13%)</span></div>
                        <div style="display:flex;justify-content:space-between;"><span><span class="ofc-dot orange"></span> Other</span><span style="font-weight:700;">1 (4%)</span></div>
                    </div>
                </div>
                <a class="mdb-view-all" style="display:block;font-size:13px;" onclick="loadTreasurerSection('reports')">View full report →</a>
            </div>

            <div class="mdb-panel">
                <div class="mdb-panel-header"><span><i class="fas fa-table"></i> Transaction Summary</span></div>
                <div class="ofc-cpd-list">
                    <div class="ofc-cpd-item" style="padding:8px 0;"><div class="ofc-cpd-body"><div style="color:#6b7280;font-size:13px;">Total Transactions</div></div><div style="font-weight:700;font-size:14px;color:#1f2937;">24</div></div>
                    <div class="ofc-cpd-item" style="padding:8px 0;"><div class="ofc-cpd-body"><div style="color:#6b7280;font-size:13px;">Total Amount Processed</div></div><div style="font-weight:700;font-size:14px;color:#0c4206;">₱79,200.00</div></div>
                    <div class="ofc-cpd-item" style="padding:8px 0;"><div class="ofc-cpd-body"><div style="color:#6b7280;font-size:13px;">Average Transaction</div></div><div style="font-weight:700;font-size:14px;color:#1f2937;">₱1,025.00</div></div>
                    <div class="ofc-cpd-item" style="padding:8px 0;"><div class="ofc-cpd-body"><div style="color:#6b7280;font-size:13px;">Earliest Transaction</div></div><div style="font-weight:700;font-size:14px;color:#1f2937;">June 1, 2026</div></div>
                    <div class="ofc-cpd-item" style="padding:8px 0;"><div class="ofc-cpd-body"><div style="color:#6b7280;font-size:13px;">Latest Transaction</div></div><div style="font-weight:700;font-size:14px;color:#1f2937;">June 10, 2026</div></div>
                </div>
                <a class="mdb-view-all" style="display:block;margin-top:12px;font-size:13px;" onclick="loadTreasurerSection('collection-summary')">View summary report →</a>
            </div>
        </div>
    `;
}

// ── PAYMENT MODAL (real data + real proof-of-payment image + real approve/reject) ──
let treasurerCurrentAppId = null;

async function openPaymentModal(appId) {
    if (!document.getElementById('paymentModal')) createPaymentModal();

    const app = treasurerApplicationsCache.find(a => a.id === appId) ||
                treasurerRejectedCache.find(a => a.id === appId);
    if (!app) return;

    treasurerCurrentAppId = appId;

    document.getElementById('pmName').textContent = treasurerApplicantName(app);
    document.getElementById('pmAppNo').textContent = app.application_no;
    document.getElementById('pmAmount').textContent = '₱' + Number(app.amount_due).toLocaleString();
    document.getElementById('pmDate').textContent = treasurerFormatDate(app.filed_at);
    document.getElementById('pmCoverage').textContent = app.coverage_months + ' month(s)';
    document.getElementById('pmStatus').textContent = app.status === 'payment_rejected' ? 'Rejected — Awaiting Resubmission' : 'Awaiting Verification';
    document.getElementById('pmRemarks').value = '';

    const proofImg = document.getElementById('pmProofImage');
    proofImg.src = '';
    proofImg.style.display = 'none';
    document.getElementById('pmProofLoading').style.display = 'block';
    document.getElementById('pmProofLoading').textContent = 'Loading proof of payment…';

    document.getElementById('paymentModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';

    try {
        const docs = await treasurerApiFetch('/treasurer/applications/' + appId + '/documents');
        proofImg.src = docs.proofOfPaymentUrl;
        proofImg.style.display = 'block';
        document.getElementById('pmProofLoading').style.display = 'none';
    } catch (err) {
        document.getElementById('pmProofLoading').textContent = 'Failed to load proof of payment.';
    }
}

function closePaymentModal() {
    document.getElementById('paymentModal').style.display = 'none';
    document.body.style.overflow = 'auto';
    treasurerCurrentAppId = null;
}

function createPaymentModal() {
    const html = `
        <div id="paymentModal" class="modal" onclick="if(event.target===this)closePaymentModal()">
            <div class="modal-content" style="max-width:660px;">
                <button class="modal-close" onclick="closePaymentModal()"><i class="fas fa-times"></i></button>
                <div style="padding:35px 40px;max-height:85vh;overflow-y:auto;">
                    <h2 style="font-size:22px;font-weight:700;color:#1f2937;margin-bottom:5px;">
                        <i class="fas fa-file-invoice-dollar" style="color:#0c4206;margin-right:8px;"></i>Payment Review
                    </h2>
                    <p style="color:#6b7280;margin-bottom:25px;font-size:14px;">Review the uploaded proof of payment and take action.</p>

                    <div class="info-grid" style="margin-bottom:20px;">
                        <div class="info-item"><label>Applicant</label><p id="pmName"></p></div>
                        <div class="info-item"><label>Application No.</label><p id="pmAppNo"></p></div>
                        <div class="info-item"><label>Amount Due</label><p id="pmAmount"></p></div>
                        <div class="info-item"><label>Coverage</label><p id="pmCoverage"></p></div>
                        <div class="info-item"><label>Date Submitted</label><p id="pmDate"></p></div>
                        <div class="info-item"><label>Current Status</label><p id="pmStatus"></p></div>
                    </div>

                    <div style="margin-bottom:20px;">
                        <label style="font-size:13px;font-weight:600;color:#374151;display:block;margin-bottom:8px;">
                            Uploaded Proof of Payment
                        </label>
                        <div style="border:1px solid #e5e7eb;border-radius:10px;padding:10px;background:#f9fafb;min-height:120px;display:flex;align-items:center;justify-content:center;">
                            <span id="pmProofLoading" style="color:#6b7280;font-size:13px;">Loading proof of payment…</span>
                            <img id="pmProofImage" alt="Proof of payment" style="max-width:100%;max-height:340px;border-radius:8px;display:none;cursor:zoom-in;" title="Click to view full size" onclick="openImageLightbox(this.src)">
                        </div>
                    </div>

                    <div style="margin-bottom:20px;">
                        <label style="font-size:13px;font-weight:600;color:#374151;display:block;margin-bottom:8px;">
                            Rejection Reason (required if rejecting)
                        </label>
                        <textarea id="pmRemarks" rows="3" style="width:100%;border:1px solid #d1d5db;border-radius:8px;padding:10px;font-size:14px;resize:vertical;" placeholder="Explain what's wrong with the payment (e.g. amount mismatch, invalid receipt)..."></textarea>
                    </div>

                    <div class="modal-actions" style="flex-wrap:wrap;gap:10px;">
                        <button class="action-button primary-action" onclick="paymentDecision('verify')">
                            <i class="fas fa-check"></i> Verify Payment
                        </button>
                        <button class="action-button" style="background:#fef2f2;color:#dc2626;border:1px solid #fca5a5;" onclick="paymentDecision('reject')">
                            <i class="fas fa-ban"></i> Reject
                        </button>
                        <button class="action-button secondary-action" onclick="closePaymentModal()">
                            <i class="fas fa-times"></i> Close
                        </button>
                    </div>
                </div>
            </div>
        </div>`;
    document.body.insertAdjacentHTML('beforeend', html);
}

async function paymentDecision(action) {
    if (!treasurerCurrentAppId) return;
    const remarks = document.getElementById('pmRemarks').value.trim();

    if (action === 'reject' && !remarks) {
        showModal('Reason Required', 'Please enter a reason before rejecting this payment.', 'warning');
        return;
    }

    try {
        if (action === 'verify') {
            await treasurerApiFetch('/treasurer/applications/' + treasurerCurrentAppId + '/approve', { method: 'POST' });
            showModal('Payment Verified', 'Payment has been verified. The application has moved to Secretary Check.', 'success');
        } else {
            await treasurerApiFetch('/treasurer/applications/' + treasurerCurrentAppId + '/reject', { method: 'POST', json: { reason: remarks } });
            showModal('Payment Rejected', 'The applicant has been notified by email to upload a valid proof of payment.', 'error');
        }
        closePaymentModal();
        treasurerLoadPendingVerifications();
    } catch (err) {
        showModal('Action Failed', err.message, 'error');
    }
}

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const m = document.getElementById('paymentModal');
        if (m && m.style.display === 'flex') closePaymentModal();
    }
});

// ── REJECTED PAYMENTS (real data) ──
function getRejectedPayments() {
    setTimeout(treasurerLoadRejectedPayments, 0);
    return `
        <h1 class="page-title">Rejected Payments</h1>
        <p class="page-subtitle">Payments sent back for correction, and whether the applicant has resubmitted.</p>

        <div class="trustee-table-wrapper">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>App No.</th>
                        <th>Applicant</th>
                        <th>Amount</th>
                        <th>Reason</th>
                        <th>Rejected On</th>
                        <th>Status</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="rejectedPaymentsBody">
                    <tr><td colspan="7" style="text-align:center;color:#6b7280;padding:24px;">Loading rejected payments…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

async function treasurerLoadRejectedPayments() {
    const tbody = document.getElementById('rejectedPaymentsBody');
    try {
        const apps = await treasurerApiFetch('/treasurer/rejected');
        treasurerRejectedCache = apps;
        if (!tbody) return;
        if (!apps.length) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#6b7280;padding:24px;">No rejected payments yet.</td></tr>';
            return;
        }
        tbody.innerHTML = apps.map(app => {
            const awaitingResubmission = app.status === 'payment_rejected';
            const badge = awaitingResubmission
                ? '<span class="trustee-badge badge-correction">Awaiting Resubmission</span>'
                : '<span class="trustee-badge badge-approved">Resubmitted</span>';
            const action = awaitingResubmission
                ? '<span style="font-size:12px;color:#9ca3af;">Waiting for applicant</span>'
                : '<button class="trustee-action-btn" onclick="openPaymentModal(\'' + app.id + '\')"><i class="fas fa-search"></i> Review</button>';
            return `
                <tr>
                    <td>${app.application_no}</td>
                    <td>${treasurerApplicantName(app)}</td>
                    <td>₱${Number(app.amount_due).toLocaleString()}</td>
                    <td>${app.payment_rejection_reason || '—'}</td>
                    <td>${treasurerFormatDate(app.payment_reviewed_at)}</td>
                    <td>${badge}</td>
                    <td>${action}</td>
                </tr>
            `;
        }).join('');
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#dc2626;padding:24px;">Failed to load rejected payments: ' + err.message + '</td></tr>';
    }
}

// ── MEMBERSHIP RENEWALS (real data) ──
let treasurerRenewalsCache = [];
let treasurerCurrentRenewalId = null;

async function openRenewalModal(renewalId) {
    if (!document.getElementById('renewalReviewModal')) createRenewalReviewModal();

    const renewal = treasurerRenewalsCache.find(r => r.id === renewalId);
    if (!renewal) return;

    treasurerCurrentRenewalId = renewalId;

    document.getElementById('rrmMember').textContent = renewal.users ? renewal.users.full_name : 'Member';
    document.getElementById('rrmRenewalNo').textContent = renewal.renewal_no;
    document.getElementById('rrmAmount').textContent = '₱' + Number(renewal.amount_due).toLocaleString();
    document.getElementById('rrmCoverage').textContent = renewal.coverage_months + ' month(s)';
    document.getElementById('rrmDate').textContent = treasurerFormatDate(renewal.submitted_at);
    document.getElementById('rrmRemarks').value = '';

    const proofImg = document.getElementById('rrmProofImage');
    proofImg.src = '';
    proofImg.style.display = 'none';
    document.getElementById('rrmProofLoading').style.display = 'block';
    document.getElementById('rrmProofLoading').textContent = 'Loading proof of payment…';

    document.getElementById('renewalReviewModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';

    try {
        const docs = await treasurerApiFetch('/treasurer/renewals/' + renewalId + '/documents');
        proofImg.src = docs.proofOfPaymentUrl;
        proofImg.style.display = 'block';
        document.getElementById('rrmProofLoading').style.display = 'none';
    } catch (err) {
        document.getElementById('rrmProofLoading').textContent = 'Failed to load proof of payment.';
    }
}

function closeRenewalModal() {
    document.getElementById('renewalReviewModal').style.display = 'none';
    document.body.style.overflow = 'auto';
    treasurerCurrentRenewalId = null;
}

function createRenewalReviewModal() {
    const html = `
        <div id="renewalReviewModal" class="modal" onclick="if(event.target===this)closeRenewalModal()">
            <div class="modal-content" style="max-width:640px;">
                <button class="modal-close" onclick="closeRenewalModal()"><i class="fas fa-times"></i></button>
                <div style="padding:35px 40px;max-height:85vh;overflow-y:auto;">
                    <h2 style="font-size:22px;font-weight:700;color:#1f2937;margin-bottom:5px;">
                        <i class="fas fa-sync-alt" style="color:#0c4206;margin-right:8px;"></i>Renewal Payment Review
                    </h2>
                    <p style="color:#6b7280;margin-bottom:25px;font-size:14px;">Review the renewal's proof of payment and take action.</p>

                    <div class="info-grid" style="margin-bottom:20px;">
                        <div class="info-item"><label>Member</label><p id="rrmMember"></p></div>
                        <div class="info-item"><label>Renewal No.</label><p id="rrmRenewalNo"></p></div>
                        <div class="info-item"><label>Amount</label><p id="rrmAmount"></p></div>
                        <div class="info-item"><label>Coverage</label><p id="rrmCoverage"></p></div>
                        <div class="info-item"><label>Submitted</label><p id="rrmDate"></p></div>
                    </div>

                    <div style="margin-bottom:20px;">
                        <label style="font-size:13px;font-weight:600;color:#374151;display:block;margin-bottom:8px;">Uploaded Proof of Payment</label>
                        <div style="border:1px solid #e5e7eb;border-radius:10px;padding:10px;background:#f9fafb;min-height:120px;display:flex;align-items:center;justify-content:center;">
                            <span id="rrmProofLoading" style="color:#6b7280;font-size:13px;">Loading proof of payment…</span>
                            <img id="rrmProofImage" alt="Proof of payment" style="max-width:100%;max-height:340px;border-radius:8px;display:none;cursor:zoom-in;" title="Click to view full size" onclick="openImageLightbox(this.src)">
                        </div>
                    </div>

                    <div style="margin-bottom:20px;">
                        <label style="font-size:13px;font-weight:600;color:#374151;display:block;margin-bottom:8px;">Rejection Reason (required if rejecting)</label>
                        <textarea id="rrmRemarks" rows="3" style="width:100%;border:1px solid #d1d5db;border-radius:8px;padding:10px;font-size:14px;resize:vertical;" placeholder="Explain what's wrong with the payment..."></textarea>
                    </div>

                    <div class="modal-actions" style="flex-wrap:wrap;gap:10px;">
                        <button class="action-button primary-action" onclick="renewalDecision('approve')">
                            <i class="fas fa-check"></i> Verify Payment
                        </button>
                        <button class="action-button" style="background:#fef2f2;color:#dc2626;border:1px solid #fca5a5;" onclick="renewalDecision('reject')">
                            <i class="fas fa-ban"></i> Reject
                        </button>
                        <button class="action-button secondary-action" onclick="closeRenewalModal()">
                            <i class="fas fa-times"></i> Close
                        </button>
                    </div>
                </div>
            </div>
        </div>`;
    document.body.insertAdjacentHTML('beforeend', html);
}

async function renewalDecision(action) {
    if (!treasurerCurrentRenewalId) return;
    const remarks = document.getElementById('rrmRemarks').value.trim();

    if (action === 'reject' && !remarks) {
        showModal('Reason Required', 'Please enter a reason before rejecting this renewal payment.', 'warning');
        return;
    }

    try {
        if (action === 'approve') {
            await treasurerApiFetch('/treasurer/renewals/' + treasurerCurrentRenewalId + '/approve', { method: 'POST' });
            showModal('Renewal Verified', 'The membership renewal has been verified and the member\'s validity has been extended.', 'success');
        } else {
            await treasurerApiFetch('/treasurer/renewals/' + treasurerCurrentRenewalId + '/reject', { method: 'POST', json: { reason: remarks } });
            showModal('Renewal Rejected', 'The member has been notified to resubmit a valid proof of payment.', 'error');
        }
        closeRenewalModal();
        treasurerLoadPendingVerifications();
    } catch (err) {
        showModal('Action Failed', err.message, 'error');
    }
}

function sendPaymentReminder(name) {
    showModal('Reminder Sent', 'A reminder has been sent to ' + name + '.\n\nThey will be notified to resubmit a valid proof of payment.', 'info');
}

// ── UPDATE PAYMENT STATUS (real data) ──
let treasurerUpdateStatusCache = [];
let treasurerUpdateStatusFilter = 'all';

function getUpdatePaymentStatus() {
    setTimeout(treasurerLoadUpdatePaymentStatus, 0);
    return `
        <h1 class="page-title">Update Payment Status</h1>
        <p class="page-subtitle">Manually update the payment status for any transaction record.</p>

        <div style="display:flex;gap:12px;align-items:center;margin-bottom:24px;flex-wrap:wrap;">
            <label style="font-weight:700;color:#1f2937;">Filter by Status:</label>
            <select class="trustee-select" style="width:200px;" onchange="treasurerFilterUpdatePaymentStatus(this.value)">
                <option value="all">All</option>
                <option value="pending">Pending</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
            </select>
        </div>

        <div class="trustee-table-wrapper trustee-table-scroll">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>Reference No.</th>
                        <th>Member</th>
                        <th>Amount</th>
                        <th>Current Status</th>
                        <th>Update To</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="updatePaymentStatusBody">
                    <tr><td colspan="6" style="text-align:center;color:#6b7280;padding:24px;">Loading payment records…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

async function treasurerLoadUpdatePaymentStatus() {
    const tbody = document.getElementById('updatePaymentStatusBody');
    try {
        const [apps, renewals, history] = await Promise.all([
            treasurerApiFetch('/treasurer/applications'),
            treasurerApiFetch('/treasurer/renewals'),
            treasurerApiFetch('/treasurer/payment-history')
        ]);

        const pending = [
            ...apps.map((app) => ({
                _type: 'new', _id: app.id, _no: app.application_no,
                _name: treasurerApplicantName(app), _amount: app.amount_due, _status: 'pending'
            })),
            ...renewals.map((r) => ({
                _type: 'renewal', _id: r.id, _no: r.renewal_no,
                _name: r.users ? r.users.full_name : 'Member', _amount: r.amount_due, _status: 'pending'
            }))
        ];

        const decided = history.map((r) => ({
            _type: r.type, _id: null, _no: r.referenceNo,
            _name: r.memberName, _amount: r.amount, _status: r.status
        }));

        treasurerUpdateStatusCache = [...pending, ...decided];

        if (!tbody) return;
        treasurerRenderUpdatePaymentStatus();
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#dc2626;padding:24px;">Failed to load payment records: ' + err.message + '</td></tr>';
    }
}

function treasurerFilterUpdatePaymentStatus(filter) {
    treasurerUpdateStatusFilter = filter;
    treasurerRenderUpdatePaymentStatus();
}

function treasurerRenderUpdatePaymentStatus() {
    const tbody = document.getElementById('updatePaymentStatusBody');
    if (!tbody) return;

    const rows = treasurerUpdateStatusFilter === 'all'
        ? treasurerUpdateStatusCache
        : treasurerUpdateStatusCache.filter((r) => r._status === treasurerUpdateStatusFilter);

    if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#6b7280;padding:24px;">No matching transaction records.</td></tr>';
        return;
    }

    const badgeFor = (status) => {
        if (status === 'verified') return '<span class="trustee-badge badge-approved">Verified</span>';
        if (status === 'rejected') return '<span class="trustee-badge badge-rejected">Rejected</span>';
        return '<span class="trustee-badge badge-pending">Pending</span>';
    };

    tbody.innerHTML = rows.map((r, i) => {
        const selectId = 'upsSelect' + i;
        const action = r._status === 'pending'
            ? '<select class="trustee-select" id="' + selectId + '"><option value="verified">Verified</option><option value="rejected">Rejected</option></select>'
            : '<span style="font-size:12px;color:#9ca3af;">Already decided</span>';
        const nameForCall = r._name.replace(/'/g, "\\'");
        const saveBtn = r._status === 'pending'
            ? '<button class="trustee-action-btn" onclick="treasurerSavePaymentStatus(\'' + r._type + '\',\'' + r._id + '\',\'' + selectId + '\',\'' + nameForCall + '\')"><i class="fas fa-save"></i> Save</button>'
            : '—';
        return `
            <tr data-status="${r._status}">
                <td>${r._no}</td>
                <td>${r._name}</td>
                <td>₱${Number(r._amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                <td>${badgeFor(r._status)}</td>
                <td>${action}</td>
                <td>${saveBtn}</td>
            </tr>
        `;
    }).join('');
}

async function treasurerSavePaymentStatus(type, id, selectId, name) {
    const select = document.getElementById(selectId);
    const decision = select.value; // 'verified' | 'rejected'

    let reason = null;
    if (decision === 'rejected') {
        reason = (prompt('Reason for rejecting this payment for ' + name + ':') || '').trim();
        if (!reason) {
            showModal('Reason Required', 'Please enter a reason before rejecting this payment.', 'warning');
            return;
        }
    }

    const base = type === 'renewal' ? '/treasurer/renewals/' : '/treasurer/applications/';
    try {
        if (decision === 'verified') {
            await treasurerApiFetch(base + id + '/approve', { method: 'POST' });
        } else {
            await treasurerApiFetch(base + id + '/reject', { method: 'POST', json: { reason } });
        }
        showModal('Status Updated', 'Payment status for ' + name + ' updated to: ' + (decision === 'verified' ? 'Verified' : 'Rejected') + '.\n\nMember will be notified of the change.', 'success');
        treasurerLoadUpdatePaymentStatus();
    } catch (err) {
        showModal('Action Failed', err.message, 'error');
    }
}

// ── PAYMENT RECORDS ──
function getPaymentRecords() {
    setTimeout(treasurerLoadPaymentRecords, 0);
    return `
        <h1 class="page-title">Payment Records</h1>
        <p class="page-subtitle">Complete log of membership payments that have been verified and approved.</p>

        <div class="trustee-table-wrapper trustee-table-scroll">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>Reference No.</th>
                        <th>Member</th>
                        <th>Purpose</th>
                        <th>Amount</th>
                        <th>Date</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody id="paymentRecordsBody">
                    <tr><td colspan="6" style="text-align:center;color:#6b7280;padding:24px;">Loading payment records…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

async function treasurerLoadPaymentRecords() {
    const tbody = document.getElementById('paymentRecordsBody');
    try {
        const records = await treasurerApiFetch('/treasurer/payment-history');
        const verified = records.filter((r) => r.status === 'verified');
        if (!tbody) return;
        if (!verified.length) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#6b7280;padding:24px;">No verified payments yet.</td></tr>';
            return;
        }
        tbody.innerHTML = verified.map((r) => `
            <tr>
                <td>${r.referenceNo}</td>
                <td>${r.memberName}</td>
                <td>${r.purpose}</td>
                <td>₱${Number(r.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                <td>${treasurerFormatDate(r.date)}</td>
                <td><span class="trustee-badge badge-approved">Verified</span></td>
            </tr>
        `).join('');
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#dc2626;padding:24px;">Failed to load payment records: ' + err.message + '</td></tr>';
    }
}

// ── PENDING VERIFICATIONS ──
let treasurerPendingVerificationsCache = [];
let treasurerPendingSearchQuery = '';
let treasurerPendingSortOrder = 'old-to-new';
let treasurerPendingTypeFilter = 'all';

function getPendingVerifications() {
    setTimeout(treasurerLoadPendingVerifications, 0);
    return `
        <h1 class="page-title">Pending Verifications</h1>
        <p class="page-subtitle">Payments awaiting verification — new member applications approved by the Trustee, and renewal payments submitted by existing members.</p>

        <div style="display:flex;justify-content:flex-start;align-items:center;gap:12px;margin-bottom:12px;flex-wrap:wrap;">
            <input type="text" id="pendingVerificationsSearch" placeholder="Search by applicant name or app/renewal no..." class="msg-search" style="width:280px;" oninput="treasurerFilterPendingVerifications(this.value)">
            <select id="pendingVerificationsTypeFilter" class="trustee-select" onchange="treasurerFilterPendingVerificationsByType(this.value)">
                <option value="all" selected>All Types</option>
                <option value="new">New Member</option>
                <option value="renewal">Renewal Member</option>
            </select>
            <label for="pendingVerificationsSort" style="font-size:13px;color:#6b7280;font-weight:600;">Sort by submitted:</label>
            <select id="pendingVerificationsSort" class="trustee-select" onchange="treasurerSortPendingVerifications(this.value)">
                <option value="old-to-new" selected>Old to New</option>
                <option value="new-to-old">New to Old</option>
            </select>
        </div>

        <div class="trustee-table-wrapper trustee-table-scroll">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>App/Renewal No.</th>
                        <th>Applicant</th>
                        <th>Type</th>
                        <th>Amount</th>
                        <th>Submitted</th>
                        <th>Days Waiting</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="pendingVerificationsBody">
                    <tr><td colspan="7" style="text-align:center;color:#6b7280;padding:24px;">Loading pending verifications…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

async function treasurerLoadPendingVerifications() {
    const tbody = document.getElementById('pendingVerificationsBody');
    try {
        const [apps, renewals] = await Promise.all([
            treasurerApiFetch('/treasurer/applications'),
            treasurerApiFetch('/treasurer/renewals')
        ]);
        treasurerApplicationsCache = apps;
        treasurerRenewalsCache = renewals;

        const merged = [
            ...apps.map((app) => ({
                _type: 'new', _id: app.id, _no: app.application_no,
                _name: treasurerApplicantName(app), _amount: app.amount_due, _submittedAt: app.filed_at
            })),
            ...renewals.map((r) => ({
                _type: 'renewal', _id: r.id, _no: r.renewal_no,
                _name: r.users ? r.users.full_name : 'Member', _amount: r.amount_due, _submittedAt: r.submitted_at
            }))
        ];
        treasurerPendingVerificationsCache = merged;

        const badge = document.getElementById('pendingVerificationsBadge');
        if (badge) badge.textContent = merged.length;

        if (!tbody) return;
        treasurerApplyPendingVerificationsFilters();
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#dc2626;padding:24px;">Failed to load pending verifications: ' + err.message + '</td></tr>';
    }
}

function treasurerFilterPendingVerifications(query) {
    treasurerPendingSearchQuery = (query || '').trim().toLowerCase();
    treasurerApplyPendingVerificationsFilters();
}

function treasurerFilterPendingVerificationsByType(type) {
    treasurerPendingTypeFilter = type;
    treasurerApplyPendingVerificationsFilters();
}

function treasurerSortPendingVerifications(order) {
    treasurerPendingSortOrder = order;
    treasurerApplyPendingVerificationsFilters();
}

function treasurerApplyPendingVerificationsFilters() {
    const tbody = document.getElementById('pendingVerificationsBody');
    if (!tbody) return;

    let rows = treasurerPendingVerificationsCache;
    if (treasurerPendingTypeFilter !== 'all') {
        rows = rows.filter((r) => r._type === treasurerPendingTypeFilter);
    }
    if (treasurerPendingSearchQuery) {
        rows = rows.filter((r) =>
            r._name.toLowerCase().includes(treasurerPendingSearchQuery) ||
            (r._no || '').toLowerCase().includes(treasurerPendingSearchQuery)
        );
    }

    const sorted = [...rows].sort((a, b) => {
        const ta = new Date(a._submittedAt).getTime();
        const tb = new Date(b._submittedAt).getTime();
        return treasurerPendingSortOrder === 'new-to-old' ? tb - ta : ta - tb;
    });

    if (!sorted.length) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#6b7280;padding:24px;">No payments are currently awaiting verification.</td></tr>';
        return;
    }

    tbody.innerHTML = sorted.map((r) => {
        const days = treasurerDaysWaiting(r._submittedAt);
        const color = days >= 6 ? '#dc2626' : days >= 4 ? '#d97706' : '#ea580c';
        const typeLabel = r._type === 'renewal' ? 'Renewal Member' : 'New Member';
        const reviewCall = r._type === 'renewal' ? `openRenewalModal('${r._id}')` : `openPaymentModal('${r._id}')`;
        return `
            <tr>
                <td>${r._no}</td>
                <td>${r._name}</td>
                <td>${typeLabel}</td>
                <td>₱${Number(r._amount).toLocaleString()}</td>
                <td>${treasurerFormatDate(r._submittedAt)}</td>
                <td><span style="color:${color};font-weight:600;">${days} day${days === 1 ? '' : 's'}</span></td>
                <td><button class="trustee-action-btn" onclick="${reviewCall}"><i class="fas fa-search"></i> Review</button></td>
            </tr>
        `;
    }).join('');
}

// ── SEARCH HISTORY ──
let treasurerHistoryCache = [];

function getSearchHistory() {
    setTimeout(treasurerLoadSearchHistory, 0);
    return `
        <h1 class="page-title">Search Transaction History</h1>
        <p class="page-subtitle">Search and filter through all past payment transactions.</p>

        <div class="renewal-container" style="margin-bottom:28px;">
            <div class="renewal-form-card" style="padding:25px 30px;">
                <div class="form-row">
                    <div class="form-group">
                        <label>Search by Name or Reference</label>
                        <input type="text" id="historySearchInput" placeholder="e.g. Maria Santos or 2026-CAV-..." style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;" oninput="treasurerApplyHistoryFilters()">
                    </div>
                    <div class="form-group">
                        <label>Status</label>
                        <select id="historyStatusFilter" class="trustee-select" style="width:100%;padding:10px 14px;" onchange="treasurerApplyHistoryFilters()">
                            <option value="">All Statuses</option>
                            <option value="verified">Verified</option>
                            <option value="rejected">Rejected</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Date From</label>
                        <input type="date" id="historyDateFrom" style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;" onchange="treasurerApplyHistoryFilters()">
                    </div>
                    <div class="form-group">
                        <label>Date To</label>
                        <input type="date" id="historyDateTo" style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;" onchange="treasurerApplyHistoryFilters()">
                    </div>
                </div>
            </div>
        </div>

        <div class="trustee-table-wrapper trustee-table-scroll">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>Reference No.</th>
                        <th>Member</th>
                        <th>Purpose</th>
                        <th>Amount</th>
                        <th>Date</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody id="historyBody">
                    <tr><td colspan="6" style="text-align:center;color:#6b7280;padding:24px;">Loading transaction history…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

async function treasurerLoadSearchHistory() {
    const tbody = document.getElementById('historyBody');
    try {
        treasurerHistoryCache = await treasurerApiFetch('/treasurer/payment-history');
        treasurerApplyHistoryFilters();
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#dc2626;padding:24px;">Failed to load transaction history: ' + err.message + '</td></tr>';
    }
}

function treasurerApplyHistoryFilters() {
    const tbody = document.getElementById('historyBody');
    if (!tbody) return;

    const query = (document.getElementById('historySearchInput')?.value || '').trim().toLowerCase();
    const status = document.getElementById('historyStatusFilter')?.value || '';
    const dateFrom = document.getElementById('historyDateFrom')?.value;
    const dateTo = document.getElementById('historyDateTo')?.value;

    let rows = treasurerHistoryCache;
    if (query) {
        rows = rows.filter((r) => r.memberName.toLowerCase().includes(query) || r.referenceNo.toLowerCase().includes(query));
    }
    if (status) {
        rows = rows.filter((r) => r.status === status);
    }
    if (dateFrom) {
        rows = rows.filter((r) => r.date && r.date.slice(0, 10) >= dateFrom);
    }
    if (dateTo) {
        rows = rows.filter((r) => r.date && r.date.slice(0, 10) <= dateTo);
    }

    if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#6b7280;padding:24px;">No transactions match your search.</td></tr>';
        return;
    }

    tbody.innerHTML = rows.map((r) => {
        const badge = r.status === 'rejected'
            ? '<span class="trustee-badge badge-rejected">Rejected</span>'
            : '<span class="trustee-badge badge-approved">Verified</span>';
        return `
            <tr>
                <td>${r.referenceNo}</td>
                <td>${r.memberName}</td>
                <td>${r.purpose}</td>
                <td>₱${Number(r.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                <td>${treasurerFormatDate(r.date)}</td>
                <td>${badge}</td>
            </tr>
        `;
    }).join('');
}



// ── PAYMENT REPORTS ──
function getPaymentReports() {
    return `
        <h1 class="page-title">Payment Reports</h1>
        <p class="page-subtitle">Generate and export detailed payment reports for any period.</p>

        <div class="member-stats-grid" style="margin-bottom:28px;">
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-peso-sign"></i></div>
                <div class="stat-details"><div class="stat-value">₱64,800</div><div class="stat-label">Total Collected (June)</div></div>
            </div>
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#dbeafe;color:#2563eb;"><i class="fas fa-receipt"></i></div>
                <div class="stat-details"><div class="stat-value">12</div><div class="stat-label">Verified Transactions</div></div>
            </div>
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#fef2f2;color:#dc2626;"><i class="fas fa-ban"></i></div>
                <div class="stat-details"><div class="stat-value">2</div><div class="stat-label">Rejected Transactions</div></div>
            </div>
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#fef3c7;color:#d97706;"><i class="fas fa-hourglass-half"></i></div>
                <div class="stat-details"><div class="stat-value">₱16,200</div><div class="stat-label">Pending Amount</div></div>
            </div>
        </div>

        <div class="renewal-container">
            <div class="renewal-form-card">
                <h3>Generate Payment Report</h3>
                <form class="member-form" onsubmit="generateTreasurerReport(event)">
                    <div class="form-row">
                        <div class="form-group">
                            <label>Report Type</label>
                            <select required>
                                <option>Monthly Payment Summary</option>
                                <option>Verified Payments</option>
                                <option>Rejected Payments</option>
                                <option>Pending Verifications</option>
                                <option>Per Member Payment History</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Period</label>
                            <select required>
                                <option>June 2026</option>
                                <option>May 2026</option>
                                <option>April 2026</option>
                                <option>Q2 2026 (Apr–Jun)</option>
                                <option>Full Year 2026</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label>Export Format</label>
                            <select>
                                <option>PDF</option>
                                <option>Excel (.xlsx)</option>
                                <option>CSV</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Include Rejected Entries</label>
                            <select>
                                <option>Yes</option>
                                <option>No</option>
                            </select>
                        </div>
                    </div>
                    <button type="submit" class="action-button primary-action">
                        <i class="fas fa-file-download"></i> Generate & Export
                    </button>
                </form>
            </div>
        </div>
    `;
}

function generateTreasurerReport(e) {
    e.preventDefault();
    showModal('Report Generated', 'Your payment report has been generated successfully.\n\nIt is ready for download.', 'success');
}

// ── COLLECTION SUMMARY ──
function getCollectionSummary() {
    return `
        <h1 class="page-title">Collection Summary</h1>
        <p class="page-subtitle">Overview of total collections grouped by month and payment type.</p>

        <div class="trustee-table-wrapper" style="margin-bottom:28px;">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>Month</th>
                        <th>Membership Renewals</th>
                        <th>Total Collected</th>
                        <th>No. of Transactions</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><strong>June 2026</strong></td>
                        <td>₱64,800.00</td>
                        <td><strong>₱64,800.00</strong></td>
                        <td>12</td>
                    </tr>
                    <tr>
                        <td><strong>May 2026</strong></td>
                        <td>₱43,200.00</td>
                        <td><strong>₱43,200.00</strong></td>
                        <td>8</td>
                    </tr>
                    <tr>
                        <td><strong>April 2026</strong></td>
                        <td>₱32,400.00</td>
                        <td><strong>₱32,400.00</strong></td>
                        <td>6</td>
                    </tr>
                </tbody>
                <tfoot>
                    <tr style="background:#ecfdf5;">
                        <td><strong>Q2 Total</strong></td>
                        <td><strong>₱140,400.00</strong></td>
                        <td><strong>₱140,400.00</strong></td>
                        <td><strong>26</strong></td>
                    </tr>
                </tfoot>
            </table>
        </div>

        <div style="text-align:right;">
            <button class="action-button primary-action" onclick="showModal('Export Successful', 'Collection summary has been exported successfully.', 'success')">
                <i class="fas fa-file-download"></i> Export Summary
            </button>
        </div>
    `;
}

// ── CHATROOM ──
function getTreasurerChatroom() {
    return `
        <h1 class="page-title">Group Chat</h1>
        <p class="page-subtitle">Communicate with members and chapter officers.</p>

        <div class="chatroom-container">
            <div class="chatroom-sidebar">
                <h3>Available Chatrooms</h3>
                <div class="chatroom-list">
                    <div class="chatroom-item active">
                        <i class="fas fa-user-tie"></i>
                        <div><h4>Treasurer Channel</h4><p>Officers only</p></div>
                        <span class="chat-badge">2</span>
                    </div>
                    <div class="chatroom-item">
                        <i class="fas fa-users"></i>
                        <div><h4>General Discussion</h4><p>125 members</p></div>
                    </div>
                    <div class="chatroom-item">
                        <i class="fas fa-coins"></i>
                        <div><h4>Finance & Payments</h4><p>Officers</p></div>
                        <span class="chat-badge">1</span>
                    </div>
                </div>
            </div>

            <div class="chatroom-main">
                <div class="chatroom-header">
                    <h3><i class="fas fa-user-tie"></i> Treasurer Channel</h3>
                    <span>Officers online</span>
                </div>
                <div class="chatroom-messages">
                    <div class="chat-message">
                        <div class="chat-avatar">CP</div>
                        <div class="chat-content">
                            <div class="chat-author">Chapter President <span class="chat-time">8:30 AM</span></div>
                            <div class="chat-text">Good morning! Can you send the June collection report by Friday?</div>
                        </div>
                    </div>
                    <div class="chat-message">
                        <div class="chat-avatar">TR</div>
                        <div class="chat-content">
                            <div class="chat-author">Treasurer <span class="chat-time">8:35 AM</span></div>
                            <div class="chat-text">Yes, I'll have it ready. Still verifying 6 pending payments first.</div>
                        </div>
                    </div>
                    <div class="chat-message">
                        <div class="chat-avatar">AS</div>
                        <div class="chat-content">
                            <div class="chat-author">Asst. Secretary <span class="chat-time">8:40 AM</span></div>
                            <div class="chat-text">I can help encode the verified transactions once done.</div>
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
function getTreasurerMessages() {
    setTimeout(() => PametChat.init(treasurerApiFetch, '/treasurer', 'Treasurer'), 0);
    return PametChat.getMessagesHtml();
}

// ── PROFILE (shared real-data profile module — see shared-profile.js) ──
function getTreasurerProfile() {
    setTimeout(() => PametProfile.init(treasurerApiFetch, '/treasurer', { icon: 'fa-user-tie', title: 'Chapter Treasurer' }), 0);
    return PametProfile.getProfileHtml();
}

// ── BUDGET MONITORING ──
function getAnnualBudget() {
    return `
        <h1 class="page-title">Annual Budget Overview</h1>
        <p class="page-subtitle">View budget allocation (₱150 per month of membership) and monthly breakdown.</p>
        
        <div style="display:flex;gap:12px;align-items:center;margin-bottom:24px;flex-wrap:wrap;">
            <label style="font-weight:700;color:#1f2937;">Select Year:</label>
            <select id="budgetYearSelect" class="trustee-select" style="width:200px;" onchange="updateAnnualBudget()">
                <option value="2024">2024</option>
                <option value="2025">2025</option>
                <option value="2026" selected>2026</option>
                <option value="2027">2027</option>
            </select>
            <label style="font-weight:700;color:#1f2937;margin-left:16px;">Filter by Month:</label>
            <select id="budgetMonthSelect" class="trustee-select" style="width:200px;" onchange="updateAnnualBudget()">
                <option value="all" selected>Whole Year</option>
                <option value="january">January</option>
                <option value="february">February</option>
                <option value="march">March</option>
                <option value="april">April</option>
                <option value="may">May</option>
                <option value="june">June</option>
                <option value="july">July</option>
                <option value="august">August</option>
                <option value="september">September</option>
                <option value="october">October</option>
                <option value="november">November</option>
                <option value="december">December</option>
            </select>
        </div>
        
        <div id="totalBudgetSection" class="mdb-stats-row" style="margin-bottom:24px;">
            <div class="mdb-stat-card" style="flex:1;">
                <div class="mdb-stat-icon" style="background:#ecfdf5;color:#0c4206;">
                    <i class="fas fa-coins"></i>
                </div>
                <div class="mdb-stat-body">
                    <div class="mdb-stat-value" id="annualBudgetTotal" style="color:#0c4206;">₱54,000</div>
                    <div class="mdb-stat-label">Total Budget Allocated</div>
                </div>
            </div>
        </div>
        
        <div class="mdb-panel">
            <div class="mdb-panel-header">
                <span><i class="fas fa-list"></i> Budget Breakdown</span>
            </div>
            <div class="trustee-table-wrapper">
                <table class="member-table">
                    <thead>
                            <tr>
                                <th>Month</th>
                                <th>New Members</th>
                                <th>Renewed Members</th>
                                <th>Total Collected</th>
                                <th>Allocated Budget</th>
                            </tr>
                        </thead>
                        <tbody id="budgetBreakdownBody">
                            <tr><td>January</td><td>5</td><td>8</td><td>₱45,000</td><td>₱15,000</td></tr>
                            <tr><td>February</td><td>4</td><td>7</td><td>₱45,000</td><td>₱15,000</td></tr>
                            <tr><td>March</td><td>3</td><td>6</td><td>₱40,500</td><td>₱13,500</td></tr>
                            <tr><td>April</td><td>6</td><td>9</td><td>₱54,000</td><td>₱18,000</td></tr>
                            <tr><td>May</td><td>5</td><td>8</td><td>₱49,500</td><td>₱16,500</td></tr>
                            <tr><td>June</td><td>7</td><td>10</td><td>₱67,800</td><td>₱22,600</td></tr>
                            <tr><td>July</td><td>3</td><td>6</td><td>₱40,500</td><td>₱13,500</td></tr>
                            <tr><td>August</td><td>4</td><td>7</td><td>₱45,000</td><td>₱15,000</td></tr>
                            <tr><td>September</td><td>5</td><td>8</td><td>₱49,500</td><td>₱16,500</td></tr>
                            <tr><td>October</td><td>4</td><td>7</td><td>₱45,000</td><td>₱15,000</td></tr>
                            <tr><td>November</td><td>5</td><td>8</td><td>₱45,000</td><td>₱15,000</td></tr>
                            <tr><td>December</td><td>6</td><td>9</td><td>₱45,000</td><td>₱15,000</td></tr>
                        </tbody>
                </table>
            </div>
        </div>
    `;
}

function updateAnnualBudget() {
    const year = document.getElementById('budgetYearSelect').value;
    const month = document.getElementById('budgetMonthSelect').value;
    const totalBudgetSection = document.getElementById('totalBudgetSection');
    
    // Show/hide total budget section based on month filter
    if (month === 'all') {
        totalBudgetSection.style.display = 'flex';
    } else {
        totalBudgetSection.style.display = 'none';
    }
    
    const yearlyData = {
        '2024': { 
            total: '₱180,000', 
            months: [
                { name: 'January', collected: '₱45,000', budget: '₱15,000', newMembers: 3, renewedMembers: 5 },
                { name: 'February', collected: '₱45,000', budget: '₱15,000', newMembers: 4, renewedMembers: 6 },
                { name: 'March', collected: '₱40,500', budget: '₱13,500', newMembers: 2, renewedMembers: 4 },
                { name: 'April', collected: '₱54,000', budget: '₱18,000', newMembers: 5, renewedMembers: 7 },
                { name: 'May', collected: '₱49,500', budget: '₱16,500', newMembers: 4, renewedMembers: 6 },
                { name: 'June', collected: '₱54,000', budget: '₱18,000', newMembers: 5, renewedMembers: 8 },
                { name: 'July', collected: '₱40,500', budget: '₱13,500', newMembers: 2, renewedMembers: 5 },
                { name: 'August', collected: '₱45,000', budget: '₱15,000', newMembers: 3, renewedMembers: 6 },
                { name: 'September', collected: '₱49,500', budget: '₱16,500', newMembers: 4, renewedMembers: 7 },
                { name: 'October', collected: '₱45,000', budget: '₱15,000', newMembers: 3, renewedMembers: 6 },
                { name: 'November', collected: '₱45,000', budget: '₱15,000', newMembers: 4, renewedMembers: 5 },
                { name: 'December', collected: '₱45,000', budget: '₱15,000', newMembers: 5, renewedMembers: 8 }
            ]
        },
        '2025': { 
            total: '₱198,000', 
            months: [
                { name: 'January', collected: '₱49,500', budget: '₱16,500', newMembers: 5, renewedMembers: 7 },
                { name: 'February', collected: '₱45,000', budget: '₱15,000', newMembers: 3, renewedMembers: 6 },
                { name: 'March', collected: '₱45,000', budget: '₱15,000', newMembers: 4, renewedMembers: 6 },
                { name: 'April', collected: '₱54,000', budget: '₱18,000', newMembers: 6, renewedMembers: 8 },
                { name: 'May', collected: '₱49,500', budget: '₱16,500', newMembers: 4, renewedMembers: 7 },
                { name: 'June', collected: '₱54,000', budget: '₱18,000', newMembers: 5, renewedMembers: 8 },
                { name: 'July', collected: '₱40,500', budget: '₱13,500', newMembers: 2, renewedMembers: 5 },
                { name: 'August', collected: '₱49,500', budget: '₱16,500', newMembers: 4, renewedMembers: 7 },
                { name: 'September', collected: '₱54,000', budget: '₱18,000', newMembers: 5, renewedMembers: 9 },
                { name: 'October', collected: '₱45,000', budget: '₱15,000', newMembers: 3, renewedMembers: 6 },
                { name: 'November', collected: '₱49,500', budget: '₱16,500', newMembers: 5, renewedMembers: 8 },
                { name: 'December', collected: '₱54,000', budget: '₱18,000', newMembers: 6, renewedMembers: 9 }
            ]
        },
        '2026': { 
            total: '₱54,000', 
            months: [
                { name: 'January', collected: '₱45,000', budget: '₱15,000', newMembers: 5, renewedMembers: 8 },
                { name: 'February', collected: '₱45,000', budget: '₱15,000', newMembers: 4, renewedMembers: 7 },
                { name: 'March', collected: '₱40,500', budget: '₱13,500', newMembers: 3, renewedMembers: 6 },
                { name: 'April', collected: '₱54,000', budget: '₱18,000', newMembers: 6, renewedMembers: 9 },
                { name: 'May', collected: '₱49,500', budget: '₱16,500', newMembers: 5, renewedMembers: 8 },
                { name: 'June', collected: '₱67,800', budget: '₱22,600', newMembers: 7, renewedMembers: 10 },
                { name: 'July', collected: '₱40,500', budget: '₱13,500', newMembers: 3, renewedMembers: 6 },
                { name: 'August', collected: '₱45,000', budget: '₱15,000', newMembers: 4, renewedMembers: 7 },
                { name: 'September', collected: '₱49,500', budget: '₱16,500', newMembers: 5, renewedMembers: 8 },
                { name: 'October', collected: '₱45,000', budget: '₱15,000', newMembers: 4, renewedMembers: 7 },
                { name: 'November', collected: '₱45,000', budget: '₱15,000', newMembers: 5, renewedMembers: 8 },
                { name: 'December', collected: '₱45,000', budget: '₱15,000', newMembers: 6, renewedMembers: 9 }
            ]
        },
        '2027': { total: '₱0', months: [] }
    };
    
    const data = yearlyData[year];
    document.getElementById('annualBudgetTotal').textContent = data.total;
    
    const tbody = document.getElementById('budgetBreakdownBody');
    
    if (month === 'all') {
        tbody.innerHTML = data.months.map(m => {
            return `<tr><td>${m.name}</td><td>${m.newMembers}</td><td>${m.renewedMembers}</td><td>${m.collected}</td><td>${m.budget}</td></tr>`;
        }).join('');
    } else {
        const monthData = data.months.find(m => m.name.toLowerCase() === month);
        if (monthData) {
            tbody.innerHTML = `<tr><td>${monthData.name}</td><td>${monthData.newMembers}</td><td>${monthData.renewedMembers}</td><td>${monthData.collected}</td><td>${monthData.budget}</td></tr>`;
        }
    }
}

function getMemberContributions() {
    return `
        <h1 class="page-title">Member Contribution Breakdown</h1>
        <p class="page-subtitle">View members who have paid and track payment frequencies (months/year).</p>
        
        <div style="display:flex;gap:12px;align-items:center;margin-bottom:24px;">
            <label style="font-weight:700;color:#1f2937;">Select Year:</label>
            <select id="contributionYearSelect" class="trustee-select" style="width:200px;" onchange="updateMemberContributions()">
                <option value="2024">2024</option>
                <option value="2025">2025</option>
                <option value="2026" selected>2026</option>
                <option value="2027">2027</option>
            </select>
        </div>
        
        <div class="mdb-panel">
            <div class="mdb-panel-header">
                <span><i class="fas fa-users"></i> Paid Members</span>
            </div>
            <div class="trustee-table-wrapper">
                <table class="member-table">
                    <thead>
                        <tr>
                            <th>Member Name</th>
                            <th>Total Paid</th>
                            <th>Payment Frequency (Months)</th>
                        </tr>
                    </thead>
                    <tbody id="contributionsBody">
                        <tr><td>Maria Santos</td><td>₱5,400</td><td><span class="trustee-badge badge-approved">12 months</span></td></tr>
                        <tr><td>Pedro Garcia</td><td>₱5,400</td><td><span class="trustee-badge badge-approved">12 months</span></td></tr>
                        <tr><td>Juan Cruz</td><td>₱2,700</td><td><span class="trustee-badge badge-pending">6 months</span></td></tr>
                        <tr><td>Ana Reyes</td><td>₱5,400</td><td><span class="trustee-badge badge-approved">12 months</span></td></tr>
                        <tr><td>Liza Mendoza</td><td>₱450</td><td><span class="trustee-badge badge-review">1 month</span></td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function updateMemberContributions() {
    // Simple demo function
    showModal('Updated', 'Member contribution data updated for selected year.', 'success');
}
