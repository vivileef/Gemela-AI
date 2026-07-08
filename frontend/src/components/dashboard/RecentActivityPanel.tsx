import { Activity } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { statusToBadgeVariant, statusToLabel } from '@/lib/badge-status';
import { DashboardEmptyState } from '@/components/dashboard/DashboardEmptyState';
import { useI18n } from '@/hooks/useI18n';
import { formatDate } from '@/lib/utils';
import type { RecentActivity } from '@/types';

interface RecentActivityPanelProps {
  activities: RecentActivity[];
}

export function RecentActivityPanel({ activities }: RecentActivityPanelProps) {
  const { t, language } = useI18n();

  if (activities.length === 0) {
    return (
      <DashboardEmptyState
        title={t('dashboard.noActivityClinical')}
        description={t('dashboard.noActivityClinicalDesc')}
        icon={Activity}
      />
    );
  }

  return (
    <>
      <div className="space-y-3 md:hidden">
        {activities.map((activity) => (
          <article key={activity.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[var(--text)]">{activity.patientName}</p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">{activity.activity}</p>
              </div>
              <Badge variant={statusToBadgeVariant(activity.status)}>
                {statusToLabel(activity.status, language)}
              </Badge>
            </div>
            <p className="mt-3 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
              {formatDate(activity.date)}
            </p>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] text-left">
              <th className="pb-3 pr-4 font-medium text-[var(--text-muted)]">{t('activity.patient')}</th>
              <th className="pb-3 pr-4 font-medium text-[var(--text-muted)]">{t('activity.activity')}</th>
              <th className="pb-3 pr-4 font-medium text-[var(--text-muted)]">{t('activity.date')}</th>
              <th className="pb-3 font-medium text-[var(--text-muted)]">{t('activity.status')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {activities.map((activity) => (
              <tr key={activity.id} className="group hover:bg-[var(--surface-muted)]">
                <td className="py-3.5 pr-4 font-medium text-[var(--text)]">{activity.patientName}</td>
                <td className="py-3.5 pr-4 text-[var(--text-muted)]">{activity.activity}</td>
                <td className="py-3.5 pr-4 text-[var(--text-muted)]">{formatDate(activity.date)}</td>
                <td className="py-3.5">
                  <Badge variant={statusToBadgeVariant(activity.status)}>
                    {statusToLabel(activity.status, language)}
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
