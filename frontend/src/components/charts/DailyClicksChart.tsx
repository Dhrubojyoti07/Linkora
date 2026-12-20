import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartCardShell } from './ChartCardShell';
import { useTheme } from '@/context/ThemeContext';
import { formatChartDate, formatNumber } from '@/lib/utils';
import type { ClickTimePoint } from '@/types';

interface DailyClicksChartProps {
  data: ClickTimePoint[];
  isLoading: boolean;
  error?: string | null;
  onRetry?: () => void;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value?: number }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 shadow-lg dark:border-[#1E293B] dark:bg-[#11151D]">
      <p className="text-xs font-semibold text-[#0B0D12] dark:text-slate-100">
        {label ? formatChartDate(label) : ''}
      </p>
      <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
        Daily clicks:{' '}
        <span className="font-mono font-semibold text-[#2563EB]">
          {formatNumber(payload[0]?.value ?? 0)}
        </span>
      </p>
    </div>
  );
}

export function DailyClicksChart({
  data,
  isLoading,
  error,
  onRetry,
}: DailyClicksChartProps) {
  const { isDark } = useTheme();
  const hasClicks = data.some((d) => d.clicks > 0);
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';
  const cursorColor = isDark ? 'rgba(255,255,255,0.04)' : '#F1F5F9';

  return (
    <ChartCardShell
      title="Daily Clicks"
      description="Day-by-day click volume distribution"
      isLoading={isLoading}
      error={error}
      isEmpty={!hasClicks}
      onRetry={onRetry}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatChartDate}
            tick={{ fontSize: 11, fill: tickColor }}
            axisLine={false}
            tickLine={false}
            minTickGap={24}
          />
          <YAxis
            width={36}
            allowDecimals={false}
            tick={{ fontSize: 11, fill: tickColor }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: cursorColor }} />
          <Bar
            dataKey="clicks"
            fill="#2563EB"
            radius={[6, 6, 0, 0]}
            maxBarSize={32}
            animationDuration={550}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCardShell>
  );
}
