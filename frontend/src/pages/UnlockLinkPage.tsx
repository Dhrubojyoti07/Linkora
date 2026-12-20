import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, Link01Icon, LockIcon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiClientError, ensureCsrfToken, publicApi } from '@/services/api';

export function UnlockLinkPage() {
  const { code } = useParams<{ code: string }>();
  const [title, setTitle] = useState<string>('Protected Link');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [unlocking, setUnlocking] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadMeta() {
      if (!code) return;
      try {
        await ensureCsrfToken();
        const meta = await publicApi.getProtectedMeta(code);
        if (active) {
          setTitle(meta.title || `/${meta.shortCode}`);
          setLoadingMeta(false);
        }
      } catch (err) {
        if (active) {
          setMetaError(
            err instanceof ApiClientError ? err.message : 'This short link is unavailable'
          );
          setLoadingMeta(false);
        }
      }
    }
    loadMeta();
    return () => {
      active = false;
    };
  }, [code]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !password) return;
    setError(null);
    setUnlocking(true);
    try {
      const res = await publicApi.unlockLink(code, password);
      window.location.href = res.redirectUrl;
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Incorrect password');
      setUnlocking(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="mb-6 flex justify-center">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#14B8A6]">
              <HugeiconsIcon icon={Link01Icon} size={18} color="#FFFFFF" />
            </div>
            <span className="font-heading text-lg font-bold text-[#0B0D12]">Linkora</span>
          </Link>
        </div>

        <Card className="shadow-card">
          <CardContent className="p-6">
            {loadingMeta ? (
              <p className="py-6 text-center text-sm text-[#64748B]">Checking link...</p>
            ) : metaError ? (
              <div className="space-y-4 py-4 text-center">
                <h1 className="font-heading text-lg font-semibold text-[#0B0D12]">
                  Link Unavailable
                </h1>
                <p className="text-sm text-[#64748B]">{metaError}</p>
                <Button asChild>
                  <Link to="/">Return to Linkora</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleUnlock} className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <HugeiconsIcon icon={LockIcon} size={20} />
                  </div>
                  <div>
                    <h1 className="font-heading text-lg font-semibold text-[#0B0D12]">
                      Password Protected Link
                    </h1>
                    <p className="text-xs text-[#64748B]">{title}</p>
                  </div>
                </div>

                {error ? (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    {error}
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="link-pass">Enter link password</Label>
                  <Input
                    id="link-pass"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter passcode to continue"
                  />
                </div>

                <Button type="submit" className="w-full" disabled={unlocking}>
                  {unlocking ? 'Unlocking...' : 'Continue to Destination'}
                  <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
