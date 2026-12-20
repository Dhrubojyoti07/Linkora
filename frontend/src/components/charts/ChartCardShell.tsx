import React from 'react';
import { motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Analytics01Icon, RefreshIcon } from '@hugeicons/core-free-icons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';

interface ChartCardShellProps {
  title: string;
  description?: string;
  isLoading: boolean;
  error?: string | null;
  isEmpty: boolean;
  emptyMessage?: string;
  onRetry?: () => void;
  rightSlot?: React.ReactNode;
  heightClassName?: string;
  children: React.ReactNode;
}

export function ChartCardShell({
  title,
  description,
  isLoading,
  error,
  isEmpty,
  emptyMessage = 'No click activity recorded in this time window yet.',
  onRetry,
  rightSlot,
  heightClassName = 'h-[280px]',
  children,
}: ChartCardShellProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      <Card className="overflow-hidden transition-shadow duration-200 hover:shadow-card-hover">
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
          <div>
            <CardTitle>{title}</CardTitle>
            {description ? <CardDescription className="mt-0.5">{description}</CardDescription> : null}
          </div>
          {rightSlot}
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className={`flex flex-col justify-end gap-3 ${heightClassName}`}>
              <Skeleton className="h-6 w-1/3" />
              <Skeleton className="h-full w-full" />
            </div>
          ) : error ? (
            <div
              className={`flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-rose-200 bg-rose-50/50 p-6 text-center ${heightClassName}`}
            >
              <p className="text-sm font-medium text-rose-700">{error}</p>
              {onRetry ? (
                <Button variant="outline" size="sm" onClick={onRetry}>
                  <HugeiconsIcon icon={RefreshIcon} size={14} />
                  Retry
                </Button>
              ) : null}
            </div>
          ) : isEmpty ? (
            <div
              className={`flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center dark:border-[#1E293B] dark:bg-[#0B0D12] ${heightClassName}`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#64748B] shadow-sm dark:border-[#1E293B] dark:bg-[#11151D] dark:text-slate-400">
                <HugeiconsIcon icon={Analytics01Icon} size={20} />
              </div>
              <p className="text-sm font-medium text-[#0B0D12] dark:text-slate-100">No data yet</p>
              <p className="max-w-xs text-xs text-[#64748B] dark:text-slate-400">{emptyMessage}</p>
            </div>
          ) : (
            <div className={heightClassName}>{children}</div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
