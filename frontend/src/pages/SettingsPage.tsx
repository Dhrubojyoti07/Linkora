import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Activity01Icon,
  CheckmarkCircle01Icon,
  LaptopIcon,
  Moon01Icon,
  Shield01Icon,
  Sun01Icon,
  UserIcon,
} from '@hugeicons/core-free-icons';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { ApiClientError, authApi, publicApi } from '@/services/api';
import { formatDateTime } from '@/lib/utils';
import type { ServiceHealth, UserSession } from '@/types';

const AVATAR_COLORS = ['#2563EB', '#14B8A6', '#0EA5E9', '#6366F1', '#0F766E', '#1D4ED8'];

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'Must be at least 8 characters')
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[a-z]/, 'Include at least one lowercase letter')
    .regex(/[0-9]/, 'Include at least one number'),
});

type ProfileValues = z.infer<typeof profileSchema>;
type PasswordValues = z.infer<typeof passwordSchema>;

export function SettingsPage() {
  const { user, setUser } = useAuth();
  const { isDark, setTheme } = useTheme();

  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [health, setHealth] = useState<ServiceHealth | null>(null);

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      avatarColor: user?.avatarColor || '#2563EB',
    },
  });

  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
  });

  const loadSettingsData = useCallback(async () => {
    setSessionsLoading(true);
    const [sessionsRes, healthRes] = await Promise.allSettled([
      authApi.getSessions(),
      publicApi.getHealth(),
    ]);

    if (sessionsRes.status === 'fulfilled') {
      setSessions(sessionsRes.value.sessions);
    }
    if (healthRes.status === 'fulfilled') {
      setHealth(healthRes.value);
    }
    setSessionsLoading(false);
  }, []);

  useEffect(() => {
    loadSettingsData();
  }, [loadSettingsData]);

  useEffect(() => {
    if (user) {
      profileForm.reset({
        name: user.name,
        avatarColor: user.avatarColor || '#2563EB',
      });
    }
  }, [user, profileForm]);

  const onSaveProfile = async (values: ProfileValues) => {
    setProfileMessage(null);
    setProfileError(null);
    try {
      const res = await authApi.updateProfile(values);
      setUser(res.user);
      setProfileMessage('Profile updated');
    } catch (err) {
      setProfileError(err instanceof ApiClientError ? err.message : 'Unable to update profile');
    }
  };

  const onChangePassword = async (values: PasswordValues) => {
    setPasswordMessage(null);
    setPasswordError(null);
    try {
      await authApi.changePassword(values);
      setPasswordMessage('Password changed and other sessions revoked');
      passwordForm.reset();
      loadSettingsData();
    } catch (err) {
      setPasswordError(err instanceof ApiClientError ? err.message : 'Unable to change password');
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    await authApi.revokeSession(sessionId);
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
  };

  const selectedColor = profileForm.watch('avatarColor');

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold text-[#0B0D12] dark:text-slate-100 sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
          Manage your appearance, profile, password security, active sessions, and database status.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Appearance (Light / Dark Mode Switch) */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <HugeiconsIcon
                  icon={isDark ? Moon01Icon : Sun01Icon}
                  size={18}
                  className="text-[#2563EB]"
                />
                <CardTitle>Appearance</CardTitle>
              </div>
              <CardDescription className="mt-1">
                Switch between Light Mode and Dark Mode across your Linkora workspace.
              </CardDescription>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 dark:border-[#1E293B] dark:bg-[#0B0D12]">
                <HugeiconsIcon
                  icon={Sun01Icon}
                  size={16}
                  className={!isDark ? 'text-[#2563EB]' : 'text-[#64748B] dark:text-slate-500'}
                />
                <Label
                  htmlFor="theme-mode-switch"
                  className="cursor-pointer text-xs font-medium text-[#0B0D12] dark:text-slate-200"
                >
                  {isDark ? 'Dark Mode' : 'Light Mode'}
                </Label>
                <Switch
                  id="theme-mode-switch"
                  aria-label="Toggle dark mode"
                  checked={isDark}
                  onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
                />
                <HugeiconsIcon
                  icon={Moon01Icon}
                  size={16}
                  className={isDark ? 'text-[#14B8A6]' : 'text-[#64748B] dark:text-slate-500'}
                />
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Profile */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <HugeiconsIcon icon={UserIcon} size={18} className="text-[#2563EB]" />
              <CardTitle>Profile Details</CardTitle>
            </div>
            <CardDescription>Update your display name and workspace badge color.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4">
              {profileMessage ? (
                <div className="flex items-center gap-2 rounded-lg border border-[#14B8A6]/30 bg-[#14B8A6]/10 px-3 py-2 text-xs font-medium text-[#0F766E] dark:text-[#14B8A6]">
                  <HugeiconsIcon icon={CheckmarkCircle01Icon} size={15} />
                  {profileMessage}
                </div>
              ) : null}
              {profileError ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
                  {profileError}
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="settings-name">Full name</Label>
                <Input id="settings-name" {...profileForm.register('name')} />
                {profileForm.formState.errors.name ? (
                  <p className="text-xs text-rose-600">
                    {profileForm.formState.errors.name.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label>Email address</Label>
                <Input
                  value={user?.email || ''}
                  disabled
                  className="bg-[#F8FAFC] dark:bg-[#0B0D12]"
                />
              </div>

              <div className="space-y-2">
                <Label>Avatar accent</Label>
                <div className="flex items-center gap-2.5">
                  {AVATAR_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => profileForm.setValue('avatarColor', color)}
                      aria-label={`Select color ${color}`}
                      className={`h-7 w-7 rounded-full transition-transform ${
                        selectedColor === color
                          ? 'scale-110 ring-2 ring-[#0B0D12] ring-offset-2 dark:ring-white dark:ring-offset-[#11151D]'
                          : ''
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <Button type="submit" disabled={profileForm.formState.isSubmitting}>
                {profileForm.formState.isSubmitting ? 'Saving...' : 'Save Profile'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Password */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <HugeiconsIcon icon={Shield01Icon} size={18} className="text-[#14B8A6]" />
              <CardTitle>Password & Security</CardTitle>
            </div>
            <CardDescription>
              Changing your password automatically revokes all other active sessions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={passwordForm.handleSubmit(onChangePassword)} className="space-y-4">
              {passwordMessage ? (
                <div className="flex items-center gap-2 rounded-lg border border-[#14B8A6]/30 bg-[#14B8A6]/10 px-3 py-2 text-xs font-medium text-[#0F766E] dark:text-[#14B8A6]">
                  <HugeiconsIcon icon={CheckmarkCircle01Icon} size={15} />
                  {passwordMessage}
                </div>
              ) : null}
              {passwordError ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
                  {passwordError}
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="currentPassword">Current password</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  {...passwordForm.register('currentPassword')}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="newPassword">New password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  placeholder="8+ chars, uppercase, lowercase & number"
                  {...passwordForm.register('newPassword')}
                />
                {passwordForm.formState.errors.newPassword ? (
                  <p className="text-xs text-rose-600">
                    {passwordForm.formState.errors.newPassword.message}
                  </p>
                ) : null}
              </div>

              <Button type="submit" variant="secondary" disabled={passwordForm.formState.isSubmitting}>
                {passwordForm.formState.isSubmitting ? 'Updating...' : 'Update Password'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Active Sessions */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <HugeiconsIcon icon={LaptopIcon} size={18} className="text-[#2563EB]" />
              <CardTitle>Active Sessions</CardTitle>
            </div>
            <CardDescription>
              Refresh-token authenticated sessions currently signed into your account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {sessionsLoading ? (
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Loading active sessions...
              </p>
            ) : sessions.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                No active sessions found.
              </p>
            ) : (
              sessions.map((session) => (
                <div
                  key={session.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 dark:border-[#1E293B] dark:bg-[#0B0D12]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-[#0B0D12] dark:text-slate-100">
                        {session.deviceSummary}
                      </p>
                      {session.isCurrent ? <Badge variant="active">Current</Badge> : null}
                    </div>
                    <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                      Last active: {formatDateTime(session.lastActiveAt)}
                    </p>
                  </div>
                  {!session.isCurrent ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleRevokeSession(session.id)}
                    >
                      Revoke
                    </Button>
                  ) : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Measured Service Health */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <HugeiconsIcon icon={Activity01Icon} size={18} className="text-[#14B8A6]" />
              <CardTitle>Infrastructure & Database Health</CardTitle>
            </div>
            <CardDescription>
              Live measured diagnostics reported by the Linkora API and MongoDB Atlas.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 dark:border-[#1E293B] dark:bg-[#0B0D12]">
              <span className="text-[#64748B] dark:text-slate-400">API Status</span>
              <Badge variant={health?.status === 'ok' ? 'active' : 'paused'}>
                {health?.status === 'ok' ? 'Operational' : 'Unavailable'}
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 dark:border-[#1E293B] dark:bg-[#0B0D12]">
              <span className="text-[#64748B] dark:text-slate-400">Isolated Database</span>
              <span className="font-mono text-xs font-semibold text-[#0B0D12] dark:text-slate-100">
                {health?.database || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 dark:border-[#1E293B] dark:bg-[#0B0D12]">
              <span className="text-[#64748B] dark:text-slate-400">Database Ping Latency</span>
              <span className="font-mono text-xs font-semibold text-[#0B0D12] dark:text-slate-100">
                {health?.dbLatencyMs !== null && health?.dbLatencyMs !== undefined
                  ? `${health.dbLatencyMs} ms`
                  : '—'}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
