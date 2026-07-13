import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

/**
 * Shared dashboard shell (top header + sidebar) ported from the original
 * static prototype's design system. Used by all 5 role dashboards so the
 * chrome is visually identical — only the icon, role label, and nav
 * sections differ per role.
 *
 * @param {string} roleLabel - e.g. "Trustee Portal"
 * @param {string} roleIcon - Font Awesome icon class, e.g. "fa-user-shield"
 * @param {string} sinceLabel - e.g. "Trustee since January 1, 2025"
 * @param {Array<{title: string, items: Array<{key: string, icon: string, label: string, badge?: number}>}>} navSections
 * @param {string} activeSection
 * @param {(key: string) => void} onNavigate
 * @param {React.ReactNode} children - main content for the active section
 */
export default function DashboardLayout({
  roleLabel,
  roleIcon = 'fa-user',
  sinceLabel,
  navSections,
  activeSection,
  onNavigate,
  children
}) {
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  return (
    <>
      <header className="top-header">
        <div className="top-header-content">
          <div className="top-header-title">Philippine Association of Medical Technologists, Inc.</div>
          <div className="top-header-subtitle">Cavite Chapter</div>
        </div>
        <div className="member-header-actions">
          <button className="notification-btn">
            <i className="fas fa-bell"></i>
          </button>
          <div className={`member-profile-dropdown ${dropdownOpen ? 'pdm-open' : ''}`}>
            <button
              className="member-profile-btn"
              onClick={() => setDropdownOpen((open) => !open)}
            >
              <div className="mpb-avatar"><i className={`fas ${roleIcon}`}></i></div>
              <div className="mpb-info">
                <span className="mpb-name">Good Day, {user?.fullName}!</span>
                <span className="mpb-role">{sinceLabel}</span>
              </div>
              <i className="fas fa-chevron-down mpb-chevron"></i>
            </button>
            <div className="profile-dropdown-menu">
              <div className="pdm-header">
                <div className="pdm-avatar"><i className={`fas ${roleIcon}`}></i></div>
                <div>
                  <div className="pdm-name">Good Day, {user?.fullName}!</div>
                  <div className="pdm-role">{sinceLabel}</div>
                </div>
              </div>
              <div className="pdm-divider"></div>
              <a href="#profile" onClick={(e) => { e.preventDefault(); onNavigate('profile'); setDropdownOpen(false); }}>
                <i className="fas fa-user"></i> My Profile
              </a>
              <div className="pdm-divider"></div>
              <a href="#logout" className="pdm-logout" onClick={(e) => { e.preventDefault(); logout(); }}>
                <i className="fas fa-sign-out-alt"></i> Log Out
              </a>
            </div>
          </div>
        </div>
      </header>

      <aside className="expanded-sidebar">
        <div className="sidebar-header">
          <img src="/Logo/logo.jpg" alt="PAMET Logo" className="sidebar-logo" />
          <div className="sidebar-header-text">
            <h3>PAMET CAVITE</h3>
            <p>{roleLabel}</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button
            className={`expanded-nav-item home-item ${activeSection === 'dashboard' ? 'active' : ''}`}
            onClick={() => onNavigate('dashboard')}
          >
            <i className="fas fa-home"></i>
            <span>Dashboard</span>
          </button>

          {navSections.map((section) => (
            <div className="expanded-section" key={section.title}>
              <h4 className="expanded-section-title">{section.title}</h4>
              {section.items.map((item) => (
                <button
                  key={item.key}
                  className={`expanded-nav-item ${activeSection === item.key ? 'active' : ''}`}
                  onClick={() => onNavigate(item.key)}
                >
                  <i className={`fas ${item.icon}`}></i>
                  <span>{item.label}</span>
                  {item.badge ? <span className="chat-badge">{item.badge}</span> : null}
                </button>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        {children}
      </main>
    </>
  );
}
