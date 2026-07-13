/**
 * Seed data for the Admin portal's interactive mock state. All dashboard
 * sections read their initial state from here, then mutate local React state
 * so tabs/modals/toggles feel real before the backend is wired up. Replace
 * these with API calls (via src/api/client.js) when endpoints are ready.
 */

/**
 * Default admin credential used while the backend isn't wired up yet.
 * The Admin login validates against this locally. Replace with a real
 * `/auth/admin-login` call once the endpoint exists.
 */
export const ADMIN_CREDENTIALS = {
  email: 'admin@pametcavite.org',
  username: 'admin',
  password: 'ChangeMe123!',
  fullName: 'Administrator',
};

/**
 * User classes (roles) recognized across the chapter. Keys align with the
 * app's existing role vocabulary used in routing/ProtectedRoute
 * (member, trustee, treasurer, secretary, pro, admin) plus "president".
 * Each user is assigned exactly one class.
 */
export const USER_CLASSES = [
  { key: 'admin', label: 'Administrator', desc: 'Full access to every module and setting.' },
  { key: 'president', label: 'President', desc: 'Chapter president with executive oversight.' },
  { key: 'member', label: 'Member', desc: 'Standard member access to the portal.' },
  { key: 'trustee', label: 'Trustees', desc: 'Board of trustees — membership screening & governance.' },
  { key: 'treasurer', label: 'Treasurer', desc: 'Manages dues, payments, and chapter finances.' },
  { key: 'secretary', label: 'Secretary', desc: 'Handles records, minutes, and correspondence.' },
  { key: 'pro', label: 'PRO', desc: 'Public Relations Officer — events & announcements.' },
];

export const SEED_USERS = [
  { id: 1, name: 'Maria Santos', email: 'maria.santos@pametcavite.org', status: 'active', role: 'admin', joined: '2023-02-14' },
  { id: 2, name: 'Juan Dela Cruz', email: 'juan.delacruz@pametcavite.org', status: 'active', role: 'president', joined: '2023-06-01' },
  { id: 3, name: 'Andrea Reyes', email: 'andrea.reyes@pametcavite.org', status: 'active', role: 'member', joined: '2024-01-20' },
  { id: 4, name: 'Miguel Torres', email: 'miguel.torres@pametcavite.org', status: 'deactivated', role: 'member', joined: '2022-11-09' },
  { id: 5, name: 'Sofia Villanueva', email: 'sofia.villanueva@pametcavite.org', status: 'active', role: 'secretary', joined: '2024-03-30' },
  { id: 6, name: 'Carlos Mendoza', email: 'carlos.mendoza@pametcavite.org', status: 'deactivated', role: 'treasurer', joined: '2021-08-17' },
  { id: 7, name: 'Bianca Navarro', email: 'bianca.navarro@pametcavite.org', status: 'active', role: 'trustee', joined: '2023-09-12' },
  { id: 8, name: 'Rafael Lim', email: 'rafael.lim@pametcavite.org', status: 'active', role: 'pro', joined: '2024-05-08' },
];

export const SEED_CHATROOMS = [
  { id: 1, name: 'General Announcements', description: 'Official chapter-wide announcements and headlines.', members: 512, visibility: 'public', active: true },
  { id: 2, name: 'CPD & Seminars', description: 'Discussion around continuing professional development activities.', members: 268, visibility: 'public', active: true },
  { id: 3, name: 'Board of Trustees', description: 'Private coordination space for chapter officers.', members: 12, visibility: 'private', active: true },
  { id: 4, name: 'New Members Welcome', description: 'Onboarding and Q&A for newly approved members.', members: 87, visibility: 'public', active: false },
];

export const SEED_SETTINGS = {
  general: {
    systemName: 'PAMET Cavite Chapter Portal',
    supportEmail: 'support@pametcavite.org',
    timezone: 'Asia/Manila',
    maintenanceMode: false,
  },
  security: {
    sessionTimeout: 30, // minutes
    requireUppercase: true,
    requireNumber: true,
    requireSymbol: false,
    minPasswordLength: 8,
    twoFactor: false,
    enforcePasswordExpiry: false,
  },
};

export const ANALYTICS = {
  metrics: [
    { key: 'members', label: 'Total Members', value: '512', icon: 'fa-users', tone: 'green', trend: 12.5, trendUp: true },
    { key: 'chatrooms', label: 'Active Chatrooms', value: '3', icon: 'fa-comments', tone: 'blue', trend: 1, trendUp: true },
    { key: 'cpd', label: 'CPD Hours Logged', value: '4,820', icon: 'fa-graduation-cap', tone: 'amber', trend: 8.2, trendUp: true },
    { key: 'pending', label: 'Pending Applications', value: '17', icon: 'fa-user-clock', tone: 'violet', trend: 3.1, trendUp: false },
  ],
  membershipGrowth: [
    { label: 'Jan', value: 420 },
    { label: 'Feb', value: 438 },
    { label: 'Mar', value: 451 },
    { label: 'Apr', value: 470 },
    { label: 'May', value: 489 },
    { label: 'Jun', value: 512 },
  ],
  cpdActivity: [
    { label: 'Seminars', value: 82, tone: '' },
    { label: 'Workshops', value: 64, tone: 'blue' },
    { label: 'Online Courses', value: 48, tone: 'amber' },
    { label: 'Conferences', value: 35, tone: '' },
  ],
  membershipTypes: [
    { label: 'Regular', value: 320, color: '#0c4206' },
    { label: 'Associate', value: 128, color: '#1c8c68' },
    { label: 'Lifetime', value: 64, color: '#60a5fa' },
  ],
};

/**
 * Recent messages per chatroom (keyed by chatroom id) — used by the 4.4
 * Chatroom Moderation panel. Each message carries the author, their class,
 * and whether they've been muted so the moderator can act on them.
 */
export const CHATROOM_MESSAGES = {
  1: [
    { id: 101, user: 'Andrea Reyes', role: 'member', time: '10:42 AM', text: 'Good morning! Is the CPD seminar this Saturday still on?', muted: false },
    { id: 102, user: 'Rafael Lim', role: 'pro', time: '10:45 AM', text: 'Yes! Registration link will be posted here shortly.', muted: false },
    { id: 103, user: 'Spam Account', role: 'member', time: '10:47 AM', text: 'BUY CHEAP FOLLOWERS >> click this link now!!!', muted: false },
    { id: 104, user: 'Miguel Torres', role: 'member', time: '10:51 AM', text: 'Thanks for the update. Looking forward to it.', muted: false },
  ],
  2: [
    { id: 201, user: 'Sofia Villanueva', role: 'secretary', time: '09:15 AM', text: 'Minutes from last session are uploaded to the drive.', muted: false },
    { id: 202, user: 'Bianca Navarro', role: 'trustee', time: '09:20 AM', text: 'Noted, thank you. Reviewing now.', muted: false },
    { id: 203, user: 'Carlos Mendoza', role: 'treasurer', time: '09:31 AM', text: 'Please confirm the venue budget before Friday.', muted: false },
  ],
  3: [
    { id: 301, user: 'Juan Dela Cruz', role: 'president', time: '02:05 PM', text: 'Board meeting moved to 3 PM tomorrow.', muted: false },
    { id: 302, user: 'Maria Santos', role: 'admin', time: '02:07 PM', text: 'Acknowledged. I will update the calendar.', muted: false },
  ],
  4: [
    { id: 401, user: 'New Member', role: 'member', time: '11:00 AM', text: 'Hello everyone, glad to be part of the chapter!', muted: false },
  ],
};

/** 6.2 Application Status Summary — registration pipeline counts. */
export const APPLICATION_STATUS = [
  { key: 'pending', label: 'Pending', value: 17, tone: 'amber' },
  { key: 'approved', label: 'Approved', value: 128, tone: 'green' },
  { key: 'rejected', label: 'Rejected', value: 9, tone: 'red' },
];

/** 6.3 CPD Participation Summary — recent event attendance. */
export const CPD_PARTICIPATION = [
  { id: 1, event: 'Laboratory Biosafety Seminar', date: 'Jun 28, 2026', attendees: 142, capacity: 150 },
  { id: 2, event: 'Hematology Update Workshop', date: 'Jun 14, 2026', attendees: 98, capacity: 120 },
  { id: 3, event: 'Clinical Chemistry Webinar', date: 'May 30, 2026', attendees: 210, capacity: 250 },
  { id: 4, event: 'Phlebotomy Skills Refresher', date: 'May 12, 2026', attendees: 64, capacity: 80 },
];

/** 6.4 Payment Summaries — validated vs. pending collections (in PHP). */
export const PAYMENT_SUMMARY = {
  validatedCount: 342,
  pendingCount: 58,
  validatedAmount: 513000,
  pendingAmount: 87000,
};

/** 6.5 Recent Organizational Activities — feed/timeline items. */
export const RECENT_ACTIVITIES = [
  { id: 1, icon: 'fa-user-check', tone: 'green', title: 'Andrea Reyes\'s membership was approved.', time: '12 minutes ago' },
  { id: 2, icon: 'fa-peso-sign', tone: 'blue', title: 'Payment of ₱1,500 validated for Miguel Torres.', time: '1 hour ago' },
  { id: 3, icon: 'fa-calendar-plus', tone: 'amber', title: 'New event "Biosafety Seminar" was published.', time: '3 hours ago' },
  { id: 4, icon: 'fa-comments', tone: 'violet', title: 'Chatroom "New Members Welcome" was archived.', time: 'Yesterday' },
  { id: 5, icon: 'fa-file-lines', tone: 'green', title: 'Q2 membership report was generated.', time: '2 days ago' },
];

/** 7.0 Audit Trail — action categories + system activity logs. */
export const AUDIT_CATEGORIES = [
  'Authentication',
  'Membership Approval',
  'Payment Validation',
  'Account Modification',
  'Chatroom Moderation',
];

/**
 * Context-aware authorization map: which action categories each user class is
 * allowed to perform. Drives the dependent Audit Trail filter — selecting a
 * role narrows both the table and the Action Category dropdown to just these,
 * so an admin never lands on an empty "no results" combination.
 */
export const AUDIT_ROLE_ACTIONS = {
  admin: [
    'Authentication',
    'Membership Approval',
    'Payment Validation',
    'Account Modification',
    'Chatroom Moderation',
  ],
  president: ['Authentication', 'Membership Approval', 'Account Modification'],
  treasurer: ['Payment Validation'],
  secretary: ['Membership Approval', 'Account Modification', 'Chatroom Moderation'],
  pro: ['Membership Approval', 'Account Modification', 'Chatroom Moderation'],
  trustee: ['Membership Approval', 'Account Modification'],
  member: ['Authentication', 'Account Modification'],
};

export const AUDIT_LOGS = [
  { id: 1, timestamp: '2026-07-11 08:02:14', user: 'Administrator', role: 'admin', category: 'Authentication', description: 'Signed in from 120.28.x.x (Chrome, Windows).' },
  { id: 2, timestamp: '2026-07-11 08:15:47', user: 'Bianca Navarro', role: 'trustee', category: 'Membership Approval', description: 'Approved application #A-2044 (Andrea Reyes).' },
  { id: 3, timestamp: '2026-07-11 08:31:09', user: 'Carlos Mendoza', role: 'treasurer', category: 'Payment Validation', description: 'Validated ₱1,500 dues payment for Miguel Torres.' },
  { id: 4, timestamp: '2026-07-11 09:04:52', user: 'Administrator', role: 'admin', category: 'Account Modification', description: 'Changed role of Sofia Villanueva to Secretary.' },
  { id: 5, timestamp: '2026-07-10 16:22:31', user: 'Sofia Villanueva', role: 'secretary', category: 'Chatroom Moderation', description: 'Muted a disruptive user in "CPD & Seminars".' },
  { id: 6, timestamp: '2026-07-10 15:10:05', user: 'Administrator', role: 'admin', category: 'Account Modification', description: 'Deactivated account for Carlos Mendoza.' },
  { id: 7, timestamp: '2026-07-10 14:47:18', user: 'Bianca Navarro', role: 'trustee', category: 'Membership Approval', description: 'Rejected application #A-2039 (incomplete documents).' },
  { id: 8, timestamp: '2026-07-10 11:33:40', user: 'Carlos Mendoza', role: 'treasurer', category: 'Payment Validation', description: 'Flagged payment #P-8821 for manual review.' },
  { id: 9, timestamp: '2026-07-09 17:58:12', user: 'Rafael Lim', role: 'pro', category: 'Chatroom Moderation', description: 'Removed a spam account from "General Announcements".' },
  { id: 10, timestamp: '2026-07-09 10:05:33', user: 'Administrator', role: 'admin', category: 'Account Modification', description: 'Created new user "Rafael Lim" (PRO).' },
  { id: 11, timestamp: '2026-07-09 09:12:44', user: 'Juan Dela Cruz', role: 'president', category: 'Authentication', description: 'Signed in from 112.204.x.x (Safari, macOS).' },
  { id: 12, timestamp: '2026-07-08 13:40:22', user: 'Andrea Reyes', role: 'member', category: 'Account Modification', description: 'Updated own contact number and mailing address.' },
  { id: 13, timestamp: '2026-07-11 10:18:03', user: 'Administrator', role: 'admin', category: 'Payment Validation', description: 'Overrode and validated payment #P-8830.' },
  { id: 14, timestamp: '2026-07-11 07:41:55', user: 'Administrator', role: 'admin', category: 'Chatroom Moderation', description: 'Deleted a flagged message in "General Announcements".' },
  { id: 15, timestamp: '2026-07-10 13:05:27', user: 'Sofia Villanueva', role: 'secretary', category: 'Account Modification', description: 'Updated member record for Andrea Reyes (email).' },
  { id: 16, timestamp: '2026-07-10 10:22:41', user: 'Rafael Lim', role: 'pro', category: 'Membership Approval', description: 'Endorsed application #A-2051 for trustee review.' },
  { id: 17, timestamp: '2026-07-09 14:33:10', user: 'Juan Dela Cruz', role: 'president', category: 'Membership Approval', description: 'Ratified approved applications batch (June 2026).' },
  { id: 18, timestamp: '2026-07-09 11:50:38', user: 'Andrea Reyes', role: 'member', category: 'Authentication', description: 'Signed in from 175.176.x.x (Android).' },
  { id: 19, timestamp: '2026-07-08 16:14:59', user: 'Juan Dela Cruz', role: 'president', category: 'Account Modification', description: 'Updated chapter officer designations.' },
  { id: 20, timestamp: '2026-07-08 09:27:12', user: 'Sofia Villanueva', role: 'secretary', category: 'Membership Approval', description: 'Logged approval minutes for application #A-2044.' },
];

/** 8.0 Manage Account — the logged-in admin's profile. */
export const ADMIN_PROFILE = {
  name: 'Administrator',
  email: 'admin@pametcavite.org',
  phone: '+63 917 000 0000',
  title: 'System Administrator',
  status: 'active',
  role: 'admin',
  created: 'January 1, 2025',
};
