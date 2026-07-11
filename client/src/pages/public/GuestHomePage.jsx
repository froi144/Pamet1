import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Guest landing page.
 *
 * To reproduce the original design/content/pictures EXACTLY, this renders the
 * original index.html markup (top navbar + empty .main-content + footer) and
 * loads the original script.js verbatim (served from /legacy/guest.js as a
 * classic script, so its global functions and inline onclick handlers work as
 * designed). The React layer only handles routing for internal links
 * (Login, Apply for Membership) so they hit the SERN routes.
 */
export default function GuestHomePage() {
  const navigate = useNavigate();

  useEffect(() => {
    // Tell the legacy script where the real (public, unauthenticated) API lives.
    window.__PAMET_API_BASE__ = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';

    // Load the original guest script as a classic (non-module) script so all
    // its functions become global and inline onclick handlers resolve.
    const existing = document.getElementById('legacy-guest-script');

    function initSpa() {
      const navItems = document.querySelectorAll('.guest-topnav .expanded-nav-item');
      navItems.forEach((item) => {
        item.addEventListener('click', function (e) {
          e.preventDefault();
          navItems.forEach((n) => n.classList.remove('active'));
          this.classList.add('active');
          const section = this.getAttribute('href').substring(1);
          if (typeof window.loadSection === 'function') window.loadSection(section);
        });
      });
      if (typeof window.loadSection === 'function') window.loadSection('dashboard');
    }

    if (!existing) {
      const script = document.createElement('script');
      script.src = '/legacy/guest.js';
      script.id = 'legacy-guest-script';
      script.onload = initSpa;
      document.body.appendChild(script);
    } else if (typeof window.loadSection === 'function') {
      initSpa();
    }

    // Intercept clicks on legacy .html links and route them through React.
    function interceptLinks(e) {
      const anchor = e.target.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href') || '';
      if (href.endsWith('registration.html')) {
        e.preventDefault();
        navigate('/register');
      } else if (href.endsWith('index.html')) {
        e.preventDefault();
        navigate('/');
      }
    }
    document.addEventListener('click', interceptLinks);

    return () => {
      document.removeEventListener('click', interceptLinks);
    };
  }, [navigate]);

  return (
    <div className="guest-topnav-layout">
      {/* Top Navigation Bar — exact original markup */}
      <header className="guest-topnav">
        <div className="guest-topnav-brand">
          <img src="/Logo/logo.jpg" alt="PAMET Logo" className="guest-topnav-logo" />
          <div className="guest-topnav-brand-text">
            <h1>PHILIPPINE ASSOCIATION OF MEDICAL TECHNOLOGISTS, INC.</h1>
            <p>Cavite Chapter</p>
          </div>
        </div>

        <nav className="guest-topnav-menu">
          <a href="#dashboard" className="expanded-nav-item guest-nav-item active">
            <i className="fas fa-house"></i>
            <span>Home</span>
          </a>
          <a href="#people" className="expanded-nav-item guest-nav-item">
            <i className="fas fa-id-card"></i>
            <span>Membership Benefits</span>
          </a>
          <a href="#events" className="expanded-nav-item guest-nav-item">
            <i className="fas fa-calendar-check"></i>
            <span>Upcoming Events</span>
          </a>
          <a href="#headlines" className="expanded-nav-item guest-nav-item">
            <i className="fas fa-bullhorn"></i>
            <span>Public Announcements</span>
          </a>
          <a href="#about" className="expanded-nav-item guest-nav-item">
            <i className="fas fa-circle-info"></i>
            <span>About PAMET Cavite</span>
          </a>
        </nav>

        <div className="guest-topnav-actions">
          <a
            href="/login"
            className="guest-login-button"
            onClick={(e) => { e.preventDefault(); navigate('/login'); }}
          >
            <i className="fas fa-right-to-bracket"></i>
            <span>Login</span>
          </a>
          <a
            href="registration.html"
            className="guest-join-button"
            onClick={(e) => { e.preventDefault(); navigate('/register'); }}
          >
            <i className="fas fa-user-plus"></i>
            <span>Join Now</span>
          </a>
        </div>
      </header>

      {/* Content injected by the original script's loadSection() */}
      <main className="main-content">
        <h1 className="page-title">DASHBOARD</h1>
        <p className="page-subtitle">Loading PAMET updates...</p>
      </main>

      {/* Footer — exact original markup */}
      <footer className="site-footer">
        <div className="footer-content">
          <div className="footer-section">
            <div className="footer-logo-section">
              <img src="/Logo/logo.jpg" alt="PAMET Logo" className="footer-logo" />
              <h3>PAMET CAVITE</h3>
              <p>Philippine Association of Medical Technologists, Inc.</p>
            </div>
          </div>

          <div className="footer-section">
            <h4>Quick Links</h4>
            <ul className="footer-links">
              <li><a href="#people">Membership Benefits</a></li>
              <li><a href="#events">Upcoming Events</a></li>
              <li><a href="#about">About PAMET Cavite</a></li>
            </ul>
          </div>

          <div className="footer-section">
            <h4>Resources</h4>
            <ul className="footer-links">
              <li><a href="#headlines">Public Announcements</a></li>
              <li><a href="#about">Code of Ethics</a></li>
              <li><a href="#people">Join PAMET</a></li>
            </ul>
          </div>

          <div className="footer-section">
            <h4>Connect With Us</h4>
            <p className="footer-contact">Cavite Chapter</p>
            <p className="footer-contact">Medical Technologists Association</p>
            <div className="footer-social">
              <a href="#" className="social-link" title="Facebook"><i className="fab fa-facebook"></i></a>
              <a href="#" className="social-link" title="Twitter"><i className="fab fa-twitter"></i></a>
              <a href="#" className="social-link" title="LinkedIn"><i className="fab fa-linkedin"></i></a>
              <a href="#" className="social-link" title="Email"><i className="fas fa-envelope"></i></a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; 2026 Philippine Association of Medical Technologists, Inc. - Cavite Chapter. All rights reserved.</p>
          <p className="footer-tagline">Advancing Medical Laboratory Science for Better Healthcare</p>
        </div>
      </footer>
    </div>
  );
}
