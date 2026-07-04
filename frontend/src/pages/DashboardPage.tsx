import {
  Activity,
  AlertTriangle,
  Brain,
  CalendarClock,
  FileText,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { DonutChart, DonutLegend } from '@/components/charts/DonutChart';
import { EvolutionChart } from '@/components/charts/EvolutionChart';
import { Card } from '@/components/ui/Card';
import { DashboardSectionHeader } from '@/components/dashboard/DashboardSectionHeader';
import { RecentActivityPanel } from '@/components/dashboard/RecentActivityPanel';
import { StatCard } from '@/components/ui/StatCard';
import {
  DASHBOARD_STATS,
  PATIENT_EVOLUTION,
  RECENT_ACTIVITIES,
  RISK_SUMMARY,
} from '@/data/mock';
import { AppLayout } from '@/layouts/AppLayout';

export function DashboardPage() {
  const stats = DASHBOARD_STATS;

  return (
    <AppLayout title="Dashboard">
      <section className="mb-5 flex flex-col gap-3 lg:mb-7 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">
            Resumen operativo
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Vista general de pacientes, analisis y actividad reciente de GemelaAI.
          </p>
        </div>

        <span className="inline-flex h-fit items-center gap-2 self-start rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 sm:text-sm">
          <CalendarClock className="h-4 w-4 text-slate-400" />
          Actualizado hace unos minutos
        </span>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Pacientes registrados"
          value={stats.patients.total}
          change={stats.patients.change}
          icon={Users}
        />
        <StatCard
          title="Riesgos detectados"
          value={stats.risks.total}
          change={stats.risks.change}
          icon={AlertTriangle}
          iconColor="text-amber-600"
          iconBg="bg-amber-50"
        />
        <StatCard
          title="Consultas realizadas"
          value={stats.consultations.total}
          change={stats.consultations.change}
          icon={Brain}
          iconColor="text-blue-600"
          iconBg="bg-blue-50"
        />
        <StatCard
          title="Reportes generados"
          value={stats.reports.total}
          change={stats.reports.change}
          icon={FileText}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50"
        />
      </section>

      <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Card padding="lg" className="h-full">
          <DashboardSectionHeader
            title="Riesgos detectados"
            subtitle="Distribucion actual por nivel de riesgo"
            icon={ShieldAlert}
            countLabel={`${stats.risks.total} casos`}
          />
          <DonutChart data={RISK_SUMMARY} />
          <DonutLegend data={RISK_SUMMARY} />
        </Card>

        <Card padding="lg" className="h-full">
          <DashboardSectionHeader
            title="Pacientes registrados"
            subtitle="Evolucion mensual de los ultimos 6 meses"
            icon={Users}
            countLabel={`${stats.patients.total} total`}
          />
          <EvolutionChart data={PATIENT_EVOLUTION} />
        </Card>
      </section>

      <Card className="mt-6" padding="lg">
        <DashboardSectionHeader
          title="Actividad reciente"
          subtitle="Ultimas acciones relevantes en el sistema"
          icon={Activity}
          countLabel={`${RECENT_ACTIVITIES.length} eventos`}
        />
        <RecentActivityPanel activities={RECENT_ACTIVITIES} />
      </Card>
    </AppLayout>
  );
}
