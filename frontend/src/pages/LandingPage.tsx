import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Analytics01Icon,
  ArrowRight01Icon,
  Clock01Icon,
  Copy01Icon,
  Globe02Icon,
  Link01Icon,
  LockIcon,
  QrCodeIcon,
  Shield01Icon,
  Tick01Icon,
} from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { UrlTransformIntro } from '@/components/landing/UrlTransformIntro';
import { useAuth } from '@/context/AuthContext';

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Shorten & Brand',
    description:
      'Convert unwieldy campaign URLs into collision-resistant short codes or custom branded aliases.',
  },
  {
    step: '02',
    title: 'Protect & Share',
    description:
      'Configure expiration schedules, bcrypt-hashed link passwords, and downloadable PNG QR codes.',
  },
  {
    step: '03',
    title: 'Measure Every Click',
    description:
      'Inspect real-time click velocity, unique visitors, referring domains, countries, and devices.',
  },
];

const FEATURES = [
  {
    icon: Link01Icon,
    title: 'Branded Short Links',
    description:
      'Generate collision-resistant short codes or memorable custom aliases with instant pause and status controls.',
  },
  {
    icon: Analytics01Icon,
    title: 'Real-Time Analytics',
    description:
      'Track clicks over time, daily bars, traffic sources, top countries, and device breakdowns via Recharts.',
  },
  {
    icon: LockIcon,
    title: 'Password-Protected Links',
    description:
      'Gate sensitive destinations behind bcrypt-hashed passcodes and a dedicated unlock flow.',
  },
  {
    icon: Clock01Icon,
    title: 'Scheduled Expirations',
    description:
      'Automatically expire time-sensitive campaign links while preserving historical analytics.',
  },
  {
    icon: QrCodeIcon,
    title: 'Instant QR Codes',
    description:
      'Generate high-contrast QR codes for every link and export PNG assets in one click.',
  },
  {
    icon: Shield01Icon,
    title: 'Enterprise Auth & CSRF',
    description:
      'HttpOnly cookies, refresh-token rotation with reuse detection, and strict resource ownership.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [introDone, setIntroDone] = useState(false);

  // Interactive hero preview state (UI preview for testing link formatting)
  const [previewUrl, setPreviewUrl] = useState(
    'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API?utm_source=linkora'
  );
  const [previewAlias, setPreviewAlias] = useState('fetch-guide');
  const [previewCopied, setPreviewCopied] = useState(false);

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
  }, []);

  const sanitizedSlug =
    previewAlias
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 32) || 'q4-launch';
  const previewShortUrl = `https://linkora.app/${sanitizedSlug}`;

  const handleCopyPreview = async () => {
    await navigator.clipboard.writeText(previewShortUrl);
    setPreviewCopied(true);
    setTimeout(() => setPreviewCopied(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0B0D12]">
      <AnimatePresence>
        {!introDone ? <UrlTransformIntro onComplete={handleIntroComplete} /> : null}
      </AnimatePresence>

      {/* Main Landing Page revealed after intro transition */}
      <motion.div
        key={`landing-${introDone ? 'visible' : 'hidden'}`}
        initial={{ opacity: 0, y: 14 }}
        animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
        transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
      >
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB] shadow-xs">
                <HugeiconsIcon icon={Link01Icon} size={18} color="#FFFFFF" />
              </div>
              <span className="font-heading text-lg font-bold tracking-tight text-[#0B0D12]">
                Linkora
              </span>
            </Link>

            <nav
              aria-label="Landing navigation"
              className="hidden items-center gap-7 text-sm font-medium text-[#64748B] md:flex"
            >
              <a href="#workflow" className="transition-colors hover:text-[#0B0D12]">
                Workflow
              </a>
              <a href="#features" className="transition-colors hover:text-[#0B0D12]">
                Features
              </a>
              <a href="#security" className="transition-colors hover:text-[#0B0D12]">
                Security
              </a>
            </nav>

            <div className="flex items-center gap-2.5">
              {user ? (
                <Button asChild>
                  <Link to="/dashboard">
                    Open Dashboard
                    <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button variant="ghost" asChild>
                    <Link to="/login">Sign in</Link>
                  </Button>
                  <Button asChild>
                    <Link to="/signup">
                      Get Started
                      <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </header>

        <main>
          {/* Hero Section */}
          <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
            <div className="mx-auto max-w-3xl text-center">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                transition={{ duration: 0.35, delay: 0.05, ease: EASE_OUT_EXPO }}
                className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3.5 py-1 text-xs font-semibold text-[#0B0D12] shadow-xs"
              >
                <span className="h-2 w-2 rounded-full bg-[#14B8A6]" />
                Modern Link Management & Analytics Platform
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                transition={{ duration: 0.4, delay: 0.1, ease: EASE_OUT_EXPO }}
                className="font-heading text-4xl font-extrabold tracking-tight text-[#0B0D12] sm:text-5xl lg:text-6xl"
              >
                Shorten, secure, and measure{' '}
                <span className="text-[#2563EB]">every click</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                transition={{ duration: 0.4, delay: 0.15, ease: EASE_OUT_EXPO }}
                className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#64748B] sm:text-lg"
              >
                Linkora transforms long destination URLs into reliable, branded short links
                backed by real-time analytics, QR exports, and production-grade security.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                transition={{ duration: 0.4, delay: 0.2, ease: EASE_OUT_EXPO }}
                className="mt-8 flex flex-wrap items-center justify-center gap-3"
              >
                <Button size="lg" asChild className="px-7">
                  <Link to={user ? '/dashboard' : '/signup'}>
                    {user ? 'Go to Dashboard' : 'Start Free Workspace'}
                    <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                  </Link>
                </Button>
                {!user ? (
                  <Button size="lg" variant="outline" asChild>
                    <Link to="/login">Sign in to Account</Link>
                  </Button>
                ) : null}
              </motion.div>
            </div>

            {/* Interactive SaaS Workbench Preview */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
              transition={{ duration: 0.45, delay: 0.26, ease: EASE_OUT_EXPO }}
              className="mx-auto mt-14 max-w-4xl"
            >
              <Card className="overflow-hidden border-[#E2E8F0] shadow-card-hover">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#14B8A6]" />
                    <span className="text-xs font-semibold text-[#0B0D12]">
                      Interactive Link Preview
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#64748B]">
                    Try formatting a custom short link
                  </span>
                </div>

                <CardContent className="p-5 sm:p-6">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="md:col-span-7">
                      <label
                        htmlFor="preview-destination"
                        className="mb-1.5 block text-xs font-medium text-[#64748B]"
                      >
                        Destination URL
                      </label>
                      <Input
                        id="preview-destination"
                        value={previewUrl}
                        onChange={(e) => setPreviewUrl(e.target.value)}
                        className="font-mono text-xs"
                        placeholder="https://example.com/long-destination-path"
                      />
                    </div>
                    <div className="md:col-span-5">
                      <label
                        htmlFor="preview-alias"
                        className="mb-1.5 block text-xs font-medium text-[#64748B]"
                      >
                        Custom Alias
                      </label>
                      <div className="flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pl-3">
                        <span className="font-mono text-xs text-[#64748B]">
                          linkora.app/
                        </span>
                        <Input
                          id="preview-alias"
                          value={previewAlias}
                          onChange={(e) => setPreviewAlias(e.target.value)}
                          className="border-0 bg-transparent pl-0.5 font-mono text-xs focus-visible:ring-0"
                          placeholder="your-alias"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full border border-[#14B8A6]/30 bg-[#14B8A6]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0F766E]">
                          Preview
                        </span>
                        <span className="truncate font-mono text-xs text-[#64748B]">
                          {previewUrl || 'Enter a destination URL above'}
                        </span>
                      </div>
                      <p className="mt-1 truncate font-mono text-sm font-semibold text-[#2563EB]">
                        {previewShortUrl}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleCopyPreview}
                      >
                        <HugeiconsIcon
                          icon={previewCopied ? Tick01Icon : Copy01Icon}
                          size={14}
                        />
                        {previewCopied ? 'Copied!' : 'Copy'}
                      </Button>
                      <Button size="sm" asChild>
                        <Link to={user ? '/dashboard' : '/signup'}>
                          Create Live Link
                          <HugeiconsIcon icon={ArrowRight01Icon} size={14} />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </section>

          {/* 3-Step Workflow Strip */}
          <section id="workflow" className="border-y border-[#E2E8F0] bg-white py-16">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <div className="mb-10 max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                  Workflow
                </p>
                <h2 className="mt-2 font-heading text-2xl font-bold text-[#0B0D12] sm:text-3xl">
                  From long URL to measurable insight
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {WORKFLOW_STEPS.map((item, idx) => (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.3, delay: idx * 0.06, ease: EASE_OUT_EXPO }}
                    className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6"
                  >
                    <span className="inline-flex rounded-lg bg-[#EFF6FF] px-2.5 py-1 font-mono text-xs font-semibold text-[#2563EB]">
                      {item.step}
                    </span>
                    <h3 className="mt-4 font-heading text-base font-semibold text-[#0B0D12]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
                      {item.description}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* Feature Grid */}
          <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                  Capabilities
                </p>
                <h2 className="mt-2 font-heading text-2xl font-bold text-[#0B0D12] sm:text-3xl">
                  Everything needed for modern link operations
                </h2>
              </div>
              <p className="max-w-sm text-sm text-[#64748B]">
                Clean defaults for teams, creators, and developers who care about reliability.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature, index) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.28, delay: 0.05 * index, ease: EASE_OUT_EXPO }}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-card transition-shadow duration-200 hover:shadow-card-hover"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <HugeiconsIcon icon={feature.icon} size={20} />
                  </div>
                  <h3 className="mt-4 font-heading text-base font-semibold text-[#0B0D12]">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
                    {feature.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Security & Bottom CTA Band */}
          <section id="security" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
            <div className="flex flex-col justify-between gap-8 rounded-2xl border border-[#0B0D12] bg-[#0B0D12] p-8 text-white sm:p-10 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-[#14B8A6]">
                  <HugeiconsIcon icon={Globe02Icon} size={14} />
                  Production Security & Database Isolation
                </div>
                <h2 className="mt-4 font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Ready to launch your Linkora workspace?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Backed by strict URL validation, HttpOnly session cookies, CSRF protection,
                  refresh-token rotation, and real-time MongoDB analytics.
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <Button size="lg" asChild className="px-6">
                  <Link to={user ? '/dashboard' : '/signup'}>
                    {user ? 'Open Dashboard' : 'Create Free Account'}
                    <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                  </Link>
                </Button>
                {!user ? (
                  <Button
                    size="lg"
                    variant="outline"
                    asChild
                    className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
                  >
                    <Link to="/login">Sign in</Link>
                  </Button>
                ) : null}
              </div>
            </div>
          </section>
        </main>

        <footer className="border-t border-[#E2E8F0] bg-white py-8">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-[#64748B] sm:flex-row sm:px-6">
            <p>© {new Date().getFullYear()} Linkora. Built for fast, measurable link operations.</p>
            <p className="font-mono">linkora.app</p>
          </div>
        </footer>
      </motion.div>
    </div>
  );
}
