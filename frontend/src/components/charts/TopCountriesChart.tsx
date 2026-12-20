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
import { formatNumber } from '@/lib/utils';
import type { CountryPoint } from '@/types';

interface TopCountriesChartProps {
  data: CountryPoint[];
  isLoading: boolean;
  error?: string | null;
  onRetry?: () => void;
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: CountryPoint }>;
}) {
  if (!active || !payload || !payload[0]?.payload) return null;
  const item = payload[0].payload;

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 shadow-lg dark:border-[#1E293B] dark:bg-[#11151D]">
      <p className="text-xs font-semibold text-[#0B0D12] dark:text-slate-100">
        {item.country} ({item.countryCode})
      </p>
      <div className="mt-1 space-y-0.5 text-xs text-[#64748B] dark:text-slate-400">
        <p>
          Clicks:{' '}
          <span className="font-mono font-semibold text-[#0B0D12] dark:text-slate-100">
            {formatNumber(item.clicks)}
          </span>
        </p>
        <p>
          Unique visitors:{' '}
          <span className="font-mono font-semibold text-[#14B8A6]">
            {formatNumber(item.uniqueVisitors)}
          </span>
        </p>
      </div>
    </div>
  );
}

export function TopCountriesChart({
  data,
  isLoading,
  error,
  onRetry,
}: TopCountriesChartProps) {
  const { isDark } = useTheme();
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const xTickColor = isDark ? '#94A3B8' : '#64748B';
  const yTickColor = isDark ? '#E2E8F0' : '#0B0D12';
  const cursorColor = isDark ? 'rgba(255,255,255,0.04)' : '#F1F5F9';

  return (
    <ChartCardShell
      title="Top Countries"
      description="Geographic breakdown of link clicks"
      isLoading={isLoading}
      error={error}
      isEmpty={data.length === 0}
      onRetry={onRetry}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fontSize: 11, fill: xTickColor }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="country"
            width={96}
            tick={{ fontSize: 11, fill: yTickColor }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: cursorColor }} />
          <Bar
            dataKey="clicks"
            fill="#14B8A6"
            radius={[0, 6, 6, 0]}
            maxBarSize={22}
            animationDuration={550}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCardShell>
  );
}
