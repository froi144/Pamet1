import { useCallback, useEffect, useRef, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import '../../styles/admin.css';

import OversightSection from './sections/OversightSection';
import OfficerManagementSection from './sections/OfficerManagementSection';
import PresidentReportsSection from './sections/PresidentReportsSection';
import CommunicationSection from './sections/CommunicationSection';
import PresidentAccountSection from './sections/PresidentAccountSection';

import { OFFICER_REQUESTS } from './presidentMockData';

/**
 * President portal shell. Reuses the shared <DashboardLayout> chrome (centered
 * circular logo sidebar + top header + profile dropdown + logout) and swaps the
 * inner section by `activeSection` — the same state-driven pattern as the Admin
 * portal. The home tab (dashboard) is the read-only Executive Oversight view.
 */
const NAV_SECTIONS = [
  {
    title: 'GOVERNANCE',
    items: [{ key: 'officers', icon: 'fa-user-shield', label: 'Officer Management' }],
  },
  {
    title: 'INSIGHTS',
    items: [{ key: 'reports', icon: 'fa-file-export', label: 'Executive Reports' }],
  },
  {
    title: 'COMMUNICATION',
    items: [{ key: 'communication', icon: 'fa-comments', label: 'Chatroom & Messages' }],
  },
  {
    title: 'ACCOUNT',
    items: [{ key: 'account', icon: 'fa-user-gear', label: 'Manage Account' }],
  },
];

export default function PresidentDashboard() {
  const [activeSection, setActiveSection] = useState('dashboard');

  // Officer authorization requests are mutable so the President can act on them.
  const [officerRequests, setOfficerRequests] = useState(OFFICER_REQUESTS);

  // Lightweight toast for action confirmations.
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const notify = useCallback((message) => setToast(message), []);
  useEffect(() => {
    if (!toast) return undefined;
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(toastTimer.current);
  }, [toast]);

  function renderSection() {
    switch (activeSection) {
      case 'officers':
        return (
          <OfficerManagementSection
            requests={officerRequests}
            setRequests={setOfficerRequests}
            notify={notify}
          />
        );
      case 'reports':
        return <PresidentReportsSection notify={notify} />;
      case 'communication':
        return <CommunicationSection notify={notify} />;
      case 'account':
      case 'profile': // header dropdown "My Profile" routes here too
        return <PresidentAccountSection notify={notify} />;
      case 'dashboard':
      default:
        return <OversightSection onNavigate={setActiveSection} />;
    }
  }

  return (
    <>
      <DashboardLayout
        roleLabel="President Portal"
        roleIcon="fa-user-tie"
        sinceLabel="Chapter President"
        navSections={NAV_SECTIONS}
        activeSection={activeSection}
        onNavigate={setActiveSection}
      >
        {renderSection()}
      </DashboardLayout>

      {toast && (
        <div className="adm-toast" role="status">
          <i className="fas fa-circle-check"></i>
          <span className="adm-toast-text">{toast}</span>
        </div>
      )}
    </>
  );
}
