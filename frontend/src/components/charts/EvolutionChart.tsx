import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PatientEvolutionPoint } from '@/types';

interface EvolutionChartProps {
  data: PatientEvolutionPoint[];
}

export function EvolutionChart({ data }: EvolutionChartProps) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="patientGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.2} />
            <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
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
          formatter={(value: number) => [value, 'Pacientes']}
        />
        <Area
          type="monotone"
          dataKey="patients"
          stroke="#7C3AED"
          strokeWidth={2.5}
          fill="url(#patientGradient)"
          dot={{ fill: '#7C3AED', strokeWidth: 0, r: 4 }}
          activeDot={{ r: 6, fill: '#7C3AED' }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
