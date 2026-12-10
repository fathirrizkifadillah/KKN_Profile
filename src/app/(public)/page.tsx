import Link from "next/link";
import {
  CalendarBlank,
  Compass,
  FileText,
  MapPin,
  MapTrifold,
  UsersThree,
} from "@phosphor-icons/react/dist/ssr";
import { LogoPhilosophyExplorer } from "@/components/LogoPhilosophyExplorer";
import { LocationLink } from "@/components/LocationLink";
import { HeritageMarquee } from "@/components/motion/HeritageMarquee";
import { InteractiveCollage } from "@/components/motion/InteractiveCollage";
import { ScrollReveal, SpringCard } from "@/components/motion/ScrollReveal";
import { getDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await getDatabase();
  const { settings, members, proker, journals, gallery, village } = db;
  const activeMembers = members.filter((m) => !m.isVacant).length;
  const verifiedDataCount = village.verificationItems.filter(
    (v) => v.status === "Terverifikasi"
  ).length;

  return (
    <>
      {/* Asymmetric Editorial Hero */}
      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <ScrollReveal className="lg:col-span-6" y={16}>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/images/logo-unsil.png"
                    alt="Logo Universitas Siliwangi"
                    className="h-8 w-8 object-contain"
                  />
                  <img
                    src="/images/logo-blu.png"
                    alt="Logo Badan Layanan Umum"
                    className="h-8 w-8 object-contain"
                  />
                  <img
                    src="/images/logo-kelompok.png"
                    alt="Logo KKN 111 Desa Muncang"
                    className="h-8 w-8 object-contain"
                  />
                </div>
                <span className="hidden h-5 w-px bg-line-strong sm:inline-block" />
                <p className="text-sm font-medium text-ink-muted">
                  {settings.university} ({settings.year}) &mdash; Tahap {settings.phase}
                </p>
              </div>

              <h1 className="mt-6 font-display text-4xl font-semibold tracking-tight text-maroon sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
                {settings.groupName}
              </h1>

              <p className="mt-4 font-display text-xl text-sage-deep">
                {settings.tagline}
              </p>

              <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-ink-muted">
                {settings.heroIntro}
              </p>

              <dl className="mt-7 divide-y divide-line rounded-2xl border border-line bg-surface/90 px-5 py-1 text-sm backdrop-blur-xs">
                <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="text-ink-muted">Dosen Pembimbing Lapangan</dt>
                  <dd className="font-medium text-ink">{settings.dplName}</dd>
                </div>
                <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="text-ink-muted">Lokasi Pengabdian</dt>
                  <dd className="font-medium text-ink">
                    {settings.villageName}, {settings.districtName}
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="text-ink-muted">Jadwal Pelaksanaan</dt>
                  <dd className="font-medium text-ink">{settings.scheduleLabel}</dd>
                </div>
              </dl>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/desa"
                  className="inline-flex h-12 items-center justify-center rounded-full bg-maroon px-6 text-sm font-medium text-paper transition-all hover:-translate-y-0.5 hover:bg-maroon-soft active:scale-[0.98]"
                >
                  Jelajahi Profil Desa Muncang
                </Link>
                <Link
                  href="/tim"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-maroon/30 bg-surface/90 px-6 text-sm font-medium text-maroon transition-all hover:-translate-y-0.5 hover:border-maroon hover:bg-maroon-tint active:scale-[0.98]"
                >
                  Kenali Tim KKN 111
                </Link>
              </div>
            </ScrollReveal>

            <ScrollReveal className="lg:col-span-6" delay={0.1} y={20}>
              <InteractiveCollage galleryItems={gallery} />
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Continuous Living Editorial Marquee */}
      <HeritageMarquee />

      {/* Hairline Metrics Strip */}
      <section className="border-b border-line bg-surface/85 backdrop-blur-xs">
        <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" y={14}>
          <dl className="grid grid-cols-2 sm:grid-cols-4">
            <div className="py-5 pr-4 sm:px-6 sm:py-6 sm:pl-0">
              <dt className="flex items-center gap-2 text-xs text-ink-muted">
                <UsersThree size={16} className="shrink-0 text-maroon" />
                <span>Anggota Terdaftar</span>
              </dt>
              <dd className="font-mono-num mt-2 text-2xl font-semibold text-ink sm:text-3xl">
                {activeMembers}
              </dd>
              <p className="mt-0.5 text-xs text-ink-muted">
                6 divisi lintas jurusan
              </p>
            </div>

            <div className="border-l border-line py-5 pl-4 sm:px-6 sm:py-6">
              <dt className="flex items-center gap-2 text-xs text-ink-muted">
                <MapPin size={16} className="shrink-0 text-sage-deep" />
                <span>Luas Wilayah Desa</span>
              </dt>
              <dd className="font-mono-num mt-2 text-2xl font-semibold text-ink sm:text-3xl">
                {village.areaKm2}
              </dd>
              <p className="mt-0.5 text-xs text-ink-muted">
                {village.elevationMdpl} &mdash; {village.riceFieldHa} sawah
              </p>
            </div>

            <div className="border-t border-line py-5 pr-4 sm:border-t-0 sm:border-l sm:px-6 sm:py-6">
              <dt className="flex items-center gap-2 text-xs text-ink-muted">
                <Compass size={16} className="shrink-0 text-maroon" />
                <span>Program Kerja</span>
              </dt>
              <dd className="font-mono-num mt-2 text-2xl font-semibold text-ink sm:text-3xl">
                {proker.length}
              </dd>
              <p className="mt-0.5 text-xs text-ink-muted">
                Tercatat hingga fase {settings.phase}
              </p>
            </div>

            <div className="border-t border-l border-line py-5 pl-4 sm:border-t-0 sm:px-6 sm:py-6 sm:pr-0">
              <dt className="flex items-center gap-2 text-xs text-ink-muted">
                <FileText size={16} className="shrink-0 text-sage-deep" />
                <span>Verifikasi Desa</span>
              </dt>
              <dd className="font-mono-num mt-2 text-2xl font-semibold text-ink sm:text-3xl">
                {verifiedDataCount}/{village.verificationItems.length}
              </dd>
              <p className="mt-0.5 text-xs text-ink-muted">
                Indikator lapangan dipantau
              </p>
            </div>
          </dl>
        </ScrollReveal>
      </section>

      {/* Interactive Logo Philosophy Section */}
      <ScrollReveal y={22}>
        <LogoPhilosophyExplorer tagline={settings.tagline} />
      </ScrollReveal>

      {/* Principles — 2-Column Editorial Split */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <ScrollReveal className="grid grid-cols-1 gap-10 border-t border-line pt-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-maroon">
              Arah Pengabdian KKN 111
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-muted">
              Tiga pegangan kerja yang diturunkan langsung dari filosofi emblem
              KKN 111 Desa Muncang dalam mendampingi warga.
            </p>
          </div>
          <div className="divide-y divide-line border-t border-line lg:col-span-8 lg:border-t-0">
            {settings.principles.map((p, idx) => (
              <div
                key={p.title}
                className="grid grid-cols-1 gap-2 py-6 first:pt-0 sm:grid-cols-12 sm:gap-6"
              >
                <div className="sm:col-span-5">
                  <span className="font-mono-num text-xs text-sage-deep">
                    0{idx + 1}
                  </span>
                  <h3 className="mt-1 font-display text-xl font-semibold text-ink">
                    {p.title}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-ink-muted sm:col-span-7">
                  {p.description}
                </p>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* Village Spotlight Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="group overflow-hidden rounded-3xl border border-line bg-surface/92 backdrop-blur-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="p-8 sm:p-10 lg:col-span-7">
                <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">
                  Mengenal Desa Muncang, Kecamatan Sodonghilir
                </h2>
                <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-ink-muted">
                  {village.overview}
                </p>

                <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-6 sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-ink-muted">Penduduk (Akhir 2025)</dt>
                    <dd className="font-mono-num mt-1 text-base font-semibold text-maroon sm:text-lg">
                      {village.populationBps2023.toLocaleString("id-ID")} jiwa
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-muted">Kepala Desa</dt>
                    <dd className="mt-1 text-base font-semibold text-ink sm:text-lg">
                      {village.villageHeadName}
                    </dd>
                  </div>
                  <div className="col-span-2 border-t border-line/70 pt-3 sm:col-span-1 sm:border-t-0 sm:pt-0">
                    <dt className="text-xs text-ink-muted">Kode Wilayah</dt>
                    <dd className="font-mono-num mt-1 text-base font-semibold text-ink sm:text-lg">
                      {village.villageCode}
                    </dd>
                  </div>
                </dl>

                <div className="mt-7 flex flex-wrap gap-3">
                  <Link
                    href="/desa"
                    className="inline-flex h-11 items-center rounded-full bg-maroon px-5 text-sm font-medium text-paper transition-all hover:-translate-y-0.5 hover:bg-maroon-soft active:scale-[0.98]"
                  >
                    Baca Data &amp; Referensi Lengkap
                  </Link>
                  <Link
                    href="/desa#peta-digital"
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-maroon/30 bg-surface px-5 text-sm font-medium text-maroon transition-all hover:-translate-y-0.5 hover:border-maroon hover:bg-maroon-tint active:scale-[0.98]"
                  >
                    <MapTrifold size={17} weight="duotone" />
                    <span>Jelajahi Peta Digital</span>
                  </Link>
                </div>
              </div>

              <div className="relative min-h-64 overflow-hidden lg:col-span-5">
                <img
                  src="/images/muncang/pemandangan-3.jpg"
                  alt="Suasana Desa Muncang, Kecamatan Sodonghilir"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* Program Kerja & Latest Journal Asymmetric Row */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <ScrollReveal className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="flex items-end justify-between gap-4 border-b border-line pb-4">
              <div className="min-w-0">
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Program Kerja
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Agenda lintas divisi dari tahap Pra-KKN hingga pelaksanaan.
                </p>
              </div>
              <Link
                href="/proker"
                className="shrink-0 whitespace-nowrap text-sm font-medium text-maroon hover:underline"
              >
                Lihat semua
              </Link>
            </div>

            <div className="mt-5 space-y-4">
              {proker.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line-strong bg-surface/80 p-8 text-center text-sm text-ink-muted">
                  Belum ada agenda program kerja yang dipublikasikan.
                </div>
              ) : (
                proker.slice(0, 3).map((item) => (
                  <SpringCard
                    key={item.id}
                    className="rounded-2xl border border-line bg-surface/92 p-5 backdrop-blur-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-maroon">
                        {item.status}
                      </span>
                      <span className="text-ink-muted">{item.division}</span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-semibold text-ink">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                      {item.summary}
                    </p>
                    <div className="mt-4 flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper-deep">
                        <div
                          className="h-full rounded-full bg-sage"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                      <span className="font-mono-num text-xs font-medium text-ink">
                        {item.progress}%
                      </span>
                    </div>
                  </SpringCard>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="flex items-end justify-between gap-4 border-b border-line pb-4">
              <div className="min-w-0">
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Jurnal &amp; Galeri Terbaru
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Catatan lapangan dan potret kegiatan KKN 111 Muncang.
                </p>
              </div>
              <Link
                href="/dokumentasi"
                className="shrink-0 whitespace-nowrap text-sm font-medium text-maroon hover:underline"
              >
                Buka dokumentasi
              </Link>
            </div>

            {journals.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-line-strong bg-surface/80 p-8 text-center text-sm text-ink-muted">
                Belum ada catatan jurnal terbaru yang diterbitkan.
              </div>
            ) : (
              <div className="mt-5 divide-y divide-line rounded-2xl border border-line bg-surface/92 px-5 backdrop-blur-xs">
                {journals.slice(0, 2).map((j) => (
                  <article key={j.id} className="py-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      <CalendarBlank size={14} />
                      <span>{j.date}</span>
                      <span>&mdash;</span>
                      <LocationLink rawLocation={j.location} showIcon={false} />
                    </div>
                    <h3 className="mt-1.5 font-display text-lg font-semibold text-ink">
                      {j.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                      {j.summary}
                    </p>
                  </article>
                ))}
              </div>
            )}

            {gallery.length > 0 ? (
              <div className="mt-4 grid grid-cols-3 gap-3">
                {gallery.slice(0, 3).map((g) => (
                  <Link
                    key={g.id}
                    href="/dokumentasi"
                    className="group relative overflow-hidden rounded-xl border border-line bg-surface"
                  >
                    <img
                      src={g.imageUrl}
                      alt={g.title}
                      className="h-28 w-full object-cover transition-transform duration-500 ease-out group-hover:scale-108"
                    />
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </ScrollReveal>
      </section>
    </>
  );
}
