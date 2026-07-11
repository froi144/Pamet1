// ── Real API helpers (bridges this legacy UI to the real backend) ──
function memberApiBase() {
    return (window.__PAMET_API_BASE__ || 'http://localhost:4000/api');
}

async function memberApiFetch(path, options) {
    options = options || {};
    const token = localStorage.getItem('pamet_token');
    const headers = options.headers || {};
    if (token) headers['Authorization'] = 'Bearer ' + token;
    if (options.json) {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(options.json);
        delete options.json;
    }
    const res = await fetch(memberApiBase() + path, Object.assign({}, options, { headers }));
    let data = null;
    try { data = await res.json(); } catch (e) { /* no body */ }
    if (!res.ok) throw new Error((data && data.error) || 'Request failed.');
    return data;
}

function memberFormatDateTime(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

const MEMBER_ANNUAL_FEE = 450;

// ── Membership status (5-year renewal cap + 7-day post-expiry grace period) ──
let memberMembershipStatus = null;
const MEMBER_LOCKED_ALLOWED_SECTIONS = ['renewal', 'tracking', 'profile'];

async function memberLoadMembershipStatus() {
    try {
        memberMembershipStatus = await memberApiFetch('/member/membership-status');
    } catch (err) {
        memberMembershipStatus = null;
    }
    memberApplyMembershipStatusUI();
}

function memberApplyMembershipStatusUI() {
    const status = memberMembershipStatus;

    // Lock/unlock sidebar nav items — only Renewal, Application Tracking,
    // and My Profile stay usable once the 7-day grace period has elapsed.
    document.querySelectorAll('.expanded-nav-item[href]').forEach((item) => {
        const section = item.getAttribute('href').substring(1);
        const isRestricted = Boolean(status && status.isLocked && !MEMBER_LOCKED_ALLOWED_SECTIONS.includes(section));
        item.classList.toggle('nav-locked', isRestricted);
    });

    const mainContent = document.querySelector('.main-content');
    let banner = document.getElementById('membershipStatusBanner');
    if (!banner && mainContent) {
        banner = document.createElement('div');
        banner.id = 'membershipStatusBanner';
        mainContent.insertBefore(banner, mainContent.firstChild);
    }
    if (!banner) return;

    if (!status || (!status.isInGracePeriod && !status.isLocked)) {
        banner.innerHTML = '';
        return;
    }

    if (status.isLocked) {
        banner.innerHTML = `
            <div class="membership-lock-banner">
                <i class="fas fa-lock"></i>
                <div>
                    <strong>Your account access is restricted.</strong>
                    <p>Your membership expired on ${memberFormatDateTime(status.validUntil)} and the 7-day grace period has ended. Renew now to regain full access — only Membership Renewal, Application Tracking, and My Profile remain available until then.</p>
                </div>
            </div>`;
    } else {
        const daysLeft = 7 + status.daysUntilExpiry;
        banner.innerHTML = `
            <div class="membership-grace-banner">
                <i class="fas fa-triangle-exclamation"></i>
                <div>
                    <strong>Your membership expired on ${memberFormatDateTime(status.validUntil)}.</strong>
                    <p>You have <strong>${daysLeft} day${daysLeft === 1 ? '' : 's'}</strong> left before your account access is restricted to Membership Renewal, Application Tracking, and My Profile only. You also can't register for CPD activities or events during this time. Renew now to stay active.</p>
                </div>
            </div>`;
    }
}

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

// ── Shared Yes/No Confirmation Modal ──
function showConfirmModal(message, confirmLabel, onConfirm) {
    let el = document.getElementById('sharedConfirmModal');
    if (!el) {
        el = document.createElement('div');
        el.id = 'sharedConfirmModal';
        el.innerHTML = `
            <div class="sim-box">
                <div class="sim-icon warning"><i class="fas fa-question-circle"></i></div>
                <div class="sim-title">Please Confirm</div>
                <div class="sim-message" id="scmMessage"></div>
                <div style="display:flex;gap:12px;justify-content:center;">
                    <button class="action-button secondary-action" onclick="closeConfirmModal()"><i class="fas fa-times"></i> Cancel</button>
                    <button class="sim-ok-btn" id="scmConfirmBtn"></button>
                </div>
            </div>`;
        document.body.appendChild(el);
        el.addEventListener('click', function (e) { if (e.target === el) closeConfirmModal(); });
    }
    el.querySelector('#scmMessage').textContent = message;
    const oldBtn = el.querySelector('#scmConfirmBtn');
    oldBtn.textContent = confirmLabel;
    const newBtn = oldBtn.cloneNode(true);
    oldBtn.parentNode.replaceChild(newBtn, oldBtn);
    newBtn.addEventListener('click', () => { closeConfirmModal(); onConfirm(); });
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
}
function closeConfirmModal() {
    const el = document.getElementById('sharedConfirmModal');
    if (el) { el.classList.remove('open'); document.body.style.overflow = 'auto'; }
}

// ── Past Events / Announcements Modal ──
function openPastModal(img, badge, title, date, location, desc) {
    // Always remove old modal to ensure clean state
    const old = document.getElementById('pastModal');
    if (old) old.remove();

    const el = document.createElement('div');
    el.id = 'pastModal';
    el.innerHTML = `
        <div class="past-modal-box">
            <div class="past-modal-img-col">
                <img class="past-modal-img" src="${img}" alt="${title}">
            </div>
            <div class="past-modal-body">
                <button class="past-modal-close-btn" onclick="closePastModal()">
                    <i class="fas fa-times"></i>
                </button>
                <span class="past-modal-badge">${badge}</span>
                <h2 class="past-modal-title">${title}</h2>
                <div class="past-modal-meta">
                    <span><i class="fas fa-calendar-alt"></i><span>${date}</span></span>
                    <span><i class="fas fa-map-marker-alt"></i><span>${location}</span></span>
                    <span><i class="fas fa-users"></i><span>PAMET CAVITE CHAPTER</span></span>
                </div>
                <p class="past-modal-desc">${desc}</p>
                <div class="past-modal-actions">
                    <button class="past-modal-close-action" onclick="closePastModal()">
                        <i class="fas fa-times"></i> Close
                    </button>
                </div>
            </div>
        </div>`;
    document.body.appendChild(el);
    el.addEventListener('click', function(e){ if(e.target===el) closePastModal(); });
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
}
function closePastModal() {
    const el = document.getElementById('pastModal');
    if (el) { el.classList.remove('open'); document.body.style.overflow = 'auto'; }
}

// Member Login Handler
function handleMemberLogin(event) {
    event.preventDefault();
    const username = document.getElementById('username').value;
    
    localStorage.setItem('memberName', username);
    localStorage.setItem('memberLoggedIn', 'true');
    
    window.location.href = 'member-dashboard.html';
}

// Check if member is logged in
function checkMemberAuth() {
    const isLoggedIn = localStorage.getItem('memberLoggedIn');
    if (!isLoggedIn && window.location.pathname.includes('member-dashboard')) {
        window.location.href = 'member-login.html';
    }
}

// Initialize member dashboard
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('member-dashboard')) {
        checkMemberAuth();
        initializeMemberDashboard();
    }
    
    // Add ripple effects to all interactive elements
    setTimeout(addRippleEffects, 100);
});

async function initializeMemberDashboard() {
    const memberName = localStorage.getItem('memberName') || 'Member';
    
    // Set only the inner name spans — do NOT touch .mpb-name itself
    const n1 = document.getElementById('memberNameDisplay');
    const n2 = document.getElementById('memberNameDisplay2');
    if (n1) n1.textContent = memberName;
    if (n2) n2.textContent = memberName;

    // Profile dropdown — open on hover, close with delay when mouse leaves
    const dropdown = document.querySelector('.member-profile-dropdown');
    if (dropdown) {
        let closeTimer = null;
        dropdown.addEventListener('mouseenter', () => {
            clearTimeout(closeTimer);
            dropdown.classList.add('pdm-open');
        });
        dropdown.addEventListener('mouseleave', () => {
            closeTimer = setTimeout(() => {
                dropdown.classList.remove('pdm-open');
            }, 300);
        });
    }
    
    const navItems = document.querySelectorAll('.expanded-nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
            
            const href = this.getAttribute('href');
            loadMemberSection(href.substring(1));
        });
    });

    // Fetch membership status BEFORE the first section renders so a
    // fully-locked member lands on Renewal instead of Dashboard.
    await memberLoadMembershipStatus();
    loadMemberSection('dashboard');
}

function loadMemberSection(section) {
    if (memberMembershipStatus && memberMembershipStatus.isLocked && !MEMBER_LOCKED_ALLOWED_SECTIONS.includes(section)) {
        section = 'renewal';
        document.querySelectorAll('.expanded-nav-item').forEach((n) => n.classList.remove('active'));
        const renewalLink = document.querySelector('.expanded-nav-item[href="#renewal"]');
        if (renewalLink) renewalLink.classList.add('active');
        if (typeof showModal === 'function') {
            showModal('Account Restricted', 'Your membership has been expired for more than 7 days. Renew now to regain access to this feature.', 'warning');
        }
    }

    const contentArea = document.getElementById('memberContent');

    switch(section) {
        case 'dashboard':
            contentArea.innerHTML = getMemberDashboard();
            setTimeout(memberLoadDashboardAnnouncements, 0);
            setTimeout(memberLoadDashboardEvents, 0);
            break;
        case 'renewal':
            contentArea.innerHTML = getMembershipRenewal();
            break;
        case 'tracking':
            contentArea.innerHTML = getApplicationTracking();
            break;
        case 'payment-history':
            contentArea.innerHTML = getPaymentHistory();
            break;
        case 'cpd-activities':
            contentArea.innerHTML = getCPDActivities();
            break;
        case 'cpd-units':
            contentArea.innerHTML = getMyCPDUnits();
            break;
        case 'cpd-history':
            contentArea.innerHTML = getCPDHistory();
            break;
        case 'announcements':
            contentArea.innerHTML = getAnnouncements();
            break;
        case 'events':
            contentArea.innerHTML = getEvents();
            break;
        case 'international':
            contentArea.innerHTML = getInternationalEvents();
            break;
        case 'chatroom':
            contentArea.innerHTML = getChatroom();
            break;
        case 'messages':
            contentArea.innerHTML = getMessages();
            break;
        case 'profile':
            contentArea.innerHTML = getProfile();
            break;
        default:
            contentArea.innerHTML = getMemberDashboard();
    }
    
    // Re-add ripple effects to newly created elements
    setTimeout(addRippleEffects, 50);
}

function getMemberDashboard() {
    const memberName = localStorage.getItem('memberName') || 'Member';
    return `
        <!-- STAT CARDS ROW -->
        <div class="mdb-stats-row">
            <div class="mdb-stat-card">
                <div class="mdb-stat-icon" style="background:#ecfdf5;color:#0c4206;">
                    <i class="fas fa-check-circle"></i>
                </div>
                <div class="mdb-stat-body">
                    <div class="mdb-stat-value" style="color:#0c4206;">Active</div>
                    <div class="mdb-stat-label">Membership Status</div>
                    <span class="mdb-stat-sub" style="background:#ecfdf5;color:#0c4206;">Valid until Dec 31, 2026</span>
                </div>
            </div>
            <div class="mdb-stat-card">
                <div class="mdb-stat-icon" style="background:#fef3c7;color:#d97706;">
                    <i class="fas fa-award"></i>
                </div>
                <div class="mdb-stat-body">
                    <div class="mdb-stat-value">24.5</div>
                    <div class="mdb-stat-label">CPD Units Earned</div>
                    <span class="mdb-stat-sub" style="background:#fef3c7;color:#d97706;">45 Units Required</span>
                </div>
            </div>
            <div class="mdb-stat-card">
                <div class="mdb-stat-icon" style="background:#dbeafe;color:#2563eb;">
                    <i class="fas fa-calendar-check"></i>
                </div>
                <div class="mdb-stat-body">
                    <div class="mdb-stat-value">3</div>
                    <div class="mdb-stat-label">Upcoming Events</div>
                    <a href="#events" class="mdb-stat-link"
                       onclick="document.querySelectorAll('.expanded-nav-item').forEach(n=>n.classList.remove('active'));
                                document.querySelector('[href=\'#events\']').classList.add('active');
                                loadMemberSection('events');">
                        View all events <i class="fas fa-arrow-right"></i>
                    </a>
                </div>
            </div>
        </div>

        <!-- MIDDLE ROW: Announcements | CPD Progress -->
        <div class="mdb-middle-row">

            <!-- Recent Announcements -->
            <div class="mdb-panel mdb-announcements" id="mdbAnnouncementsPanel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-bullhorn"></i> Recent Announcements</span>
                    <a href="#announcements" class="mdb-view-all"
                       onclick="document.querySelectorAll('.expanded-nav-item').forEach(n=>n.classList.remove('active'));
                                document.querySelector('[href=\'#announcements\']').classList.add('active');
                                loadMemberSection('announcements');">
                        View all <i class="fas fa-arrow-right"></i>
                    </a>
                </div>
                <div id="mdbAnnouncementsItems" style="color:#6b7280;padding:16px;text-align:center;">Loading announcements…</div>
            </div>

            <!-- CPD Progress -->
            <div class="mdb-panel mdb-cpd">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-chart-line"></i> CPD Progress</span>
                    <a href="#cpd-units" class="mdb-view-all"
                       onclick="document.querySelectorAll('.expanded-nav-item').forEach(n=>n.classList.remove('active'));
                                document.querySelector('[href=\'#cpd-units\']').classList.add('active');
                                loadMemberSection('cpd-units');">
                        View CPD Record <i class="fas fa-arrow-right"></i>
                    </a>
                </div>
                <div class="mdb-cpd-fraction">24.5 / 45 Units</div>
                <div class="mdb-cpd-bar-wrap">
                    <div class="mdb-cpd-bar-fill" style="width:54%;"></div>
                </div>
                <div class="mdb-cpd-pct">54%</div>
                <p class="mdb-cpd-note">You need 20.5 more units to meet the annual CPD requirement.</p>
                <div class="mdb-cpd-req-box">
                    <i class="fas fa-award"></i>
                    <div>
                        <div style="font-weight:700;font-size:14px;color:#1f2937;">Annual CPD Requirement: 45 Units</div>
                        <div style="font-size:12px;color:#6b7280;">Deadline: December 31, 2026</div>
                    </div>
                </div>
                <button class="mdb-cpd-btn"
                        onclick="document.querySelectorAll('.expanded-nav-item').forEach(n=>n.classList.remove('active'));
                                 document.querySelector('[href=\'#cpd-activities\']').classList.add('active');
                                 loadMemberSection('cpd-activities');">
                    <i class="fas fa-plus"></i> Register for CPD
                </button>
            </div>
        </div>

        <!-- BOTTOM ROW: Upcoming Events | Membership Information -->
        <div class="mdb-bottom-row">

            <!-- Upcoming Events -->
            <div class="mdb-panel mdb-events">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-calendar-alt"></i> Upcoming Events</span>
                    <a href="#events" class="mdb-view-all"
                       onclick="document.querySelectorAll('.expanded-nav-item').forEach(n=>n.classList.remove('active'));
                                document.querySelector('[href=\'#events\']').classList.add('active');
                                loadMemberSection('events');">
                        View all <i class="fas fa-arrow-right"></i>
                    </a>
                </div>
                <div id="mdbEventsItems" style="color:#6b7280;padding:16px;text-align:center;">Loading events…</div>
            </div>

            <!-- Membership Information -->
            <div class="mdb-panel mdb-meminfo">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-id-badge"></i> Membership Information</span>
                </div>
                <div class="mdb-meminfo-row"><span>Member ID</span><span class="mdb-meminfo-val">PAMET-CAV-2023-01567</span></div>
                <div class="mdb-meminfo-row"><span>Membership Type</span><span class="mdb-meminfo-val">Regular Member</span></div>
                <div class="mdb-meminfo-row"><span>Chapter</span><span class="mdb-meminfo-val">PAMET Cavite Chapter</span></div>
                <div class="mdb-meminfo-row"><span>Date Joined</span><span class="mdb-meminfo-val">March 15, 2023</span></div>
                <div class="mdb-meminfo-row"><span>Membership Status</span>
                    <span class="trustee-badge badge-approved" style="font-size:11px;">Active</span>
                </div>
            </div>
        </div>
    `;
}

async function memberLoadAnnouncements() {
    const grid = document.getElementById('memberAnnouncementsGrid');
    try {
        const anns = await memberApiFetch('/member/announcements');
        if (!grid) return;
        if (!anns.length) {
            grid.innerHTML = '<p style="color:#6b7280;">No announcements posted yet.</p>';
            return;
        }
        grid.innerHTML = anns.map(renderMemberAnnouncementCard).join('');
        resolveMemberSignedImages(grid);
    } catch (err) {
        if (grid) grid.innerHTML = '<p style="color:#dc2626;">Failed to load announcements.</p>';
    }
}

function renderMemberAnnouncementCard(a) {
    const imgTag = a.image_path
        ? '<img data-signed-path="' + a.image_path + '" alt="' + a.title.replace(/"/g, '') + '" class="modern-event-image">'
        : '<img src="Logo/logo.jpg" alt="PAMET Logo" class="modern-event-image" style="object-fit:contain;background:#f9fafb;padding:20px;">';
    const desc = (a.body || '').replace(/'/g, "\\'");
    return `
        <article class="modern-event-card" onclick="openMemberEventModal('${a.image_path || 'Logo/logo.jpg'}', '${a.title.replace(/'/g, "\\'")}', '${memberFormatDateTime(a.publish_date)}', '${a.category || 'PAMET'}', '${desc}')">
            <div class="modern-event-image-wrapper">
                ${imgTag}
                <div class="modern-event-logo"><img src="Logo/logo.jpg" alt="PAMET Logo"></div>
            </div>
            <div class="modern-event-content">
                <div class="modern-event-hosted">
                    <i class="fas fa-users"></i>
                    <span>HOSTED BY:</span>
                    <span>PAMET CAVITE CHAPTER</span>
                </div>
                <h3>${a.title}</h3>
                <p class="modern-event-description">${a.body}</p>
                <div class="modern-event-date"><i class="fas fa-calendar-alt"></i><span>${memberFormatDateTime(a.publish_date)}</span></div>
                <div class="modern-event-location"><i class="fas fa-tag"></i><span>${a.category || 'General Announcement'}</span></div>
                <a href="#" class="modern-event-view-btn" onclick="event.stopPropagation();">View Details <i class="fas fa-arrow-right"></i></a>
            </div>
        </article>`;
}

async function memberLoadEvents() {
    const grid = document.getElementById('memberEventsGrid');
    try {
        const events = await memberApiFetch('/member/events');
        if (!grid) return;
        if (!events.length) {
            grid.innerHTML = '<p style="color:#6b7280;">No upcoming events posted yet.</p>';
            return;
        }
        grid.innerHTML = events.map((ev) => renderMemberEventCard(ev, false)).join('');
        resolveMemberSignedImages(grid);
    } catch (err) {
        if (grid) grid.innerHTML = '<p style="color:#dc2626;">Failed to load events.</p>';
    }
}

async function memberLoadPastEvents() {
    const grid = document.getElementById('memberPastEventsGrid');
    try {
        const events = await memberApiFetch('/member/events?scope=past');
        if (!grid) return;
        if (!events.length) {
            grid.innerHTML = '<p style="color:#6b7280;">No past events yet.</p>';
            return;
        }
        grid.innerHTML = events.map((ev) => renderMemberEventCard(ev, true)).join('');
        resolveMemberSignedImages(grid);
    } catch (err) {
        if (grid) grid.innerHTML = '<p style="color:#dc2626;">Failed to load past events.</p>';
    }
}

function renderMemberEventCard(ev, isPast) {
    const imgStyle = isPast ? ' style="filter:grayscale(40%);"' : '';
    const imgTag = ev.image_path
        ? '<img data-signed-path="' + ev.image_path + '" alt="' + ev.title.replace(/"/g, '') + '" class="modern-event-image"' + imgStyle + '>'
        : '<img src="Logo/logo.jpg" alt="PAMET Logo" class="modern-event-image" style="object-fit:contain;background:#f9fafb;padding:20px;' + (isPast ? 'filter:grayscale(40%);' : '') + '">';
    const desc = (ev.description || '').replace(/'/g, "\\'");
    const pastBadge = isPast ? '<span style="position:absolute;top:12px;left:12px;background:#6b7280;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:20px;">CONCLUDED</span>' : '';

    let actionArea = '';
    if (!isPast) {
        let volunteerBtn;
        if (ev.isRegistered) {
            volunteerBtn = '<button class="modern-event-view-btn" style="background:#e5e7eb;color:#4b5563;cursor:default;" onclick="event.stopPropagation();"><i class="fas fa-check"></i> Already Registered</button>';
        } else if (memberMembershipStatus && memberMembershipStatus.isExpired) {
            volunteerBtn = '<button class="modern-event-view-btn" style="background:#fee2e2;color:#991b1b;cursor:not-allowed;" onclick="event.stopPropagation();" disabled title="Renew your membership to register"><i class="fas fa-lock"></i> Membership Expired</button>';
        } else {
            volunteerBtn = '<button class="modern-event-view-btn" onclick="event.stopPropagation(); memberVolunteerForEvent(\'' + ev.id + '\', this);"><i class="fas fa-hand-holding-heart"></i> Volunteer</button>';
        }
        actionArea = (ev.volunteers_needed ? '<div class="modern-event-location"><i class="fas fa-users"></i><span>' + ev.volunteers_needed + ' Volunteers Needed</span></div>' : '') + volunteerBtn;
    }

    return `
        <article class="modern-event-card" ${isPast ? 'style="opacity:0.75;cursor:pointer;"' : ''} onclick="openMemberEventModal('${ev.image_path || 'Logo/logo.jpg'}', '${ev.title.replace(/'/g, "\\'")}', '${memberFormatDateTime(ev.event_date)}', '${ev.location.replace(/'/g, "\\'")}', '${desc}')">
            <div class="modern-event-image-wrapper">
                ${imgTag}
                <div class="modern-event-logo"><img src="Logo/logo.jpg" alt="PAMET Logo"></div>
                ${pastBadge}
            </div>
            <div class="modern-event-content">
                <div class="modern-event-hosted">
                    <i class="fas fa-users"></i>
                    <span>HOSTED BY:</span>
                    <span>PAMET CAVITE CHAPTER</span>
                </div>
                <h3>${ev.title}</h3>
                <p class="modern-event-description">${ev.description || ''}</p>
                <div class="modern-event-date"><i class="fas fa-calendar-alt"></i><span>${memberFormatDateTime(ev.event_date)}</span></div>
                <div class="modern-event-location"><i class="fas fa-map-marker-alt"></i><span>${ev.location}</span></div>
                ${actionArea}
            </div>
        </article>`;
}

async function memberVolunteerForEvent(eventId, btn) {
    try {
        await memberApiFetch('/member/events/' + eventId + '/volunteer', { method: 'POST' });
        showModal('Volunteer Signup', 'You have successfully signed up to volunteer for this event.', 'success');
        if (btn) {
            btn.outerHTML = '<button class="modern-event-view-btn" style="background:#e5e7eb;color:#4b5563;cursor:default;" onclick="event.stopPropagation();"><i class="fas fa-check"></i> Already Registered</button>';
        }
    } catch (err) {
        showModal('Error', err.message || 'Failed to sign up for this event.', 'error');
    }
}

async function resolveMemberSignedImages(container) {
    if (!container) return;
    const imgs = container.querySelectorAll('img[data-signed-path]');
    for (const img of imgs) {
        const path = img.getAttribute('data-signed-path');
        try {
            const res = await fetch(memberApiBase() + '/public/documents/signed-url?path=' + encodeURIComponent(path));
            const data = await res.json();
            if (res.ok) img.src = data.url;
        } catch (e) { /* leave broken silently */ }
    }
}

function getAnnouncements() {
    setTimeout(memberLoadAnnouncements, 0);
    return `
        <h1 class="page-title">Announcements</h1>
        <p class="page-subtitle">Stay informed with the latest news, updates, and important notices from PAMET and the Medical Technology community.</p>
        
        <section class="modern-events-grid" id="memberAnnouncementsGrid">
            <p style="color:#6b7280;">Loading announcements…</p>
        </section>
    `;
}

function getEvents() {
    setTimeout(memberLoadEvents, 0);
    setTimeout(memberLoadPastEvents, 0);
    return `
        <h1 class="page-title">Upcoming Events</h1>
        <p class="page-subtitle">View and register for upcoming PAMET events and activities organized by the Cavite Chapter.</p>
        
        <section class="modern-events-grid" id="memberEventsGrid">
            <p style="color:#6b7280;">Loading events…</p>
        </section>

        <h2 style="font-size:18px;font-weight:700;color:#1f2937;margin:30px 0 16px;">
            <i class="fas fa-history" style="color:#6b7280;margin-right:8px;"></i>Past Events
        </h2>

        <section class="modern-events-grid" id="memberPastEventsGrid">
            <p style="color:#6b7280;">Loading past events…</p>
        </section>
    `;
}

function getInternationalEvents() {
    return `
        <h1 class="page-title">International Events</h1>
        <p class="page-subtitle">International opportunities and laboratory science engagements connecting Filipino medical technologists to the global community.</p>
        
        <section class="modern-events-grid">
            <article class="modern-event-card" onclick="openMemberEventModal('International Events/accls-2026.jpg', 'ACCLS 2026', 'July 29-31, 2026', 'The Waterfront Hotel (Kuching, Sarawak, Malaysia)', 'International laboratory science collaborations bring together regional expertise, innovation exchange, and professional development opportunities.')">
                <div class="modern-event-image-wrapper">
                    <img src="International Events/accls-2026.jpg" alt="ACCLS 2026" class="modern-event-image">
                    <div class="modern-event-logo">
                        <img src="Logo/logo.jpg" alt="PAMET Logo">
                    </div>
                </div>
                <div class="modern-event-content">
                    <div class="modern-event-hosted">
                        <i class="fas fa-users"></i>
                        <span>HOSTED BY:</span>
                        <span>PAMET CAVITE CHAPTER</span>
                    </div>
                    <h3>ACCLS 2026</h3>
                    <p class="modern-event-description">International laboratory science collaborations bring together regional expertise, innovation exchange, and professional development opportunities.</p>
                    <div class="modern-event-date">
                        <i class="fas fa-calendar-alt"></i>
                        <span>July 29-31, 2026</span>
                    </div>
                    <div class="modern-event-location">
                        <i class="fas fa-map-marker-alt"></i>
                        <span>The Waterfront Hotel (Kuching, Sarawak, Malaysia)</span>
                    </div>
                    <a href="#" class="modern-event-view-btn" onclick="event.stopPropagation(); openMemberEventModal('International Events/accls-2026.jpg', 'ACCLS 2026', 'July 29-31, 2026', 'The Waterfront Hotel (Kuching, Sarawak, Malaysia)', 'International laboratory science collaborations bring together regional expertise, innovation exchange, and professional development opportunities.'); return false;">
                        View Details <i class="fas fa-arrow-right"></i>
                    </a>
                </div>
            </article>
            
            <article class="modern-event-card" onclick="openMemberEventModal('International Events/ifbls-2026.jpg', 'IFBLS 2026', 'September 23-27, 2026', 'Makuhari Messe, Chiba JAPAN', 'A global professional forum that supports standards, advocacy, and continuing education for laboratory medicine professionals.')">
                <div class="modern-event-image-wrapper">
                    <img src="International Events/ifbls-2026.jpg" alt="IFBLS 2026" class="modern-event-image">
                    <div class="modern-event-logo">
                        <img src="Logo/logo.jpg" alt="PAMET Logo">
                    </div>
                </div>
                <div class="modern-event-content">
                    <div class="modern-event-hosted">
                        <i class="fas fa-users"></i>
                        <span>HOSTED BY:</span>
                        <span>PAMET CAVITE CHAPTER</span>
                    </div>
                    <h3>IFBLS 2026</h3>
                    <p class="modern-event-description">A global professional forum that supports standards, advocacy, and continuing education for laboratory medicine professionals.</p>
                    <div class="modern-event-date">
                        <i class="fas fa-calendar-alt"></i>
                        <span>September 23-27, 2026</span>
                    </div>
                    <div class="modern-event-location">
                        <i class="fas fa-map-marker-alt"></i>
                        <span>Makuhari Messe, Chiba JAPAN</span>
                    </div>
                    <a href="#" class="modern-event-view-btn" onclick="event.stopPropagation(); openMemberEventModal('International Events/ifbls-2026.jpg', 'IFBLS 2026', 'September 23-27, 2026', 'Makuhari Messe, Chiba JAPAN', 'A global professional forum that supports standards, advocacy, and continuing education for laboratory medicine professionals.'); return false;">
                        View Details <i class="fas fa-arrow-right"></i>
                    </a>
                </div>
            </article>
            
            <article class="modern-event-card" onclick="openMemberEventModal('International Events/ifcc-2026.jpg', 'IFCC 2026', 'October 25-29, 2026', 'New Delhi, India', 'Scientific sessions and networking opportunities highlight advances in diagnostics, quality systems, and clinical laboratory practice.')">
                <div class="modern-event-image-wrapper">
                    <img src="International Events/ifcc-2026.jpg" alt="IFCC 2026" class="modern-event-image">
                    <div class="modern-event-logo">
                        <img src="Logo/logo.jpg" alt="PAMET Logo">
                    </div>
                </div>
                <div class="modern-event-content">
                    <div class="modern-event-hosted">
                        <i class="fas fa-users"></i>
                        <span>HOSTED BY:</span>
                        <span>PAMET CAVITE CHAPTER</span>
                    </div>
                    <h3>IFCC 2026</h3>
                    <p class="modern-event-description">Scientific sessions and networking opportunities highlight advances in diagnostics, quality systems, and clinical laboratory practice.</p>
                    <div class="modern-event-date">
                        <i class="fas fa-calendar-alt"></i>
                        <span>October 25-29, 2026</span>
                    </div>
                    <div class="modern-event-location">
                        <i class="fas fa-map-marker-alt"></i>
                        <span>New Delhi, India</span>
                    </div>
                    <a href="#" class="modern-event-view-btn" onclick="event.stopPropagation(); openMemberEventModal('International Events/ifcc-2026.jpg', 'IFCC 2026', 'October 25-29, 2026', 'New Delhi, India', 'Scientific sessions and networking opportunities highlight advances in diagnostics, quality systems, and clinical laboratory practice.'); return false;">
                        View Details <i class="fas fa-arrow-right"></i>
                    </a>
                </div>
            </article>
        </section>
        
        <h2 style="font-size:18px;font-weight:700;color:#1f2937;margin:30px 0 16px;">
            <i class="fas fa-history" style="color:#6b7280;margin-right:8px;"></i>Past International Events
        </h2>

        <section class="modern-events-grid">
            <article class="modern-event-card" style="opacity:0.75;cursor:pointer;" onclick="openPastModal('International Events/accls-2026.jpg','CONCLUDED','ACCLS 2025','July 30-31, 2025','Singapore','The 2025 ACCLS congress brought together laboratory science professionals from across Asia for knowledge exchange and collaboration.')">
                <div class="modern-event-image-wrapper" style="height:180px;background:#d1d5db;position:relative;overflow:hidden;">
                    <img src="International Events/accls-2026.jpg" alt="Past Event" class="modern-event-image" style="filter:grayscale(40%);">
                    <div class="modern-event-logo"><img src="Logo/logo.jpg" alt="PAMET Logo"></div>
                    <span style="position:absolute;top:12px;left:12px;background:#6b7280;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:20px;">CONCLUDED</span>
                </div>
                <div class="modern-event-content"><h3>ACCLS 2025</h3>
                    <p class="modern-event-description">The 2025 ACCLS congress brought together laboratory science professionals from across Asia for knowledge exchange and collaboration.</p>
                    <div class="modern-event-date"><i class="fas fa-calendar-alt"></i><span>July 30-31, 2025</span></div>
                    <div class="modern-event-location"><i class="fas fa-map-marker-alt"></i><span>Singapore</span></div>
                </div>
            </article>

            <article class="modern-event-card" style="opacity:0.75;cursor:pointer;" onclick="openPastModal('International Events/ifbls-2026.jpg','CONCLUDED','IFBLS 2025','September 23-27, 2025','Seoul, South Korea','A global professional forum supporting standards, advocacy, and continuing education for laboratory medicine professionals worldwide.')">
                <div class="modern-event-image-wrapper" style="height:180px;background:#d1d5db;position:relative;overflow:hidden;">
                    <img src="International Events/ifbls-2026.jpg" alt="Past Event" class="modern-event-image" style="filter:grayscale(40%);">
                    <div class="modern-event-logo"><img src="Logo/logo.jpg" alt="PAMET Logo"></div>
                    <span style="position:absolute;top:12px;left:12px;background:#6b7280;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:20px;">CONCLUDED</span>
                </div>
                <div class="modern-event-content"><h3>IFBLS 2025</h3>
                    <p class="modern-event-description">A global professional forum supporting standards, advocacy, and continuing education for laboratory medicine professionals worldwide.</p>
                    <div class="modern-event-date"><i class="fas fa-calendar-alt"></i><span>September 23-27, 2025</span></div>
                    <div class="modern-event-location"><i class="fas fa-map-marker-alt"></i><span>Seoul, South Korea</span></div>
                </div>
            </article>

            <article class="modern-event-card" style="opacity:0.75;cursor:pointer;" onclick="openPastModal('International Events/ifcc-2026.jpg','CONCLUDED','IFCC 2025','October 25-29, 2025','Bangkok, Thailand','Scientific sessions and networking opportunities highlighting advances in diagnostics, quality systems, and clinical laboratory practice.')">
                <div class="modern-event-image-wrapper" style="height:180px;background:#d1d5db;position:relative;overflow:hidden;">
                    <img src="International Events/ifcc-2026.jpg" alt="Past Event" class="modern-event-image" style="filter:grayscale(40%);">
                    <div class="modern-event-logo"><img src="Logo/logo.jpg" alt="PAMET Logo"></div>
                    <span style="position:absolute;top:12px;left:12px;background:#6b7280;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:20px;">CONCLUDED</span>
                </div>
                <div class="modern-event-content"><h3>IFCC 2025</h3>
                    <p class="modern-event-description">Scientific sessions and networking opportunities highlighting advances in diagnostics, quality systems, and clinical laboratory practice.</p>
                    <div class="modern-event-date"><i class="fas fa-calendar-alt"></i><span>October 25-29, 2025</span></div>
                    <div class="modern-event-location"><i class="fas fa-map-marker-alt"></i><span>Bangkok, Thailand</span></div>
                </div>
            </article>
        </section>
    `;
}

// Member Event Modal Functions

// Local, public/ served asset folders (checked out of the repo). Anything
// else is treated as a private Supabase Storage path that must be resolved
// to a short-lived signed URL before it can be displayed.
function memberIsLocalAsset(path) {
    return !path || /^(Logo|International Events|Headlines|Events|EMILIO|content|Calendar of Activities|Professional Spotlight)\//.test(path) || /^https?:\/\//.test(path);
}

function openMemberEventModal(image, title, date, location, summary) {
    if (!document.getElementById('memberEventModal')) {
        createMemberEventModal();
    }

    const img = document.getElementById('memberEventImage');
    img.src = 'Logo/logo.jpg';
    img.style.objectFit = 'contain';
    img.style.background = '#f9fafb';

    if (memberIsLocalAsset(image)) {
        img.src = image;
        if (!/Logo\//.test(image)) { img.style.objectFit = 'cover'; img.style.background = ''; }
    } else {
        memberApiFetch('/public/documents/signed-url?path=' + encodeURIComponent(image))
            .then((r) => { img.src = r.url; img.style.objectFit = 'cover'; img.style.background = ''; })
            .catch(() => { /* keep the logo placeholder on failure */ });
    }

    document.getElementById('memberEventTitle').textContent = title;
    document.getElementById('memberEventDate').textContent = date;
    document.getElementById('memberEventLocation').textContent = location;
    document.getElementById('memberEventSummary').textContent = summary;
    
    document.getElementById('memberEventModal').dataset.eventTitle = title;
    document.getElementById('memberEventModal').dataset.eventDate = date;
    
    document.getElementById('memberEventModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeMemberEventModal() {
    document.getElementById('memberEventModal').style.display = 'none';
    document.body.style.overflow = 'auto';
}

function registerForEvent() {
    const modal = document.getElementById('memberEventModal');
    const eventTitle = modal.dataset.eventTitle;
    const eventDate = modal.dataset.eventDate;
    
    alert('Registration submitted successfully!\\n\\nEvent: ' + eventTitle + '\\nDate: ' + eventDate + '\\n\\nYou will receive a confirmation email shortly.');
    
    closeMemberEventModal();
}

function createMemberEventModal() {
    const modalHTML = `
        <div id="memberEventModal" class="modal" onclick="if(event.target === this) closeMemberEventModal()">
            <div class="modal-content">
                <button class="modal-close" onclick="closeMemberEventModal()">
                    <i class="fas fa-times"></i>
                </button>
                
                <div class="modal-body">
                    <div class="modal-image-section">
                        <img id="memberEventImage" src="" alt="Event" class="modal-image">
                    </div>
                    
                    <div class="modal-details-section">
                        <h2 id="memberEventTitle" class="modal-title"></h2>
                        
                        <div class="modal-meta">
                            <div class="modal-meta-item">
                                <i class="fas fa-calendar-alt"></i>
                                <span id="memberEventDate"></span>
                            </div>
                            <div class="modal-meta-item">
                                <i class="fas fa-map-marker-alt"></i>
                                <span id="memberEventLocation"></span>
                            </div>
                            <div class="modal-meta-item">
                                <i class="fas fa-users"></i>
                                <span>PAMET CAVITE CHAPTER</span>
                            </div>
                        </div>
                        
                        <p id="memberEventSummary" class="modal-summary"></p>
                        
                        <div class="modal-actions">
                            <button class="action-button primary-action" onclick="registerForEvent()">
                                <i class="fas fa-user-plus"></i> Register for This Event
                            </button>
                            <button class="action-button secondary-action" onclick="closeMemberEventModal()">
                                <i class="fas fa-times"></i> Close
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const memberEventModal = document.getElementById('memberEventModal');
        if (memberEventModal && memberEventModal.style.display === 'flex') {
            closeMemberEventModal();
        }
    }
});

function getMembershipRenewal() {
    setTimeout(memberCheckExistingRenewal, 0);
    setTimeout(memberApplyRenewalCapUI, 0);
    return `
        <h1 class="page-title">Membership Renewal</h1>
        <p class="page-subtitle">Submit your renewal documents to keep your PAMET Cavite Chapter membership active.</p>

        <div id="renewalStatusBanner"></div>

        <div class="renewal-container" id="renewalFormWrapper">
            <div class="renewal-layout">
                <div class="renewal-form-card">
                    <div class="renewal-card-header">
                        <div class="renewal-card-icon"><i class="fas fa-sync-alt"></i></div>
                        <div>
                            <h3>Renewal Details</h3>
                            <p>Choose your coverage and upload your proof of payment below.</p>
                        </div>
                    </div>

                    <form class="member-form" id="renewalForm" onsubmit="submitRenewal(event)">

                        <div class="form-group">
                            <label><i class="fas fa-calendar-alt"></i> Membership Duration</label>
                            <div class="select-wrap">
                                <select id="membership-duration-select" onchange="updateRenewalAmount()">
                                    <option value="12" selected>1 Year — ₱450.00</option>
                                    <option value="24">2 Years — ₱900.00</option>
                                    <option value="36">3 Years — ₱1,350.00</option>
                                    <option value="48">4 Years — ₱1,800.00</option>
                                    <option value="60">5 Years — ₱2,250.00</option>
                                </select>
                                <i class="fas fa-chevron-down select-chevron"></i>
                            </div>
                            <p class="renewal-cap-notice" id="renewalCapNotice" style="display:none;"></p>
                        </div>

                        <div class="form-group">
                            <label>Upload Requirements <span class="optional-tag">Optional — PRC License, Valid ID, etc.</span></label>
                            <label class="upload-dropzone" for="renewalRequirementsInput" id="requirementsDropzone">
                                <i class="fas fa-cloud-upload-alt"></i>
                                <span class="upload-dropzone-text" id="requirementsDropzoneText">Click to choose a file</span>
                                <span class="upload-dropzone-hint">PDF, JPG, or PNG</span>
                            </label>
                            <input type="file" id="renewalRequirementsInput" accept=".pdf,.jpg,.jpeg,.png" style="display:none;" onchange="memberShowFileName(this,'requirementsDropzone','requirementsDropzoneText')">
                        </div>

                        <div class="form-group">
                            <label>Upload Proof of Payment <span class="required-tag">Required</span></label>
                            <label class="upload-dropzone" for="renewalProofInput" id="proofDropzone">
                                <i class="fas fa-cloud-upload-alt"></i>
                                <span class="upload-dropzone-text" id="proofDropzoneText">Click to choose a file</span>
                                <span class="upload-dropzone-hint">Clear screenshot or photo of your receipt</span>
                            </label>
                            <input type="file" id="renewalProofInput" accept=".pdf,.jpg,.jpeg,.png" required style="display:none;" onchange="memberShowFileName(this,'proofDropzone','proofDropzoneText')">
                        </div>

                        <button type="submit" class="action-button primary-action renewal-submit-btn" id="renewalSubmitBtn">
                            <i class="fas fa-paper-plane"></i> Submit Renewal
                        </button>
                    </form>
                </div>

                <aside class="renewal-sidebar">
                    <div class="renewal-summary-card">
                        <h4><i class="fas fa-receipt"></i> Order Summary</h4>
                        <div class="renewal-summary-row">
                            <span>Coverage</span>
                            <strong id="renewal-summary-duration">1 Year</strong>
                        </div>
                        <div class="renewal-summary-row total">
                            <span>Total Amount</span>
                            <strong id="renewal-amount">₱450.00</strong>
                        </div>
                    </div>

                    <div class="payment-info-box">
                        <h4><i class="fas fa-university"></i> Payment Information</h4>
                        <div class="payment-info-row"><span>Bank</span><strong>BDO</strong></div>
                        <div class="payment-info-row"><span>Account Name</span><strong>PAMET Cavite Chapter</strong></div>
                        <div class="payment-info-row"><span>Account Number</span><strong>1234-5678-9012</strong></div>
                    </div>

                    <div class="renewal-steps-mini">
                        <h4><i class="fas fa-list-check"></i> What Happens Next</h4>
                        <ol>
                            <li>Submit your renewal form with proof of payment.</li>
                            <li>The Treasurer verifies your payment.</li>
                            <li>Your membership is renewed for the selected coverage.</li>
                        </ol>
                    </div>
                </aside>
            </div>
        </div>
    `;
}

function memberShowFileName(input, dropzoneId, textId) {
    const dropzone = document.getElementById(dropzoneId);
    const text = document.getElementById(textId);
    if (!dropzone || !text) return;
    if (input.files.length) {
        dropzone.classList.add('has-file');
        text.textContent = input.files[0].name;
    } else {
        dropzone.classList.remove('has-file');
        text.textContent = 'Click to choose a file';
    }
}

async function memberCheckExistingRenewal() {
    const banner = document.getElementById('renewalStatusBanner');
    const formWrapper = document.getElementById('renewalFormWrapper');
    if (!banner || !formWrapper) return;

    try {
        const renewals = await memberApiFetch('/member/renewals');
        const active = renewals.find(r => r.status === 'payment_verification' || r.status === 'submitted');

        if (active) {
            banner.innerHTML = `
                <div class="renewal-banner">
                    <i class="fas fa-clock"></i>
                    <div>
                        <strong>Renewal already submitted (${active.renewal_no}).</strong>
                        <p>
                            Your payment is currently being verified by the Treasurer. Check <em>Application Tracking</em> for progress.
                            You can submit a new renewal once this one is completed or rejected.
                        </p>
                    </div>
                </div>`;
            formWrapper.style.display = 'none';
        }
    } catch (err) {
        // Silently ignore — form just stays visible if the check fails.
    }
}

async function submitRenewal(e) {
    e.preventDefault();

    const proofInput = document.getElementById('renewalProofInput');
    if (!proofInput.files.length) {
        showModal('Proof of Payment Required', 'Please upload your proof of payment before submitting.', 'warning');
        return;
    }

    const btn = document.getElementById('renewalSubmitBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting…';

    try {
        const formData = new FormData();
        formData.append('coverageMonths', document.getElementById('membership-duration-select').value);
        formData.append('proofOfPayment', proofInput.files[0]);
        const reqInput = document.getElementById('renewalRequirementsInput');
        if (reqInput.files.length) formData.append('requirements', reqInput.files[0]);

        const renewal = await memberApiFetch('/member/renewals', { method: 'POST', body: formData });

        showModal('Renewal Submitted', `Your renewal (${renewal.renewal_no}) has been submitted successfully!\n\nYou will be notified once your payment has been verified.`, 'success');
        loadMemberSection('renewal');
    } catch (err) {
        showModal('Submission Failed', err.message, 'error');
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Renewal';
    }
}

function updateRenewalAmount() {
    const select = document.getElementById('membership-duration-select');
    const amountSpan = document.getElementById('renewal-amount');
    const durationSpan = document.getElementById('renewal-summary-duration');
    if (select && amountSpan) {
        const years = parseInt(select.value, 10) / 12;
        const amount = MEMBER_ANNUAL_FEE * years;
        amountSpan.textContent = '₱' + amount.toLocaleString(undefined, { minimumFractionDigits: 2 });
        if (durationSpan) durationSpan.textContent = years + (years === 1 ? ' Year' : ' Years');
    }
}

/**
 * Disables duration options that would push the member's banked coverage
 * past the 5-year cap (server-side is the real enforcement — this is just
 * matching guidance so they don't hit the error after filling out the form).
 */
function memberApplyRenewalCapUI() {
    const select = document.getElementById('membership-duration-select');
    const capNotice = document.getElementById('renewalCapNotice');
    if (!select || !memberMembershipStatus) return;

    const maxAdditional = memberMembershipStatus.maxAdditionalMonths;
    let firstEnabledValue = null;
    Array.from(select.options).forEach((opt) => {
        const months = parseInt(opt.value, 10);
        const disabled = months > maxAdditional;
        opt.disabled = disabled;
        if (!disabled && firstEnabledValue === null) firstEnabledValue = opt.value;
    });
    if (firstEnabledValue !== null && parseInt(select.value, 10) > maxAdditional) {
        select.value = firstEnabledValue;
    }

    const submitBtn = document.getElementById('renewalSubmitBtn');
    if (maxAdditional === 0) {
        select.disabled = true;
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-lock"></i> Coverage Cap Reached';
        }
    } else if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Renewal';
    }

    if (capNotice) {
        if (maxAdditional === 0) {
            capNotice.innerHTML = '<i class="fas fa-circle-info"></i> You already have the maximum 5 years of coverage banked (valid until ' + memberFormatDateTime(memberMembershipStatus.validUntil) + '). You can renew again once your remaining coverage drops below 5 years.';
            capNotice.style.display = '';
        } else if (memberMembershipStatus.bankedMonths > 0) {
            const bankedYears = (memberMembershipStatus.bankedMonths / 12).toFixed(1).replace(/\.0$/, '');
            const maxYears = maxAdditional / 12;
            capNotice.innerHTML = '<i class="fas fa-circle-info"></i> You currently have ' + bankedYears + ' year(s) of active coverage. You can renew for up to ' + maxYears + ' more year(s) to stay within the 5-year maximum.';
            capNotice.style.display = '';
        } else {
            capNotice.style.display = 'none';
        }
    }

    updateRenewalAmount();
}

function getApplicationTracking() {
    const memberName = localStorage.getItem('memberName') || 'Member';
    setTimeout(memberLoadApplicationTracking, 0);

    return `
        <div class="apptrack-container">
            <h1 class="apptrack-greeting">Magandang araw, <span>${memberName}</span>.</h1>
            <p class="apptrack-subtitle">Here's where your application and membership stand today.</p>
            <div id="apptrackContent">
                <p style="color:#6b7280;">Loading your renewal status…</p>
            </div>
        </div>
    `;
}

async function memberLoadApplicationTracking() {
    const container = document.getElementById('apptrackContent');
    if (!container) return;

    try {
        const renewals = await memberApiFetch('/member/renewals');

        // Only show a tracking card when the member has actually submitted a renewal.
        if (!renewals.length) {
            container.innerHTML = `
                <div class="apptrack-card" style="text-align:center;padding:50px 30px;">
                    <i class="fas fa-file-circle-question" style="font-size:40px;color:#d1d5db;margin-bottom:16px;display:block;"></i>
                    <h3 style="color:#374151;margin-bottom:8px;">No Renewal Submitted Yet</h3>
                    <p style="color:#9ca3af;font-size:14px;max-width:420px;margin:0 auto 20px;">
                        You haven't submitted a membership renewal. Once you submit one from
                        <strong>Membership Renewal</strong>, its progress will appear here.
                    </p>
                    <button class="action-button primary-action" onclick="document.querySelectorAll('.expanded-nav-item').forEach(n=>n.classList.remove('active')); document.querySelector('[href=\\'#renewal\\']').classList.add('active'); loadMemberSection('renewal');">
                        <i class="fas fa-sync-alt"></i> Go to Membership Renewal
                    </button>
                </div>`;
            return;
        }

        const renewal = renewals[0]; // most recent

        const isRejected = renewal.status === 'payment_rejected';
        const isCompleted = renewal.status === 'completed';
        const isVerifying = renewal.status === 'payment_verification' || renewal.status === 'submitted';

        let percent = 50;
        if (isCompleted) percent = 100;
        else if (isRejected) percent = 50;

        let finalStepHtml;
        if (isCompleted) {
            finalStepHtml = `
                <div class="apptrack-item completed">
                    <div class="apptrack-icon-wrap"><div class="apptrack-icon completed">✓</div></div>
                    <div class="apptrack-content">
                        <h3 class="apptrack-step-title">Renewed Membership</h3>
                        <p class="apptrack-step-desc">Completed — Your renewal has been verified and your membership is now active for the selected coverage.</p>
                    </div>
                </div>`;
        } else if (isRejected) {
            finalStepHtml = `
                <div class="apptrack-item" style="border-color:#dc2626;">
                    <div class="apptrack-icon-wrap"><div class="apptrack-icon" style="background:#fee2e2;border-color:#dc2626;color:#dc2626;">✕</div></div>
                    <div class="apptrack-content">
                        <h3 class="apptrack-step-title" style="color:#dc2626;">Payment Rejected</h3>
                        <p class="apptrack-step-desc" style="color:#dc2626;">${renewal.payment_rejection_reason || 'Your proof of payment could not be verified.'} Please submit a new renewal with a valid proof of payment.</p>
                    </div>
                </div>`;
        } else if (isVerifying) {
            // Payment verification hasn't been approved yet, so renewal
            // processing hasn't actually started — show this step as pending,
            // not in progress.
            finalStepHtml = `
                <div class="apptrack-item pending">
                    <div class="apptrack-icon-wrap"><div class="apptrack-icon pending"><i class="fas fa-circle" style="font-size:10px;"></i></div></div>
                    <div class="apptrack-content">
                        <h3 class="apptrack-step-title">Renewing</h3>
                        <p class="apptrack-step-desc">Not yet started — awaiting payment verification.</p>
                    </div>
                </div>`;
        } else {
            finalStepHtml = `
                <div class="apptrack-item renewing">
                    <div class="apptrack-icon-wrap"><div class="apptrack-icon renewing"><span class="apptrack-loading-spinner"></span></div></div>
                    <div class="apptrack-content">
                        <h3 class="apptrack-step-title">Renewing</h3>
                        <p class="apptrack-step-desc renewing">In progress — Your membership renewal is being processed and checked for the selected coverage.</p>
                    </div>
                </div>`;
        }

        container.innerHTML = `
            <div class="apptrack-card">
                <div class="apptrack-header-wrapper">
                    <div class="apptrack-title-section">
                        <span class="apptrack-number">Renewal No. ${renewal.renewal_no}</span>
                        <h2 class="apptrack-title">Renewal Status</h2>
                    </div>
                    <img src="/Logo/logo.jpg" alt="PAMET Logo" class="apptrack-logo">
                </div>
                <p class="apptrack-meta">Renewal — ${renewal.coverage_months} month(s) coverage · Submitted ${memberFormatDateTime(renewal.submitted_at)}</p>

                <div class="apptrack-progress-header">
                    <span class="apptrack-progress-label">Overall progress</span>
                    <span class="apptrack-progress-pct">${percent}% complete</span>
                </div>
                <div class="apptrack-bar-container">
                    <div class="apptrack-bar-fill renewal-tracking-fill ${isCompleted ? 'complete' : ''}" style="width:${percent}%;"></div>
                </div>

                <div class="apptrack-timeline">
                    <div class="apptrack-item completed">
                        <div class="apptrack-icon-wrap">
                            <div class="apptrack-icon completed">✓</div>
                            <div class="apptrack-line"></div>
                        </div>
                        <div class="apptrack-content">
                            <h3 class="apptrack-step-title">Payment Submitted</h3>
                            <p class="apptrack-step-desc">${memberFormatDateTime(renewal.submitted_at)}</p>
                        </div>
                    </div>

                    <div class="apptrack-item ${isVerifying ? 'renewing' : 'completed'}">
                        <div class="apptrack-icon-wrap">
                            <div class="apptrack-icon ${isVerifying ? 'renewing' : 'completed'}">
                                ${isVerifying ? '<span class="apptrack-loading-spinner"></span>' : '✓'}
                            </div>
                            <div class="apptrack-line"></div>
                        </div>
                        <div class="apptrack-content">
                            <h3 class="apptrack-step-title">Payment Verification</h3>
                            <p class="apptrack-step-desc ${isVerifying ? 'renewing' : ''}">
                                ${renewal.payment_reviewed_at ? 'Verified by Treasurer · ' + memberFormatDateTime(renewal.payment_reviewed_at) : 'Awaiting review by the Treasurer.'}
                            </p>
                        </div>
                    </div>

                    ${finalStepHtml}
                </div>
            </div>
        `;
    } catch (err) {
        container.innerHTML = `<p style="color:#dc2626;">Failed to load your renewal status: ${err.message}</p>`;
    }
}

function getPaymentHistory() {
    setTimeout(memberLoadPaymentHistory, 0);
    return `
        <h1 class="page-title">Payment History</h1>
        <p class="page-subtitle">View your payment records and transaction history.</p>

        <div class="member-stats-grid" id="paymentHistoryStats" style="display:none;">
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-wallet"></i></div>
                <div class="stat-details">
                    <div class="stat-value" id="paymentStatTotalPaid">—</div>
                    <div class="stat-label">Total Paid</div>
                </div>
            </div>
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#fef3c7;color:#d97706;"><i class="fas fa-hourglass-half"></i></div>
                <div class="stat-details">
                    <div class="stat-value" id="paymentStatPending">—</div>
                    <div class="stat-label">Pending Verification</div>
                </div>
            </div>
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#fee2e2;color:#dc2626;"><i class="fas fa-times-circle"></i></div>
                <div class="stat-details">
                    <div class="stat-value" id="paymentStatRejected">—</div>
                    <div class="stat-label">Rejected</div>
                </div>
            </div>
        </div>

        <div class="filter-bar" id="paymentFilterBar" style="display:none;">
            <div class="filter-search-wrap">
                <i class="fas fa-search"></i>
                <input type="text" id="paymentSearchInput" placeholder="Search by reference no…" oninput="memberFilterPaymentHistory()">
            </div>
            <select class="filter-select" id="paymentTypeFilter" onchange="memberFilterPaymentHistory()">
                <option value="all">All Types</option>
                <option value="Membership Application">Application</option>
                <option value="Membership Renewal">Renewal</option>
            </select>
            <select class="filter-select" id="paymentStatusFilter" onchange="memberFilterPaymentHistory()">
                <option value="all">All Statuses</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="rejected">Rejected</option>
            </select>
            <button type="button" class="filter-clear-btn" onclick="memberClearPaymentFilters()"><i class="fas fa-rotate-left"></i> Clear</button>
        </div>

        <div class="payment-history-table">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Description</th>
                        <th>Reference No.</th>
                        <th>Amount</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody id="paymentHistoryBody">
                    <tr><td colspan="5" style="text-align:center;color:#6b7280;padding:24px;">Loading payment history…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

let memberPaymentHistoryCache = [];

function memberRenderPaymentHistoryRows(records) {
    const tbody = document.getElementById('paymentHistoryBody');
    if (!tbody) return;
    if (!records.length) {
        tbody.innerHTML = `
            <tr><td colspan="5">
                <div class="mini-empty-state">
                    <div class="mini-empty-icon"><i class="fas fa-receipt"></i></div>
                    <p>No matching payments found.</p>
                    <span>Try adjusting your search or filters.</span>
                </div>
            </td></tr>`;
        return;
    }
    const statusLabel = { paid: 'Paid', pending: 'Pending', rejected: 'Rejected' };
    tbody.innerHTML = records.map((r) => `
        <tr>
            <td>${memberFormatDateTime(r.date)}</td>
            <td>${r.description}</td>
            <td>${r.referenceNo}</td>
            <td>₱${Number(r.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
            <td><span class="status-badge status-${r.status}">${statusLabel[r.status] || r.status}</span></td>
        </tr>
    `).join('');
}

function memberFilterPaymentHistory() {
    const search = (document.getElementById('paymentSearchInput')?.value || '').trim().toLowerCase();
    const type = document.getElementById('paymentTypeFilter')?.value || 'all';
    const status = document.getElementById('paymentStatusFilter')?.value || 'all';

    const filtered = memberPaymentHistoryCache.filter((r) => {
        if (type !== 'all' && r.description !== type) return false;
        if (status !== 'all' && r.status !== status) return false;
        if (search && !String(r.referenceNo).toLowerCase().includes(search)) return false;
        return true;
    });

    memberRenderPaymentHistoryRows(filtered);
}

function memberClearPaymentFilters() {
    const search = document.getElementById('paymentSearchInput');
    const type = document.getElementById('paymentTypeFilter');
    const status = document.getElementById('paymentStatusFilter');
    if (search) search.value = '';
    if (type) type.value = 'all';
    if (status) status.value = 'all';
    memberRenderPaymentHistoryRows(memberPaymentHistoryCache);
}

async function memberLoadPaymentHistory() {
    const tbody = document.getElementById('paymentHistoryBody');
    const statsWrap = document.getElementById('paymentHistoryStats');
    const filterBar = document.getElementById('paymentFilterBar');
    try {
        const records = await memberApiFetch('/member/payment-history');
        memberPaymentHistoryCache = records;
        if (!tbody) return;

        if (!records.length) {
            tbody.innerHTML = `
                <tr><td colspan="5">
                    <div class="mini-empty-state">
                        <div class="mini-empty-icon"><i class="fas fa-receipt"></i></div>
                        <p>No payments on record yet.</p>
                        <span>Your application and renewal payments will appear here.</span>
                    </div>
                </td></tr>`;
            return;
        }

        if (statsWrap) statsWrap.style.display = '';
        if (filterBar) filterBar.style.display = '';

        const totalPaid = records.filter((r) => r.status === 'paid').reduce((sum, r) => sum + Number(r.amount), 0);
        const pendingCount = records.filter((r) => r.status === 'pending').length;
        const rejectedCount = records.filter((r) => r.status === 'rejected').length;
        const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setText('paymentStatTotalPaid', '₱' + totalPaid.toLocaleString(undefined, { minimumFractionDigits: 2 }));
        setText('paymentStatPending', pendingCount);
        setText('paymentStatRejected', rejectedCount);

        memberRenderPaymentHistoryRows(records);
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#dc2626;padding:24px;">Failed to load payment history: ' + err.message + '</td></tr>';
    }
}

function getCPDActivities() {
    setTimeout(memberLoadCPDActivities, 0);
    return `
        <h1 class="page-title">CPD Activities</h1>
        <p class="page-subtitle">Browse and register for available CPD activities and seminars.</p>

        <div class="member-stats-grid" style="margin-bottom:30px;">
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#ecfdf5;color:#0c4206;">
                    <i class="fas fa-calendar-check"></i>
                </div>
                <div class="stat-details">
                    <div class="stat-value" id="cpdStatUpcoming">—</div>
                    <div class="stat-label">Upcoming Activities</div>
                </div>
            </div>
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#dbeafe;color:#2563eb;">
                    <i class="fas fa-certificate"></i>
                </div>
                <div class="stat-details">
                    <div class="stat-value" id="cpdStatUnits">—</div>
                    <div class="stat-label">Available Units</div>
                </div>
            </div>
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#fef3c7;color:#d97706;">
                    <i class="fas fa-user-check"></i>
                </div>
                <div class="stat-details">
                    <div class="stat-value" id="cpdStatRegistered">—</div>
                    <div class="stat-label">Already Registered</div>
                </div>
            </div>
        </div>

        <h2 class="section-heading"><i class="fas fa-clock"></i> Upcoming CPD Activities</h2>

        <div class="cpd-activities-grid" id="cpdActivitiesGrid">
            <p style="color:#6b7280;">Loading CPD activities…</p>
        </div>

        <h2 class="section-heading"><i class="fas fa-check-circle"></i> My Registered Activities</h2>

        <div class="trustee-table-wrapper">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>Activity</th>
                        <th>Date</th>
                        <th>Units</th>
                        <th>Mode</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody id="cpdRegisteredTableBody">
                    <tr><td colspan="5" style="text-align:center;padding:20px;color:#6b7280;">Loading…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

let memberCPDActivitiesCache = [];

function memberCPDIsPast(activity) {
    const today = new Date().toISOString().slice(0, 10);
    return activity.activity_date < today;
}

function memberCPDRegisterButtonHtml(a, forModal) {
    const isPast = memberCPDIsPast(a);
    if (a.isRegistered) {
        return '<button class="action-button" style="background:#e5e7eb;color:#4b5563;cursor:default;" disabled><i class="fas fa-check"></i> Already Registered</button>';
    }
    if (isPast) {
        return '<button class="action-button" style="background:#e5e7eb;color:#4b5563;cursor:default;" disabled><i class="fas fa-ban"></i> Event Passed</button>';
    }
    if (memberMembershipStatus && memberMembershipStatus.isExpired) {
        return '<button class="action-button" style="background:#fee2e2;color:#991b1b;cursor:not-allowed;" disabled title="Renew your membership to register"><i class="fas fa-lock"></i> Membership Expired</button>';
    }
    const stop = forModal ? '' : 'event.stopPropagation(); ';
    return '<button class="action-button primary-action" onclick="' + stop + 'memberConfirmRegisterCPD(\'' + a.id + '\')"><i class="fas fa-user-plus"></i> Register Now</button>';
}

async function memberLoadCPDActivities() {
    const grid = document.getElementById('cpdActivitiesGrid');
    const tbody = document.getElementById('cpdRegisteredTableBody');
    try {
        const [activities, registrations] = await Promise.all([
            memberApiFetch('/member/cpd-activities'),
            memberApiFetch('/member/cpd-registrations')
        ]);
        memberCPDActivitiesCache = activities;

        const upcomingCount = activities.filter((a) => !a.isRegistered && !memberCPDIsPast(a)).length;
        const availableUnits = activities.reduce((sum, a) => sum + (parseFloat(a.units) || 0), 0);
        const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setText('cpdStatUpcoming', upcomingCount);
        setText('cpdStatUnits', availableUnits.toFixed(1).replace(/\.0$/, ''));
        setText('cpdStatRegistered', registrations.length);

        if (grid) {
            if (!activities.length) {
                grid.innerHTML = `
                    <div class="mini-empty-state" style="grid-column:1/-1;">
                        <div class="mini-empty-icon"><i class="fas fa-calendar"></i></div>
                        <p>No CPD activities open for registration right now.</p>
                        <span>Please check back soon.</span>
                    </div>`;
            } else {
                grid.innerHTML = activities.map((a) => {
                    const badgeClass = a.status === 'open' ? 'badge-approved' : 'badge-review';
                    const statusLabel = a.status.charAt(0).toUpperCase() + a.status.slice(1);
                    const timeRange = (a.start_time && a.end_time) ? (a.start_time + ' – ' + a.end_time) : (a.start_time || '');
                    return (
                        '<div class="cpd-activity-card" style="cursor:pointer;" onclick="openCPDActivityModal(\'' + a.id + '\')">' +
                        '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px;">' +
                        '<div class="cpd-badge">' + a.units + ' Units</div>' +
                        '<span class="trustee-badge ' + badgeClass + '" style="font-size:11px;">' + statusLabel + '</span>' +
                        '</div>' +
                        '<h3>' + a.title + '</h3>' +
                        '<div class="cpd-meta">' +
                        '<span><i class="fas fa-calendar"></i> ' + memberFormatDateTime(a.activity_date).split(',').slice(0, 2).join(',') + '</span>' +
                        (timeRange ? '<span><i class="fas fa-clock"></i> ' + timeRange + '</span>' : '') +
                        '<span><i class="fas fa-map-marker-alt"></i> ' + a.venue + '</span>' +
                        '</div>' +
                        '<p>' + (a.description || '') + '</p>' +
                        memberCPDRegisterButtonHtml(a, false) +
                        '</div>'
                    );
                }).join('');
            }
        }

        if (tbody) {
            if (!registrations.length) {
                tbody.innerHTML = `
                    <tr><td colspan="5">
                        <div class="mini-empty-state">
                            <div class="mini-empty-icon"><i class="fas fa-clipboard-list"></i></div>
                            <p>You have not registered for any CPD activity yet.</p>
                            <span>Browse the activities above to get started.</span>
                        </div>
                    </td></tr>`;
            } else {
                const statusBadge = { registered: 'badge-approved', attended: 'badge-approved', absent: 'badge-pending' };
                tbody.innerHTML = registrations.map((r) => {
                    const activity = r.cpd_activities || {};
                    return (
                        '<tr>' +
                        '<td>' + (activity.title || '—') + '</td>' +
                        '<td>' + memberFormatDateTime(activity.activity_date).split(',').slice(0, 2).join(',') + '</td>' +
                        '<td>' + (activity.units || '—') + '</td>' +
                        '<td>' + (activity.venue || '—') + '</td>' +
                        '<td><span class="trustee-badge ' + (statusBadge[r.attendance_status] || 'badge-review') + '">' + r.attendance_status.charAt(0).toUpperCase() + r.attendance_status.slice(1) + '</span></td>' +
                        '</tr>'
                    );
                }).join('');
            }
        }
    } catch (err) {
        if (grid) grid.innerHTML = '<p style="color:#dc2626;">Failed to load CPD activities.</p>';
        if (tbody) tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:20px;color:#dc2626;">Failed to load.</td></tr>';
    }
}

function memberConfirmRegisterCPD(activityId) {
    const activity = memberCPDActivitiesCache.find((a) => a.id === activityId);
    const title = activity ? activity.title : 'this CPD activity';
    showConfirmModal('Are you sure you want to register for "' + title + '"?', 'Yes, Register', () => memberRegisterForCPD(activityId));
}

async function memberRegisterForCPD(activityId) {
    try {
        await memberApiFetch('/member/cpd-activities/' + activityId + '/register', { method: 'POST' });
        showModal('Registered', 'You have successfully registered for this CPD activity.', 'success');
        closeCPDActivityModal();
        memberLoadCPDActivities();
    } catch (err) {
        showModal('Error', err.message || 'Failed to register for this CPD activity.', 'error');
    }
}

// ── CPD Activity Detail Modal (image + details, matching the Events modal) ──
function openCPDActivityModal(activityId) {
    const a = memberCPDActivitiesCache.find((x) => x.id === activityId);
    if (!a) return;
    if (!document.getElementById('cpdActivityModal')) createCPDActivityModal();

    const img = document.getElementById('cpdActivityImage');
    img.src = 'Logo/logo.jpg';
    img.style.objectFit = 'contain';
    img.style.background = '#f9fafb';
    if (a.image_path) {
        memberApiFetch('/member/documents/signed-url?path=' + encodeURIComponent(a.image_path))
            .then((r) => { img.src = r.url; img.style.objectFit = 'cover'; img.style.background = ''; })
            .catch(() => { /* keep the logo placeholder on failure */ });
    }

    const timeRange = (a.start_time && a.end_time) ? (a.start_time + ' – ' + a.end_time) : (a.start_time || '');
    document.getElementById('cpdActivityTitle').textContent = a.title;
    document.getElementById('cpdActivityDate').textContent = memberFormatDateTime(a.activity_date).split(',').slice(0, 2).join(',') + (timeRange ? ' · ' + timeRange : '');
    document.getElementById('cpdActivityVenue').textContent = a.venue;
    document.getElementById('cpdActivityUnits').textContent = a.units + ' Units';
    document.getElementById('cpdActivitySummary').textContent = a.description || '';
    document.getElementById('cpdActivityRegisterArea').innerHTML = memberCPDRegisterButtonHtml(a, true);

    document.getElementById('cpdActivityModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeCPDActivityModal() {
    const el = document.getElementById('cpdActivityModal');
    if (el) el.style.display = 'none';
    document.body.style.overflow = 'auto';
}

function createCPDActivityModal() {
    const modalHTML = `
        <div id="cpdActivityModal" class="modal" onclick="if(event.target === this) closeCPDActivityModal()">
            <div class="modal-content">
                <button class="modal-close" onclick="closeCPDActivityModal()">
                    <i class="fas fa-times"></i>
                </button>
                <div class="modal-body">
                    <div class="modal-image-section">
                        <img id="cpdActivityImage" src="" alt="CPD Activity" class="modal-image">
                    </div>
                    <div class="modal-details-section">
                        <h2 id="cpdActivityTitle" class="modal-title"></h2>
                        <div class="modal-meta">
                            <div class="modal-meta-item">
                                <i class="fas fa-calendar-alt"></i>
                                <span id="cpdActivityDate"></span>
                            </div>
                            <div class="modal-meta-item">
                                <i class="fas fa-map-marker-alt"></i>
                                <span id="cpdActivityVenue"></span>
                            </div>
                            <div class="modal-meta-item">
                                <i class="fas fa-certificate"></i>
                                <span id="cpdActivityUnits"></span>
                            </div>
                        </div>
                        <p id="cpdActivitySummary" class="modal-summary"></p>
                        <div class="modal-actions" id="cpdActivityRegisterArea"></div>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        const m = document.getElementById('cpdActivityModal');
        if (m && m.style.display === 'flex') closeCPDActivityModal();
    }
});

// PRC-mandated CPD unit requirement per compliance period.
const CPD_REQUIRED_UNITS = 45;
const CPD_CIRCLE_CIRCUMFERENCE = 282.7;

function getMyCPDUnits() {
    setTimeout(memberLoadCPDUnitsSummary, 0);
    return `
        <h1 class="page-title">My CPD Units</h1>
        <p class="page-subtitle">Track your earned CPD units and progress towards the PRC-required ${CPD_REQUIRED_UNITS} units.</p>

        <div class="cpd-summary-card">
            <div class="cpd-summary-stats">
                <div class="cpd-stat">
                    <i class="fas fa-certificate"></i>
                    <div>
                        <div class="cpd-stat-value" id="cpdUnitsEarnedValue">—</div>
                        <div class="cpd-stat-label">Total Units Earned</div>
                    </div>
                </div>
                <div class="cpd-stat">
                    <i class="fas fa-bullseye"></i>
                    <div>
                        <div class="cpd-stat-value">${CPD_REQUIRED_UNITS}</div>
                        <div class="cpd-stat-label">Required Units</div>
                    </div>
                </div>
                <div class="cpd-stat">
                    <i class="fas fa-clock"></i>
                    <div>
                        <div class="cpd-stat-value" id="cpdUnitsRemainingValue">—</div>
                        <div class="cpd-stat-label">Units Remaining</div>
                    </div>
                </div>
            </div>

            <div class="cpd-progress-visual">
                <div class="cpd-circle-progress">
                    <svg viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="45" fill="none" stroke="#e5e7eb" stroke-width="8"/>
                        <circle id="cpdUnitsCircle" cx="50" cy="50" r="45" fill="none" stroke="#0c4206" stroke-width="8"
                                stroke-dasharray="${CPD_CIRCLE_CIRCUMFERENCE}" stroke-dashoffset="${CPD_CIRCLE_CIRCUMFERENCE}"
                                transform="rotate(-90 50 50)" style="transition: stroke-dashoffset 0.6s ease;"/>
                    </svg>
                    <div class="cpd-circle-text">
                        <span class="cpd-percentage" id="cpdUnitsPercentage">0%</span>
                        <span class="cpd-label">Complete</span>
                    </div>
                </div>
            </div>
        </div>

        <h2 class="section-heading"><i class="fas fa-history"></i> Recently Earned</h2>
        <div class="cpd-recent-list" id="cpdRecentList">
            <p style="color:#6b7280;">Loading…</p>
        </div>
    `;
}

async function memberLoadCPDUnitsSummary() {
    const earnedEl = document.getElementById('cpdUnitsEarnedValue');
    const remainingEl = document.getElementById('cpdUnitsRemainingValue');
    const pctEl = document.getElementById('cpdUnitsPercentage');
    const circleEl = document.getElementById('cpdUnitsCircle');
    const listEl = document.getElementById('cpdRecentList');

    try {
        const registrations = await memberApiFetch('/member/cpd-registrations');
        const earnedRegs = registrations.filter((r) => r.certificate_path);
        const earnedUnits = earnedRegs.reduce((sum, r) => sum + (parseFloat(r.cpd_activities && r.cpd_activities.units) || 0), 0);
        const remaining = Math.max(0, CPD_REQUIRED_UNITS - earnedUnits);
        const percent = Math.min(100, Math.round((earnedUnits / CPD_REQUIRED_UNITS) * 100));

        if (earnedEl) earnedEl.textContent = earnedUnits.toFixed(1).replace(/\.0$/, '');
        if (remainingEl) remainingEl.textContent = remaining.toFixed(1).replace(/\.0$/, '');
        if (pctEl) pctEl.textContent = percent + '%';
        if (circleEl) {
            circleEl.setAttribute('stroke-dashoffset', String(CPD_CIRCLE_CIRCUMFERENCE - (CPD_CIRCLE_CIRCUMFERENCE * percent / 100)));
        }

        if (listEl) {
            if (!earnedRegs.length) {
                listEl.innerHTML = `
                    <div class="mini-empty-state">
                        <div class="mini-empty-icon"><i class="fas fa-certificate"></i></div>
                        <p>No CPD units earned yet.</p>
                        <span>Units appear here once a PRO uploads your attendance certificate.</span>
                    </div>`;
            } else {
                listEl.innerHTML = earnedRegs.slice(0, 5).map((r) => {
                    const activity = r.cpd_activities || {};
                    return `
                        <div class="cpd-recent-item">
                            <div class="cpd-recent-icon"><i class="fas fa-award"></i></div>
                            <div class="cpd-recent-content">
                                <div class="cpd-recent-title">${activity.title || '—'}</div>
                                <div class="cpd-recent-meta">${memberFormatDateTime(activity.activity_date).split(',').slice(0, 2).join(',')}</div>
                            </div>
                            <div class="cpd-recent-units">+${activity.units || 0} units</div>
                        </div>`;
                }).join('');
            }
        }
    } catch (err) {
        if (listEl) listEl.innerHTML = '<p style="color:#dc2626;">Failed to load your CPD units.</p>';
    }
}

function getCPDHistory() {
    setTimeout(memberLoadCPDHistory, 0);
    return `
        <h1 class="page-title">CPD Units Earned</h1>
        <p class="page-subtitle">View your complete record of earned CPD units and download certificates.</p>

        <div class="member-stats-grid" id="cpdHistoryStats" style="display:none;">
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-certificate"></i></div>
                <div class="stat-details">
                    <div class="stat-value" id="cpdHistoryStatUnits">—</div>
                    <div class="stat-label">Total Units Earned</div>
                </div>
            </div>
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#dbeafe;color:#2563eb;"><i class="fas fa-award"></i></div>
                <div class="stat-details">
                    <div class="stat-value" id="cpdHistoryStatCerts">—</div>
                    <div class="stat-label">Certificates Earned</div>
                </div>
            </div>
        </div>

        <div class="cpd-history-table">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Activity</th>
                        <th>Units Earned</th>
                        <th>Certificate</th>
                    </tr>
                </thead>
                <tbody id="cpdHistoryBody">
                    <tr><td colspan="4" style="text-align:center;color:#6b7280;padding:24px;">Loading CPD history…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

async function memberLoadCPDHistory() {
    const tbody = document.getElementById('cpdHistoryBody');
    const statsWrap = document.getElementById('cpdHistoryStats');
    try {
        const registrations = await memberApiFetch('/member/cpd-registrations');
        const earned = registrations.filter((r) => r.certificate_path);
        if (!tbody) return;
        if (!earned.length) {
            tbody.innerHTML = `
                <tr><td colspan="4">
                    <div class="mini-empty-state">
                        <div class="mini-empty-icon"><i class="fas fa-certificate"></i></div>
                        <p>No CPD units earned yet.</p>
                        <span>Units appear here once a PRO uploads your attendance certificate.</span>
                    </div>
                </td></tr>`;
            return;
        }

        if (statsWrap) {
            statsWrap.style.display = '';
            const totalUnits = earned.reduce((sum, r) => sum + (parseFloat(r.cpd_activities && r.cpd_activities.units) || 0), 0);
            const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
            setText('cpdHistoryStatUnits', totalUnits.toFixed(1).replace(/\.0$/, ''));
            setText('cpdHistoryStatCerts', earned.length);
        }

        tbody.innerHTML = earned.map((r) => {
            const activity = r.cpd_activities || {};
            return `
                <tr data-cert-path="${r.certificate_path}">
                    <td>${memberFormatDateTime(activity.activity_date).split(',').slice(0, 2).join(',')}</td>
                    <td>${activity.title || '—'}</td>
                    <td>${activity.units || '—'}</td>
                    <td><a href="#" class="download-link" onclick="memberDownloadCertificate(event, '${r.certificate_path}')"><i class="fas fa-download"></i> Download</a></td>
                </tr>
            `;
        }).join('');
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:#dc2626;padding:24px;">Failed to load CPD history.</td></tr>';
    }
}

async function memberDownloadCertificate(event, certPath) {
    event.preventDefault();
    try {
        const signed = await memberApiFetch('/member/documents/signed-url?path=' + encodeURIComponent(certPath));
        window.open(signed.url, '_blank');
    } catch (err) {
        showModal('Error', 'Failed to load certificate.', 'error');
    }
}

function getChatroom() {
    const memberName = localStorage.getItem('memberName') || 'You';
    const initials = memberName.substring(0,2).toUpperCase();
    return `
        <h1 class="page-title">Group Chat</h1>
        <p class="page-subtitle">Connect with other members and chapter officers.</p>

        <div class="chatroom-container">
            <div class="chatroom-sidebar">
                <h3>Available Chatrooms</h3>
                <div class="chatroom-list">
                    <div class="chatroom-item active" onclick="switchChatroom(this,'General Discussion','125 members')">
                        <i class="fas fa-users"></i>
                        <div><h4>General Discussion</h4><p>125 members</p></div>
                        <span class="chat-badge">5</span>
                    </div>
                    <div class="chatroom-item" onclick="switchChatroom(this,'Clinical Lab Tech','89 members')">
                        <i class="fas fa-flask"></i>
                        <div><h4>Clinical Lab Tech</h4><p>89 members</p></div>
                    </div>
                    <div class="chatroom-item" onclick="switchChatroom(this,'CPD & Training','67 members')">
                        <i class="fas fa-graduation-cap"></i>
                        <div><h4>CPD & Training</h4><p>67 members</p></div>
                        <span class="chat-badge">2</span>
                    </div>
                    <div class="chatroom-item" onclick="switchChatroom(this,'Career Opportunities','54 members')">
                        <i class="fas fa-briefcase"></i>
                        <div><h4>Career Opportunities</h4><p>54 members</p></div>
                    </div>
                </div>
            </div>

            <div class="chatroom-main">
                <div class="chatroom-header">
                    <h3><i class="fas fa-users"></i> <span id="chatroomTitle">General Discussion</span></h3>
                    <span id="chatroomCount">125 members online</span>
                </div>

                <div class="chatroom-messages" id="chatroomMessages">
                    <div class="chat-message">
                        <div class="chat-avatar">JD</div>
                        <div class="chat-content">
                            <div class="chat-author">John Doe <span class="chat-time">10:30 AM</span></div>
                            <div class="chat-text">Good morning everyone! Anyone attending the seminar next week?</div>
                        </div>
                    </div>
                    <div class="chat-message">
                        <div class="chat-avatar">MS</div>
                        <div class="chat-content">
                            <div class="chat-author">Maria Santos <span class="chat-time">10:32 AM</span></div>
                            <div class="chat-text">Yes, I registered already. Looking forward to it!</div>
                        </div>
                    </div>
                    <div class="chat-message">
                        <div class="chat-avatar">PG</div>
                        <div class="chat-content">
                            <div class="chat-author">Pedro Garcia <span class="chat-time">10:35 AM</span></div>
                            <div class="chat-text">Count me in too! See you all there.</div>
                        </div>
                    </div>
                </div>

                <div class="chatroom-input">
                    <input type="text" id="chatroomInput" placeholder="Type your message..."
                           onkeydown="if(event.key==='Enter') sendChatMessage('${initials}','${memberName}')">
                    <button class="send-btn" onclick="sendChatMessage('${initials}','${memberName}')">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

function sendChatMessage(initials, name) {
    const input = document.getElementById('chatroomInput');
    if (!input || !input.value.trim()) return;
    const text = input.value.trim();
    const time = new Date().toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'});
    const msgs = document.getElementById('chatroomMessages');
    msgs.insertAdjacentHTML('beforeend', `
        <div class="chat-message chat-message-own">
            <div class="chat-avatar" style="background:#0c4206;">${initials}</div>
            <div class="chat-content">
                <div class="chat-author">${name} <span class="chat-time">${time}</span></div>
                <div class="chat-text">${text}</div>
            </div>
        </div>`);
    input.value = '';
    msgs.scrollTop = msgs.scrollHeight;
}

function switchChatroom(el, title, count) {
    document.querySelectorAll('.chatroom-item').forEach(i => i.classList.remove('active'));
    el.classList.add('active');
    document.getElementById('chatroomTitle').textContent = title;
    document.getElementById('chatroomCount').textContent = count + ' online';
    document.getElementById('chatroomMessages').innerHTML = `
        <div class="chat-system-msg">You joined <strong>${title}</strong></div>`;
}

// ── PRIVATE MESSAGES (shared real-data chat module — see shared-chat.js) ──
function getMessages() {
    setTimeout(() => PametChat.init(memberApiFetch, '/member', 'Member'), 0);
    return PametChat.getMessagesHtml();
}

function getProfile() {
    setTimeout(memberLoadProfile, 0);
    return `
        <div class="prof-page" id="profilePageRoot">
            <p style="color:#6b7280;">Loading profile…</p>
        </div>
    `;
}

function memberProfileAvatarHtml(avatarUrl) {
    return avatarUrl
        ? '<img src="' + avatarUrl + '" alt="Profile photo">'
        : '<i class="fas fa-user"></i>';
}

async function memberLoadProfile() {
    const root = document.getElementById('profilePageRoot');
    if (!root) return;
    try {
        const profile = await memberApiFetch('/member/profile');
        const app = profile.applications || {};
        const fullName = [app.first_name, app.middle_name, app.last_name, app.name_suffix].filter(Boolean).join(' ');
        const professionSuffix = app.profession_suffix || '';

        let avatarUrl = '';
        if (profile.avatar_path) {
            try {
                const signed = await memberApiFetch('/member/documents/signed-url?path=' + encodeURIComponent(profile.avatar_path));
                avatarUrl = signed.url;
            } catch (e) { /* fall back to icon */ }
        }

        root.innerHTML = `
            <!-- Hero card -->
            <div class="prof-hero-card">
                <div class="prof-hero-bg"></div>
                <div class="prof-hero-content">
                    <div class="prof-avatar-wrap">
                        <div class="prof-avatar-circle" id="profAvatarCircle">
                            ${memberProfileAvatarHtml(avatarUrl)}
                        </div>
                        <button class="prof-avatar-edit-btn" onclick="document.getElementById('profAvatarInput').click()" title="Change profile photo">
                            <i class="fas fa-camera"></i>
                        </button>
                        <input type="file" id="profAvatarInput" accept="image/jpeg,image/png" style="display:none;" onchange="memberUploadAvatar(event)">
                    </div>
                    <div class="prof-hero-info">
                        <h2 class="prof-greeting">Magandang araw, ${app.first_name || 'Member'}!</h2>
                        <p class="prof-title-text">${professionSuffix}</p>
                        <p class="prof-since">Member since ${memberFormatDateTime(app.filed_at).split(',').slice(0, 2).join(',')}</p>
                    </div>
                    <button class="prof-collapse-btn" onclick="toggleProfileDetails(this)">
                        <i class="fas fa-chevron-down"></i>
                    </button>
                </div>
            </div>

            <!-- Details section -->
            <div class="prof-details" id="profileDetails">

                <div class="prof-badges-row">
                    <span class="prof-badge" style="background:#ecfdf5;color:#0c4206;border:1px solid #bbf7d0;">
                        <i class="fas fa-check-circle"></i> Active Member
                    </span>
                    <span class="prof-badge" style="background:#dbeafe;color:#1d4ed8;border:1px solid #bfdbfe;">
                        <i class="fas fa-id-card"></i> Regular Member
                    </span>
                </div>

                <div class="prof-grid">

                    <!-- Personal Information (locked — comes from the approved application) -->
                    <div class="prof-section-card">
                        <div class="prof-section-header">
                            <i class="fas fa-user"></i>
                            <h3>Personal Information</h3>
                        </div>
                        <div class="prof-info-list">
                            <div class="prof-info-row">
                                <span class="prof-info-label">Full Name</span>
                                <span class="prof-info-val">${fullName || '—'}</span>
                            </div>
                            <div class="prof-info-row">
                                <span class="prof-info-label">Date of Birth</span>
                                <span class="prof-info-val">${profile.date_of_birth ? memberFormatDateTime(profile.date_of_birth).split(',').slice(0, 2).join(',') : '—'}</span>
                            </div>
                            <div class="prof-info-row">
                                <span class="prof-info-label">Gender</span>
                                <span class="prof-info-val">${profile.gender || '—'}</span>
                            </div>
                            <div class="prof-info-row">
                                <span class="prof-info-label">Address</span>
                                <span class="prof-info-val">${[app.complete_address, app.city, app.province].filter(Boolean).join(', ') || '—'}</span>
                            </div>
                        </div>
                        <p class="prof-locked-note"><i class="fas fa-lock"></i> These details come from your approved application and cannot be edited here. Only your profile photo can be changed.</p>
                    </div>

                    <!-- Contact Information (locked) -->
                    <div class="prof-section-card">
                        <div class="prof-section-header">
                            <i class="fas fa-phone-alt"></i>
                            <h3>Contact Information</h3>
                        </div>
                        <div class="prof-info-list">
                            <div class="prof-info-row">
                                <span class="prof-info-label">Email</span>
                                <span class="prof-info-val">${app.email || '—'}</span>
                            </div>
                            <div class="prof-info-row">
                                <span class="prof-info-label">Mobile Number</span>
                                <span class="prof-info-val">${app.mobile_number || '—'}</span>
                            </div>
                        </div>
                    </div>

                    <!-- Professional Information (locked) -->
                    <div class="prof-section-card">
                        <div class="prof-section-header">
                            <i class="fas fa-microscope"></i>
                            <h3>Professional Information</h3>
                        </div>
                        <div class="prof-info-list">
                            <div class="prof-info-row">
                                <span class="prof-info-label">PRC License No.</span>
                                <span class="prof-info-val">${profile.prc_license_no || '—'}</span>
                            </div>
                            <div class="prof-info-row">
                                <span class="prof-info-label">License Expiry</span>
                                <span class="prof-info-val">${profile.license_expiry ? memberFormatDateTime(profile.license_expiry).split(',').slice(0, 2).join(',') : '—'}</span>
                            </div>
                            <div class="prof-info-row">
                                <span class="prof-info-label">Specialization</span>
                                <span class="prof-info-val">${profile.specialization || '—'}</span>
                            </div>
                            <div class="prof-info-row">
                                <span class="prof-info-label">Employer</span>
                                <span class="prof-info-val">${profile.employer || '—'}</span>
                            </div>
                        </div>
                    </div>

                    <!-- Membership Information (locked) -->
                    <div class="prof-section-card">
                        <div class="prof-section-header">
                            <i class="fas fa-id-badge"></i>
                            <h3>Membership Information</h3>
                        </div>
                        <div class="prof-info-list">
                            <div class="prof-info-row">
                                <span class="prof-info-label">Member ID</span>
                                <span class="prof-info-val">${profile.member_id || '—'}</span>
                            </div>
                            <div class="prof-info-row">
                                <span class="prof-info-label">Chapter</span>
                                <span class="prof-info-val">${app.chapter || '—'}</span>
                            </div>
                            <div class="prof-info-row">
                                <span class="prof-info-label">Date Joined</span>
                                <span class="prof-info-val">${memberFormatDateTime(profile.created_at).split(',').slice(0, 2).join(',')}</span>
                            </div>
                            <div class="prof-info-row">
                                <span class="prof-info-label">Status</span>
                                <span class="trustee-badge badge-approved" style="font-size:11px;">Active</span>
                            </div>
                            <div class="prof-info-row">
                                <span class="prof-info-label">Valid Until</span>
                                <span class="prof-info-val">${profile.valid_until ? memberFormatDateTime(profile.valid_until).split(',').slice(0, 2).join(',') : '—'}</span>
                            </div>
                        </div>
                    </div>

                </div>

                <div style="margin-top:20px;">
                    <button class="action-button secondary-action" onclick="document.getElementById('profAvatarInput').click()">
                        <i class="fas fa-camera"></i> Change Profile Photo
                    </button>
                </div>
            </div>
        `;
    } catch (err) {
        root.innerHTML = '<p style="color:#dc2626;">Failed to load profile: ' + err.message + '</p>';
    }
}

async function memberUploadAvatar(event) {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);

    try {
        await memberApiFetch('/member/profile/avatar', { method: 'POST', body: formData });
        showModal('Profile Photo Updated', 'Your profile photo has been updated.', 'success');
        memberLoadProfile();
        window.dispatchEvent(new Event('pamet:avatar-updated'));
    } catch (err) {
        showModal('Upload Failed', err.message || 'Failed to update profile photo.', 'error');
    } finally {
        event.target.value = '';
    }
}

function toggleProfileDetails(btn) {
    const details = document.getElementById('profileDetails');
    const icon = btn.querySelector('i');
    const isOpen = details.style.display !== 'none';
    details.style.display = isOpen ? 'none' : 'block';
    icon.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(180deg)';
}

async function memberLoadDashboardAnnouncements() {
    const container = document.getElementById('mdbAnnouncementsItems');
    try {
        const anns = await memberApiFetch('/member/announcements');
        if (!container) return;
        if (!anns.length) {
            container.innerHTML = '<p style="color:#6b7280;padding:16px;text-align:center;">No announcements yet.</p>';
            return;
        }
        const limited = anns.slice(0, 3);
        container.innerHTML = limited.map((ann, idx) => {
            const badge = idx === 0 ? '<div class="mdb-ann-badge">NEW</div>' : '<div class="mdb-ann-icon"><i class="fas fa-bullhorn"></i></div>';
            return `<div class="mdb-ann-item" onclick="loadMemberSection('announcements')">
                ${badge}
                <div class="mdb-ann-body">
                    <div class="mdb-ann-title">${ann.title || 'Announcement'}</div>
                    <div class="mdb-ann-date">${memberFormatDateTime(ann.publish_date).split(',').slice(0, 2).join(',')}</div>
                    <div class="mdb-ann-desc">${(ann.body || '').substring(0, 100)}...</div>
                </div>
                <i class="fas fa-chevron-right mdb-ann-arrow"></i>
            </div>`;
        }).join('');
    } catch (err) {
        if (container) container.innerHTML = '<p style="color:#dc2626;padding:16px;text-align:center;">Failed to load announcements.</p>';
    }
}

async function memberLoadDashboardEvents() {
    const container = document.getElementById('mdbEventsItems');
    try {
        const events = await memberApiFetch('/member/events');
        if (!container) return;
        if (!events.length) {
            container.innerHTML = '<p style="color:#6b7280;padding:16px;text-align:center;">No upcoming events.</p>';
            return;
        }
        const limited = events.slice(0, 2);
        container.innerHTML = limited.map(ev => {
            const icon = ev.volunteers_needed ? '<i class="fas fa-hand-holding-heart"></i>' : '<i class="fas fa-calendar-alt"></i>';
            const dateStr = memberFormatDateTime(ev.event_date).split(',').slice(0, 2).join(',');
            return `<div class="mdb-event-item" onclick="loadMemberSection('events')">
                <div class="mdb-event-icon">${icon}</div>
                <div class="mdb-event-body">
                    <div class="mdb-event-title">${ev.title || 'Event'}</div>
                    <div class="mdb-event-date">${dateStr}</div>
                    <div class="mdb-event-loc"><i class="fas fa-map-marker-alt"></i> ${ev.location || 'TBD'}</div>
                </div>
                <i class="fas fa-chevron-right mdb-ann-arrow"></i>
            </div>`;
        }).join('');
    } catch (err) {
        if (container) container.innerHTML = '<p style="color:#dc2626;padding:16px;text-align:center;">Failed to load events.</p>';
    }
}
