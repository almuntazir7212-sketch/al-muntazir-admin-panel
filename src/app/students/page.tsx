'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Users,
  Search,
  PlusCircle,
  Edit2,
  Trash2,
  Award,
  AlertTriangle,
  CheckCircle,
  X,
  Phone,
  FileText,
  Clock,
  Filter,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { DataService } from '@/lib/data-service';
import { useSupabaseSync } from '@/hooks/useSupabaseSync';
import { Student, Course } from '@/types';
import { DEFAULT_COURSES } from '@/lib/constants';
import { formatCnic, isValidCnic, getCnicDigits } from '@/lib/certificate-generator';

function StudentsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>(DEFAULT_COURSES);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourseFilter, setSelectedCourseFilter] = useState('ALL');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deleteConfirmStudent, setDeleteConfirmStudent] = useState<Student | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formFather, setFormFather] = useState('');
  const [formCnic, setFormCnic] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formCourse, setFormCourse] = useState(DEFAULT_COURSES[0].course_name);
  const [formDuration, setFormDuration] = useState(DEFAULT_COURSES[0].duration);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const handledActionRef = useRef(false);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [stds, crss] = await Promise.all([
        DataService.getStudents(),
        DataService.getCourses(),
      ]);
      setStudents(stds);
      setCourses(crss);
    } catch (err) {
      console.error('Error loading students:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useSupabaseSync(['students', 'courses'], () => loadData(true));

  // Check URL query params for action=new (trigger once)
  useEffect(() => {
    if (!loading && searchParams.get('action') === 'new' && !handledActionRef.current) {
      handledActionRef.current = true;
      openAddModal();
    }
  }, [searchParams, loading]);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // When course changes in form, auto-fill duration
  const handleCourseChange = (courseName: string) => {
    setFormCourse(courseName);
    const matched = courses.find((c) => c.course_name === courseName);
    if (matched) {
      setFormDuration(matched.duration);
    }
  };

  const openAddModal = () => {
    setEditingStudent(null);
    setFormName('');
    setFormFather('');
    setFormCnic('');
    setFormPhone('');
    const firstCourse = courses[0] || DEFAULT_COURSES[0];
    setFormCourse(firstCourse.course_name);
    setFormDuration(firstCourse.duration);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setFormName(student.student_name);
    setFormFather(student.father_name);
    setFormCnic(formatCnic(student.cnic));
    setFormPhone(student.phone);
    setFormCourse(student.course_name);
    setFormDuration(student.duration);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formFather.trim() || !formCnic.trim()) {
      setFormError('Please fill in student name, father name, and CNIC.');
      return;
    }

    if (!isValidCnic(formCnic)) {
      setFormError('CNIC must contain exactly 13 digits (format: 32303-6101241-5).');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    const formDigits = getCnicDigits(formCnic);

    // Duplicate CNIC check (digits-only comparison)
    const duplicate = students.find(
      (s) =>
        (editingStudent ? s.id !== editingStudent.id : true) &&
        getCnicDigits(s.cnic) === formDigits
    );
    if (duplicate) {
      setFormError(`A student with CNIC ${formatCnic(formCnic)} already exists (${duplicate.student_name}).`);
      setIsSubmitting(false);
      return;
    }

    try {
      if (editingStudent) {
        await DataService.updateStudent(editingStudent.id, {
          student_name: formName.trim(),
          father_name: formFather.trim(),
          cnic: formatCnic(formCnic.trim()),
          phone: formPhone.trim(),
          course_name: formCourse,
          duration: formDuration,
        });
        showToast('Student details updated successfully!');
      } else {
        await DataService.addStudent({
          student_name: formName.trim(),
          father_name: formFather.trim(),
          cnic: formatCnic(formCnic.trim()),
          phone: formPhone.trim(),
          course_name: formCourse,
          duration: formDuration,
        });
        showToast('New student added successfully!');
      }
      setIsModalOpen(false);
      await loadData(true);
      router.refresh();
    } catch {
      setFormError('Failed to save student. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteStudent = async () => {
    if (!deleteConfirmStudent) return;
    try {
      await DataService.deleteStudent(deleteConfirmStudent.id);
      showToast('Student deleted successfully.');
      setDeleteConfirmStudent(null);
      await loadData(true);
      router.refresh();
    } catch {
      showToast('Failed to delete student.', 'error');
    }
  };

  // Filtered Students
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const q = searchQuery.toLowerCase().trim();
      const qDigits = getCnicDigits(q);
      const studentCnicDigits = getCnicDigits(s.cnic);
      const matchesSearch =
        s.student_name.toLowerCase().includes(q) ||
        s.father_name.toLowerCase().includes(q) ||
        s.cnic.toLowerCase().includes(q) ||
        (qDigits.length > 0 && studentCnicDigits.includes(qDigits)) ||
        s.phone.toLowerCase().includes(q) ||
        s.course_name.toLowerCase().includes(q);

      const matchesCourse =
        selectedCourseFilter === 'ALL' || s.course_name === selectedCourseFilter;

      return matchesSearch && matchesCourse;
    });
  }, [students, searchQuery, selectedCourseFilter]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Toast Notification */}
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

        {/* Top Controls Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div>
            <h2 className="text-xl font-bold font-heading text-navy-900">
              Students Registry
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage technical course enrollments and directly issue verifiable certificates.
            </p>
          </div>

          <button
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-sm shadow-md transition-all hover:scale-102 flex-shrink-0"
          >
            <PlusCircle className="w-4 h-4 text-gold-400" />
            <span>Add New Student</span>
          </button>
        </div>

        {/* Search & Course Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by student name, father name, CNIC, or course..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900 focus:border-navy-900 shadow-sm"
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
            <Filter className="w-4 h-4 text-slate-400 hidden sm:block" />
            <select
              value={selectedCourseFilter}
              onChange={(e) => setSelectedCourseFilter(e.target.value)}
              className="py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900 shadow-sm font-medium"
            >
              <option value="ALL">All 12 Trades</option>
              {courses.map((c) => (
                <option key={c.id} value={c.course_name}>
                  {c.course_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Students Table / List */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              <div className="w-8 h-8 border-3 border-navy-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Loading students database...
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="font-semibold text-slate-600">No students found.</p>
              <p className="text-xs text-slate-400 mt-1">
                {searchQuery
                  ? 'Try modifying your search or filter keywords.'
                  : 'Get started by registering the first student.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 text-xs font-bold uppercase tracking-wider">
                    <th className="py-3.5 px-4 sm:px-6">Student Details</th>
                    <th className="py-3.5 px-4">CNIC & Phone</th>
                    <th className="py-3.5 px-4">Enrolled Course</th>
                    <th className="py-3.5 px-4">Duration</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((student) => (
                    <tr
                      key={student.id}
                      className="hover:bg-slate-50/70 transition-colors group"
                    >
                      <td className="py-4 px-4 sm:px-6">
                        <div className="font-bold text-navy-900">{student.student_name}</div>
                        <div className="text-xs text-slate-500">S/o {student.father_name}</div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="font-mono text-xs font-semibold text-slate-700">
                          {formatCnic(student.cnic)}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{student.phone || 'N/A'}</span>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span className="inline-block px-2.5 py-1 rounded-lg bg-navy-50 text-navy-900 font-semibold text-xs border border-navy-100">
                          {student.course_name}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-xs font-medium text-slate-600">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-gold-600" />
                          <span>{student.duration}</span>
                        </div>
                      </td>

                      <td className="py-4 px-4 sm:px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Issue Certificate button */}
                          <Link
                            href={`/certificates?action=new&studentId=${student.id}`}
                            className="p-1.5 rounded-lg bg-gold-50 hover:bg-gold-100 text-gold-700 hover:text-gold-900 border border-gold-200 transition-colors"
                            title="Generate Certificate"
                          >
                            <Award className="w-4 h-4" />
                          </Link>

                          {/* Edit button */}
                          <button
                            onClick={() => openEditModal(student)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                            title="Edit Student"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {/* Delete button */}
                          <button
                            onClick={() => setDeleteConfirmStudent(student)}
                            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors"
                            title="Delete Student"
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

        {/* Add / Edit Student Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
              <div className="bg-navy-900 p-5 text-white flex items-center justify-between border-b border-gold-500/30">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-gold-500/20 text-gold-400 flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                  <h3 className="font-heading font-bold text-base text-white">
                    {editingStudent ? 'Edit Student Details' : 'Register New Student'}
                  </h3>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveStudent} className="p-6 space-y-4">
                {formError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Student Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Talha Hussain"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Father&apos;s Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formFather}
                    onChange={(e) => setFormFather(e.target.value)}
                    placeholder="e.g. Ghulam Hussain"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      CNIC Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={formCnic}
                      onChange={(e) => setFormCnic(formatCnic(e.target.value))}
                      placeholder="e.g. 32303-6101241-5"
                      maxLength={15}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-navy-900"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">13 digits standard Pakistani format (5-7-1)</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Mobile / WhatsApp
                    </label>
                    <input
                      type="text"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      placeholder="+92 300 1234567"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Technical Trade / Course *
                    </label>
                    <select
                      value={formCourse}
                      onChange={(e) => handleCourseChange(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-navy-900"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.course_name}>
                          {c.course_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Course Duration (Auto)
                    </label>
                    <input
                      type="text"
                      required
                      value={formDuration}
                      onChange={(e) => setFormDuration(e.target.value)}
                      placeholder="e.g. 4-5 Months"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900 font-medium"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold shadow-md transition-all disabled:opacity-50"
                  >
                    {isSubmitting ? 'Saving...' : editingStudent ? 'Update Student' : 'Save Student'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirmStudent && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-navy-900 text-center font-heading">
                Confirm Student Deletion
              </h3>
              <p className="text-xs text-slate-500 text-center mt-2 leading-relaxed">
                Are you sure you want to permanently delete student{' '}
                <strong className="text-slate-800">{deleteConfirmStudent.student_name}</strong> (CNIC: {formatCnic(deleteConfirmStudent.cnic)})?
                This action cannot be undone.
              </p>

              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  onClick={() => setDeleteConfirmStudent(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteStudent}
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-500/20 transition-colors"
                >
                  Yes, Delete Record
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default function StudentsPage() {
  return (
    <Suspense
      fallback={
        <AdminLayout>
          <div className="p-12 text-center text-slate-400">
            <div className="w-8 h-8 border-3 border-navy-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            Loading Students Registry...
          </div>
        </AdminLayout>
      }
    >
      <StudentsContent />
    </Suspense>
  );
}

