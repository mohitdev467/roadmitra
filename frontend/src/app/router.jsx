import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import FullPageLoader from '@/components/common/FullPageLoader';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { GuestOnly, RequireAuth } from './guards';

const LandingPage = lazy(() => import('@/features/landing/pages/LandingPage'));
const LegalPage = lazy(() => import('@/features/legal/pages/LegalPage'));
const TrackPage = lazy(() => import('@/features/tracking/pages/TrackPage'));
const NotFoundPage = lazy(() => import('@/features/errors/pages/NotFoundPage'));

const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/features/auth/pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('@/features/auth/pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/features/auth/pages/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('@/features/auth/pages/VerifyEmailPage'));

const BookingsPage = lazy(() => import('@/features/bookings/pages/BookingsPage'));
const BookingDetailPage = lazy(() => import('@/features/bookings/pages/BookingDetailPage'));
const ProfilePage = lazy(() => import('@/features/profile/pages/ProfilePage'));

const CustomerHome = lazy(() => import('@/features/customer/pages/CustomerHome'));
const MembershipPage = lazy(() => import('@/features/memberships/pages/MembershipPage'));

const MechanicHome = lazy(() => import('@/features/mechanic/pages/MechanicHome'));
const WalletPage = lazy(() => import('@/features/wallet/pages/WalletPage'));

const OwnerDashboard = lazy(() => import('@/features/owner/pages/OwnerDashboard'));
const OwnerRequests = lazy(() => import('@/features/owner/pages/OwnerRequests'));
const OwnerGarages = lazy(() => import('@/features/owner/pages/OwnerGarages'));
const OwnerTeam = lazy(() => import('@/features/owner/pages/OwnerTeam'));

const AdminDashboard = lazy(() => import('@/features/admin/pages/AdminDashboard'));
const AdminUsers = lazy(() => import('@/features/admin/pages/AdminUsers'));
const AdminMechanics = lazy(() => import('@/features/admin/pages/AdminMechanics'));
const AdminGarages = lazy(() => import('@/features/admin/pages/AdminGarages'));
const AdminServices = lazy(() => import('@/features/admin/pages/AdminServices'));
const AdminPricing = lazy(() => import('@/features/admin/pages/AdminPricing'));
const AdminSos = lazy(() => import('@/features/admin/pages/AdminSos'));
const AdminMemberships = lazy(() => import('@/features/admin/pages/AdminMemberships'));
const AdminLeads = lazy(() => import('@/features/admin/pages/AdminLeads'));
const AdminDues = lazy(() => import('@/features/admin/pages/AdminDues'));

const panel = (role, base, children) => (
  <Route
    path={base}
    element={
      <RequireAuth roles={[role]}>
        <DashboardLayout />
      </RequireAuth>
    }
  >
    {children}
    <Route path="bookings" element={<BookingsPage />} />
    <Route path="bookings/:id" element={<BookingDetailPage />} />
    <Route path="profile" element={<ProfilePage />} />
  </Route>
);

export default function AppRoutes() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/legal/:slug" element={<LegalPage />} />
        <Route path="/track/:token" element={<TrackPage />} />
        <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
        <Route path="/forgot-password" element={<GuestOnly><ForgotPasswordPage /></GuestOnly>} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />

        {panel(
          'CUSTOMER',
          '/app',
          <>
            <Route index element={<CustomerHome />} />
            <Route path="membership" element={<MembershipPage />} />
          </>,
        )}

        {panel(
          'MECHANIC',
          '/mechanic',
          <>
            <Route index element={<MechanicHome />} />
            <Route path="wallet" element={<WalletPage />} />
          </>,
        )}

        {panel(
          'GARAGE_OWNER',
          '/owner',
          <>
            <Route index element={<OwnerDashboard />} />
            <Route path="requests" element={<OwnerRequests />} />
            <Route path="garages" element={<OwnerGarages />} />
            <Route path="team" element={<OwnerTeam />} />
            <Route path="wallet" element={<WalletPage />} />
          </>,
        )}

        {panel(
          'SUPER_ADMIN',
          '/admin',
          <>
            <Route index element={<AdminDashboard />} />
            <Route path="sos" element={<AdminSos />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="mechanics" element={<AdminMechanics />} />
            <Route path="garages" element={<AdminGarages />} />
            <Route path="dues" element={<AdminDues />} />
            <Route path="services" element={<AdminServices />} />
            <Route path="pricing" element={<AdminPricing />} />
            <Route path="memberships" element={<AdminMemberships />} />
            <Route path="leads" element={<AdminLeads />} />
          </>,
        )}

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
