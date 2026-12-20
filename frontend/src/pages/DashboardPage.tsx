import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Activity01Icon,
  ArrowRight01Icon,
  Link01Icon,
  MouseLeftClick01Icon,
  UserIcon,
} from '@hugeicons/core-free-icons';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ShortenUrlForm } from '@/components/links/ShortenUrlForm';
import { LinksTable } from '@/components/links/LinksTable';
import { QrCodeModal } from '@/components/links/QrCodeModal';
import { EditLinkModal } from '@/components/links/EditLinkModal';
import { ClicksOverTimeChart } from '@/components/charts/ClicksOverTimeChart';
import { DeviceAnalyticsChart } from '@/components/charts/DeviceAnalyticsChart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';
import { analyticsApi, linksApi, publicApi } from '@/services/api';
import { formatNumber } from '@/lib/utils';
import type { AnalyticsOverview, ServiceHealth, ShortLink } from '@/types';

export function DashboardPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  const [recentLinks, setRecentLinks] = useState<ShortLink[]>([]);
  const [linksLoading, setLinksLoading] = useState(true);

  const [health, setHealth] = useState<ServiceHealth | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);

  const [qrLink, setQrLink] = useState<ShortLink | null>(null);
  const [editLink, setEditLink] = useState<ShortLink | null>(null);

  const loadDashboardData = useCallback(async () => {
    setAnalyticsLoading(true);
    setLinksLoading(true);
    setHealthLoading(true);
    setAnalyticsError(null);

    const [analyticsRes, linksRes, healthRes] = await Promise.allSettled([
      analyticsApi.overview({ range: '30d' }),
      linksApi.list({ page: 1, limit: 6, sortBy: 'createdAt', sortOrder: 'desc' }),
      publicApi.getHealth(),
    ]);

    if (analyticsRes.status === 'fulfilled') {
      setAnalytics(analyticsRes.value.analytics);
    } else {
      setAnalyticsError('Failed to load analytics overview');
    }
    setAnalyticsLoading(false);

    if (linksRes.status === 'fulfilled') {
      setRecentLinks(linksRes.value.items);
    }
    setLinksLoading(false);

    if (healthRes.status === 'fulfilled') {
      setHealth(healthRes.value);
    } else {
      setHealth(null);
    }
    setHealthLoading(false);
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleCreated = (newLink: ShortLink) => {
    setRecentLinks((prev) => [newLink, ...prev].slice(0, 6));
    loadDashboardData();
  };

  const handleUpdated = (updated: ShortLink) => {
    setRecentLinks((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  };

  const handleTogglePause = async (link: ShortLink) => {
    const nextStatus = link.status === 'paused' ? 'active' : 'paused';
    const res = await linksApi.update(link.id, { status: nextStatus });
    handleUpdated(res.link);
    loadDashboardData();
  };

  const handleDelete = async (link: ShortLink) => {
    await linksApi.remove(link.id);
    setRecentLinks((prev) => prev.filter((l) => l.id !== link.id));
    loadDashboardData();
  };

  const firstName = user?.name?.split(' ')[0] || 'there';

  const kpis = [
    {
      label: 'Total Clicks',
      value: analytics ? formatNumber(analytics.summary.totalClicks) : '0',
      subtext: analytics
        ? `${formatNumber(analytics.summary.clicksInRange)} in last 30 days`
        : 'All-time tracked redirects',
      icon: MouseLeftClick01Icon,
      accentBg: 'bg-[#EFF6FF]',
      accentText: 'text-[#2563EB]',
    },
    {
      label: 'Active Links',
      value: analytics ? formatNumber(analytics.summary.activeLinks) : '0',
      subtext: analytics
        ? `${formatNumber(analytics.summary.totalLinks)} total links created`
        : 'Currently live short URLs',
      icon: Link01Icon,
      accentBg: 'bg-[#14B8A6]/10',
      accentText: 'text-[#0F766E]',
    },
    {
      label: 'Unique Visitors',
      value: analytics ? formatNumber(analytics.summary.uniqueVisitors) : '0',
      subtext: 'Distinct visitor fingerprints (30d)',
      icon: UserIcon,
      accentBg: 'bg-[#EFF6FF]',
      accentText: 'text-[#2563EB]',
    },
    {
      label: 'Service Health',
      value: healthLoading
        ? '...'
        : health?.status === 'ok'
          ? 'Operational'
          : 'Degraded',
      subtext: health?.dbConnected
        ? `Atlas (${health.database}) · ${health.dbLatencyMs ?? 0}ms ping`
        : 'API health check unavailable',
      icon: Activity01Icon,
      accentBg: health?.status === 'ok' ? 'bg-[#14B8A6]/10' : 'bg-amber-50',
      accentText: health?.status === 'ok' ? 'text-[#0F766E]' : 'text-amber-700',
    },
  ];

  return (
    <DashboardLayout>
      {/* Welcome header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0B0D12] dark:text-slate-100 sm:text-3xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Monitor link performance, manage short URLs, and inspect real-time visitor insights.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="outline" asChild>
            <RouterLink to="/analytics">
              Full Analytics
              <HugeiconsIcon icon={ArrowRight01Icon} size={15} />
            </RouterLink>
          </Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi, idx) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: idx * 0.05 }}
          >
            <Card className="transition-shadow duration-200 hover:shadow-card-hover">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    {kpi.label}
                  </span>
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.accentBg} ${kpi.accentText}`}
                  >
                    <HugeiconsIcon icon={kpi.icon} size={18} />
                  </div>
                </div>
                {analyticsLoading && kpi.label !== 'Service Health' ? (
                  <Skeleton className="mt-3 h-8 w-24" />
                ) : (
                  <p className="mt-2 font-heading text-2xl font-bold text-[#0B0D12] dark:text-slate-100">
                    {kpi.value}
                  </p>
                )}
                <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">{kpi.subtext}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* URL Shortener Form */}
      <div className="mb-6">
        <ShortenUrlForm onCreated={handleCreated} onOpenQr={(link) => setQrLink(link)} />
      </div>

      {/* Analytics Overview */}
      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ClicksOverTimeChart
            data={analytics?.clicksOverTime || []}
            isLoading={analyticsLoading}
            error={analyticsError}
            onRetry={loadDashboardData}
          />
        </div>
        <div>
          <DeviceAnalyticsChart
            data={analytics?.deviceAnalytics || []}
            isLoading={analyticsLoading}
            error={analyticsError}
            onRetry={loadDashboardData}
          />
        </div>
      </div>

      {/* Recent Links */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <div>
            <CardTitle>Recent Links</CardTitle>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
              Your latest shortened URLs and their live click totals
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild className="text-xs text-[#2563EB]">
            <RouterLink to="/links">
              View all links
              <HugeiconsIcon icon={ArrowRight01Icon} size={14} />
            </RouterLink>
          </Button>
        </CardHeader>
        <CardContent>
          <LinksTable
            links={recentLinks}
            isLoading={linksLoading}
            onOpenQr={(link) => setQrLink(link)}
            onEdit={(link) => setEditLink(link)}
            onTogglePause={handleTogglePause}
            onDelete={handleDelete}
          />
        </CardContent>
      </Card>

      <QrCodeModal
        link={qrLink}
        open={Boolean(qrLink)}
        onOpenChange={(open) => !open && setQrLink(null)}
      />
      <EditLinkModal
        link={editLink}
        open={Boolean(editLink)}
        onOpenChange={(open) => !open && setEditLink(null)}
        onUpdated={handleUpdated}
      />
    </DashboardLayout>
  );
}
