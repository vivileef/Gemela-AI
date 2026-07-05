import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TwinEvolutionPoint } from '@/types';

interface HealthScoreChartProps {
  data: TwinEvolutionPoint[];
}

export function HealthScoreChart({ data }: HealthScoreChartProps) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="healthScoreGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
            <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
        <XAxis
          dataKey="month"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 12, fill: '#94a3b8' }}
        />
        <YAxis
          domain={[50, 100]}
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 12, fill: '#94a3b8' }}
        />
        <Tooltip
          contentStyle={{
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            fontSize: '13px',
          }}
          formatter={(value: number) => [`${value}/100`, 'Puntuación']}
        />
        <Area
          type="monotone"
          dataKey="score"
          stroke="#10B981"
          strokeWidth={2.5}
          fill="url(#healthScoreGradient)"
          dot={{ fill: '#10B981', strokeWidth: 0, r: 4 }}
          activeDot={{ r: 6, fill: '#10B981' }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
