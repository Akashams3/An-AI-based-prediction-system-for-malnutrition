import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ROLES } from './services/authService';
import {
  ProtectedRoute,
  PublicOnlyRoute,
} from './components/auth/ProtectedRoute';
import MainLayout from './components/layout/MainLayout';
import ParentLayout from './components/layout/ParentLayout';
import LandingPage from './pages/LandingPage';
import ParentLoginPage from './pages/auth/ParentLoginPage';
import ParentRegisterPage from './pages/auth/ParentRegisterPage';
import AdminLoginPage from './pages/auth/AdminLoginPage';
import ParentDashboardPage from './pages/parent/ParentDashboardPage';
import ParentChildrenPage from './pages/parent/ParentChildrenPage';
import ParentChildProfilePage from './pages/parent/ParentChildProfilePage';
import ParentRegisterChildPage from './pages/parent/ParentRegisterChildPage';
import ParentAssessmentPage from './pages/parent/ParentAssessmentPage';
import ParentHistoryPage from './pages/parent/ParentHistoryPage';
import ParentGuidancePage from './pages/parent/ParentGuidancePage';
import ParentSpecialistCarePage from './pages/parent/ParentSpecialistCarePage';
import ParentEarlyWarningsPage from './pages/parent/ParentEarlyWarningsPage';
import ParentNotificationsPage from './pages/parent/ParentNotificationsPage';
import ParentProfilePage from './pages/parent/ParentProfilePage';
import DashboardPage from './pages/DashboardPage';
import ChildrenRecordsPage from './pages/ChildrenRecordsPage';
import ChildProfilePage from './pages/ChildProfilePage';
import EarlyWarningAlertsPage from './pages/EarlyWarningAlertsPage';
import DietRecommendationsPage from './pages/DietRecommendationsPage';
import SpecialistReferralsPage from './pages/SpecialistReferralsPage';
import AdminNotificationsPage from './pages/AdminNotificationsPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';

/**
 * Root application router configuring public healthcare homepage, authentication,
 * dedicated Parent Portal, and preserved Admin Clinical Dashboard.
 */
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Landing Page */}
          <Route path="/" element={<LandingPage />} />

          {/* Public Auth Routes (redirect to role dashboard if already signed in) */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/parent/login" element={<ParentLoginPage />} />
            <Route path="/parent/register" element={<ParentRegisterPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
          </Route>

          {/* Public Admin registration is strictly disabled */}
          <Route
            path="/admin/register"
            element={<Navigate to="/admin/login" replace />}
          />
          <Route
            path="/register-admin"
            element={<Navigate to="/admin/login" replace />}
          />

          {/* Protected Parent / Guardian Portal */}
          <Route
            element={
              <ProtectedRoute
                allowedRoles={[ROLES.PARENT]}
                redirectTo="/parent/login"
              />
            }
          >
            <Route element={<ParentLayout />}>
              <Route
                path="/parent"
                element={<Navigate to="/parent/dashboard" replace />}
              />
              <Route
                path="/parent/dashboard"
                element={<ParentDashboardPage />}
              />
              <Route
                path="/parent/children"
                element={<ParentChildrenPage />}
              />
              <Route
                path="/parent/children/:id"
                element={<ParentChildProfilePage />}
              />
              <Route
                path="/parent/register-child"
                element={<ParentRegisterChildPage />}
              />
              <Route
                path="/parent/assessment"
                element={<ParentAssessmentPage />}
              />
              <Route path="/parent/history" element={<ParentHistoryPage />} />
              <Route
                path="/parent/guidance"
                element={<ParentGuidancePage />}
              />
              <Route
                path="/parent/specialist-care"
                element={<ParentSpecialistCarePage />}
              />
              <Route
                path="/parent/early-warnings"
                element={<ParentEarlyWarningsPage />}
              />
              <Route
                path="/parent/notifications"
                element={<ParentNotificationsPage />}
              />
              <Route path="/parent/profile" element={<ParentProfilePage />} />
            </Route>
          </Route>

          {/* Protected Admin Clinical Portal (Preserved Existing Layout) */}
          <Route
            element={
              <ProtectedRoute
                allowedRoles={[ROLES.ADMIN]}
                redirectTo="/admin/login"
              />
            }
          >
            <Route element={<MainLayout />}>
              <Route
                path="/admin"
                element={<Navigate to="/admin/dashboard" replace />}
              />
              <Route path="/admin/dashboard" element={<DashboardPage />} />
              <Route
                path="/admin/register-child"
                element={<Navigate to="/admin/children" replace />}
              />
              <Route path="/admin/children" element={<ChildrenRecordsPage />} />
              <Route
                path="/admin/children/:id"
                element={<ChildProfilePage />}
              />
              <Route
                path="/admin/alerts"
                element={<EarlyWarningAlertsPage />}
              />
              <Route
                path="/admin/diet-recommendations"
                element={<DietRecommendationsPage />}
              />
              <Route
                path="/admin/referrals"
                element={<SpecialistReferralsPage />}
              />
              <Route
                path="/admin/notifications"
                element={<AdminNotificationsPage />}
              />
              <Route path="/admin/reports" element={<ReportsPage />} />
              <Route path="/admin/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
