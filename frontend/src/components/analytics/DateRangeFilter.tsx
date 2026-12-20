import { HugeiconsIcon } from '@hugeicons/react';
import { Calendar03Icon } from '@hugeicons/core-free-icons';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { AnalyticsRangePreset } from '@/types';

interface DateRangeFilterProps {
  range: AnalyticsRangePreset;
  startDate: string;
  endDate: string;
  onRangeChange: (range: AnalyticsRangePreset) => void;
  onStartDateChange: (val: string) => void;
  onEndDateChange: (val: string) => void;
}

const PRESETS: Array<{ value: AnalyticsRangePreset; label: string }> = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'custom', label: 'Custom range' },
];

export function DateRangeFilter({
  range,
  startDate,
  endDate,
  onRangeChange,
  onStartDateChange,
  onEndDateChange,
}: DateRangeFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center rounded-xl border border-[#E2E8F0] bg-white p-1 shadow-xs dark:border-[#1E293B] dark:bg-[#11151D]">
        {PRESETS.map((preset) => {
          const active = range === preset.value;
          return (
            <button
              key={preset.value}
              type="button"
              onClick={() => onRangeChange(preset.value)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition-all',
                active
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0B0D12] dark:text-slate-400 dark:hover:text-slate-100'
              )}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {range === 'custom' ? (
        <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1 shadow-xs dark:border-[#1E293B] dark:bg-[#11151D]">
          <HugeiconsIcon icon={Calendar03Icon} size={14} className="text-[#64748B] dark:text-slate-400" />
          <Input
            type="date"
            aria-label="Start date"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
            className="h-8 w-auto border-0 px-1 text-xs focus-visible:ring-0"
          />
          <span className="text-xs text-[#64748B] dark:text-slate-400">to</span>
          <Input
            type="date"
            aria-label="End date"
            value={endDate}
            onChange={(e) => onEndDateChange(e.target.value)}
            className="h-8 w-auto border-0 px-1 text-xs focus-visible:ring-0"
          />
        </div>
      ) : null}
    </div>
  );
}
