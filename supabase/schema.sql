-- ==============================================================================
-- Al-Muntazir Technical Training & Trade Center, Kot Addu
-- Database Schema for Shared Supabase Backend
-- ==============================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Students Table
CREATE TABLE IF NOT EXISTS public.students (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_name TEXT NOT NULL,
    father_name TEXT NOT NULL,
    cnic TEXT NOT NULL,
    phone TEXT NOT NULL,
    course_name TEXT NOT NULL,
    duration TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index for searching students
CREATE INDEX IF NOT EXISTS idx_students_search ON public.students (student_name, cnic, course_name);

-- 3. Courses Table (12 Trades with default 20 subjects each)
CREATE TABLE IF NOT EXISTS public.courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_name TEXT UNIQUE NOT NULL,
    duration TEXT NOT NULL,
    subjects JSONB NOT NULL DEFAULT '[]'::jsonb,
    photo_url TEXT DEFAULT '',
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS photo_url TEXT DEFAULT '';
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- 4. Certificates Table
-- Notice: NO certificate image file is stored! Only details are saved.
-- Image is generated on demand on the fly.
CREATE TABLE IF NOT EXISTS public.certificates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    certificate_id TEXT UNIQUE NOT NULL, -- e.g. AMT-2026-0001
    student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
    student_name TEXT NOT NULL,
    father_name TEXT NOT NULL,
    cnic TEXT NOT NULL,
    course_name TEXT NOT NULL,
    duration TEXT NOT NULL,
    held_from TEXT NOT NULL,
    held_to TEXT NOT NULL,
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    marks TEXT NOT NULL DEFAULT '89',
    grade TEXT NOT NULL DEFAULT 'A',
    status TEXT NOT NULL DEFAULT 'active', -- 'active' or 'revoked'
    left_signatory_name TEXT NOT NULL DEFAULT 'TALHA HUSSAIN',
    left_signatory_title TEXT NOT NULL DEFAULT 'Workshop Incharge',
    left_signature_url TEXT NOT NULL DEFAULT '/assets/signature_talha.png',
    right_signatory_name TEXT NOT NULL DEFAULT 'IMDAD HUSSAIN',
    right_signatory_title TEXT NOT NULL DEFAULT 'Project Incharge',
    right_signature_url TEXT NOT NULL DEFAULT '/assets/signature_imdad.png',
    stamp_url TEXT NOT NULL DEFAULT '/assets/stamp.png',
    subjects JSONB NOT NULL DEFAULT '[]'::jsonb, -- Snapshot of 20 subjects at issue time
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_certificates_search ON public.certificates (certificate_id, student_name, cnic, course_name);

-- 5. Gallery Photos Table (Bucket: gallery-photos)
CREATE TABLE IF NOT EXISTS public.gallery_photos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    photo_url TEXT NOT NULL,
    caption TEXT NOT NULL,
    folder TEXT NOT NULL DEFAULT 'General',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.gallery_photos ADD COLUMN IF NOT EXISTS folder TEXT NOT NULL DEFAULT 'General';

-- 6. Success Stories Table (Bucket: story-photos)
CREATE TABLE IF NOT EXISTS public.success_stories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_name TEXT NOT NULL, -- Caption / Student Title
    course_name TEXT DEFAULT '',
    job TEXT DEFAULT '',
    story TEXT DEFAULT '',
    photo_url TEXT DEFAULT '',
    video_url TEXT DEFAULT '',
    folder TEXT NOT NULL DEFAULT 'General',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.success_stories ADD COLUMN IF NOT EXISTS video_url TEXT DEFAULT '';
ALTER TABLE public.success_stories ADD COLUMN IF NOT EXISTS folder TEXT NOT NULL DEFAULT 'General';
ALTER TABLE public.success_stories ALTER COLUMN photo_url DROP NOT NULL;
ALTER TABLE public.success_stories ALTER COLUMN course_name DROP NOT NULL;
ALTER TABLE public.success_stories ALTER COLUMN job DROP NOT NULL;
ALTER TABLE public.success_stories ALTER COLUMN story DROP NOT NULL;

-- 7. Settings / Content Table
CREATE TABLE IF NOT EXISTS public.settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Insert Default Settings
INSERT INTO public.settings (key, value) VALUES
('signatories', jsonb_build_object(
    'left_signatory_name', 'TALHA HUSSAIN',
    'left_signatory_title', 'Workshop Incharge',
    'left_signature_url', '/assets/signature_talha.png',
    'right_signatory_name', 'IMDAD HUSSAIN',
    'right_signatory_title', 'Project Incharge',
    'right_signature_url', '/assets/signature_imdad.png',
    'stamp_url', '/assets/stamp.png',
    'logo_url', '/assets/logo.png'
)),
('institute_info', jsonb_build_object(
    'name', 'Al-Muntazir Technical Training & Trade Center, Kot Addu',
    'owner', 'Haji Imdad Hussain',
    'licence_no', 'H.213918-6',
    'trademark_no', '909294',
    'address', 'Pull 88 Road, Near Benazir Income Support Office, Building Old Nadra Office, Kot Addu',
    'landline', '+92 66 2240999',
    'whatsapp1', '+92 314 4037212',
    'whatsapp2', '+92 333 4060028',
    'timings', 'Mon–Sat 8:00 AM – 5:00 PM',
    'hero_headline', 'Premier Technical Training & Trade Center in Kot Addu',
    'hero_subtext', 'Empowering youth with certified technical trade skills, government-licensed trade tests, and direct international employment pathways.',
    'about_text', 'Al-Muntazir Technical Training & Trade Center is a leading technical training and certification institute located in Kot Addu, Punjab. Operating under Government Licence No. H.213918-6 and Trade Mark No. 909294, we provide hands-on workshop training across welding, pipe fabrication, electrical, plumbing, and industrial trades.',
    'footer_text', 'Al-Muntazir Technical Training & Trade Center, Kot Addu. Government Licensed & Trade Marked Technical Institute.',
    'floating_whatsapp', '+92 314 4037212',
    'social_links', jsonb_build_object(
        'facebook', 'https://facebook.com/almuntazirttc',
        'instagram', 'https://instagram.com/almuntazirttc',
        'youtube', 'https://youtube.com/@almuntazirttc',
        'tiktok', ''
    )
))
ON CONFLICT (key) DO NOTHING;

-- 8. Enable Row Level Security (RLS)
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.success_stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- 9. RLS Policies
-- Public Website: SELECT only
CREATE POLICY "Public website can read courses" ON public.courses FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public website can read certificates for verification" ON public.certificates FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public website can read gallery" ON public.gallery_photos FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public website can read stories" ON public.success_stories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public website can read settings" ON public.settings FOR SELECT TO anon, authenticated USING (true);

-- Admin Panel: FULL ACCESS to authenticated users
CREATE POLICY "Admin full access students" ON public.students FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin full access courses" ON public.courses FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin full access certificates" ON public.certificates FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin full access gallery" ON public.gallery_photos FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin full access stories" ON public.success_stories FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin full access settings" ON public.settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 10. Storage Buckets Setup (Run in Supabase Storage or Dashboard)
-- Insert buckets into storage.buckets if not exist:
INSERT INTO storage.buckets (id, name, public) VALUES
('gallery-photos', 'gallery-photos', true),
('story-photos', 'story-photos', true),
('certificate-assets', 'certificate-assets', true),
('course-photos', 'course-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies:
CREATE POLICY "Public bucket read access gallery" ON storage.objects FOR SELECT USING (bucket_id = 'gallery-photos');
CREATE POLICY "Public bucket read access stories" ON storage.objects FOR SELECT USING (bucket_id = 'story-photos');
CREATE POLICY "Public bucket read access certificate-assets" ON storage.objects FOR SELECT USING (bucket_id = 'certificate-assets');
CREATE POLICY "Public bucket read access course-photos" ON storage.objects FOR SELECT USING (bucket_id = 'course-photos');

CREATE POLICY "Admin upload access gallery" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'gallery-photos');
CREATE POLICY "Admin delete access gallery" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'gallery-photos');

CREATE POLICY "Admin upload access stories" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'story-photos');
CREATE POLICY "Admin delete access stories" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'story-photos');

CREATE POLICY "Admin upload access certificate-assets" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'certificate-assets');
CREATE POLICY "Admin delete access certificate-assets" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'certificate-assets');

CREATE POLICY "Admin upload access course-photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'course-photos');
CREATE POLICY "Admin delete access course-photos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'course-photos');
