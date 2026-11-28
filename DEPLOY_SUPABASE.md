# Panduan Deploy ke Supabase + Vercel (Opsi B)

Website **KKN 111 Desa Muncang** dirancang dual-mode:
- **Saat pengembangan lokal (tanpa `.env` Supabase):** otomatis memakai penyimpanan lokal (`data/kkn-db.json` dan `public/uploads/`) serta login admin lokal (`kknunsildesamuncang@gmail.com` / `kkn111muncang2026`).
- **Saat deploy online (Supabase + Vercel):** otomatis beralih ke **Supabase Postgres**, **Supabase Auth**, dan **Supabase Storage (`kkn-media`)**.

## Langkah Deploy

1. **Buat Project Supabase** di [supabase.com](https://supabase.com) (pilih region Singapore agar cepat dari Indonesia).
2. **Jalankan Schema SQL:**
   - Buka **SQL Editor** di dashboard Supabase.
   - Salin seluruh isi file `supabase/schema.sql` dan jalankan (*Run*).
   - Ini otomatis membuat semua tabel (`site_settings`, `village_profile`, `members`, `program_kerja`, `journal_entries`, `gallery_items`, `report_docs`), policy Row Level Security (RLS), serta storage bucket publik `kkn-media`.
3. **Buat Akun Admin Pengurus:**
   - Masuk ke menu **Authentication -> Users -> Add user**.
   - Masukkan email dan password admin (misal `kknunsildesamuncang@gmail.com`) lalu centang *Auto Confirm User*.
4. **Atur Environment Variables di Vercel (atau `.env.local`):**
   - `NEXT_PUBLIC_SUPABASE_URL` -> Project URL dari *Project Settings -> API*
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` -> `anon public` key
   - `SUPABASE_SERVICE_ROLE_KEY` -> `service_role` key (rahasia, hanya di server)
5. **Deploy ke Vercel:**
   - Push repository ke GitHub, lalu import ke Vercel dan masukkan 3 environment variable di atas.
   - Selesai! Pengurus bisa langsung login lewat `/admin/login` dari HP maupun laptop.
