'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import {
  LayoutDashboard,
  Users,
  Award,
  BookOpen,
  Image as ImageIcon,
  Sparkles,
  Settings,
  LogOut,
  X,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminSidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  // Exactly the 7 tabs (Dashboard, Students, Certificates, Courses, Gallery Photos, Success Stories, Content / Settings)
  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Students', href: '/students', icon: Users },
    { name: 'Certificates', href: '/certificates', icon: Award },
    { name: 'Courses', href: '/courses', icon: BookOpen },
    { name: 'Gallery Photos', href: '/gallery', icon: ImageIcon },
    { name: 'Success Stories', href: '/stories', icon: Sparkles },
    { name: 'Content / Settings', href: '/settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 h-screen h-dvh bg-navy-900 text-white flex flex-col transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 border-r border-navy-800 shadow-2xl lg:shadow-none`}
      >
        {/* Brand / Logo Area */}
        <div className="p-5 border-b border-navy-800 flex items-center justify-between flex-shrink-0">
          <Link href="/dashboard" className="flex items-center gap-3 group">
            <div className="w-12 h-12 rounded-full overflow-hidden bg-white p-0.5 flex-shrink-0 border-2 border-gold-500 shadow-md shadow-black/30 flex items-center justify-center group-hover:border-gold-400 group-hover:scale-105 transition-all">
              <Image
                src="/assets/logo.png"
                alt="Al-Muntazir Logo"
                width={48}
                height={48}
                className="w-full h-full object-cover rounded-full"
                priority
              />
            </div>
            <div>
              <h1 className="font-heading font-black text-base tracking-wide leading-tight text-white group-hover:text-gold-300 transition-colors">
                AL-MUNTAZIR
              </h1>
              <p className="text-[11px] font-medium text-slate-300 uppercase tracking-wider">
                Technical Training Center
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] text-emerald-300 font-semibold">Admin Panel</span>
              </div>
            </div>
          </Link>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 lg:hidden"
            aria-label="Close Sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Menu (The 6 Strict Tabs) - Scrollable if viewport is short */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3 py-4 space-y-1.5">
          <div className="px-3 mb-2 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
            Main Management
          </div>

          {navigation.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3.5 px-3.5 py-3 rounded-xl font-medium text-sm transition-all group ${
                  isActive
                    ? 'bg-gradient-to-r from-gold-500 to-gold-600 text-navy-950 font-bold shadow-md shadow-gold-500/20'
                    : 'text-slate-200 hover:text-white hover:bg-navy-800/80'
                }`}
              >
                <Icon
                  className={`w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110 ${
                    isActive ? 'text-navy-950' : 'text-gold-400 group-hover:text-gold-300'
                  }`}
                />
                <span className="truncate">{item.name}</span>
                {isActive && (
                  <span className="ml-auto w-1.5 h-4 rounded-full bg-navy-950" />
                )}
              </Link>
            );
          })}
        </div>

        {/* Pinned Bottom Footer (License + Admin Profile + Logout) */}
        <div className="mt-auto flex-shrink-0 border-t border-navy-800 bg-navy-950/60">
          {/* License & Verification Badge */}
          <div className="p-3 mx-3 my-2.5 rounded-xl bg-navy-950/80 border border-navy-800 text-[11px] space-y-1">
            <div className="flex items-center gap-1.5 text-gold-400 font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Govt. Registered</span>
            </div>
            <div className="text-slate-300">Licence: <span className="text-white font-mono">H.213918-6</span></div>
            <div className="text-slate-300">Trade Mark: <span className="text-white font-mono">909294</span></div>
          </div>

          {/* User Profile & Logout */}
          <div className="p-3 border-t border-navy-800/80">
            <div className="flex items-center justify-between p-2 rounded-xl hover:bg-navy-800/50 transition-colors">
              <div className="truncate pr-2">
                <p className="text-xs font-semibold text-white truncate">
                  {user?.email || 'Admin'}
                </p>
                <p className="text-[10px] text-slate-400">Authenticated Admin</p>
              </div>
              <button
                onClick={() => logout()}
                title="Sign Out"
                className="p-2 rounded-lg text-slate-300 hover:text-red-400 hover:bg-red-500/10 transition-colors flex-shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
