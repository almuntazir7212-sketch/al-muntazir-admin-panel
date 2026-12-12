'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  PlusCircle,
  Search,
  Edit2,
  Trash2,
  ChevronUp,
  ChevronDown,
  Upload,
  X,
  CheckCircle,
  AlertTriangle,
  Eye,
  ImageIcon,
  Save,
  Clock,
  Layers,
  Sparkles,
  Check,
  RefreshCw,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { DataService } from '@/lib/data-service';
import { useSupabaseSync } from '@/hooks/useSupabaseSync';
import { Course } from '@/types';

export default function CoursesPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Add / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseName, setCourseName] = useState('');
  const [duration, setDuration] = useState('');
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [subjects, setSubjects] = useState<string[]>(Array(20).fill(''));
  const [isSaving, setIsSaving] = useState(false);

  // Subject Preview Modal State
  const [previewCourse, setPreviewCourse] = useState<Course | null>(null);

  // Delete Confirm Modal State
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Toast State
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadCourses = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const data = await DataService.getCourses();
      setCourses(data);
    } catch (err) {
      console.error('Failed to load courses:', err);
      if (!silent) showToast('Failed to load courses from Supabase.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  useSupabaseSync(['courses'], () => loadCourses(true));

  // Filter courses
  const filteredCourses = courses.filter((c) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      c.course_name.toLowerCase().includes(q) ||
      c.duration.toLowerCase().includes(q)
    );
  });

  // Open Add Modal
  const openAddModal = () => {
    setEditingCourse(null);
    setCourseName('');
    setDuration('3 Months');
    setDisplayOrder(courses.length + 1);
    setIsActive(true);
    setPhotoUrl('');
    setPhotoFile(null);
    setPhotoPreview('');
    // Default 20 slots
    setSubjects(Array(20).fill(''));
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (course: Course) => {
    setEditingCourse(course);
    setCourseName(course.course_name);
    setDuration(course.duration);
    setDisplayOrder(course.display_order ?? 1);
    setIsActive(course.is_active ?? true);
    setPhotoUrl(course.photo_url || '');
    setPhotoFile(null);
    setPhotoPreview(course.photo_url || '');

    // Ensure 20 slots minimum for certificate layout compatibility
    const currentSubjects = Array.isArray(course.subjects) ? [...course.subjects] : [];
    while (currentSubjects.length < 20) {
      currentSubjects.push('');
    }
    setSubjects(currentSubjects);
    setIsModalOpen(true);
  };

  // Handle Photo File Pick
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  // Handle Save (Add or Edit)
  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseName.trim()) {
      showToast('Course name is required.', 'error');
      return;
    }
    if (!duration.trim()) {
      showToast('Course duration is required.', 'error');
      return;
    }

    setIsSaving(true);
    try {
      let uploadedPhotoUrl = photoUrl;

      // If a new photo file was picked, upload to course-photos bucket
      if (photoFile) {
        uploadedPhotoUrl = await DataService.uploadFile('course-photos', photoFile, 'courses');
      }

      // Clean subjects: trim strings, keep valid ones, or pad to 20
      const cleanedSubjects = subjects.map((s) => s.trim()).filter((s) => s.length > 0);

      if (editingCourse) {
        // Update existing course
        await DataService.updateCourse(editingCourse.id, {
          course_name: courseName.trim(),
          duration: duration.trim(),
          subjects: cleanedSubjects,
          photo_url: uploadedPhotoUrl,
          display_order: Number(displayOrder),
          is_active: isActive,
        });
        showToast(`Course "${courseName}" updated successfully!`);
      } else {
        // Add new course
        await DataService.addCourse({
          course_name: courseName.trim(),
          duration: duration.trim(),
          subjects: cleanedSubjects,
          photo_url: uploadedPhotoUrl,
          display_order: Number(displayOrder),
          is_active: isActive,
        });
        showToast(`New course "${courseName}" added successfully!`);
      }

      setIsModalOpen(false);
      await loadCourses(true);
      router.refresh();
    } catch (err: any) {
      console.error('Error saving course:', err);
      showToast(err.message || 'Failed to save course.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Delete
  const handleDeleteCourse = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await DataService.deleteCourse(deleteTarget.id, deleteTarget.photo_url);
      showToast(`Course "${deleteTarget.course_name}" deleted permanently.`);
      setDeleteTarget(null);
      await loadCourses(true);
      router.refresh();
    } catch (err: any) {
      console.error('Failed to delete course:', err);
      showToast(err.message || 'Failed to delete course.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  // Handle Move Up / Down
  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const visibleItem = filteredCourses[index];
    if (!visibleItem) return;
    const realIndex = courses.findIndex((c) => c.id === visibleItem.id);
    if (realIndex === -1) return;

    const targetIndex = direction === 'up' ? realIndex - 1 : realIndex + 1;
    if (targetIndex < 0 || targetIndex >= courses.length) return;

    const newCourses = [...courses];
    const temp = newCourses[realIndex];
    newCourses[realIndex] = newCourses[targetIndex];
    newCourses[targetIndex] = temp;

    const reorderedWithIndex = newCourses.map((c, idx) => ({
      ...c,
      display_order: idx + 1,
    }));

    setCourses(reorderedWithIndex);
    try {
      await DataService.updateCourseOrder(reorderedWithIndex);
      showToast('Course order updated.');
      router.refresh();
    } catch (err) {
      console.error('Failed to update course order:', err);
      showToast('Failed to save updated order.', 'error');
      await loadCourses(true);
    }
  };

  // Toggle course active status directly
  const handleToggleActive = async (course: Course) => {
    const newStatus = !(course.is_active ?? true);
    try {
      await DataService.updateCourse(course.id, { is_active: newStatus });
      setCourses((prev) =>
        prev.map((c) => (c.id === course.id ? { ...c, is_active: newStatus } : c))
      );
      showToast(`Course "${course.course_name}" marked as ${newStatus ? 'Active' : 'Inactive'}.`);
      await loadCourses(true);
      router.refresh();
    } catch (err) {
      console.error('Failed to toggle course active status:', err);
      showToast('Failed to update status.', 'error');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Toast */}
        {toast && (
          <div
            className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 transition-all text-sm font-medium ${
              toast.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-red-50 text-red-800 border-red-200'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        {/* Top Control Bar */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-gold-50 text-gold-700 border border-gold-200/60">
                <BookOpen className="w-5 h-5 text-gold-600" />
              </span>
              <div>
                <h2 className="text-xl font-bold font-heading text-navy-900">
                  Course Curriculum & Trades
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Manage all technical trades, 20-subject certificate syllabi, photos, and live active status.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => loadCourses()}
              disabled={loading}
              className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-navy-900 hover:bg-slate-50 transition-colors"
              title="Refresh Courses"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-gold-600 hover:from-gold-500 hover:to-gold-700 text-navy-950 font-bold text-xs shadow-md shadow-gold-500/20 transition-all hover:scale-102"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Add New Course</span>
            </button>
          </div>
        </div>

        {/* Filter and Stats Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search courses by name or duration..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-gold-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-500 self-end sm:self-auto">
            <span>
              Total Trades: <strong className="text-navy-900">{courses.length}</strong>
            </span>
            <span>•</span>
            <span>
              Active:{' '}
              <strong className="text-emerald-600">
                {courses.filter((c) => c.is_active !== false).length}
              </strong>
            </span>
          </div>
        </div>

        {/* Courses Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              <div className="inline-block w-8 h-8 border-3 border-gold-500 border-t-transparent rounded-full animate-spin mb-3" />
              <p>Loading course directory from Supabase...</p>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="font-bold text-navy-900 text-base">No Courses Found</h3>
              <p className="text-xs text-slate-500 mt-1">
                {searchQuery
                  ? 'No trade matched your search criteria.'
                  : 'Get started by creating your first technical training course.'}
              </p>
              {!searchQuery && (
                <button
                  onClick={openAddModal}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold"
                >
                  <PlusCircle className="w-4 h-4 text-gold-400" />
                  <span>Add First Course</span>
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase font-bold tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4 w-20 text-center">Order</th>
                    <th className="py-3.5 px-4 w-16">Photo</th>
                    <th className="py-3.5 px-4">Course Name</th>
                    <th className="py-3.5 px-4">Duration</th>
                    <th className="py-3.5 px-4">Curriculum (Subjects)</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCourses.map((course, idx) => {
                    const subjectsCount = Array.isArray(course.subjects) ? course.subjects.length : 0;
                    const isFirst = idx === 0;
                    const isLast = idx === filteredCourses.length - 1;

                    return (
                      <tr
                        key={course.id}
                        className="hover:bg-slate-50/80 transition-colors group"
                      >
                        {/* Order & Up/Down */}
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <span className="font-mono font-bold text-slate-400 text-xs w-5">
                              {course.display_order ?? idx + 1}
                            </span>
                            <div className="flex flex-col">
                              <button
                                onClick={() => handleMove(idx, 'up')}
                                disabled={isFirst}
                                className="p-0.5 text-slate-400 hover:text-navy-900 disabled:opacity-20 disabled:hover:text-slate-400 transition-colors"
                                title="Move Up"
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleMove(idx, 'down')}
                                disabled={isLast}
                                className="p-0.5 text-slate-400 hover:text-navy-900 disabled:opacity-20 disabled:hover:text-slate-400 transition-colors"
                                title="Move Down"
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </td>

                        {/* Photo Thumbnail */}
                        <td className="py-3.5 px-4">
                          <div className="w-12 h-12 rounded-xl border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center relative flex-shrink-0">
                            {course.photo_url ? (
                              <img
                                src={course.photo_url}
                                alt={course.course_name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <BookOpen className="w-5 h-5 text-slate-300" />
                            )}
                          </div>
                        </td>

                        {/* Name */}
                        <td className="py-3.5 px-4 font-bold text-navy-900 text-sm">
                          <div>
                            <span>{course.course_name}</span>
                            <span className="block text-[11px] font-normal text-slate-400 mt-0.5">
                              Trade Code: {course.id.substring(0, 8)}
                            </span>
                          </div>
                        </td>

                        {/* Duration */}
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-navy-50 text-navy-900 font-semibold text-xs border border-navy-100">
                            <Clock className="w-3.5 h-3.5 text-gold-600" />
                            <span>{course.duration}</span>
                          </span>
                        </td>

                        {/* Subjects Count */}
                        <td className="py-3.5 px-4">
                          <button
                            onClick={() => setPreviewCourse(course)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-gold-50 hover:text-gold-900 hover:border-gold-300 text-slate-700 font-medium text-xs border border-slate-200 transition-colors"
                            title="Click to preview subjects list"
                          >
                            <Layers className="w-3.5 h-3.5 text-gold-600" />
                            <span>{subjectsCount} Subjects</span>
                            <Eye className="w-3 h-3 text-slate-400 ml-0.5" />
                          </button>
                        </td>

                        {/* Status Toggle */}
                        <td className="py-3.5 px-4">
                          <button
                            onClick={() => handleToggleActive(course)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all ${
                              course.is_active !== false
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                            }`}
                            title="Click to toggle active/inactive"
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                course.is_active !== false ? 'bg-emerald-500' : 'bg-slate-400'
                              }`}
                            />
                            <span>{course.is_active !== false ? 'Active' : 'Inactive'}</span>
                          </button>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => openEditModal(course)}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:text-navy-900 hover:bg-slate-100 transition-colors"
                              title="Edit Course & Syllabus"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(course)}
                              className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 transition-colors"
                              title="Delete Course"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ----------------- ADD / EDIT MODAL ----------------- */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl overflow-hidden border border-slate-200 my-8 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
              {/* Modal Header */}
              <div className="bg-navy-900 p-5 text-white flex items-center justify-between border-b border-gold-500/30 flex-shrink-0">
                <div className="flex items-center gap-2.5">
                  <BookOpen className="w-5 h-5 text-gold-400" />
                  <h3 className="font-heading font-bold text-base text-white">
                    {editingCourse ? `Edit Course: ${editingCourse.course_name}` : 'Add New Technical Course'}
                  </h3>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <form onSubmit={handleSaveCourse} className="p-6 overflow-y-auto space-y-6 flex-1">
                {/* Basic Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Course Name */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Course / Trade Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Multi Welder, Industrial Electrician, Pipe Fitter"
                      value={courseName}
                      onChange={(e) => setCourseName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:ring-2 focus:ring-gold-400 focus:outline-none"
                    />
                  </div>

                  {/* Duration */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Duration <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 3 Months, 4-5 Months"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:ring-2 focus:ring-gold-400 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Display Order & Active Toggle & Photo Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  {/* Display Order */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Display Order (#)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={displayOrder}
                      onChange={(e) => setDisplayOrder(parseInt(e.target.value) || 1)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">Lower numbers appear first on website.</p>
                  </div>

                  {/* Active / Inactive */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Course Status
                    </label>
                    <div className="flex items-center gap-3 mt-1.5">
                      <button
                        type="button"
                        onClick={() => setIsActive(true)}
                        className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all ${
                          isActive
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-white text-slate-600 border border-slate-200'
                        }`}
                      >
                        Active
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsActive(false)}
                        className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all ${
                          !isActive
                            ? 'bg-slate-700 text-white shadow-sm'
                            : 'bg-white text-slate-600 border border-slate-200'
                        }`}
                      >
                        Inactive
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">Only active courses show on public site.</p>
                  </div>

                  {/* Photo Upload Area */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Course Photo (Thumbnail)
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-xl border border-slate-300 bg-white flex items-center justify-center overflow-hidden relative flex-shrink-0">
                        {photoPreview ? (
                          <img
                            src={photoPreview}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-6 h-6 text-slate-300" />
                        )}
                      </div>
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 shadow-sm"
                        >
                          {photoPreview ? 'Change Photo' : 'Upload Photo'}
                        </button>
                        {photoPreview && (
                          <button
                            type="button"
                            onClick={() => {
                              setPhotoFile(null);
                              setPhotoPreview('');
                              setPhotoUrl('');
                            }}
                            className="text-[11px] text-red-600 hover:underline text-left"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 20 Subjects Curriculum Grid */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-navy-900 text-xs uppercase tracking-wider">
                        Curriculum Subjects (Certificate 4×5 Grid)
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Official certificates print a standard 4 columns × 5 rows grid (20 subjects). Admin can edit, add, or customize any subject.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSubjects((prev) => [...prev, ''])}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700"
                      >
                        + Add Subject Slot
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-4 rounded-2xl bg-slate-50 border border-slate-200 max-h-72 overflow-y-auto">
                    {subjects.map((sub, i) => (
                      <div key={i} className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-slate-200">
                        <span className="text-[10px] font-mono font-bold text-slate-400 w-5 text-right flex-shrink-0">
                          {i + 1}.
                        </span>
                        <input
                          type="text"
                          placeholder={`Subject #${i + 1}`}
                          value={sub}
                          onChange={(e) => {
                            const updated = [...subjects];
                            updated[i] = e.target.value;
                            setSubjects(updated);
                          }}
                          className="flex-1 px-2 py-1 text-xs text-slate-800 border-0 focus:outline-none focus:ring-1 focus:ring-gold-400 rounded"
                        />
                        {subjects.length > 20 && (
                          <button
                            type="button"
                            onClick={() => setSubjects((prev) => prev.filter((_, idx) => idx !== i))}
                            className="p-1 text-slate-300 hover:text-red-500"
                            title="Remove Slot"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-gold-600 hover:from-gold-500 hover:to-gold-700 text-navy-950 font-bold text-xs shadow-md shadow-gold-500/20 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isSaving ? 'Saving...' : editingCourse ? 'Update Course' : 'Create Course'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ----------------- SUBJECTS PREVIEW MODAL ----------------- */}
        {previewCourse && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
              <div className="bg-navy-900 p-5 text-white flex items-center justify-between border-b border-gold-500/30">
                <div className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-gold-400" />
                  <h3 className="font-heading font-bold text-base text-white">
                    {previewCourse.course_name} — Curriculum
                  </h3>
                </div>
                <button
                  onClick={() => setPreviewCourse(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-100">
                  <span>Standard Duration: <strong className="text-navy-900">{previewCourse.duration}</strong></span>
                  <span>Subjects: <strong className="text-navy-900">{previewCourse.subjects.length}</strong></span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {previewCourse.subjects.map((sub, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-2"
                    >
                      <span className="w-6 h-6 rounded-lg bg-navy-900 text-gold-300 font-bold font-mono text-[11px] flex items-center justify-center flex-shrink-0">
                        {i + 1}
                      </span>
                      <span className="font-medium text-slate-800">{sub}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                <button
                  onClick={() => setPreviewCourse(null)}
                  className="px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ----------------- DELETE CONFIRM MODAL ----------------- */}
        {deleteTarget && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
              <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-4">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="font-heading font-bold text-lg text-navy-900">
                Delete Course?
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Are you sure you want to permanently delete{' '}
                <strong className="text-navy-900 font-bold">"{deleteTarget.course_name}"</strong>?
                This will delete the course record and clean up its photo from Supabase Storage (<code className="font-mono text-red-600">course-photos</code>). This action cannot be undone.
              </p>

              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  disabled={isDeleting}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteCourse}
                  disabled={isDeleting}
                  className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-600/20 disabled:opacity-50"
                >
                  {isDeleting ? 'Deleting...' : 'Yes, Delete Course'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}