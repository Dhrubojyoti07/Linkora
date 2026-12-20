import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors',
  {
    variants: {
      variant: {
        active: 'border-[#14B8A6]/30 bg-[#14B8A6]/10 text-[#0F766E]',
        paused: 'border-amber-300/60 bg-amber-50 text-amber-700',
        expired: 'border-rose-200 bg-rose-50 text-rose-700',
        disabled: 'border-[#E2E8F0] bg-[#F1F5F9] text-[#64748B]',
        blue: 'border-[#2563EB]/25 bg-[#EFF6FF] text-[#2563EB]',
        neutral: 'border-[#E2E8F0] bg-white text-[#64748B]',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
