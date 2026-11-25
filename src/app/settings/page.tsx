'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import {
  Settings,
  ShieldCheck,
  Award,
  BookOpen,
  Clock,
  Phone,
  HelpCircle,
  Lock,
  Upload,
  Save,
  CheckCircle,
  AlertTriangle,
  PlusCircle,
  Trash2,
  Edit2,
  X,
  FileCheck,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { DataService } from '@/lib/data-service';
import { useAuth } from '@/context/AuthContext';
import {
  SignatoriesSettings,
  InstituteSettings,
  Course,
} from '@/types';
import {
  DEFAULT_SIGNATORIES,
  DEFAULT_INSTITUTE_SETTINGS,
  DEFAULT_COURSES,
  INSTITUTE_DETAILS,
} from '@/lib/constants';

export default function SettingsPage() {
  const { updatePassword } = useAuth();
  const [activeSection, setActiveSection] = useState<'signatories' | 'courses' | 'institute' | 'faq' | 'security'>('signatories');
  const [loading, setLoading] = useState(true);

  // Signatories State
  const [signatories, setSignatories] = useState<SignatoriesSettings>(DEFAULT_SIGNATORIES);
  const [savingSignatories, setSavingSignatories] = useState(false);

  // Courses State
  const [courses, setCourses] = useState<Course[]>(DEFAULT_COURSES);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseSubjects, setCourseSubjects] = useState<string[]>([]);
  const [courseDuration, setCourseDuration] = useState('');

  // Institute Settings State
  const [institute, setInstitute] = useState<InstituteSettings>(DEFAULT_INSTITUTE_SETTINGS);
  const [savingInstitute, setSavingInstitute] = useState(false);

  // Password State
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  // FAQ Modal State
  const [isFaqModalOpen, setIsFaqModalOpen] = useState(false);
  const [editingFaqIndex, setEditingFaqIndex] = useState<number | null>(null);
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqAnswer, setFaqAnswer] = useState('');
  const [deleteConfirmFaqIndex, setDeleteConfirmFaqIndex] = useState<number | null>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const leftSigInputRef = useRef<HTMLInputElement>(null);
  const rightSigInputRef = useRef<HTMLInputElement>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadAllSettings = async () => {
    try {
      const [sigs, crss, inst] = await Promise.all([
        DataService.getSignatoriesSettings(),
        DataService.getCourses(),
        DataService.getInstituteSettings(),
      ]);
      setSignatories(sigs);
      setCourses(crss);
      setInstitute(inst);
    } catch (err) {
      console.error('Failed to load settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllSettings();
  }, []);

  // 1. Save Signatories
  const handleSaveSignatories = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSignatories(true);
    try {
      await DataService.updateSignatoriesSettings(signatories);
      showToast('Certificate signatories and assets updated! Applied to all future certificates.');
    } catch {
      showToast('Failed to save signatories.', 'error');
    } finally {
      setSavingSignatories(false);
    }
  };

  const handleAssetUpload = async (
    field: keyof SignatoriesSettings,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    try {
      const url = await DataService.uploadFile('certificate-assets', file);
      setSignatories((prev) => ({ ...prev, [field]: url }));
      showToast(`Asset uploaded. Click "Save Signatory Settings" to persist.`);
    } catch {
      showToast('Failed to upload image.', 'error');
    }
  };

  // 2. Course Editing
  const openEditCourseModal = (crs: Course) => {
    setEditingCourse(crs);
    setCourseDuration(crs.duration);
    setCourseSubjects([...crs.subjects]);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;

    try {
      await DataService.updateCourse(editingCourse.id, {
        duration: courseDuration,
        subjects: courseSubjects,
      });
      showToast(`${editingCourse.course_name} curriculum defaults updated!`);
      setEditingCourse(null);
      await loadAllSettings();
    } catch {
      showToast('Failed to update course.', 'error');
    }
  };

  // 3. Institute Info Save
  const handleSaveInstitute = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingInstitute(true);
    try {
      await DataService.updateInstituteSettings(institute);
      showToast('Institute content and timings updated!');
    } catch {
      showToast('Failed to save institute info.', 'error');
    } finally {
      setSavingInstitute(false);
    }
  };

  // 4. FAQ Handling
  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqQuestion.trim() || !faqAnswer.trim()) return;

    const updatedFaqs = [...(institute.faqs || [])];
    if (editingFaqIndex !== null) {
      updatedFaqs[editingFaqIndex] = { question: faqQuestion.trim(), answer: faqAnswer.trim() };
    } else {
      updatedFaqs.push({ question: faqQuestion.trim(), answer: faqAnswer.trim() });
    }

    const updatedInstitute = { ...institute, faqs: updatedFaqs };
    setInstitute(updatedInstitute);
    await DataService.updateInstituteSettings(updatedInstitute);

    showToast('FAQ list updated successfully!');
    setIsFaqModalOpen(false);
  };

  const handleDeleteFaq = async () => {
    if (deleteConfirmFaqIndex === null) return;
    const updatedFaqs = institute.faqs.filter((_, i) => i !== deleteConfirmFaqIndex);
    const updatedInstitute = { ...institute, faqs: updatedFaqs };
    setInstitute(updatedInstitute);
    await DataService.updateInstituteSettings(updatedInstitute);

    showToast('FAQ item deleted.');
    setDeleteConfirmFaqIndex(null);
  };

  // 5. Change Password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters long.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await updatePassword(newPassword);
      if (res.success) {
        showToast('Admin password changed successfully!');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setPasswordError(res.error || 'Failed to update password.');
      }
    } catch {
      setPasswordError('Unexpected error occurred.');
    } finally {
      setSavingPassword(false);
    }
  };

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
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold font-heading text-navy-900">
              Content & System Settings
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage certificate signatories, course syllabi, institute timings, FAQs, and security.
            </p>
          </div>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
          {[
            { id: 'signatories', label: 'Certificate Signatories & Assets', icon: Award },
            { id: 'courses', label: '12 Courses & Syllabi', icon: BookOpen },
            { id: 'institute', label: 'Timings & Contact Details', icon: Clock },
            { id: 'faq', label: 'Public FAQ Items', icon: HelpCircle },
            { id: 'security', label: 'Admin Security', icon: Lock },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id as typeof activeSection)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-navy-900 text-white shadow-md'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-gold-400' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* 1. SIGNATORIES & ASSETS */}
        {activeSection === 'signatories' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
            <div className="p-4 rounded-xl bg-gold-50/70 border border-gold-200/80 text-xs text-gold-900 leading-relaxed">
              <strong className="text-navy-900 block font-bold mb-1">
                Important Snapshot Rule (Part 9.2):
              </strong>
              Updating signatory names, titles, or signature images here applies automatically to all <strong>NEW</strong> certificates issued after this change. Already-issued certificates permanently retain their original signatories recorded at the time of issue.
            </div>

            <form onSubmit={handleSaveSignatories} className="space-y-8">
              {/* Left Signatory (Workshop Incharge) */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-navy-900 text-sm flex items-center gap-2">
                    <Award className="w-4 h-4 text-gold-600" />
                    <span>Left Signatory (Workshop Incharge)</span>
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-navy-50 text-navy-800">
                    Certificate Left Line
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Signatory Name
                    </label>
                    <input
                      type="text"
                      value={signatories.left_signatory_name}
                      onChange={(e) =>
                        setSignatories({ ...signatories, left_signatory_name: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-navy-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Official Designation / Title
                    </label>
                    <input
                      type="text"
                      value={signatories.left_signatory_title}
                      onChange={(e) =>
                        setSignatories({ ...signatories, left_signatory_title: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 text-sm italic focus:outline-none focus:ring-2 focus:ring-navy-900"
                    />
                  </div>
                </div>

                {/* Left Signature Image Upload */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Signature Image (Transparent PNG)
                  </label>
                  <div className="flex items-center gap-4">
                    <div className="w-32 h-16 rounded-xl border border-slate-200 bg-white p-2 flex items-center justify-center">
                      <img
                        src={signatories.left_signature_url}
                        alt="Left Signature"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div>
                      <input
                        ref={leftSigInputRef}
                        type="file"
                        accept="image/png"
                        onChange={(e) => handleAssetUpload('left_signature_url', e)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => leftSigInputRef.current?.click()}
                        className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 shadow-sm"
                      >
                        Upload New Signature (PNG)
                      </button>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Must be transparent background blue signature
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Signatory (Project Incharge) */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-navy-900 text-sm flex items-center gap-2">
                    <Award className="w-4 h-4 text-gold-600" />
                    <span>Right Signatory (Project Incharge)</span>
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-navy-50 text-navy-800">
                    Certificate Right Line
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Signatory Name
                    </label>
                    <input
                      type="text"
                      value={signatories.right_signatory_name}
                      onChange={(e) =>
                        setSignatories({ ...signatories, right_signatory_name: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-navy-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Official Designation / Title
                    </label>
                    <input
                      type="text"
                      value={signatories.right_signatory_title}
                      onChange={(e) =>
                        setSignatories({ ...signatories, right_signatory_title: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 text-sm italic focus:outline-none focus:ring-2 focus:ring-navy-900"
                    />
                  </div>
                </div>

                {/* Right Signature Image Upload */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Signature Image (Transparent PNG)
                  </label>
                  <div className="flex items-center gap-4">
                    <div className="w-32 h-16 rounded-xl border border-slate-200 bg-white p-2 flex items-center justify-center">
                      <img
                        src={signatories.right_signature_url}
                        alt="Right Signature"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div>
                      <input
                        ref={rightSigInputRef}
                        type="file"
                        accept="image/png"
                        onChange={(e) => handleAssetUpload('right_signature_url', e)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => rightSigInputRef.current?.click()}
                        className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 shadow-sm"
                      >
                        Upload New Signature (PNG)
                      </button>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Must be transparent background blue signature
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Stamp & Logo Assets */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
                <h3 className="font-bold text-navy-900 text-sm flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-gold-600" />
                  <span>Certificate Stamp & Logo Assets</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Official Blue Stamp (Transparent Circular PNG)
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="w-20 h-20 rounded-xl border border-slate-200 bg-white p-1 flex items-center justify-center">
                        <img
                          src={signatories.stamp_url}
                          alt="Stamp"
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div>
                        <input
                          ref={stampInputRef}
                          type="file"
                          accept="image/png"
                          onChange={(e) => handleAssetUpload('stamp_url', e)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => stampInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 shadow-sm"
                        >
                          Replace Stamp
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Institute Logo Asset
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="w-20 h-20 rounded-xl border border-slate-200 bg-white p-1 flex items-center justify-center">
                        <img
                          src={signatories.logo_url}
                          alt="Logo"
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div>
                        <input
                          ref={logoInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleAssetUpload('logo_url', e)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => logoInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 shadow-sm"
                        >
                          Replace Logo
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSignatories}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-gold-600 hover:from-gold-500 hover:to-gold-700 text-navy-950 font-bold text-xs shadow-md shadow-gold-500/20 transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSignatories ? 'Saving...' : 'Save Signatory Settings'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* 2. COURSES & SYLLABI */}
        {activeSection === 'courses' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
            <div>
              <h3 className="font-bold text-navy-900 text-base font-heading">
                12 Technical Trades Curriculum
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Each trade defaults to 20 subjects matching the V13 certificate 4x5 subjects grid.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {courses.map((crs) => (
                <div
                  key={crs.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-navy-900 text-sm">
                        {crs.course_name}
                      </span>
                      <span className="text-xs font-semibold text-gold-700 bg-gold-50 px-2 py-0.5 rounded border border-gold-200">
                        {crs.duration}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-2">
                      {crs.subjects.length} Default Subjects Configured
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/70 flex justify-end">
                    <button
                      onClick={() => openEditCourseModal(crs)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold shadow-sm"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-gold-400" />
                      <span>Edit Syllabus (20)</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Course Edit Modal */}
            {editingCourse && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl overflow-hidden border border-slate-200 my-8 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
                  <div className="bg-navy-900 p-5 text-white flex items-center justify-between border-b border-gold-500/30">
                    <div className="flex items-center gap-2.5">
                      <BookOpen className="w-5 h-5 text-gold-400" />
                      <h3 className="font-heading font-bold text-base text-white">
                        Edit {editingCourse.course_name} Defaults
                      </h3>
                    </div>
                    <button
                      onClick={() => setEditingCourse(null)}
                      className="p-1 rounded-lg text-slate-400 hover:text-white"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleSaveCourse} className="p-6 overflow-y-auto space-y-4 flex-1">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Course Standard Duration
                      </label>
                      <input
                        type="text"
                        required
                        value={courseDuration}
                        onChange={(e) => setCourseDuration(e.target.value)}
                        className="w-full max-w-xs px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Default 20 Subjects (Grid for Certificate Generation)
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-4 rounded-xl bg-slate-50 border border-slate-200">
                        {Array.from({ length: 20 }).map((_, i) => (
                          <div key={i} className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold text-slate-400 w-4 text-right">
                              {i + 1}.
                            </span>
                            <input
                              type="text"
                              value={courseSubjects[i] || ''}
                              onChange={(e) => {
                                const updated = [...courseSubjects];
                                updated[i] = e.target.value;
                                setCourseSubjects(updated);
                              }}
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setEditingCourse(null)}
                        className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold shadow"
                      >
                        Save Course Defaults
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. TIMINGS & CONTACT */}
        {activeSection === 'institute' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
            {/* Non-editable Locked Credentials Banner */}
            <div className="p-4 rounded-2xl bg-navy-950 text-white space-y-2 border border-gold-500/40">
              <div className="flex items-center gap-2 text-gold-400 text-xs font-bold">
                <ShieldCheck className="w-4 h-4" />
                <span>Verified Legal Registration (Fixed Credentials)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-1">
                <div>
                  <span className="text-slate-400 block">Owner / Principal:</span>
                  <strong className="text-white text-sm">{INSTITUTE_DETAILS.owner}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Licence Number:</span>
                  <strong className="text-white text-sm font-mono">{INSTITUTE_DETAILS.licenceNo}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Trade Mark Number:</span>
                  <strong className="text-white text-sm font-mono">{INSTITUTE_DETAILS.tradeMarkNo}</strong>
                </div>
              </div>
              <p className="text-[10px] text-slate-400 italic pt-1">
                Note: In compliance with technical education regulations, owner name and licence registrations are legally locked and cannot be altered.
              </p>
            </div>

            <form onSubmit={handleSaveInstitute} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Institute Working Timings
                </label>
                <input
                  type="text"
                  value={institute.timings}
                  onChange={(e) => setInstitute({ ...institute, timings: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Campus Address
                </label>
                <input
                  type="text"
                  value={institute.address}
                  onChange={(e) => setInstitute({ ...institute, address: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Landline Phone
                  </label>
                  <input
                    type="text"
                    value={institute.landline}
                    onChange={(e) => setInstitute({ ...institute, landline: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Primary WhatsApp
                  </label>
                  <input
                    type="text"
                    value={institute.whatsapp1}
                    onChange={(e) => setInstitute({ ...institute, whatsapp1: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Secondary WhatsApp
                  </label>
                  <input
                    type="text"
                    value={institute.whatsapp2}
                    onChange={(e) => setInstitute({ ...institute, whatsapp2: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={savingInstitute}
                  className="px-6 py-2.5 rounded-xl bg-navy-900 text-white font-bold text-xs shadow hover:bg-navy-800 disabled:opacity-50 flex items-center gap-2"
                >
                  <Save className="w-4 h-4 text-gold-400" />
                  <span>{savingInstitute ? 'Saving...' : 'Save Institute Details'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* 4. PUBLIC FAQ ITEMS */}
        {activeSection === 'faq' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-navy-900 text-base font-heading">
                  Frequently Asked Questions
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Displayed on the public website Home and Admission guidance sections.
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingFaqIndex(null);
                  setFaqQuestion('');
                  setFaqAnswer('');
                  setIsFaqModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold shadow hover:bg-navy-800"
              >
                <PlusCircle className="w-4 h-4 text-gold-400" />
                <span>Add Question</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {(institute.faqs || []).map((faq, index) => (
                <div key={index} className="py-4 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h4 className="font-bold text-sm text-navy-900">
                      {index + 1}. {faq.question}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => {
                        setEditingFaqIndex(index);
                        setFaqQuestion(faq.question);
                        setFaqAnswer(faq.answer);
                        setIsFaqModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteConfirmFaqIndex(index)}
                      className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add / Edit FAQ Modal */}
            {isFaqModalOpen && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl p-6 border border-slate-200">
                  <h3 className="font-bold text-navy-900 text-base font-heading mb-4">
                    {editingFaqIndex !== null ? 'Edit FAQ Item' : 'Add New FAQ Question'}
                  </h3>
                  <form onSubmit={handleSaveFaq} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Question
                      </label>
                      <input
                        type="text"
                        required
                        value={faqQuestion}
                        onChange={(e) => setFaqQuestion(e.target.value)}
                        placeholder="e.g. Will I receive a certificate?"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Answer
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={faqAnswer}
                        onChange={(e) => setFaqAnswer(e.target.value)}
                        placeholder="Provide clear concise answer..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsFaqModalOpen(false)}
                        className="px-4 py-2 rounded-xl border text-xs font-bold text-slate-600"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold shadow"
                      >
                        Save FAQ
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Delete FAQ Modal */}
            {deleteConfirmFaqIndex !== null && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-6 border border-slate-200">
                  <h3 className="font-bold text-navy-900 text-base text-center">Delete FAQ Question?</h3>
                  <p className="text-xs text-slate-500 text-center mt-2">
                    Are you sure you want to remove this question from the public website?
                  </p>
                  <div className="mt-6 flex justify-center gap-3">
                    <button
                      onClick={() => setDeleteConfirmFaqIndex(null)}
                      className="px-4 py-2 rounded-xl border text-xs font-bold text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleDeleteFaq}
                      className="px-5 py-2 rounded-xl bg-red-600 text-white text-xs font-bold shadow"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 5. ADMIN SECURITY */}
        {activeSection === 'security' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6 max-w-xl">
            <div>
              <h3 className="font-bold text-navy-900 text-base font-heading">
                Change Admin Password
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Update the master administrative password for this control panel session.
              </p>
            </div>

            {passwordError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900"
                />
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="w-full py-3 px-4 rounded-xl font-bold text-xs text-navy-950 bg-gradient-to-r from-gold-400 to-gold-600 hover:from-gold-500 hover:to-gold-700 shadow-md shadow-gold-500/20 transition-all disabled:opacity-50"
              >
                {savingPassword ? 'Updating Password...' : 'Change Password'}
              </button>
            </form>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
