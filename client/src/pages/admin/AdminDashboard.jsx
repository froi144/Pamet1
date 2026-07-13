import { useCallback, useEffect, useRef, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import '../../styles/admin.css';

import AnalyticsSection from './sections/AnalyticsSection';
import UsersSection from './sections/UsersSection';
import SettingsSection from './sections/SettingsSection';
import ChatroomsSection from './sections/ChatroomsSection';
import ReportsSection from './sections/ReportsSection';
import AuditTrailSection from './sections/AuditTrailSection';
import AccountSection from './sections/AccountSection';

import { SEED_USERS, SEED_CHATROOMS, SEED_SETTINGS } from './adminMockData';

/**
 * Admin portal shell. Reuses the shared <DashboardLayout> chrome (top header +
 * sidebar + profile dropdown + logout) used by every role dashboard, and swaps
 * the inner section based on `activeSection` — the same state-driven pattern
 * the modern dashboards use (activeSection + onNavigate).
 *
 * All cross-section mock state (users, chatrooms, settings) lives here so it
 * survives tab switches; sections receive it plus setters as props.
 */
const NAV_SECTIONS = [
  {
    title: 'MANAGEMENT',
    items: [
      { key: 'users', icon: 'fa-users-cog', label: 'Manage Users' },
      { key: 'chatrooms', icon: 'fa-comments', label: 'Manage Chatroom' },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { key: 'settings', icon: 'fa-sliders-h', label: 'System Settings' },
      { key: 'audit', icon: 'fa-clipboard-list', label: 'Audit Trail' },
    ],
  },
  {
    title: 'INSIGHTS',
    items: [{ key: 'reports', icon: 'fa-file-export', label: 'Generate Reports' }],
  },
  {
    title: 'ACCOUNT',
    items: [{ key: 'account', icon: 'fa-user-gear', label: 'Manage Account' }],
  },
];

export default function AdminDashboard() {
  const [activeSection, setActiveSection] = useState('dashboard');

  // Shared, mutable mock state — persists across tab switches.
  const [users, setUsers] = useState(SEED_USERS);
  const [chatrooms, setChatrooms] = useState(SEED_CHATROOMS);
  const [settings, setSettings] = useState(SEED_SETTINGS);

  // Lightweight toast for action confirmations.
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const notify = useCallback((message) => {
    setToast(message);
  }, []);
  useEffect(() => {
    if (!toast) return undefined;
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(toastTimer.current);
  }, [toast]);

  function renderSection() {
    switch (activeSection) {
      case 'users':
        return <UsersSection users={users} setUsers={setUsers} notify={notify} />;
      case 'chatrooms':
        return <ChatroomsSection chatrooms={chatrooms} setChatrooms={setChatrooms} notify={notify} />;
      case 'settings':
        return <SettingsSection settings={settings} setSettings={setSettings} notify={notify} />;
      case 'reports':
        return <ReportsSection notify={notify} />;
      case 'audit':
        return <AuditTrailSection />;
      case 'account':
      case 'profile': // header dropdown "My Profile" routes here too
        return <AccountSection notify={notify} />;
      case 'dashboard':
      default:
        return <AnalyticsSection users={users} chatrooms={chatrooms} onNavigate={setActiveSection} />;
    }
  }

  return (
    <>
      <DashboardLayout
        roleLabel="Admin Portal"
        roleIcon="fa-user-shield"
        sinceLabel="System Administrator"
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
