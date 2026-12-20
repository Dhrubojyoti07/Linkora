import { cn } from '@/lib/utils';

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse rounded-lg bg-[#E2E8F0]/70 dark:bg-[#1E293B]', className)}
      {...props}
    />
  );
}
