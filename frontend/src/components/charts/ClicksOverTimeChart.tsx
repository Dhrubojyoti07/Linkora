import {
  Area,
  AreaChart,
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

interface ClicksOverTimeChartProps {
  data: ClickTimePoint[];
  isLoading: boolean;
  error?: string | null;
  onRetry?: () => void;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
  }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 shadow-lg dark:border-[#1E293B] dark:bg-[#11151D]">
      <p className="mb-1.5 text-xs font-semibold text-[#0B0D12] dark:text-slate-100">
        {label ? formatChartDate(label) : ''}
      </p>
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-[#64748B] dark:text-slate-400">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-[#0B0D12] dark:text-slate-100">
              {formatNumber(entry.value ?? 0)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ClicksOverTimeChart({
  data,
  isLoading,
  error,
  onRetry,
}: ClicksOverTimeChartProps) {
  const { isDark } = useTheme();
  const hasClicks = data.some((d) => d.clicks > 0);
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  return (
    <ChartCardShell
      title="Clicks Over Time"
      description="Total clicks vs. unique visitors across the selected window"
      isLoading={isLoading}
      error={error}
      isEmpty={!hasClicks}
      onRetry={onRetry}
      rightSlot={
        <div className="hidden items-center gap-3 text-xs text-[#64748B] sm:flex">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
            Clicks
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#14B8A6]" />
            Unique
          </span>
        </div>
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="linkoraClicksGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="linkoraUniqueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.18} />
              <stop offset="95%" stopColor="#14B8A6" stopOpacity={0.0} />
            </linearGradient>
          </defs>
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
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="clicks"
            name="Total Clicks"
            stroke="#2563EB"
            strokeWidth={2.25}
            fillOpacity={1}
            fill="url(#linkoraClicksGradient)"
            animationDuration={500}
          />
          <Area
            type="monotone"
            dataKey="uniqueVisitors"
            name="Unique Visitors"
            stroke="#14B8A6"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#linkoraUniqueGradient)"
            animationDuration={650}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCardShell>
  );
}
