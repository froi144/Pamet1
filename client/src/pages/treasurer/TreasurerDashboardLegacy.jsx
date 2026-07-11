import { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useProfileAvatar } from '../../hooks/useProfileAvatar';
import { useMobileSidebar } from '../../hooks/useMobileSidebar';

/**
 * Treasurer Dashboard — renders the EXACT original treasurer-dashboard.html
 * markup and mounts the original treasurer-script.js verbatim so every
 * module matches the original design/content exactly.
 */
export default function TreasurerDashboardLegacy() {
  const { user, logout } = useAuth();
  const avatarUrl = useProfileAvatar('/treasurer');
  const { sidebarOpen, toggleSidebar, closeSidebar } = useMobileSidebar();

  useEffect(() => {
    localStorage.setItem('treasurerLoggedIn', 'true');
    localStorage.setItem('treasurerName', user?.fullName || 'Treasurer');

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
      if (typeof window.initializeTreasurerDashboard === 'function') {
        window.initializeTreasurerDashboard();
      }
      if (typeof window.loadTreasurerSection === 'function') {
        window.loadTreasurerSection('dashboard');
      }
    }

    // Shared chat/profile modules (used by every dashboard) must load before
    // the role script, which calls into PametChat / PametProfile.
    loadScriptOnce('/legacy/shared-chat.js', 'legacy-shared-chat-script')
      .then(() => loadScriptOnce('/legacy/shared-profile.js', 'legacy-shared-profile-script'))
      .then(() => loadScriptOnce('/legacy/treasurer.js', 'legacy-treasurer-script'))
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
                {avatarUrl ? <img src={avatarUrl} alt="Profile" /> : <i className="fas fa-user-tie"></i>}
              </div>
              <div className="mpb-info">
                <span className="mpb-name">Good Day, <span id="treasurerNameDisplay">Treasurer</span>!</span>
                <span className="mpb-role">Treasurer since January 1, 2025</span>
              </div>
              <i className="fas fa-chevron-down mpb-chevron"></i>
            </button>
            <div className="profile-dropdown-menu">
              <div className="pdm-header">
                <div className="pdm-avatar" style={{ background: '#0c4206' }}>
                  {avatarUrl ? <img src={avatarUrl} alt="Profile" /> : <i className="fas fa-user-tie"></i>}
                </div>
                <div>
                  <div className="pdm-name">Good Day, <span id="treasurerNameDisplay2">Treasurer</span>!</div>
                  <div className="pdm-role">Treasurer since January 1, 2025</div>
                </div>
              </div>
              <div className="pdm-divider"></div>
              <a href="#profile" onClick={(e) => { e.preventDefault(); window.loadTreasurerSection && window.loadTreasurerSection('profile'); }}>
                <i className="fas fa-user"></i> My Profile
              </a>
              <a href="#payment-records" onClick={(e) => { e.preventDefault(); window.loadTreasurerSection && window.loadTreasurerSection('payment-records'); }}>
                <i className="fas fa-list-alt"></i> Payment Records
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
            <p>Treasurer Portal</p>
          </div>
        </div>

        <nav className="sidebar-nav" onClick={closeSidebar}>
          <a href="#dashboard" className="expanded-nav-item home-item active">
            <i className="fas fa-home nav-icon"></i>
            <span className="nav-text">Dashboard</span>
          </a>

          <div className="expanded-section">
            <h4 className="expanded-section-title">PAYMENT VALIDATION</h4>
            <a href="#pending-verifications" className="expanded-nav-item">
              <i className="fas fa-hourglass-half nav-icon"></i>
              <span className="nav-text">Pending Verifications</span>
              <span className="chat-badge" id="pendingVerificationsBadge">0</span>
            </a>
            <a href="#reject-payments" className="expanded-nav-item">
              <i className="fas fa-ban nav-icon"></i>
              <span className="nav-text">Rejected Payments</span>
            </a>
            <a href="#update-status" className="expanded-nav-item">
              <i className="fas fa-edit nav-icon"></i>
              <span className="nav-text">Update Payment Status</span>
            </a>
          </div>

          <div className="expanded-section">
            <h4 className="expanded-section-title">TRANSACTION MONITORING</h4>
            <a href="#payment-records" className="expanded-nav-item">
              <i className="fas fa-list-alt nav-icon"></i>
              <span className="nav-text">Payment Records</span>
            </a>
            <a href="#search-history" className="expanded-nav-item">
              <i className="fas fa-search nav-icon"></i>
              <span className="nav-text">Search History</span>
            </a>
          </div>

          <div className="expanded-section">
            <h4 className="expanded-section-title">BUDGET MONITORING</h4>
            <a href="#annual-budget" className="expanded-nav-item">
              <i className="fas fa-chart-line nav-icon"></i>
              <span className="nav-text">Annual Budget</span>
            </a>
            <a href="#member-contributions" className="expanded-nav-item">
              <i className="fas fa-hand-holding-usd nav-icon"></i>
              <span className="nav-text">Member Contributions</span>
            </a>
          </div>

          <div className="expanded-section">
            <h4 className="expanded-section-title">REPORTS</h4>
            <a href="#reports" className="expanded-nav-item">
              <i className="fas fa-chart-bar nav-icon"></i>
              <span className="nav-text">Payment Reports</span>
            </a>
            <a href="#collection-summary" className="expanded-nav-item">
              <i className="fas fa-file-alt nav-icon"></i>
              <span className="nav-text">Collection Summary</span>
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

      <main className="main-content">
        <div id="treasurerContent"></div>
      </main>
    </>
  );
}
