"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarBlank,
  FileDoc,
  Images,
  MagnifyingGlassPlus,
  MapPin,
  Notebook,
  Printer,
  Table,
  X,
} from "@phosphor-icons/react";
import { downloadDailyLogbookDocx } from "@/lib/export-lppm-docx";
import type { GalleryItem, JournalEntry, SiteSettings } from "@/types/kkn";

function formatDateId(dateStr: string): string {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

function formatDayDateId(dateStr: string): string {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

export function DocumentationHub({
  settings,
  journals,
  gallery,
}: {
  settings: SiteSettings;
  journals: JournalEntry[];
  gallery: GalleryItem[];
}) {
  const [tab, setTab] = useState<"jurnal" | "logbook" | "galeri">("jurnal");
  const [locationFilter, setLocationFilter] = useState("Semua");
  const [activeJournal, setActiveJournal] = useState<JournalEntry | null>(null);
  const [activePhoto, setActivePhoto] = useState<GalleryItem | null>(null);
  const [exporting, setExporting] = useState(false);

  const chronologicalJournals = useMemo(() => {
    return [...journals].sort((a, b) => a.date.localeCompare(b.date));
  }, [journals]);

  const locations = useMemo(() => {
    const set = new Set<string>();
    gallery.forEach((g) => {
      if (g.location) set.add(g.location);
    });
    return ["Semua", ...Array.from(set)];
  }, [gallery]);

  const filteredGallery = useMemo(() => {
    if (locationFilter === "Semua") return gallery;
    return gallery.filter((g) => g.location === locationFilter);
  }, [gallery, locationFilter]);

  async function handleExportDocx() {
    setExporting(true);
    try {
      await downloadDailyLogbookDocx(settings, journals);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-line pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("jurnal")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === "jurnal"
                ? "bg-maroon text-paper"
                : "border border-line bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            <Notebook size={17} />
            <span>Jurnal Harian ({journals.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("logbook")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === "logbook"
                ? "bg-maroon text-paper"
                : "border border-line bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            <Table size={17} />
            <span>Logbook Harian (LPPM)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("galeri")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === "galeri"
                ? "bg-maroon text-paper"
                : "border border-line bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            <Images size={17} />
            <span>Galeri Foto ({gallery.length})</span>
          </button>
        </div>

        {tab === "galeri" ? (
          <label className="flex items-center gap-2 text-sm text-ink-muted">
            <span>Wilayah:</span>
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="h-10 rounded-full border border-line bg-surface px-4 text-sm text-ink focus:border-maroon focus:outline-none"
            >
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc === "Semua" ? "Semua Wilayah" : loc}
                </option>
              ))}
            </select>
          </label>
        ) : tab === "logbook" ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportDocx}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-maroon px-4 text-xs font-semibold text-paper transition-colors hover:bg-maroon-soft disabled:opacity-60"
            >
              <FileDoc size={16} weight="bold" />
              <span>{exporting ? "Menyiapkan..." : "Unduh Word (.docx)"}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-4 text-xs font-semibold text-ink hover:border-maroon hover:text-maroon"
            >
              <Printer size={16} />
              <span>Cetak / PDF</span>
            </button>
          </div>
        ) : null}
      </div>

      {tab === "jurnal" ? (
        journals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center">
            <p className="font-display text-xl font-semibold text-ink">
              Belum ada catatan jurnal harian
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              Catatan kegiatan harian akan diterbitkan oleh pengurus melalui
              Portal Admin sejak tahap Pra-KKN hingga selesai.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {journals.map((entry) => (
              <article
                key={entry.id}
                className="overflow-hidden rounded-2xl border border-line bg-surface/95 backdrop-blur-xs"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  {entry.coverImage ? (
                    <div className="lg:col-span-4">
                      <img
                        src={entry.coverImage}
                        alt={entry.title}
                        className="h-56 w-full object-cover lg:h-full"
                      />
                    </div>
                  ) : null}
                  <div
                    className={`flex flex-col justify-between p-6 sm:p-8 ${
                      entry.coverImage ? "lg:col-span-8" : "lg:col-span-12"
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                        <span className="font-semibold text-maroon">
                          {entry.category}
                        </span>
                        <span className="text-line-strong">/</span>
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarBlank size={14} />
                          {formatDateId(entry.date)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin size={14} />
                          {entry.location}
                        </span>
                      </div>

                      <h2 className="mt-3 font-display text-2xl font-semibold text-ink">
                        {entry.title}
                      </h2>
                      <p className="mt-2.5 max-w-[65ch] text-sm leading-relaxed text-ink-muted">
                        {entry.summary}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
                      <span className="text-xs text-ink-muted">
                        Ditulis oleh {entry.author}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveJournal(entry)}
                        className="cursor-pointer text-sm font-medium text-maroon hover:underline"
                      >
                        Baca catatan lengkap
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      ) : tab === "logbook" ? (
        /* OFFICIAL LPPM DAILY LOGBOOK SHEET */
        <div className="mx-auto max-w-4xl rounded-2xl border border-line bg-surface p-6 shadow-2xs sm:p-10">
          <h2 className="text-center font-display text-xl font-bold tracking-wide text-ink sm:text-2xl">
            KEGIATAN HARIAN KELOMPOK
          </h2>

          <dl className="mt-6 max-w-md space-y-1.5 text-sm">
            {[
              ["Kelompok", "111"],
              ["Desa", settings.villageName.replace(/^Desa\s+/i, "")],
              ["Kecamatan", settings.districtName.replace(/^Kecamatan\s+/i, "")],
              ["Kabupaten", settings.regencyName.replace(/^Kabupaten\s+/i, "")],
              ["Tema", settings.themeName || "Belum ditentukan"],
            ].map(([label, val]) => (
              <div key={label} className="grid grid-cols-12">
                <dt className="col-span-4 text-ink-muted">{label}</dt>
                <dd className="col-span-8 font-medium text-ink">: {val}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full border-collapse border border-ink/60 text-left text-sm">
              <thead>
                <tr className="bg-paper/70">
                  <th className="w-56 border border-ink/60 px-4 py-3 text-center font-semibold text-ink">
                    Hari / Tanggal
                  </th>
                  <th className="border border-ink/60 px-4 py-3 text-center font-semibold text-ink">
                    Uraian Tentang Kegiatan
                  </th>
                </tr>
              </thead>
              <tbody>
                {chronologicalJournals.length === 0 ? (
                  <tr>
                    <td
                      colSpan={2}
                      className="border border-ink/60 px-4 py-6 text-center text-ink-muted"
                    >
                      Belum ada catatan kegiatan harian. Tambahkan dari Admin
                      Dashboard menu Jurnal Harian.
                    </td>
                  </tr>
                ) : (
                  chronologicalJournals.map((entry) => (
                    <tr key={entry.id}>
                      <td className="border border-ink/60 px-4 py-3.5 align-top font-medium text-ink">
                        {formatDayDateId(entry.date)}
                      </td>
                      <td className="border border-ink/60 px-4 py-3.5 align-top">
                        <p className="font-semibold text-ink">{entry.title}</p>
                        <p className="mt-1 whitespace-pre-line leading-relaxed text-ink-muted">
                          {entry.content || entry.summary}
                        </p>
                      </td>
                    </tr>
                  ))
                )}

                <tr>
                  <td colSpan={2} className="border border-ink/60 px-5 py-5">
                    <p className="text-sm text-ink">
                      Diperiksa oleh Pembimbing, tanggal : …………………………………
                    </p>
                    <p className="mt-3 text-sm text-ink">
                      Komentar atau saran tentang kegiatan yang dilaksanakan :
                    </p>
                    <div className="mt-2 h-16 border-b border-dashed border-line-strong" />
                    <p className="mt-5 text-sm text-ink">
                      Tanda tangan Pembimbing :
                    </p>
                    <div className="mt-14">
                      <p className="font-semibold text-ink">
                        {settings.dplShortName || settings.dplName}
                      </p>
                      <p className="font-mono-num text-xs text-ink-muted">
                        NIP. {settings.dplNip}
                      </p>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : filteredGallery.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center">
          <p className="font-display text-xl font-semibold text-ink">
            Belum ada foto untuk wilayah ini
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            Pilih wilayah lain atau tambahkan dokumentasi foto baru dari Portal
            Admin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGallery.map((item) => (
            <figure
              key={item.id}
              className="group overflow-hidden rounded-2xl border border-line bg-surface"
            >
              <button
                type="button"
                onClick={() => setActivePhoto(item)}
                aria-label={`Perbesar foto ${item.title}`}
                className="relative block h-60 w-full cursor-pointer overflow-hidden bg-paper-deep text-left"
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute right-3 bottom-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-maroon/85 text-paper">
                  <MagnifyingGlassPlus size={18} />
                </span>
              </button>
              <figcaption className="p-5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-sage-deep">
                    {item.location}
                  </span>
                  <span className="text-ink-muted">
                    {formatDateId(item.takenDate)}
                  </span>
                </div>
                <h3 className="mt-1.5 font-display text-lg font-semibold text-ink">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  {item.caption}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      <AnimatePresence>
        {activeJournal ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="journal-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 p-4 backdrop-blur-xs"
            onClick={() => setActiveJournal(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-line bg-surface p-6 sm:p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-sage-deep">
                    {activeJournal.category} &mdash;{" "}
                    {formatDateId(activeJournal.date)} &mdash;{" "}
                    {activeJournal.location}
                  </p>
                  <h3
                    id="journal-modal-title"
                    className="mt-1 font-display text-2xl font-semibold text-ink"
                  >
                    {activeJournal.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveJournal(null)}
                  aria-label="Tutup jendela jurnal"
                  className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line text-ink hover:bg-paper"
                >
                  <X size={18} />
                </button>
              </div>

              {activeJournal.coverImage ? (
                <img
                  src={activeJournal.coverImage}
                  alt={activeJournal.title}
                  className="mt-5 h-64 w-full rounded-2xl object-cover"
                />
              ) : null}

              <div className="mt-5 space-y-4 text-base leading-relaxed text-ink-muted">
                {activeJournal.content.split("\n").map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              <p className="mt-6 border-t border-line pt-4 text-xs text-ink-muted">
                Penulis: {activeJournal.author}
              </p>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {activePhoto ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="photo-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-4 backdrop-blur-xs"
            onClick={() => setActivePhoto(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="max-h-[92dvh] w-full max-w-4xl overflow-hidden rounded-3xl border border-paper/20 bg-surface"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative bg-ink">
                <img
                  src={activePhoto.imageUrl}
                  alt={activePhoto.title}
                  className="max-h-[68dvh] w-full object-contain"
                />
                <button
                  type="button"
                  onClick={() => setActivePhoto(null)}
                  aria-label="Tutup pratinjau foto"
                  className="absolute top-4 right-4 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-surface/90 text-ink hover:bg-surface"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-5 sm:p-6">
                <p className="text-xs font-medium text-sage-deep">
                  {activePhoto.location} &mdash; {activePhoto.category} &mdash;{" "}
                  {formatDateId(activePhoto.takenDate)}
                </p>
                <h3
                  id="photo-modal-title"
                  className="mt-1 font-display text-xl font-semibold text-ink"
                >
                  {activePhoto.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  {activePhoto.caption}
                </p>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
