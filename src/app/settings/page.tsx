'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  FileText,
  Share2,
  ArrowRight,
  Sparkles,
  Building,
  Globe,
  MessageCircle,
  ExternalLink,
  MapPin,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { DataService } from '@/lib/data-service';
import { useAuth } from '@/context/AuthContext';
import { useSupabaseSync } from '@/hooks/useSupabaseSync';
import {
  SignatoriesSettings,
  InstituteSettings,
} from '@/types';
import {
  DEFAULT_SIGNATORIES,
  DEFAULT_INSTITUTE_SETTINGS,
} from '@/lib/constants';

export default function SettingsPage() {
  const router = useRouter();
  const { updatePassword } = useAuth();
  const [activeSection, setActiveSection] = useState<
    'institute' | 'contact' | 'content' | 'faq' | 'signatories' | 'security'
  >('institute');
  const [loading, setLoading] = useState(true);

  // Signatories State
  const [signatories, setSignatoriesState] = useState<SignatoriesSettings>(DEFAULT_SIGNATORIES);
  const [savingSignatories, setSavingSignatories] = useState(false);

  // Institute Settings State (All Editable!)
  const [institute, setInstituteState] = useState<InstituteSettings>(DEFAULT_INSTITUTE_SETTINGS);
  const [savingInstitute, setSavingInstitute] = useState(false);

  const dirtySignatoriesRef = useRef(false);
  const dirtyInstituteRef = useRef(false);

  const setSignatories: React.Dispatch<React.SetStateAction<SignatoriesSettings>> = (val) => {
    dirtySignatoriesRef.current = true;
    setSignatoriesState(val);
  };

  const setInstitute: React.Dispatch<React.SetStateAction<InstituteSettings>> = (val) => {
    dirtyInstituteRef.current = true;
    setInstituteState(val);
  };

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

  // Toast State
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const leftSigInputRef = useRef<HTMLInputElement>(null);
  const rightSigInputRef = useRef<HTMLInputElement>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadAllSettings = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const [sigs, inst] = await Promise.all([
        DataService.getSignatoriesSettings(),
        DataService.getInstituteSettings(),
      ]);
      if (!silent || !dirtySignatoriesRef.current) {
        dirtySignatoriesRef.current = false;
        setSignatoriesState(sigs);
      }
      if (!silent || !dirtyInstituteRef.current) {
        dirtyInstituteRef.current = false;
        setInstituteState(inst);
      }
    } catch (err) {
      console.error('Failed to load settings:', err);
      if (!silent) showToast('Failed to load settings from Supabase.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllSettings();
  }, [loadAllSettings]);

  useSupabaseSync(['settings'], () => {
    if (!savingInstitute && !savingSignatories) {
      loadAllSettings(true);
    }
  });

  // 1. Save Signatories
  const handleSaveSignatories = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSignatories(true);
    try {
      await DataService.updateSignatoriesSettings(signatories);
      const freshSigs = await DataService.getSignatoriesSettings();
      dirtySignatoriesRef.current = false;
      setSignatoriesState(freshSigs);
      router.refresh();
      showToast('Certificate signatories and assets saved! Applied to all future certificates.');
    } catch (err) {
      console.error(err);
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
      showToast('Asset uploaded successfully. Click "Save Signatory Settings" to persist.');
    } catch (err) {
      console.error(err);
      showToast('Failed to upload asset image.', 'error');
    }
  };

  // 2. Save Institute / Contact / Content Info
  const handleSaveInstitute = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingInstitute(true);
    try {
      await DataService.updateInstituteSettings(institute);
      const freshInstitute = await DataService.getInstituteSettings();
      dirtyInstituteRef.current = false;
      setInstituteState(freshInstitute);
      router.refresh();
      showToast('Website content and institute settings updated successfully!');
    } catch (err) {
      console.error(err);
      showToast('Failed to save settings to Supabase.', 'error');
    } finally {
      setSavingInstitute(false);
    }
  };

  // 3. FAQ Handlers
  const openAddFaqModal = () => {
    setEditingFaqIndex(null);
    setFaqQuestion('');
    setFaqAnswer('');
    setIsFaqModalOpen(true);
  };

  const openEditFaqModal = (index: number) => {
    const item = institute.faqs[index];
    if (!item) return;
    setEditingFaqIndex(index);
    setFaqQuestion(item.question);
    setFaqAnswer(item.answer);
    setIsFaqModalOpen(true);
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqQuestion.trim() || !faqAnswer.trim()) {
      showToast('Please provide both question and answer.', 'error');
      return;
    }

    const updatedFaqs = [...(institute.faqs || [])];
    if (editingFaqIndex !== null) {
      updatedFaqs[editingFaqIndex] = { question: faqQuestion.trim(), answer: faqAnswer.trim() };
    } else {
      updatedFaqs.push({ question: faqQuestion.trim(), answer: faqAnswer.trim() });
    }

    const updatedInstitute = { ...institute, faqs: updatedFaqs };

    try {
      await DataService.updateInstituteSettings(updatedInstitute);
      const freshInstitute = await DataService.getInstituteSettings();
      dirtyInstituteRef.current = false;
      setInstituteState(freshInstitute);
      router.refresh();
      showToast('FAQ items saved successfully!');
      setIsFaqModalOpen(false);
    } catch (err) {
      console.error(err);
      showToast('Failed to save FAQ to Supabase.', 'error');
    }
  };

  const handleDeleteFaq = async () => {
    if (deleteConfirmFaqIndex === null) return;
    const updatedFaqs = institute.faqs.filter((_, i) => i !== deleteConfirmFaqIndex);
    const updatedInstitute = { ...institute, faqs: updatedFaqs };

    try {
      await DataService.updateInstituteSettings(updatedInstitute);
      const freshInstitute = await DataService.getInstituteSettings();
      dirtyInstituteRef.current = false;
      setInstituteState(freshInstitute);
      router.refresh();
      showToast('FAQ item deleted.');
      setDeleteConfirmFaqIndex(null);
    } catch (err) {
      console.error(err);
      showToast('Failed to delete FAQ.', 'error');
    }
  };

  // 4. Change Password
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
    } catch (err: any) {
      setPasswordError(err.message || 'Unexpected error occurred.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Toast Alert */}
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
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-gold-50 text-gold-700 border border-gold-200/60">
              <Settings className="w-5 h-5 text-gold-600" />
            </span>
            <div>
              <h2 className="text-xl font-bold font-heading text-navy-900">
                Content & Website Control
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Full dynamic control: edit owner, licence, phones, website copy, FAQs, and certificate signatories.
              </p>
            </div>
          </div>

          <Link
            href="/courses"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
          >
            <BookOpen className="w-4 h-4 text-gold-600" />
            <span>Manage Courses Tab</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </Link>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
          {[
            { id: 'institute', label: 'Institute & Legal Info', icon: Building },
            { id: 'contact', label: 'Phones & Social Links', icon: Phone },
            { id: 'content', label: 'Website Copy & Text', icon: Globe },
            { id: 'faq', label: 'Public FAQ Items', icon: HelpCircle },
            { id: 'signatories', label: 'Certificate Signatories & Assets', icon: Award },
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

        {/* ======================================================== */}
        {/* 1. INSTITUTE & LEGAL INFO (ALL EDITABLE!)                */}
        {/* ======================================================== */}
        {activeSection === 'institute' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-bold text-navy-900 text-base font-heading flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-gold-600" />
                  <span>Institute Legal Registration & Operating Details</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  All fields below are completely editable. Changes update the public website immediately upon saving.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveInstitute} className="space-y-5">
              {/* Institute Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Institute Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={institute.name}
                  onChange={(e) => setInstitute({ ...institute, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:ring-2 focus:ring-gold-400 focus:outline-none"
                />
              </div>

              {/* Owner, Licence, Trademark */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Owner / Principal Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={institute.owner}
                    onChange={(e) => setInstitute({ ...institute, owner: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Displayed on credentials & certificates.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Government Licence Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={institute.licence_no}
                    onChange={(e) => setInstitute({ ...institute, licence_no: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono font-semibold"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Default: H.213918-6</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Trade Mark Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={institute.trademark_no}
                    onChange={(e) => setInstitute({ ...institute, trademark_no: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono font-semibold"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Default: 909294</p>
                </div>
              </div>

              {/* Address */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Campus Physical Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={institute.address}
                  onChange={(e) => setInstitute({ ...institute, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:ring-2 focus:ring-gold-400 focus:outline-none"
                />
              </div>

              {/* Google Maps Place Link */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-gold-600" />
                    <span>Google Maps Place Link</span>
                  </label>
                  {institute.map_url && (
                    <a
                      href={institute.map_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-semibold text-gold-600 hover:text-gold-700 underline inline-flex items-center gap-1"
                    >
                      <span>Preview Location on Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <input
                  type="url"
                  value={institute.map_url || ''}
                  onChange={(e) => setInstitute({ ...institute, map_url: e.target.value })}
                  placeholder="https://www.google.com/maps/place/..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono focus:ring-2 focus:ring-gold-400 focus:outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Editable Google Maps business profile URL for Kot Addu campus. Used by the public website Contact page map.
                </p>
              </div>

              {/* Working Timings */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Institute Working Timings <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={institute.timings}
                  onChange={(e) => setInstitute({ ...institute, timings: e.target.value })}
                  placeholder="e.g. Mon–Sat 8:00 AM – 5:00 PM"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:ring-2 focus:ring-gold-400 focus:outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Current default is "Mon–Sat 8:00 AM – 5:00 PM". Never hardcoded — completely editable by admin.
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={savingInstitute}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-gold-600 hover:from-gold-500 hover:to-gold-700 text-navy-950 font-bold text-xs shadow-md shadow-gold-500/20 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingInstitute ? 'Saving to Supabase...' : 'Save Institute Details'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ======================================================== */}
        {/* 2. PHONES, WHATSAPP & SOCIAL LINKS                       */}
        {/* ======================================================== */}
        {activeSection === 'contact' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
            <div>
              <h3 className="font-bold text-navy-900 text-base font-heading flex items-center gap-2">
                <Phone className="w-5 h-5 text-gold-600" />
                <span>Contact Phones, WhatsApp & Social Channels</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Official contact numbers for student inquiries, admissions, and employer verifications.
              </p>
            </div>

            <form onSubmit={handleSaveInstitute} className="space-y-6">
              {/* Phone Numbers */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <h4 className="font-bold text-navy-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-gold-600" />
                  <span>Telephone & WhatsApp Lines</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Landline Telephone
                    </label>
                    <input
                      type="text"
                      value={institute.landline}
                      onChange={(e) => setInstitute({ ...institute, landline: e.target.value })}
                      placeholder="+92 66 2240999"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono font-semibold"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">Default: +92 66 2240999</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Primary WhatsApp (Admissions)
                    </label>
                    <input
                      type="text"
                      value={institute.whatsapp1}
                      onChange={(e) => setInstitute({ ...institute, whatsapp1: e.target.value })}
                      placeholder="+92 314 4037212"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono font-semibold text-emerald-700"
                    />
                    <p className="text-[10px] text-emerald-600 font-semibold mt-1">Verified: +92 314 4037212</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Secondary WhatsApp (Desk)
                    </label>
                    <input
                      type="text"
                      value={institute.whatsapp2}
                      onChange={(e) => setInstitute({ ...institute, whatsapp2: e.target.value })}
                      placeholder="+92 333 4060028"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono font-semibold"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">Default: +92 333 4060028</p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Floating WhatsApp Button Number (Public Website)
                  </label>
                  <input
                    type="text"
                    value={institute.floating_whatsapp || institute.whatsapp1}
                    onChange={(e) => setInstitute({ ...institute, floating_whatsapp: e.target.value })}
                    placeholder="+92 314 4037212"
                    className="w-full max-w-sm px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono font-semibold"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Visitors clicking the bottom-right WhatsApp bubble on the website will connect to this number.
                  </p>
                </div>
              </div>

              {/* Social Channels */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <h4 className="font-bold text-navy-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 text-gold-600" />
                  <span>Social Media Profiles</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Facebook Page URL
                    </label>
                    <input
                      type="url"
                      value={institute.social_links?.facebook || ''}
                      onChange={(e) =>
                        setInstitute({
                          ...institute,
                          social_links: {
                            ...institute.social_links,
                            facebook: e.target.value,
                          },
                        })
                      }
                      placeholder="https://facebook.com/almuntazirttc"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Instagram Profile URL
                    </label>
                    <input
                      type="url"
                      value={institute.social_links?.instagram || ''}
                      onChange={(e) =>
                        setInstitute({
                          ...institute,
                          social_links: {
                            ...institute.social_links,
                            instagram: e.target.value,
                          },
                        })
                      }
                      placeholder="https://instagram.com/almuntazirttc"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      YouTube Channel URL
                    </label>
                    <input
                      type="url"
                      value={institute.social_links?.youtube || ''}
                      onChange={(e) =>
                        setInstitute({
                          ...institute,
                          social_links: {
                            ...institute.social_links,
                            youtube: e.target.value,
                          },
                        })
                      }
                      placeholder="https://youtube.com/@almuntazirttc"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      TikTok / Additional Link
                    </label>
                    <input
                      type="url"
                      value={institute.social_links?.tiktok || ''}
                      onChange={(e) =>
                        setInstitute({
                          ...institute,
                          social_links: {
                            ...institute.social_links,
                            tiktok: e.target.value,
                          },
                        })
                      }
                      placeholder="https://tiktok.com/@almuntazirttc"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingInstitute}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-gold-600 hover:from-gold-500 hover:to-gold-700 text-navy-950 font-bold text-xs shadow-md shadow-gold-500/20 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingInstitute ? 'Saving to Supabase...' : 'Save Phone & Social Settings'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ======================================================== */}
        {/* 3. WEBSITE COPY & CONTENT                                */}
        {/* ======================================================== */}
        {activeSection === 'content' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
            <div>
              <h3 className="font-bold text-navy-900 text-base font-heading flex items-center gap-2">
                <Globe className="w-5 h-5 text-gold-600" />
                <span>Public Website Copy & Content</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Edit the text of hero sections, about summaries, and footer descriptions rendered on the live website.
              </p>
            </div>

            <form onSubmit={handleSaveInstitute} className="space-y-5">
              {/* Hero Headline */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Hero Section Headline
                </label>
                <input
                  type="text"
                  value={institute.hero_headline || ''}
                  onChange={(e) => setInstitute({ ...institute, hero_headline: e.target.value })}
                  placeholder="e.g. Premier Technical Training & Trade Center in Kot Addu"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:ring-2 focus:ring-gold-400 focus:outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-1">Main banner headline displayed at the top of the homepage.</p>
              </div>

              {/* Hero Subtext */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Hero Section Subtext / Pitch
                </label>
                <textarea
                  rows={3}
                  value={institute.hero_subtext || ''}
                  onChange={(e) => setInstitute({ ...institute, hero_subtext: e.target.value })}
                  placeholder="e.g. Empowering youth with certified technical trade skills, government-licensed trade tests, and direct international employment pathways."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-gold-400 focus:outline-none leading-relaxed"
                />
              </div>

              {/* About Section Text */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  About Section Text (Institute Story & Mission)
                </label>
                <textarea
                  rows={4}
                  value={institute.about_text || ''}
                  onChange={(e) => setInstitute({ ...institute, about_text: e.target.value })}
                  placeholder="Detailed description of the institute, facilities, and mission..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-gold-400 focus:outline-none leading-relaxed"
                />
              </div>

              {/* Footer Text */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Footer Description & Legal Notice
                </label>
                <textarea
                  rows={2}
                  value={institute.footer_text || ''}
                  onChange={(e) => setInstitute({ ...institute, footer_text: e.target.value })}
                  placeholder="Text displayed at the very bottom of every page..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-gold-400 focus:outline-none leading-relaxed"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={savingInstitute}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-gold-600 hover:from-gold-500 hover:to-gold-700 text-navy-950 font-bold text-xs shadow-md shadow-gold-500/20 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingInstitute ? 'Saving to Supabase...' : 'Save Website Copy'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ======================================================== */}
        {/* 4. PUBLIC FAQ ITEMS                                      */}
        {/* ======================================================== */}
        {activeSection === 'faq' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-navy-900 text-base font-heading">
                  Frequently Asked Questions (FAQ)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Questions displayed on the public website accordion. Admin can add, edit, or delete items.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddFaqModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold shadow-sm"
              >
                <PlusCircle className="w-3.5 h-3.5 text-gold-400" />
                <span>Add FAQ Item</span>
              </button>
            </div>

            <div className="space-y-3">
              {(institute.faqs || []).length === 0 ? (
                <div className="p-8 text-center text-slate-400 border border-dashed rounded-xl">
                  <HelpCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs">No FAQ items defined. Click "Add FAQ Item" to create one.</p>
                </div>
              ) : (
                institute.faqs.map((faq, index) => (
                  <div
                    key={index}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-gold-100 text-gold-800 text-[11px] font-bold flex items-center justify-center flex-shrink-0">
                          {index + 1}
                        </span>
                        <h4 className="font-bold text-navy-900 text-xs">{faq.question}</h4>
                      </div>
                      <p className="text-xs text-slate-600 pl-7 leading-relaxed">{faq.answer}</p>
                    </div>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => openEditFaqModal(index)}
                        className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                        title="Edit FAQ"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirmFaqIndex(index)}
                        className="p-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600"
                        title="Delete FAQ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* FAQ Add / Edit Modal */}
            {isFaqModalOpen && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="font-heading font-bold text-base text-navy-900">
                      {editingFaqIndex !== null ? 'Edit FAQ Item' : 'Add New FAQ Item'}
                    </h3>
                    <button
                      onClick={() => setIsFaqModalOpen(false)}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <form onSubmit={handleSaveFaq} className="space-y-4 mt-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Question <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={faqQuestion}
                        onChange={(e) => setFaqQuestion(e.target.value)}
                        placeholder="e.g. What is the duration of welding courses?"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium focus:ring-2 focus:ring-gold-400 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Answer <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={faqAnswer}
                        onChange={(e) => setFaqAnswer(e.target.value)}
                        placeholder="Detailed answer for website visitors..."
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-gold-400 focus:outline-none leading-relaxed"
                      />
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setIsFaqModalOpen(false)}
                        className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50"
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

            {/* FAQ Delete Confirm Modal */}
            {deleteConfirmFaqIndex !== null && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-6 border border-slate-200">
                  <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-4">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <h3 className="font-heading font-bold text-base text-navy-900">
                    Delete this FAQ item?
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    "{institute.faqs[deleteConfirmFaqIndex]?.question}"
                  </p>

                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      onClick={() => setDeleteConfirmFaqIndex(null)}
                      className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleDeleteFaq}
                      className="px-5 py-2 rounded-xl bg-red-600 text-white text-xs font-bold shadow"
                    >
                      Delete Item
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* 5. CERTIFICATE SIGNATORIES & ASSETS                      */}
        {/* ======================================================== */}
        {activeSection === 'signatories' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
            <div className="p-4 rounded-xl bg-gold-50/70 border border-gold-200/80 text-xs text-gold-900 leading-relaxed">
              <strong className="text-navy-900 block font-bold mb-1">
                Official Certificate Layout Configuration:
              </strong>
              These signatories, transparent PNG signatures, official stamp, and institute logo are drawn onto every generated certificate. Updating them updates future certificate templates immediately.
            </div>

            <form onSubmit={handleSaveSignatories} className="space-y-6">
              {/* Signatories Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left Signatory */}
                <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-navy-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-gold-600" />
                      <span>Left Signatory (Default: Workshop Incharge)</span>
                    </h4>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Signatory Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={signatories.left_signatory_name}
                      onChange={(e) =>
                        setSignatories({ ...signatories, left_signatory_name: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-navy-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Signatory Title / Designation
                    </label>
                    <input
                      type="text"
                      required
                      value={signatories.left_signatory_title}
                      onChange={(e) =>
                        setSignatories({ ...signatories, left_signatory_title: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Signature Image (Transparent PNG recommended)
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="w-28 h-14 rounded-xl border border-slate-200 bg-white p-1 flex items-center justify-center">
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
                          accept="image/*"
                          onChange={(e) => handleAssetUpload('left_signature_url', e)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => leftSigInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 shadow-sm"
                        >
                          Replace Signature
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Signatory */}
                <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-navy-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-gold-600" />
                      <span>Right Signatory (Default: Project Incharge)</span>
                    </h4>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Signatory Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={signatories.right_signatory_name}
                      onChange={(e) =>
                        setSignatories({ ...signatories, right_signatory_name: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-navy-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Signatory Title / Designation
                    </label>
                    <input
                      type="text"
                      required
                      value={signatories.right_signatory_title}
                      onChange={(e) =>
                        setSignatories({ ...signatories, right_signatory_title: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Signature Image (Transparent PNG recommended)
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="w-28 h-14 rounded-xl border border-slate-200 bg-white p-1 flex items-center justify-center">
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
                          accept="image/*"
                          onChange={(e) => handleAssetUpload('right_signature_url', e)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => rightSigInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 shadow-sm"
                        >
                          Replace Signature
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Stamp and Logo Row */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
                <h4 className="font-bold text-navy-900 text-xs uppercase tracking-wider">
                  Official Stamp & Institute Logo Assets
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Official Stamp Asset (Circular Blue Seal)
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="w-20 h-20 rounded-xl border border-slate-200 bg-white p-1 flex items-center justify-center overflow-hidden shadow-inner">
                        <img
                          src={signatories.stamp_url || '/assets/stamp.png'}
                          alt="Official Stamp"
                          className="max-h-full max-w-full object-contain"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = '/assets/stamp.png';
                          }}
                        />
                      </div>
                      <div>
                        <input
                          ref={stampInputRef}
                          type="file"
                          accept="image/*"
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
                      Institute Logo Asset (Transparent Crest)
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="w-20 h-20 rounded-xl border border-slate-200 bg-white p-1 flex items-center justify-center overflow-hidden shadow-inner">
                        <img
                          src={
                            signatories.logo_url && !signatories.logo_url.includes('1796028779033-hfcwnk6')
                              ? signatories.logo_url
                              : '/assets/logo.png'
                          }
                          alt="Institute Logo"
                          className="max-h-full max-w-full object-contain"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = '/assets/logo.png';
                          }}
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

        {/* ======================================================== */}
        {/* 6. ADMIN SECURITY                                        */}
        {/* ======================================================== */}
        {activeSection === 'security' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
            <div>
              <h3 className="font-bold text-navy-900 text-base font-heading flex items-center gap-2">
                <Lock className="w-5 h-5 text-gold-600" />
                <span>Admin Account Security</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Update the password for your Supabase administrator authentication account.
              </p>
            </div>

            <form onSubmit={handleChangePassword} className="max-w-md space-y-4">
              {passwordError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  New Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-gold-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Confirm New Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-gold-400 focus:outline-none"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="w-full py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs shadow-md transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4 text-gold-400" />
                  <span>{savingPassword ? 'Updating Password...' : 'Update Admin Password'}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}