'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Users,
  Award,
  Image as ImageIcon,
  BookOpen,
  PlusCircle,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingUp,
  FileCheck,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { DataService } from '@/lib/data-service';
import { useSupabaseSync } from '@/hooks/useSupabaseSync';
import { Student, Certificate } from '@/types';
import { INSTITUTE_DETAILS } from '@/lib/constants';
import { formatCnic } from '@/lib/certificate-generator';

export default function DashboardPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [galleryCount, setGalleryCount] = useState<number>(0);
  const [coursesCount, setCoursesCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [stds, certs, gallery, crss] = await Promise.all([
        DataService.getStudents(),
        DataService.getCertificates(),
        DataService.getGalleryPhotos(),
        DataService.getCourses(),
      ]);
      setStudents(stds);
      setCertificates(certs);
      setGalleryCount(gallery.length);
      setCoursesCount(crss.length);
    } catch (err) {
      console.error('Dashboard data load error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  useSupabaseSync(['students', 'certificates', 'gallery_photos', 'courses'], () =>
    loadDashboardData(true)
  );

  const totalStudents = students.length;
  const totalCertificates = certificates.length;
  const activeCertificates = certificates.filter((c) => c.status === 'active').length;

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Top Banner / Welcome */}
        <div className="bg-gradient-to-r from-navy-900 via-navy-800 to-navy-900 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-xl border border-navy-700">
          <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-gold-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-500/20 text-gold-400 border border-gold-500/30 text-xs font-bold">
                <ShieldCheck className="w-4 h-4" />
                <span>Licensed Institute Management</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-heading tracking-tight text-white">
                Welcome to Al-Muntazir Admin
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Complete control center for student enrollments, on-demand QR certificate generation, workshop photo gallery, and public website updates.
              </p>
              <div className="pt-2 flex flex-wrap gap-4 text-xs text-slate-300">
                <span>Licence: <strong className="text-gold-300">{INSTITUTE_DETAILS.licenceNo}</strong></span>
                <span>•</span>
                <span>Trade Mark: <strong className="text-gold-300">{INSTITUTE_DETAILS.tradeMarkNo}</strong></span>
                <span>•</span>
                <span>Campus: <strong className="text-gold-300">Kot Addu</strong></span>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 flex-shrink-0">
              <Link
                href="/students?action=new"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-gold-600 hover:from-gold-500 hover:to-gold-700 text-navy-950 font-bold text-xs sm:text-sm shadow-md shadow-gold-500/20 transition-all hover:scale-102"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Add Student</span>
              </Link>
              <Link
                href="/certificates?action=new"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-navy-900 font-bold text-xs sm:text-sm shadow transition-all hover:scale-102"
              >
                <Award className="w-4 h-4 text-gold-600" />
                <span>Generate Certificate</span>
              </Link>
              <Link
                href="/gallery"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-navy-950/80 hover:bg-navy-950 text-slate-200 hover:text-white border border-navy-700 font-semibold text-xs transition-all"
              >
                <ImageIcon className="w-4 h-4 text-gold-400" />
                <span>Upload Photos</span>
              </Link>
            </div>
          </div>
        </div>

        {/* 4 Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1: Students */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Enrolled</p>
                <h3 className="text-3xl font-black text-navy-900 mt-1 font-heading">
                  {loading ? '...' : totalStudents}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center">
                <Users className="w-6 h-6 text-navy-900" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Student Directory</span>
              <Link href="/students" className="text-gold-600 font-bold hover:underline flex items-center gap-1">
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Card 2: Certificates */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Certificates Issued</p>
                <h3 className="text-3xl font-black text-navy-900 mt-1 font-heading">
                  {loading ? '...' : totalCertificates}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gold-50 text-gold-600 flex items-center justify-center">
                <Award className="w-6 h-6 text-gold-600" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-emerald-600 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {activeCertificates} Active Verified
              </span>
              <Link href="/certificates" className="text-gold-600 font-bold hover:underline flex items-center gap-1">
                <span>Manage</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Card 3: Courses */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Technical Trades</p>
                <h3 className="text-3xl font-black text-navy-900 mt-1 font-heading">
                  {loading ? '...' : coursesCount}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Active Curriculum</span>
              <Link href="/courses" className="text-gold-600 font-bold hover:underline flex items-center gap-1">
                <span>Manage</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Card 4: Gallery */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Gallery Photos</p>
                <h3 className="text-3xl font-black text-navy-900 mt-1 font-heading">
                  {loading ? '...' : galleryCount}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <ImageIcon className="w-6 h-6 text-purple-600" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Workshop Visuals</span>
              <Link href="/gallery" className="text-gold-600 font-bold hover:underline flex items-center gap-1">
                <span>Upload</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>

        {/* 2 Column Lists: Recent Certificates & Recent Students */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Certificates */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-gold-50 flex items-center justify-center">
                  <Award className="w-5 h-5 text-gold-600" />
                </div>
                <div>
                  <h3 className="font-bold text-navy-900 text-base font-heading">
                    Recent Certificates
                  </h3>
                  <p className="text-xs text-slate-400">Generated on-demand with live QR code</p>
                </div>
              </div>
              <Link
                href="/certificates"
                className="text-xs font-bold text-gold-600 hover:text-gold-700 flex items-center gap-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-100 flex-1">
              {loading ? (
                <div className="p-8 text-center text-slate-400 text-sm">Loading recent certificates...</div>
              ) : certificates.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-sm">
                  No certificates issued yet.{' '}
                  <Link href="/certificates" className="text-gold-600 font-bold underline">
                    Generate first certificate
                  </Link>
                </div>
              ) : (
                certificates.slice(0, 5).map((cert) => (
                  <div key={cert.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-navy-900 bg-navy-50 px-2 py-0.5 rounded border border-navy-100">
                          {cert.certificate_id}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            cert.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {cert.status === 'active' ? 'Verified' : 'Revoked'}
                        </span>
                      </div>
                      <p className="font-bold text-slate-800 text-sm mt-1 truncate">
                        {cert.student_name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {cert.course_name} • Issued {cert.issue_date}
                      </p>
                    </div>

                    <Link
                      href={`/certificates?view=${cert.id}`}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-navy-900 hover:text-white text-xs font-semibold transition-all flex items-center gap-1.5 flex-shrink-0"
                    >
                      <FileCheck className="w-3.5 h-3.5" />
                      <span>View</span>
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Students */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-navy-50 flex items-center justify-center">
                  <Users className="w-5 h-5 text-navy-900" />
                </div>
                <div>
                  <h3 className="font-bold text-navy-900 text-base font-heading">
                    Recent Enrolled Students
                  </h3>
                  <p className="text-xs text-slate-400">Students registered in training courses</p>
                </div>
              </div>
              <Link
                href="/students"
                className="text-xs font-bold text-gold-600 hover:text-gold-700 flex items-center gap-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-100 flex-1">
              {loading ? (
                <div className="p-8 text-center text-slate-400 text-sm">Loading students...</div>
              ) : students.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-sm">
                  No students added yet.{' '}
                  <Link href="/students" className="text-navy-900 font-bold underline">
                    Add first student
                  </Link>
                </div>
              ) : (
                students.slice(0, 5).map((std) => (
                  <div key={std.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 text-sm truncate">
                        {std.student_name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        S/o {std.father_name} • CNIC: {formatCnic(std.cnic)}
                      </p>
                      <p className="text-[11px] text-navy-700 font-medium mt-0.5">
                        {std.course_name} ({std.duration})
                      </p>
                    </div>

                    <Link
                      href={`/certificates?action=new&studentId=${std.id}`}
                      className="px-3 py-1.5 rounded-lg bg-gold-50 hover:bg-gold-100 border border-gold-200 text-gold-800 text-xs font-semibold transition-all flex items-center gap-1 flex-shrink-0"
                      title="Issue certificate for this student"
                    >
                      <Award className="w-3.5 h-3.5 text-gold-600" />
                      <span>Issue Cert</span>
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
