"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowSquareOut,
  CheckCircle,
  Clock,
  MapTrifold,
  WarningCircle,
} from "@phosphor-icons/react";

const PETA_DIGITAL_URL = "https://peta-muncang.vedora.my.id/";
import {
  MUNCANG_DUSUN,
  MUNCANG_KAMPUNG,
  VILLAGE_REFERENCES,
  VILLAGE_SCHOOLS,
} from "@/lib/seed-data";
import type { VillageProfile } from "@/types/kkn";

type TabKey =
  | "ringkasan"
  | "sejarah"
  | "demografi"
  | "sosial"
  | "verifikasi";

const TABS: { key: TabKey; label: string }[] = [
  { key: "ringkasan", label: "Geografis & Umum" },
  { key: "sejarah", label: "Sejarah & Pemerintahan" },
  { key: "demografi", label: "Demografi & Wilayah" },
  { key: "sosial", label: "Pendidikan, Kesehatan & Ekonomi" },
  { key: "verifikasi", label: "Verifikasi Data & Referensi" },
];

export function VillageExplorer({ village }: { village: VillageProfile }) {
  const [activeTab, setActiveTab] = useState<TabKey>("ringkasan");

  const malePct = Math.round(
    (village.maleBps2023 / Math.max(1, village.populationBps2023)) * 1000
  ) / 10;
  const femalePct = Math.round((100 - malePct) * 10) / 10;
  const verifiedCount = village.verificationItems.filter(
    (item) => item.status === "Terverifikasi"
  ).length;

  return (
    <div className="space-y-8">
      <div
        role="tablist"
        aria-label="Bagian profil Desa Muncang"
        className="no-scrollbar -mx-4 flex flex-nowrap gap-2 overflow-x-auto border-b border-line px-4 pb-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {TABS.map((tab) => {
          const active = tab.key === activeTab;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={`relative shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium transition-colors sm:px-4 sm:py-2.5 sm:text-sm ${
                active
                  ? "text-paper"
                  : "border border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink"
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="village-active-tab"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className="absolute inset-0 -z-10 rounded-full bg-maroon"
                />
              ) : null}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >

      {activeTab === "ringkasan" ? (
        <div className="space-y-8">
          {/* Full-Width Interactive Digital Map of Desa Muncang */}
          <section
            id="peta-digital"
            className="scroll-mt-24 overflow-hidden rounded-3xl border border-line bg-surface shadow-2xs"
          >
            <div className="flex flex-col gap-4 border-b border-line px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-maroon-tint text-maroon">
                  <MapTrifold size={20} weight="duotone" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink sm:text-2xl">
                    Peta Digital Interaktif Desa Muncang
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-muted sm:text-sm">
                    Eksplorasi batas 9 dusun, 33 titik fasilitas umum (sekolah,
                    masjid, pemerintahan, kesehatan, infrastruktur), mode satelit,
                    dan alat ukur wilayah hasil pemetaan KKN 111.
                  </p>
                </div>
              </div>
              <a
                href={PETA_DIGITAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-maroon px-4 text-xs font-semibold text-paper transition-colors hover:bg-maroon-soft sm:w-auto sm:px-5 sm:text-sm"
              >
                <span>Buka Layar Penuh</span>
                <ArrowSquareOut size={16} weight="bold" />
              </a>
            </div>

            <div className="relative bg-paper">
              <iframe
                title="Peta Digital Desa Muncang — Kecamatan Sodonghilir, Kabupaten Tasikmalaya"
                src={PETA_DIGITAL_URL}
                loading="lazy"
                allow="geolocation"
                className="h-[460px] w-full border-0 sm:h-[600px] lg:h-[640px]"
              />
            </div>

            <div className="flex flex-col gap-1.5 border-t border-line bg-paper/60 px-5 py-3.5 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <span>
                Acuan batas poligon BIG 2023 (&plusmn;8,97 km&sup2;); angka tabel
                administratif BPS/Perda 2024: {village.areaKm2}.
              </span>
              <a
                href={PETA_DIGITAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-maroon hover:underline"
              >
                peta-muncang.vedora.my.id &rarr;
              </a>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Data Umum Desa Muncang
                </h2>
                <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-ink-muted">
                  {village.overview}
                </p>

                <dl className="mt-6 divide-y divide-line border-t border-line text-sm">
                  {[
                    ["Nama Desa", "Muncang"],
                    ["Kecamatan / Kabupaten", "Sodonghilir, Kabupaten Tasikmalaya"],
                    ["Provinsi", "Jawa Barat"],
                    ["Kode Wilayah Desa", village.villageCode],
                    [
                      "Luas Wilayah (Perda No. 4 Tahun 2024)",
                      `${village.areaKm2} (${village.areaHa})`,
                    ],
                    ["Persentase Terhadap Kecamatan", village.districtSharePct],
                    ["Karakteristik Geografis", village.topography],
                    ["Ketinggian Wilayah", village.elevationMdpl],
                    ["Jarak ke Ibu Kota Kecamatan", village.distanceDistrictKm],
                    ["Jarak ke Ibu Kota Kabupaten", village.distanceRegencyKm],
                    ["Luas Lahan Sawah (Podes 2021)", village.riceFieldHa],
                    ["Aliran Sungai Utama", village.riverName],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-12"
                    >
                      <dt className="text-ink-muted sm:col-span-6">{label}</dt>
                      <dd className="font-medium text-ink sm:col-span-6 sm:text-right">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            <div className="space-y-6 lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-line bg-surface">
                <img
                  src="/images/muncang/pemandangan-2.jpg"
                  alt="Hamparan sawah terasering Desa Muncang"
                  className="h-56 w-full object-cover"
                />
                <div className="p-5">
                  <h3 className="font-medium text-ink">
                    Lanskap Lereng &amp; Persawahan
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    Lahan sawah tercatat seluas {village.riceFieldHa} (Podes 2021).
                    Rincian menyeluruh penggunaan lahan non-sawah (ladang,
                    perkebunan, hutan, dan permukiman) akan dilengkapi melalui
                    verifikasi bersama Pemerintah Desa.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-sage/30 bg-sage-tint/50 p-6">
                <h3 className="font-display text-lg font-semibold text-ink">
                  Catatan Perbedaan Data Luas Wilayah
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  Publikasi BPS tahun 2022 mencatat luas Desa Muncang sebesar{" "}
                  <strong className="text-ink">9,27 km&sup2;</strong>, publikasi
                  BPS 2024 (Perda Kabupaten Tasikmalaya No. 4 Tahun 2024) mencatat{" "}
                  <strong className="text-ink">8,52 km&sup2;</strong>, sedangkan
                  perhitungan poligon geospasial BIG 2023 pada peta digital sebesar{" "}
                  <strong className="text-ink">&plusmn;8,97 km&sup2;</strong>.
                  Portal ini mengacu pada data tabel terbaru (8,52 km&sup2;) dengan
                  tetap mencantumkan sumber referensi secara terbuka.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === "sejarah" ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <article className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-ink">
                Catatan Sejarah Desa Muncang
              </h2>
              <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-ink-muted">
                Berdasarkan penelusuran sumber terbuka, tahun pembentukan Desa
                Muncang, asal-usul nama desa, sejarah pemekaran awal, serta
                urutan kepala desa dari masa ke masa belum tersedia pada dokumen
                resmi yang dapat diverifikasi secara daring dan menjadi agenda
                konfirmasi bersama tokoh masyarakat setempat.
              </p>

              <div className="mt-6 space-y-5 border-l-2 border-maroon/25 pl-5">
                <div>
                  <span className="font-mono-num text-xs font-medium text-maroon">
                    17 Agustus 1957
                  </span>
                  <h3 className="mt-1 font-display text-lg font-semibold text-ink">
                    Peristiwa Kampung Sudi (Tapak Konflik DI/TII)
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    Laporan khusus <em>Pikiran Rakyat</em> (25 Februari 2019)
                    mendokumentasikan peristiwa penyerangan dan pembakaran
                    permukiman di Kampung Sudi yang dikaitkan dengan konflik
                    DI/TII dan menimbulkan korban jiwa dari warga. Lokasi kuburan
                    massal korban hingga kini menjadi penanda sejarah yang
                    dikenang masyarakat, dengan catatan perbedaan keterangan
                    jumlah pasti korban sehingga tidak ditetapkan tanpa riset
                    sejarah lanjutan.
                  </p>
                </div>

                <div>
                  <span className="font-mono-num text-xs font-medium text-maroon">
                    9 Oktober 2023
                  </span>
                  <h3 className="mt-1 font-display text-lg font-semibold text-ink">
                    Akses Air Bersih &amp; Sumur Artesis Kampung Nagrog
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    <em>ANTARA News Jawa Barat</em> (10 Oktober 2023)
                    memberitakan kunjungan ke Kampung Nagrog terkait keberadaan
                    sumur artesis yang membantu warga memperoleh akses air bersih
                    setelah sebelumnya kerap mengalami kesulitan air pada musim
                    kemarau.
                  </p>
                </div>

                <div>
                  <span className="font-mono-num text-xs font-medium text-maroon">
                    31 Agustus 2026
                  </span>
                  <h3 className="mt-1 font-display text-lg font-semibold text-ink">
                    Konsolidasi Aspirasi Pemekaran Desa (±17 Tahun)
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    {village.expansionNote}
                  </p>
                </div>
              </div>
            </article>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-line bg-surface p-6">
              <h3 className="font-display text-xl font-semibold text-ink">
                Pemerintahan &amp; Kelembagaan Desa
              </h3>
              <div className="mt-4 rounded-xl border border-maroon/20 bg-maroon-tint/40 p-4">
                <p className="text-xs text-ink-muted">
                  Kepala Desa Muncang (sumber Radar Tasik, 31 Agt 2026)
                </p>
                <p className="mt-1 font-display text-xl font-semibold text-maroon">
                  {village.villageHeadName}
                </p>
              </div>

              <p className="mt-5 text-sm font-medium text-ink">
                Unsur Kelembagaan Desa yang Tercatat
              </p>
              <ul className="mt-3 grid grid-cols-1 gap-2 text-sm text-ink-muted sm:grid-cols-2">
                {[
                  "Pemerintah Desa",
                  "Badan Permusyawaratan Desa (BPD)",
                  "Lembaga Pemberdayaan Masyarakat (LPM)",
                  "Majelis Ulama Indonesia (MUI) Desa",
                  "Badan Usaha Milik Desa (BUMDes)",
                  "Koperasi Desa Merah Putih",
                  "Unsur Ketua RT dan RW",
                  "Panitia Pemekaran Desa",
                ].map((org) => (
                  <li
                    key={org}
                    className="rounded-lg border border-line bg-paper/60 px-3 py-2 text-xs text-ink"
                  >
                    {org}
                  </li>
                ))}
              </ul>

              <p className="mt-4 text-xs leading-relaxed text-ink-muted">
                Susunan lengkap Sekretaris Desa, Kaur, Kasi, Kepala Dusun, BPD,
                RW, dan RT akan diperbarui setelah konfirmasi arsip resmi Kantor
                Desa Muncang.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === "demografi" ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8 lg:col-span-7">
              <h2 className="font-display text-2xl font-semibold text-ink">
                Komposisi Penduduk (BPS Proyeksi 2023)
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Sumber: BPS Kabupaten Tasikmalaya, Kecamatan Sodonghilir Dalam
                Angka 2024.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-line bg-paper/60 p-4">
                  <p className="text-xs text-ink-muted">Total Penduduk</p>
                  <p className="font-mono-num mt-1 text-2xl font-semibold text-maroon">
                    {village.populationBps2023.toLocaleString("id-ID")}
                  </p>
                  <p className="text-xs text-ink-muted">jiwa</p>
                </div>
                <div className="rounded-xl border border-line bg-paper/60 p-4">
                  <p className="text-xs text-ink-muted">Kepadatan</p>
                  <p className="font-mono-num mt-1 text-2xl font-semibold text-ink">
                    {village.densityPerKm2}
                  </p>
                  <p className="text-xs text-ink-muted">jiwa / km²</p>
                </div>
                <div className="col-span-2 rounded-xl border border-line bg-paper/60 p-4 sm:col-span-1">
                  <p className="text-xs text-ink-muted">Rasio Jenis Kelamin</p>
                  <p className="font-mono-num mt-1 text-2xl font-semibold text-sage-deep">
                    {village.sexRatio}
                  </p>
                  <p className="text-xs text-ink-muted">L per 100 P</p>
                </div>
              </div>

              <div className="mt-6 space-y-2">
                <div className="flex flex-col gap-1 text-xs sm:flex-row sm:items-center sm:justify-between sm:text-sm">
                  <span className="font-medium text-maroon">
                    Laki-laki: {village.maleBps2023.toLocaleString("id-ID")} jiwa ({malePct}%)
                  </span>
                  <span className="font-medium text-sage-deep">
                    Perempuan: {village.femaleBps2023.toLocaleString("id-ID")} jiwa ({femalePct}%)
                  </span>
                </div>
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-paper-deep">
                  <div
                    className="bg-maroon"
                    style={{ width: `${malePct}%` }}
                  />
                  <div
                    className="bg-sage"
                    style={{ width: `${femalePct}%` }}
                  />
                </div>
              </div>

              <div className="mt-6 border-t border-line pt-5">
                <h3 className="text-sm font-semibold text-ink">
                  Pembanding Data Kependudukan Lintas Sumber
                </h3>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-line text-xs text-ink-muted">
                        <th className="py-2 pr-4 font-medium">Sumber</th>
                        <th className="py-2 pr-4 font-medium">Jumlah</th>
                        <th className="py-2 font-medium">Catatan Validasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      <tr>
                        <td className="py-2.5 pr-4 font-medium text-ink">
                          BPS 2024 (Proyeksi 2023)
                        </td>
                        <td className="font-mono-num whitespace-nowrap py-2.5 pr-4 text-ink">
                          6.006 jiwa
                        </td>
                        <td className="py-2.5 text-ink-muted">
                          Acuan utama (3.145 L / 2.861 P)
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-4 font-medium text-ink">
                          DKB Semester II 2024
                        </td>
                        <td className="font-mono-num whitespace-nowrap py-2.5 pr-4 text-ink">
                          6.196 jiwa
                        </td>
                        <td className="py-2.5 text-ink-muted">
                          Salinan Scribd (3.191 L / 3.005 P), perlu konfirmasi Disdukcapil
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-4 font-medium text-ink">
                          Radar Tasik (31 Agt 2026)
                        </td>
                        <td className="font-mono-num whitespace-nowrap py-2.5 pr-4 text-ink">
                          5.516 jiwa
                        </td>
                        <td className="py-2.5 text-ink-muted">
                          Dikutip dalam rapat pemekaran, dasar hitung perlu klarifikasi desa
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-4 font-medium text-ink">
                          Agama (BPS 2022 / data 2021)
                        </td>
                        <td className="font-mono-num whitespace-nowrap py-2.5 pr-4 text-ink">
                          5.920 jiwa
                        </td>
                        <td className="py-2.5 text-ink-muted">
                          100% tercatat beragama Islam (Desa &amp; KUA)
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-2xl border border-line bg-surface p-6">
                <h3 className="font-display text-xl font-semibold text-ink">
                  Pembagian Wilayah Administratif
                </h3>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {[
                    ["Kampung", village.kampungCountBps],
                    ["Dusun (BPS 2021)", village.dusunCountBps],
                    ["Rukun Warga (RW)", village.rwCountBps],
                    ["Rukun Tetangga (RT)", village.rtCountBps],
                  ].map(([label, val]) => (
                    <div
                      key={String(label)}
                      className="rounded-xl border border-line bg-paper/60 p-3.5"
                    >
                      <p className="text-xs text-ink-muted">{label}</p>
                      <p className="font-mono-num mt-1 text-xl font-semibold text-ink">
                        {val}
                      </p>
                    </div>
                  ))}
                </div>
                <p className="mt-4 rounded-xl border border-maroon/20 bg-maroon-tint/40 p-3.5 text-xs leading-relaxed text-ink">
                  {village.dusunCountUpdateNote}
                </p>

                <h4 className="mt-5 text-sm font-semibold text-ink">
                  9 Dusun pada Peta Digital (OSM &ndash; BIG 2023)
                </h4>
                <div className="mt-2.5 divide-y divide-line overflow-hidden rounded-xl border border-line bg-paper/45 text-xs">
                  {MUNCANG_DUSUN.map((d) => (
                    <div
                      key={d.name}
                      className="flex flex-col gap-0.5 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="font-semibold text-ink">{d.name}</p>
                        <p className="text-[11px] text-ink-muted">
                          {d.kampungs.join(", ")}
                        </p>
                      </div>
                      <p className="font-mono-num shrink-0 text-[11px] text-sage-deep sm:text-right">
                        {d.areaKm2} &middot; {d.elevationAvg}
                      </p>
                    </div>
                  ))}
                </div>

                <h4 className="mt-5 text-sm font-semibold text-ink">
                  18 Kampung Terpetakan di Peta Digital
                </h4>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {MUNCANG_KAMPUNG.map((kampung) => (
                    <span
                      key={kampung}
                      className="rounded-full border border-line bg-paper px-2.5 py-1 text-xs text-ink"
                    >
                      {kampung}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                  Daftar 9 dusun &amp; 18 kampung di atas disinkronkan langsung
                  dengan Peta Digital Desa Muncang (OSM, Kemendikdasmen &amp;
                  BIG 2023). Daftar lengkap 26 kampung dan kepastian status
                  kedusunan terbaru tetap menunggu arsip resmi Pemerintah Desa.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === "sosial" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-ink">
                Satuan Pendidikan di Desa Muncang
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Gabungan data BPS Podes 2021 (1 TK: 48 siswa / 5 guru; 5 SD: 445
                siswa / 31 guru; 1 SMP: 98 siswa / 16 guru) dan direktori
                Kemendikdasmen per 27 November 2026.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="text-sm font-semibold text-maroon">
                    Sekolah Dasar Negeri
                  </h3>
                  <ul className="mt-2.5 divide-y divide-line border-t border-line text-sm">
                    {VILLAGE_SCHOOLS.sd.map((s) => (
                      <li key={s.name} className="py-2.5">
                        <p className="font-medium text-ink">{s.name}</p>
                        <p className="text-xs text-ink-muted">{s.location}</p>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-sage-deep">
                    Jenjang Menengah &amp; Madrasah
                  </h3>
                  <ul className="mt-2.5 divide-y divide-line border-t border-line text-sm">
                    {VILLAGE_SCHOOLS.others.map((s) => (
                      <li key={s.name} className="py-2.5">
                        <p className="font-medium text-ink">{s.name}</p>
                        <p className="text-xs text-ink-muted">
                          {s.level} &mdash; {s.location}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-ink">
                Pertanian &amp; Sarana Ekonomi (Podes 2021)
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Sektor agraris ditopang lahan sawah{" "}
                <strong className="text-ink">{village.riceFieldHa}</strong> serta
                catatan historis Gapoktan <strong className="text-ink">Abadimukti</strong>{" "}
                (dikukuhkan 2007, perlu pengecekan status aktif terkini).
              </p>

              <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  ["Warung Kelontong", "14 unit"],
                  ["Warung Makan", "2 unit"],
                  ["Pasar / Minimarket", "0 unit"],
                  ["Lembaga Perbankan", "0 unit"],
                  ["Restoran / Hotel", "0 unit"],
                  ["UMKM & BUMDes", "Verifikasi Lapangan"],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-xl border border-line bg-paper/60 p-3.5"
                  >
                    <dt className="text-xs text-ink-muted">{k}</dt>
                    <dd className="mt-1 font-medium text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-line bg-surface p-6">
              <h3 className="font-display text-xl font-semibold text-ink">
                Fasilitas Kesehatan
              </h3>
              <p className="mt-1 text-xs text-ink-muted">
                BPS Kabupaten Tasikmalaya (data Puskesmas &amp; Desa 2021)
              </p>
              <dl className="mt-4 divide-y divide-line border-t border-line text-sm">
                <div className="flex justify-between py-2.5">
                  <dt className="text-ink-muted">Puskesmas</dt>
                  <dd className="font-mono-num font-medium">0</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-ink-muted">Puskesmas Pembantu (Pustu)</dt>
                  <dd className="font-mono-num font-medium text-maroon">1</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-ink-muted">Posyandu</dt>
                  <dd className="font-mono-num font-medium text-maroon">7</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-6">
              <h3 className="font-display text-xl font-semibold text-ink">
                Sarana Peribadatan
              </h3>
              <p className="mt-1 text-xs text-ink-muted">
                BPS Kecamatan Sodonghilir Dalam Angka 2022 (data 2021)
              </p>
              <dl className="mt-4 divide-y divide-line border-t border-line text-sm">
                <div className="flex justify-between py-2.5">
                  <dt className="text-ink-muted">Masjid</dt>
                  <dd className="font-mono-num font-medium text-sage-deep">13</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-ink-muted">Langgar / Mushola</dt>
                  <dd className="font-mono-num font-medium text-sage-deep">20</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-ink-muted">Gereja / Vihara</dt>
                  <dd className="font-mono-num font-medium">0</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === "verifikasi" ? (
        <div className="space-y-8">
          <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Agenda Verifikasi Lapangan ({verifiedCount}/
                  {village.verificationItems.length} Terverifikasi)
                </h2>
                <p className="mt-1 max-w-[65ch] text-sm text-ink-muted">
                  Daftar indikator yang belum tersedia secara terbuka dan akan
                  dikonfirmasi langsung bersama Pemerintah Desa Muncang. Status
                  setiap poin dapat diperbarui tim melalui Portal Admin.
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
              {village.verificationItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-start gap-3.5 rounded-xl border border-line bg-paper/50 p-4"
                >
                  <div className="mt-0.5 shrink-0">
                    {item.status === "Terverifikasi" ? (
                      <CheckCircle
                        size={20}
                        weight="fill"
                        className="text-sage-deep"
                      />
                    ) : item.status === "Sedang Konfirmasi" ? (
                      <Clock size={20} weight="fill" className="text-maroon" />
                    ) : (
                      <WarningCircle
                        size={20}
                        weight="regular"
                        className="text-ink-muted"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-ink">
                        {idx + 1}. {item.topic}
                      </h3>
                      <span
                        className={`text-xs font-medium ${
                          item.status === "Terverifikasi"
                            ? "text-sage-deep"
                            : item.status === "Sedang Konfirmasi"
                            ? "text-maroon"
                            : "text-ink-muted"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      {item.detail}
                    </p>
                    {item.fieldNotes ? (
                      <p className="mt-2 rounded-lg bg-surface px-3 py-2 text-xs text-ink">
                        Catatan lapangan: {item.fieldNotes}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
            <h2 className="font-display text-2xl font-semibold text-ink">
              Sumber dan Referensi Resmi
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Seluruh angka pada halaman ini merujuk pada publikasi BPS,
              direktori Kemendikdasmen, dan arsip pemberitaan berikut.
            </p>

            <div className="mt-6 space-y-6">
              {VILLAGE_REFERENCES.map((group) => (
                <div key={group.group}>
                  <h3 className="text-sm font-semibold text-maroon">
                    {group.group}
                  </h3>
                  <ul className="mt-2.5 divide-y divide-line border-t border-line">
                    {group.items.map((ref) => (
                      <li
                        key={ref.id}
                        className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                      >
                        <div>
                          <p className="text-sm font-medium text-ink">
                            {ref.id}. {ref.title}
                          </p>
                          <p className="text-xs text-ink-muted">{ref.meta}</p>
                        </div>
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-maroon hover:underline"
                        >
                          <span>Buka Sumber</span>
                          <ArrowSquareOut size={14} />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
