import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../services/authService';
import LoadingSpinner from '../common/LoadingSpinner';

/**
 * Enforces authentication and strict role isolation between Parent and Admin routes.
 */
export function ProtectedRoute({ allowedRoles, redirectTo }) {
  const { isAuthenticated, role, verifying } = useAuth();
  const location = useLocation();

  if (verifying) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <LoadingSpinner message="Verifying session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={redirectTo || '/'}
        state={{ from: location.pathname }}
        replace
      />
    );
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    const fallbackDashboard =
      role === ROLES.ADMIN ? '/admin/dashboard' : '/parent/dashboard';
    return <Navigate to={fallbackDashboard} replace />;
  }

  return <Outlet />;
}

/**
 * Redirects already-authenticated users away from login/registration screens
 * straight to their role-specific dashboard.
 */
export function PublicOnlyRoute() {
  const { isAuthenticated, role, verifying } = useAuth();

  if (verifying) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <LoadingSpinner message="Checking session..." />
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <Navigate
        to={role === ROLES.ADMIN ? '/admin/dashboard' : '/parent/dashboard'}
        replace
      />
    );
  }

  return <Outlet />;
}
