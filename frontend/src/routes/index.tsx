import { Navigate, Route, Routes } from 'react-router-dom';
import { DashboardPage } from '@/pages/DashboardPage';
import { LoginPage } from '@/pages/LoginPage';
import { ComingSoonPage } from '@/pages/ComingSoonPage';
import { PatientsPage } from '@/pages/PatientsPage';
import { DigitalTwinsPage } from '@/pages/DigitalTwinsPage';
import { ConsultationsPage } from '@/pages/ConsultationsPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { MessagesPage } from '@/pages/MessagesPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { ProtectedRoute, PublicRoute } from '@/routes/guards';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route element={<PublicRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/register"
          element={
            <ComingSoonPage
              title="Registro"
              phase={2}
              description="El registro de usuarios estará disponible cuando se implemente el backend en la Fase 2."
            />
          }
        />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/patients" element={<PatientsPage />} />
        <Route path="/digital-twins" element={<DigitalTwinsPage />} />
        <Route path="/consultations" element={<ConsultationsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/messages" element={<MessagesPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
