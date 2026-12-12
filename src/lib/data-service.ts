import {
  Student,
  Certificate,
  GalleryPhoto,
  SuccessStory,
  Course,
  SignatoriesSettings,
  InstituteSettings,
} from '@/types';
import {
  DEFAULT_COURSES,
  DEFAULT_SIGNATORIES,
  DEFAULT_INSTITUTE_SETTINGS,
} from './constants';
import { createClient } from './supabase/client';
import { toYmd, formatCnic } from './certificate-generator';

export const DataService = {
  // ---------------- STUDENTS ----------------
  async getStudents(): Promise<Student[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching students from Supabase:', error.message);
      return [];
    }

    const students = ((data as Student[]) || []).map((s) => ({
      ...s,
      cnic: formatCnic(s.cnic),
    }));

    // Auto-normalize any stored non-5-7-1 CNIC records in Supabase
    if (data && data.length > 0) {
      for (const s of data as Student[]) {
        const normalized = formatCnic(s.cnic);
        if (s.cnic && s.cnic !== normalized) {
          supabase.from('students').update({ cnic: normalized }).eq('id', s.id).then();
        }
      }
    }

    return students;
  },

  async addStudent(student: Omit<Student, 'id' | 'created_at'>): Promise<Student> {
    const supabase = createClient();
    const payload = {
      ...student,
      cnic: formatCnic(student.cnic),
    };
    const { data, error } = await supabase
      .from('students')
      .insert([payload])
      .select()
      .single();

    if (error) throw error;
    return data as Student;
  },

  async updateStudent(id: string, updates: Partial<Student>): Promise<boolean> {
    const supabase = createClient();
    const payload = { ...updates };
    if (payload.cnic) {
      payload.cnic = formatCnic(payload.cnic);
    }
    const { error } = await supabase.from('students').update(payload).eq('id', id);
    if (error) throw error;
    return true;
  },

  async deleteStudent(id: string): Promise<boolean> {
    const supabase = createClient();
    const { data, error } = await supabase.from('students').delete().eq('id', id).select();
    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error('Student record could not be deleted from database.');
    }
    return true;
  },

  // ---------------- CERTIFICATES ----------------
  async getCertificates(): Promise<Certificate[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('certificates')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching certificates from Supabase:', error.message);
      return [];
    }

    const certs = ((data as Certificate[]) || []).map((c) => ({
      ...c,
      cnic: formatCnic(c.cnic),
    }));

    // Auto-normalize any stored non-5-7-1 CNIC records in Supabase
    if (data && data.length > 0) {
      for (const c of data as Certificate[]) {
        const normalized = formatCnic(c.cnic);
        if (c.cnic && c.cnic !== normalized) {
          supabase.from('certificates').update({ cnic: normalized }).eq('id', c.id).then();
        }
      }
    }

    return certs;
  },

  async getCertificateById(idOrCertNumber: string): Promise<Certificate | null> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('certificates')
      .select('*')
      .or(`id.eq.${idOrCertNumber},certificate_id.eq.${idOrCertNumber}`)
      .maybeSingle();

    if (error || !data) return null;
    const cert = {
      ...(data as Certificate),
      cnic: formatCnic((data as Certificate).cnic),
    };
    const normalized = formatCnic((data as Certificate).cnic);
    if (data.cnic && data.cnic !== normalized) {
      supabase.from('certificates').update({ cnic: normalized }).eq('id', data.id).then();
    }
    return cert;
  },

  async generateCertificateId(): Promise<string> {
    const year = new Date().getFullYear();
    const supabase = createClient();

    // 1. Fetch persistent counter from settings table
    let persistentCounter = 0;
    const { data: counterData } = await supabase
      .from('settings')
      .select('value')
      .eq('key', 'certificate_counter')
      .maybeSingle();

    if (counterData?.value && typeof counterData.value.last_number === 'number') {
      if (counterData.value.year === year) {
        persistentCounter = counterData.value.last_number;
      }
    }

    // 2. Also check certificates table to stay strictly ahead of all existing records
    const { data: certs } = await supabase
      .from('certificates')
      .select('certificate_id')
      .ilike('certificate_id', `AMT-${year}-%`);

    let highestInDb = 0;
    if (certs && certs.length > 0) {
      for (const c of certs) {
        const match = c.certificate_id.match(/AMT-\d{4}-(\d+)/i);
        if (match && match[1]) {
          const num = parseInt(match[1], 10);
          if (!isNaN(num) && num > highestInDb) {
            highestInDb = num;
          }
        }
      }
    }

    // 3. Increment counter strictly (never decrements or reuses)
    const nextNumber = Math.max(persistentCounter, highestInDb) + 1;

    // 4. Persist updated counter to settings table
    const { error: counterError } = await supabase
      .from('settings')
      .upsert({
        key: 'certificate_counter',
        value: { last_number: nextNumber, year },
        updated_at: new Date().toISOString(),
      });
    if (counterError) {
      console.error('Supabase certificate_counter upsert error:', counterError);
      throw new Error(counterError.message || 'Failed to update certificate sequence counter');
    }

    return `AMT-${year}-${String(nextNumber).padStart(4, '0')}`;
  },

  async createCertificate(certData: Omit<Certificate, 'id' | 'created_at'>): Promise<Certificate> {
    const supabase = createClient();

    // Explicitly destructure only valid columns for public.certificates table
    // (logo_url is NOT a column in public.certificates)
    const {
      certificate_id,
      student_id,
      student_name,
      father_name,
      cnic,
      course_name,
      duration,
      held_from,
      held_to,
      issue_date,
      marks,
      grade,
      status,
      left_signatory_name,
      left_signatory_title,
      left_signature_url,
      right_signatory_name,
      right_signatory_title,
      right_signature_url,
      stamp_url,
      subjects,
    } = certData;

    // Ensure issue_date is ISO YYYY-MM-DD for PostgreSQL DATE column
    const formattedIssueDate = toYmd(issue_date) || new Date().toISOString().split('T')[0];

    const insertPayload = {
      certificate_id,
      student_id: student_id || null,
      student_name,
      father_name,
      cnic: formatCnic(cnic),
      course_name,
      duration,
      held_from,
      held_to,
      issue_date: formattedIssueDate,
      marks: marks || '89',
      grade: grade || 'A',
      status: status || 'active',
      left_signatory_name,
      left_signatory_title,
      left_signature_url,
      right_signatory_name,
      right_signatory_title,
      right_signature_url,
      stamp_url,
      subjects: subjects || [],
    };

    const { data, error } = await supabase
      .from('certificates')
      .insert([insertPayload])
      .select()
      .single();

    if (error) {
      console.error('Supabase createCertificate error:', error);
      throw new Error(error.message || 'Failed to create certificate in database');
    }
    return data as Certificate;
  },

  async updateCertificateStatus(id: string, status: 'active' | 'revoked'): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase.from('certificates').update({ status }).eq('id', id);
    if (error) throw error;
    return true;
  },

  async deleteCertificate(idOrCertId: string): Promise<boolean> {
    const supabase = createClient();
    const cleanId = (idOrCertId || '').trim();
    if (!cleanId) return false;

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanId);
    let query = supabase.from('certificates').delete();
    if (isUuid) {
      query = query.or(`id.eq.${cleanId},certificate_id.eq.${cleanId}`);
    } else {
      query = query.eq('certificate_id', cleanId);
    }
    const { data, error } = await query.select();
    if (error) {
      console.error('Supabase deleteCertificate error:', error);
      throw new Error(error.message || 'Failed to delete certificate');
    }
    if (!data || data.length === 0) {
      throw new Error('Certificate record was not found or could not be deleted.');
    }
    return true;
  },

  // ---------------- COURSES ----------------
  async getCourses(): Promise<Course[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .order('display_order', { ascending: true })
      .order('course_name', { ascending: true });

    if (!error && data && data.length > 0) {
      return data as Course[];
    }

    // If courses table is empty on first setup, seed the 12 standard trades into Supabase:
    if (!error && data && data.length === 0) {
      try {
        await supabase.from('courses').insert(
          DEFAULT_COURSES.map((c, index) => ({
            course_name: c.course_name,
            duration: c.duration,
            subjects: c.subjects,
            display_order: index + 1,
            is_active: true,
            photo_url: '',
          }))
        );
        const { data: seeded } = await supabase
          .from('courses')
          .select('*')
          .order('display_order', { ascending: true });
        if (seeded && seeded.length > 0) return seeded as Course[];
      } catch (seedErr) {
        console.warn('Could not auto-seed courses into Supabase:', seedErr);
      }
    }

    return DEFAULT_COURSES.map((c, index) => ({
      ...c,
      display_order: index + 1,
      is_active: true,
      photo_url: '',
    }));
  },

  async addCourse(course: Omit<Course, 'id' | 'created_at'>): Promise<Course> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('courses')
      .insert([course])
      .select()
      .single();

    if (error) throw error;
    return data as Course;
  },

  async updateCourse(id: string, updates: Partial<Course>): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase.from('courses').update(updates).eq('id', id);
    if (error) throw error;
    return true;
  },

  async deleteCourse(id: string, photoUrl?: string): Promise<boolean> {
    const supabase = createClient();
    if (photoUrl && photoUrl.includes('/storage/v1/object/public/course-photos/')) {
      const match = photoUrl.match(/\/storage\/v1\/object\/public\/course-photos\/(.+)$/);
      if (match && match[1]) {
        await supabase.storage
          .from('course-photos')
          .remove([decodeURIComponent(match[1])]);
      }
    }
    const { data, error } = await supabase.from('courses').delete().eq('id', id).select();
    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error('Course could not be deleted from database.');
    }
    return true;
  },

  async updateCourseOrder(courses: Course[]): Promise<boolean> {
    const supabase = createClient();
    const results = await Promise.all(
      courses.map((c, i) =>
        supabase
          .from('courses')
          .update({ display_order: i + 1 })
          .eq('id', c.id)
      )
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
    return true;
  },

  // ---------------- GALLERY PHOTOS ----------------
  async getGalleryPhotos(): Promise<GalleryPhoto[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('gallery_photos')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error) {
      console.error('Error fetching gallery photos from Supabase:', error.message);
      return [];
    }
    return (data as GalleryPhoto[]) || [];
  },

  async addGalleryPhoto(photo: Omit<GalleryPhoto, 'id' | 'created_at'>): Promise<GalleryPhoto> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('gallery_photos')
      .insert([photo])
      .select()
      .single();

    if (error) throw error;
    return data as GalleryPhoto;
  },

  async deleteGalleryPhoto(id: string, photoUrl: string): Promise<boolean> {
    const supabase = createClient();
    if (photoUrl && photoUrl.includes('/storage/v1/object/public/gallery-photos/')) {
      const match = photoUrl.match(/\/storage\/v1\/object\/public\/gallery-photos\/(.+)$/);
      if (match && match[1]) {
        await supabase.storage
          .from('gallery-photos')
          .remove([decodeURIComponent(match[1])]);
      }
    }
    const { data, error } = await supabase.from('gallery_photos').delete().eq('id', id).select();
    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error('Photo could not be deleted from database.');
    }
    return true;
  },

  async updateGalleryOrder(photos: GalleryPhoto[]): Promise<boolean> {
    const supabase = createClient();
    const results = await Promise.all(
      photos.map((p, i) =>
        supabase
          .from('gallery_photos')
          .update({ sort_order: i + 1 })
          .eq('id', p.id)
      )
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
    return true;
  },

  async getGalleryFolders(): Promise<string[]> {
    const photos = await this.getGalleryPhotos();
    const folders = new Set<string>(['General']);
    photos.forEach((p) => {
      if (p.folder && p.folder.trim()) folders.add(p.folder.trim());
    });
    return Array.from(folders);
  },

  // ---------------- SUCCESS STORIES ----------------
  async getStories(): Promise<SuccessStory[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('success_stories')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching stories from Supabase:', error.message);
      return [];
    }
    return (data as SuccessStory[]) || [];
  },

  async addStory(story: Omit<SuccessStory, 'id' | 'created_at'>): Promise<SuccessStory> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('success_stories')
      .insert([story])
      .select()
      .single();

    if (error) throw error;
    return data as SuccessStory;
  },

  async updateStory(id: string, updates: Partial<SuccessStory>): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase.from('success_stories').update(updates).eq('id', id);
    if (error) throw error;
    return true;
  },

  async deleteStory(id: string, photoUrl?: string, videoUrl?: string): Promise<boolean> {
    const supabase = createClient();
    const toRemove: string[] = [];
    if (photoUrl && photoUrl.includes('/storage/v1/object/public/story-photos/')) {
      const match = photoUrl.match(/\/storage\/v1\/object\/public\/story-photos\/(.+)$/);
      if (match && match[1]) toRemove.push(decodeURIComponent(match[1]));
    }
    if (videoUrl && videoUrl.includes('/storage/v1/object/public/story-photos/')) {
      const match = videoUrl.match(/\/storage\/v1\/object\/public\/story-photos\/(.+)$/);
      if (match && match[1]) toRemove.push(decodeURIComponent(match[1]));
    }
    if (toRemove.length > 0) {
      await supabase.storage.from('story-photos').remove(toRemove);
    }

    const { data, error } = await supabase.from('success_stories').delete().eq('id', id).select();
    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error('Success story could not be deleted from database.');
    }
    return true;
  },

  async getStoryFolders(): Promise<string[]> {
    const stories = await this.getStories();
    const folders = new Set<string>(['General']);
    stories.forEach((s) => {
      if (s.folder && s.folder.trim()) folders.add(s.folder.trim());
    });
    return Array.from(folders);
  },

  // ---------------- SETTINGS ----------------
  async getSignatoriesSettings(): Promise<SignatoriesSettings> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('settings')
      .select('value')
      .eq('key', 'signatories')
      .maybeSingle();

    if (!error && data?.value) {
      const val = data.value;
      const logoUrl =
        !val.logo_url || val.logo_url.includes('1796028779033-hfcwnk6')
          ? DEFAULT_SIGNATORIES.logo_url
          : val.logo_url;

      return {
        ...DEFAULT_SIGNATORIES,
        ...val,
        stamp_url: val.stamp_url || DEFAULT_SIGNATORIES.stamp_url,
        logo_url: logoUrl,
      } as SignatoriesSettings;
    }
    return DEFAULT_SIGNATORIES;
  },

  async updateSignatoriesSettings(settings: SignatoriesSettings): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase
      .from('settings')
      .upsert({ key: 'signatories', value: settings, updated_at: new Date().toISOString() });
    if (error) throw error;
    return true;
  },

  async getInstituteSettings(): Promise<InstituteSettings> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('settings')
      .select('value')
      .eq('key', 'institute_info')
      .maybeSingle();

    if (!error && data?.value) {
      return {
        ...DEFAULT_INSTITUTE_SETTINGS,
        ...data.value,
        map_url: data.value.map_url || DEFAULT_INSTITUTE_SETTINGS.map_url,
        social_links: {
          ...DEFAULT_INSTITUTE_SETTINGS.social_links,
          ...(data.value.social_links || {}),
        },
      } as InstituteSettings;
    }
    return DEFAULT_INSTITUTE_SETTINGS;
  },

  async updateInstituteSettings(settings: InstituteSettings): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase
      .from('settings')
      .upsert({ key: 'institute_info', value: settings, updated_at: new Date().toISOString() });
    if (error) throw error;
    return true;
  },

  // ---------------- FILE UPLOAD HELPER ----------------
  async uploadFile(
    bucket: 'gallery-photos' | 'story-photos' | 'certificate-assets' | 'course-photos',
    file: File,
    folder: string = 'General'
  ): Promise<string> {
    const supabase = createClient();
    const cleanFolder = folder.trim().replace(/[^a-zA-Z0-9_-]/g, '_') || 'General';
    const ext = file.name.split('.').pop();
    const fileName = `${cleanFolder}/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${ext}`;

    const { data, error } = await supabase.storage.from(bucket).upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    });

    if (error) throw error;

    const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(fileName);
    return publicUrlData.publicUrl;
  },
};
