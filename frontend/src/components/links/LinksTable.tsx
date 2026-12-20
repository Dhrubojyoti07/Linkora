import { useState } from 'react';
import { motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowUpRight01Icon,
  Copy01Icon,
  Delete02Icon,
  Edit02Icon,
  Link01Icon,
  LockIcon,
  PauseIcon,
  PlayIcon,
  QrCodeIcon,
  Tick01Icon,
} from '@hugeicons/core-free-icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, formatNumber, truncateUrl } from '@/lib/utils';
import type { ShortLink } from '@/types';

interface LinksTableProps {
  links: ShortLink[];
  isLoading: boolean;
  onCopy?: (link: ShortLink) => void;
  onOpenQr: (link: ShortLink) => void;
  onEdit: (link: ShortLink) => void;
  onTogglePause: (link: ShortLink) => void;
  onDelete: (link: ShortLink) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}

function StatusBadge({ status }: { status: ShortLink['effectiveStatus'] }) {
  const labelMap = {
    active: 'Active',
    paused: 'Paused',
    expired: 'Expired',
    disabled: 'Disabled',
  };
  return <Badge variant={status}>{labelMap[status]}</Badge>;
}

export function LinksTable({
  links,
  isLoading,
  onCopy,
  onOpenQr,
  onEdit,
  onTogglePause,
  onDelete,
  emptyTitle = 'No short links yet',
  emptyDescription = 'Shorten your first URL above to start tracking clicks and visitors.',
}: LinksTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleCopy = async (link: ShortLink) => {
    await navigator.clipboard.writeText(link.shortUrl);
    setCopiedId(link.id);
    onCopy?.(link);
    setTimeout(() => {
      setCopiedId((prev) => (prev === link.id ? null : prev));
    }, 1800);
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4].map((row) => (
          <div
            key={row}
            className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#0B0D12]"
          >
            <div className="space-y-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-72" />
            </div>
            <Skeleton className="h-8 w-28" />
          </div>
        ))}
      </div>
    );
  }

  if (links.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-6 py-12 text-center dark:border-[#1E293B] dark:bg-[#0B0D12]">
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#64748B] shadow-xs dark:border-[#1E293B] dark:bg-[#11151D] dark:text-slate-400">
          <HugeiconsIcon icon={Link01Icon} size={20} />
        </div>
        <h3 className="mt-3 font-heading text-sm font-semibold text-[#0B0D12] dark:text-slate-100">
          {emptyTitle}
        </h3>
        <p className="mt-1 max-w-sm text-xs text-[#64748B] dark:text-slate-400">
          {emptyDescription}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] border-collapse text-left">
        <thead>
          <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:border-[#1E293B] dark:text-slate-400">
            <th className="py-3 pr-3">Short Link</th>
            <th className="px-3 py-3">Destination</th>
            <th className="px-3 py-3">Status</th>
            <th className="px-3 py-3 text-right">Clicks</th>
            <th className="px-3 py-3">Created</th>
            <th className="py-3 pl-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
          {links.map((link, index) => (
            <motion.tr
              key={link.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, delay: Math.min(index * 0.03, 0.25) }}
              className="group transition-colors hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]"
            >
              <td className="max-w-[190px] py-3.5 pr-3 align-middle">
                <div className="flex items-center gap-1.5">
                  <a
                    href={link.shortUrl}
                    target="_blank"
                    rel="noreferrer"
                    title={`/${link.shortCode}`}
                    className="inline-flex min-w-0 items-center gap-1 font-mono text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    <span className="truncate">/{link.shortCode}</span>
                    <HugeiconsIcon icon={ArrowUpRight01Icon} size={13} className="shrink-0" />
                  </a>
                  {link.hasPassword ? (
                    <span
                      title="Password protected"
                      className="inline-flex shrink-0 items-center rounded bg-[#EFF6FF] p-1 text-[#2563EB] dark:bg-[#2563EB]/15"
                    >
                      <HugeiconsIcon icon={LockIcon} size={12} />
                    </span>
                  ) : null}
                </div>
                {link.title ? (
                  <p className="mt-0.5 truncate text-xs font-medium text-[#0B0D12] dark:text-slate-100">
                    {link.title}
                  </p>
                ) : null}
              </td>

              <td className="max-w-[200px] px-3 py-3.5 align-middle xl:max-w-[240px]">
                <p
                  title={link.originalUrl}
                  className="truncate font-mono text-xs text-[#64748B] dark:text-slate-400"
                >
                  {truncateUrl(link.originalUrl, 40)}
                </p>
                {link.expiresAt ? (
                  <p className="mt-0.5 text-[11px] text-[#94A3B8] dark:text-slate-500">
                    Expires {formatDate(link.expiresAt)}
                  </p>
                ) : null}
              </td>

              <td className="whitespace-nowrap px-3 py-3.5 align-middle">
                <StatusBadge status={link.effectiveStatus} />
              </td>

              <td className="whitespace-nowrap px-3 py-3.5 text-right align-middle">
                <span className="font-mono text-sm font-semibold text-[#0B0D12] dark:text-slate-100">
                  {formatNumber(link.clickCount)}
                </span>
                <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                  {formatNumber(link.uniqueVisitorsCount)} unique
                </p>
              </td>

              <td className="whitespace-nowrap px-3 py-3.5 align-middle text-xs text-[#64748B] dark:text-slate-400">
                {formatDate(link.createdAt)}
              </td>

              <td className="whitespace-nowrap py-3.5 pl-3 text-right align-middle">
                <div className="inline-flex items-center justify-end gap-0.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    title="Copy short URL"
                    aria-label="Copy short URL"
                    onClick={() => handleCopy(link)}
                  >
                    <HugeiconsIcon
                      icon={copiedId === link.id ? Tick01Icon : Copy01Icon}
                      size={15}
                      className={copiedId === link.id ? 'text-[#14B8A6]' : undefined}
                    />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    title="QR Code"
                    aria-label="View QR code"
                    onClick={() => onOpenQr(link)}
                  >
                    <HugeiconsIcon icon={QrCodeIcon} size={15} />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    title={link.status === 'paused' ? 'Resume link' : 'Pause link'}
                    aria-label={link.status === 'paused' ? 'Resume link' : 'Pause link'}
                    onClick={() => onTogglePause(link)}
                  >
                    <HugeiconsIcon
                      icon={link.status === 'paused' ? PlayIcon : PauseIcon}
                      size={15}
                    />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    title="Edit link"
                    aria-label="Edit link"
                    onClick={() => onEdit(link)}
                  >
                    <HugeiconsIcon icon={Edit02Icon} size={15} />
                  </Button>

                  {confirmDeleteId === link.id ? (
                    <div className="ml-1 inline-flex items-center gap-1">
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="h-7 px-2 text-[11px]"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          onDelete(link);
                        }}
                      >
                        Delete
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-[11px]"
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      title="Delete link"
                      aria-label="Delete link"
                      onClick={() => setConfirmDeleteId(link.id)}
                      className="hover:text-rose-600"
                    >
                      <HugeiconsIcon icon={Delete02Icon} size={15} />
                    </Button>
                  )}
                </div>
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
