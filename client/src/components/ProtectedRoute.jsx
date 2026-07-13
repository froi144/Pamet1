import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Wraps a route so it's only reachable by authenticated users with an allowed role.
 * Usage: <ProtectedRoute allowedRoles={['trustee']}><TrusteeDashboard /></ProtectedRoute>
 */
export default function ProtectedRoute({ allowedRoles, children, redirectTo = '/login' }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="page-loading">Loading…</div>;
  if (!user) return <Navigate to={redirectTo} replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={redirectTo} replace />;
  }

  return children;
}
