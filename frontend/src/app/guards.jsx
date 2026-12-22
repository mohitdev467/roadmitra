import { Navigate, useLocation } from 'react-router-dom';
import FullPageLoader from '@/components/common/FullPageLoader';
import { ROLE_HOME } from '@/config/constants';
import { useAuth } from './hooks';

export function RequireAuth({ roles, children }) {
  const { user, initialized } = useAuth();
  const location = useLocation();
  if (!initialized) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={ROLE_HOME[user.role]} replace />;
  return children;
}

export function GuestOnly({ children }) {
  const { user, initialized } = useAuth();
  if (!initialized) return <FullPageLoader />;
  if (user) return <Navigate to={ROLE_HOME[user.role]} replace />;
  return children;
}
