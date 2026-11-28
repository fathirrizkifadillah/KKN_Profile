# KKN Kelompok 111 Desa Muncang — Universitas Siliwangi (2026)

> **One Identity, One Purpose, One Journey.**

Portal profil, dokumentasi kegiatan, matriks program kerja harian, dan kompilasi data wilayah **Desa Muncang, Kecamatan Sodonghilir, Kabupaten Tasikmalaya, Jawa Barat** yang dikembangkan oleh **KKN Kelompok 111 Universitas Siliwangi**.

- **Target Domain:** `https://kkn111muncang.vedora.my.id`
- **Dosen Pembimbing Lapangan (DPL):** Ir. Randi Rizal, S.T., M.Kom., Ph.D., IPM.
- **Email Resmi:** `kknunsildesamuncang@gmail.com`
- **Instagram & TikTok:** `@kkn111.muncang`

---

## Fitur Utama

### Halaman Publik
- **Beranda (`/`):** Hero editorial asimetris dengan **3D Overlapping Coverflow Carousel** (auto-slide & *fullscreen lightbox*), pita marquee identitas Desa Muncang, metrik ringkas, serta **Filosofi Logo Interaktif (*Morph*)** yang menguraikan 4 elemen logo KKN 111.
- **Tim & Kepanitiaan (`/tim`):** Daftar 18 slot kepanitiaan lintas 6 divisi lengkap dengan filter divisi, pencarian (nama/prodi/NPM), tampilan **NPM**, tautan **Instagram per anggota**, dan foto profil yang dikelola dari Admin Dashboard.
- **Profil Desa Muncang (`/desa`):** Disusun dalam 5 tab (*Geografis & Umum*, *Sejarah & Pemerintahan*, *Demografi & Wilayah*, *Pendidikan, Kesehatan & Ekonomi*, serta *Verifikasi Data & Referensi*) lengkap dengan peta lokasi, **12 agenda verifikasi lapangan**, dan **11 sumber referensi resmi** (BPS, Kemendikdasmen, dan arsip pemberitaan).
- **Matriks Kegiatan & Program Kerja (`/proker`):** Peta jadwal **harian (`Pra-KKN` + `Hari 1–30`)** dengan rentang zoom per minggu, tampilan kartu detail, filter status & divisi, modal rincian kegiatan, dan tombol **Cetak Matriks**.
- **Jurnal Harian & Galeri (`/dokumentasi`):** Catatan kegiatan harian dengan modal pembaca artikel serta galeri foto berfilter kampung lengkap dengan *lightbox*.
- **Arsip Laporan (`/laporan`) & Kontak (`/kontak`):** Daftar dokumen PDF/tautan publik, kontak resmi, informasi DPL, dan peta lokasi Desa Muncang.

### Portal Admin Pengurus (`/admin`)
- Dilindungi autentikasi (`/admin/login`) untuk pengelolaan konten oleh pengurus/PDD tanpa mengubah kode:
  - **Pengaturan Umum:** Periode & jadwal pelaksanaan, fase (`Pra-KKN` / `Pelaksanaan` / `Pasca-KKN`), alamat posko, tagline, prinsip kelompok, dan visibilitas NPM.
  - **Anggota & IG:** CRUD anggota, unggah/ganti foto profil, edit akun Instagram, dan melengkapi posisi kepanitiaan.
  - **Matriks & Proker:** CRUD kegiatan lengkap dengan pemilih jadwal **30 hari interaktif**, PJ, sasaran, target luaran, status, dan progres.
  - **Jurnal Harian, Galeri Foto, & Arsip Laporan:** CRUD + unggah gambar dan berkas PDF langsung dari browser.
  - **Profil Desa:** Pemutakhiran data desa serta status & catatan lapangan untuk 12 indikator verifikasi.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 (`Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono`)
- **Animasi & Interaksi:** Framer Motion, Lenis Smooth Scroll, HTML5 Canvas Interactive Waves, Phosphor Icons
- **Backend & Storage (Dual-Mode):**
  - **Mode Lokal (Development):** Penyimpanan otomatis ke `data/kkn-db.json` dan `public/uploads/`
  - **Mode Produksi (Deploy):** Supabase (PostgreSQL + Auth + Storage Bucket `kkn-media`)
- **Validasi:** Zod

---

## Struktur Direktori Ringkas

```text
kkn_profile/
├── public/
│   ├── images/
│   │   ├── logo-kelompok.png
│   │   ├── logo-unsil.png
│   │   ├── logo-blu.png
│   │   ├── logo-parts/          # 4 potongan transparan untuk animasi Morph Filosofi Logo
│   │   └── muncang/             # Foto pemandangan asli Desa Muncang
│   └── uploads/                 # Penyimpanan unggahan lokal (saat dev)
├── src/
│   ├── app/
│   │   ├── (public)/            # Shared persistent layout + seluruh halaman publik
│   │   ├── admin/               # Halaman login & dashboard pengurus
│   │   └── api/                 # API auth, CRUD, & file upload
│   ├── components/              # Komponen UI publik, animasi, & modul admin
│   ├── lib/                     # db.ts, auth.ts, storage.ts, seed-data.ts, supabase/
│   └── types/                   # Definisi tipe data TypeScript
├── supabase/
│   └── schema.sql               # Skema tabel Postgres, RLS policy, & storage bucket
├── .env.example                 # Template environment variables
└── DEPLOY_SUPABASE.md           # Panduan lengkap deploy Vercel + Supabase
```

---

## Menjalankan Secara Lokal

1. **Install dependensi:**
   ```bash
   npm install
   ```
2. **Jalankan server development (Turbopack):**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000`.
3. **Atau jalankan versi production lokal (lebih cepat untuk preview/ngrok):**
   ```bash
   npm run build
   npm run start
   ```
4. **Akses Admin Dashboard (Mode Lokal):**
   - URL: `http://localhost:3000/admin`
   - Email default: `kknunsildesamuncang@gmail.com`
   - Kata sandi default: `kkn111muncang2026` *(dapat diubah melalui `.env.local` sesuai `.env.example`)*

---

## Deployment (Vercel + Supabase)

Website ini siap dideploy gratis ke **Vercel** menggunakan akun **Supabase** resmi kelompok (`kknunsildesamuncang@gmail.com`) dengan custom subdomain **`kkn111muncang.vedora.my.id`**.

1. Buat project baru di [supabase.com](https://supabase.com) (region Singapore), lalu jalankan `supabase/schema.sql` di **SQL Editor**.
2. Buat akun pengurus di **Authentication → Users** menggunakan email `kknunsildesamuncang@gmail.com`.
3. Import repository ke **Vercel** dan tambahkan 3 Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Hubungkan subdomain `kkn111muncang.vedora.my.id` di **Vercel → Settings → Domains** menggunakan record `CNAME` pada DNS `vedora.my.id`.

Panduan detail tersedia di [DEPLOY_SUPABASE.md](DEPLOY_SUPABASE.md).

---

## Catatan Sementara

- Project saat ini berada pada fase **Pra-KKN (2026)**. Beberapa data lapangan seperti jadwal pelaksanaan final, alamat lengkap posko, foto profil anggota, slot Sekretaris 2, dan 12 indikator verifikasi Desa Muncang akan dilengkapi secara bertahap melalui Portal Admin Pengurus.
