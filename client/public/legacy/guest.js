// ── Real API helpers (bridges this legacy UI to the real backend) ──
function guestApiBase() {
    return (window.__PAMET_API_BASE__ || 'http://localhost:4000/api');
}

async function guestApiFetch(path, options) {
    options = options || {};
    const res = await fetch(guestApiBase() + path, options);
    let data = null;
    try { data = await res.json(); } catch (e) { /* no body */ }
    if (!res.ok) throw new Error((data && data.error) || 'Request failed.');
    return data;
}

function guestFormatDate(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function renderPROAnnouncementCard(a) {
    const imgTag = a.image_path
        ? '<img data-signed-path="' + a.image_path + '" alt="' + a.title.replace(/"/g, '') + '" class="modern-event-image">'
        : '<img src="Logo/logo.jpg" alt="PAMET Logo" class="modern-event-image" style="object-fit:contain;background:#f9fafb;padding:20px;">';
    const desc = (a.body || '').replace(/'/g, "\\'").slice(0, 220);
    return `
        <article class="modern-event-card" onclick="openModal('${a.image_path || 'Logo/logo.jpg'}', '${a.title.replace(/'/g, "\\'")}', '${guestFormatDate(a.publish_date)}', '${a.category || 'PAMET'}', '${desc}')">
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
                <div class="modern-event-date"><i class="fas fa-calendar-alt"></i><span>${guestFormatDate(a.publish_date)}</span></div>
                <div class="modern-event-location"><i class="fas fa-tag"></i><span>${a.category || 'General Announcement'}</span></div>
                <a href="#" class="modern-event-view-btn" onclick="event.stopPropagation();">View Details <i class="fas fa-arrow-right"></i></a>
            </div>
        </article>`;
}

function renderPROEventCard(ev, isPast) {
    const imgStyle = isPast ? ' style="filter:grayscale(40%);"' : '';
    const imgTag = ev.image_path
        ? '<img data-signed-path="' + ev.image_path + '" alt="' + ev.title.replace(/"/g, '') + '" class="modern-event-image"' + imgStyle + '>'
        : '<img src="Logo/logo.jpg" alt="PAMET Logo" class="modern-event-image" style="object-fit:contain;background:#f9fafb;padding:20px;' + (isPast ? 'filter:grayscale(40%);' : '') + '">';
    const desc = (ev.description || '').replace(/'/g, "\\'").slice(0, 220);
    const pastBadge = isPast ? '<span style="position:absolute;top:12px;left:12px;background:#6b7280;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:20px;">CONCLUDED</span>' : '';
    return `
        <article class="modern-event-card" ${isPast ? 'style="opacity:0.75;cursor:pointer;"' : ''} onclick="openModal('${ev.image_path || 'Logo/logo.jpg'}', '${ev.title.replace(/'/g, "\\'")}', '${guestFormatDate(ev.event_date)}', '${ev.location.replace(/'/g, "\\'")}', '${desc}')">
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
                <div class="modern-event-date"><i class="fas fa-calendar-alt"></i><span>${guestFormatDate(ev.event_date)}</span></div>
                <div class="modern-event-location"><i class="fas fa-map-marker-alt"></i><span>${ev.location}</span></div>
                ${isPast ? '' : '<a href="#" class="modern-event-view-btn" onclick="event.stopPropagation();">View Details <i class="fas fa-arrow-right"></i></a>'}
            </div>
        </article>`;
}

async function resolveSignedImages(container) {
    if (!container) return;
    const imgs = container.querySelectorAll('img[data-signed-path]');
    for (const img of imgs) {
        const path = img.getAttribute('data-signed-path');
        try {
            const r = await guestApiFetch('/public/documents/signed-url?path=' + encodeURIComponent(path));
            img.src = r.url;
        } catch (e) { /* leave broken silently */ }
    }
}

function emptyStateHTML(icon, message, hint) {
    return '<div class="mini-empty-state">' +
        '<div class="mini-empty-icon"><i class="fas ' + icon + '"></i></div>' +
        '<p>' + message + '</p>' +
        (hint ? '<span>' + hint + '</span>' : '') +
        '</div>';
}

async function guestLoadAnnouncements() {
    const grid = document.getElementById('guestAnnouncementsGrid');
    try {
        const anns = await guestApiFetch('/public/announcements');
        if (!grid) return;
        if (!anns.length) {
            grid.innerHTML = emptyStateHTML('fa-bullhorn', 'No announcements posted yet.', 'Please check back soon.');
            return;
        }
        grid.innerHTML = anns.map(renderPROAnnouncementCard).join('');
        resolveSignedImages(grid);
    } catch (err) {
        if (grid) grid.innerHTML = '<p style="color:#dc2626;">Failed to load announcements.</p>';
    }
}

async function guestLoadEvents() {
    const grid = document.getElementById('guestEventsGrid');
    try {
        const events = await guestApiFetch('/public/events');
        if (!grid) return;
        if (!events.length) {
            grid.innerHTML = emptyStateHTML('fa-calendar', 'No upcoming events posted yet.', 'Please check back soon.');
            return;
        }
        grid.innerHTML = events.map((ev) => renderPROEventCard(ev, false)).join('');
        resolveSignedImages(grid);
    } catch (err) {
        if (grid) grid.innerHTML = '<p style="color:#dc2626;">Failed to load events.</p>';
    }
}

async function guestLoadPastEvents() {
    const grid = document.getElementById('guestPastEventsGrid');
    try {
        const events = await guestApiFetch('/public/events?scope=past');
        if (!grid) return;
        if (!events.length) {
            grid.innerHTML = emptyStateHTML('fa-calendar', 'No past events yet.');
            return;
        }
        grid.innerHTML = events.map((ev) => renderPROEventCard(ev, true)).join('');
        resolveSignedImages(grid);
    } catch (err) {
        if (grid) grid.innerHTML = '<p style="color:#dc2626;">Failed to load past events.</p>';
    }
}

async function guestLoadHomeAnnouncements() {
    const list = document.getElementById('homeAnnouncementList');
    if (!list) return;
    try {
        const anns = await guestApiFetch('/public/announcements');
        if (!anns.length) {
            list.innerHTML = emptyStateHTML('fa-bullhorn', 'No announcements posted yet.', 'Check back soon for updates.');
            return;
        }
        list.innerHTML = anns.slice(0, 4).map((a) =>
            '<div class="activity-item">' +
            '<div class="activity-icon"><i class="fas fa-bullhorn"></i></div>' +
            '<div class="activity-content">' +
            '<div class="activity-title">' + a.title + '</div>' +
            '<div class="activity-date">' + guestFormatDate(a.publish_date) + '</div>' +
            '</div></div>'
        ).join('');
    } catch (err) {
        list.innerHTML = '<p style="color:#dc2626;font-size:13px;">Failed to load announcements.</p>';
    }
}

// ── Past Events / Announcements Modal ──
function openPastModal(img, badge, title, date, location, desc) {
    const modal = document.getElementById('pastEventModal');
    if (!modal) {
        createPastModal();
    }
    
    document.getElementById('pastModalImage').src = img;
    document.getElementById('pastModalBadge').textContent = badge;
    document.getElementById('pastModalTitle').textContent = title;
    document.getElementById('pastModalDate').textContent = date;
    document.getElementById('pastModalLocation').textContent = location;
    document.getElementById('pastModalSummary').textContent = desc;
    document.getElementById('pastEventModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closePastModal() {
    document.getElementById('pastEventModal').style.display = 'none';
    document.body.style.overflow = 'auto';
}

function createPastModal() {
    const modalHTML = `
        <div id="pastEventModal" class="modal" onclick="closePastModal()">
            <div class="modal-content" onclick="event.stopPropagation()">
                <button class="modal-close" onclick="closePastModal()">
                    <i class="fas fa-times"></i>
                </button>
                <div class="modal-body">
                    <div class="modal-image-section">
                        <img id="pastModalImage" src="" alt="Past Event Image" class="modal-image">
                    </div>
                    <div class="modal-details-section">
                        <span id="pastModalBadge" class="modal-badge" style="background: #6b7280; color: #fff; font-size: 12px; font-weight: 700; padding: 6px 14px; border-radius: 20px; display: inline-block; margin-bottom: 12px;"></span>
                        <h2 id="pastModalTitle" class="modal-title"></h2>
                        <div class="modal-meta">
                            <div class="modal-meta-item">
                                <i class="fas fa-calendar-alt"></i>
                                <span id="pastModalDate"></span>
                            </div>
                            <div class="modal-meta-item">
                                <i class="fas fa-map-marker-alt"></i>
                                <span id="pastModalLocation"></span>
                            </div>
                            <div class="modal-meta-item">
                                <i class="fas fa-users"></i>
                                <span>PAMET CAVITE CHAPTER</span>
                            </div>
                        </div>
                        <p id="pastModalSummary" class="modal-summary"></p>
                        <div class="modal-actions">
                            <button class="action-button secondary-action" onclick="closePastModal()">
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

const siteData = {
    heroSlides: [
        {
            image: 'content/be-a-pamet-member.jpg',
            title: 'Welcome to PAMET Cavite: Your Professional Hub.',
            subtitle: 'Empowering Medical Technologists.',
            primaryAction: 'Learn More',
            secondaryAction: 'Join Now'
        }
    ],
    calendarImage: 'Calendar of Activities/2026-calendar-of-activities.jpg',
    headlines: [
        {
            image: 'Headlines/call-for-nomination-2026.jpg',
            title: 'Call for Nomination: Outstanding Professional of the Year',
            date: 'April 20, 2026',
            summary: 'PAMET opens nominations for exemplary Medical Laboratory Science professionals who have shown leadership, service, and excellence in practice.'
        },
        {
            image: 'Headlines/pinas-2026.jpg',
            title: 'Notice to the General Membership for National Elections',
            date: 'July 3, 2026',
            summary: 'The organization announces key election milestones, candidacy filing periods, and reminders for the 2025 national officers and board of trustees process.'
        }
    ],
    events: [
        {
            image: 'Events/180.jpg',
            title: 'Animal Reservoirs in Asian Zoonotic Schistosomiasis',
            date: 'July 16-17, 2026',
            location: 'PAN Resort and Hotel, Abucay Bataan',
            summary: 'A focused scientific session linking zoonotic disease research, public health priorities, and the United Nations Sustainable Development Goals.'
        },
        {
            image: 'Events/181.jpg',
            title: '61st PAMET National Annual Convention',
            date: 'August 22, 2026',
            location: 'via PAMET Virtual Platform',
            summary: 'A flagship national gathering centered on sustainable healthcare, innovation, and the future of Filipino medical technologists.'
        },
        {
            image: 'Events/183.jpg',
            title: 'Member Engagement and Chapter Activities',
            date: 'July 25, 2026',
            location: 'via Online',
            summary: 'Local chapter events continue to strengthen networking, professional growth, and service initiatives across the PAMET community.'
        }
    ],
    international: [
        {
            image: 'International Events/accls-2026.jpg',
            title: 'ACCLS 2026',
            date: 'July 29-31, 2026',
            location: 'The Waterfront Hotel (Kuching, Sarawak, Malaysia)',
            summary: 'International laboratory science collaborations bring together regional expertise, innovation exchange, and professional development opportunities.'
        },
        {
            image: 'International Events/ifbls-2026.jpg',
            title: 'IFBLS 2026',
            date: 'September 23-27, 2026',
            location: 'Makuhari Messe, Chiba JAPAN',
            summary: 'A global professional forum that supports standards, advocacy, and continuing education for laboratory medicine professionals.'
        },
        {
            image: 'International Events/ifcc-2026.jpg',
            title: 'IFCC 2026',
            date: 'October 25-29, 2026',
            location: 'New Delhi, India',
            summary: 'Scientific sessions and networking opportunities highlight advances in diagnostics, quality systems, and clinical laboratory practice.'
        }
    ],
    calendarHighlights: [
        'National conventions, chapter meetings, and scientific fora are grouped into a single 2026 planning calendar.',
        'Members can monitor registration periods, chapter-led educational activities, and announcement dates in one place.',
        'The visual calendar is supported by headline notices and event spotlights for easier coordination.'
    ]
};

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

document.addEventListener('DOMContentLoaded', function() {
    // Add ripple effects
    addRippleEffects();
    
    // New expanded sidebar navigation
    const expandedNavItems = document.querySelectorAll('.expanded-nav-item');

    // Handle navigation clicks
    expandedNavItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            expandedNavItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
            
            const href = this.getAttribute('href');
            if (href) {
                loadSection(href.substring(1));
            }
        });
    });

    // Old sidebar functionality (keep for compatibility)
    const navItems = document.querySelectorAll('.nav-item');
    const dropdownGroups = document.querySelectorAll('.sidebar-group');

    dropdownGroups.forEach(group => {
        group.addEventListener('click', function() {
            const dropdownId = this.getAttribute('data-dropdown');
            const dropdownContent = document.querySelector(`[data-dropdown-content="${dropdownId}"]`);
            
            this.classList.toggle('active');
            dropdownContent.classList.toggle('active');
        });
    });

    const allDropdownGroups = document.querySelectorAll('.sidebar-group');
    const allDropdownContents = document.querySelectorAll('.dropdown-content');
    
    allDropdownGroups.forEach(group => {
        group.classList.add('active');
    });
    
    allDropdownContents.forEach(content => {
        content.classList.add('active');
    });

    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
            loadSection(this.getAttribute('href').substring(1));
        });
    });

    loadSection('dashboard');
});

function loadSection(section) {
    const mainContent = document.querySelector('.main-content');
    const footer = document.querySelector('.site-footer');
    
    // Add fade out effect
    mainContent.style.opacity = '0';
    mainContent.style.transform = 'translateY(10px)';
    
    setTimeout(() => {
        switch (section) {
            case 'dashboard':
                mainContent.innerHTML = getDashboardContent();
                // Show footer only on dashboard
                if (footer) footer.style.display = 'block';
                break;
            case 'headlines':
                mainContent.innerHTML = getHeadlinesContent();
                if (footer) footer.style.display = 'none';
                break;
            case 'events':
                mainContent.innerHTML = getEventsContent();
                if (footer) footer.style.display = 'none';
                break;
            case 'about':
                mainContent.innerHTML = getAboutContent();
                if (footer) footer.style.display = 'none';
                break;
            case 'people':
                mainContent.innerHTML = getPeopleContent();
                if (footer) footer.style.display = 'none';
                break;
            default:
                mainContent.innerHTML = getDashboardContent();
                if (footer) footer.style.display = 'block';
        }

        initializeDynamicContent(section);
        
        // Re-add ripple effects to newly created elements
        setTimeout(addRippleEffects, 50);
        
        // Trigger fade in effect
        setTimeout(() => {
            mainContent.style.opacity = '1';
            mainContent.style.transform = 'translateY(0)';
            // Make images expandable after content loads
            makeImagesExpandable();
        }, 50);
    }, 150);
}

function initializeDynamicContent(section) {
    if (section === 'dashboard') {
        initializeHeroSlider();
    }

    initializeSectionLinks();
}

function initializeSectionLinks() {
    const navItems = document.querySelectorAll('.nav-item');

    document.querySelectorAll('[data-section-link]').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const target = this.getAttribute('data-section-link');
            navItems.forEach(nav => nav.classList.remove('active'));

            const matchingNav = document.querySelector(`.nav-item[href="#${target}"]`);
            if (matchingNav) {
                matchingNav.classList.add('active');
            }

            loadSection(target);
        });
    });
}

function initializeHeroSlider() {
    const track = document.querySelector('.hero-slides');
    const slides = document.querySelectorAll('.hero-slide');
    const prevButton = document.querySelector('.slider-arrow.prev');
    const nextButton = document.querySelector('.slider-arrow.next');

    if (!track || !slides.length) {
        return;
    }

    let currentIndex = 0;

    function updateSlider() {
        track.style.transform = `translateX(-${currentIndex * 100}%)`;

        const dots = document.querySelectorAll('.slider-dot');
        dots.forEach((dot, index) => {
            dot.classList.toggle('active', index === currentIndex);
        });
    }

    if (slides.length === 1) {
        if (prevButton) prevButton.disabled = true;
        if (nextButton) nextButton.disabled = true;
        updateSlider();
        return;
    }

    if (prevButton) {
        prevButton.addEventListener('click', function() {
            currentIndex = (currentIndex - 1 + slides.length) % slides.length;
            updateSlider();
        });
    }

    if (nextButton) {
        nextButton.addEventListener('click', function() {
            currentIndex = (currentIndex + 1) % slides.length;
            updateSlider();
        });
    }

    document.querySelectorAll('.slider-dot').forEach((dot, index) => {
        dot.addEventListener('click', function() {
            currentIndex = index;
            updateSlider();
        });
    });

    updateSlider();
}

function renderFeatureCard(image, badge, title, text) {
    return `
        <div class="feature-card">
            <img src="${image}" alt="${title}" class="feature-image">
            <div class="feature-body">
                <span class="content-badge">${badge}</span>
                <h4>${title}</h4>
                <p>${text}</p>
            </div>
        </div>
    `;
}

function renderModernEventCard(item, hostedBy) {
    return `
        <article class="modern-event-card" onclick="openModal('${item.image}', '${item.title.replace(/'/g, "\\'")}', '${item.date}', '${item.location || 'PAMET'}', '${item.summary.replace(/'/g, "\\'")}')">
            <div class="modern-event-image-wrapper">
                <img src="${item.image}" alt="${item.title}" class="modern-event-image">
                <div class="modern-event-logo">
                    <img src="Logo/logo.jpg" alt="PAMET Logo">
                </div>
            </div>
            <div class="modern-event-content">
                <div class="modern-event-hosted">
                    <i class="fas fa-users"></i>
                    <span>HOSTED BY:</span>
                    <span>${hostedBy}</span>
                </div>
                <h3>${item.title}</h3>
                <p class="modern-event-description">${item.summary}</p>
                <div class="modern-event-date">
                    <i class="fas fa-calendar-alt"></i>
                    <span>${item.date}</span>
                </div>
                <div class="modern-event-location">
                    <i class="fas fa-map-marker-alt"></i>
                    <span>${item.location || 'PAMET'}</span>
                </div>
                <a href="#" class="modern-event-view-btn" onclick="event.stopPropagation(); openModal('${item.image}', '${item.title.replace(/'/g, "\\'")}', '${item.date}', '${item.location || 'PAMET'}', '${item.summary.replace(/'/g, "\\'")}'); return false;">
                    View Details <i class="fas fa-arrow-right"></i>
                </a>
            </div>
        </article>
    `;
}

function renderImageCard(item, badgeIcon) {
    return `
        <article class="content-card" onclick="openModal('${item.image}', '${item.title.replace(/'/g, "\\'")}', '${item.date}', '${item.location || 'PAMET'}', '${item.summary.replace(/'/g, "\\'")}')">
            <img src="${item.image}" alt="${item.title}" class="content-image">
            <div class="content-card-body">
                <div class="content-meta">
                    <span><i class="fas ${badgeIcon}"></i> ${item.date}</span>
                    <span>${item.location || 'PAMET'}</span>
                </div>
                <h3>${item.title}</h3>
                <p>${item.summary}</p>
            </div>
        </article>
    `;
}

function renderMiniList(items, icon) {
    return items.map(item => `
        <div class="activity-item">
            <div class="activity-icon"><i class="fas ${icon}"></i></div>
            <div class="activity-content">
                <div class="activity-title">${item.title}</div>
                <div class="activity-date">${item.date}</div>
            </div>
        </div>
    `).join('');
}

function renderHeroSlides() {
    return siteData.heroSlides.map(slide => `
        <article class="hero-slide">
            <img src="${slide.image}" alt="${slide.title}" class="hero-slide-image">
            <div class="hero-slide-overlay">
                <div class="hero-slide-content">
                    <span class="hero-eyebrow"><i class="fas fa-microscope"></i> PAMET Cavite Chapter · Est. 1963</span>
                    <h2>${slide.title}</h2>
                    <p>${slide.subtitle}</p>
                    <div class="hero-slide-actions">
                        <a href="#about" data-section-link="about" class="hero-button hero-button-primary">${slide.primaryAction}</a>
                        <a href="#people" data-section-link="people" class="hero-button hero-button-secondary">${slide.secondaryAction}</a>
                    </div>
                    <div class="hero-trust-strip">
                        <span class="hero-trust-item"><i class="fas fa-shield-alt"></i> PRC-Accredited Organization</span>
                        <span class="hero-trust-item"><i class="fas fa-graduation-cap"></i> Continuing Education</span>
                        <span class="hero-trust-item"><i class="fas fa-globe-asia"></i> Nationwide &amp; International Network</span>
                    </div>
                </div>
            </div>
        </article>
    `).join('');
}

function getDashboardContent() {
    setTimeout(guestLoadHomeAnnouncements, 0);
    return `
        <section class="home-hero-card">
            <div class="hero-slider-shell">
                <button class="slider-arrow prev" aria-label="Previous slide">
                    <i class="fas fa-chevron-left"></i>
                </button>
                <div class="hero-slider-window">
                    <div class="hero-slides">
                        ${renderHeroSlides()}
                    </div>
                </div>
                <button class="slider-arrow next" aria-label="Next slide">
                    <i class="fas fa-chevron-right"></i>
                </button>
            </div>
            <div class="slider-dots">
                ${siteData.heroSlides.map((_, index) => `<button class="slider-dot ${index === 0 ? 'active' : ''}" aria-label="Go to slide ${index + 1}"></button>`).join('')}
            </div>
        </section>

        <section class="landing-section">
            <div class="landing-section-header">
                <span class="landing-section-eyebrow">Why PAMET Cavite</span>
                <h2 class="landing-section-title">Built for Every Medical Technologist</h2>
                <p class="landing-section-subtitle">From day-one licensure support to national and international recognition, PAMET Cavite Chapter walks with you at every stage of your professional journey.</p>
            </div>
            <div class="why-join-grid">
                <article class="why-join-card">
                    <div class="why-join-icon"><i class="fas fa-address-card"></i></div>
                    <h3>Member Benefits</h3>
                    <p>Access exclusive resources, chapter updates, membership guidance, and professional support.</p>
                </article>
                <article class="why-join-card">
                    <div class="why-join-icon"><i class="fas fa-calendar-check"></i></div>
                    <h3>Upcoming Events</h3>
                    <p>Register for local and national PAMET events, meetings, and chapter-based activities.</p>
                </article>
                <article class="why-join-card">
                    <div class="why-join-icon"><i class="fas fa-globe"></i></div>
                    <h3>International Events</h3>
                    <p>Connect with global laboratory science professionals and attend international conferences.</p>
                </article>
                <article class="why-join-card">
                    <div class="why-join-icon"><i class="fas fa-graduation-cap"></i></div>
                    <h3>Continuing Education</h3>
                    <p>Grow your competencies through seminars, conventions, and CPD-accredited training programs.</p>
                </article>
            </div>
        </section>

        <section class="landing-section">
            <div class="landing-updates-header">
                <div>
                    <h2>Latest From PAMET Cavite</h2>
                    <p>Announcements, the 2026 calendar of activities, and this quarter's professional spotlight.</p>
                </div>
                <a href="#headlines" data-section-link="headlines" class="home-panel-action">View All Announcements</a>
            </div>
            <section class="home-bottom-grid">
                <article class="home-panel">
                    <div class="home-panel-header">
                        <div class="home-panel-title-wrap">
                            <div class="home-panel-title-icon"><i class="fas fa-bullhorn"></i></div>
                            <h3>Public Announcements</h3>
                        </div>
                        <a href="#headlines" data-section-link="headlines" class="home-panel-action">View All</a>
                    </div>
                    <div class="announcement-list" id="homeAnnouncementList">
                        <p style="color:#6b7280;font-size:13px;">Loading announcements…</p>
                    </div>
                </article>

                <article class="home-panel calendar-panel">
                    <div class="home-panel-header">
                        <div class="home-panel-title-wrap">
                            <div class="home-panel-title-icon"><i class="fas fa-calendar-alt"></i></div>
                            <h3>Calendar of Events</h3>
                        </div>
                        <a href="#" onclick="event.preventDefault(); openModal('${siteData.calendarImage}', 'Calendar of Activities', '2026', 'Cavite Chapter', 'View the complete calendar of PAMET Cavite Chapter activities for 2026.');" class="home-panel-action">View Calendar</a>
                    </div>
                    <div class="calendar-panel-content">
                        <img src="${siteData.calendarImage}" alt="Calendar of Events" class="calendar-panel-image" onclick="openModal('${siteData.calendarImage}', 'Calendar of Activities', '2026', 'Cavite Chapter', 'View the complete calendar of PAMET Cavite Chapter activities for 2026.');" style="cursor: pointer;">
                        <div class="calendar-panel-text">
                            <span class="content-badge">Cavite Chapter</span>
                            <h4>Calendar of Events</h4>
                            <p>The main dashboard highlights the local PAMET content into clear visual sections for members and visitors.</p>
                        </div>
                    </div>
                </article>

                <article class="home-panel spotlight-panel">
                    <div class="home-panel-header">
                        <div class="home-panel-title-wrap">
                            <div class="home-panel-title-icon"><i class="fas fa-user"></i></div>
                            <h3>Professional Spotlight</h3>
                        </div>
                    </div>
                    <div class="spotlight-card" onclick="openSpotlightModal()">
                        <img src="Professional Spotlight/Dr. Fedelyn P. Estrella.png" alt="Dr. Fedelyn P. Estrella" class="spotlight-avatar">
                        <div class="spotlight-summary">
                            <h4>Dr. Fedelyn P. Estrella</h4>
                            <p>Chapter President of PAMET Cavite Chapter (2026), Pioneer Red Cross Council Member, and National Community Outreach Award Winner. Click to view full profile and achievements.</p>
                            <button class="home-panel-button" type="button">View Profile</button>
                        </div>
                    </div>
                </article>
            </section>
        </section>

        <section class="landing-section landing-cta-banner">
            <h2 class="landing-cta-title">Ready to Advance Your Career in Medical Laboratory Science?</h2>
            <p class="landing-cta-subtitle">Join hundreds of Cavite-based Medical Technologists in a professional community built on integrity, continuing education, and nationwide advocacy.</p>
            <div class="landing-cta-actions">
                <a href="registration.html" class="landing-cta-btn landing-cta-btn-primary"><i class="fas fa-user-plus"></i> Join PAMET Cavite</a>
                <a href="#about" data-section-link="about" class="landing-cta-btn landing-cta-btn-secondary"><i class="fas fa-circle-info"></i> Learn More</a>
            </div>
        </section>
    `;
}

function getHeadlinesContent() {
    setTimeout(guestLoadAnnouncements, 0);
    return `
        <h1 class="page-title">Public Announcements</h1>
        <p class="page-subtitle">Stay informed with the latest news, updates, and important notices from PAMET and the Medical Technology community.</p>
        
        <section class="modern-events-grid" id="guestAnnouncementsGrid">
            <p style="color:#6b7280;">Loading announcements…</p>
        </section>

        <h2 style="font-size:18px;font-weight:700;color:#1f2937;margin:30px 0 16px;">
            <i class="fas fa-history" style="color:#6b7280;margin-right:8px;"></i>Past Announcements
        </h2>
        <section class="modern-events-grid">
            <article class="modern-event-card" style="opacity:0.75;cursor:pointer;" onclick="openPastModal('Headlines/call-for-nomination-2026.jpg','ARCHIVED','Call for Nomination: Outstanding Professional 2025','April 20, 2025','PAMET','PAMET opened nominations for exemplary Medical Laboratory Science professionals who demonstrated leadership and excellence in 2025.')">
                <div class="modern-event-image-wrapper">
                    <img src="Headlines/call-for-nomination-2026.jpg" alt="Past" class="modern-event-image" style="filter:grayscale(40%);">
                    <div class="modern-event-logo"><img src="Logo/logo.jpg" alt="PAMET Logo"></div>
                    <span style="position:absolute;top:12px;left:12px;background:#6b7280;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:20px;">ARCHIVED</span>
                </div>
                <div class="modern-event-content">
                    <div class="modern-event-hosted">
                        <i class="fas fa-users"></i>
                        <span>HOSTED BY:</span>
                        <span>PAMET CAVITE CHAPTER</span>
                    </div>
                    <h3>Call for Nomination: Outstanding Professional 2025</h3>
                    <p class="modern-event-description">PAMET opened nominations for exemplary Medical Laboratory Science professionals who demonstrated leadership and excellence in 2025.</p>
                    <div class="modern-event-date"><i class="fas fa-calendar-alt"></i><span>April 20, 2025</span></div>
                    <div class="modern-event-location"><i class="fas fa-tag"></i><span>PAMET</span></div>
                    <a href="#" class="modern-event-view-btn" onclick="event.stopPropagation(); openPastModal('Headlines/call-for-nomination-2026.jpg','ARCHIVED','Call for Nomination: Outstanding Professional 2025','April 20, 2025','PAMET','PAMET opened nominations for exemplary Medical Laboratory Science professionals who demonstrated leadership and excellence in 2025.'); return false;">
                        View Details <i class="fas fa-arrow-right"></i>
                    </a>
                </div>
            </article>
            <article class="modern-event-card" style="opacity:0.75;cursor:pointer;" onclick="openPastModal('Headlines/pinas-2026.jpg','ARCHIVED','2025 National Elections — Final Results','July 3, 2025','PAMET','The 2025 national officer elections concluded. Thank you to all members who participated and exercised their right to vote.')">
                <div class="modern-event-image-wrapper">
                    <img src="Headlines/pinas-2026.jpg" alt="Past" class="modern-event-image" style="filter:grayscale(40%);">
                    <div class="modern-event-logo"><img src="Logo/logo.jpg" alt="PAMET Logo"></div>
                    <span style="position:absolute;top:12px;left:12px;background:#6b7280;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:20px;">ARCHIVED</span>
                </div>
                <div class="modern-event-content">
                    <div class="modern-event-hosted">
                        <i class="fas fa-users"></i>
                        <span>HOSTED BY:</span>
                        <span>PAMET CAVITE CHAPTER</span>
                    </div>
                    <h3>2025 National Elections — Final Results</h3>
                    <p class="modern-event-description">The 2025 national officer elections concluded. Thank you to all members who participated and exercised their right to vote.</p>
                    <div class="modern-event-date"><i class="fas fa-calendar-alt"></i><span>July 3, 2025</span></div>
                    <div class="modern-event-location"><i class="fas fa-tag"></i><span>PAMET</span></div>
                    <a href="#" class="modern-event-view-btn" onclick="event.stopPropagation(); openPastModal('Headlines/pinas-2026.jpg','ARCHIVED','2025 National Elections — Final Results','July 3, 2025','PAMET','The 2025 national officer elections concluded. Thank you to all members who participated and exercised their right to vote.'); return false;">
                        View Details <i class="fas fa-arrow-right"></i>
                    </a>
                </div>
            </article>
        </section>
    `;
}

function getEventsContent() {
    setTimeout(guestLoadEvents, 0);
    setTimeout(guestLoadPastEvents, 0);
    return `
        <h1 class="page-title">Upcoming Events</h1>
        <p class="page-subtitle">Join us at these exciting events and professional development opportunities organized by PAMET chapters nationwide.</p>
        
        <section class="modern-events-grid" id="guestEventsGrid">
            <p style="color:#6b7280;">Loading events…</p>
        </section>

        <h2 style="font-size:18px;font-weight:700;color:#1f2937;margin:30px 0 16px;">
            <i class="fas fa-history" style="color:#6b7280;margin-right:8px;"></i>Past Events
        </h2>
        <section class="modern-events-grid" id="guestPastEventsGrid">
            <p style="color:#6b7280;">Loading past events…</p>
        </section>
    `;
}

function getInternationalContent() {
    return `
        <h1 class="page-title">International Events</h1>
        <p class="page-subtitle">International opportunities and laboratory science engagements connecting Filipino medical technologists to the global community.</p>
        
        <section class="modern-events-grid">
            ${siteData.international.map(item => renderModernEventCard(item, 'PAMET CAVITE CHAPTER')).join('')}
        </section>

        <h2 style="font-size:18px;font-weight:700;color:#1f2937;margin:30px 0 16px;">
            <i class="fas fa-history" style="color:#6b7280;margin-right:8px;"></i>Past International Events
        </h2>
        <section class="modern-events-grid">
            <article class="modern-event-card" style="opacity:0.75;cursor:pointer;" onclick="openPastModal('International Events/accls-2026.jpg','CONCLUDED','ACCLS 2025','July 30-31, 2025','Singapore','The 2025 ACCLS congress brought together laboratory science professionals from across Asia for knowledge exchange and collaboration.')">
                <div class="modern-event-image-wrapper">
                    <img src="International Events/accls-2026.jpg" alt="Past Event" class="modern-event-image" style="filter:grayscale(40%);">
                    <div class="modern-event-logo"><img src="Logo/logo.jpg" alt="PAMET Logo"></div>
                    <span style="position:absolute;top:12px;left:12px;background:#6b7280;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:20px;">CONCLUDED</span>
                </div>
                <div class="modern-event-content">
                    <div class="modern-event-hosted">
                        <i class="fas fa-users"></i>
                        <span>HOSTED BY:</span>
                        <span>PAMET CAVITE CHAPTER</span>
                    </div>
                    <h3>ACCLS 2025</h3>
                    <p class="modern-event-description">The 2025 ACCLS congress brought together laboratory science professionals from across Asia for knowledge exchange and collaboration.</p>
                    <div class="modern-event-date"><i class="fas fa-calendar-alt"></i><span>July 30-31, 2025</span></div>
                    <div class="modern-event-location"><i class="fas fa-map-marker-alt"></i><span>Singapore</span></div>
                    <a href="#" class="modern-event-view-btn" onclick="event.stopPropagation(); openPastModal('International Events/accls-2026.jpg','CONCLUDED','ACCLS 2025','July 30-31, 2025','Singapore','The 2025 ACCLS congress brought together laboratory science professionals from across Asia for knowledge exchange and collaboration.'); return false;">
                        View Details <i class="fas fa-arrow-right"></i>
                    </a>
                </div>
            </article>
            <article class="modern-event-card" style="opacity:0.75;cursor:pointer;" onclick="openPastModal('International Events/ifbls-2026.jpg','CONCLUDED','IFBLS 2025','September 23-27, 2025','Seoul, South Korea','A global professional forum supporting standards, advocacy, and continuing education for laboratory medicine professionals worldwide.')">
                <div class="modern-event-image-wrapper">
                    <img src="International Events/ifbls-2026.jpg" alt="Past Event" class="modern-event-image" style="filter:grayscale(40%);">
                    <div class="modern-event-logo"><img src="Logo/logo.jpg" alt="PAMET Logo"></div>
                    <span style="position:absolute;top:12px;left:12px;background:#6b7280;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:20px;">CONCLUDED</span>
                </div>
                <div class="modern-event-content">
                    <div class="modern-event-hosted">
                        <i class="fas fa-users"></i>
                        <span>HOSTED BY:</span>
                        <span>PAMET CAVITE CHAPTER</span>
                    </div>
                    <h3>IFBLS 2025</h3>
                    <p class="modern-event-description">A global professional forum supporting standards, advocacy, and continuing education for laboratory medicine professionals worldwide.</p>
                    <div class="modern-event-date"><i class="fas fa-calendar-alt"></i><span>September 23-27, 2025</span></div>
                    <div class="modern-event-location"><i class="fas fa-map-marker-alt"></i><span>Seoul, South Korea</span></div>
                    <a href="#" class="modern-event-view-btn" onclick="event.stopPropagation(); openPastModal('International Events/ifbls-2026.jpg','CONCLUDED','IFBLS 2025','September 23-27, 2025','Seoul, South Korea','A global professional forum supporting standards, advocacy, and continuing education for laboratory medicine professionals worldwide.'); return false;">
                        View Details <i class="fas fa-arrow-right"></i>
                    </a>
                </div>
            </article>
            <article class="modern-event-card" style="opacity:0.75;cursor:pointer;" onclick="openPastModal('International Events/ifcc-2026.jpg','CONCLUDED','IFCC 2025','October 25-29, 2025','Bangkok, Thailand','Scientific sessions highlighting advances in diagnostics, quality systems, and clinical laboratory practice.')">
                <div class="modern-event-image-wrapper">
                    <img src="International Events/ifcc-2026.jpg" alt="Past Event" class="modern-event-image" style="filter:grayscale(40%);">
                    <div class="modern-event-logo"><img src="Logo/logo.jpg" alt="PAMET Logo"></div>
                    <span style="position:absolute;top:12px;left:12px;background:#6b7280;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:20px;">CONCLUDED</span>
                </div>
                <div class="modern-event-content">
                    <div class="modern-event-hosted">
                        <i class="fas fa-users"></i>
                        <span>HOSTED BY:</span>
                        <span>PAMET CAVITE CHAPTER</span>
                    </div>
                    <h3>IFCC 2025</h3>
                    <p class="modern-event-description">Scientific sessions highlighting advances in diagnostics, quality systems, and clinical laboratory practice.</p>
                    <div class="modern-event-date"><i class="fas fa-calendar-alt"></i><span>October 25-29, 2025</span></div>
                    <div class="modern-event-location"><i class="fas fa-map-marker-alt"></i><span>Bangkok, Thailand</span></div>
                    <a href="#" class="modern-event-view-btn" onclick="event.stopPropagation(); openPastModal('International Events/ifcc-2026.jpg','CONCLUDED','IFCC 2025','October 25-29, 2025','Bangkok, Thailand','Scientific sessions highlighting advances in diagnostics, quality systems, and clinical laboratory practice.'); return false;">
                        View Details <i class="fas fa-arrow-right"></i>
                    </a>
                </div>
            </article>
        </section>
    `;
}

function getAboutContent() {
    return `
        <div class="landing-section-header" style="margin-bottom:28px;">
            <span class="landing-section-eyebrow">About Us</span>
            <h1 class="landing-section-title">About PAMET Cavite</h1>
            <p class="landing-section-subtitle">Our vision, mission, core values, and code of ethics guiding every Medical Technologist in the Cavite Chapter.</p>
        </div>

        <!-- Hero Banner -->
        <section class="about-hero-banner">
            <div class="about-hero-info">
                <span class="about-hero-eyebrow"><i class="fas fa-shield-alt"></i> Est. 1963 · PRC-Accredited</span>
                <h2>The Only Accredited Voice of Filipino Medical Technologists</h2>
                <p>PAMET is a non-stock, non-profit professional organization dedicated to advancing Medical Laboratory Science and empowering every member through continuing education, advocacy, and a nationwide professional network.</p>
                <div class="about-hero-facts">
                    <div class="about-hero-fact"><strong>1963</strong><span>Founded</span></div>
                    <div class="about-hero-fact"><strong>Non-Stock</strong><span>Non-Profit Org</span></div>
                    <div class="about-hero-fact"><strong>PRC</strong><span>Accredited</span></div>
                    <div class="about-hero-fact"><strong>Cavite</strong><span>Local Chapter</span></div>
                </div>
            </div>
            <div class="about-hero-visual">
                <div class="about-hero-seal-ring">
                    <img src="Logo/logo.jpg" alt="PAMET Seal" class="about-hero-seal-img">
                </div>
            </div>
        </section>

        <!-- Main Display Area -->
        <div id="aboutMainDisplay" class="about-main-display">

            <!-- Vision and Mission -->
            <section class="about-split-grid">
                <article class="about-split-card">
                    <div class="about-split-icon"><i class="fas fa-eye"></i></div>
                    <div class="about-split-body">
                        <h3>Our Vision</h3>
                        <p>PAMET shall be the constant prime mover in advancing the Medical Laboratory Science profession for the continuous growth and development of its members.</p>
                    </div>
                </article>
                <article class="about-split-card accent-deep">
                    <div class="about-split-icon"><i class="fas fa-flag"></i></div>
                    <div class="about-split-body">
                        <h3>Our Mission</h3>
                        <p>To realize its vision, PAMET shall be an association that will uphold professional core values; develop and sustain comprehensive programs to enhance competencies of the Medical Laboratory Science professionals; collaborate with the different stakeholders of health and make its services important to the beneficiaries of its services.</p>
                    </div>
                </article>
            </section>

            <!-- What is PAMET Section -->
            <section class="about-simple-section">
                <h2 class="simple-section-title">
                    <i class="fas fa-info-circle"></i>
                    What is PAMET?
                </h2>
                <div class="about-intro-grid">
                    <p class="about-intro-copy">PAMET is the <strong>only accredited professional organization</strong> for registered Medical Laboratory Science practitioners in the Philippines — built on continuing education, advocacy, and community.</p>
                    <div class="simple-grid">
                        <article class="simple-item-card">
                            <div class="simple-item-icon">
                                <i class="fas fa-building"></i>
                            </div>
                            <div class="simple-item-content">
                                <h4>Prof Org</h4>
                                <p>is the only accredited professional organization for registered Medical Laboratory Science/med tech in the Philippines. It is a non-stock, non-profit organization dedicated to the welfare and advancement of its members.</p>
                            </div>
                        </article>
                        <article class="simple-item-card">
                            <div class="simple-item-icon">
                                <i class="fas fa-graduation-cap"></i>
                            </div>
                            <div class="simple-item-content">
                                <h4>Cont Ed</h4>
                                <p>provides opportunities for professional development through seminars, conventions, and training programs that enhance the competencies and skills of Medical Laboratory Science professionals.</p>
                            </div>
                        </article>
                        <article class="simple-item-card">
                            <div class="simple-item-icon">
                                <i class="fas fa-gavel"></i>
                            </div>
                            <div class="simple-item-content">
                                <h4>PAMET</h4>
                                <p>actively represents the interests of Medical Technologists at national and international levels, influencing healthcare policies and ensuring professional recognition and fair compensation.</p>
                            </div>
                        </article>
                        <article class="simple-item-card">
                            <div class="simple-item-icon">
                                <i class="fas fa-network-wired"></i>
                            </div>
                            <div class="simple-item-content">
                                <h4>Prof Network</h4>
                                <p>connects you with a robust team of peers and mentors through events and activities that provide opportunities for collaboration, career advancement, and professional growth.</p>
                            </div>
                        </article>
                    </div>
                </div>
            </section>

            <!-- Core Values -->
            <section class="about-values-band">
                <h2 class="simple-section-title">
                    <i class="fas fa-star"></i>
                    Core Values
                </h2>
                <div class="simple-values-grid">
                    <div class="simple-value-card">
                        <div class="simple-value-icon"><i class="fas fa-shield-alt"></i></div>
                        <h4>Integrity</h4>
                        <p>Upholding honesty, transparency, and ethical standards in all professional activities and interactions.</p>
                    </div>
                    <div class="simple-value-card">
                        <div class="simple-value-icon"><i class="fas fa-user-tie"></i></div>
                        <h4>Professionalism</h4>
                        <p>Maintaining the highest standards of practice, competence, and conduct in Medical Laboratory Science.</p>
                    </div>
                    <div class="simple-value-card">
                        <div class="simple-value-icon"><i class="fas fa-handshake"></i></div>
                        <h4>Commitment</h4>
                        <p>Dedicating ourselves to the advancement of the profession and service to the community.</p>
                    </div>
                    <div class="simple-value-card">
                        <div class="simple-value-icon"><i class="fas fa-trophy"></i></div>
                        <h4>Excellence</h4>
                        <p>Striving for continuous improvement and the highest quality in laboratory practice and patient care.</p>
                    </div>
                    <div class="simple-value-card">
                        <div class="simple-value-icon"><i class="fas fa-users"></i></div>
                        <h4>Unity</h4>
                        <p>Working together as one professional community to achieve common goals and strengthen our profession.</p>
                    </div>
                </div>
            </section>

            <!-- Code of Ethics -->
            <section class="about-simple-section">
                <h2 class="simple-section-title">
                    <i class="fas fa-balance-scale"></i>
                    Code of Ethics
                </h2>
                <div class="ethics-section-grid">
                    <p class="simple-intro">PAMET provides the opportunity to uphold the principles, core values, and code of ethics of the profession, advocating the highest standards of professional and ethical practices. The Code of Ethics ensures patient safety and welfare while guiding medical technologists in upholding integrity, competence, and accountability.</p>
                    <div class="ethics-timeline">
                        <div class="ethics-timeline-item">
                            <span class="simple-num">1</span>
                            <p>Accept responsibilities and trust reposed in accordance with the laws</p>
                        </div>
                        <div class="ethics-timeline-item">
                            <span class="simple-num">2</span>
                            <p>Uphold the law of the land and work within legal framework</p>
                        </div>
                        <div class="ethics-timeline-item">
                            <span class="simple-num">3</span>
                            <p>Avoid questionable enterprises and maintain professional dignity</p>
                        </div>
                        <div class="ethics-timeline-item">
                            <span class="simple-num">4</span>
                            <p>Be fair and loyal to employers, colleagues, and patients</p>
                        </div>
                        <div class="ethics-timeline-item">
                            <span class="simple-num">5</span>
                            <p>Maintain confidentiality of patient information</p>
                        </div>
                        <div class="ethics-timeline-item">
                            <span class="simple-num">6</span>
                            <p>Promote and advance the profession through continuous learning</p>
                        </div>
                        <div class="ethics-timeline-item">
                            <span class="simple-num">7</span>
                            <p>Report any violations of ethics to appropriate authorities</p>
                        </div>
                        <div class="ethics-timeline-item">
                            <span class="simple-num">8</span>
                            <p>Practice with competence, accountability, and patient safety</p>
                        </div>
                    </div>
                </div>
            </section>

            <!-- Why Join PAMET -->
            <section class="about-simple-section">
                <h2 class="simple-section-title">
                    <i class="fas fa-heart"></i>
                    Why Join PAMET?
                </h2>
                <div class="about-benefits-grid">
                    <article class="about-benefit-card">
                        <div class="about-benefit-icon"><i class="fas fa-certificate"></i></div>
                        <h4>Professional Identity</h4>
                        <p>Establish your professional identity, pride, and independence as a Medical Laboratory Scientist.</p>
                    </article>
                    <article class="about-benefit-card">
                        <div class="about-benefit-icon"><i class="fas fa-chalkboard-teacher"></i></div>
                        <h4>Skills Enhancement</h4>
                        <p>Access to comprehensive programs that enhance your competencies and keep you updated.</p>
                    </article>
                    <article class="about-benefit-card">
                        <div class="about-benefit-icon"><i class="fas fa-briefcase"></i></div>
                        <h4>Career Opportunities</h4>
                        <p>Open doors to career advancement through referrals, recommendations, and job opportunities.</p>
                    </article>
                    <article class="about-benefit-card">
                        <div class="about-benefit-icon"><i class="fas fa-hands-helping"></i></div>
                        <h4>Community Support</h4>
                        <p>Foster camaraderie and support among members, helping you grow personally and professionally.</p>
                    </article>
                    <article class="about-benefit-card">
                        <div class="about-benefit-icon"><i class="fas fa-crown"></i></div>
                        <h4>Leadership Roles</h4>
                        <p>Take on leadership positions and influence the direction of the profession.</p>
                    </article>
                    <article class="about-benefit-card">
                        <div class="about-benefit-icon"><i class="fas fa-globe-americas"></i></div>
                        <h4>Global Connection</h4>
                        <p>Collaborate with international healthcare organizations and attend global conferences.</p>
                    </article>
                </div>
            </section>

            <!-- Resources -->
            <section class="about-resource-section">
                <div class="landing-section-header" style="margin-bottom:20px; max-width:100%; text-align:left; margin-left:0;">
                    <span class="landing-section-eyebrow">Explore More</span>
                    <h2 class="landing-section-title" style="font-size:24px;">PAMET Traditions &amp; Symbols</h2>
                </div>
                <div class="about-resource-grid">
                    <button class="about-resource-card" onclick="showAboutContent('vision')">
                        <div class="about-resource-icon"><i class="fas fa-image"></i></div>
                        <h4>PAMET Logo</h4>
                        <p>The meaning behind our official seal and symbols.</p>
                        <span class="about-resource-card-cta">View Details <i class="fas fa-arrow-right"></i></span>
                    </button>
                    <button class="about-resource-card" onclick="showAboutContent('hymn')">
                        <div class="about-resource-icon"><i class="fas fa-music"></i></div>
                        <h4>PAMET Hymn</h4>
                        <p>"Beloved PAMET" — our official chapter hymn.</p>
                        <span class="about-resource-card-cta">View Details <i class="fas fa-arrow-right"></i></span>
                    </button>
                    <button class="about-resource-card" onclick="showAboutContent('prayers')">
                        <div class="about-resource-icon"><i class="fas fa-praying-hands"></i></div>
                        <h4>PAMET Prayers</h4>
                        <p>The Medical Technologist's Prayer.</p>
                        <span class="about-resource-card-cta">View Details <i class="fas fa-arrow-right"></i></span>
                    </button>
                </div>
            </section>
        </div>
    `;
}

function getPeopleContent() {
    return `
        <section class="membership-hero-new">
            <div class="membership-hero-left">
                <div class="membership-hero-top">
                    <img src="Logo/logo.jpg" alt="PAMET Logo" class="membership-hero-logo">
                    <div class="membership-hero-brand">
                        <h3>PHILIPPINE ASSOCIATION OF MEDICAL TECHNOLOGISTS, INC.</h3>
                        <p>Cavite Chapter</p>
                    </div>
                </div>
                
                <span class="membership-hero-badge-new">
                    <i class="fas fa-users"></i>
                    MEMBERSHIP
                </span>
                
                <h1 class="membership-hero-title-new">
                    Be Part of a Community<br>
                    That <span>Empowers and Inspires</span>
                </h1>
                
                <p class="membership-hero-subtitle-new">
                    Join PAMET Cavite and grow together with fellow Medical Technologists through learning, leadership, and meaningful connections.
                </p>
                
                <div class="membership-hero-actions-new">
                    <a href="registration.html" class="membership-hero-button-new primary">
                        <i class="fas fa-file-alt"></i>
                        Apply for Membership
                        <i class="fas fa-arrow-right"></i>
                    </a>
                    <a href="#about" data-section-link="about" class="membership-hero-button-new secondary">
                        <i class="fas fa-info-circle"></i>
                        Learn More
                    </a>
                </div>
                
                <div class="membership-hero-features">
                    <div class="membership-hero-feature">
                        <div class="membership-hero-feature-icon">
                            <i class="fas fa-users"></i>
                        </div>
                        <div class="membership-hero-feature-text">
                            <h4>Stronger Together</h4>
                            <p>Your journey as a Medical Technologist matters. Let's build a better profession together.</p>
                        </div>
                    </div>
                    <div class="membership-hero-feature">
                        <div class="membership-hero-feature-icon">
                            <i class="fas fa-graduation-cap"></i>
                        </div>
                        <div class="membership-hero-feature-text">
                            <h4>Grow Your Career</h4>
                            <p>Access resources, seminars, and opportunities that help you excel and succeed.</p>
                        </div>
                    </div>
                    <div class="membership-hero-feature">
                        <div class="membership-hero-feature-icon">
                            <i class="fas fa-hand-holding-heart"></i>
                        </div>
                        <div class="membership-hero-feature-text">
                            <h4>Make an Impact</h4>
                            <p>Contribute to the profession and your community. Together, we create positive change.</p>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="membership-hero-right">
                <div class="membership-hero-curve"></div>
                <img src="EMILIO/Gen._Emilio_Aguinaldo_Shrine.jpg" alt="Emilio Aguinaldo Shrine" class="membership-hero-image-new">
            </div>
        </section>
        
        <section class="membership-info-grid">
            <div class="membership-info-card">
                <div class="membership-info-card-header">
                    <div class="membership-info-card-icon">
                        <i class="fas fa-star"></i>
                    </div>
                    <h3>Why Become a PAMET Member?</h3>
                </div>
                <div class="membership-benefits-grid">
                    <div class="membership-benefit-item">
                        <div class="membership-benefit-icon">
                            <i class="fas fa-user-friends"></i>
                        </div>
                        <div class="membership-benefit-text">
                            <h4>Professional Network</h4>
                            <p>Connect with thousands of fellow Medical Technologists.</p>
                        </div>
                        <i class="fas fa-chevron-right"></i>
                    </div>
                    <div class="membership-benefit-item">
                        <div class="membership-benefit-icon">
                            <i class="fas fa-bell"></i>
                        </div>
                        <div class="membership-benefit-text">
                            <h4>Real-Time Updates</h4>
                            <p>Receive exclusive updates on chapter activities, announcements, and key professional programs.</p>
                        </div>
                        <i class="fas fa-chevron-right"></i>
                    </div>
                    <div class="membership-benefit-item">
                        <div class="membership-benefit-icon">
                            <i class="fas fa-users"></i>
                        </div>
                        <div class="membership-benefit-text">
                            <h4>Leadership & Community</h4>
                            <p>Develop leadership skills and give back through active participation and community involvement.</p>
                        </div>
                        <i class="fas fa-chevron-right"></i>
                    </div>
                    <div class="membership-benefit-item">
                        <div class="membership-benefit-icon">
                            <i class="fas fa-graduation-cap"></i>
                        </div>
                        <div class="membership-benefit-text">
                            <h4>Education & Growth</h4>
                            <p>Stay informed with opportunities for professional growth, accredited seminars, and organization activities.</p>
                        </div>
                        <i class="fas fa-chevron-right"></i>
                    </div>
                </div>
            </div>
            
            <div class="membership-info-card">
                <div class="membership-info-card-header">
                    <div class="membership-info-card-icon">
                        <i class="fas fa-list-ol"></i>
                    </div>
                    <h3>How to Be a Member?</h3>
                </div>
                <div class="membership-steps-list">
                    <div class="membership-step-item">
                        <div class="membership-step-number">1</div>
                        <div class="membership-step-content">
                            <h4>Fill Out the Membership Form</h4>
                            <p>To be a member, you need to fill up all details in membership form completely and correctly.</p>
                        </div>
                        <div class="membership-step-icon">
                            <i class="fas fa-file-alt"></i>
                        </div>
                    </div>
                    <div class="membership-step-item">
                        <div class="membership-step-number">2</div>
                        <div class="membership-step-content">
                            <h4>Create an Account</h4>
                            <p>After submitting the form, you will be required to create account for your application.</p>
                        </div>
                        <div class="membership-step-icon">
                            <i class="fas fa-user-plus"></i>
                        </div>
                    </div>
                    <div class="membership-step-item">
                        <div class="membership-step-number">3</div>
                        <div class="membership-step-content">
                            <h4>Log In & Track Your Application</h4>
                            <p>Once your account is created, you will be able to log in and see your application status.</p>
                        </div>
                        <div class="membership-step-icon">
                            <i class="fas fa-check-circle"></i>
                        </div>
                    </div>
                </div>
            </div>
        </section>
        
        <section class="membership-stats">
            <div class="membership-stat-item">
                <i class="fas fa-users"></i>
                <div class="membership-stat-number">1,500+</div>
                <div class="membership-stat-label">Active Members</div>
            </div>
            <div class="membership-stat-item">
                <i class="fas fa-calendar-alt"></i>
                <div class="membership-stat-number">35+</div>
                <div class="membership-stat-label">Chapter Events</div>
            </div>
            <div class="membership-stat-item">
                <i class="fas fa-book-open"></i>
                <div class="membership-stat-number">20+</div>
                <div class="membership-stat-label">CPD Seminars</div>
            </div>
            <div class="membership-stat-item">
                <i class="fas fa-shield-alt"></i>
                <div class="membership-stat-number">Since 1963</div>
                <div class="membership-stat-label">Serving the Profession</div>
            </div>
        </section>
    `;
}

// Modal Functions

// Local, public/ served asset folders (checked out of the repo). Anything
// else is a private Supabase Storage path that must be resolved to a
// short-lived signed URL before it can be displayed.
function guestIsLocalAsset(path) {
    return !path || /^(Logo|International Events|Headlines|Events|EMILIO|content|Calendar of Activities|Professional Spotlight)\//.test(path) || /^https?:\/\//.test(path);
}

function openModal(image, title, date, location, summary) {
    const modal = document.getElementById('eventModal');
    if (!modal) {
        createModal();
    }

    const img = document.getElementById('modalImage');
    img.src = 'Logo/logo.jpg';
    img.style.objectFit = 'contain';
    img.style.background = '#f9fafb';

    if (guestIsLocalAsset(image)) {
        img.src = image;
        if (!/Logo\//.test(image)) { img.style.objectFit = 'cover'; img.style.background = ''; }
    } else {
        guestApiFetch('/public/documents/signed-url?path=' + encodeURIComponent(image))
            .then((r) => { img.src = r.url; img.style.objectFit = 'cover'; img.style.background = ''; })
            .catch(() => { /* keep the logo placeholder on failure */ });
    }

    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalDate').textContent = date;
    document.getElementById('modalLocation').textContent = location;
    document.getElementById('modalSummary').textContent = summary;
    document.getElementById('eventModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    document.getElementById('eventModal').style.display = 'none';
    document.body.style.overflow = 'auto';
}

function createModal() {
    const modalHTML = `
        <div id="eventModal" class="modal" onclick="closeModal()">
            <div class="modal-content" onclick="event.stopPropagation()">
                <button class="modal-close" onclick="closeModal()">
                    <i class="fas fa-times"></i>
                </button>
                <div class="modal-body">
                    <div class="modal-image-section">
                        <img id="modalImage" src="" alt="Event Image" class="modal-image">
                    </div>
                    <div class="modal-details-section">
                        <h2 id="modalTitle" class="modal-title"></h2>
                        <div class="modal-meta">
                            <div class="modal-meta-item">
                                <i class="fas fa-calendar-alt"></i>
                                <span id="modalDate"></span>
                            </div>
                            <div class="modal-meta-item">
                                <i class="fas fa-map-marker-alt"></i>
                                <span id="modalLocation"></span>
                            </div>
                            <div class="modal-meta-item">
                                <i class="fas fa-users"></i>
                                <span>PAMET CAVITE CHAPTER</span>
                            </div>
                        </div>
                        <p id="modalSummary" class="modal-summary"></p>
                        <div class="modal-actions">
                            <button class="action-button secondary-action" onclick="closeModal()">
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

// Close modal on Escape key
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const modal = document.getElementById('eventModal');
        if (modal && modal.style.display === 'flex') {
            closeModal();
        }
        const pastModal = document.getElementById('pastEventModal');
        if (pastModal && pastModal.style.display === 'flex') {
            closePastModal();
        }
        const imageModal = document.getElementById('imageExpandModal');
        if (imageModal && imageModal.style.display === 'flex') {
            closeImageExpand();
        }
    }
});

// Image Expand Functions
function expandImage(imageSrc, altText) {
    // Create modal if it doesn't exist
    if (!document.getElementById('imageExpandModal')) {
        const modalHTML = `
            <div id="imageExpandModal" class="image-expand-modal" onclick="closeImageExpand()">
                <button class="image-modal-close" onclick="closeImageExpand()">
                    <i class="fas fa-times"></i>
                </button>
                <img id="expandedImage" src="" alt="" class="expanded-image" onclick="event.stopPropagation()">
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }
    
    document.getElementById('expandedImage').src = imageSrc;
    document.getElementById('expandedImage').alt = altText || 'Expanded Image';
    document.getElementById('imageExpandModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeImageExpand() {
    const modal = document.getElementById('imageExpandModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

// Make all images in specific sections clickable to expand
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => {
        makeImagesExpandable();
    }, 500);
});

function makeImagesExpandable() {
    // Target specific images that should be expandable
    const selectors = [
        '.calendar-panel-image',
        '.pamet-logo-xlarge',
        '.content-image',
        '.feature-image',
        '.modal-image',
        '.hero-slide-image'
    ];
    
    selectors.forEach(selector => {
        document.querySelectorAll(selector).forEach(img => {
            if (!img.classList.contains('expandable-added')) {
                img.style.cursor = 'pointer';
                img.classList.add('expandable-added');
                img.addEventListener('click', function(e) {
                    e.stopPropagation();
                    expandImage(this.src, this.alt);
                });
            }
        });
    });
}


// Overlay Functions for About Page
function toggleFloatingButtons() {
    const container = document.getElementById('floatingButtonsContainer');
    const arrowBtn = document.querySelector('.floating-arrow-btn');
    const arrowIcon = arrowBtn.querySelector('i');
    
    if (container.classList.contains('hidden')) {
        container.classList.remove('hidden');
        arrowIcon.className = 'fas fa-chevron-up';
        arrowBtn.classList.add('expanded');
    } else {
        container.classList.add('hidden');
        arrowIcon.className = 'fas fa-chevron-down';
        arrowBtn.classList.remove('expanded');
    }
}

function showAboutContent(type) {
    const mainDisplay = document.getElementById('aboutMainDisplay');
    let content = '';
    
    if (type === 'vision') {
        content = `
            <div class="logo-display-section">
                <img src="Logo/logo.jpg" alt="PAMET Logo" class="pamet-logo-xlarge">
                <div class="logo-info-large">
                    <h2>Official PAMET Logo</h2>
                    <p class="logo-description">The Philippine Association of Medical Technologists, Inc. logo represents our commitment to excellence in Medical Laboratory Science and our dedication to serving the healthcare needs of the Philippines.</p>
                    <div class="logo-details-large">
                        <div class="detail-item-large">
                            <i class="fas fa-circle" style="color: #1c8c68; font-size: 24px;"></i>
                            <div>
                                <h4>Circle</h4>
                                <p>Symbolizes the continuous involvement where practice and education must always be integrated</p>
                            </div>
                        </div>
                        <div class="detail-item-large">
                            <i class="fas fa-play" style="font-size: 24px; transform: rotate(90deg);"></i>
                            <div>
                                <h4>Triangle</h4>
                                <p>Is the trilogy of love, respect and integrity</p>
                            </div>
                        </div>
                        <div class="detail-item-large">
                            <i class="fas fa-microscope" style="font-size: 24px;"></i>
                            <div>
                                <h4>Microscope & Snake</h4>
                                <p>Symbolize the science of Medical Technology profession</p>
                            </div>
                        </div>
                        <div class="detail-item-large">
                            <i class="fas fa-leaf" style="color: #1c8c68; font-size: 24px;"></i>
                            <div>
                                <h4>Green</h4>
                                <p>The color of health</p>
                            </div>
                        </div>
                        <div class="detail-item-large">
                            <i class="fas fa-calendar-alt" style="font-size: 24px;"></i>
                            <div>
                                <h4>1963</h4>
                                <p>The year of establishment of the organization</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    } else if (type === 'hymn') {
        content = `
            <div class="hymn-display">
                <div class="hymn-header-large">
                    <i class="fas fa-music"></i>
                    <h2>BELOVED PAMET</h2>
                    <p class="hymn-subtitle">The official hymn of the Philippine Association of Medical Technologists</p>
                </div>
                <div class="hymn-content-large">
                    <div class="hymn-verse-large">
                        <p><strong>From various lands, races and places</strong></p>
                        <p><strong>With grateful hearts we raise our voices</strong></p>
                        <p><strong>This day to our beloved PAMET</strong></p>
                        <p><strong>From whence unity and love cometh</strong></p>
                    </div>
                    <div class="hymn-verse-large">
                        <p><strong>We join together in brotherhood</strong></p>
                        <p><strong>To live up to thine ideals we should</strong></p>
                        <p><strong>In fields advancement and learning</strong></p>
                        <p><strong>Thy noble goals maybe our bearing</strong></p>
                    </div>
                    <div class="hymn-verse-large">
                        <p><strong>Loyal and true we'll be to thee</strong></p>
                        <p><strong>Beloved PAMET this we say,</strong></p>
                        <p><strong>For service to God and humanity,</strong></p>
                        <p><strong>With joy we sing for thee 'til eternity</strong></p>
                    </div>
                    <div class="hymn-history">
                        <h3>History of the PAMET Hymn</h3>
                        <p>"Beloved PAMET" was written by <strong>Hector G. Gayares, Jr.</strong> and placed into music by <strong>Francis Jerota Pefanco</strong>. Both were Medical Technology students of Philippine Union College (PUC), now known as Adventist University of the Philippines, at the time of the composition.</p>
                        <p>Based on a circular passed by PAMET sometime in summer of 1989 summoning a hymn composition that would depict the ideals and principles of the association, Hector decided to scribble a few hymn lines. With a sustaining inspiration, the two stanzas of the hymn were completed. Hence, the hymn was presented to Francis, his classmate, who rushed to the piano and tried to fit in some music to the words, thus notes flowed through the lyrics of the refrain.</p>
                        <p>Suggestions and advice from another Med. Tech. student named <strong>Roselyn P. Villones</strong> who edited the lyrics of the hymn finally completed the musical score.</p>
                        <p>Following an important accomplishment of these musically talented Medical Technology students, the hymn was first heard in public during the <strong>25th National Convention of the Philippine Association of Medical Technologists (PAMET)</strong> at the Philippine International Convention Center (PICC) on <strong>November 22, 1989</strong>. The hymn was sung by a 20-member choir composed of Medical Technology interns and clinical students in four voices.</p>
                        <p>The applause earned by the rendition of the hymn spoke for a gracious endorsement by the audience.</p>
                        <p>The hymn, true enough to be stately, dignified and reverent has answered PAMET's yearning for a hymn of its own… PAMET has now a song to sing to the world.</p>
                        <p>Intended for the songwriting competition for the PAMET Hymn, the musical piece submitted by the PUC students was accepted by the PAMET Board.</p>
                    </div>
                </div>
            </div>
        `;
    } else if (type === 'prayers') {
        content = `
            <div class="prayers-display">
                <div class="prayer-section-large">
                    <div class="prayer-header-large">
                        <i class="fas fa-praying-hands"></i>
                        <h2>Medical Technologist's Prayer</h2>
                    </div>
                    <div class="prayer-text-large">
                        <p>O God, who by calling us to the vocation of a medical technologists, has placed upon us the obligation of being a constant help in the scientific care of the sick, grant us by thy divine light a deep insight into the serious responsibilities of our task.</p>
                        <p>By thy divine wisdom, awaken in us a growing zeal and determination to increase our knowledge of how to search for the underlying causes of sickness and disease; how to recognize the evidence of physical changes; how to make important chemical analyses, and other valuable test so helpful in caring for the sick.</p>
                        <p>By thy divine love, permit us in this way to share with those who directly care for the sick, that thus we may be of constantly working through the eternal physician, Christ our Lord, Amen.</p>
                        <p>O Lord, allow us to express our thanksgiving for the wonderful gifts of wisdom, perseverance and dedication that you have implanted in us.</p>
                        <p>Guide us in our deliberation and discussion so that we could welcome suggestions and criticisms, good or bad. Help us listen, understand, support and respect one another, empower us to develop our self awareness and maturity.</p>
                        <p>Guide us to move in one direction for a greater service to others through the Medical Technology Profession.</p>
                        <p class="prayer-amen"><strong>This we ask through Christ. AMEN.</strong></p>
                        <br>
                        <p><strong>Dear Lord:</strong></p>
                        <p>There were some difficult decisions to make</p>
                        <p>So many obligations to be done</p>
                        <p>There are so many deadlines to be met</p>
                        <p>There are some duties to perform</p>
                        <br>
                        <p><strong>Thank you Lord:</strong></p>
                        <p>For giving us the solutions; for giving us the time and the strength to perform all our duties and for the good camaraderie and understanding amongst us all.</p>
                        <p class="prayer-amen"><strong>Thank You Father in JESUS HOLY NAME, AMEN.</strong></p>
                    </div>
                </div>
            </div>
        `;
    }
    
    const backButton = `
        <button class="about-back-btn" onclick="loadSection('about')">
            <i class="fas fa-arrow-left"></i> Back to About PAMET Cavite
        </button>
    `;

    // Fade out, change content, fade in
    mainDisplay.style.opacity = '0';
    setTimeout(() => {
        mainDisplay.innerHTML = backButton + content;
        mainDisplay.style.opacity = '1';
        // Make images expandable
        makeImagesExpandable();
    }, 300);
}

function openOverlay(type) {
    let content = '';
    
    if (type === 'logo') {
        content = `
            <div class="overlay-content-wrapper">
                <div class="logo-display">
                    <img src="Logo/logo.jpg" alt="PAMET Logo" class="pamet-logo-large">
                    <div class="logo-info">
                        <h3>Official PAMET Logo</h3>
                        <p>The Philippine Association of Medical Technologists, Inc. logo represents our commitment to excellence in Medical Laboratory Science and our dedication to serving the healthcare needs of the Philippines.</p>
                        <div class="logo-details">
                            <div class="detail-item">
                                <i class="fas fa-circle" style="color: #1c8c68;"></i>
                                <span>Green symbolizes growth, health, and vitality</span>
                            </div>
                            <div class="detail-item">
                                <i class="fas fa-shield-alt"></i>
                                <span>Represents professionalism and integrity</span>
                            </div>
                            <div class="detail-item">
                                <i class="fas fa-flask"></i>
                                <span>Embodies the scientific foundation of our profession</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    } else if (type === 'hymn') {
        content = `
            <div class="overlay-content-wrapper hymn-card">
                <div class="hymn-header">
                    <i class="fas fa-music"></i>
                    <h3>PAMET Hymn</h3>
                </div>
                <div class="hymn-content">
                    <div class="hymn-verse">
                        <p><strong>With hearts united, we stand as one,</strong></p>
                        <p><strong>Medical Technologists under the sun.</strong></p>
                        <p><strong>Dedicated to truth and service we give,</strong></p>
                        <p><strong>For health and wellness, we strive to live.</strong></p>
                    </div>
                    <div class="hymn-chorus">
                        <p><em>PAMET, our beacon, our guiding light,</em></p>
                        <p><em>Leading us forward with knowledge bright.</em></p>
                        <p><em>Through lab and science, we serve with pride,</em></p>
                        <p><em>Together as one, standing side by side.</em></p>
                    </div>
                    <div class="hymn-verse">
                        <p><strong>With skills refined and hearts so pure,</strong></p>
                        <p><strong>We heal and help, of this we're sure.</strong></p>
                        <p><strong>In every test, in every care,</strong></p>
                        <p><strong>Excellence and compassion we declare.</strong></p>
                    </div>
                    <div class="hymn-footer">
                        <i class="fas fa-quote-left"></i>
                        <p>Expressing commitment to truth, service, and the advancement of Medical Laboratory Science</p>
                        <i class="fas fa-quote-right"></i>
                    </div>
                </div>
            </div>
        `;
    } else if (type === 'prayers') {
        content = `
            <div class="overlay-content-wrapper prayers-card">
                <div class="prayer-section">
                    <div class="prayer-header">
                        <i class="fas fa-praying-hands"></i>
                        <h3>Medical Technologist's Prayer</h3>
                    </div>
                    <div class="prayer-text">
                        <p><em>Heavenly Father,</em></p>
                        <p>Guide my hands as I perform each test with precision and care. Grant me wisdom to interpret results accurately and integrity to report them truthfully.</p>
                        <p>Help me to serve each patient with compassion, remembering that behind every specimen is a person seeking health and hope.</p>
                        <p>Bless my colleagues and me with continuous learning, that we may advance in knowledge and skill to better serve humanity.</p>
                        <p>May I always uphold the highest standards of our profession, maintaining excellence in all I do.</p>
                        <p><em>Through Your grace, may I be an instrument of healing and hope.</em></p>
                        <p><strong>Amen.</strong></p>
                    </div>
                </div>
                
                <div class="prayer-section">
                    <div class="prayer-header">
                        <i class="fas fa-hands"></i>
                        <h3>PAMET Invocation</h3>
                    </div>
                    <div class="prayer-text">
                        <p><em>Almighty God,</em></p>
                        <p>We gather as members of PAMET, united in our calling to serve through Medical Laboratory Science.</p>
                        <p>Bless our organization and grant us unity in purpose, strength in adversity, and wisdom in decision-making.</p>
                        <p>May we always advocate for excellence in our profession and work tirelessly for the betterment of healthcare in our nation.</p>
                        <p>Guide our leaders, inspire our members, and protect all who dedicate their lives to laboratory medicine.</p>
                        <p><strong>In Your holy name, we pray. Amen.</strong></p>
                    </div>
                </div>
            </div>
        `;
    }
    
    // Create overlay if it doesn't exist
    if (!document.getElementById('aboutOverlay')) {
        const overlayHTML = `
            <div id="aboutOverlay" class="about-overlay" onclick="closeOverlay()">
                <div class="about-overlay-modal" onclick="event.stopPropagation()">
                    <button class="overlay-close-btn" onclick="closeOverlay()">
                        <i class="fas fa-times"></i>
                    </button>
                    <div id="overlayContent" class="overlay-inner-content"></div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', overlayHTML);
    }
    
    document.getElementById('overlayContent').innerHTML = content;
    document.getElementById('aboutOverlay').style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeOverlay() {
    const overlay = document.getElementById('aboutOverlay');
    if (overlay) {
        overlay.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}


// Professional Spotlight Modal
const spotlightProfiles = [
    {
        name: "Dr. Fedelyn P. Estrella",
        title: "Chapter President - PAMET Cavite Chapter",
        image: "Professional Spotlight/Dr. Fedelyn P. Estrella.png",
        description: "Dr. Fedelyn P. Estrella has achieved several significant milestones in medical technology, community leadership, and academic administration. As the elected Chapter President of PAMET Cavite Chapter in 2026, she leads with distinction after previously serving as Vice President. Her commitment to excellence extends beyond professional leadership into groundbreaking research and community service, making her a distinguished figure in Philippine medical technology.",
        achievements: [
            "Elected Chapter President of PAMET Cavite Chapter (2026) - Achieved the highest executive role after previously serving as Vice President",
            "Pioneer Council Member of Philippine Red Cross Cavite Chapter – Silang Branch (2025) - Appointed as one of the founding council members",
            "Diplomate in Laboratory Management and Leadership - Attained elite national PAMET governance recognition",
            "National Community Outreach Award Winner - Top 10 Best Practices in Community Outreach by PACUCOA (2025) for LPU Cavite's 'The Community Urban Garden' project",
            "Published Biosafety Expert - Authored 'Assessment of Biosafety Risks and Management Practices in CALABARZON Medical Schools'",
            "Research Excellence in Laboratory Safety - Contributed important research linking zoonotic disease research, public health priorities, and United Nations Sustainable Development Goals",
            "Academic Leadership - Demonstrated leadership in academic administration and faculty development at Lyceum of the Philippines University Cavite",
            "Community Health Advocate - Champion for community-based health initiatives and sustainable healthcare practices"
        ]
    }
];

let currentProfileIndex = 0;

function openSpotlightModal() {
    currentProfileIndex = 0;
    
    if (!document.getElementById('spotlightModal')) {
        createSpotlightModal();
    }
    
    showSpotlightProfile(currentProfileIndex);
    document.getElementById('spotlightModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeSpotlightModal() {
    document.getElementById('spotlightModal').style.display = 'none';
    document.body.style.overflow = 'auto';
}

function showSpotlightProfile(index) {
    currentProfileIndex = index;
    const profile = spotlightProfiles[index];
    
    document.getElementById('spotlightProfileImage').src = profile.image;
    document.getElementById('spotlightProfileName').textContent = profile.name;
    document.getElementById('spotlightProfileTitle').textContent = profile.title;
    document.getElementById('spotlightProfileDescription').textContent = profile.description;
    
    const achievementsList = document.getElementById('spotlightAchievements');
    achievementsList.innerHTML = profile.achievements.map(achievement => 
        `<li>
            <div class="timeline-connector"></div>
            <div class="timeline-dot">
                <i class="fas fa-check"></i>
            </div>
            <div class="timeline-content">${achievement}</div>
        </li>`
    ).join('');
    
    // Update navigation buttons
    const prevBtn = document.getElementById('spotlightPrevBtn');
    const nextBtn = document.getElementById('spotlightNextBtn');
    
    if (spotlightProfiles.length <= 1) {
        prevBtn.style.display = 'none';
        nextBtn.style.display = 'none';
    } else {
        prevBtn.style.display = 'inline-flex';
        nextBtn.style.display = 'inline-flex';
        prevBtn.disabled = index === 0;
        nextBtn.disabled = index === spotlightProfiles.length - 1;
    }
    
    // Update profile counter
    if (spotlightProfiles.length > 1) {
        document.getElementById('spotlightCounter').textContent = `${index + 1} of ${spotlightProfiles.length}`;
    } else {
        document.getElementById('spotlightCounter').textContent = '';
    }
}

function nextSpotlightProfile() {
    if (currentProfileIndex < spotlightProfiles.length - 1) {
        showSpotlightProfile(currentProfileIndex + 1);
    }
}

function prevSpotlightProfile() {
    if (currentProfileIndex > 0) {
        showSpotlightProfile(currentProfileIndex - 1);
    }
}

function createSpotlightModal() {
    const modalHTML = `
        <div id="spotlightModal" class="spotlight-modal" onclick="if(event.target === this) closeSpotlightModal()">
            <div class="spotlight-modal-content" onclick="event.stopPropagation()">
                <button class="modal-close" onclick="closeSpotlightModal()">
                    <i class="fas fa-times"></i>
                </button>
                
                <div class="spotlight-modal-body">
                    <div class="spotlight-image-column">
                        <div class="spotlight-watermark">
                            <img src="Logo/logo.jpg" alt="PAMET Logo">
                        </div>
                        <img id="spotlightProfileImage" src="" alt="Profile" class="spotlight-profile-image-full">
                        <div class="spotlight-green-wave">
                            <svg viewBox="0 0 500 150" preserveAspectRatio="none" style="height: 100%; width: 100%;">
                                <path d="M0,100 C150,120 350,0 500,50 L500,150 L0,150 Z" fill="#0c4206"></path>
                            </svg>
                            <div class="spotlight-logo-footer">
                                <img src="Logo/logo.jpg" alt="PAMET Logo">
                            </div>
                        </div>
                    </div>
                    
                    <div class="spotlight-details-column">
                        <div class="spotlight-header">
                            <h2 id="spotlightProfileName"></h2>
                            <p class="spotlight-profile-title" id="spotlightProfileTitle"></p>
                            <div class="spotlight-divider"></div>
                        </div>
                        
                        <div class="spotlight-content-scroll">
                            <div class="spotlight-section">
                                <div class="spotlight-section-header">
                                    <div class="spotlight-icon-circle">
                                        <i class="fas fa-user"></i>
                                    </div>
                                    <h3>ABOUT</h3>
                                </div>
                                <p id="spotlightProfileDescription"></p>
                            </div>
                            
                            <div class="spotlight-section">
                                <div class="spotlight-section-header">
                                    <div class="spotlight-icon-circle">
                                        <i class="fas fa-award"></i>
                                    </div>
                                    <h3>KEY ACHIEVEMENTS</h3>
                                    <div class="spotlight-line-extend"></div>
                                </div>
                                <ul id="spotlightAchievements" class="spotlight-achievements-timeline"></ul>
                            </div>
                        </div>
                        
                        <div class="spotlight-modal-footer">
                            <button id="spotlightPrevBtn" onclick="prevSpotlightProfile()" class="spotlight-nav-btn">
                                <i class="fas fa-chevron-left"></i> Previous
                            </button>
                            <span id="spotlightCounter" class="spotlight-counter"></span>
                            <button id="spotlightNextBtn" onclick="nextSpotlightProfile()" class="spotlight-nav-btn">
                                Next <i class="fas fa-chevron-right"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

// Close spotlight modal on Escape key
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const spotlightModal = document.getElementById('spotlightModal');
        if (spotlightModal && spotlightModal.style.display === 'flex') {
            closeSpotlightModal();
        }
    }
});