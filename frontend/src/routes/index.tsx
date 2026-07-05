import { Navigate, Route, Routes } from 'react-router-dom';
import { DashboardPage } from '@/pages/DashboardPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { PatientsPage } from '@/pages/PatientsPage';
import { DigitalTwinsPage } from '@/pages/DigitalTwinsPage';
import { ConsultationsPage } from '@/pages/ConsultationsPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { MessagesPage } from '@/pages/MessagesPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { VerifyEmailPage } from '@/pages/VerifyEmailPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { MyHealthPage } from '@/pages/MyHealthPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { ProtectedRoute, PublicRoute, RouteRoleGuard } from '@/routes/guards';
import { PatientOnboardingGuard } from '@/routes/PatientOnboardingGuard';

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
          <Route element={<RouteRoleGuard path="/onboarding" />}>
            <Route path="/onboarding" element={<OnboardingPage />} />
          </Route>
          <Route element={<RouteRoleGuard path="/dashboard" />}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
        <Route element={<RouteRoleGuard path="/patients" />}>
          <Route path="/patients" element={<PatientsPage />} />
        </Route>
        <Route element={<RouteRoleGuard path="/my-health" />}>
          <Route path="/my-health" element={<MyHealthPage />} />
        </Route>
        <Route element={<RouteRoleGuard path="/digital-twins" />}>
          <Route path="/digital-twins" element={<DigitalTwinsPage />} />
        </Route>
        <Route element={<RouteRoleGuard path="/consultations" />}>
          <Route path="/consultations" element={<ConsultationsPage />} />
        </Route>
        <Route element={<RouteRoleGuard path="/reports" />}>
          <Route path="/reports" element={<ReportsPage />} />
        </Route>
        <Route element={<RouteRoleGuard path="/calendar" />}>
          <Route path="/calendar" element={<CalendarPage />} />
        </Route>
        <Route element={<RouteRoleGuard path="/messages" />}>
          <Route path="/messages" element={<MessagesPage />} />
        </Route>
        <Route element={<RouteRoleGuard path="/settings" />}>
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
