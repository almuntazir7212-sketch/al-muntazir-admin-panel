'use client';

import React from 'react';
import { Menu, Bell, ExternalLink, Calendar } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { INSTITUTE_DETAILS } from '@/lib/constants';

interface HeaderProps {
  onOpenSidebar: () => void;
  title: string;
}

export const AdminHeader: React.FC<HeaderProps> = ({ onOpenSidebar, title }) => {
  const { user } = useAuth();
  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <header className="sticky top-0 z-30 bg-navy-900 border-b border-navy-800 text-white shadow-md">
      <div className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
        {/* Left: Mobile hamburger & Page Title */}
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenSidebar}
            className="p-2 -ml-2 rounded-lg text-slate-300 hover:text-white hover:bg-navy-800 lg:hidden"
            aria-label="Open Sidebar"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div>
            <h1 className="font-heading text-lg sm:text-xl font-bold tracking-tight text-white">
              {title}
            </h1>
            <p className="text-xs text-slate-400 hidden sm:block">
              Al-Muntazir Technical Training & Trade Center Control Room
            </p>
          </div>
        </div>

        {/* Right: Quick Info, Date, Public Site Link */}
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-navy-950/60 border border-navy-800 text-xs text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-gold-400" />
            <span>{currentDate}</span>
          </div>

          <a
            href={`https://${INSTITUTE_DETAILS.domain}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-500/10 hover:bg-gold-500/20 text-gold-400 hover:text-gold-300 border border-gold-500/30 text-xs font-semibold transition-all"
            title="Open Public Website"
          >
            <span>Live Website</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </header>
  );
};
