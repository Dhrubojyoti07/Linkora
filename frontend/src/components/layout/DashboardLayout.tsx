import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Home01Icon, Link01Icon, Menu01Icon } from '@hugeicons/core-free-icons';
import { Sidebar } from './Sidebar';

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0D12]">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#E2E8F0] bg-white/95 px-4 backdrop-blur-sm dark:border-[#1E293B] dark:bg-[#11151D]/95 lg:hidden">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#14B8A6]">
            <HugeiconsIcon icon={Link01Icon} size={16} color="#FFFFFF" />
          </div>
          <span className="font-heading text-base font-bold text-[#0B0D12] dark:text-slate-100">
            Linkora
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            aria-label="Go to home page"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B0D12] hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:bg-[#161B26] dark:text-slate-100 dark:hover:bg-[#1E293B]"
          >
            <HugeiconsIcon icon={Home01Icon} size={15} />
            <span>Home</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-lg border border-[#E2E8F0] bg-white p-2 text-[#0B0D12] hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:bg-[#161B26] dark:text-slate-100 dark:hover:bg-[#1E293B]"
          >
            <HugeiconsIcon icon={Menu01Icon} size={18} />
          </button>
        </div>
      </header>

      {/* Main workspace */}
      <main className="lg:pl-64">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
}
