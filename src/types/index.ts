export interface Student {
  id: string;
  student_name: string;
  father_name: string;
  cnic: string;
  phone: string;
  course_name: string;
  duration: string;
  created_at: string;
}

export interface Course {
  id: string;
  course_name: string;
  duration: string;
  subjects: string[]; // 20 subjects
}

export interface Certificate {
  id: string;
  certificate_id: string; // e.g. AMT-2026-0001
  student_id?: string;
  student_name: string;
  father_name: string;
  cnic: string;
  course_name: string;
  duration: string;
  held_from: string;
  held_to: string;
  issue_date: string;
  marks: string; // e.g. 89
  grade: string; // e.g. A
  status: 'active' | 'revoked';
  left_signatory_name: string;
  left_signatory_title: string;
  left_signature_url: string;
  right_signatory_name: string;
  right_signatory_title: string;
  right_signature_url: string;
  stamp_url: string;
  subjects: string[]; // 20 subjects snapshot
  created_at: string;
}

export interface GalleryPhoto {
  id: string;
  photo_url: string;
  caption: string;
  folder?: string;
  sort_order: number;
  created_at: string;
}

export interface SuccessStory {
  id: string;
  student_name: string; // Used for Caption / Student Title
  course_name?: string;
  job?: string;
  story?: string;
  photo_url?: string;
  video_url?: string;
  folder?: string;
  created_at: string;
}

export interface SignatoriesSettings {
  left_signatory_name: string;
  left_signatory_title: string;
  left_signature_url: string;
  right_signatory_name: string;
  right_signatory_title: string;
  right_signature_url: string;
  stamp_url: string;
  logo_url: string;
}

export interface InstituteSettings {
  name: string;
  owner: string;
  licence_no: string;
  trademark_no: string;
  address: string;
  landline: string;
  whatsapp1: string;
  whatsapp2: string;
  timings: string;
  faqs: { question: string; answer: string }[];
}
