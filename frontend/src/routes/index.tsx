import { Navigate, Route, Routes } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { AppLayoutShell } from '@/layouts/AppLayoutShell';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { VerifyEmailPage } from '@/pages/VerifyEmailPage';
import { ProtectedRoute, PublicRoute, RouteRoleGuard } from '@/routes/guards';
import { PatientOnboardingGuard } from '@/routes/PatientOnboardingGuard';

const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const PatientsPage = lazy(() => import('@/pages/PatientsPage').then((m) => ({ default: m.PatientsPage })));
const DigitalTwinsPage = lazy(() => import('@/pages/DigitalTwinsPage').then((m) => ({ default: m.DigitalTwinsPage })));
const ConsultationsPage = lazy(() => import('@/pages/ConsultationsPage').then((m) => ({ default: m.ConsultationsPage })));
const ReportsPage = lazy(() => import('@/pages/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const CalendarPage = lazy(() => import('@/pages/CalendarPage').then((m) => ({ default: m.CalendarPage })));
const MessagesPage = lazy(() => import('@/pages/MessagesPage').then((m) => ({ default: m.MessagesPage })));
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const MyHealthPage = lazy(() => import('@/pages/MyHealthPage').then((m) => ({ default: m.MyHealthPage })));
const OnboardingPage = lazy(() => import('@/pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })));

function PageFallback() {
  return <p className="p-6 text-sm text-[var(--text-muted)]">Cargando...</p>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route element={<PublicRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/register/:role" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<PatientOnboardingGuard />}>
          <Route element={<AppLayoutShell />}>
            <Route element={<RouteRoleGuard path="/onboarding" />}>
              <Route
                path="/onboarding"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <OnboardingPage />
                  </Suspense>
                }
              />
            </Route>
            <Route element={<RouteRoleGuard path="/dashboard" />}>
              <Route
                path="/dashboard"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <DashboardPage />
                  </Suspense>
                }
              />
            </Route>
            <Route element={<RouteRoleGuard path="/patients" />}>
              <Route
                path="/patients"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <PatientsPage />
                  </Suspense>
                }
              />
            </Route>
            <Route element={<RouteRoleGuard path="/my-health" />}>
              <Route
                path="/my-health"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <MyHealthPage />
                  </Suspense>
                }
              />
            </Route>
            <Route element={<RouteRoleGuard path="/digital-twins" />}>
              <Route
                path="/digital-twins"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <DigitalTwinsPage />
                  </Suspense>
                }
              />
            </Route>
            <Route element={<RouteRoleGuard path="/consultations" />}>
              <Route
                path="/consultations"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <ConsultationsPage />
                  </Suspense>
                }
              />
            </Route>
            <Route element={<RouteRoleGuard path="/reports" />}>
              <Route
                path="/reports"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <ReportsPage />
                  </Suspense>
                }
              />
            </Route>
            <Route element={<RouteRoleGuard path="/calendar" />}>
              <Route
                path="/calendar"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <CalendarPage />
                  </Suspense>
                }
              />
            </Route>
            <Route element={<RouteRoleGuard path="/messages" />}>
              <Route
                path="/messages"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <MessagesPage />
                  </Suspense>
                }
              />
            </Route>
            <Route element={<RouteRoleGuard path="/settings" />}>
              <Route
                path="/settings"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <SettingsPage />
                  </Suspense>
                }
              />
            </Route>
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
