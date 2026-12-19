'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Award,
  Search,
  PlusCircle,
  Eye,
  Trash2,
  AlertTriangle,
  CheckCircle,
  X,
  FileCheck,
  ShieldAlert,
  ShieldCheck,
  Printer,
  Download,
  Calendar,
  Layers,
  BookOpen,
  Filter,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { DataService } from '@/lib/data-service';
import { useSupabaseSync } from '@/hooks/useSupabaseSync';
import { Certificate, Student, Course, SignatoriesSettings } from '@/types';
import { DEFAULT_COURSES, DEFAULT_SIGNATORIES, resolveOfficialLogoUrl } from '@/lib/constants';
import { CertificateModal } from '@/components/certificate/CertificateModal';
import { formatCnic, formatDateToEnglish, toYmd, isValidCnic, getCnicDigits } from '@/lib/certificate-generator';

function CertificatesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const handledActionRef = useRef(false);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>(DEFAULT_COURSES);
  const [signatories, setSignatories] = useState<SignatoriesSettings>(DEFAULT_SIGNATORIES);
  const [loading, setLoading] = useState(true);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Generator Modal State
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [formStudentName, setFormStudentName] = useState('');
  const [formFatherName, setFormFatherName] = useState('');
  const [formCnic, setFormCnic] = useState('');
  const [formCourseName, setFormCourseName] = useState(DEFAULT_COURSES[0].course_name);
  const [formDuration, setFormDuration] = useState(DEFAULT_COURSES[0].duration);
  const [formHeldFrom, setFormHeldFrom] = useState('');
  const [formHeldTo, setFormHeldTo] = useState('');
  const [formIssueDate, setFormIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [formMarks, setFormMarks] = useState('89');
  const [formGrade, setFormGrade] = useState('A');
  const [formSubjects, setFormSubjects] = useState<string[]>(DEFAULT_COURSES[0].subjects);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // View / Print Modal
  const [viewingCertificate, setViewingCertificate] = useState<Certificate | null>(null);

  // Delete & Revoke Modal
  const [deleteConfirmCert, setDeleteConfirmCert] = useState<Certificate | null>(null);
  const [statusToggleCert, setStatusToggleCert] = useState<Certificate | null>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [certs, stds, crss, sigs] = await Promise.all([
        DataService.getCertificates(),
        DataService.getStudents(),
        DataService.getCourses(),
        DataService.getSignatoriesSettings(),
      ]);
      setCertificates(certs);
      setStudents(stds);
      setCourses(crss);
      setSignatories(sigs);

      // Check view query param only on initial load
      if (!silent) {
        const viewId = searchParams.get('view');
        if (viewId) {
          const found = certs.find((c) => c.id === viewId || c.certificate_id === viewId);
          if (found) {
            setViewingCertificate({
              ...found,
              logo_url: resolveOfficialLogoUrl(found.logo_url || sigs.logo_url),
            });
          }
        }
      }
    } catch (err) {
      console.error('Error loading certificates data:', err);
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useSupabaseSync(['certificates', 'students', 'courses', 'settings'], () =>
    loadData(true)
  );

  // Check URL query params for action=new & studentId (trigger once when loaded)
  useEffect(() => {
    if (!loading && searchParams.get('action') === 'new' && !handledActionRef.current) {
      handledActionRef.current = true;
      const paramStudentId = searchParams.get('studentId');
      openGenerateModal(paramStudentId || undefined);
    }
  }, [searchParams, loading]);

  const openGenerateModal = (initialStudentId?: string) => {
    setFormError(null);
    if (initialStudentId && students.length > 0) {
      const std = students.find((s) => s.id === initialStudentId);
      if (std) {
        setSelectedStudentId(std.id);
        setFormStudentName(std.student_name);
        setFormFatherName(std.father_name);
        setFormCnic(formatCnic(std.cnic));
        setFormCourseName(std.course_name);
        setFormDuration(std.duration);

        // Find course default subjects
        const crs = courses.find((c) => c.course_name === std.course_name) || DEFAULT_COURSES[0];
        setFormSubjects([...crs.subjects]);
      }
    } else {
      setSelectedStudentId('');
      setFormStudentName('');
      setFormFatherName('');
      setFormCnic('');
      const firstCourse = courses[0] || DEFAULT_COURSES[0];
      setFormCourseName(firstCourse.course_name);
      setFormDuration(firstCourse.duration);
      setFormSubjects([...firstCourse.subjects]);
    }

    const today = new Date();
    const currentYear = today.getFullYear();
    setFormHeldFrom(`5 January ${currentYear}`);
    setFormHeldTo(`25 December ${currentYear}`);
    setFormIssueDate(formatDateToEnglish(today.toISOString().split('T')[0]));
    setFormMarks('89');
    setFormGrade('A');
    setIsGenerateModalOpen(true);
  };

  // When student is selected from dropdown
  const handleSelectStudentChange = (stdId: string) => {
    setSelectedStudentId(stdId);
    if (!stdId) return;

    const std = students.find((s) => s.id === stdId);
    if (std) {
      setFormStudentName(std.student_name);
      setFormFatherName(std.father_name);
      setFormCnic(formatCnic(std.cnic));
      setFormCourseName(std.course_name);
      setFormDuration(std.duration);

      const crs = courses.find((c) => c.course_name === std.course_name);
      if (crs) {
        setFormSubjects([...crs.subjects]);
      }
    }
  };

  // When course changes in generator, auto-populate course duration and default subjects
  const handleCourseChange = (newCourseName: string) => {
    setFormCourseName(newCourseName);
    const crs = courses.find((c) => c.course_name === newCourseName);
    if (crs) {
      setFormDuration(crs.duration);
      setFormSubjects([...crs.subjects]);
    }
  };

  const handleSubjectChange = (index: number, value: string) => {
    const updated = [...formSubjects];
    updated[index] = value;
    setFormSubjects(updated);
  };

  const handleResetSubjects = () => {
    const crs = courses.find((c) => c.course_name === formCourseName);
    if (crs) {
      setFormSubjects([...crs.subjects]);
    }
  };

  const handleGenerateCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formStudentName.trim() || !formFatherName.trim() || !formCnic.trim()) {
      setFormError('Please enter Student Name, Father Name, and CNIC.');
      return;
    }

    if (!isValidCnic(formCnic)) {
      setFormError('CNIC must contain exactly 13 digits (format: 32303-6101241-5).');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      // 1. Generate unique Certificate ID (AMT-YEAR-0001 format)
      const certId = await DataService.generateCertificateId();

      // 2. Snapshot current signatories settings at issue time
      const sigs = await DataService.getSignatoriesSettings();

      // 3. Save only certificate DETAILS in database (Part 9.1 rule: no image file stored)
      const dbIssueDate = toYmd(formIssueDate) || new Date().toISOString().split('T')[0];
      const newCert = await DataService.createCertificate({
        certificate_id: certId,
        student_id: selectedStudentId || undefined,
        student_name: formStudentName.trim(),
        father_name: formFatherName.trim(),
        cnic: formatCnic(formCnic.trim()),
        course_name: formCourseName,
        duration: formDuration,
        held_from: formatDateToEnglish(formHeldFrom),
        held_to: formatDateToEnglish(formHeldTo),
        issue_date: dbIssueDate,
        marks: formMarks,
        grade: formGrade,
        status: 'active',
        left_signatory_name: sigs.left_signatory_name,
        left_signatory_title: sigs.left_signatory_title,
        left_signature_url: sigs.left_signature_url,
        right_signatory_name: sigs.right_signatory_name,
        right_signatory_title: sigs.right_signatory_title,
        right_signature_url: sigs.right_signature_url,
        stamp_url: sigs.stamp_url,
        subjects: formSubjects,
      });

      setIsGenerateModalOpen(false);
      showToast(`Certificate ${certId} issued successfully!`);
      await loadData(true);
      router.refresh();

      // Open on-demand view modal immediately with transparent crest logo
      setViewingCertificate({
        ...newCert,
        logo_url: resolveOfficialLogoUrl(sigs.logo_url),
      });
    } catch (err: unknown) {
      console.error('Failed to generate certificate:', err);
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null && 'message' in err
          ? String((err as any).message)
          : 'Failed to generate certificate.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!statusToggleCert) return;
    const newStatus = statusToggleCert.status === 'active' ? 'revoked' : 'active';
    try {
      await DataService.updateCertificateStatus(statusToggleCert.id, newStatus);
      showToast(
        `Certificate marked as ${newStatus === 'active' ? 'Active / Verified' : 'Revoked'}.`
      );
      setStatusToggleCert(null);
      await loadData(true);
      router.refresh();
    } catch {
      showToast('Failed to update certificate status.', 'error');
    }
  };

  const handleDeleteCertificate = async () => {
    if (!deleteConfirmCert) return;
    try {
      await DataService.deleteCertificate(deleteConfirmCert.id);
      showToast(`Certificate record ${deleteConfirmCert.certificate_id} deleted.`);
      setDeleteConfirmCert(null);
      await loadData(true);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete certificate record.';
      showToast(msg, 'error');
    }
  };

  // Filtered Certificates
  const filteredCertificates = useMemo(() => {
    return certificates.filter((c) => {
      const q = searchQuery.toLowerCase().trim();
      const qDigits = getCnicDigits(q);
      const certCnicDigits = getCnicDigits(c.cnic);
      const matchesSearch =
        c.certificate_id.toLowerCase().includes(q) ||
        c.student_name.toLowerCase().includes(q) ||
        c.cnic.toLowerCase().includes(q) ||
        (qDigits.length > 0 && certCnicDigits.includes(qDigits)) ||
        c.course_name.toLowerCase().includes(q) ||
        c.father_name.toLowerCase().includes(q);

      const matchesCourse = courseFilter === 'ALL' || c.course_name === courseFilter;
      const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;

      return matchesSearch && matchesCourse && matchesStatus;
    });
  }, [certificates, searchQuery, courseFilter, statusFilter]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Toast */}
        {toastMessage && (
          <div
            className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 transition-all text-sm font-medium ${
              toastMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-red-50 text-red-800 border-red-200'
            }`}
          >
            {toastMessage.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        )}

        {/* Top Control Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold font-heading text-navy-900">
                Certificates Registry
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-navy-50 text-navy-800 text-xs font-bold border border-navy-100">
                On-Demand Flat Image Engine
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Generate tamper-proof flat certificate images with live QR verification. No storage clutter — images render on the fly.
            </p>
          </div>

          <button
            onClick={() => openGenerateModal()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-gold-600 hover:from-gold-500 hover:to-gold-700 text-navy-950 font-bold text-sm shadow-md shadow-gold-500/20 transition-all hover:scale-102 flex-shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Generate Certificate</span>
          </button>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by student name, CNIC, Certificate ID (e.g. AMT-2026-0001), or course..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900 shadow-sm"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900 shadow-sm font-medium"
            >
              <option value="ALL">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.course_name}>
                  {c.course_name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900 shadow-sm font-medium"
            >
              <option value="ALL">All Status</option>
              <option value="active">Active Verified</option>
              <option value="revoked">Revoked</option>
            </select>
          </div>
        </div>

        {/* Certificates Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              <div className="w-8 h-8 border-3 border-navy-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Loading certificates registry...
            </div>
          ) : filteredCertificates.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              <Award className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="font-semibold text-slate-600">No certificates found.</p>
              <p className="text-xs text-slate-400 mt-1">
                {searchQuery
                  ? 'No certificate matches your search parameters.'
                  : 'Click "Generate Certificate" to issue the first certificate.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 text-xs font-bold uppercase tracking-wider">
                    <th className="py-3.5 px-4 sm:px-6">Certificate ID</th>
                    <th className="py-3.5 px-4">Student & CNIC</th>
                    <th className="py-3.5 px-4">Technical Program</th>
                    <th className="py-3.5 px-4">Issue Date</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCertificates.map((cert) => (
                    <tr
                      key={cert.id}
                      className="hover:bg-slate-50/70 transition-colors group"
                    >
                      <td className="py-4 px-4 sm:px-6">
                        <div className="font-mono text-sm font-black text-navy-900">
                          {cert.certificate_id}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Marks: {cert.marks}% • Grade {cert.grade}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-900">{cert.student_name}</div>
                        <div className="text-xs text-slate-500 font-mono">
                          CNIC: {formatCnic(cert.cnic)}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span className="inline-block px-2.5 py-1 rounded-lg bg-navy-50 text-navy-900 font-semibold text-xs border border-navy-100">
                          {cert.course_name}
                        </span>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {formatDateToEnglish(cert.held_from)} to {formatDateToEnglish(cert.held_to)}
                        </div>
                      </td>

                      <td className="py-4 px-4 text-xs font-medium text-slate-600">
                        {formatDateToEnglish(cert.issue_date)}
                      </td>

                      <td className="py-4 px-4">
                        <button
                          onClick={() => setStatusToggleCert(cert)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all ${
                            cert.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-red-100 text-red-800 hover:bg-red-200'
                          }`}
                          title="Click to toggle active / revoked status"
                        >
                          {cert.status === 'active' ? (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Active</span>
                            </>
                          ) : (
                            <>
                              <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
                              <span>Revoked</span>
                            </>
                          )}
                        </button>
                      </td>

                      <td className="py-4 px-4 sm:px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* View & Re-Print Flat Image Button */}
                          <button
                            onClick={() =>
                              setViewingCertificate({
                                ...cert,
                                logo_url: resolveOfficialLogoUrl(cert.logo_url || signatories.logo_url),
                              })
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold transition-colors shadow-sm"
                            title="Generate & View Flat Image / Re-Print"
                          >
                            <Eye className="w-3.5 h-3.5 text-gold-400" />
                            <span>View / Print</span>
                          </button>

                          {/* Delete Record Button */}
                          <button
                            onClick={() => setDeleteConfirmCert(cert)}
                            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors"
                            title="Delete Certificate Record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Generate Certificate Modal */}
        {isGenerateModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl overflow-hidden border border-slate-200 my-8 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
              {/* Modal Top */}
              <div className="bg-navy-900 px-6 py-4 text-white flex items-center justify-between border-b border-gold-500/30">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gold-500/20 text-gold-400 flex items-center justify-center border border-gold-500/40">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-heading font-black text-lg text-white">
                      Generate Technical Certificate
                    </h3>
                    <p className="text-xs text-slate-300">
                      Auto-generates Certificate ID, embeds live QR code, and snapshots signatories.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setIsGenerateModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleGenerateCertificate} className="flex-1 overflow-y-auto p-6 space-y-6">
                {formError && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Quick Student Selection */}
                <div className="p-4 rounded-2xl bg-navy-50/70 border border-navy-100 space-y-2">
                  <label className="block text-xs font-bold text-navy-900">
                    Select Existing Enrolled Student (Optional Quick Fill)
                  </label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => handleSelectStudentChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-navy-900"
                  >
                    <option value="">-- Choose a registered student or enter details manually --</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.student_name} (S/o {s.father_name}) • {s.course_name} • {formatCnic(s.cnic)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Student Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Student Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formStudentName}
                      onChange={(e) => setFormStudentName(e.target.value)}
                      placeholder="e.g. Talha Hussain"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900 font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Father&apos;s Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formFatherName}
                      onChange={(e) => setFormFatherName(e.target.value)}
                      placeholder="e.g. Ghulam Hussain"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900 font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      N.I.C. No. *
                    </label>
                    <input
                      type="text"
                      required
                      value={formCnic}
                      onChange={(e) => setFormCnic(formatCnic(e.target.value))}
                      placeholder="e.g. 32303-6101241-5"
                      maxLength={15}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-navy-900 font-semibold"
                    />
                  </div>
                </div>

                {/* Course, Duration, Dates, Marks Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Course Name *
                    </label>
                    <select
                      value={formCourseName}
                      onChange={(e) => handleCourseChange(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-navy-900"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.course_name}>
                          {c.course_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                      <span>Held From *</span>
                      {formHeldFrom && (
                        <span className="text-[10px] font-semibold text-gold-700 bg-gold-50 px-1.5 py-0.5 rounded border border-gold-200">
                          {formatDateToEnglish(formHeldFrom)}
                        </span>
                      )}
                    </label>
                    <input
                      type="date"
                      required
                      value={toYmd(formHeldFrom)}
                      onChange={(e) => {
                        if (e.target.value) {
                          setFormHeldFrom(formatDateToEnglish(e.target.value));
                        }
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-navy-900 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                      <span>Held To *</span>
                      {formHeldTo && (
                        <span className="text-[10px] font-semibold text-gold-700 bg-gold-50 px-1.5 py-0.5 rounded border border-gold-200">
                          {formatDateToEnglish(formHeldTo)}
                        </span>
                      )}
                    </label>
                    <input
                      type="date"
                      required
                      value={toYmd(formHeldTo)}
                      onChange={(e) => {
                        if (e.target.value) {
                          setFormHeldTo(formatDateToEnglish(e.target.value));
                        }
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-navy-900 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                      <span>Issue Date *</span>
                      {formIssueDate && (
                        <span className="text-[10px] font-semibold text-gold-700 bg-gold-50 px-1.5 py-0.5 rounded border border-gold-200">
                          {formatDateToEnglish(formIssueDate)}
                        </span>
                      )}
                    </label>
                    <input
                      type="date"
                      required
                      value={toYmd(formIssueDate)}
                      onChange={(e) => {
                        if (e.target.value) {
                          setFormIssueDate(formatDateToEnglish(e.target.value));
                        }
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-navy-900 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Marks and Grade */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-sm">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Marks Obtained (%)
                    </label>
                    <input
                      type="text"
                      value={formMarks}
                      onChange={(e) => setFormMarks(e.target.value)}
                      placeholder="89"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-navy-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Grade Awarded
                    </label>
                    <input
                      type="text"
                      value={formGrade}
                      onChange={(e) => setFormGrade(e.target.value)}
                      placeholder="A"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-navy-900"
                    />
                  </div>
                </div>

                {/* 20 Subjects Box (Part 7.1 & Part 9.2) */}
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h4 className="text-sm font-bold text-navy-900 flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-gold-600" />
                        <span>Curriculum Subjects (20 Subjects Grid)</span>
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Auto-populated from {formCourseName} syllabus. You may edit any subject before printing.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetSubjects}
                      className="text-xs font-bold text-gold-600 hover:text-gold-700 underline"
                    >
                      Reset to Trade Defaults
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                    {Array.from({ length: 20 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 w-4 text-right">
                          {i + 1}.
                        </span>
                        <input
                          type="text"
                          value={formSubjects[i] || ''}
                          onChange={(e) => handleSubjectChange(i, e.target.value)}
                          placeholder={`Subject ${i + 1}`}
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-navy-900"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Signatories Info Note */}
                <div className="p-3.5 rounded-xl bg-gold-50/70 border border-gold-200/80 text-xs text-gold-900 flex items-center justify-between">
                  <div>
                    <strong>Signatories Applied:</strong> Left: {signatories.left_signatory_name} ({signatories.left_signatory_title}) • Right: {signatories.right_signatory_name} ({signatories.right_signatory_title})
                  </div>
                  <span className="text-[10px] text-gold-700 bg-white px-2 py-0.5 rounded border border-gold-300">
                    Auto-Snapshotted
                  </span>
                </div>

                {/* Form Buttons */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsGenerateModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-gold-600 hover:from-gold-500 hover:to-gold-700 text-navy-950 font-bold text-xs shadow-md shadow-gold-500/20 transition-all disabled:opacity-50 flex items-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-navy-950 border-t-transparent rounded-full animate-spin" />
                        <span>Generating...</span>
                      </>
                    ) : (
                      <>
                        <Award className="w-4 h-4" />
                        <span>Issue & Render Certificate</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Status Toggle Modal */}
        {statusToggleCert && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${
                  statusToggleCert.status === 'active'
                    ? 'bg-amber-100 text-amber-600'
                    : 'bg-emerald-100 text-emerald-600'
                }`}
              >
                {statusToggleCert.status === 'active' ? (
                  <ShieldAlert className="w-6 h-6" />
                ) : (
                  <ShieldCheck className="w-6 h-6" />
                )}
              </div>
              <h3 className="text-lg font-bold text-navy-900 text-center font-heading">
                {statusToggleCert.status === 'active' ? 'Revoke Certificate?' : 'Reactivate Certificate?'}
              </h3>
              <p className="text-xs text-slate-500 text-center mt-2 leading-relaxed">
                Certificate ID: <strong className="text-navy-900">{statusToggleCert.certificate_id}</strong> for{' '}
                <strong className="text-slate-800">{statusToggleCert.student_name}</strong>.
                {statusToggleCert.status === 'active'
                  ? ' Revoking this certificate will cause the public verification QR link to display "Not Verified / Revoked".'
                  : ' Reactivating this certificate will restore its "Verified" status on the public portal.'}
              </p>

              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  onClick={() => setStatusToggleCert(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleToggleStatus}
                  className={`px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-md transition-colors ${
                    statusToggleCert.status === 'active'
                      ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-500/20'
                      : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
                  }`}
                >
                  {statusToggleCert.status === 'active' ? 'Yes, Revoke Certificate' : 'Yes, Reactivate'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirmCert && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-navy-900 text-center font-heading">
                Delete Certificate Record
              </h3>
              <p className="text-xs text-slate-500 text-center mt-2 leading-relaxed">
                Are you sure you want to delete certificate <strong className="text-navy-900">{deleteConfirmCert.certificate_id}</strong> issued to{' '}
                <strong className="text-slate-800">{deleteConfirmCert.student_name}</strong>?
                This will permanently remove the record from verification.
              </p>

              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  onClick={() => setDeleteConfirmCert(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteCertificate}
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-500/20 transition-colors"
                >
                  Yes, Delete Record
                </button>
              </div>
            </div>
          </div>
        )}

        {/* On-Demand View / Print / Flat Image Modal */}
        <CertificateModal
          certificate={viewingCertificate}
          onClose={() => setViewingCertificate(null)}
        />
      </div>
    </AdminLayout>
  );
}

export default function CertificatesPage() {
  return (
    <Suspense
      fallback={
        <AdminLayout>
          <div className="p-12 text-center text-slate-400">
            <div className="w-8 h-8 border-3 border-navy-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            Loading Certificates Registry...
          </div>
        </AdminLayout>
      }
    >
      <CertificatesContent />
    </Suspense>
  );
}

