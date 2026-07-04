import { Activity } from 'lucide-react';
import { Badge, statusToBadgeVariant, statusToLabel } from '@/components/ui/Badge';
import { DashboardEmptyState } from '@/components/dashboard/DashboardEmptyState';
import type { RecentActivity } from '@/types';
import { formatDate } from '@/lib/utils';

interface RecentActivityPanelProps {
  activities: RecentActivity[];
}

export function RecentActivityPanel({ activities }: RecentActivityPanelProps) {
  if (activities.length === 0) {
    return (
      <DashboardEmptyState
        title="Sin actividad reciente"
        description="Todavia no hay acciones registradas para mostrar en el dashboard."
        icon={Activity}
      />
    );
  }

  return (
    <>
      <div className="space-y-3 md:hidden">
        {activities.map((activity) => (
          <article key={activity.id} className="rounded-2xl border border-slate-100 bg-slate-50/40 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{activity.patientName}</p>
                <p className="mt-1 text-sm text-slate-600">{activity.activity}</p>
              </div>
              <Badge variant={statusToBadgeVariant(activity.status)}>
                {statusToLabel(activity.status)}
              </Badge>
            </div>
            <p className="mt-3 text-xs font-medium uppercase tracking-wide text-slate-400">
              {formatDate(activity.date)}
            </p>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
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
            {activities.map((activity) => (
              <tr key={activity.id} className="group hover:bg-slate-50/70">
                <td className="py-3.5 pr-4 font-medium text-slate-900">{activity.patientName}</td>
                <td className="py-3.5 pr-4 text-slate-600">{activity.activity}</td>
                <td className="py-3.5 pr-4 text-slate-500">{formatDate(activity.date)}</td>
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
    </>
  );
}
