'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  PlusCircle,
  Trash2,
  Upload,
  X,
  AlertTriangle,
  CheckCircle,
  Folder,
  FolderPlus,
  Video,
  ImageIcon,
  Play,
  Filter,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { DataService } from '@/lib/data-service';
import { useSupabaseSync } from '@/hooks/useSupabaseSync';
import { SuccessStory } from '@/types';

export default function StoriesPage() {
  const router = useRouter();
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [folders, setFolders] = useState<string[]>(['General', 'Gulf Placements', 'Industrial Placements', 'KAPCO Kot Addu']);
  const [activeFolderFilter, setActiveFolderFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  // Upload Modal State (Strict 3 Fields: Folder, File (photo/video), Caption/Title)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState('General');
  const [isCreatingNewFolder, setIsCreatingNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isVideoFile, setIsVideoFile] = useState(false);
  const [captionTitle, setCaptionTitle] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Delete State
  const [deleteConfirmStory, setDeleteConfirmStory] = useState<SuccessStory | null>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [storyList, folderList] = await Promise.all([
        DataService.getStories(),
        DataService.getStoryFolders(),
      ]);
      setStories(storyList);
      setFolders(folderList);
    } catch (err) {
      console.error('Error loading stories:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useSupabaseSync(['success_stories'], () => loadData(true));

  const openAddModal = () => {
    setSelectedFolder(folders[0] || 'General');
    setIsCreatingNewFolder(false);
    setNewFolderName('');
    setSelectedFile(null);
    setPreviewUrl('');
    setIsVideoFile(false);
    setCaptionTitle('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleFolderDropdownChange = (val: string) => {
    if (val === '__NEW__') {
      setIsCreatingNewFolder(true);
      setNewFolderName('');
    } else {
      setIsCreatingNewFolder(false);
      setSelectedFolder(val);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));

      const isVid = file.type.startsWith('video/');
      setIsVideoFile(isVid);

      if (!captionTitle.trim()) {
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        setCaptionTitle(cleanName);
      }
    }
  };

  const handleSaveStory = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const folderToUse = isCreatingNewFolder ? newFolderName.trim() : selectedFolder.trim();

    if (!folderToUse) {
      setFormError('Please enter a folder name.');
      return;
    }

    if (!selectedFile) {
      setFormError('Please select a photo or video file.');
      return;
    }

    if (!captionTitle.trim()) {
      setFormError('Please enter a caption or title.');
      return;
    }

    setUploading(true);
    try {
      // 1. Upload strictly to 'story-photos' bucket inside folder path
      const publicUrl = await DataService.uploadFile('story-photos', selectedFile, folderToUse);

      // 2. Save record in database with photo_url or video_url depending on file type
      await DataService.addStory({
        student_name: captionTitle.trim(),
        course_name: '',
        job: '',
        story: '',
        photo_url: isVideoFile ? '' : publicUrl,
        video_url: isVideoFile ? publicUrl : '',
        folder: folderToUse,
      });

      showToast(`${isVideoFile ? 'Video clip' : 'Photo'} uploaded successfully to "${folderToUse}"!`);
      setIsModalOpen(false);
      await loadData(true);
      router.refresh();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save success story.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteStory = async () => {
    if (!deleteConfirmStory) return;
    try {
      await DataService.deleteStory(
        deleteConfirmStory.id,
        deleteConfirmStory.photo_url,
        deleteConfirmStory.video_url
      );
      showToast('Story and media file removed from storage.');
      setDeleteConfirmStory(null);
      await loadData(true);
      router.refresh();
    } catch {
      showToast('Failed to delete success story.', 'error');
    }
  };

  // Filter stories by active folder
  const filteredStories = useMemo(() => {
    if (activeFolderFilter === 'ALL') return stories;
    return stories.filter((s) => (s.folder || 'General') === activeFolderFilter);
  }, [stories, activeFolderFilter]);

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
                Success Stories
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-gold-50 text-gold-800 text-xs font-bold border border-gold-200">
                Photos & Video Clips
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Saved strictly in <code className="text-navy-900 font-mono font-semibold">story-photos</code> storage bucket with dedicated folders.
            </p>
          </div>

          <button
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-sm shadow-md transition-all hover:scale-102 flex-shrink-0"
          >
            <Upload className="w-4 h-4 text-gold-400" />
            <span>Upload Story (Photo/Video)</span>
          </button>
        </div>

        {/* Folder Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 mr-1 flex-shrink-0">
            <Filter className="w-3.5 h-3.5" />
            <span>Folder:</span>
          </div>
          <button
            onClick={() => setActiveFolderFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeFolderFilter === 'ALL'
                ? 'bg-navy-900 text-white shadow'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <span>All Folders</span>
            <span className="text-[10px] opacity-70">({stories.length})</span>
          </button>

          {folders.map((f) => {
            const count = stories.filter((s) => (s.folder || 'General') === f).length;
            const isActive = activeFolderFilter === f;
            return (
              <button
                key={f}
                onClick={() => setActiveFolderFilter(f)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-navy-900 text-white shadow'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Folder className="w-3 h-3 text-gold-500" />
                <span>{f}</span>
                <span className="text-[10px] opacity-70">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Stories Cards Grid */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
          {loading ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              <div className="w-8 h-8 border-3 border-navy-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Loading success stories...
            </div>
          ) : filteredStories.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              <Sparkles className="w-12 h-12 mx-auto text-slate-300 mb-2" />
              <p className="font-semibold text-slate-600 text-base">No stories found in this folder</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Use the upload button to add photo or video testimonials into this folder.
              </p>
              <button
                onClick={openAddModal}
                className="mt-4 px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold shadow"
              >
                Upload to {activeFolderFilter === 'ALL' ? 'Success Stories' : activeFolderFilter}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredStories.map((story) => (
                <div
                  key={story.id}
                  className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  {/* Media Viewport (Video or Photo) */}
                  <div className="relative aspect-video bg-slate-900 overflow-hidden flex items-center justify-center">
                    {story.video_url ? (
                      <video
                        src={story.video_url}
                        controls
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={story.photo_url || '/assets/logo.png'}
                        alt={story.student_name}
                        className="w-full h-full object-cover"
                      />
                    )}

                    {/* Media Type Badge */}
                    <span className="absolute top-2 right-2 px-2.5 py-0.5 rounded-md bg-black/70 backdrop-blur-sm text-white text-[10px] font-bold flex items-center gap-1">
                      {story.video_url ? (
                        <>
                          <Video className="w-3 h-3 text-red-400" />
                          <span>Video Clip</span>
                        </>
                      ) : (
                        <>
                          <ImageIcon className="w-3 h-3 text-blue-400" />
                          <span>Photo</span>
                        </>
                      )}
                    </span>

                    {/* Folder Badge */}
                    <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-md bg-navy-950/80 backdrop-blur-sm text-white text-[10px] font-bold flex items-center gap-1">
                      <Folder className="w-3 h-3 text-gold-400" />
                      <span>{story.folder || 'General'}</span>
                    </span>
                  </div>

                  {/* Caption / Title Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-navy-900 text-sm line-clamp-2">
                        {story.student_name}
                      </h4>
                      {story.job && (
                        <p className="text-xs text-gold-700 font-semibold mt-0.5">
                          {story.job} {story.course_name ? `• ${story.course_name}` : ''}
                        </p>
                      )}
                      {story.story && (
                        <p className="text-xs text-slate-500 mt-2 line-clamp-3 italic">
                          &quot;{story.story}&quot;
                        </p>
                      )}
                      <p className="text-[11px] text-slate-400 mt-2">
                        Added {new Date(story.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    {/* Action Bar */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end">
                      <button
                        onClick={() => setDeleteConfirmStory(story)}
                        className="text-xs font-semibold text-red-600 hover:text-red-700 flex items-center gap-1 p-1 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Story</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Simplified Upload Modal (Strict 3 Fields: Folder, File (photo/video), Caption/Title) */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 my-8 animate-in fade-in zoom-in-95 duration-200">
              <div className="bg-navy-900 p-5 text-white flex items-center justify-between border-b border-gold-500/30">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-gold-500/20 text-gold-400 flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-base text-white">
                      Upload Success Story
                    </h3>
                    <p className="text-xs text-slate-300">
                      Saves to <code className="text-gold-300">story-photos</code> bucket (Photo or Video Clip)
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveStory} className="p-6 space-y-4">
                {formError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Field 1: Folder (Dropdown + New Option) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Folder className="w-3.5 h-3.5 text-gold-600" />
                    <span>Folder *</span>
                  </label>
                  <select
                    value={isCreatingNewFolder ? '__NEW__' : selectedFolder}
                    onChange={(e) => handleFolderDropdownChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-navy-900 bg-white"
                  >
                    {folders.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                    <option value="__NEW__" className="text-gold-700 font-bold">
                      + Create New Folder...
                    </option>
                  </select>

                  {/* Inline input if 'Create New Folder' is chosen */}
                  {isCreatingNewFolder && (
                    <div className="mt-2 animate-in fade-in duration-150">
                      <div className="relative">
                        <FolderPlus className="w-4 h-4 text-gold-600 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={newFolderName}
                          onChange={(e) => setNewFolderName(e.target.value)}
                          placeholder="Type new folder name (e.g. Dubai Placements 2026)..."
                          className="w-full pl-9 pr-3.5 py-2 rounded-xl border-2 border-gold-400 text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-navy-900 bg-gold-50/20"
                          autoFocus
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Field 2: File (Photo OR Video Clip Upload with Preview) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Video className="w-3.5 h-3.5 text-gold-600" />
                      <span>File (Photo or Video Clip) *</span>
                    </span>
                    {previewUrl && (
                      <span className="text-[11px] font-bold text-navy-900 bg-gold-50 px-2 py-0.5 rounded border border-gold-200">
                        {isVideoFile ? '🎥 Video Detected' : '🖼️ Image Detected'}
                      </span>
                    )}
                  </label>

                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 hover:border-gold-500 rounded-2xl p-5 text-center cursor-pointer bg-slate-50/50 hover:bg-gold-50/20 transition-colors relative overflow-hidden"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />

                    {previewUrl ? (
                      <div className="flex flex-col items-center gap-2">
                        {isVideoFile ? (
                          <video
                            src={previewUrl}
                            controls
                            className="max-h-40 rounded-xl object-contain shadow-sm border bg-black"
                          />
                        ) : (
                          <img
                            src={previewUrl}
                            alt="preview"
                            className="max-h-40 rounded-xl object-contain shadow-sm border"
                          />
                        )}
                        <p className="text-[11px] font-semibold text-slate-600">
                          {selectedFile?.name} (Click to change)
                        </p>
                      </div>
                    ) : (
                      <div className="py-4">
                        <div className="w-10 h-10 rounded-full bg-navy-50 text-navy-900 flex items-center justify-center mx-auto mb-2">
                          <Upload className="w-5 h-5 text-navy-900" />
                        </div>
                        <p className="font-bold text-slate-800 text-xs">
                          Click to select a Photo or Video clip
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Supports JPG, PNG, WEBP, MP4, WEBM, MOV
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Field 3: Caption / Title */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Caption / Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={captionTitle}
                    onChange={(e) => setCaptionTitle(e.target.value)}
                    placeholder="e.g. Zahid Khan - Welder at Descon Engineering"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900"
                  />
                </div>

                {/* Form Buttons */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={uploading || !selectedFile}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-gold-600 hover:from-gold-500 hover:to-gold-700 text-navy-950 font-bold text-xs shadow-md shadow-gold-500/20 transition-all disabled:opacity-50 flex items-center gap-2"
                  >
                    {uploading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-navy-950 border-t-transparent rounded-full animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>Upload Story</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirmStory && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-navy-900 text-center font-heading">
                Delete Success Story?
              </h3>
              <p className="text-xs text-slate-500 text-center mt-2 leading-relaxed">
                Are you sure you want to delete <strong className="text-slate-800">&quot;{deleteConfirmStory.student_name}&quot;</strong> from folder <strong className="text-navy-900">&quot;{deleteConfirmStory.folder || 'General'}&quot;</strong>?
                This will also delete the uploaded {deleteConfirmStory.video_url ? 'video clip' : 'photo'} from the <code className="text-navy-900 font-mono">story-photos</code> bucket and free storage.
              </p>

              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  onClick={() => setDeleteConfirmStory(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteStory}
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-500/20 transition-colors"
                >
                  Yes, Delete Story
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
