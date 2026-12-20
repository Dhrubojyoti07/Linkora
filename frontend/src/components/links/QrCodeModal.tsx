import { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Copy01Icon, Download01Icon, Tick01Icon } from '@hugeicons/core-free-icons';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { ShortLink } from '@/types';

interface QrCodeModalProps {
  link: ShortLink | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QrCodeModal({ link, open, onOpenChange }: QrCodeModalProps) {
  const qrWrapperRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  if (!link) return null;

  const handleDownloadPng = () => {
    const canvas = qrWrapperRef.current?.querySelector('canvas');
    if (!canvas) return;

    const pngUrl = canvas.toDataURL('image/png');
    const anchor = document.createElement('a');
    anchor.href = pngUrl;
    anchor.download = `linkora-${link.shortCode}-qr.png`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(link.shortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="pr-8">
          <DialogTitle>QR Code</DialogTitle>
          <DialogDescription className="break-words">
            Scan or download this QR code to share{' '}
            <span className="font-mono font-medium text-[#0B0D12] dark:text-slate-100">
              /{link.shortCode}
            </span>
            .
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-w-0 w-full flex-col items-center gap-4 py-2">
          <div
            ref={qrWrapperRef}
            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card"
          >
            <QRCodeCanvas
              value={link.shortUrl}
              size={196}
              bgColor="#FFFFFF"
              fgColor="#0B0D12"
              level="H"
              includeMargin={false}
            />
          </div>

          <div className="w-full min-w-0 overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-center dark:border-[#1E293B] dark:bg-[#0B0D12]">
            <p className="break-all font-mono text-xs font-medium text-[#2563EB]">
              {link.shortUrl}
            </p>
            {link.title ? (
              <p className="mt-1 truncate text-xs text-[#64748B] dark:text-slate-400">
                {link.title}
              </p>
            ) : null}
          </div>

          <div className="flex w-full gap-2.5">
            <Button variant="outline" className="flex-1" onClick={handleCopy}>
              <HugeiconsIcon icon={copied ? Tick01Icon : Copy01Icon} size={15} />
              {copied ? 'Copied' : 'Copy URL'}
            </Button>
            <Button className="flex-1" onClick={handleDownloadPng}>
              <HugeiconsIcon icon={Download01Icon} size={15} />
              Download PNG
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
