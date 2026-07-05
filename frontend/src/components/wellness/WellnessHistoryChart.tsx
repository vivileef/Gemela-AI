import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '@/hooks/useI18n';
import type { WellnessLog } from '@/types';

interface WellnessHistoryChartProps {
  logs: WellnessLog[];
}

function formatChartDate(value: string): string {
  const date = new Date(`${value}T12:00:00`);
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function WellnessHistoryChart({ logs }: WellnessHistoryChartProps) {
  const { t } = useI18n();

  const data = logs.map((log) => ({
    date: log.recordedAt,
    label: formatChartDate(log.recordedAt),
    sleepHours: log.sleepHours,
    wellbeingScore: log.wellbeingScore,
    stressLevel: log.stressLevel ?? undefined,
  }));

  if (!data.length) {
    return null;
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis
          dataKey="label"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
        />
        <YAxis
          yAxisId="left"
          domain={[0, 12]}
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          domain={[1, 10]}
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
        />
        <Tooltip
          contentStyle={{
            borderRadius: '8px',
            border: '1px solid var(--border)',
            background: 'var(--surface)',
            fontSize: '13px',
          }}
        />
        <Legend />
        <Line
          yAxisId="left"
          type="monotone"
          dataKey="sleepHours"
          name={t('wellness.history.chart.sleep')}
          stroke="#10B981"
          strokeWidth={2}
          dot={{ fill: '#10B981', strokeWidth: 0, r: 3 }}
          activeDot={{ r: 5 }}
        />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="wellbeingScore"
          name={t('wellness.history.chart.wellbeing')}
          stroke="#3B82F6"
          strokeWidth={2}
          dot={{ fill: '#3B82F6', strokeWidth: 0, r: 3 }}
          activeDot={{ r: 5 }}
        />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="stressLevel"
          name={t('wellness.history.chart.stress')}
          stroke="#F59E0B"
          strokeWidth={2}
          dot={{ fill: '#F59E0B', strokeWidth: 0, r: 3 }}
          connectNulls
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
