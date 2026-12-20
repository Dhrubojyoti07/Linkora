import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { ChartCardShell } from './ChartCardShell';
import { formatNumber } from '@/lib/utils';
import type { DevicePoint } from '@/types';

const DEVICE_COLOR_MAP: Record<string, string> = {
  desktop: '#2563EB',
  mobile: '#14B8A6',
  tablet: '#0EA5E9',
  bot: '#94A3B8',
  other: '#6366F1',
};

interface DeviceAnalyticsChartProps {
  data: DevicePoint[];
  isLoading: boolean;
  error?: string | null;
  onRetry?: () => void;
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: DevicePoint }>;
}) {
  if (!active || !payload || !payload[0]?.payload) return null;
  const item = payload[0].payload;

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 shadow-lg dark:border-[#1E293B] dark:bg-[#11151D]">
      <p className="text-xs font-semibold text-[#0B0D12] dark:text-slate-100">{item.device}</p>
      <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
        <span className="font-mono font-semibold text-[#0B0D12] dark:text-slate-100">
          {formatNumber(item.clicks)}
        </span>{' '}
        clicks ({item.percentage}%)
      </p>
    </div>
  );
}

export function DeviceAnalyticsChart({
  data,
  isLoading,
  error,
  onRetry,
}: DeviceAnalyticsChartProps) {
  return (
    <ChartCardShell
      title="Device Analytics"
      description="Visitor distribution across device categories"
      isLoading={isLoading}
      error={error}
      isEmpty={data.length === 0}
      onRetry={onRetry}
    >
      <div className="flex h-full flex-col justify-between gap-3">
        <div className="h-[172px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
              <Pie
                data={data}
                dataKey="clicks"
                nameKey="device"
                cx="50%"
                cy="50%"
                innerRadius="56%"
                outerRadius="84%"
                paddingAngle={data.length > 1 ? 3 : 0}
                strokeWidth={0}
                animationDuration={550}
              >
                {data.map((entry) => (
                  <Cell
                    key={entry.device}
                    fill={DEVICE_COLOR_MAP[entry.rawDevice] || '#64748B'}
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="max-h-[92px] space-y-2 overflow-y-auto px-1">
          {data.map((entry) => (
            <div key={entry.device} className="flex items-center justify-between gap-3 text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: DEVICE_COLOR_MAP[entry.rawDevice] || '#64748B',
                  }}
                />
                <span className="truncate font-medium text-[#0B0D12] dark:text-slate-200">
                  {entry.device}
                </span>
              </div>
              <div className="shrink-0 whitespace-nowrap font-mono text-[#64748B] dark:text-slate-400">
                {formatNumber(entry.clicks)}{' '}
                <span className="text-[11px] text-[#94A3B8] dark:text-slate-500">
                  ({entry.percentage}%)
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ChartCardShell>
  );
}
