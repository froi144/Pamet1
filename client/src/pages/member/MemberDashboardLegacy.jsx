import { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useProfileAvatar } from '../../hooks/useProfileAvatar';
import { useMobileSidebar } from '../../hooks/useMobileSidebar';

/**
 * Member Dashboard — renders the EXACT original member-dashboard.html markup
 * and mounts the original member-script.js (served verbatim from
 * /legacy/member.js) so every module (Renewal, Application Tracking, Payment
 * History, CPD, Announcements, Events, Chat, Messages, Profile) matches the
 * original design/content/pictures exactly.
 *
 * The script's own login-gate checks localStorage 'memberLoggedIn'/'memberName'.
 * We seed those from the real JWT session before the script runs, so the
 * script behaves as if the user "logged in" through its own flow.
 */
export default function MemberDashboardLegacy() {
  const { user, logout } = useAuth();
  const avatarUrl = useProfileAvatar('/member');
  const { sidebarOpen, toggleSidebar, closeSidebar } = useMobileSidebar();

  useEffect(() => {
    // Bridge real auth into the legacy script's expected localStorage keys.
    localStorage.setItem('memberLoggedIn', 'true');
    localStorage.setItem('memberName', user?.fullName || 'Member');

    // Tell the legacy script where the real API lives (matches api/client.js).
    window.__PAMET_API_BASE__ = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';
    window.__PAMET_USER__ = user;

    function loadScriptOnce(src, id) {
      return new Promise((resolve) => {
        const existing = document.getElementById(id);
        if (existing) { resolve(); return; }
        const el = document.createElement('script');
        el.src = src;
        el.id = id;
        el.onload = resolve;
        document.body.appendChild(el);
      });
    }

    function runInit() {
      if (typeof window.initializeMemberDashboard === 'function') {
        window.initializeMemberDashboard();
      }
      if (typeof window.loadMemberSection === 'function') {
        window.loadMemberSection('dashboard');
      }
    }

    // Shared chat modules (used by every dashboard) must load before the
    // role script, which calls into PametChat for Private Messages.
    loadScriptOnce('/legacy/shared-chat.js', 'legacy-shared-chat-script')
      .then(() => loadScriptOnce('/legacy/shared-profile.js', 'legacy-shared-profile-script'))
      .then(() => loadScriptOnce('/legacy/member.js', 'legacy-member-script'))
      .then(runInit);

    // Wire the logout link to real auth logout instead of a raw page redirect.
    function handleLogoutClick(e) {
      const link = e.target.closest('.pdm-logout');
      if (link) {
        e.preventDefault();
        logout();
      }
    }
    document.addEventListener('click', handleLogoutClick);

    return () => {
      document.removeEventListener('click', handleLogoutClick);
    };
  }, [user, logout]);

  return (
    <>
      {/* Top Header — exact original markup */}
      <header className="top-header">
        <button className="mobile-sidebar-toggle" onClick={toggleSidebar} aria-label="Toggle navigation menu">
          <i className="fas fa-bars"></i>
        </button>
        <div className="top-header-content">
          <div className="top-header-title">PHILIPPINE ASSOCIATION OF MEDICAL TECHNOLOGISTS, INC.</div>
          <div className="top-header-subtitle">Cavite Chapter</div>
        </div>
        <div className="member-header-actions">
          <button className="notification-btn">
            <i className="fas fa-bell"></i>
            <span className="notification-badge">3</span>
          </button>
          <div className="member-profile-dropdown">
            <button className="member-profile-btn">
              <div className="mpb-avatar">
                {avatarUrl ? <img src={avatarUrl} alt="Profile" /> : <i className="fas fa-user"></i>}
              </div>
              <div className="mpb-info">
                <span className="mpb-name">Good Day, <span id="memberNameDisplay">Member</span>!</span>
                <span className="mpb-role">Member since March 15, 2023</span>
              </div>
              <i className="fas fa-chevron-down mpb-chevron"></i>
            </button>
            <div className="profile-dropdown-menu">
              <div className="pdm-header">
                <div className="pdm-avatar">
                  {avatarUrl ? <img src={avatarUrl} alt="Profile" /> : <i className="fas fa-user"></i>}
                </div>
                <div>
                  <div className="pdm-name">Good Day, <span id="memberNameDisplay2">Member</span>!</div>
                  <div className="pdm-role">Member since March 15, 2023</div>
                </div>
              </div>
              <div className="pdm-divider"></div>
              <a href="#profile" onClick={(e) => { e.preventDefault(); document.querySelectorAll('.expanded-nav-item').forEach((n) => n.classList.remove('active')); window.loadMemberSection && window.loadMemberSection('profile'); }}>
                <i className="fas fa-user"></i> My Profile
              </a>
              <a href="#renewal" onClick={(e) => { e.preventDefault(); document.querySelectorAll('.expanded-nav-item').forEach((n) => n.classList.remove('active')); window.loadMemberSection && window.loadMemberSection('renewal'); }}>
                <i className="fas fa-sync-alt"></i> Membership Renewal
              </a>
              <a href="#tracking" onClick={(e) => { e.preventDefault(); document.querySelectorAll('.expanded-nav-item').forEach((n) => n.classList.remove('active')); window.loadMemberSection && window.loadMemberSection('tracking'); }}>
                <i className="fas fa-tasks"></i> Application Tracking
              </a>
              <div className="pdm-divider"></div>
              <a href="#logout" className="pdm-logout">
                <i className="fas fa-sign-out-alt"></i> Log Out
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Sidebar Navigation — exact original markup */}
      <aside className={`expanded-sidebar${sidebarOpen ? ' sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <img src="/Logo/logo.jpg" alt="PAMET Logo" className="sidebar-logo" />
          <div className="sidebar-header-text">
            <h3>PAMET CAVITE</h3>
            <p>Cavite Chapter</p>
          </div>
        </div>

        <nav className="sidebar-nav" onClick={closeSidebar}>
          <a href="#dashboard" className="expanded-nav-item home-item active">
            <i className="fas fa-home nav-icon"></i>
            <span className="nav-text">Dashboard</span>
          </a>

          <div className="expanded-section">
            <h4 className="expanded-section-title">MEMBERSHIP SERVICES</h4>
            <a href="#renewal" className="expanded-nav-item">
              <i className="fas fa-sync-alt nav-icon"></i>
              <span className="nav-text">Membership Renewal</span>
            </a>
            <a href="#tracking" className="expanded-nav-item">
              <i className="fas fa-tasks nav-icon"></i>
              <span className="nav-text">Application Tracking</span>
            </a>
            <a href="#payment-history" className="expanded-nav-item">
              <i className="fas fa-receipt nav-icon"></i>
              <span className="nav-text">Payment History</span>
            </a>
          </div>

          <div className="expanded-section">
            <h4 className="expanded-section-title">CPD MONITORING</h4>
            <a href="#cpd-activities" className="expanded-nav-item">
              <i className="fas fa-calendar-check nav-icon"></i>
              <span className="nav-text">CPD Activities</span>
            </a>
            <a href="#cpd-units" className="expanded-nav-item">
              <i className="fas fa-chart-line nav-icon"></i>
              <span className="nav-text">My CPD Units</span>
            </a>
            <a href="#cpd-history" className="expanded-nav-item">
              <i className="fas fa-award nav-icon"></i>
              <span className="nav-text">CPD Units Earned</span>
            </a>
          </div>

          <div className="expanded-section">
            <h4 className="expanded-section-title">EVENTS & NEWS</h4>
            <a href="#announcements" className="expanded-nav-item">
              <i className="fas fa-bullhorn nav-icon"></i>
              <span className="nav-text">Announcements</span>
            </a>
            <a href="#events" className="expanded-nav-item">
              <i className="fas fa-calendar-alt nav-icon"></i>
              <span className="nav-text">Upcoming Events</span>
            </a>
          </div>

          <div className="expanded-section">
            <h4 className="expanded-section-title">COMMUNICATION</h4>
            <a href="#chatroom" className="expanded-nav-item">
              <i className="fas fa-comments nav-icon"></i>
              <span className="nav-text">Group Chat</span>
              <span className="chat-badge">2</span>
            </a>
            <a href="#messages" className="expanded-nav-item">
              <i className="fas fa-envelope nav-icon"></i>
              <span className="nav-text">Private Messages</span>
            </a>
          </div>

          <div className="expanded-section">
            <h4 className="expanded-section-title">ACCOUNT</h4>
            <a href="#profile" className="expanded-nav-item">
              <i className="fas fa-user nav-icon"></i>
              <span className="nav-text">My Profile</span>
            </a>
          </div>
        </nav>
      </aside>

      <div className={`sidebar-backdrop${sidebarOpen ? ' open' : ''}`} onClick={closeSidebar}></div>

      {/* Main Content — the legacy script fills #memberContent via innerHTML */}
      <main className="main-content">
        <div id="memberContent"></div>
      </main>
    </>
  );
}
