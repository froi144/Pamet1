import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import GuestHomePage from './pages/public/GuestHomePage';
import RegistrationPage from './pages/public/RegistrationPage';
import ApplicationStatusPage from './pages/public/ApplicationStatusPage';
import LoginPage from './pages/LoginPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import PresidentLoginPage from './pages/president/PresidentLoginPage';
import PresidentDashboard from './pages/president/PresidentDashboard';

import TrusteeDashboardLegacy from './pages/trustee/TrusteeDashboardLegacy';
import TreasurerDashboardLegacy from './pages/treasurer/TreasurerDashboardLegacy';
import SecretaryDashboardLegacy from './pages/secretary/SecretaryDashboardLegacy';
import MemberDashboardLegacy from './pages/member/MemberDashboardLegacy';
import PRODashboardLegacy from './pages/pro/PRODashboardLegacy';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<GuestHomePage />} />
        <Route path="/register" element={<RegistrationPage />} />
        <Route path="/application-status" element={<ApplicationStatusPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/president/login" element={<PresidentLoginPage />} />

        <Route
          path="/trustee/dashboard"
          element={
            <ProtectedRoute allowedRoles={['trustee']}>
              <TrusteeDashboardLegacy />
            </ProtectedRoute>
          }
        />
        <Route
          path="/treasurer/dashboard"
          element={
            <ProtectedRoute allowedRoles={['treasurer']}>
              <TreasurerDashboardLegacy />
            </ProtectedRoute>
          }
        />
        <Route
          path="/secretary/dashboard"
          element={
            <ProtectedRoute allowedRoles={['secretary']}>
              <SecretaryDashboardLegacy />
            </ProtectedRoute>
          }
        />
        <Route
          path="/member/dashboard"
          element={
            <ProtectedRoute allowedRoles={['member']}>
              <MemberDashboardLegacy />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pro/dashboard"
          element={
            <ProtectedRoute allowedRoles={['pro']}>
              <PRODashboardLegacy />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/admin/login">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/president/dashboard"
          element={
            <ProtectedRoute allowedRoles={['president']} redirectTo="/president/login">
              <PresidentDashboard />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<div>Page not found.</div>} />
      </Routes>
    </AuthProvider>
  );
}
