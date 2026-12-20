import { motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, Link01Icon, Tick01Icon } from '@hugeicons/core-free-icons';

interface UrlShortenFallbackProps {
  stage: 'transforming' | 'success';
  longUrl: string;
  shortUrl?: string;
}

export function UrlShortenFallback({ stage, longUrl, shortUrl }: UrlShortenFallbackProps) {
  const isSuccess = stage === 'success';

  return (
    <div className="flex min-h-[210px] flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center dark:border-[#1E293B] dark:bg-[#0B0D12]">
      <motion.div
        animate={{
          scale: isSuccess ? [0.95, 1.04, 1] : 1,
        }}
        transition={{ duration: 0.35 }}
        className={`flex h-12 w-12 items-center justify-center rounded-2xl border shadow-xs ${
          isSuccess
            ? 'border-[#14B8A6]/40 bg-[#14B8A6]/15 text-[#0F766E] dark:text-[#14B8A6]'
            : 'border-[#2563EB]/30 bg-[#EFF6FF] text-[#2563EB] dark:bg-[#2563EB]/15'
        }`}
      >
        <HugeiconsIcon icon={isSuccess ? Tick01Icon : Link01Icon} size={22} />
      </motion.div>

      <p className="mt-3 font-heading text-sm font-semibold text-[#0B0D12] dark:text-slate-100">
        {isSuccess ? 'Short link created' : 'Transforming URL...'}
      </p>

      <div className="mt-2 flex max-w-full flex-wrap items-center justify-center gap-2 text-xs">
        <span className="max-w-[210px] truncate rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 font-mono text-[#64748B] dark:border-[#1E293B] dark:bg-[#11151D] dark:text-slate-400">
          {longUrl}
        </span>
        {isSuccess && shortUrl ? (
          <>
            <HugeiconsIcon icon={ArrowRight01Icon} size={14} className="text-[#14B8A6]" />
            <span className="rounded-md border border-[#14B8A6]/40 bg-[#14B8A6]/10 px-2.5 py-1 font-mono font-semibold text-[#2563EB]">
              {shortUrl}
            </span>
          </>
        ) : null}
      </div>
    </div>
  );
}
