import {
  AlertTriangle,
  Brain,
  FileText,
  Users,
} from 'lucide-react';
import { DonutChart, DonutLegend } from '@/components/charts/DonutChart';
import { EvolutionChart } from '@/components/charts/EvolutionChart';
import { Badge, statusToBadgeVariant, statusToLabel } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import {
  DASHBOARD_STATS,
  PATIENT_EVOLUTION,
  RECENT_ACTIVITIES,
  RISK_SUMMARY,
} from '@/data/mock';
import { AppLayout } from '@/layouts/AppLayout';
import { formatDate } from '@/lib/utils';

export function DashboardPage() {
  const stats = DASHBOARD_STATS;

  return (
    <AppLayout title="Dashboard">
      {/* Tarjetas de resumen */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Pacientes"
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
          title="Consultas IA"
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
      </div>

      {/* Gráficos */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Resumen de riesgos" subtitle="Distribución por nivel" />
          <DonutChart data={RISK_SUMMARY} />
          <DonutLegend data={RISK_SUMMARY} />
        </Card>

        <Card>
          <CardHeader
            title="Evolución de pacientes"
            subtitle="Últimos 6 meses"
          />
          <EvolutionChart data={PATIENT_EVOLUTION} />
        </Card>
      </div>

      {/* Actividad reciente */}
      <Card className="mt-6" padding="lg">
        <CardHeader title="Actividad reciente" subtitle="Últimas acciones en el sistema" />

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left">
                <th className="pb-3 pr-4 font-medium text-slate-500">Paciente</th>
                <th className="pb-3 pr-4 font-medium text-slate-500">Actividad</th>
                <th className="pb-3 pr-4 font-medium text-slate-500">Fecha</th>
                <th className="pb-3 font-medium text-slate-500">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {RECENT_ACTIVITIES.map((activity) => (
                <tr key={activity.id} className="group hover:bg-slate-50/50">
                  <td className="py-3.5 pr-4 font-medium text-slate-900">
                    {activity.patientName}
                  </td>
                  <td className="py-3.5 pr-4 text-slate-600">{activity.activity}</td>
                  <td className="py-3.5 pr-4 text-slate-500">
                    {formatDate(activity.date)}
                  </td>
                  <td className="py-3.5">
                    <Badge variant={statusToBadgeVariant(activity.status)}>
                      {statusToLabel(activity.status)}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </AppLayout>
  );
}
