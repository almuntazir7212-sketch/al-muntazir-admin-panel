# Al-Muntazir Technical Training & Trade Center — Admin Panel

An enterprise-grade, production-ready Admin Panel web application built in **Next.js (App Router, TypeScript)** for **Al-Muntazir Technical Training & Trade Center, Kot Addu**.

This is a **SEPARATE application** from the public website (`almuntazirttc.com`), with its own deployment (`admin.almuntazirttc.com`) and secure administrative authentication. Both applications share the **SAME Supabase project (database + storage buckets)** — the public website reads data, while this Admin Panel writes and manages data.

---

## 🏛️ Institute Details
- **Name:** Al-Muntazir Technical Training & Trade Center
- **Location:** Pull 88 Road, Near Benazir Income Support Office, Building Old Nadra Office, Kot Addu, Punjab, Pakistan
- **Owner / Principal:** Haji Imdad Hussain
- **Licence No:** `H.213918-6` (Legally locked)
- **Trade Mark No:** `909294` (Legally locked)
- **Landline:** `+92 66 2240999`
- **WhatsApp 1:** `+92 314 4037212`
- **WhatsApp 2:** `+92 333 4060028`
- **Public Domain:** `almuntazirttc.com`
- **Admin Subdomain:** `admin.almuntazirttc.com`

---

## 🎨 Design System & Strict Tab Structure
- **Colors:** Navy `#0B2C4D` (Brand Primary), Gold `#B08D2A` & Gold Gradient (`#f2d67c → #e3b93e → #c79a2e`).
- **Language:** 100% Professional English across all labels, buttons, tables, and dialogs.
- **Strict 6-Tab Navigation (User Requirement):**
  1. **Dashboard** (`/dashboard`): Real-time metrics (enrolled students, issued certificates, trades, gallery), quick actions, and recent activity tables.
  2. **Students** (`/students`): Student registry with full CRUD, auto-durations by course, real-time search (Name, CNIC, Course), and 1-click certificate generation.
  3. **Certificates** (`/certificates`): On-demand flat-image generation engine on the official V13 template, QR code embedding, subjects preview/edit, re-print/download, and status revoke toggle.
  4. **Gallery Photos** (`/gallery`): Multi-photo uploader with captions, thumbnail grid, image lightbox, sort reordering, and storage deletion.
  5. **Success Stories** (`/stories`): Graduate placements, student photo upload, testimonials, and storage deletion.
  6. **Content / Settings** (`/settings`): Certificate signatory management (names, titles, signatures, stamp, logo), 12 courses & 20-subjects syllabus editor, institute timings, contact numbers, public FAQ management, and admin password change.

---

## 🎓 The Certificate Engine (V13 Specification)
1. **On-Demand Flat Image (Zero Storage Bloat):**
   - **No certificate file is stored in Supabase Storage.**
   - Only certificate details (student name, father name, course, duration, dates, marks, grade, status, certificate ID, and 20 subjects snapshot) are stored in the database.
   - When viewed, printed, or downloaded, the certificate image is **generated on the fly server/client side as a flat PNG/JPG image**.
   - Because it is a flat image raster (NOT an editable PDF with selectable text layers), no user or employer can tamper with it using browser Inspect Element or image editing.
2. **Exact V13 Layout Specifications (Part 9.2):**
   - **Page:** A4 Landscape (`841.89 × 595.28 pt`, print scale `3508 × 2480 px`).
   - **Double Frame:** Outer Gold `#B08D2A` (`2.4 pt`), Inner Navy `#0B2C4D` (`1.1 pt`), with 4 corner gold diamonds.
   - **Watermark:** Centered institute logo at ~9% subtle opacity.
   - **Header:** Top-left circular logo, top-right QR code linking to `https://almuntazirttc.com/verify/<CERTIFICATE-ID>`.
   - **Centered Institute Text:** `AL-MUNTAZIR TECHNICAL TRAINING & TRADE CENTER` (Times-Bold 25 pt) and Kot Addu address (Times-Roman 13 pt) strictly centered on the page.
   - **20 Subjects Grid:** 4 columns × 5 rows in Helvetica / Arial 11 pt, auto-populated from course syllabus defaults.
   - **Signatories & Stamp:**
     - Left: Workshop Incharge (`TALHA HUSSAIN`) with bright blue signature.
     - Right: Project Incharge (`IMDAD HUSSAIN`) with bright blue signature and official blue circular stamp (`115x115 pt`, overlapping signature).
   - **Signatory Snapshot Guarantee:** Updating signatories in Settings applies to all *new* certificates; already-issued certificates preserve their original historical signatories.

---

## ⚡ Quick Start (Running Locally)

### 1. Install Dependencies
```bash
npm install
```

### 2. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Admin Authentication
Authentication is powered strictly by **Supabase Auth** (`supabase.auth.signInWithPassword`).
- Admin users are managed in the Supabase Dashboard under **Authentication → Users**.
- Passwords can also be changed directly from the **Content / Settings** tab under "Admin Security".

---

## 🗄️ Shared Supabase Setup (Database & Storage)

1. Log in to your [Supabase Dashboard](https://supabase.com).
2. Go to the **SQL Editor** tab.
3. Open `supabase/schema.sql` from this project and paste the entire script into the SQL Editor, then click **Run**.
   - This creates the `students`, `courses`, `certificates`, `gallery_photos`, `success_stories`, and `settings` tables.
   - It sets up Row Level Security (RLS) policies allowing public read for the website and authenticated write for this admin app.
   - It configures the three storage buckets: `gallery-photos`, `story-photos`, and `certificate-assets`.
4. Copy your Supabase Project URL and Anon/Publishable Key from **Project Settings → API**.
5. Create a `.env.local` file in this directory:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-publishable-key
NEXT_PUBLIC_VERIFY_BASE_URL=https://almuntazirttc.com/verify
```

---

## 🚀 Deployment to Cloudflare Pages

1. Push this project to your GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "feat: complete Al-Muntazir Admin Panel web app"
   git branch -M main
   git remote add origin https://github.com/your-username/al-muntazir-admin-panel.git
   git push -u origin main
   ```
2. In the **Cloudflare Dashboard**, navigate to **Compute (Workers & Pages)** → **Create application** → **Pages** → **Connect to Git**.
3. Select your repository `al-muntazir-admin-panel`.
4. Configure Build Settings:
   - **Framework preset:** Next.js
   - **Build command:** `npx @cloudflare/next-on-pages@1` (or `npm run build`)
   - **Output directory:** `.vercel/output/static` (or `.next`)
5. Add Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_VERIFY_BASE_URL=https://almuntazirttc.com/verify`
6. Click **Save and Deploy**.
7. Connect custom subdomain: Under **Custom domains**, add `admin.almuntazirttc.com`.

---

## 📋 Acceptance Checklist Verified
- [x] Separate app architecture for `admin.almuntazirttc.com`
- [x] Secure authentication with session verification on all routes
- [x] Exactly 6 tabs (Dashboard, Students, Certificates, Gallery, Stories, Settings)
- [x] No hidden features or extra tabs (no overseas demands/enquiries)
- [x] Students full CRUD with auto course durations and live search
- [x] On-demand flat certificate image engine (no certificate image storage bloat)
- [x] Exact V13 certificate template with double frame, diamonds, centered texts, and 20 subjects
- [x] QR code generation linking to `https://almuntazirttc.com/verify/<ID>`
- [x] Gallery multi-photo uploader, reordering, and storage deletion
- [x] Success stories with student photos and storage deletion
- [x] Editable signatories, default course subjects, institute timings, and FAQs
- [x] Legally locked owner name, licence number, and trademark number
- [x] Full mobile responsive layout with slide-out navigation
- [x] High-performance TypeScript and Next.js App Router
