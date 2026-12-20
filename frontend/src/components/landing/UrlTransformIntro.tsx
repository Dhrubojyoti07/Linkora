import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowRight01Icon,
  Copy01Icon,
  Link01Icon,
  Tick01Icon,
} from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';

type IntroPhase =
  | 'panel-enter'
  | 'url-fade-in'
  | 'button-reveal'
  | 'button-press'
  | 'transforming'
  | 'short-reveal'
  | 'copy-action'
  | 'hold'
  | 'exit';

interface UrlTransformIntroProps {
  onComplete: () => void;
}

const LONG_URL =
  'https://acme.io/campaigns/q4-enterprise-launch?utm_source=newsletter&utm_medium=email&ref=partner_2026';
const SHORT_URL = 'https://linkora.app/q4-launch';

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function UrlTransformIntro({ onComplete }: UrlTransformIntroProps) {
  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<IntroPhase>('panel-enter');

  useEffect(() => {
    if (prefersReducedMotion) {
      onComplete();
      return;
    }

    const timers: Array<ReturnType<typeof setTimeout>> = [
      setTimeout(() => setPhase('url-fade-in'), 450),
      setTimeout(() => setPhase('button-reveal'), 1350),
      setTimeout(() => setPhase('button-press'), 2200),
      setTimeout(() => setPhase('transforming'), 2750),
      setTimeout(() => setPhase('short-reveal'), 3750),
      setTimeout(() => setPhase('copy-action'), 4900),
      setTimeout(() => setPhase('hold'), 5450),
      setTimeout(() => setPhase('exit'), 6850),
      setTimeout(() => onComplete(), 7500),
    ];

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [prefersReducedMotion, onComplete]);

  if (prefersReducedMotion) {
    return null;
  }

  const showLongUrl = phase !== 'panel-enter';
  const showShortenBtn =
    phase === 'button-reveal' ||
    phase === 'button-press' ||
    phase === 'transforming' ||
    phase === 'short-reveal' ||
    phase === 'copy-action' ||
    phase === 'hold' ||
    phase === 'exit';
  const isPressingShorten = phase === 'button-press';
  const isTransforming = phase === 'transforming';
  const showShortResult =
    phase === 'short-reveal' ||
    phase === 'copy-action' ||
    phase === 'hold' ||
    phase === 'exit';
  const isCopied =
    phase === 'copy-action' || phase === 'hold' || phase === 'exit';
  const isExiting = phase === 'exit';

  return (
    <div
      role="region"
      aria-label="Linkora URL shortening introduction"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#F8FAFC] px-4"
    >
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={
          isExiting
            ? { opacity: 0, y: -28, scale: 0.95 }
            : { opacity: 1, y: 0, scale: 1 }
        }
        transition={{ duration: isExiting ? 0.55 : 0.45, ease: EASE_OUT_EXPO }}
        className="w-full max-w-xl"
      >
        {/* Centered browser-style frame */}
        <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-card-hover">
          {/* Browser chrome bar */}
          <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-[#E2E8F0]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#E2E8F0]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#E2E8F0]" />
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1">
              <HugeiconsIcon icon={Link01Icon} size={13} className="text-[#2563EB]" />
              <span className="font-mono text-[11px] font-medium text-[#64748B]">
                linkora.app
              </span>
            </div>

            <button
              type="button"
              onClick={onComplete}
              className="text-xs font-medium text-[#64748B] transition-colors hover:text-[#0B0D12]"
            >
              Skip
            </button>
          </div>

          {/* Browser body */}
          <div className="p-6 sm:p-8">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                  <HugeiconsIcon icon={Link01Icon} size={16} color="#FFFFFF" />
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-[#0B0D12]">Linkora</p>
                  <p className="text-[11px] text-[#64748B]">Instant URL Shortener</p>
                </div>
              </div>
              <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#64748B]">
                {showShortResult
                  ? 'Ready to share'
                  : isTransforming
                    ? 'Shortening...'
                    : 'Paste long URL'}
              </span>
            </div>

            {/* Input + Shorten button row */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex h-11 flex-1 items-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5">
                <AnimatePresence mode="wait">
                  {showLongUrl ? (
                    <motion.span
                      key="long-url"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{
                        opacity: isTransforming ? 0.45 : 1,
                        y: 0,
                      }}
                      transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
                      className="truncate font-mono text-xs text-[#0B0D12]"
                    >
                      {LONG_URL}
                    </motion.span>
                  ) : (
                    <span className="font-mono text-xs text-[#94A3B8]">
                      https://...
                    </span>
                  )}
                </AnimatePresence>
              </div>

              <motion.div
                initial={{ opacity: 0, x: 8 }}
                animate={{
                  opacity: showShortenBtn ? 1 : 0,
                  x: showShortenBtn ? 0 : 8,
                  scale: isPressingShorten ? 0.95 : 1,
                }}
                transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              >
                <Button
                  type="button"
                  tabIndex={-1}
                  className="h-11 w-full px-5 sm:w-auto"
                >
                  {isTransforming ? 'Shortening...' : 'Shorten URL'}
                  {!isTransforming ? (
                    <HugeiconsIcon icon={ArrowRight01Icon} size={15} />
                  ) : null}
                </Button>
              </motion.div>
            </div>

            {/* Subtle transformation progress bar */}
            <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
              <motion.div
                initial={{ width: '0%' }}
                animate={{
                  width: showShortResult
                    ? '100%'
                    : isTransforming
                      ? '68%'
                      : isPressingShorten
                        ? '25%'
                        : '0%',
                }}
                transition={{ duration: 0.42, ease: EASE_OUT_EXPO }}
                className={`h-full rounded-full transition-colors duration-300 ${
                  showShortResult ? 'bg-[#14B8A6]' : 'bg-[#2563EB]'
                }`}
              />
            </div>

            {/* Shortened URL reveal card */}
            <div className="mt-4 min-h-[76px]">
              <AnimatePresence>
                {showShortResult ? (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.32, ease: EASE_OUT_EXPO }}
                    className="flex flex-col items-start justify-between gap-3 rounded-xl border border-[#14B8A6]/35 bg-[#14B8A6]/5 px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[#14B8A6]" />
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0F766E]">
                          Shortened Linkora URL
                        </span>
                      </div>
                      <p className="mt-1 truncate font-mono text-sm font-semibold text-[#2563EB]">
                        {SHORT_URL}
                      </p>
                    </div>

                    <motion.div
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{
                        opacity: 1,
                        scale: phase === 'copy-action' ? [1, 0.94, 1] : 1,
                      }}
                      transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                    >
                      <Button
                        type="button"
                        tabIndex={-1}
                        size="sm"
                        variant={isCopied ? 'secondary' : 'outline'}
                        className="min-w-[96px]"
                      >
                        <HugeiconsIcon
                          icon={isCopied ? Tick01Icon : Copy01Icon}
                          size={14}
                        />
                        {isCopied ? 'Copied!' : 'Copy'}
                      </Button>
                    </motion.div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
