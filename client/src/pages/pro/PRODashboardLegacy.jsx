import { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useProfileAvatar } from '../../hooks/useProfileAvatar';
import { useMobileSidebar } from '../../hooks/useMobileSidebar';

/**
 * PRO Dashboard — renders the EXACT original PRO-dashboard.html markup and
 * mounts the original PRO-script.js verbatim.
 */
export default function PRODashboardLegacy() {
  const { user, logout } = useAuth();
  const avatarUrl = useProfileAvatar('/pro');
  const { sidebarOpen, toggleSidebar, closeSidebar } = useMobileSidebar();

  useEffect(() => {
    localStorage.setItem('PROLoggedIn', 'true');
    localStorage.setItem('PROName', user?.fullName || 'PRO');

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
      if (typeof window.initializePRODashboard === 'function') {
        window.initializePRODashboard();
      }
      if (typeof window.loadPROSection === 'function') {
        window.loadPROSection('dashboard');
      }
    }

    // Shared chat/profile modules (used by every dashboard) must load before
    // the role script, which calls into PametChat / PametProfile.
    loadScriptOnce('/legacy/shared-chat.js', 'legacy-shared-chat-script')
      .then(() => loadScriptOnce('/legacy/shared-profile.js', 'legacy-shared-profile-script'))
      .then(() => loadScriptOnce('/legacy/pro.js', 'legacy-pro-script'))
      .then(runInit);

    function handleLogoutClick(e) {
      const link = e.target.closest('.pdm-logout');
      if (link) {
        e.preventDefault();
        logout();
      }
    }
    document.addEventListener('click', handleLogoutClick);
    return () => document.removeEventListener('click', handleLogoutClick);
  }, [user, logout]);

  return (
    <>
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
            <span className="notification-badge">4</span>
          </button>
          <div className="member-profile-dropdown">
            <button className="member-profile-btn">
              <div className="mpb-avatar" style={{ background: '#0c4206' }}>
                {avatarUrl ? <img src={avatarUrl} alt="Profile" /> : <i className="fas fa-id-badge"></i>}
              </div>
              <div className="mpb-info">
                <span className="mpb-name">Good Day, <span id="PRONameDisplay">PRO</span>!</span>
                <span className="mpb-role">PRO since January 1, 2025</span>
              </div>
              <i className="fas fa-chevron-down mpb-chevron"></i>
            </button>
            <div className="profile-dropdown-menu">
              <div className="pdm-header">
                <div className="pdm-avatar" style={{ background: '#0c4206' }}>
                  {avatarUrl ? <img src={avatarUrl} alt="Profile" /> : <i className="fas fa-id-badge"></i>}
                </div>
                <div>
                  <div className="pdm-name">Good Day, <span id="PRONameDisplay2">PRO</span>!</div>
                  <div className="pdm-role">PRO since January 1, 2025</div>
                </div>
              </div>
              <div className="pdm-divider"></div>
              <a href="#profile" onClick={(e) => { e.preventDefault(); window.loadPROSection && window.loadPROSection('profile'); }}>
                <i className="fas fa-user"></i> My Profile
              </a>
              <a href="#reports" onClick={(e) => { e.preventDefault(); window.loadPROSection && window.loadPROSection('reports'); }}>
                <i className="fas fa-chart-bar"></i> Reports
              </a>
              <div className="pdm-divider"></div>
              <a href="#logout" className="pdm-logout">
                <i className="fas fa-sign-out-alt"></i> Log Out
              </a>
            </div>
          </div>
        </div>
      </header>

      <aside className={`expanded-sidebar${sidebarOpen ? ' sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <img src="/Logo/logo.jpg" alt="PAMET Logo" className="sidebar-logo" />
          <div className="sidebar-header-text">
            <h3>PAMET CAVITE</h3>
            <p>PRO Portal</p>
          </div>
        </div>

        <nav className="sidebar-nav" onClick={closeSidebar}>
          <a href="#dashboard" className="expanded-nav-item home-item active">
            <i className="fas fa-home nav-icon"></i>
            <span className="nav-text">Dashboard</span>
          </a>

          <div className="expanded-section">
            <h4 className="expanded-section-title">CPD MANAGEMENT</h4>
            <a href="#manage-cpd" className="expanded-nav-item">
              <i className="fas fa-calendar-check nav-icon"></i>
              <span className="nav-text">Manage CPD Activities</span>
            </a>
            <a href="#cpd-participants" className="expanded-nav-item">
              <i className="fas fa-users nav-icon"></i>
              <span className="nav-text">Participant Records</span>
            </a>
          </div>

          <div className="expanded-section">
            <h4 className="expanded-section-title">ORGANIZATIONAL</h4>
            <a href="#outreach" className="expanded-nav-item">
              <i className="fas fa-calendar-check nav-icon"></i>
              <span className="nav-text">Manage Events</span>
              <span className="chat-badge" id="manageEventsBadge" style={{ display: 'none' }}></span>
            </a>
            <a href="#volunteer" className="expanded-nav-item">
              <i className="fas fa-users-cog nav-icon"></i>
              <span className="nav-text">Manage Volunteer</span>
              <span className="chat-badge" id="manageVolunteerBadge" style={{ display: 'none' }}></span>
            </a>
          </div>

          <div className="expanded-section">
            <h4 className="expanded-section-title">NEWS & ANNOUNCEMENTS</h4>
            <a href="#public-announcement" className="expanded-nav-item">
              <i className="fas fa-bullhorn nav-icon"></i>
              <span className="nav-text">Public Announcement</span>
            </a>
            <a href="#manage-announcements" className="expanded-nav-item">
              <i className="fas fa-newspaper nav-icon"></i>
              <span className="nav-text">Manage Announcements</span>
            </a>
          </div>

          <div className="expanded-section">
            <h4 className="expanded-section-title">REPORTS</h4>
            <a href="#reports" className="expanded-nav-item">
              <i className="fas fa-chart-bar nav-icon"></i>
              <span className="nav-text">Organizational Reports</span>
            </a>
          </div>

          <div className="expanded-section">
            <h4 className="expanded-section-title">COMMUNICATION</h4>
            <a href="#chatroom" className="expanded-nav-item">
              <i className="fas fa-comments nav-icon"></i>
              <span className="nav-text">Group Chat</span>
              <span className="chat-badge">3</span>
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

      <main className="main-content">
        <div id="PROContent"></div>
      </main>
    </>
  );
}
