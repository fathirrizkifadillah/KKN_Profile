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
import {
  MUNCANG_KAMPUNG,
  VILLAGE_REFERENCES,
  VILLAGE_SCHOOLS,
} from "@/lib/seed-data";
import {
  DUSUN_SHORT_COLUMNS,
  OFFICIAL_BPD_MEMBERS,
  OFFICIAL_BRIDGES,
  OFFICIAL_BUMDES,
  OFFICIAL_DAMS,
  OFFICIAL_ECONOMIC_SECTORS,
  OFFICIAL_EDUCATION_MATRIX,
  OFFICIAL_GEO_META,
  OFFICIAL_HEALTH_MATRIX,
  OFFICIAL_KEDUSUNAN,
  OFFICIAL_PEMDES_STAFF,
  OFFICIAL_POTENTIALS,
  OFFICIAL_ROADS,
  OFFICIAL_STRATEGY,
} from "@/lib/village-official-data";
import type { VillageProfile } from "@/types/kkn";

const PETA_DIGITAL_URL = "https://peta-muncang.vedora.my.id/";

type TabKey =
  | "ringkasan"
  | "demografi"
  | "ekonomi"
  | "sosial"
  | "sejarah"
  | "verifikasi";

const TABS: { key: TabKey; label: string }[] = [
  { key: "ringkasan", label: "Geografis & Peta" },
  { key: "demografi", label: "Demografi & Kedusunan" },
  { key: "ekonomi", label: "Ekonomi & Infrastruktur" },
  { key: "sosial", label: "Pendidikan & Kesehatan" },
  { key: "sejarah", label: "Pemerintahan & Sejarah" },
  { key: "verifikasi", label: "Verifikasi & Referensi" },
];

const PEMDES_GROUPS = [
  "Pimpinan & Sekretariat",
  "Kasi Pelaksana",
  "Kepala Wilayah (Kawil)",
  "Operator & Staf",
] as const;

export function VillageExplorer({ village }: { village: VillageProfile }) {
  const [activeTab, setActiveTab] = useState<TabKey>("ringkasan");
  const [infraTab, setInfraTab] = useState<"jalan" | "jembatan" | "dam">("jalan");

  const malePct =
    Math.round(
      (village.maleBps2023 / Math.max(1, village.populationBps2023)) * 1000
    ) / 10;
  const femalePct = Math.round((100 - malePct) * 10) / 10;
  const verifiedCount = village.verificationItems.filter(
    (item) => item.status === "Terverifikasi"
  ).length;
  const totalRoadKm = (
    OFFICIAL_ROADS.reduce((acc, r) => acc + r.lengthM, 0) / 1000
  ).toLocaleString("id-ID", { maximumFractionDigits: 2 });
  const totalBridgeM = OFFICIAL_BRIDGES.reduce((acc, b) => acc + b.lengthM, 0);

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
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* TAB 1: GEOGRAFIS & PETA */}
          {activeTab === "ringkasan" ? (
            <div className="space-y-8">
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
                        Eksplorasi batas 9 kedusunan, 33 titik fasilitas umum
                        (sekolah, masjid, pemerintahan, kesehatan, infrastruktur),
                        mode satelit, dan alat ukur wilayah hasil pemetaan KKN 111.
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
                    Acuan resmi Profil Desa 2026: {village.areaHa}; batas poligon
                    BIG 2023 (&plusmn;8,97 km&sup2;); Perda/BPS 2024: 8,52 km&sup2;.
                  </span>
                  <a
                    href={PETA_DIGITAL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-maroon hover:underline"
                  >
                    peta-muncang.vedora.my.id
                  </a>
                </div>
              </section>

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-7">
                  <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
                    <h2 className="font-display text-2xl font-semibold text-ink">
                      Kondisi Geografis &amp; Data Umum
                    </h2>
                    <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-ink-muted">
                      {village.overview}
                    </p>

                    <dl className="mt-6 divide-y divide-line border-t border-line text-sm">
                      {[
                        ["Nama Desa", "Muncang"],
                        [
                          "Kecamatan / Kabupaten",
                          "Sodonghilir, Kabupaten Tasikmalaya",
                        ],
                        ["Provinsi", "Jawa Barat"],
                        ["Kode Wilayah Desa", village.villageCode],
                        ["Koordinat Desa", OFFICIAL_GEO_META.coordinates],
                        [
                          "Luas Wilayah (Profil Desa 2026)",
                          `${village.areaHa} (${village.areaKm2})`,
                        ],
                        [
                          "Komposisi Darat & Sawah",
                          `Tanah darat ${OFFICIAL_GEO_META.dryLandHa} · Sawah ${village.riceFieldHa}`,
                        ],
                        [
                          "Pembagian Administratif",
                          `${village.dusunCountBps} Kedusunan · ${village.rwCountBps} RW · ${village.rtCountBps} RT`,
                        ],
                        ["Karakteristik & Elevasi", `${village.topography} (${village.elevationMdpl})`],
                        ["Jarak ke Ibu Kota Kecamatan", village.distanceDistrictKm],
                        ["Jarak ke Ibu Kota Kabupaten", village.distanceRegencyKm],
                        ["Aliran Sungai Pembelah", village.riverName],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-12"
                        >
                          <dt className="text-ink-muted sm:col-span-5">{label}</dt>
                          <dd className="font-medium text-ink sm:col-span-7 sm:text-right">
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div className="rounded-2xl border border-line bg-surface p-6">
                      <h3 className="font-display text-lg font-semibold text-ink">
                        Batas Wilayah Desa
                      </h3>
                      <dl className="mt-4 divide-y divide-line border-t border-line text-sm">
                        {OFFICIAL_GEO_META.borders.map((b) => (
                          <div key={b.direction} className="py-2.5">
                            <dt className="text-xs text-ink-muted">
                              {b.direction}
                            </dt>
                            <dd className="mt-0.5 font-medium text-ink">
                              {b.neighbor}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>

                    <div className="rounded-2xl border border-line bg-surface p-6">
                      <h3 className="font-display text-lg font-semibold text-ink">
                        Peruntukan Lahan (2026)
                      </h3>
                      <dl className="mt-4 divide-y divide-line border-t border-line text-sm">
                        {OFFICIAL_GEO_META.landUse.map((row) => (
                          <div
                            key={row.item}
                            className="flex items-center justify-between gap-2 py-2.5"
                          >
                            <dt className="text-ink-muted">{row.item}</dt>
                            <dd className="font-mono-num shrink-0 font-medium text-ink">
                              {row.value}
                            </dd>
                          </div>
                        ))}
                        <div className="flex items-center justify-between gap-2 pt-3 font-semibold text-maroon">
                          <dt>Total Luas Desa</dt>
                          <dd className="font-mono-num">
                            {OFFICIAL_GEO_META.totalAreaHa}
                          </dd>
                        </div>
                      </dl>
                    </div>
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
                        Bentang Perbukitan &amp; Persawahan
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                        Wilayah Desa Muncang dibelah oleh aliran{" "}
                        <strong className="text-ink">Kali Cilonggan</strong>{" "}
                        menjadi bagian utara dan selatan, dengan hamparan sawah{" "}
                        <strong className="text-ink">{village.riceFieldHa}</strong>{" "}
                        serta lahan darat/pekarangan seluas{" "}
                        <strong className="text-ink">
                          {OFFICIAL_GEO_META.dryLandHa}
                        </strong>{" "}
                        sesuai Profil Desa 2026.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-sage/30 bg-sage-tint/50 p-6">
                    <h3 className="font-display text-lg font-semibold text-ink">
                      Catatan Perbandingan Luas Lintas Sumber
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      Dokumen resmi{" "}
                      <strong className="text-ink">
                        Profil Desa Muncang 2026
                      </strong>{" "}
                      (selaras BPS 2022) mencatat luas{" "}
                      <strong className="text-ink">926,5 Ha (9,27 km&sup2;)</strong>;
                      poligon geospasial{" "}
                      <strong className="text-ink">BIG 2023</strong> pada peta
                      digital menghitung{" "}
                      <strong className="text-ink">&plusmn;8,97 km&sup2;</strong>;
                      sedangkan{" "}
                      <strong className="text-ink">
                        Perda Kab. Tasikmalaya No. 4/2024
                      </strong>{" "}
                      (BPS 2024) mencatat{" "}
                      <strong className="text-ink">8,52 km&sup2;</strong>.
                      Seluruh rujukan ditampilkan berdampingan secara transparan.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* TAB 2: DEMOGRAFI & 9 KEDUSUNAN */}
          {activeTab === "demografi" ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    Komposisi Penduduk (Akhir Tahun 2025)
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    Sumber resmi: {OFFICIAL_GEO_META.sourceLabel}.
                  </p>

                  <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                    <div className="rounded-xl border border-line bg-paper/60 p-4">
                      <p className="text-xs text-ink-muted">Total Jiwa</p>
                      <p className="font-mono-num mt-1 text-2xl font-semibold text-maroon">
                        {village.populationBps2023.toLocaleString("id-ID")}
                      </p>
                      <p className="text-xs text-ink-muted">penduduk</p>
                    </div>
                    <div className="rounded-xl border border-line bg-paper/60 p-4">
                      <p className="text-xs text-ink-muted">Kepala Keluarga</p>
                      <p className="font-mono-num mt-1 text-2xl font-semibold text-ink">
                        {OFFICIAL_GEO_META.householdsCount.toLocaleString("id-ID")}
                      </p>
                      <p className="text-xs text-ink-muted">KK terdaftar</p>
                    </div>
                    <div className="rounded-xl border border-line bg-paper/60 p-4">
                      <p className="text-xs text-ink-muted">Anggota Keluarga</p>
                      <p className="font-mono-num mt-1 text-2xl font-semibold text-ink">
                        {OFFICIAL_GEO_META.familyMembersCount.toLocaleString("id-ID")}
                      </p>
                      <p className="text-xs text-ink-muted">orang</p>
                    </div>
                    <div className="rounded-xl border border-line bg-paper/60 p-4">
                      <p className="text-xs text-ink-muted">Kepadatan</p>
                      <p className="font-mono-num mt-1 text-2xl font-semibold text-sage-deep">
                        {village.densityPerKm2}
                      </p>
                      <p className="text-xs text-ink-muted">jiwa / km&sup2;</p>
                    </div>
                  </div>

                  <div className="mt-6 space-y-2">
                    <div className="flex flex-col gap-1 text-xs sm:flex-row sm:items-center sm:justify-between sm:text-sm">
                      <span className="font-medium text-maroon">
                        Laki-laki: {village.maleBps2023.toLocaleString("id-ID")} orang ({malePct}%)
                      </span>
                      <span className="font-medium text-sage-deep">
                        Perempuan: {village.femaleBps2023.toLocaleString("id-ID")} orang ({femalePct}%)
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
                    <p className="text-xs text-ink-muted">
                      Rasio jenis kelamin:{" "}
                      <span className="font-mono-num font-medium text-ink">
                        {village.sexRatio}
                      </span>{" "}
                      laki-laki per 100 perempuan.
                    </p>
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
                          <tr className="bg-maroon-tint/30">
                            <td className="py-2.5 pr-4 font-semibold text-maroon">
                              Profil Desa 2026 (Akhir 2025)
                            </td>
                            <td className="font-mono-num whitespace-nowrap py-2.5 pr-4 font-semibold text-maroon">
                              5.887 jiwa
                            </td>
                            <td className="py-2.5 text-ink">
                              Acuan utama resmi Pemdes (3.034 L / 2.853 P · 2.002 KK)
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2.5 pr-4 font-medium text-ink">
                              BPS 2024 (Proyeksi 2023)
                            </td>
                            <td className="font-mono-num whitespace-nowrap py-2.5 pr-4 text-ink">
                              6.006 jiwa
                            </td>
                            <td className="py-2.5 text-ink-muted">
                              Proyeksi BPS (3.145 L / 2.861 P)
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
                              Salinan daring (3.191 L / 3.005 P), perlu konfirmasi Disdukcapil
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
                              Dikutip dalam rapat pemekaran desa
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
              </div>

              <div className="space-y-6 lg:col-span-5">
                <div className="rounded-2xl border border-line bg-surface p-6">
                  <h3 className="font-display text-xl font-semibold text-ink">
                    Pembagian Wilayah Resmi (2026)
                  </h3>
                  <div className="mt-4 grid grid-cols-3 gap-2.5">
                    {[
                      ["Kedusunan", village.dusunCountBps],
                      ["Rukun Warga", village.rwCountBps],
                      ["Rukun Tetangga", village.rtCountBps],
                    ].map(([label, val]) => (
                      <div
                        key={String(label)}
                        className="rounded-xl border border-line bg-paper/60 p-3 text-center"
                      >
                        <p className="text-[11px] text-ink-muted">{label}</p>
                        <p className="font-mono-num mt-1 text-xl font-semibold text-maroon">
                          {val}
                        </p>
                      </div>
                    ))}
                  </div>

                  <p className="mt-4 rounded-xl border border-sage/30 bg-sage-tint/45 p-3.5 text-xs leading-relaxed text-ink">
                    {village.dusunCountUpdateNote}
                  </p>

                  <h4 className="mt-5 text-sm font-semibold text-ink">
                    Rincian 9 Kedusunan, RW/RT &amp; Kawil
                  </h4>
                  <div className="mt-2.5 divide-y divide-line overflow-hidden rounded-xl border border-line bg-paper/40 text-xs">
                    {OFFICIAL_KEDUSUNAN.map((d) => (
                      <div
                        key={d.name}
                        className="flex items-start justify-between gap-3 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{d.name}</p>
                          <p className="text-[11px] text-ink-muted">
                            Kawil: {d.kawil} &middot; {d.kampungs.join(", ")}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-mono-num font-semibold text-maroon">
                            {d.rw} RW / {d.rt} RT
                          </p>
                          <p className="font-mono-num text-[10px] text-sage-deep">
                            {d.areaKm2} &middot; {d.elevationAvg}
                          </p>
                        </div>
                      </div>
                    ))}
                    <div className="flex items-center justify-between bg-paper px-3 py-2 font-semibold text-ink">
                      <span>Total Wilayah</span>
                      <span className="font-mono-num text-maroon">
                        18 RW / 36 RT
                      </span>
                    </div>
                  </div>

                  <h4 className="mt-5 text-sm font-semibold text-ink">
                    18 Kampung Terpetakan di Peta Digital
                  </h4>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {MUNCANG_KAMPUNG.map((kampung) => (
                      <span
                        key={kampung}
                        className="rounded-full border border-line bg-paper px-2.5 py-1 text-[11px] text-ink"
                      >
                        {kampung}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* TAB 3: EKONOMI, POTENSI, BUMDES & INFRASTRUKTUR */}
          {activeTab === "ekonomi" ? (
            <div className="space-y-8">
              {/* 3 Produk Unggulan & Potensi Sektor Terbesar */}
              <section className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Produk Unggulan &amp; Potensi Utama Desa Muncang
                </h2>
                <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-ink-muted">
                  Arah pengembangan potensi unggulan Desa Muncang memadukan
                  kerajinan alas kaki lokal, wisata edukasi kesenian tradisional,
                  serta wisata air dan alam pedesaan.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
                  {OFFICIAL_POTENTIALS.map((pot) => (
                    <article
                      key={pot.title}
                      className="flex flex-col justify-between rounded-2xl border border-line bg-paper/55 p-5"
                    >
                      <div>
                        <p className="text-xs font-semibold text-sage-deep">
                          {pot.sector}
                        </p>
                        <h3 className="mt-1.5 font-display text-lg font-semibold text-ink">
                          {pot.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                          {pot.description}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              {/* BUM Desa Mekar Mandiri */}
              <section className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <h2 className="font-display text-2xl font-semibold text-ink">
                      {OFFICIAL_BUMDES.name}
                    </h2>
                    <p className="font-mono-num mt-1 text-xs text-maroon">
                      SK Kepengurusan No. {OFFICIAL_BUMDES.skNumber} &middot;
                      Periode {OFFICIAL_BUMDES.period}
                    </p>
                    <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-ink-muted">
                      {OFFICIAL_BUMDES.summary}
                    </p>

                    <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      {OFFICIAL_BUMDES.units.map((u) => (
                        <div
                          key={u.title}
                          className="rounded-xl border border-line bg-paper/55 p-4"
                        >
                          <h3 className="text-sm font-semibold text-ink">
                            {u.title}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                            {u.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-line bg-paper/55 p-5 lg:col-span-5">
                    <h3 className="font-display text-lg font-semibold text-ink">
                      Susunan Kepengurusan ({OFFICIAL_BUMDES.period})
                    </h3>
                    <dl className="mt-4 divide-y divide-line border-t border-line text-sm">
                      {OFFICIAL_BUMDES.board.map((member) => (
                        <div
                          key={member.role}
                          className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                        >
                          <dt className="text-xs text-ink-muted">
                            {member.role}
                          </dt>
                          <dd className="font-medium text-ink sm:text-right">
                            {member.name}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              </section>

              {/* Potensi Ekonomi & Infrastruktur (Jalan, Jembatan, Dam) */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <section className="rounded-2xl border border-line bg-surface p-6 lg:col-span-5">
                  <h2 className="font-display text-xl font-semibold text-ink">
                    Potensi Ekonomi &amp; Tenaga Kerja
                  </h2>
                  <p className="mt-1 text-xs text-ink-muted">
                    Rekapitulasi Profil Desa Muncang 2026 (Pasar Desa belum tersedia).
                  </p>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-line text-xs text-ink-muted">
                          <th className="py-2 pr-3 font-medium">Sektor</th>
                          <th className="py-2 pr-3 font-medium">Unit</th>
                          <th className="py-2 text-right font-medium">
                            Tenaga Kerja
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {OFFICIAL_ECONOMIC_SECTORS.map((row) => (
                          <tr key={row.sector}>
                            <td className="py-2.5 pr-3 font-medium text-ink">
                              {row.sector}
                            </td>
                            <td className="font-mono-num whitespace-nowrap py-2.5 pr-3 text-xs text-ink-muted">
                              {row.units}
                            </td>
                            <td className="font-mono-num whitespace-nowrap py-2.5 text-right font-semibold text-maroon">
                              {row.workers} org
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="rounded-2xl border border-line bg-surface p-6 lg:col-span-7">
                  <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-ink">
                        Sarana Infrastruktur Desa (2026)
                      </h2>
                      <p className="mt-1 text-xs text-ink-muted">
                        12 ruas jalan roda 4 ({totalRoadKm} km), 9 jembatan
                        permanen ({totalBridgeM} m), dan 13 dam irigasi pertanian.
                      </p>
                    </div>
                    <div className="inline-flex w-fit rounded-full border border-line bg-paper p-1 text-xs">
                      {(
                        [
                          ["jalan", "Jalan (12)"],
                          ["jembatan", "Jembatan (9)"],
                          ["dam", "Dam Air (13)"],
                        ] as const
                      ).map(([key, lbl]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setInfraTab(key)}
                          className={`cursor-pointer rounded-full px-3 py-1 font-medium transition-colors ${
                            infraTab === key
                              ? "bg-maroon text-paper"
                              : "text-ink-muted hover:text-ink"
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 overflow-x-auto">
                    {infraTab === "jalan" ? (
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-line text-xs text-ink-muted">
                            <th className="py-2 pr-3 font-medium">Ruas Jalan Roda 4</th>
                            <th className="py-2 pr-3 text-right font-medium">Panjang</th>
                            <th className="py-2 font-medium">Konstruksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {OFFICIAL_ROADS.map((r) => (
                            <tr key={r.route}>
                              <td className="py-2 pr-3 font-medium text-ink">
                                {r.route}
                              </td>
                              <td className="font-mono-num whitespace-nowrap py-2 pr-3 text-right text-ink">
                                {r.lengthM.toLocaleString("id-ID")} m
                              </td>
                              <td className="whitespace-nowrap py-2 text-xs text-ink-muted">
                                {r.construction}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : infraTab === "jembatan" ? (
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-line text-xs text-ink-muted">
                            <th className="py-2 pr-3 font-medium">Nama Jembatan</th>
                            <th className="py-2 pr-3 text-right font-medium">Panjang</th>
                            <th className="py-2 font-medium">Konstruksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {OFFICIAL_BRIDGES.map((b) => (
                            <tr key={b.name}>
                              <td className="py-2 pr-3 font-medium text-ink">
                                Jembatan {b.name}
                              </td>
                              <td className="font-mono-num whitespace-nowrap py-2 pr-3 text-right text-ink">
                                {b.lengthM} m
                              </td>
                              <td className="py-2 text-xs text-sage-deep">
                                {b.construction}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-line text-xs text-ink-muted">
                            <th className="py-2 pr-3 font-medium">
                              Dam / Sumber Air Pertanian
                            </th>
                            <th className="py-2 pr-3 text-right font-medium">Lebar</th>
                            <th className="py-2 font-medium">Konstruksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {OFFICIAL_DAMS.map((d) => (
                            <tr key={d.name}>
                              <td className="py-2 pr-3 font-medium text-ink">
                                Dam {d.name}
                              </td>
                              <td className="font-mono-num whitespace-nowrap py-2 pr-3 text-right text-ink">
                                {d.widthM} m
                              </td>
                              <td className="py-2 text-xs text-ink-muted">
                                {d.construction}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </section>
              </div>
            </div>
          ) : null}

          {/* TAB 4: PENDIDIKAN & KESEHATAN */}
          {activeTab === "sosial" ? (
            <div className="space-y-8">
              {/* Matriks Pendidikan & Kesehatan per 9 Kedusunan */}
              <div className="grid grid-cols-1 gap-6">
                <section className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    Sebaran Sarana Pendidikan per Kedusunan (2026)
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    Sumber resmi: Profil Desa Muncang Tahun 2026 (total 15 satuan
                    pendidikan formal &amp; non-formal).
                  </p>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-line bg-paper/70 text-ink-muted">
                          <th className="py-2.5 pr-3 pl-3 font-semibold text-ink">
                            Jenjang
                          </th>
                          {DUSUN_SHORT_COLUMNS.map((d) => (
                            <th key={d} className="px-2 py-2.5 text-center font-medium">
                              {d}
                            </th>
                          ))}
                          <th className="py-2.5 pr-3 pl-2 text-right font-semibold text-maroon">
                            Total
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {OFFICIAL_EDUCATION_MATRIX.map((row) => {
                          const sum = row.counts.reduce((a, b) => a + b, 0);
                          return (
                            <tr key={row.level}>
                              <td className="py-2.5 pr-3 pl-3 font-medium text-ink">
                                {row.level}
                              </td>
                              {row.counts.map((c, idx) => (
                                <td
                                  key={idx}
                                  className={`font-mono-num px-2 py-2.5 text-center ${
                                    c > 0
                                      ? "font-semibold text-maroon"
                                      : "text-line-strong"
                                  }`}
                                >
                                  {c > 0 ? c : "–"}
                                </td>
                              ))}
                              <td className="font-mono-num py-2.5 pr-3 pl-2 text-right font-semibold text-ink">
                                {sum}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    Sebaran Sarana Kesehatan per Kedusunan (2026)
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    Sumber resmi: Profil Desa Muncang Tahun 2026. Poliklinik,
                    BKIA, rumah sakit, dokter praktik, dan apotek belum tersedia
                    di wilayah desa.
                  </p>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-line bg-paper/70 text-ink-muted">
                          <th className="py-2.5 pr-3 pl-3 font-semibold text-ink">
                            Layanan / Tenaga
                          </th>
                          {DUSUN_SHORT_COLUMNS.map((d) => (
                            <th key={d} className="px-2 py-2.5 text-center font-medium">
                              {d}
                            </th>
                          ))}
                          <th className="py-2.5 pr-3 pl-2 text-right font-semibold text-sage-deep">
                            Total
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {OFFICIAL_HEALTH_MATRIX.map((row) => {
                          const sum = row.counts.reduce((a, b) => a + b, 0);
                          return (
                            <tr key={row.facility}>
                              <td className="py-2.5 pr-3 pl-3 font-medium text-ink">
                                {row.facility}
                              </td>
                              {row.counts.map((c, idx) => (
                                <td
                                  key={idx}
                                  className={`font-mono-num px-2 py-2.5 text-center ${
                                    c > 0
                                      ? "font-semibold text-sage-deep"
                                      : "text-line-strong"
                                  }`}
                                >
                                  {c > 0 ? c : "–"}
                                </td>
                              ))}
                              <td className="font-mono-num py-2.5 pr-3 pl-2 text-right font-semibold text-ink">
                                {sum}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <p className="mt-4 rounded-xl border border-maroon/20 bg-maroon-tint/40 px-4 py-3 text-xs leading-relaxed text-ink">
                    Catatan pemerataan: Kedusunan{" "}
                    <strong>Cipicung</strong> dan <strong>Cihaseum</strong>{" "}
                    tercatat belum memiliki unit Posyandu maupun Paraji secara
                    terpisah pada tabel Profil Desa 2026.
                  </p>
                </section>
              </div>

              {/* Detail 12 Sekolah NPSN & Sarana Peribadatan */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8 lg:col-span-8">
                  <h3 className="font-display text-xl font-semibold text-ink">
                    Direktori Sekolah &amp; NPSN Terpetakan
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    Sinkronisasi Kemendikdasmen &amp; Peta Digital Desa Muncang.
                  </p>
                  <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <h4 className="text-sm font-semibold text-maroon">
                        Sekolah Dasar Negeri (5 SDN)
                      </h4>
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
                      <h4 className="text-sm font-semibold text-sage-deep">
                        PAUD/TK/RA, Menengah &amp; Madrasah
                      </h4>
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

                <div className="rounded-2xl border border-line bg-surface p-6 lg:col-span-4">
                  <h3 className="font-display text-xl font-semibold text-ink">
                    Sarana Peribadatan
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    BPS Kecamatan Sodonghilir Dalam Angka 2022 &amp; 14 masjid
                    terpetakan di Peta Digital.
                  </p>
                  <dl className="mt-4 divide-y divide-line border-t border-line text-sm">
                    <div className="flex justify-between py-2.5">
                      <dt className="text-ink-muted">Masjid (BPS / Peta)</dt>
                      <dd className="font-mono-num font-medium text-sage-deep">
                        13–14
                      </dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-ink-muted">Langgar / Mushola</dt>
                      <dd className="font-mono-num font-medium text-sage-deep">
                        20
                      </dd>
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

          {/* TAB 5: PEMERINTAHAN, BPD, ARAH PEMBANGUNAN & SEJARAH */}
          {activeTab === "sejarah" ? (
            <div className="space-y-8">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* 20 Aparat Pemdes */}
                <section className="rounded-2xl border border-line bg-surface p-6 sm:p-8 lg:col-span-7">
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    Aparat Pemerintah Desa Muncang (2026)
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    Susunan resmi 20 aparat pemerintah desa berdasarkan Profil
                    Desa Muncang Tahun 2026.
                  </p>

                  <div className="mt-6 space-y-5">
                    {PEMDES_GROUPS.map((group) => {
                      const rows = OFFICIAL_PEMDES_STAFF.filter(
                        (s) => s.group === group
                      );
                      return (
                        <div key={group}>
                          <h3 className="text-xs font-semibold text-maroon">
                            {group}
                          </h3>
                          <div className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line bg-paper/40 text-sm">
                            {rows.map((person) => (
                              <div
                                key={person.no}
                                className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                              >
                                <div className="min-w-0">
                                  <p className="font-medium text-ink">
                                    {person.name}
                                  </p>
                                  <p className="text-xs text-ink-muted">
                                    {person.role}
                                  </p>
                                </div>
                                <span className="font-mono-num shrink-0 rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] text-ink-muted">
                                  {person.gender}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* 9 Anggota BPD + Kelembagaan */}
                <div className="space-y-6 lg:col-span-5">
                  <section className="rounded-2xl border border-line bg-surface p-6">
                    <h2 className="font-display text-xl font-semibold text-ink">
                      Badan Permusyawaratan Desa (BPD)
                    </h2>
                    <p className="mt-1 text-xs text-ink-muted">
                      9 anggota resmi BPD Desa Muncang (Profil Desa 2026).
                    </p>
                    <div className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-paper/40 text-sm">
                      {OFFICIAL_BPD_MEMBERS.map((m) => (
                        <div
                          key={m.no}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-ink">{m.name}</p>
                            <p className="text-xs text-sage-deep">{m.role}</p>
                          </div>
                          <span className="font-mono-num shrink-0 rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] text-ink-muted">
                            {m.gender}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="rounded-2xl border border-line bg-surface p-6">
                    <h3 className="font-display text-xl font-semibold text-ink">
                      Strategi &amp; Arah Kebijakan (5 Tahun)
                    </h3>
                    <div className="mt-4 space-y-4">
                      <div>
                        <p className="text-xs font-semibold text-maroon">
                          Misi Pembangunan Desa
                        </p>
                        <ol className="mt-2 space-y-2 text-xs leading-relaxed text-ink-muted">
                          {OFFICIAL_STRATEGY.missions.map((m, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="font-mono-num font-semibold text-maroon">
                                0{i + 1}
                              </span>
                              <span>{m}</span>
                            </li>
                          ))}
                        </ol>
                      </div>

                      <div className="border-t border-line pt-4">
                        <p className="text-xs font-semibold text-sage-deep">
                          Prioritas Pembangunan
                        </p>
                        <ol className="mt-2 space-y-2 text-xs leading-relaxed text-ink-muted">
                          {OFFICIAL_STRATEGY.priorities.map((p, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="font-mono-num font-semibold text-sage-deep">
                                0{i + 1}
                              </span>
                              <span>{p}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </section>
                </div>
              </div>

              {/* Catatan Sejarah & Dinamika Desa */}
              <article className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Catatan Sejarah &amp; Dinamika Desa Muncang
                </h2>
                <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-ink-muted">
                  Tahun pembentukan awal dan asal-usul nama Desa Muncang masih
                  menjadi agenda penelusuran bersama sesepuh desa, sementara
                  beberapa tonggak sejarah dan dinamika pembangunan telah
                  terdokumentasi dari arsip pemberitaan serta dokumen resmi desa.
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
                      DI/TII. Lokasi kuburan massal korban menjadi penanda sejarah
                      yang dikenang masyarakat setempat.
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
                      memberitakan keberadaan sumur artesis di Kampung Nagrog
                      yang membantu warga memperoleh akses air bersih di musim
                      kemarau.
                    </p>
                  </div>

                  <div>
                    <span className="font-mono-num text-xs font-medium text-maroon">
                      31 Desember 2025
                    </span>
                    <h3 className="mt-1 font-display text-lg font-semibold text-ink">
                      Penetapan Dokumen Profil Desa Muncang Tahun 2026
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                      Pemerintah Desa Muncang menerbitkan Profil Desa Muncang
                      Tahun 2026 yang ditandatangani Kepala Desa Drs. Heryanto,
                      menetapkan baseline 9 kedusunan (18 RW, 36 RT), 5.887
                      penduduk, BUMDesa Mekar Mandiri (SK 2024–2029), potensi
                      unggulan Zeintin &amp; Curug Epot, serta strategi
                      pembangunan 5 tahun.
                    </p>
                  </div>

                  <div>
                    <span className="font-mono-num text-xs font-medium text-maroon">
                      31 Agustus 2026
                    </span>
                    <h3 className="mt-1 font-display text-lg font-semibold text-ink">
                      Konsolidasi Aspirasi Pemekaran Desa (&plusmn;17 Tahun)
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                      {village.expansionNote}
                    </p>
                  </div>
                </div>
              </article>
            </div>
          ) : null}

          {/* TAB 6: VERIFIKASI & REFERENSI */}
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
                      Status indikator yang telah diverifikasi melalui dokumen
                      resmi Profil Desa Muncang Tahun 2026 maupun yang masih
                      dikonfirmasi bersama perangkat desa dan warga.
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
                            className={`shrink-0 text-xs font-medium ${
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
                          <p className="mt-2 rounded-lg bg-surface px-3 py-2 text-xs leading-relaxed text-ink">
                            {item.fieldNotes}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Daftar Sumber &amp; Referensi Resmi
                </h2>
                <p className="mt-1 max-w-[65ch] text-sm text-ink-muted">
                  Seluruh angka dan uraian pada halaman ini merujuk langsung pada
                  dokumen resmi Pemerintah Desa Muncang Tahun 2026, publikasi BPS
                  Kabupaten Tasikmalaya, Kemendikdasmen, BIG 2023, dan arsip
                  pemberitaan terverifikasi.
                </p>

                <div className="mt-6 space-y-6">
                  {VILLAGE_REFERENCES.map((group) => (
                    <div key={group.group}>
                      <h3 className="text-sm font-semibold text-maroon">
                        {group.group}
                      </h3>
                      <ul className="mt-2.5 divide-y divide-line border-t border-line">
                        {group.items.map((ref) => (
                          <li key={ref.id} className="py-3">
                            <a
                              href={ref.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group flex items-start justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-ink transition-colors group-hover:text-maroon">
                                  {ref.title}
                                </p>
                                <p className="mt-0.5 text-xs text-ink-muted">
                                  {ref.meta}
                                </p>
                              </div>
                              <ArrowSquareOut
                                size={16}
                                className="mt-0.5 shrink-0 text-ink-muted transition-colors group-hover:text-maroon"
                              />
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
