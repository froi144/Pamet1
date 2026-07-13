/**
 * Seed data for the President portal's interactive mock state. Shared datasets
 * (analytics, application status, CPD participation, payment summary, audit
 * logs, chatrooms, messages, users) are re-exported from adminMockData so both
 * portals stay in sync and we don't invent parallel data. President-specific
 * datasets (officers, transactions, budget, CPD schedule, applications) live
 * here. Replace with API calls (src/api/client.js) once the backend exists.
 */
export {
  USER_CLASSES,
  ANALYTICS,
  APPLICATION_STATUS,
  CPD_PARTICIPATION,
  PAYMENT_SUMMARY,
  RECENT_ACTIVITIES,
  AUDIT_LOGS,
  SEED_CHATROOMS,
  CHATROOM_MESSAGES,
  SEED_USERS,
} from '../admin/adminMockData';

/**
 * Default president credential used while the backend isn't wired up yet.
 * The President login validates against this locally. Replace with a real
 * `/auth/login` call once the endpoint exists.
 */
export const PRESIDENT_CREDENTIALS = {
  email: 'president@pametcavite.org',
  username: 'president',
  password: 'ChangeMe123!',
  fullName: 'Dr. Jose Rizal',
};

/** Elected/appointed officer positions — used to filter officer activity logs. */
export const OFFICER_ROLES = ['president', 'treasurer', 'secretary', 'pro', 'trustee'];

/**
 * 3.1 Officer role/permission change requests awaiting the President's review.
 * status: 'pending' (needs review) | 'authorized' (approved, awaiting admin
 * execution) | 'declined'. Final execution is always performed by the Admin.
 */
export const OFFICER_REQUESTS = [
  { id: 1, name: 'Sofia Villanueva', current: 'secretary', proposed: 'trustee', change: 'Role reassignment', requestedBy: 'Board of Trustees', status: 'pending' },
  { id: 2, name: 'Rafael Lim', current: 'pro', proposed: 'pro', change: 'Grant announcement-publishing permission', requestedBy: 'Secretary', status: 'pending' },
  { id: 3, name: 'Carlos Mendoza', current: 'treasurer', proposed: 'treasurer', change: 'Restore payment-validation access', requestedBy: 'Administrator', status: 'authorized' },
  { id: 4, name: 'Bianca Navarro', current: 'trustee', proposed: 'secretary', change: 'Role reassignment', requestedBy: 'Board of Trustees', status: 'declined' },
];

/** 2.1 Membership applications monitored by the President (read-only). */
export const MEMBERSHIP_APPLICATIONS = [
  { id: 'A-2044', applicant: 'Andrea Reyes', type: 'New', submitted: '2026-07-02', status: 'approved' },
  { id: 'A-2051', applicant: 'Nathaniel Cruz', type: 'New', submitted: '2026-07-06', status: 'under_review' },
  { id: 'A-2052', applicant: 'Grace Villanueva', type: 'Renewal', submitted: '2026-07-07', status: 'pending' },
  { id: 'A-2053', applicant: 'Paolo Mercado', type: 'New', submitted: '2026-07-08', status: 'pending' },
  { id: 'A-2039', applicant: 'Liza Bautista', type: 'New', submitted: '2026-06-28', status: 'rejected' },
];

/** 2.2 Financial — recent transaction history (income/expense). */
export const TRANSACTIONS = [
  { id: 'T-9001', date: '2026-07-10', description: 'Membership dues collection', type: 'income', amount: 45000 },
  { id: 'T-9002', date: '2026-07-08', description: 'CPD seminar venue rental', type: 'expense', amount: 18000 },
  { id: 'T-9003', date: '2026-07-05', description: 'Sponsorship — diagnostics partner', type: 'income', amount: 60000 },
  { id: 'T-9004', date: '2026-07-03', description: 'Printing of certificates', type: 'expense', amount: 7500 },
  { id: 'T-9005', date: '2026-07-01', description: 'Renewal fees collection', type: 'income', amount: 28000 },
];

/** 2.2 Annual budget overview + utilization by category. */
export const ANNUAL_BUDGET = {
  year: 2026,
  total: 1200000,
  utilized: 738000,
  categories: [
    { name: 'CPD & Seminars', allocated: 400000, used: 286000 },
    { name: 'Operations', allocated: 300000, used: 210000 },
    { name: 'Community Outreach', allocated: 250000, used: 142000 },
    { name: 'Administrative', allocated: 250000, used: 100000 },
  ],
};

/** 2.3 CPD scheduling tracker — upcoming seminars + historical logs. */
export const CPD_SCHEDULE = {
  upcoming: [
    { id: 1, title: 'Molecular Diagnostics Symposium', date: '2026-07-25', registered: 118, capacity: 150, status: 'open' },
    { id: 2, title: 'Quality Management Systems Workshop', date: '2026-08-09', registered: 74, capacity: 80, status: 'filling' },
    { id: 3, title: 'Immunohematology Lecture Series', date: '2026-08-22', registered: 40, capacity: 120, status: 'open' },
  ],
  history: [
    { id: 101, title: 'Laboratory Biosafety Seminar', date: '2026-06-28', attendees: 142 },
    { id: 102, title: 'Hematology Update Workshop', date: '2026-06-14', attendees: 98 },
    { id: 103, title: 'Clinical Chemistry Webinar', date: '2026-05-30', attendees: 210 },
  ],
};

/** 6.0 Manage Account — the logged-in president's profile. */
export const PRESIDENT_PROFILE = {
  name: 'Dr. Jose Rizal',
  email: 'president@pametcavite.org',
  phone: '+63 917 555 0101',
  title: 'Chapter President',
  status: 'active',
  role: 'president',
  created: 'January 1, 2025',
};
