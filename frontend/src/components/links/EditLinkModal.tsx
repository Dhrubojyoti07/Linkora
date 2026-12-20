import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiClientError, linksApi } from '@/services/api';
import type { LinkStatus, ShortLink } from '@/types';

const editSchema = z.object({
  originalUrl: z.string().url('Enter a valid URL starting with http:// or https://'),
  title: z.string().max(140, 'Max 140 characters').optional(),
  customAlias: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{3,48}$/, 'Alias must be 3-48 alphanumeric, hyphen, or underscore characters'),
  status: z.enum(['active', 'paused', 'disabled']),
  expiresAt: z.string().optional(),
  password: z.string().optional(),
  removePassword: z.boolean().optional(),
});

type EditFormValues = z.infer<typeof editSchema>;

interface EditLinkModalProps {
  link: ShortLink | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: (updated: ShortLink) => void;
}

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EditLinkModal({ link, open, onOpenChange, onUpdated }: EditLinkModalProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<EditFormValues>({
    resolver: zodResolver(editSchema),
  });

  const removePasswordChecked = watch('removePassword');

  useEffect(() => {
    if (link && open) {
      setServerError(null);
      reset({
        originalUrl: link.originalUrl,
        title: link.title || '',
        customAlias: link.shortCode,
        status: link.status,
        expiresAt: toDatetimeLocal(link.expiresAt),
        password: '',
        removePassword: false,
      });
    }
  }, [link, open, reset]);

  if (!link) return null;

  const onSubmit = async (values: EditFormValues) => {
    setServerError(null);
    if (values.password && values.password.length > 0 && values.password.length < 4) {
      setServerError('Link password must be at least 4 characters');
      return;
    }

    try {
      const payload: {
        originalUrl: string;
        title?: string;
        customAlias?: string;
        status: LinkStatus;
        expiresAt: string | null;
        password?: string;
        removePassword?: boolean;
      } = {
        originalUrl: values.originalUrl,
        title: values.title || '',
        status: values.status,
        expiresAt: values.expiresAt ? new Date(values.expiresAt).toISOString() : null,
      };

      if (values.customAlias !== link.shortCode) {
        payload.customAlias = values.customAlias;
      }
      if (values.removePassword) {
        payload.removePassword = true;
      } else if (values.password && values.password.length >= 4) {
        payload.password = values.password;
      }

      const res = await linksApi.update(link.id, payload);
      onUpdated(res.link);
      onOpenChange(false);
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : 'Unable to update link');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Short Link</DialogTitle>
          <DialogDescription>
            Update destination URL, custom alias, status, expiration, or password protection.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {serverError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {serverError}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="edit-originalUrl">Destination URL</Label>
            <Input id="edit-originalUrl" {...register('originalUrl')} />
            {errors.originalUrl ? (
              <p className="text-xs text-rose-600">{errors.originalUrl.message}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-customAlias">Short Alias</Label>
              <Input id="edit-customAlias" className="font-mono text-xs" {...register('customAlias')} />
              {errors.customAlias ? (
                <p className="text-xs text-rose-600">{errors.customAlias.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-status">Status</Label>
              <select
                id="edit-status"
                {...register('status')}
                className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0B0D12] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 dark:border-[#1E293B] dark:bg-[#0B0D12] dark:text-slate-100"
              >
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="disabled">Disabled</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-title">Title (optional)</Label>
              <Input id="edit-title" placeholder="Campaign title" {...register('title')} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-expiresAt">Expiration (optional)</Label>
              <Input id="edit-expiresAt" type="datetime-local" {...register('expiresAt')} />
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-[#1E293B] dark:bg-[#0B0D12]">
            <div className="flex items-center justify-between">
              <Label htmlFor="edit-password">
                {link.hasPassword ? 'Replace Link Password' : 'Add Password Protection'}
              </Label>
              {link.hasPassword ? (
                <label className="flex items-center gap-1.5 text-xs text-[#64748B]">
                  <input type="checkbox" {...register('removePassword')} className="rounded" />
                  Remove password
                </label>
              ) : null}
            </div>
            <Input
              id="edit-password"
              type="password"
              disabled={Boolean(removePasswordChecked)}
              placeholder={
                link.hasPassword
                  ? 'Leave blank to keep existing password'
                  : 'Optional password (min 4 chars)'
              }
              {...register('password')}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
