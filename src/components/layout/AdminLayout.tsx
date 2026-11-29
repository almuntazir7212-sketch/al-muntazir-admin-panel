'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { AdminSidebar } from './AdminSidebar';
import { AdminHeader } from './AdminHeader';

interface LayoutProps {
  children: React.ReactNode;
}

export const AdminLayout: React.FC<LayoutProps> = ({ children }) => {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user && pathname !== '/login') {
      router.push('/login');
    }
  }, [user, loading, router, pathname]);

  if (loading) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 border-4 border-gold-500/30 border-t-gold-500 rounded-full animate-spin mb-4" />
        <p className="text-white font-medium text-sm tracking-wide">
          Securing Al-Muntazir Admin Session...
        </p>
      </div>
    );
  }

  if (!user && pathname !== '/login') {
    return null;
  }

  // Derive title from current route
  const getPageTitle = () => {
    if (pathname.includes('/dashboard')) return 'Dashboard Overview';
    if (pathname.includes('/students')) return 'Students Management';
    if (pathname.includes('/certificates')) return 'Certificates & QR Verification';
    if (pathname.includes('/courses')) return 'Courses & Trade Syllabi';
    if (pathname.includes('/gallery')) return 'Workshop Gallery Photos';
    if (pathname.includes('/stories')) return 'Success Stories Management';
    if (pathname.includes('/settings')) return 'Content & System Settings';
    return 'Admin Control Panel';
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased">
      {/* Fixed Full-Height Sidebar */}
      <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Area (Offset by sidebar width on desktop, scrolls independently) */}
      <div className="lg:pl-72 flex flex-col min-h-screen min-w-0">
        <AdminHeader onOpenSidebar={() => setSidebarOpen(true)} title={getPageTitle()} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
