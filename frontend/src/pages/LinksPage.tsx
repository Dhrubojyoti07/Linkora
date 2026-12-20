import { useCallback, useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Search01Icon,
} from '@hugeicons/core-free-icons';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ShortenUrlForm } from '@/components/links/ShortenUrlForm';
import { LinksTable } from '@/components/links/LinksTable';
import { QrCodeModal } from '@/components/links/QrCodeModal';
import { EditLinkModal } from '@/components/links/EditLinkModal';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { linksApi } from '@/services/api';
import type { PaginationInfo, ShortLink } from '@/types';

type StatusFilter = 'all' | 'active' | 'paused' | 'expired' | 'disabled';
type SortField = 'createdAt' | 'clickCount' | 'lastClickedAt' | 'title';

export function LinksPage() {
  const [links, setLinks] = useState<ShortLink[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortField>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const [qrLink, setQrLink] = useState<ShortLink | null>(null);
  const [editLink, setEditLink] = useState<ShortLink | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchLinks = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await linksApi.list({
        page,
        limit: 10,
        search: debouncedSearch,
        status,
        sortBy,
        sortOrder,
      });
      setLinks(res.items);
      setPagination(res.pagination);
    } finally {
      setIsLoading(false);
    }
  }, [page, debouncedSearch, status, sortBy, sortOrder]);

  useEffect(() => {
    fetchLinks();
  }, [fetchLinks]);

  const handleTogglePause = async (link: ShortLink) => {
    const nextStatus = link.status === 'paused' ? 'active' : 'paused';
    const res = await linksApi.update(link.id, { status: nextStatus });
    setLinks((prev) => prev.map((l) => (l.id === link.id ? res.link : l)));
  };

  const handleDelete = async (link: ShortLink) => {
    await linksApi.remove(link.id);
    fetchLinks();
  };

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold text-[#0B0D12] dark:text-slate-100 sm:text-3xl">
          Links
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
          Create, search, sort, pause, and organize every shortened link in your workspace.
        </p>
      </div>

      <div className="mb-6">
        <ShortenUrlForm
          onCreated={() => {
            setPage(1);
            fetchLinks();
          }}
          onOpenQr={(link) => setQrLink(link)}
        />
      </div>

      <Card>
        <CardContent className="p-5">
          {/* Toolbar */}
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[#64748B]">
                <HugeiconsIcon icon={Search01Icon} size={16} />
              </div>
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by alias, title, or destination URL..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter by status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as StatusFilter);
                  setPage(1);
                }}
                className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#0B0D12] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#0B0D12] dark:text-slate-100"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="expired">Expired</option>
                <option value="disabled">Disabled</option>
              </select>

              <select
                aria-label="Sort links"
                value={`${sortBy}:${sortOrder}`}
                onChange={(e) => {
                  const [field, order] = e.target.value.split(':');
                  setSortBy(field as SortField);
                  setSortOrder(order as 'asc' | 'desc');
                  setPage(1);
                }}
                className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#0B0D12] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#0B0D12] dark:text-slate-100"
              >
                <option value="createdAt:desc">Newest first</option>
                <option value="createdAt:asc">Oldest first</option>
                <option value="clickCount:desc">Most clicks</option>
                <option value="lastClickedAt:desc">Recently clicked</option>
                <option value="title:asc">Title (A–Z)</option>
              </select>
            </div>
          </div>

          <LinksTable
            links={links}
            isLoading={isLoading}
            onOpenQr={(link) => setQrLink(link)}
            onEdit={(link) => setEditLink(link)}
            onTogglePause={handleTogglePause}
            onDelete={handleDelete}
            emptyTitle={debouncedSearch || status !== 'all' ? 'No matching links' : undefined}
            emptyDescription={
              debouncedSearch || status !== 'all'
                ? 'Try adjusting your search query or status filter.'
                : undefined
            }
          />

          {/* Pagination */}
          {pagination.total > 0 ? (
            <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4 text-xs text-[#64748B] dark:border-[#1E293B] dark:text-slate-400 sm:flex-row">
              <p>
                Showing page{' '}
                <span className="font-semibold text-[#0B0D12] dark:text-slate-100">
                  {pagination.page}
                </span>{' '}
                of{' '}
                <span className="font-semibold text-[#0B0D12] dark:text-slate-100">
                  {pagination.totalPages}
                </span>{' '}
                ({pagination.total} total links)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <HugeiconsIcon icon={ArrowLeft01Icon} size={14} />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                >
                  Next
                  <HugeiconsIcon icon={ArrowRight01Icon} size={14} />
                </Button>
              </div>
            </div>
          ) : null}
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
        onUpdated={(updated) =>
          setLinks((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
        }
      />
    </DashboardLayout>
  );
}
