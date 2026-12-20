import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AnimatePresence, motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  ArrowUpRight01Icon,
  Copy01Icon,
  Link01Icon,
  LockIcon,
  QrCodeIcon,
  Tick01Icon,
} from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { UrlShorten3DOverlay } from '@/components/three/UrlShorten3DOverlay';
import { ApiClientError, linksApi } from '@/services/api';
import type { ShortLink } from '@/types';

const shortenSchema = z.object({
  originalUrl: z
    .string()
    .trim()
    .min(1, 'Paste a destination URL to shorten')
    .url('Enter a valid URL including http:// or https://'),
  customAlias: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || /^[a-zA-Z0-9_-]{3,48}$/.test(val),
      'Alias must be 3–48 letters, numbers, hyphens, or underscores'
    ),
  title: z.string().trim().max(140, 'Max 140 characters').optional(),
  expiresAt: z.string().optional(),
  password: z
    .string()
    .optional()
    .refine((val) => !val || val.length >= 4, 'Password must be at least 4 characters'),
});

type ShortenFormValues = z.infer<typeof shortenSchema>;
type AnimationStage = 'idle' | 'transforming' | 'success';

interface ShortenUrlFormProps {
  onCreated: (link: ShortLink) => void;
  onOpenQr: (link: ShortLink) => void;
}

export function ShortenUrlForm({ onCreated, onOpenQr }: ShortenUrlFormProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [createdLink, setCreatedLink] = useState<ShortLink | null>(null);
  const [copied, setCopied] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const [animStage, setAnimStage] = useState<AnimationStage>('idle');
  const [activeLongUrl, setActiveLongUrl] = useState('');
  const [pendingLink, setPendingLink] = useState<ShortLink | null>(null);

  const isMountedRef = useRef(true);
  const pendingLinkRef = useRef<ShortLink | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ShortenFormValues>({
    resolver: zodResolver(shortenSchema),
    defaultValues: {
      originalUrl: '',
      customAlias: '',
      title: '',
      expiresAt: '',
      password: '',
    },
  });

  const handleSuccessAnimationComplete = useCallback(() => {
    if (!isMountedRef.current) return;
    const completed = pendingLinkRef.current;
    if (completed) {
      setCreatedLink(completed);
      setCopied(false);
      onCreated(completed);
      reset();
    }
    pendingLinkRef.current = null;
    setPendingLink(null);
    setAnimStage('idle');
  }, [onCreated, reset]);

  const onSubmit = async (values: ShortenFormValues) => {
    setServerError(null);
    setCreatedLink(null);
    setActiveLongUrl(values.originalUrl);
    pendingLinkRef.current = null;
    setPendingLink(null);
    setAnimStage('transforming');

    const minIntroMs = new Promise((resolve) => setTimeout(resolve, 3000));

    try {
      const [res] = await Promise.all([
        linksApi.create({
          originalUrl: values.originalUrl,
          customAlias: values.customAlias || null,
          title: values.title || '',
          expiresAt: values.expiresAt ? new Date(values.expiresAt).toISOString() : null,
          password: values.password || null,
        }),
        minIntroMs,
      ]);

      if (!isMountedRef.current) return;

      pendingLinkRef.current = res.link;
      setPendingLink(res.link);
      setAnimStage('success');
    } catch (err) {
      if (!isMountedRef.current) return;
      setAnimStage('idle');
      setServerError(err instanceof ApiClientError ? err.message : 'Unable to shorten URL');
    }
  };

  const handleCopy = async () => {
    if (!createdLink) return;
    await navigator.clipboard.writeText(createdLink.shortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isBusy = isSubmitting || animStage !== 'idle';

  return (
    <Card className="overflow-hidden border-[#E2E8F0] shadow-card dark:border-[#1E293B]">
      <CardContent className="p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-semibold text-[#0B0D12] dark:text-slate-100">
              Create a Short Link
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Shorten any long destination URL with custom aliases, expiration, and password lock.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isBusy}
            onClick={() => setShowAdvanced((prev) => !prev)}
            className="text-xs font-medium text-[#2563EB]"
          >
            <HugeiconsIcon icon={Add01Icon} size={14} />
            {showAdvanced ? 'Hide options' : 'Custom alias & options'}
          </Button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {serverError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
              {serverError}
            </div>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <div className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#64748B] dark:text-slate-400">
                <HugeiconsIcon icon={Link01Icon} size={16} />
              </div>
              <Input
                placeholder="https://example.com/your-very-long-campaign-url"
                aria-label="Destination URL"
                disabled={isBusy}
                className="h-11 pl-10 font-mono text-xs sm:text-sm"
                {...register('originalUrl')}
              />
            </div>
            <Button type="submit" size="lg" disabled={isBusy} className="h-11 shrink-0 px-6">
              {animStage === 'transforming'
                ? 'Shortening...'
                : animStage === 'success'
                  ? 'Created'
                  : 'Shorten URL'}
            </Button>
          </div>
          {errors.originalUrl ? (
            <p className="text-xs text-rose-600">{errors.originalUrl.message}</p>
          ) : null}

          <AnimatePresence initial={false}>
            {showAdvanced && animStage === 'idle' ? (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-[#1E293B] dark:bg-[#0B0D12] sm:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="customAlias">Custom Alias</Label>
                    <Input
                      id="customAlias"
                      placeholder="summer-launch"
                      className="font-mono text-xs"
                      {...register('customAlias')}
                    />
                    {errors.customAlias ? (
                      <p className="text-[11px] text-rose-600">{errors.customAlias.message}</p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="title">Label / Title</Label>
                    <Input id="title" placeholder="Product Hunt Launch" {...register('title')} />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="expiresAt">Expires At</Label>
                    <Input id="expiresAt" type="datetime-local" {...register('expiresAt')} />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="password">Link Password</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type="password"
                        placeholder="Optional (4+ chars)"
                        className="pr-8"
                        {...register('password')}
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[#94A3B8]">
                        <HugeiconsIcon icon={LockIcon} size={14} />
                      </span>
                    </div>
                    {errors.password ? (
                      <p className="text-[11px] text-rose-600">{errors.password.message}</p>
                    ) : null}
                  </div>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </form>

        {/* Interactive 3D URL Shortening Scene (only active during Shorten URL lifecycle) */}
        <AnimatePresence>
          {animStage !== 'idle' ? (
            <UrlShorten3DOverlay
              stage={animStage}
              longUrl={activeLongUrl}
              shortUrl={pendingLink?.shortUrl}
              onSuccessAnimationComplete={handleSuccessAnimationComplete}
            />
          ) : null}
        </AnimatePresence>

        {/* Completed Short URL Result */}
        <AnimatePresence>
          {createdLink && animStage === 'idle' ? (
            <motion.div
              key={createdLink.id}
              initial={{ opacity: 0, y: 8, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-[#14B8A6]/30 bg-[#14B8A6]/5 p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#14B8A6]">
                  Short link ready
                </p>
                <a
                  href={createdLink.shortUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[#2563EB] hover:underline"
                >
                  {createdLink.shortUrl}
                  <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} />
                </a>
                <p className="mt-0.5 truncate text-xs text-[#64748B] dark:text-slate-400">
                  {createdLink.originalUrl}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
                  <HugeiconsIcon icon={copied ? Tick01Icon : Copy01Icon} size={14} />
                  {copied ? 'Copied!' : 'Copy'}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onOpenQr(createdLink)}
                >
                  <HugeiconsIcon icon={QrCodeIcon} size={14} />
                  QR Code
                </Button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
