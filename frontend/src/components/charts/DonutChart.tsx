import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import type { RiskSummaryItem } from '@/types';

interface DonutChartProps {
  data: RiskSummaryItem[];
}

export function DonutChart({ data }: DonutChartProps) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={85}
          paddingAngle={3}
          dataKey="value"
        >
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: number) => [`${value}%`, '']}
          contentStyle={{
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            fontSize: '13px',
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function DonutLegend({ data }: DonutChartProps) {
  return (
    <div className="mt-2 flex flex-wrap justify-center gap-4">
      {data.map((item) => (
        <div key={item.name} className="flex items-center gap-2 text-sm">
          <span
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: item.color }}
          />
          <span className="text-[var(--text-muted)]">
            {item.name}{' '}
            <span className="font-semibold text-[var(--text)]">{item.value}%</span>
          </span>
        </div>
      ))}
    </div>
  );
}
