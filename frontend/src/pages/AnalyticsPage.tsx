import { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { DateRangeFilter } from '@/components/analytics/DateRangeFilter';
import { ClicksOverTimeChart } from '@/components/charts/ClicksOverTimeChart';
import { DailyClicksChart } from '@/components/charts/DailyClicksChart';
import { TrafficSourcesChart } from '@/components/charts/TrafficSourcesChart';
import { TopCountriesChart } from '@/components/charts/TopCountriesChart';
import { DeviceAnalyticsChart } from '@/components/charts/DeviceAnalyticsChart';
import { Card, CardContent } from '@/components/ui/card';
import { ApiClientError, analyticsApi, linksApi } from '@/services/api';
import { formatNumber } from '@/lib/utils';
import type { AnalyticsOverview, AnalyticsRangePreset, ShortLink } from '@/types';

function defaultDateOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export function AnalyticsPage() {
  const [range, setRange] = useState<AnalyticsRangePreset>('30d');
  const [startDate, setStartDate] = useState<string>(() => defaultDateOffset(14));
  const [endDate, setEndDate] = useState<string>(() => defaultDateOffset(0));
  const [selectedLinkId, setSelectedLinkId] = useState<string>('');
  const [linksList, setLinksList] = useState<ShortLink[]>([]);

  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    linksApi
      .list({ page: 1, limit: 100, sortBy: 'clickCount', sortOrder: 'desc' })
      .then((res) => setLinksList(res.items))
      .catch(() => setLinksList([]));
  }, []);

  const fetchAnalytics = useCallback(async () => {
    if (range === 'custom' && (!startDate || !endDate || startDate > endDate)) {
      setError('Select a valid custom start and end date range');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await analyticsApi.overview({
        range,
        ...(range === 'custom' ? { startDate, endDate } : {}),
        ...(selectedLinkId ? { linkId: selectedLinkId } : {}),
      });
      setAnalytics(res.analytics);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load analytics');
    } finally {
      setIsLoading(false);
    }
  }, [range, startDate, endDate, selectedLinkId]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const summary = analytics?.summary;

  return (
    <DashboardLayout>
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0B0D12] dark:text-slate-100 sm:text-3xl">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Real-time click telemetry, audience geography, referrers, and device insights.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter analytics by link"
            value={selectedLinkId}
            onChange={(e) => setSelectedLinkId(e.target.value)}
            className="h-10 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#0B0D12] shadow-xs focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#11151D] dark:text-slate-100"
          >
            <option value="">All links</option>
            {linksList.map((link) => (
              <option key={link.id} value={link.id}>
                /{link.shortCode} {link.title ? `— ${link.title}` : ''}
              </option>
            ))}
          </select>

          <DateRangeFilter
            range={range}
            startDate={startDate}
            endDate={endDate}
            onRangeChange={setRange}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
          />
        </div>
      </div>

      {/* Summary KPI strip */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#64748B] dark:text-slate-400">Clicks in Window</p>
            <p className="mt-1 font-heading text-2xl font-bold text-[#0B0D12] dark:text-slate-100">
              {summary ? formatNumber(summary.clicksInRange) : '—'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#64748B] dark:text-slate-400">Unique Visitors</p>
            <p className="mt-1 font-heading text-2xl font-bold text-[#14B8A6]">
              {summary ? formatNumber(summary.uniqueVisitors) : '—'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#64748B] dark:text-slate-400">All-Time Clicks</p>
            <p className="mt-1 font-heading text-2xl font-bold text-[#2563EB]">
              {summary ? formatNumber(summary.totalClicks) : '—'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#64748B] dark:text-slate-400">Avg. Clicks / Link</p>
            <p className="mt-1 font-heading text-2xl font-bold text-[#0B0D12] dark:text-slate-100">
              {summary ? summary.avgClicksPerLink : '—'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 5 Recharts visualizations */}
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ClicksOverTimeChart
            data={analytics?.clicksOverTime || []}
            isLoading={isLoading}
            error={error}
            onRetry={fetchAnalytics}
          />
          <DailyClicksChart
            data={analytics?.dailyClicks || []}
            isLoading={isLoading}
            error={error}
            onRetry={fetchAnalytics}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <TrafficSourcesChart
            data={analytics?.trafficSources || []}
            isLoading={isLoading}
            error={error}
            onRetry={fetchAnalytics}
          />
          <TopCountriesChart
            data={analytics?.topCountries || []}
            isLoading={isLoading}
            error={error}
            onRetry={fetchAnalytics}
          />
          <DeviceAnalyticsChart
            data={analytics?.deviceAnalytics || []}
            isLoading={isLoading}
            error={error}
            onRetry={fetchAnalytics}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}
