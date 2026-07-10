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

// PRO Login Handler
function handlePROLogin(event) {
    event.preventDefault();
    const username = document.getElementById('username').value;
    localStorage.setItem('PROName', username);
    localStorage.setItem('PROLoggedIn', 'true');
    window.location.href = 'PRO-dashboard.html';
}

function checkPROAuth() {
    const isLoggedIn = localStorage.getItem('PROLoggedIn');
    if (!isLoggedIn && window.location.pathname.includes('PRO-dashboard')) {
        window.location.href = 'PRO-login.html';
    }
}

document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('PRO-dashboard')) {
        checkPROAuth();
        initializePRODashboard();
    }
    
    // Add ripple effects to all interactive elements
    setTimeout(addRippleEffects, 100);
});

function initializePRODashboard() {
    const name = localStorage.getItem('PROName') || 'PRO';
    const nameEl = document.getElementById('PROName');
    if (nameEl) nameEl.textContent = name;
    const n1 = document.getElementById('PRONameDisplay');
    const n2 = document.getElementById('PRONameDisplay2');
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
            loadPROSection(this.getAttribute('href').substring(1));
        });
    });

    loadPROSection('dashboard');

    // Preload sidebar badge counts (Manage Events / Manage Volunteer).
    proApiFetch('/pro/events').then(function(events) {
        proEventsCache = events;
        const badge = document.getElementById('manageEventsBadge');
        if (badge) {
            const activeCount = events.filter(function(e) { return e.status !== 'completed' && e.status !== 'cancelled'; }).length;
            if (activeCount > 0) { badge.textContent = activeCount; badge.style.display = ''; } else { badge.style.display = 'none'; }
        }
    }).catch(function() {});
    proApiFetch('/pro/volunteers').then(function(volunteers) {
        const badge = document.getElementById('manageVolunteerBadge');
        if (badge) {
            if (volunteers.length > 0) { badge.textContent = volunteers.length; badge.style.display = ''; } else { badge.style.display = 'none'; }
        }
    }).catch(function() {});
}

function loadPROSection(section) {
    const c = document.getElementById('PROContent');
    
    // Reset animation
    c.style.animation = 'none';
    // Force reflow
    void c.offsetWidth;
    // Reapply animation
    c.style.animation = 'fadeInUp 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards';
    
    switch(section) {
        case 'dashboard':         c.innerHTML = getPRODashboard(); break;
        case 'create-cpd':        c.innerHTML = getCreateCPD(); break;
        case 'manage-cpd':        c.innerHTML = getManageCPD(); break;
        case 'cpd-participants':  c.innerHTML = getCPDParticipants(); break;
        case 'outreach':          c.innerHTML = getOutreachPrograms(); break;
        case 'volunteer':         c.innerHTML = getVolunteerActivities(); break;
        case 'public-announcement': c.innerHTML = getPublicAnnouncement(); break;
        case 'manage-announcements':       c.innerHTML = getManageAnnouncements(); break;
        case 'reports':           c.innerHTML = getOrgReports(); break;
        case 'chatroom':          c.innerHTML = getPROChatroom(); break;
        case 'messages':          c.innerHTML = getPROMessages(); break;
        case 'profile':           c.innerHTML = getPROProfile(); break;
        default:                  c.innerHTML = getPRODashboard();
    }
    
    // Re-add ripple effects to newly created elements
    setTimeout(addRippleEffects, 50);
}

// ── DASHBOARD (real data) ──
let proStatsCache = { totalMembers: 0, activeCpdCount: 0, totalParticipants: 0, announcementsCount: 0, eventsCount: 0 };

async function proLoadDashboardStats() {
    try {
        proStatsCache = await proApiFetch('/pro/stats');
    } catch (err) {
        return;
    }
    const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setText('statActiveCpd', proStatsCache.activeCpdCount);
    setText('statCpdParticipants', proStatsCache.totalParticipants);
    setText('statAnnouncements', proStatsCache.announcementsCount);
    setText('statTotalMembers', proStatsCache.totalMembers);
    setText('cpdWidgetActive', proStatsCache.activeCpdCount);
    setText('cpdWidgetParticipants', proStatsCache.totalParticipants);
    setText('mdbTotalMembers', proStatsCache.totalMembers);
    setText('mdbEventsCount', proStatsCache.eventsCount);
    setText('mdbAnnouncementsCount', proStatsCache.announcementsCount);

    // Upcoming CPD activities list
    const cpdList = document.getElementById('dashboardCpdList');
    if (cpdList) {
        try {
            const activities = await proApiFetch('/pro/cpd-activities');
            const upcoming = activities.filter((a) => a.status !== 'closed').slice(0, 4);
            cpdList.innerHTML = upcoming.length ? upcoming.map((a) =>
                '<div class="ofc-cpd-item">' +
                '<div class="ofc-cpd-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-flask"></i></div>' +
                '<div class="ofc-cpd-body">' +
                '<div class="ofc-cpd-title">' + a.title + '</div>' +
                '<div class="ofc-cpd-meta">' + proFormatDate(a.activity_date) + ' · ' + a.units + ' Units · ' + a.venue + '</div>' +
                '</div>' +
                '<span class="trustee-badge ' + (a.status === 'open' ? 'badge-approved' : 'badge-review') + '" style="font-size:11px;white-space:nowrap;">' + a.status.toUpperCase() + '</span>' +
                '</div>'
            ).join('') : '<p style="font-size:12px;color:#6b7280;padding:10px;">No CPD activities yet.</p>';
        } catch (err) {
            cpdList.innerHTML = '<p style="font-size:12px;color:#dc2626;padding:10px;">Failed to load.</p>';
        }
    }

    // Recent announcements list
    const annList = document.getElementById('dashboardAnnList');
    if (annList) {
        try {
            const anns = await proApiFetch('/pro/announcements');
            const recent = anns.filter((a) => a.status === 'published').slice(0, 3);
            annList.innerHTML = recent.length ? recent.map((a) =>
                '<div class="ofc-ann-item">' +
                '<div class="ofc-cpd-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-bullhorn"></i></div>' +
                '<div class="ofc-cpd-body">' +
                '<div class="ofc-cpd-title">' + a.title + '</div>' +
                '<div class="ofc-cpd-meta">Posted on ' + proFormatDate(a.publish_date) + '</div>' +
                '</div>' +
                '</div>'
            ).join('') : '<p style="font-size:12px;color:#6b7280;padding:10px;">No announcements yet.</p>';
        } catch (err) {
            annList.innerHTML = '<p style="font-size:12px;color:#dc2626;padding:10px;">Failed to load.</p>';
        }
    }
}

function getPRODashboard() {
    const name = localStorage.getItem('PROName') || 'PRO';
    setTimeout(proLoadDashboardStats, 0);
    
    return `
        <!-- STAT CARDS ROW -->
        <div class="mdb-stats-row" style="grid-template-columns:repeat(4,1fr);">
            <div class="mdb-stat-card">
                <div class="mdb-stat-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-calendar-check"></i></div>
                <div class="mdb-stat-body">
                    <div class="mdb-stat-value" style="color:#0c4206;" id="statActiveCpd">—</div>
                    <div class="mdb-stat-label">Active CPD Activities</div>
                </div>
            </div>
            <div class="mdb-stat-card">
                <div class="mdb-stat-icon" style="background:#dbeafe;color:#2563eb;"><i class="fas fa-users"></i></div>
                <div class="mdb-stat-body">
                    <div class="mdb-stat-value" id="statCpdParticipants">—</div>
                    <div class="mdb-stat-label">CPD Participants</div>
                </div>
            </div>

            <div class="mdb-stat-card">
                <div class="mdb-stat-icon" style="background:#fce7f3;color:#db2777;"><i class="fas fa-bullhorn"></i></div>
                <div class="mdb-stat-body">
                    <div class="mdb-stat-value" id="statAnnouncements">—</div>
                    <div class="mdb-stat-label">Posted Announcements</div>
                </div>
            </div>
            <div class="mdb-stat-card">
                <div class="mdb-stat-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-user-friends"></i></div>
                <div class="mdb-stat-body">
                    <div class="mdb-stat-value" id="statTotalMembers">—</div>
                    <div class="mdb-stat-label">Total Members</div>
                </div>
            </div>
        </div>

        <!-- MIDDLE ROW: Membership Overview | CPD Rate -->
        <div class="mdb-middle-row" style="grid-template-columns:0.8fr 1fr;">

            <!-- Membership Overview -->
            <div class="mdb-panel" style="padding:18px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
                    <div style="display:flex;align-items:center;gap:10px;">
                        <div style="width:40px;height:40px;border-radius:10px;background:#ecfdf5;display:flex;align-items:center;justify-content:center;">
                            <i class="fas fa-users" style="color:#0c4206;font-size:18px;"></i>
                        </div>
                        <div>
                            <h3 style="font-size:14px;font-weight:700;color:#1f2937;margin:0;">Membership Overview</h3>
                            <p style="font-size:11px;color:#6b7280;margin:2px 0 0 0;">A quick snapshot of your membership status.</p>
                        </div>
                    </div>
                    <button style="background:none;border:none;cursor:pointer;color:#6b7280;font-size:16px;">
                        <i class="fas fa-ellipsis-v"></i>
                    </button>
                </div>
                
                <!-- Total Members Section -->
                <div style="background:#f9fafb;border-radius:10px;padding:14px;margin-bottom:14px;position:relative;overflow:hidden;">
                    <div style="position:absolute;right:-10px;bottom:-10px;opacity:0.1;">
                        <i class="fas fa-users" style="font-size:80px;color:#0c4206;"></i>
                    </div>
                    <div style="position:relative;">
                        <p style="font-size:10px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;margin:0 0 6px 0;">Total Members</p>
                        <h2 style="font-size:36px;font-weight:800;color:#0c4206;margin:0 0 2px 0;" id="mdbTotalMembers">—</h2>
                        <p style="font-size:11px;color:#6b7280;margin:0;">Active Members</p>
                    </div>
                </div>

                <!-- Stats Grid -->
                <div style="display:grid;grid-template-columns:1fr;gap:10px;margin-bottom:14px;">
                    <div style="display:flex;align-items:center;gap:10px;background:#f9fafb;padding:10px;border-radius:10px;">
                        <div style="width:34px;height:34px;border-radius:8px;background:#ecfdf5;display:flex;align-items:center;justify-content:center;">
                            <i class="fas fa-calendar-check" style="color:#0c4206;font-size:15px;"></i>
                        </div>
                        <div style="flex:1;">
                            <p style="font-size:12px;font-weight:600;color:#1f2937;margin:0;">Active/Upcoming Events</p>
                            <p style="font-size:11px;color:#6b7280;margin:1px 0 0 0;">Outreach programs currently open</p>
                        </div>
                        <div style="display:flex;align-items:center;gap:6px;">
                            <span style="font-size:20px;font-weight:800;color:#0c4206;" id="mdbEventsCount">—</span>
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:10px;background:#f9fafb;padding:10px;border-radius:10px;">
                        <div style="width:34px;height:34px;border-radius:8px;background:#fce7f3;display:flex;align-items:center;justify-content:center;">
                            <i class="fas fa-bullhorn" style="color:#db2777;font-size:15px;"></i>
                        </div>
                        <div style="flex:1;">
                            <p style="font-size:12px;font-weight:600;color:#1f2937;margin:0;">Published Announcements</p>
                            <p style="font-size:11px;color:#6b7280;margin:1px 0 0 0;">Currently visible to members</p>
                        </div>
                        <div style="display:flex;align-items:center;gap:6px;">
                            <span style="font-size:20px;font-weight:800;color:#db2777;" id="mdbAnnouncementsCount">—</span>
                        </div>
                    </div>
                </div>

                <!-- Bottom Section -->
                <div style="display:flex;align-items:center;gap:10px;background:#f0fdf4;padding:12px;border-radius:10px;">
                    <div style="width:36px;height:36px;border-radius:8px;background:#ecfdf5;display:flex;align-items:center;justify-content:center;">
                        <i class="fas fa-shield-halved" style="color:#0c4206;font-size:17px;"></i>
                    </div>
                    <div style="flex:1;">
                        <p style="font-size:12px;font-weight:600;color:#1f2937;margin:0;">Keeping Our Community Strong</p>
                        <p style="font-size:11px;color:#6b7280;margin:1px 0 0 0;">Thank you for being part of PAMET Cavite. Together, we grow stronger.</p>
                    </div>
                </div>
            </div>

            <!-- CPD Participation Overview -->
            <div class="mdb-panel" style="padding:18px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                        <div style="width:32px;height:32px;border-radius:7px;background:#ecfdf5;display:flex;align-items:center;justify-content:center;">
                            <i class="fas fa-chart-pie" style="color:#0c4206;font-size:14px;"></i>
                        </div>
                        <h3 style="font-size:14px;font-weight:700;color:#1f2937;margin:0;">CPD Participation Overview</h3>
                    </div>
                    <a style="font-size:11px;font-weight:600;color:#0c4206;text-decoration:none;cursor:pointer;" onclick="loadPROSection('reports');">View report →</a>
                </div>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;">
                    <div style="background:#f9fafb;border-radius:10px;padding:14px;text-align:center;">
                        <div style="font-size:28px;font-weight:800;color:#0c4206;" id="cpdWidgetActive">—</div>
                        <div style="font-size:11px;color:#6b7280;margin-top:2px;">Active/Upcoming Activities</div>
                    </div>
                    <div style="background:#f9fafb;border-radius:10px;padding:14px;text-align:center;">
                        <div style="font-size:28px;font-weight:800;color:#2563eb;" id="cpdWidgetParticipants">—</div>
                        <div style="font-size:11px;color:#6b7280;margin-top:2px;">Total Participants</div>
                    </div>
                </div>

                <!-- View Participants Button -->
                <button style="width:100%;background:#0c4206;color:white;border:none;padding:10px;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:7px;" onclick="loadPROSection('cpd-participants');">
                    <i class="fas fa-users"></i> View Participants
                </button>
            </div>


        </div>

        <!-- BOTTOM ROW: Upcoming CPD Activities | Announcements | Calendar -->
        <div class="ofc-bottom-row">

            <!-- Upcoming CPD Activities -->
            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-calendar-alt"></i> Upcoming CPD Activities</span>
                    <a class="mdb-view-all" onclick="document.querySelectorAll('.expanded-nav-item').forEach(n=>n.classList.remove('active')); document.querySelector('[href=\'#manage-cpd\']').classList.add('active'); loadPROSection('manage-cpd');">View all →</a>
                </div>
                <div class="ofc-cpd-list" id="dashboardCpdList">
                    <p style="font-size:12px;color:#6b7280;padding:10px;">Loading…</p>
                </div>
            </div>

            <!-- Recent Announcements -->
            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-bullhorn"></i> Recent Announcements</span>
                    <a class="mdb-view-all" onclick="loadPROSection('manage-announcements');">View all →</a>
                </div>
                <div class="ofc-cpd-list" id="dashboardAnnList">
                    <p style="font-size:12px;color:#6b7280;padding:10px;">Loading…</p>
                </div>
                <a class="mdb-view-all" style="display:block;margin-top:14px;font-size:13px;" onclick="loadPROSection('public-announcement');">Post Announcement →</a>
            </div>

            <!-- Chapter Calendar -->
            <div class="mdb-panel">
                <div class="mdb-panel-header">
                    <span><i class="fas fa-calendar"></i> Chapter Calendar</span>
                    <a class="mdb-view-all">View calendar →</a>
                </div>
                <div class="ofc-calendar">
                    <div class="ofc-cal-nav">
                        <button class="ofc-cal-btn"><i class="fas fa-chevron-left"></i></button>
                        <span class="ofc-cal-month">July 2026</span>
                        <button class="ofc-cal-btn"><i class="fas fa-chevron-right"></i></button>
                    </div>
                    <div class="ofc-cal-grid">
                        <div class="ofc-cal-head">SUN</div><div class="ofc-cal-head">MON</div><div class="ofc-cal-head">TUE</div><div class="ofc-cal-head">WED</div><div class="ofc-cal-head">THU</div><div class="ofc-cal-head">FRI</div><div class="ofc-cal-head">SAT</div>
                        <div class="ofc-cal-day prev">29</div><div class="ofc-cal-day prev">30</div><div class="ofc-cal-day">1</div><div class="ofc-cal-day">2</div><div class="ofc-cal-day">3</div><div class="ofc-cal-day">4</div><div class="ofc-cal-day">5</div>
                        <div class="ofc-cal-day">6</div><div class="ofc-cal-day">7</div><div class="ofc-cal-day">8</div><div class="ofc-cal-day">9</div><div class="ofc-cal-day">10</div><div class="ofc-cal-day">11</div><div class="ofc-cal-day event-dot">12</div>
                        <div class="ofc-cal-day">13</div><div class="ofc-cal-day">14</div><div class="ofc-cal-day">15</div><div class="ofc-cal-day">16</div><div class="ofc-cal-day cpd-dot">17</div><div class="ofc-cal-day">18</div><div class="ofc-cal-day">19</div>
                        <div class="ofc-cal-day today">20</div><div class="ofc-cal-day">21</div><div class="ofc-cal-day">22</div><div class="ofc-cal-day">23</div><div class="ofc-cal-day">24</div><div class="ofc-cal-day deadline-dot">25</div><div class="ofc-cal-day">26</div>
                        <div class="ofc-cal-day">27</div><div class="ofc-cal-day">28</div><div class="ofc-cal-day">29</div><div class="ofc-cal-day">30</div><div class="ofc-cal-day event-dot">31</div><div class="ofc-cal-day next">1</div><div class="ofc-cal-day next">2</div>
                    </div>
                    <div class="ofc-cal-legend">
                        <span><span class="ofc-dot green"></span> Events</span>
                        <span><span class="ofc-dot blue"></span> CPD Activities</span>
                        <span><span class="ofc-dot orange"></span> Deadlines</span>
                    </div>
                </div>
            </div>


        </div>
    `;
}

// ── CREATE CPD ACTIVITY ──
function getCreateCPD() {
    return `
        <h1 class="page-title">Create CPD Activity</h1>
        <p class="page-subtitle">Set up a new CPD activity for PAMET Cavite Chapter members.</p>

        <div style="display:flex;justify-content:center;padding:40px;">
            <button class="action-button primary-action" onclick="openCPDModal()">
                <i class="fas fa-plus-circle"></i> Create New CPD Activity
            </button>
        </div>
    `;
}

function openCPDModal(cpdData = null) {
    editingActivityId = cpdData ? cpdData.id : null;
    if (!document.getElementById('cpdModal')) createCPDModal();
    
    const modal = document.getElementById('cpdModal');
    const titleEl = document.getElementById('cpdModalTitle');
    const headingEl = document.getElementById('cpdModalHeading');
    
    if (cpdData) {
        titleEl.textContent = cpdData.title;
        headingEl.textContent = 'Edit CPD Activity';
        document.getElementById('cpdTitle').value = cpdData.title || '';
        document.getElementById('cpdUnits').value = cpdData.units || '';
        document.getElementById('cpdDate').value = cpdData.activity_date || '';
        document.getElementById('cpdStartTime').value = cpdData.start_time || '';
        document.getElementById('cpdEndTime').value = cpdData.end_time || '';
        document.getElementById('cpdVenue').value = cpdData.venue || '';
        document.getElementById('cpdCapacity').value = cpdData.capacity || '';
        document.getElementById('cpdStatus').value = cpdData.status || 'upcoming';
        document.getElementById('cpdDescription').value = cpdData.description || '';
        const preview = document.getElementById('cpdImagePreview');
        if (cpdData.image_path) {
            proApiFetch('/pro/documents/signed-url?path=' + encodeURIComponent(cpdData.image_path))
                .then((r) => { document.getElementById('cpdPreviewImg').src = r.url; preview.style.display = 'block'; })
                .catch(() => {});
        } else {
            preview.style.display = 'none';
        }
    } else {
        titleEl.textContent = 'Create New CPD Activity';
        headingEl.textContent = 'Create New CPD Activity';
        document.getElementById('cpdForm').reset();
        document.getElementById('cpdImagePreview').style.display = 'none';
    }
    
    // Add drag and drop functionality for image upload
    const uploadArea = document.getElementById('cpdImageUpload');
    uploadArea.addEventListener('dragover', function(e) {
        e.preventDefault();
        this.style.borderColor = '#1a7f64';
        this.style.backgroundColor = '#ecfdf5';
    });
    uploadArea.addEventListener('dragleave', function(e) {
        e.preventDefault();
        this.style.borderColor = '#d1d5db';
        this.style.backgroundColor = 'transparent';
    });
    uploadArea.addEventListener('drop', function(e) {
        e.preventDefault();
        this.style.borderColor = '#d1d5db';
        this.style.backgroundColor = 'transparent';
        if (e.dataTransfer.files.length) {
            document.getElementById('cpdImageInput').files = e.dataTransfer.files;
            previewCPDImage({ target: { files: e.dataTransfer.files } });
        }
    });
    
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeCPDModal() {
    editingActivityTitle = null;
    const modal = document.getElementById('cpdModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

function createCPDModal() {
    const html = `
        <div id="cpdModal" class="modal" onclick="if(event.target===this)closeCPDModal()">
            <div class="modal-content" style="max-width:1000px;max-height:95vh;">
                <button class="modal-close" onclick="closeCPDModal()"><i class="fas fa-times"></i></button>
                <div style="padding:30px 40px;overflow-y:auto;max-height:95vh;">
                    <h2 id="cpdModalHeading" style="font-size:24px;font-weight:700;color:#0c4206;margin-bottom:6px;">
                        <i class="fas fa-calendar-check" style="color:#0c4206;margin-right:8px;"></i>Create New CPD Activity
                    </h2>
                    <p id="cpdModalTitle" style="font-size:14px;color:#6b7280;margin-bottom:24px;">Set up a new CPD activity for members</p>
                    
                    <form id="cpdForm" class="member-form" onsubmit="submitCPD(event)">
                        <div class="form-group">
                            <label>Activity Title</label>
                            <input id="cpdTitle" type="text" placeholder="e.g. Laboratory Safety and Biosafety Management" required
                                   style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label>CPD Units</label>
                                <input id="cpdUnits" type="number" step="0.5" min="0.5" placeholder="e.g. 3.5" required
                                       style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                            </div>
                            <div class="form-group">
                                <label>Status</label>
                                <select id="cpdStatus" class="trustee-select" style="width:100%;padding:10px 14px;">
                                    <option value="upcoming">Upcoming</option>
                                    <option value="open">Open</option>
                                    <option value="closed">Closed</option>
                                </select>
                            </div>
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label>Date</label>
                                <input id="cpdDate" type="date" required
                                       style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                            </div>
                            <div class="form-group">
                                <label>Capacity</label>
                                <input id="cpdCapacity" type="number" placeholder="e.g. 100"
                                       style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                            </div>
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label>Start Time</label>
                                <input id="cpdStartTime" type="time"
                                       style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                            </div>
                            <div class="form-group">
                                <label>End Time</label>
                                <input id="cpdEndTime" type="time"
                                       style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Venue / Mode</label>
                            <input id="cpdVenue" type="text" placeholder="e.g. Online / Venue Name, City" required
                                   style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                        </div>

                        <div class="form-group">
                            <label>Description</label>
                            <textarea id="cpdDescription" rows="4" placeholder="Describe the CPD activity, topics covered, and learning objectives..."
                                      style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;resize:vertical;"></textarea>
                        </div>

                        <div class="form-group">
                            <label>Upload Image (optional)</label>
                            <div id="cpdImageUpload" class="announcement-upload-area"
                                 onclick="document.getElementById('cpdImageInput').click()" style="border:2px dashed #d1d5db;border-radius:12px;padding:30px;text-align:center;cursor:pointer;transition:all 0.3s;">
                                <i class="fas fa-cloud-upload-alt" style="font-size:36px;color:#9ca3af;margin-bottom:12px;"></i>
                                <div style="font-size:14px;color:#4b5563;font-weight:600;">Click to upload or drag & drop</div>
                                <div style="font-size:12px;color:#9ca3af;margin-top:6px;">JPG, PNG • Max 5MB</div>
                            </div>
                            <input type="file" id="cpdImageInput" accept="image/*" style="display:none;" onchange="previewCPDImage(event)">
                            <div id="cpdImagePreview" style="margin-top:16px;display:none;">
                                <img id="cpdPreviewImg" style="width:100%;border-radius:8px;max-height:200px;object-fit:cover;">
                            </div>
                        </div>

                        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:20px;">
                            <button type="submit" class="action-button primary-action">
                                <i class="fas fa-save"></i> Save Activity
                            </button>
                            <button type="button" class="action-button secondary-action" onclick="closeCPDModal()">
                                <i class="fas fa-times"></i> Cancel
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
}

async function submitCPD(e) {
    e.preventDefault();

    const title = document.getElementById('cpdTitle').value.trim();
    const units = document.getElementById('cpdUnits').value;
    const venue = document.getElementById('cpdVenue').value.trim();
    const activityDate = document.getElementById('cpdDate').value;

    if (!title || !units || !venue || !activityDate) {
        showModal('Missing Information', 'Please fill in the activity title, units, venue, and date.', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('units', units);
    formData.append('venue', venue);
    formData.append('activityDate', activityDate);
    formData.append('startTime', document.getElementById('cpdStartTime').value);
    formData.append('endTime', document.getElementById('cpdEndTime').value);
    formData.append('capacity', document.getElementById('cpdCapacity').value);
    formData.append('status', document.getElementById('cpdStatus').value);
    formData.append('description', document.getElementById('cpdDescription').value);

    const imageFile = document.getElementById('cpdImageInput').files[0];
    if (imageFile) formData.append('image', imageFile);

    try {
        if (editingActivityId) {
            await proApiFetch('/pro/cpd-activities/' + editingActivityId, { method: 'PATCH', body: formData });
            showModal('Activity Updated', 'CPD Activity "' + title + '" has been updated successfully.', 'success');
        } else {
            await proApiFetch('/pro/cpd-activities', { method: 'POST', body: formData });
            showModal('Activity Created', 'CPD Activity "' + title + '" has been created successfully.', 'success');
        }
        closeCPDModal();
        loadPROSection('manage-cpd');
    } catch (err) {
        showModal('Error', err.message || 'Failed to save CPD activity.', 'error');
    }
}

function previewCPDImage(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById('cpdPreviewImg').src = e.target.result;
            document.getElementById('cpdImagePreview').style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
}

// Drag and drop for CPD image
document.addEventListener('DOMContentLoaded', () => {
    // Add event listeners when modal is opened
});

// ── MANAGE CPD ACTIVITIES (real data) ──
let cpdActivitiesCache = [];
let editingActivityId = null;

function getManageCPD() {
    setTimeout(proLoadCPDActivities, 0);
    return `
        <h1 class="page-title">Manage CPD Activities</h1>
        <p class="page-subtitle">Edit, update, or cancel existing CPD activities.</p>

        <div style="display:flex;justify-content:flex-end;margin-bottom:24px;">
            <button class="action-button primary-action" onclick="openCPDModal()">
                <i class="fas fa-plus-circle"></i> New CPD Activity
            </button>
        </div>

        <div class="trustee-table-wrapper">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>Title</th>
                        <th>Date</th>
                        <th>Units</th>
                        <th>Venue</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody id="cpdActivitiesTableBody">
                    <tr><td colspan="6" style="text-align:center;padding:24px;color:#6b7280;">Loading CPD activities…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

async function proLoadCPDActivities() {
    const tbody = document.getElementById('cpdActivitiesTableBody');
    try {
        const activities = await proApiFetch('/pro/cpd-activities');
        cpdActivitiesCache = activities;
        if (!tbody) return;

        if (!activities.length) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;color:#6b7280;">No CPD activities yet. Click "New CPD Activity" to create one.</td></tr>';
            return;
        }

        let statusBadgeClass = { open: 'badge-approved', upcoming: 'badge-review', closed: 'badge-pending' };
        tbody.innerHTML = activities.map((a) =>
            '<tr>' +
            '<td>' + a.title + '</td>' +
            '<td>' + proFormatDate(a.activity_date) + '</td>' +
            '<td>' + a.units + '</td>' +
            '<td>' + a.venue + '</td>' +
            '<td><span class="trustee-badge ' + (statusBadgeClass[a.status] || 'badge-review') + '">' + a.status.toUpperCase() + '</span></td>' +
            '<td>' +
            '<div style="display:flex;gap:6px;">' +
            '<button class="trustee-action-btn" onclick="openEditCPDModal(\'' + a.id + '\')"><i class="fas fa-edit"></i> Edit</button>' +
            '<button class="trustee-action-btn" onclick="viewCPDParticipants(\'' + a.id + '\')"><i class="fas fa-users"></i> Participants</button>' +
            (a.status !== 'closed' ? '<button class="trustee-action-btn reject-btn" onclick="cancelActivity(\'' + a.id + '\')"><i class="fas fa-ban"></i></button>' : '') +
            '</div>' +
            '</td>' +
            '</tr>'
        ).join('');
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;color:#dc2626;">Failed to load CPD activities.</td></tr>';
    }
}

function openEditCPDModal(id) {
    const activity = cpdActivitiesCache.find((a) => a.id === id);
    if (activity) {
        openCPDModal(activity);
    } else {
        showModal('Error', 'Activity not found.', 'error');
    }
}

function viewCPDParticipants(activityId) {
    document.querySelectorAll('.expanded-nav-item').forEach((n) => n.classList.remove('active'));
    const nav = document.querySelector('[href="#cpd-participants"]');
    if (nav) nav.classList.add('active');
    proParticipantsActivityFilter = activityId;
    loadPROSection('cpd-participants');
}

async function cancelActivity(id) {
    try {
        await proApiFetch('/pro/cpd-activities/' + id, { method: 'DELETE' });
        showModal('Activity Cancelled', 'The CPD activity has been cancelled. Registered members will no longer see it as open.', 'warning');
        proLoadCPDActivities();
    } catch (err) {
        showModal('Error', err.message || 'Failed to cancel activity.', 'error');
    }
}

// ── CPD PARTICIPANT RECORDS (real data) ──
let cpdParticipantsCache = [];
let proParticipantsActivityFilter = 'All Activities';
let proParticipantsCertFilter = 'All';
let proParticipantsSearchTerm = '';
const certFilters = ['All', 'registered', 'attended', 'absent'];
let uploadingParticipantId = null;
let pendingCertificateFile = null;

function applyParticipantFilters() {
    let data = [...cpdParticipantsCache];

    if (proParticipantsSearchTerm) {
        const term = proParticipantsSearchTerm.toLowerCase();
        data = data.filter((p) => {
            const name = (p.users && p.users.full_name) || '';
            const email = (p.users && p.users.email) || '';
            return name.toLowerCase().includes(term) || email.toLowerCase().includes(term);
        });
    }

    if (proParticipantsActivityFilter !== 'All Activities') {
        data = data.filter((p) => p.cpd_activity_id === proParticipantsActivityFilter);
    }

    if (proParticipantsCertFilter !== 'All') {
        data = data.filter((p) => p.attendance_status === proParticipantsCertFilter);
    }

    return data;
}

function generateParticipantRows() {
    const filteredData = applyParticipantFilters();

    if (!filteredData.length) {
        return '<tr><td colspan="6" style="text-align:center;padding:24px;color:#6b7280;">No participants found.</td></tr>';
    }

    const attendanceBadge = { registered: 'background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe;', attended: 'background:#ecfdf5;color:#065f46;border-color:#a7f3d0;', absent: 'background:#fef2f2;color:#991b1b;border-color:#fecaca;' };

    return filteredData.map((p) => {
        const name = (p.users && p.users.full_name) || 'Unknown Member';
        const initials = name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
        const activityTitle = (p.cpd_activities && p.cpd_activities.title) || '—';
        const activityDate = p.cpd_activities ? proFormatDate(p.cpd_activities.activity_date) : '—';
        const units = p.cpd_activities ? p.cpd_activities.units : '—';
        const status = p.attendance_status || 'registered';
        const hasCert = !!p.certificate_path;

        return (
            '<tr style="background:#ffffff;border-bottom:1px solid #f3f4f6;">' +
            '<td style="padding:16px;">' +
            '<div style="display:flex;align-items:center;gap:12px;">' +
            '<div style="width:40px;height:40px;border-radius:50%;background:#6b7280;color:#ffffff;font-weight:700;display:flex;align-items:center;justify-content:center;font-size:14px;">' + initials + '</div>' +
            '<div><div style="font-weight:700;color:#111827;font-size:14px;">' + name + '</div><div style="font-size:12px;color:#6b7280;">' + ((p.users && p.users.email) || '') + '</div></div>' +
            '</div></td>' +
            '<td style="padding:16px;"><div style="font-size:14px;color:#111827;">' + activityTitle + '</div></td>' +
            '<td style="padding:16px;"><div style="font-size:14px;color:#4b5563;"><i class="fas fa-calendar" style="font-size:12px;margin-right:6px;"></i>' + activityDate + '</div></td>' +
            '<td style="padding:16px;"><div style="font-weight:700;color:#111827;font-size:14px;">' + units + '</div></td>' +
            '<td style="padding:16px;">' +
            '<div style="display:flex;flex-direction:column;gap:8px;align-items:flex-start;">' +
            '<span style="padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700;border:1px solid;' + (attendanceBadge[status] || attendanceBadge.registered) + '">' + status.toUpperCase() + '</span>' +
            '<select onchange="confirmAttendanceChange(\'' + p.id + '\', this.value)" style="padding:6px 10px;border-radius:8px;border:1px solid #e5e7eb;font-size:12px;font-weight:600;cursor:pointer;background:#ffffff;min-width:130px;color:#6b7280;">' +
            '<option value="" disabled selected>Change Status</option>' +
            '<option value="attended" ' + (status === 'attended' ? 'disabled' : '') + '>Attended</option>' +
            '<option value="absent" ' + (status === 'absent' ? 'disabled' : '') + '>Absent</option>' +
            '</select>' +
            '</div></td>' +
            '<td style="padding:16px;">' +
            '<div style="display:flex;flex-direction:column;gap:8px;align-items:flex-start;">' +
            '<span style="padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700;border:1px solid;' + (hasCert ? 'background:#ecfdf5;color:#065f46;border-color:#a7f3d0;' : 'background:#fff7ed;color:#9a3412;border-color:#fed7aa;') + '">' +
            '<i class="fas fa-check" style="margin-right:4px;"></i>' + (hasCert ? 'Issued' : 'Pending') + '</span>' +
            (status === 'attended' && !hasCert ? '<button class="action-button primary-action" onclick="openCertificateUploadModal(\'' + p.id + '\')" style="padding:6px 12px;font-size:12px;display:flex;align-items:center;gap:6px;width:fit-content;"><i class="fas fa-upload"></i> Upload</button>' : '') +
            '</div></td>' +
            '</tr>'
        );
    }).join('');
}

function getCPDParticipants() {
    setTimeout(proLoadCPDParticipants, 0);
    return `
        <h1 class="page-title">CPD Participant Records</h1>
        <p class="page-subtitle">Monitor member participation and attendance across all CPD activities.</p>

        <div class="mdb-panel" style="margin-bottom:24px;padding:20px;">
            <div style="display:flex;gap:20px;flex-wrap:wrap;align-items:flex-end;">
                <div class="form-group" style="margin-bottom:0;flex:2;min-width:250px;">
                    <label style="display:block;margin-bottom:8px;font-weight:700;color:#1f2937;font-size:13px;">Search by Name or Email</label>
                    <div style="position:relative;">
                        <i class="fas fa-search" style="position:absolute;left:14px;top:50%;transform:translateY(-50%);color:#9ca3af;font-size:14px;"></i>
                        <input type="text" id="searchInput" placeholder="Search name or email..." oninput="filterParticipants()" style="width:100%;padding:10px 14px 10px 40px;border-radius:8px;border:1px solid #d1d5db;font-size:14px;background:#ffffff;">
                    </div>
                </div>
                <div class="form-group" style="margin-bottom:0;flex:1;min-width:200px;">
                    <label style="display:block;margin-bottom:8px;font-weight:700;color:#1f2937;font-size:13px;">CPD Activity</label>
                    <select id="activityFilterSelect" class="trustee-select" onchange="filterParticipants()" style="width:100%;">
                        <option value="All Activities">All Activities</option>
                    </select>
                </div>
                <div class="form-group" style="margin-bottom:0;flex:1;min-width:200px;">
                    <label style="display:block;margin-bottom:8px;font-weight:700;color:#1f2937;font-size:13px;">Attendance Status</label>
                    <select id="certFilterSelect" class="trustee-select" onchange="filterParticipants()" style="width:100%;">
                        <option value="All">All</option>
                        <option value="registered">Registered</option>
                        <option value="attended">Attended</option>
                        <option value="absent">Absent</option>
                    </select>
                </div>
                <div style="display:flex;align-items:center;gap:8px;padding:12px 16px;background:#dcfce7;border-radius:8px;">
                    <i class="fas fa-users" style="color:#166534;font-size:16px;"></i>
                    <span style="font-weight:700;color:#166534;font-size:14px;">Total: <span id="registeredCount">0</span></span>
                </div>
            </div>
        </div>

        <div style="background:#ffffff;border-radius:16px;box-shadow:0 1px 3px rgba(0,0,0,0.1);overflow:hidden;">
            <table style="width:100%;border-collapse:collapse;">
                <thead>
                    <tr style="background:#f9fafb;border-bottom:1px solid #e5e7eb;">
                        <th style="text-align:left;padding:14px 16px;font-size:12px;font-weight:800;color:#374151;text-transform:uppercase;letter-spacing:0.5px;">Member</th>
                        <th style="text-align:left;padding:14px 16px;font-size:12px;font-weight:800;color:#374151;text-transform:uppercase;letter-spacing:0.5px;">CPD Activity</th>
                        <th style="text-align:left;padding:14px 16px;font-size:12px;font-weight:800;color:#374151;text-transform:uppercase;letter-spacing:0.5px;">Date</th>
                        <th style="text-align:left;padding:14px 16px;font-size:12px;font-weight:800;color:#374151;text-transform:uppercase;letter-spacing:0.5px;">Units</th>
                        <th style="text-align:left;padding:14px 16px;font-size:12px;font-weight:800;color:#374151;text-transform:uppercase;letter-spacing:0.5px;">Attendance</th>
                        <th style="text-align:left;padding:14px 16px;font-size:12px;font-weight:800;color:#374151;text-transform:uppercase;letter-spacing:0.5px;">Certificate</th>
                    </tr>
                </thead>
                <tbody id="participantsTableBody">
                    <tr><td colspan="6" style="text-align:center;padding:24px;color:#6b7280;">Loading participants…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

async function proLoadCPDParticipants() {
    try {
        const [participants, activities] = await Promise.all([
            proApiFetch('/pro/cpd-participants'),
            proApiFetch('/pro/cpd-activities')
        ]);
        cpdParticipantsCache = participants;
        cpdActivitiesCache = activities;

        const activitySelect = document.getElementById('activityFilterSelect');
        if (activitySelect) {
            activitySelect.innerHTML = '<option value="All Activities">All Activities</option>' +
                activities.map((a) => '<option value="' + a.id + '" ' + (proParticipantsActivityFilter === a.id ? 'selected' : '') + '>' + a.title + '</option>').join('');
        }

        renderParticipantsTable();
    } catch (err) {
        const tbody = document.getElementById('participantsTableBody');
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;color:#dc2626;">Failed to load participants.</td></tr>';
    }
}

function renderParticipantsTable() {
    const tbody = document.getElementById('participantsTableBody');
    if (tbody) tbody.innerHTML = generateParticipantRows();
    const countSpan = document.getElementById('registeredCount');
    if (countSpan) countSpan.textContent = applyParticipantFilters().length;
}

function filterParticipants() {
    const activitySelect = document.getElementById('activityFilterSelect');
    const certSelect = document.getElementById('certFilterSelect');
    const searchInput = document.getElementById('searchInput');

    if (activitySelect) proParticipantsActivityFilter = activitySelect.value;
    if (certSelect) proParticipantsCertFilter = certSelect.value;
    if (searchInput) proParticipantsSearchTerm = searchInput.value;

    renderParticipantsTable();
}

let pendingAttendanceChange = { participantId: null, newStatus: null };

function confirmAttendanceChange(participantId, newStatus) {
    if (!newStatus) return;

    const participant = cpdParticipantsCache.find((p) => p.id === participantId);
    if (!participant) return;

    pendingAttendanceChange = { participantId, newStatus };

    if (!document.getElementById('attendanceConfirmationModal')) createAttendanceConfirmationModal();

    document.getElementById('attendConfirmParticipantName').textContent = (participant.users && participant.users.full_name) || 'this member';
    document.getElementById('attendConfirmActivityName').textContent = (participant.cpd_activities && participant.cpd_activities.title) || '—';
    document.getElementById('attendConfirmNewStatus').textContent = newStatus;
    document.getElementById('attendConfirmCurrentStatus').textContent = participant.attendance_status;

    document.getElementById('attendanceConfirmationModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function createAttendanceConfirmationModal() {
    const html = `
        <div id="attendanceConfirmationModal" class="modal" onclick="if(event.target===this)closeAttendanceConfirmationModal()">
            <div class="modal-content" style="max-width:480px;">
                <button class="modal-close" onclick="closeAttendanceConfirmationModal()"><i class="fas fa-times"></i></button>
                <div style="padding:32px;text-align:center;">
                    <div style="width:72px;height:72px;background:#dbeafe;border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 20px;">
                        <i class="fas fa-calendar-check" style="font-size:36px;color:#1d4ed8;"></i>
                    </div>
                    <h2 style="font-size:20px;font-weight:800;color:#1f2937;margin-bottom:8px;">Confirm Attendance Change</h2>
                    <p style="font-size:14px;color:#6b7280;margin-bottom:24px;line-height:1.6;">
                        Are you sure you want to change <strong id="attendConfirmParticipantName" style="color:#0c4206;font-size:15px;"></strong>'s attendance?
                        <br><span style="font-size:13px;">Activity: <strong id="attendConfirmActivityName" style="color:#1f2937;"></strong></span>
                        <br><span style="font-size:13px;">From: <strong id="attendConfirmCurrentStatus" style="color:#6b7280;"></strong> To: <strong id="attendConfirmNewStatus" style="color:#0c4206;"></strong></span>
                    </p>
                    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
                        <button type="button" class="action-button primary-action" onclick="confirmAttendance()" style="padding:12px 28px;font-size:14px;">
                            <i class="fas fa-check"></i> Yes, Change
                        </button>
                        <button type="button" class="action-button secondary-action" onclick="closeAttendanceConfirmationModal()" style="padding:12px 28px;font-size:14px;">
                            <i class="fas fa-times"></i> Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
}

async function confirmAttendance() {
    const { participantId, newStatus } = pendingAttendanceChange;
    try {
        await proApiFetch('/pro/cpd-participants/' + participantId, { method: 'PATCH', json: { attendanceStatus: newStatus } });
        closeAttendanceConfirmationModal();
        showModal('Attendance Updated', 'Attendance has been marked as ' + newStatus + '.', 'success');
        proLoadCPDParticipants();
    } catch (err) {
        showModal('Error', err.message || 'Failed to update attendance.', 'error');
    }
}

function closeAttendanceConfirmationModal() {
    pendingAttendanceChange = { participantId: null, newStatus: null };
    const modal = document.getElementById('attendanceConfirmationModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

function openCertificateUploadModal(participantId) {
    uploadingParticipantId = participantId;
    pendingCertificateFile = null;

    if (!document.getElementById('certificateUploadModal')) createCertificateUploadModal();

    const participant = cpdParticipantsCache.find((p) => p.id === participantId);
    if (participant) {
        document.getElementById('certUploadParticipantName').textContent = (participant.users && participant.users.full_name) || 'this member';
        document.getElementById('certUploadActivityName').textContent = (participant.cpd_activities && participant.cpd_activities.title) || '—';
        document.getElementById('certificateForm').reset();
        document.getElementById('certificatePreview').style.display = 'none';
    }

    document.getElementById('certificateUploadModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function createCertificateUploadModal() {
    const html = `
        <div id="certificateUploadModal" class="modal" onclick="if(event.target===this)closeCertificateUploadModal()">
            <div class="modal-content" style="max-width:550px;">
                <button class="modal-close" onclick="closeCertificateUploadModal()"><i class="fas fa-times"></i></button>
                <div style="padding:32px;">
                    <div style="text-align:center;margin-bottom:24px;">
                        <div style="width:64px;height:64px;background:#ecfdf5;border-radius:16px;display:flex;align-items:center;justify-content:center;margin:0 auto 16px;">
                            <i class="fas fa-certificate" style="font-size:28px;color:#0c4206;"></i>
                        </div>
                        <h2 style="font-size:22px;font-weight:800;color:#1f2937;margin:0;">Upload Certificate</h2>
                        <p style="font-size:14px;color:#6b7280;margin-top:8px;">
                            Upload certificate for <strong id="certUploadParticipantName" style="color:#0c4206;"></strong>
                            <br><span style="font-size:13px;">Activity: <strong id="certUploadActivityName" style="color:#1f2937;"></strong></span>
                        </p>
                    </div>
                    <form id="certificateForm" class="member-form">
                        <div class="form-group">
                            <label style="font-weight:700;font-size:13px;color:#374151;">Select Certificate File</label>
                            <div id="certificateUploadArea"
                                 onclick="document.getElementById('certificateFileInput').click()"
                                 style="border:2px dashed #d1d5db;border-radius:12px;padding:32px 20px;text-align:center;cursor:pointer;transition:all 0.3s;background:#fafafa;">
                                <i class="fas fa-cloud-upload-alt" style="font-size:40px;color:#9ca3af;margin-bottom:12px;display:block;"></i>
                                <div style="font-size:15px;color:#374151;font-weight:700;">Click to upload or drag &amp; drop</div>
                                <div style="font-size:13px;color:#9ca3af;margin-top:6px;">PDF, PNG, JPG • Max 10MB</div>
                            </div>
                            <input type="file" id="certificateFileInput" accept=".pdf,.png,.jpg,.jpeg" style="display:none;" onchange="previewCertificate(event)">
                        </div>
                        <div id="certificatePreview" style="margin-bottom:24px;display:none;">
                            <label style="display:block;margin-bottom:10px;font-weight:700;color:#374151;font-size:13px;">File Preview</label>
                            <div style="border:1px solid #e5e7eb;border-radius:10px;padding:16px;display:flex;align-items:center;gap:14px;background:#fafafa;">
                                <div style="width:48px;height:48px;background:#ecfdf5;border-radius:10px;display:flex;align-items:center;justify-content:center;">
                                    <i class="fas fa-file-alt" style="font-size:22px;color:#0c4206;"></i>
                                </div>
                                <div style="flex:1;text-align:left;">
                                    <div id="certPreviewFileName" style="font-weight:700;color:#1f2937;font-size:14px;"></div>
                                    <div id="certPreviewFileSize" style="font-size:13px;color:#6b7280;margin-top:2px;"></div>
                                </div>
                            </div>
                        </div>
                        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
                            <button type="button" class="action-button primary-action" onclick="confirmCertificateUpload()" style="padding:12px 24px;font-size:14px;">
                                <i class="fas fa-check"></i> Upload Certificate
                            </button>
                            <button type="button" class="action-button secondary-action" onclick="closeCertificateUploadModal()" style="padding:12px 24px;font-size:14px;">
                                <i class="fas fa-times"></i> Cancel
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
}

function previewCertificate(event) {
    const file = event.target.files[0];
    if (file) {
        pendingCertificateFile = file;
        document.getElementById('certificatePreview').style.display = 'block';
        document.getElementById('certPreviewFileName').textContent = file.name;
        document.getElementById('certPreviewFileSize').textContent = (file.size / 1024 / 1024).toFixed(2) + ' MB';
    }
}

async function confirmCertificateUpload() {
    if (!pendingCertificateFile) {
        showModal('Error', 'Please select a certificate file first!', 'error');
        return;
    }
    const formData = new FormData();
    formData.append('certificate', pendingCertificateFile);
    try {
        await proApiFetch('/pro/cpd-participants/' + uploadingParticipantId + '/certificate', { method: 'POST', body: formData });
        closeCertificateUploadModal();
        showModal('Certificate Uploaded', 'The certificate has been uploaded successfully.', 'success');
        proLoadCPDParticipants();
    } catch (err) {
        showModal('Error', err.message || 'Failed to upload certificate.', 'error');
    }
}

function closeCertificateUploadModal() {
    uploadingParticipantId = null;
    pendingCertificateFile = null;
    const modal = document.getElementById('certificateUploadModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

// ── OUTREACH PROGRAMS ──
// ── Real API helpers (bridges this legacy UI to the real backend) ──
function proApiBase() {
    return (window.__PAMET_API_BASE__ || 'http://localhost:4000/api');
}

async function proApiFetch(path, options) {
    options = options || {};
    const token = localStorage.getItem('pamet_token');
    const headers = options.headers || {};
    if (token) headers['Authorization'] = 'Bearer ' + token;
    if (options.json) {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(options.json);
        delete options.json;
    }
    const res = await fetch(proApiBase() + path, Object.assign({}, options, { headers }));
    let data = null;
    try { data = await res.json(); } catch (e) { /* no body */ }
    if (!res.ok) throw new Error((data && data.error) || 'Request failed.');
    return data;
}

function proFormatDate(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

let proEventsCache = [];
let proCurrentEventId = null;
let proAllVolunteersCache = [];
let proVolunteerEventFilter = 'All';
let proEventImageFile = null;

const EVENT_STATUS_BADGE = { planning: 'badge-review', upcoming: 'badge-pending', active: 'badge-approved', completed: 'badge-pending', cancelled: 'badge-rejected' };

// ── MANAGE EVENTS (real data) ──
function getOutreachPrograms() {
    setTimeout(proLoadEvents, 0);
    return `
        <h1 class="page-title">Manage Events</h1>
        <p class="page-subtitle">Manage and monitor PAMET Cavite community outreach events.</p>

        <div style="display:flex;justify-content:flex-end;margin-bottom:18px;">
            <button class="action-button primary-action" onclick="openOutreachEditModal()">
                <i class="fas fa-plus-circle"></i> Add Event
            </button>
        </div>

        <div class="cpd-activities-grid" id="proEventsGrid">
            <p style="color:#6b7280;">Loading events…</p>
        </div>
    `;
}

async function proLoadEvents() {
    const grid = document.getElementById('proEventsGrid');
    try {
        const events = await proApiFetch('/pro/events');
        proEventsCache = events;

        const badge = document.getElementById('manageEventsBadge');
        if (badge) {
            const activeCount = events.filter(function(e) { return e.status !== 'completed' && e.status !== 'cancelled'; }).length;
            if (activeCount > 0) { badge.textContent = activeCount; badge.style.display = ''; } else { badge.style.display = 'none'; }
        }

        if (!grid) return;

        if (!events.length) {
            grid.innerHTML = '<p style="color:#6b7280;">No events yet. Click "Add Event" to create one.</p>';
            return;
        }

        grid.innerHTML = events.map(function(ev) {
            const badgeClass = EVENT_STATUS_BADGE[ev.status] || 'badge-pending';
            const statusLabel = ev.status.charAt(0).toUpperCase() + ev.status.slice(1);
            const imageStyle = ev.image_path
                ? "background-image:url('" + ev.image_path + "');background-size:cover;background-position:center;"
                : 'background:linear-gradient(135deg,#ecfdf5,#bbf7d0);';
            return `
                <div class="cpd-activity-card" style="padding:0;overflow:hidden;">
                    <div class="orc-card-img" style="${imageStyle}height:140px;display:flex;align-items:center;justify-content:center;position:relative;">
                        ${!ev.image_path ? '<i class="fas fa-hands-helping" style="font-size:48px;color:#0c4206;opacity:0.3;"></i>' : ''}
                        <span class="cpd-badge trustee-badge ${badgeClass}" style="position:absolute;top:12px;right:12px;">${statusLabel}</span>
                    </div>
                    <div style="padding:18px 20px 20px;">
                        <h3 style="margin-bottom:10px;">${ev.title}</h3>
                        <div class="cpd-meta">
                            <span><i class="fas fa-calendar"></i> ${proFormatDate(ev.event_date)}</span>
                            <span><i class="fas fa-map-marker-alt"></i> ${ev.location}</span>
                            <span><i class="fas fa-users"></i> ${ev.volunteers_needed ? ev.volunteers_needed + ' Volunteers Needed' : 'Open sign-up'}</span>
                        </div>
                        <p style="margin:10px 0 15px;font-size:13px;color:#6b7280;">${ev.description || ''}</p>
                        <div style="display:flex;gap:8px;">
                            <button class="action-button primary-action" onclick="viewEventVolunteers('${ev.id}')">
                                <i class="fas fa-users"></i> View Volunteers
                            </button>
                            <button class="action-button secondary-action" onclick="openOutreachEditModal('${ev.id}')">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    } catch (err) {
        if (grid) grid.innerHTML = '<p style="color:#dc2626;">Failed to load events: ' + err.message + '</p>';
    }
}

function openOutreachEditModal(eventId) {
    if (!document.getElementById('outreachEditModal')) createOutreachEditModal();

    const event = eventId ? proEventsCache.find(function(e) { return e.id === eventId; }) : null;
    proCurrentEventId = eventId || null;
    proEventImageFile = null;

    document.getElementById('oemTitle').value       = event ? event.title : '';
    document.getElementById('oemDate').value        = event ? event.event_date : '';
    document.getElementById('oemLocation').value    = event ? event.location : '';
    document.getElementById('oemVolunteers').value  = event ? (event.volunteers_needed || '') : '';
    document.getElementById('oemDescription').value = event ? (event.description || '') : '';
    document.getElementById('oemStatus').value      = event ? event.status : 'upcoming';

    document.getElementById('oemHeading').textContent = event ? 'Edit Event' : 'Add Event';

    document.getElementById('oemImagePreview').style.display = 'none';
    document.getElementById('oemImagePreview').src = '';
    document.getElementById('oemImageInput').value = '';

    document.getElementById('outreachEditModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeOutreachEditModal() {
    document.getElementById('outreachEditModal').style.display = 'none';
    document.body.style.overflow = 'auto';
}

function createOutreachEditModal() {
    const html = `
        <div id="outreachEditModal" class="modal" onclick="if(event.target===this)closeOutreachEditModal()">
            <div class="modal-content" style="max-height:90vh;overflow-y:auto;">
                <button class="modal-close" onclick="closeOutreachEditModal()"><i class="fas fa-times"></i></button>
                <div style="padding:30px 36px;">
                    <h2 id="oemHeading" style="font-size:20px;font-weight:700;color:#1f2937;margin-bottom:6px;">
                        <i class="fas fa-hands-helping" style="color:#0c4206;margin-right:8px;"></i>Add Event
                    </h2>
                    <p style="font-size:13px;color:#6b7280;margin-bottom:24px;">Fill in the event details and upload a photo.</p>

                    <div class="member-form">
                        <div class="form-group">
                            <label>Event Title</label>
                            <input id="oemTitle" type="text" placeholder="e.g. Free Blood Chemistry Outreach"
                                   style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label>Date</label>
                                <input id="oemDate" type="date"
                                       style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                            </div>
                            <div class="form-group">
                                <label>Status</label>
                                <select id="oemStatus" class="trustee-select" style="width:100%;padding:10px 14px;">
                                    <option value="planning">Planning</option>
                                    <option value="upcoming">Upcoming</option>
                                    <option value="active">Active</option>
                                    <option value="completed">Completed</option>
                                    <option value="cancelled">Cancelled</option>
                                </select>
                            </div>
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label>Location / Venue</label>
                                <input id="oemLocation" type="text" placeholder="e.g. Cavite City"
                                       style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                            </div>
                            <div class="form-group">
                                <label>Volunteers Needed</label>
                                <input id="oemVolunteers" type="number" min="1" placeholder="e.g. 15"
                                       style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Description</label>
                            <textarea id="oemDescription" rows="3"
                                      placeholder="Describe the event objectives and activities..."
                                      style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;resize:vertical;"></textarea>
                        </div>

                        <div class="form-group">
                            <label>Event Photo</label>
                            <div class="oem-upload-area" onclick="document.getElementById('oemImageInput').click()">
                                <i class="fas fa-cloud-upload-alt"></i>
                                <p>Click to upload or drag &amp; drop</p>
                                <span>JPG, PNG · Max 5MB</span>
                                <input id="oemImageInput" type="file" accept=".jpg,.jpeg,.png" style="display:none;"
                                       onchange="previewOutreachImage(event)">
                            </div>
                            <img id="oemImagePreview" src="" alt="Preview"
                                 style="display:none;width:100%;max-height:180px;object-fit:cover;border-radius:10px;margin-top:10px;border:1px solid #e5e7eb;">
                        </div>

                        <div style="display:flex;flex-direction:column;gap:10px;margin-top:8px;">
                            <button class="action-button primary-action" style="width:100%;justify-content:center;" onclick="saveOutreachProgram()">
                                <i class="fas fa-save"></i> Save Event
                            </button>
                            <button class="action-button secondary-action" style="width:100%;justify-content:center;" onclick="closeOutreachEditModal()">
                                <i class="fas fa-times"></i> Cancel
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>`;
    document.body.insertAdjacentHTML('beforeend', html);
}

function previewOutreachImage(event) {
    const file = event.target.files[0];
    if (!file) return;
    proEventImageFile = file;
    const reader = new FileReader();
    reader.onload = function(e) {
        const preview = document.getElementById('oemImagePreview');
        preview.src = e.target.result;
        preview.style.display = 'block';
    };
    reader.readAsDataURL(file);
}

async function saveOutreachProgram() {
    const title = document.getElementById('oemTitle').value.trim();
    const date = document.getElementById('oemDate').value;
    const location = document.getElementById('oemLocation').value.trim();

    if (!title || !date || !location) {
        showModal('Missing Information', 'Please fill in the event title, date, and location before saving.', 'warning');
        return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('eventDate', date);
    formData.append('location', location);
    formData.append('volunteersNeeded', document.getElementById('oemVolunteers').value || '');
    formData.append('description', document.getElementById('oemDescription').value || '');
    formData.append('status', document.getElementById('oemStatus').value);
    if (proEventImageFile) formData.append('image', proEventImageFile);

    try {
        if (proCurrentEventId) {
            await proApiFetch('/pro/events/' + proCurrentEventId, { method: 'PATCH', body: formData });
            showModal('Event Updated', 'Event "' + title + '" has been updated successfully.', 'success');
        } else {
            await proApiFetch('/pro/events', { method: 'POST', body: formData });
            showModal('Event Created', 'Event "' + title + '" has been created. Members can now sign up to volunteer.', 'success');
        }
        proEventImageFile = null;
        closeOutreachEditModal();
        proLoadEvents();
    } catch (err) {
        showModal('Save Failed', err.message, 'error');
    }
}

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const m = document.getElementById('outreachEditModal');
        if (m && m.style.display === 'flex') closeOutreachEditModal();
    }
});

function viewEventVolunteers(eventId) {
    document.querySelectorAll('.expanded-nav-item').forEach(function(n) { n.classList.remove('active'); });
    const volNav = document.querySelector('[href="#volunteer"]');
    if (volNav) volNav.classList.add('active');
    proVolunteerEventFilter = eventId;
    loadPROSection('volunteer');
}

// ── MANAGE VOLUNTEER (real data) ──
function getVolunteerActivities() {
    setTimeout(proLoadVolunteers, 0);
    return `
        <h1 class="page-title">Manage Volunteer</h1>
        <p class="page-subtitle">Track member volunteer sign-ups and participation per event.</p>

        <div style="display:flex;gap:16px;margin-bottom:20px;">
            <div class="form-group" style="margin-bottom:0;min-width:300px;">
                <label style="display:block;margin-bottom:8px;font-weight:600;">Filter by Event</label>
                <select id="volunteerEventFilter" class="trustee-select" onchange="filterVolunteers()" style="width:100%;padding:10px 14px;">
                    <option value="All">All Events</option>
                </select>
            </div>
        </div>

        <div class="trustee-table-wrapper">
            <table class="member-table">
                <thead>
                    <tr>
                        <th>Member</th>
                        <th>Email</th>
                        <th>Event</th>
                        <th>Registered On</th>
                    </tr>
                </thead>
                <tbody id="volunteerTableBody">
                    <tr><td colspan="4" style="text-align:center;color:#6b7280;padding:18px;">Loading volunteers…</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

async function proLoadVolunteers() {
    const tbody = document.getElementById('volunteerTableBody');
    const filterSelect = document.getElementById('volunteerEventFilter');
    try {
        const volunteers = await proApiFetch('/pro/volunteers');
        const events = proEventsCache.length ? proEventsCache : await proApiFetch('/pro/events');
        proAllVolunteersCache = volunteers;
        proEventsCache = events;

        const badge = document.getElementById('manageVolunteerBadge');
        if (badge) {
            if (volunteers.length > 0) { badge.textContent = volunteers.length; badge.style.display = ''; } else { badge.style.display = 'none'; }
        }

        if (filterSelect) {
            const options = ['<option value="All">All Events</option>'].concat(
                events.map(function(e) {
                    return '<option value="' + e.id + '"' + (proVolunteerEventFilter === e.id ? ' selected' : '') + '>' + e.title + '</option>';
                })
            );
            filterSelect.innerHTML = options.join('');
            filterSelect.value = proVolunteerEventFilter || 'All';
        }

        renderVolunteerRows();
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:#dc2626;padding:18px;">Failed to load volunteers: ' + err.message + '</td></tr>';
    }
}

function renderVolunteerRows() {
    const tbody = document.getElementById('volunteerTableBody');
    if (!tbody) return;

    const filtered = (proVolunteerEventFilter === 'All' || !proVolunteerEventFilter)
        ? proAllVolunteersCache
        : proAllVolunteersCache.filter(function(v) { return v.event_id === proVolunteerEventFilter; });

    if (!filtered.length) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:#6b7280;padding:18px;">No volunteers found.</td></tr>';
        return;
    }

    tbody.innerHTML = filtered.map(function(v) {
        return '<tr>' +
            '<td>' + (v.users ? v.users.full_name : 'Member') + '</td>' +
            '<td>' + (v.users ? v.users.email : '—') + '</td>' +
            '<td>' + (v.events ? v.events.title : '—') + '</td>' +
            '<td>' + proFormatDate(v.registered_at) + '</td>' +
            '</tr>';
    }).join('');
}

function filterVolunteers() {
    proVolunteerEventFilter = document.getElementById('volunteerEventFilter').value;
    renderVolunteerRows();
}

function closeMemberProfileModal() {
    const modal = document.getElementById('memberProfileModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

// ── PUBLIC ANNOUNCEMENT ──
function getPublicAnnouncement() {
    return `
        <h1 class="page-title">Public Announcement</h1>
        <p class="page-subtitle">Create and publish announcements visible to all PAMET Cavite members.</p>

        <div class="renewal-container">
            <div class="renewal-form-card">
                <h3>New Announcement</h3>
                <form id="publicAnnForm" class="member-form" onsubmit="publishAnnouncement(event)">
                    <div class="form-group">
                        <label>Announcement Title</label>
                        <input id="publicAnnTitle" type="text" placeholder="e.g. Call for Nomination: Outstanding Professional of the Year" required
                               style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                    </div>

                    <div class="form-row">
                        <div class="form-group">
                            <label>Category</label>
                            <select id="publicAnnCategory" class="trustee-select" style="width:100%;padding:10px 14px;">
                                <option>General Announcement</option>
                                <option>Election Notice</option>
                                <option>Event Notice</option>
                                <option>CPD Notice</option>
                                <option>Membership Notice</option>
                                <option>Urgent Notice</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Publish Date</label>
                            <input id="publicAnnDate" type="date" required
                                   style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                        </div>
                    </div>

                    <div class="form-group">
                        <label>Announcement Body</label>
                        <textarea id="publicAnnBody" rows="6" placeholder="Write the full announcement content here..." required
                                  style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;resize:vertical;"></textarea>
                    </div>

                    <div class="form-group">
                        <label>Attach Image (optional)</label>
                        <div class="oem-upload-area" onclick="document.getElementById('publicAnnImageInput').click()">
                            <i class="fas fa-cloud-upload-alt"></i>
                            <p>Click to upload or drag &amp; drop</p>
                            <span>JPG, PNG · Max 5MB</span>
                            <input id="publicAnnImageInput" type="file" accept=".jpg,.jpeg,.png" style="display:none;"
                                   onchange="previewPublicAnnouncementImage(event)">
                        </div>
                        <img id="publicAnnImagePreview" src="" alt="Preview"
                             style="display:none;width:100%;max-height:180px;object-fit:cover;border-radius:10px;margin-top:10px;border:1px solid #e5e7eb;">
                    </div>

                    <div class="form-row">
                        <div class="form-group">
                            <label>Visibility</label>
                            <select id="publicAnnVisibility" class="trustee-select" style="width:100%;padding:10px 14px;">
                                <option>Visible to All</option>
                                <option>Member Only</option>
                                <option>PRO Only</option>
                                <option>Trustees Only</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Expiry Date (optional)</label>
                            <input id="publicAnnExpiry" type="date"
                                   style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                        </div>
                    </div>

                    <div style="display:flex;gap:12px;flex-wrap:wrap;">
                        <button type="submit" class="action-button primary-action">
                            <i class="fas fa-bullhorn"></i> Publish Announcement
                        </button>
                        <button type="button" class="action-button secondary-action" onclick="publishAnnouncement(null, 'draft')">
                            <i class="fas fa-save"></i> Save as Draft
                        </button>
                    </div>
                </form>
            </div>
        </div>
    `;
}

async function publishAnnouncement(e, statusOverride) {
    if (e) e.preventDefault();

    const title = document.getElementById('publicAnnTitle').value.trim();
    const publishDate = document.getElementById('publicAnnDate').value;
    const body = document.getElementById('publicAnnBody').value.trim();

    if (!title || !publishDate || !body) {
        showModal('Missing Information', 'Please fill in the title, publish date, and announcement body.', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('category', document.getElementById('publicAnnCategory').value);
    formData.append('publishDate', publishDate);
    formData.append('body', body);
    formData.append('visibility', document.getElementById('publicAnnVisibility').value);
    formData.append('expiryDate', document.getElementById('publicAnnExpiry').value);
    formData.append('status', statusOverride || 'published');

    const imageFile = document.getElementById('publicAnnImageInput').files[0];
    if (imageFile) formData.append('image', imageFile);

    try {
        await proApiFetch('/pro/announcements', { method: 'POST', body: formData });
        document.getElementById('publicAnnForm').reset();
        document.getElementById('publicAnnImagePreview').style.display = 'none';
        showModal(statusOverride === 'draft' ? 'Draft Saved' : 'Announcement Published', statusOverride === 'draft' ? 'Announcement saved as draft.' : 'Announcement published successfully! Members will see it right away.', 'success');
    } catch (err) {
        showModal('Error', err.message || 'Failed to publish announcement.', 'error');
    }
}

// ── MANAGE ANNOUNCEMENTS (real data) ──
let announcementsCache = [];
let editingAnnouncementId = null;

function getManageAnnouncements() {
    setTimeout(proLoadAnnouncements, 0);
    return `
        <h1 class="page-title">Manage Announcements</h1>
        <p class="page-subtitle">Manage and publish updates about PAMET Cavite Chapter's programs and activities.</p>

        <div style="display:flex;justify-content:flex-end;margin-bottom:18px;">
            <button class="action-button primary-action" onclick="openAnnouncementModal()">
                <i class="fas fa-plus-circle"></i> Add Update
            </button>
        </div>

        <div class="announcements-grid" id="announcementsGrid">
            <p style="color:#6b7280;">Loading announcements…</p>
        </div>
    `;
}

async function proLoadAnnouncements() {
    const grid = document.getElementById('announcementsGrid');
    try {
        const anns = await proApiFetch('/pro/announcements');
        announcementsCache = anns;
        if (!grid) return;

        if (!anns.length) {
            grid.innerHTML = '<p style="color:#6b7280;">No announcements yet. Click "Add Update" to create one.</p>';
            return;
        }

        const badgeStyle = { published: '', draft: 'background:#f3f4f6;color:#4b5563;', unpublished: 'background:#fef2f2;color:#991b1b;' };
        grid.innerHTML = anns.map((a) =>
            '<article class="announcement-card">' +
            '<div class="announcement-badge" style="' + (badgeStyle[a.status] || '') + '">' + a.status.charAt(0).toUpperCase() + a.status.slice(1) + '</div>' +
            '<h3>' + a.title + '</h3>' +
            '<div class="announcement-meta">' +
            '<span><i class="fas fa-calendar"></i> ' + proFormatDate(a.publish_date) + '</span>' +
            '<span><i class="fas fa-eye"></i> ' + (a.views || 0) + ' views</span>' +
            '</div>' +
            '<p>' + a.body + '</p>' +
            '<div style="display:flex;gap:8px;margin-top:15px;">' +
            '<button class="trustee-action-btn" onclick="openAnnouncementModal(\'' + a.id + '\')"><i class="fas fa-edit"></i> Edit</button>' +
            (a.status === 'published' ? '<button class="trustee-action-btn reject-btn" onclick="openUnpublishModal(\'' + a.id + '\')"><i class="fas fa-eye-slash"></i> Unpublish</button>' : '') +
            '</div>' +
            '</article>'
        ).join('');
    } catch (err) {
        if (grid) grid.innerHTML = '<p style="color:#dc2626;">Failed to load announcements.</p>';
    }
}

function openAnnouncementModal(id) {
    editingAnnouncementId = id || null;
    if (!document.getElementById('announcementModal')) createAnnouncementModal();

    const modal = document.getElementById('announcementModal');
    const heading = document.getElementById('announcementModalHeading');

    const imagePreview = document.getElementById('annImagePreview');
    imagePreview.style.display = 'none';
    imagePreview.src = '';
    document.getElementById('annImageInput').value = '';

    if (id) {
        const a = announcementsCache.find((x) => x.id === id);
        heading.textContent = 'Edit Announcement';
        if (a) {
            document.getElementById('annTitle').value = a.title;
            document.getElementById('annDate').value = a.publish_date;
            document.getElementById('annCategory').value = a.category;
            document.getElementById('annDescription').value = a.body;
            document.getElementById('annVisibility').value = a.visibility;
            if (a.image_path) {
                proApiFetch('/pro/documents/signed-url?path=' + encodeURIComponent(a.image_path))
                    .then((r) => { imagePreview.src = r.url; imagePreview.style.display = 'block'; })
                    .catch(() => {});
            }
        }
    } else {
        heading.textContent = 'Add Announcement';
        document.getElementById('announcementForm').reset();
    }

    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeAnnouncementModal() {
    document.getElementById('announcementModal').style.display = 'none';
    document.body.style.overflow = 'auto';
}

function createAnnouncementModal() {
    const html = `
        <div id="announcementModal" class="modal" onclick="if(event.target===this)closeAnnouncementModal()">
            <div class="modal-content" style="max-width:900px;max-height:95vh;">
                <button class="modal-close" onclick="closeAnnouncementModal()">
                    <i class="fas fa-times"></i>
                </button>
                <div style="padding:30px 40px;overflow-y:auto;max-height:95vh;">
                    <h2 id="announcementModalHeading" style="font-size:24px;font-weight:700;color:#0c4206;margin-bottom:6px;">
                        <i class="fas fa-bullhorn" style="color:#0c4206;margin-right:8px;"></i>Add Announcement
                    </h2>
                    <p style="font-size:14px;color:#6b7280;margin-bottom:24px;">Create or edit an announcement.</p>
                    
                    <form id="announcementForm" class="member-form" onsubmit="saveAnnouncement(event)">
                        <div class="form-group">
                            <label>Announcement Title</label>
                            <input id="annTitle" type="text" placeholder="Enter announcement title" required
                                   style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label>Category</label>
                                <select id="annCategory" class="trustee-select" style="width:100%;padding:10px 14px;">
                                    <option>General Announcement</option>
                                    <option>Election Notice</option>
                                    <option>Event Notice</option>
                                    <option>CPD Notice</option>
                                    <option>Membership Notice</option>
                                    <option>Urgent Notice</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label>Publish Date</label>
                                <input id="annDate" type="date" required
                                       style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;">
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Announcement Body</label>
                            <textarea id="annDescription" rows="6" placeholder="Write the full announcement content here..." required
                                      style="border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;font-size:14px;width:100%;resize:vertical;"></textarea>
                        </div>

                        <div class="form-group">
                            <label>Attach Image (optional)</label>
                            <div class="oem-upload-area" onclick="document.getElementById('annImageInput').click()">
                                <i class="fas fa-cloud-upload-alt"></i>
                                <p>Click to upload or drag &amp; drop</p>
                                <span>JPG, PNG · Max 5MB</span>
                                <input id="annImageInput" type="file" accept=".jpg,.jpeg,.png" style="display:none;"
                                       onchange="previewAnnouncementImage(event)">
                            </div>
                            <img id="annImagePreview" src="" alt="Preview"
                                 style="display:none;width:100%;max-height:180px;object-fit:cover;border-radius:10px;margin-top:10px;border:1px solid #e5e7eb;">
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label>Visibility</label>
                                <select id="annVisibility" class="trustee-select" style="width:100%;padding:10px 14px;">
                                    <option>Visible to All</option>
                                    <option>Member Only</option>
                                    <option>PRO Only</option>
                                    <option>Trustees Only</option>
                                </select>
                            </div>
                        </div>

                        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:20px;">
                            <button type="submit" class="action-button primary-action">
                                <i class="fas fa-save"></i> Save
                            </button>
                            <button type="button" class="action-button secondary-action" onclick="closeAnnouncementModal()">
                                <i class="fas fa-times"></i> Cancel
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
}

async function saveAnnouncement(e) {
    e.preventDefault();

    const title = document.getElementById('annTitle').value.trim();
    const publishDate = document.getElementById('annDate').value;
    const body = document.getElementById('annDescription').value.trim();

    if (!title || !publishDate || !body) {
        showModal('Missing Information', 'Please fill in the title, publish date, and body.', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('category', document.getElementById('annCategory').value);
    formData.append('publishDate', publishDate);
    formData.append('body', body);
    formData.append('visibility', document.getElementById('annVisibility').value);
    formData.append('status', 'published');

    const imageFile = document.getElementById('annImageInput').files[0];
    if (imageFile) formData.append('image', imageFile);

    try {
        if (editingAnnouncementId) {
            await proApiFetch('/pro/announcements/' + editingAnnouncementId, { method: 'PATCH', body: formData });
        } else {
            await proApiFetch('/pro/announcements', { method: 'POST', body: formData });
        }
        closeAnnouncementModal();
        showModal('Announcement Saved', 'Announcement saved successfully!', 'success');
        proLoadAnnouncements();
    } catch (err) {
        showModal('Error', err.message || 'Failed to save announcement.', 'error');
    }
}

function previewAnnouncementImage(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        const preview = document.getElementById('annImagePreview');
        preview.src = e.target.result;
        preview.style.display = 'block';
    };
    reader.readAsDataURL(file);
}

function previewPublicAnnouncementImage(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        const preview = document.getElementById('publicAnnImagePreview');
        preview.src = e.target.result;
        preview.style.display = 'block';
    };
    reader.readAsDataURL(file);
}

let unpublishingAnnouncementId = null;

function openUnpublishModal(id) {
    if (!document.getElementById('unpublishModal')) createUnpublishModal();

    unpublishingAnnouncementId = id;
    const a = announcementsCache.find((x) => x.id === id);
    document.getElementById('unpublishTitle').textContent = a ? a.title : '';
    document.getElementById('unpublishModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeUnpublishModal() {
    document.getElementById('unpublishModal').style.display = 'none';
    document.body.style.overflow = 'auto';
}

function createUnpublishModal() {
    const html = `
        <div id="unpublishModal" class="modal" onclick="if(event.target===this)closeUnpublishModal()">
            <div class="modal-content" style="max-width:500px;">
                <button class="modal-close" onclick="closeUnpublishModal()">
                    <i class="fas fa-times"></i>
                </button>
                <div style="padding:30px;">
                    <h2 style="font-size:20px;font-weight:700;color:#1f2937;margin-bottom:12px;">
                        <i class="fas fa-eye-slash" style="color:#dc2626;margin-right:8px;"></i>Unpublish Announcement
                    </h2>
                    <p style="font-size:14px;color:#6b7280;margin-bottom:24px;">
                        Are you sure you want to unpublish "<span id="unpublishTitle" style="font-weight:600;"></span>"?
                        This will remove it from public view.
                    </p>
                    
                    <div style="display:flex;gap:12px;justify-content:flex-end;">
                        <button class="action-button secondary-action" onclick="closeUnpublishModal()">
                            <i class="fas fa-times"></i> Cancel
                        </button>
                        <button class="action-button primary-action" style="background:#dc2626;" onclick="confirmUnpublish()">
                            <i class="fas fa-check"></i> Unpublish
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
}

async function confirmUnpublish() {
    try {
        await proApiFetch('/pro/announcements/' + unpublishingAnnouncementId + '/unpublish', { method: 'POST' });
        closeUnpublishModal();
        showModal('Announcement Unpublished', 'Announcement has been unpublished successfully.', 'success');
        proLoadAnnouncements();
    } catch (err) {
        showModal('Error', err.message || 'Failed to unpublish announcement.', 'error');
    }
}

// ── ORGANIZATIONAL REPORTS ──
function getOrgReports() {
    return `
        <h1 class="page-title">Organizational Reports</h1>
        <p class="page-subtitle">Generate and export reports for CPD activities, outreach programs, and announcements.</p>

        <div class="member-stats-grid" style="margin-bottom:28px;">
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#ecfdf5;color:#0c4206;"><i class="fas fa-calendar-check"></i></div>
                <div class="stat-details"><div class="stat-value">5</div><div class="stat-label">CPD Activities (2026)</div></div>
            </div>
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#dbeafe;color:#2563eb;"><i class="fas fa-users"></i></div>
                <div class="stat-details"><div class="stat-value">87</div><div class="stat-label">Total Participants</div></div>
            </div>
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#fef3c7;color:#d97706;"><i class="fas fa-hands-helping"></i></div>
                <div class="stat-details"><div class="stat-value">3</div><div class="stat-label">Manage Events</div></div>
            </div>
            <div class="member-stat-card">
                <div class="stat-icon" style="background:#fce7f3;color:#db2777;"><i class="fas fa-bullhorn"></i></div>
                <div class="stat-details"><div class="stat-value">2</div><div class="stat-label">Announcements Posted</div></div>
            </div>
        </div>

        <div class="renewal-container">
            <div class="renewal-form-card">
                <h3>Generate Organizational Report</h3>
                <form class="member-form" onsubmit="generateOrgReport(event)">
                    <div class="form-row">
                        <div class="form-group">
                            <label>Report Type</label>
                            <select required class="trustee-select" style="width:100%;padding:10px 14px;">
                                <option>CPD Activity Summary</option>
                                <option>Participant Attendance Report</option>
                                <option>Outreach Program Summary</option>
                                <option>Volunteer Participation Report</option>
                                <option>Announcements Log</option>
                                <option>Full Organizational Report</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Period</label>
                            <select required class="trustee-select" style="width:100%;padding:10px 14px;">
                                <option>June 2026</option>
                                <option>Q2 2026 (Apr–Jun)</option>
                                <option>H1 2026 (Jan–Jun)</option>
                                <option>Full Year 2026</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label>Export Format</label>
                            <select class="trustee-select" style="width:100%;padding:10px 14px;">
                                <option>PDF</option>
                                <option>Excel (.xlsx)</option>
                                <option>CSV</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Include Charts</label>
                            <select class="trustee-select" style="width:100%;padding:10px 14px;">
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

function generateOrgReport(e) {
    e.preventDefault();
    showModal('Report Generated', 'Organizational report generated successfully!\n\nYour report is ready for download.', 'success');
}

// ── CHATROOM ──
function getPROChatroom() {
    return `
        <h1 class="page-title">Group Chat</h1>
        <p class="page-subtitle">Communicate with members and PROs.</p>

        <div class="chatroom-container">
            <div class="chatroom-sidebar">
                <h3>Available Chatrooms</h3>
                <div class="chatroom-list">
                    <div class="chatroom-item active">
                        <i class="fas fa-id-badge"></i>
                        <div><h4>PRO Channel</h4><p>PROs</p></div>
                        <span class="chat-badge">3</span>
                    </div>
                    <div class="chatroom-item">
                        <i class="fas fa-users"></i>
                        <div><h4>General Discussion</h4><p>125 members</p></div>
                    </div>
                    <div class="chatroom-item">
                        <i class="fas fa-calendar-check"></i>
                        <div><h4>CPD Coordinators</h4><p>PROs</p></div>
                        <span class="chat-badge">1</span>
                    </div>
                    <div class="chatroom-item">
                        <i class="fas fa-hands-helping"></i>
                        <div><h4>Outreach Team</h4><p>Volunteers</p></div>
                    </div>
                </div>
            </div>

            <div class="chatroom-main">
                <div class="chatroom-header">
                    <h3><i class="fas fa-id-badge"></i> PRO Channel</h3>
                    <span>PROs online</span>
                </div>
                <div class="chatroom-messages">
                    <div class="chat-message">
                        <div class="chat-avatar">CP</div>
                        <div class="chat-content">
                            <div class="chat-author">Chapter President <span class="chat-time">9:00 AM</span></div>
                            <div class="chat-text">Good morning team! Please finalize the CPD calendar for Q3.</div>
                        </div>
                    </div>
                    <div class="chat-message">
                        <div class="chat-avatar">OF</div>
                        <div class="chat-content">
                            <div class="chat-author">PRO <span class="chat-time">9:05 AM</span></div>
                            <div class="chat-text">On it! I'll post the Hematology workshop details by this afternoon.</div>
                        </div>
                    </div>
                    <div class="chat-message">
                        <div class="chat-avatar">TR</div>
                        <div class="chat-content">
                            <div class="chat-author">Treasurer <span class="chat-time">9:08 AM</span></div>
                            <div class="chat-text">I'll coordinate the registration fees once the activity is posted.</div>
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
function getPROMessages() {
    setTimeout(() => PametChat.init(proApiFetch, '/pro', 'PRO'), 0);
    return PametChat.getMessagesHtml();
}

// ── PROFILE (shared real-data profile module — see shared-profile.js) ──
function getPROProfile() {
    setTimeout(() => PametProfile.init(proApiFetch, '/pro', { icon: 'fa-id-badge', title: 'Chapter PRO' }), 0);
    return PametProfile.getProfileHtml();
}
