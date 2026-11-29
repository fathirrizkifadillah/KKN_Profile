-- ==============================================================================
-- KKN Kelompok 111 Desa Muncang (Universitas Siliwangi)
-- Production PostgreSQL Schema for Supabase (Opsi B Deployment)
-- Follows Supabase Postgres Best Practices: UUID/text PKs, RLS, indexes, triggers
-- ==============================================================================

-- 1. Single-row Site Settings table
create table if not exists public.site_settings (
  id text primary key default 'default',
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- 2. Single-row Village Profile table
create table if not exists public.village_profile (
  id text primary key default 'default',
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- 3. Members table
create table if not exists public.members (
  id text primary key,
  sort_order integer not null default 0,
  name text not null,
  npm text not null default '',
  role text not null,
  division text not null,
  major text not null default '',
  instagram text not null default '',
  photo_url text not null default '',
  is_vacant boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists idx_members_division_order on public.members (division, sort_order);

-- 4. Program Kerja & Matriks Kegiatan table
create table if not exists public.program_kerja (
  id text primary key,
  title text not null,
  category text not null,
  division text not null,
  pic text not null default '',
  target_audience text not null default 'Masyarakat Desa Muncang',
  output text not null default '',
  weeks jsonb not null default '["Pra-KKN"]'::jsonb,
  days jsonb not null default '[]'::jsonb,
  pra_kkn boolean not null default true,
  status text not null default 'Direncanakan',
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  target_location text not null default 'Desa Muncang',
  schedule text not null default '',
  summary text not null default '',
  objectives jsonb not null default '[]'::jsonb,
  created_at text not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_proker_status on public.program_kerja (status, created_at desc);

-- 5. Daily Journals table
create table if not exists public.journal_entries (
  id text primary key,
  title text not null,
  entry_date text not null,
  location text not null default 'Desa Muncang',
  author text not null default 'Tim KKN 111',
  category text not null default 'Kegiatan',
  summary text not null default '',
  content text not null default '',
  cover_image text not null default '',
  created_at text not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_journals_date on public.journal_entries (entry_date desc);

-- 6. Gallery Items table
create table if not exists public.gallery_items (
  id text primary key,
  title text not null,
  caption text not null default '',
  location text not null default 'Desa Muncang',
  category text not null default 'Lanskap Desa',
  image_url text not null,
  taken_date text not null,
  created_at text not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_gallery_location on public.gallery_items (location, taken_date desc);

-- 7. Reports / Documents table
create table if not exists public.report_docs (
  id text primary key,
  title text not null,
  category text not null,
  description text not null default '',
  file_url text not null default '',
  published_date text not null,
  file_size_label text not null default '',
  status text not null default 'Segera Terbit',
  created_at text not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_reports_status on public.report_docs (status, published_date desc);

-- 8. Weekly Reports (Laporan Mingguan Kelompok — Format LPPM Unsil)
create table if not exists public.weekly_reports (
  id text primary key,
  week_number integer not null,
  period_range text not null default '',
  participant_count integer not null default 17,
  programs_executed text not null default 'Belum ada',
  achievement_level text not null default 'Belum ada',
  obstacles_and_solutions text not null default 'Belum ada',
  sign_date text not null default '',
  status text not null default 'Draft',
  updated_at timestamptz not null default now()
);

create index if not exists idx_weekly_reports_week on public.weekly_reports (week_number asc);

-- ==============================================================================
-- Row Level Security (RLS)
-- Public visitors: read-only SELECT
-- Authenticated admin users: full CRUD
-- ==============================================================================
alter table public.site_settings enable row level security;
alter table public.village_profile enable row level security;
alter table public.members enable row level security;
alter table public.program_kerja enable row level security;
alter table public.journal_entries enable row level security;
alter table public.gallery_items enable row level security;
alter table public.report_docs enable row level security;
alter table public.weekly_reports enable row level security;

-- Public read policies
create policy "Public read site_settings" on public.site_settings for select using (true);
create policy "Public read village_profile" on public.village_profile for select using (true);
create policy "Public read members" on public.members for select using (true);
create policy "Public read program_kerja" on public.program_kerja for select using (true);
create policy "Public read journal_entries" on public.journal_entries for select using (true);
create policy "Public read gallery_items" on public.gallery_items for select using (true);
create policy "Public read report_docs" on public.report_docs for select using (true);
create policy "Public read weekly_reports" on public.weekly_reports for select using (true);

-- Authenticated admin full access policies
create policy "Admin write site_settings" on public.site_settings for all to authenticated using (true) with check (true);
create policy "Admin write village_profile" on public.village_profile for all to authenticated using (true) with check (true);
create policy "Admin write members" on public.members for all to authenticated using (true) with check (true);
create policy "Admin write program_kerja" on public.program_kerja for all to authenticated using (true) with check (true);
create policy "Admin write journal_entries" on public.journal_entries for all to authenticated using (true) with check (true);
create policy "Admin write gallery_items" on public.gallery_items for all to authenticated using (true) with check (true);
create policy "Admin write report_docs" on public.report_docs for all to authenticated using (true) with check (true);
create policy "Admin write weekly_reports" on public.weekly_reports for all to authenticated using (true) with check (true);

-- ==============================================================================
-- Storage Bucket for Member Photos, Gallery, Journal Covers & PDF Reports
-- ==============================================================================
insert into storage.buckets (id, name, public)
values ('kkn-media', 'kkn-media', true)
on conflict (id) do nothing;

create policy "Public read kkn-media"
on storage.objects for select
using (bucket_id = 'kkn-media');

create policy "Authenticated upload kkn-media"
on storage.objects for insert to authenticated
with check (bucket_id = 'kkn-media');

create policy "Authenticated update kkn-media"
on storage.objects for update to authenticated
using (bucket_id = 'kkn-media');

create policy "Authenticated delete kkn-media"
on storage.objects for delete to authenticated
using (bucket_id = 'kkn-media');
