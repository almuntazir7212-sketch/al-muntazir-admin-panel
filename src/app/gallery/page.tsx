'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Image as ImageIcon,
  Upload,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  X,
  AlertTriangle,
  CheckCircle,
  PlusCircle,
  Folder,
  FolderPlus,
  Filter,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { DataService } from '@/lib/data-service';
import { useSupabaseSync } from '@/hooks/useSupabaseSync';
import { GalleryPhoto } from '@/types';

export default function GalleryPage() {
  const router = useRouter();
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [folders, setFolders] = useState<string[]>(['General', 'Welding Practical', 'Electrical Workshop', 'Pipe Fitting']);
  const [activeFolderFilter, setActiveFolderFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  // Upload Modal State (Strict 3 Fields: Folder, File, Caption)
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState('General');
  const [isCreatingNewFolder, setIsCreatingNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [caption, setCaption] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Lightbox & Delete states
  const [activeLightboxPhoto, setActiveLightboxPhoto] = useState<GalleryPhoto | null>(null);
  const [deleteConfirmPhoto, setDeleteConfirmPhoto] = useState<GalleryPhoto | null>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [data, folderList] = await Promise.all([
        DataService.getGalleryPhotos(),
        DataService.getGalleryFolders(),
      ]);
      setPhotos(data);
      setFolders(folderList);
    } catch (err) {
      console.error('Failed to load gallery photos:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useSupabaseSync(['gallery_photos'], () => loadData(true));

  const openUploadModal = () => {
    setSelectedFolder(folders[0] || 'General');
    setIsCreatingNewFolder(false);
    setNewFolderName('');
    setSelectedFile(null);
    setPreviewUrl('');
    setCaption('');
    setFormError(null);
    setIsUploadModalOpen(true);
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
      if (!caption.trim()) {
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        setCaption(cleanName);
      }
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const folderToUse = isCreatingNewFolder ? newFolderName.trim() : selectedFolder.trim();

    if (!folderToUse) {
      setFormError('Please enter a folder name.');
      return;
    }

    if (!selectedFile) {
      setFormError('Please select a photo file.');
      return;
    }

    if (!caption.trim()) {
      setFormError('Please enter a caption or title.');
      return;
    }

    setUploading(true);
    try {
      // 1. Upload strictly to 'gallery-photos' bucket inside folder path
      const publicUrl = await DataService.uploadFile('gallery-photos', selectedFile, folderToUse);

      // 2. Save record in database with folder
      await DataService.addGalleryPhoto({
        photo_url: publicUrl,
        caption: caption.trim(),
        folder: folderToUse,
        sort_order: photos.length + 1,
      });

      showToast(`Photo uploaded successfully to "${folderToUse}"!`);
      setIsUploadModalOpen(false);
      await loadData(true);
      router.refresh();
    } catch (err) {
      console.error('Upload error:', err);
      setFormError('Failed to upload photo. Please check your connection.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePhoto = async () => {
    if (!deleteConfirmPhoto) return;
    try {
      await DataService.deleteGalleryPhoto(deleteConfirmPhoto.id, deleteConfirmPhoto.photo_url);
      showToast('Photo permanently deleted from gallery and storage.');
      setDeleteConfirmPhoto(null);
      await loadData(true);
      router.refresh();
    } catch {
      showToast('Failed to delete photo.', 'error');
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const visibleItem = filteredPhotos[index];
    if (!visibleItem) return;
    const realIndex = photos.findIndex((p) => p.id === visibleItem.id);
    if (realIndex === -1) return;

    const targetIndex = direction === 'up' ? realIndex - 1 : realIndex + 1;
    if (targetIndex < 0 || targetIndex >= photos.length) return;

    const reordered = [...photos];
    const [moved] = reordered.splice(realIndex, 1);
    reordered.splice(targetIndex, 0, moved);

    const reorderedWithSort = reordered.map((p, idx) => ({
      ...p,
      sort_order: idx + 1,
    }));

    setPhotos(reorderedWithSort);
    try {
      await DataService.updateGalleryOrder(reorderedWithSort);
      showToast('Gallery display order updated.');
      router.refresh();
    } catch (err) {
      console.error('Failed to update gallery order:', err);
      showToast('Failed to save gallery order.', 'error');
      await loadData(true);
    }
  };

  // Filter photos by active folder
  const filteredPhotos = useMemo(() => {
    if (activeFolderFilter === 'ALL') return photos;
    return photos.filter((p) => (p.folder || 'General') === activeFolderFilter);
  }, [photos, activeFolderFilter]);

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
                Workshop Gallery
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-gold-50 text-gold-800 text-xs font-bold border border-gold-200">
                {photos.length} Live Visuals
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Organized into dedicated folders in <code className="text-navy-900 font-mono font-semibold">gallery-photos</code> storage bucket.
            </p>
          </div>

          <button
            onClick={openUploadModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-sm shadow-md transition-all hover:scale-102 flex-shrink-0"
          >
            <Upload className="w-4 h-4 text-gold-400" />
            <span>Upload Photo</span>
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
            <span className="text-[10px] opacity-70">({photos.length})</span>
          </button>

          {folders.map((f) => {
            const count = photos.filter((p) => (p.folder || 'General') === f).length;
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

        {/* Gallery Grid */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
          {loading ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              <div className="w-8 h-8 border-3 border-navy-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Loading gallery photos...
            </div>
          ) : filteredPhotos.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              <ImageIcon className="w-12 h-12 mx-auto text-slate-300 mb-2" />
              <p className="font-semibold text-slate-600 text-base">No photos found in this folder</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Use the simplified upload button to add photos directly into this folder.
              </p>
              <button
                onClick={openUploadModal}
                className="mt-4 px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold shadow"
              >
                Upload to {activeFolderFilter === 'ALL' ? 'Gallery' : activeFolderFilter}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredPhotos.map((photo, index) => (
                <div
                  key={photo.id}
                  className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col group"
                >
                  {/* Photo Preview Container */}
                  <div className="relative aspect-video bg-slate-100 overflow-hidden">
                    <img
                      src={photo.photo_url}
                      alt={photo.caption}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        onClick={() => setActiveLightboxPhoto(photo)}
                        className="p-2 rounded-xl bg-white/90 text-navy-900 hover:bg-white shadow transition-transform hover:scale-110"
                        title="View Full Size"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirmPhoto(photo)}
                        className="p-2 rounded-xl bg-red-600/90 text-white hover:bg-red-600 shadow transition-transform hover:scale-110"
                        title="Delete Photo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Folder Badge */}
                    <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-md bg-navy-950/80 text-white text-[10px] font-bold flex items-center gap-1">
                      <Folder className="w-3 h-3 text-gold-400" />
                      <span>{photo.folder || 'General'}</span>
                    </span>
                  </div>

                  {/* Caption & Controls */}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm line-clamp-2">
                        {photo.caption}
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Added {new Date(photo.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    {/* Reorder and Delete Actions */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <button
                          disabled={index === 0}
                          onClick={() => handleMove(index, 'up')}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                          title="Move Earlier"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          disabled={index === filteredPhotos.length - 1}
                          onClick={() => handleMove(index, 'down')}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                          title="Move Later"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        onClick={() => setDeleteConfirmPhoto(photo)}
                        className="text-xs font-semibold text-red-600 hover:text-red-700 flex items-center gap-1 p-1 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Simplified Upload Modal (Strict 3 Fields: Folder, File, Caption) */}
        {isUploadModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 my-8 animate-in fade-in zoom-in-95 duration-200">
              <div className="bg-navy-900 p-5 text-white flex items-center justify-between border-b border-gold-500/30">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-gold-500/20 text-gold-400 flex items-center justify-center">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-base text-white">
                      Upload Gallery Photo
                    </h3>
                    <p className="text-xs text-slate-300">
                      Saves to <code className="text-gold-300">gallery-photos</code> storage bucket
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsUploadModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleUploadSubmit} className="p-6 space-y-4">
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
                          placeholder="Type new folder name (e.g. Workshop Batch 2026)..."
                          className="w-full pl-9 pr-3.5 py-2 rounded-xl border-2 border-gold-400 text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-navy-900 bg-gold-50/20"
                          autoFocus
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Field 2: File (Photo Upload with Preview) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-gold-600" />
                    <span>File (Photo) *</span>
                  </label>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 hover:border-gold-500 rounded-2xl p-5 text-center cursor-pointer bg-slate-50/50 hover:bg-gold-50/20 transition-colors relative overflow-hidden"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />

                    {previewUrl ? (
                      <div className="flex flex-col items-center gap-2">
                        <img
                          src={previewUrl}
                          alt="preview"
                          className="max-h-40 rounded-xl object-contain shadow-sm border"
                        />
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
                          Click to select a photo from your phone or computer
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Supports JPG, PNG, WEBP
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
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="e.g. Welding Workshop Practical Demonstration"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900"
                  />
                </div>

                {/* Form Buttons */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsUploadModalOpen(false)}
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
                        <span>Upload Photo</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Lightbox Modal */}
        {activeLightboxPhoto && (
          <div
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setActiveLightboxPhoto(null)}
          >
            <div
              className="max-w-4xl max-h-[90vh] flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full flex items-center justify-between text-white pb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-gold-500/30 text-gold-300 text-xs font-bold">
                    {activeLightboxPhoto.folder || 'General'}
                  </span>
                  <span className="font-bold text-sm">{activeLightboxPhoto.caption}</span>
                </div>
                <button
                  onClick={() => setActiveLightboxPhoto(null)}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
              </div>
              <img
                src={activeLightboxPhoto.photo_url}
                alt={activeLightboxPhoto.caption}
                className="max-w-full max-h-[80vh] rounded-2xl object-contain shadow-2xl border border-white/10"
              />
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirmPhoto && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-navy-900 text-center font-heading">
                Delete Gallery Photo?
              </h3>
              <p className="text-xs text-slate-500 text-center mt-2 leading-relaxed">
                Are you sure you want to delete <strong className="text-slate-800">&quot;{deleteConfirmPhoto.caption}&quot;</strong> from folder <strong className="text-navy-900">&quot;{deleteConfirmPhoto.folder || 'General'}&quot;</strong>?
                This will remove the photo from the public website and free up Supabase storage space immediately.
              </p>

              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  onClick={() => setDeleteConfirmPhoto(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeletePhoto}
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-500/20 transition-colors"
                >
                  Yes, Delete Photo
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
