"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  CalendarBlank,
  ClockCounterClockwise,
  Images,
  MagnifyingGlassPlus,
  MapPin,
  Notebook,
  X,
} from "@phosphor-icons/react";
import { LocationLink } from "@/components/LocationLink";
import { RichInlineText } from "@/components/RichInlineText";
import { parseJournalImages } from "@/lib/journal-media";
import { parseLocation } from "@/lib/location";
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
  const [tab, setTab] = useState<"jurnal" | "linimasa" | "galeri">("jurnal");
  const [phaseFilter, setPhaseFilter] = useState<
    "Semua" | "Pra-KKN" | "Pelaksanaan"
  >("Semua");
  const [locationFilter, setLocationFilter] = useState("Semua");
  const [activeJournal, setActiveJournal] = useState<JournalEntry | null>(null);
  const [activeJournalPhotoIdx, setActiveJournalPhotoIdx] = useState(0);
  const [activePhoto, setActivePhoto] = useState<GalleryItem | null>(null);

  function openJournal(entry: JournalEntry, photoIdx = 0) {
    setActiveJournal(entry);
    setActiveJournalPhotoIdx(photoIdx);
  }

  const startDateIso = settings.startDate || "2026-12-05";

  function isPraKknItem(dateStr: string, category: string): boolean {
    if (category.toLowerCase().includes("pra")) return true;
    return Boolean(dateStr && dateStr < startDateIso);
  }

  const filteredJournals = useMemo(() => {
    if (phaseFilter === "Semua") return journals;
    return journals.filter((j) => {
      const pra = isPraKknItem(j.date, j.category);
      return phaseFilter === "Pra-KKN" ? pra : !pra;
    });
  }, [journals, phaseFilter, startDateIso]);

  const chronologicalJournals = useMemo(() => {
    return [...filteredJournals].sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredJournals]);

  const locations = useMemo(() => {
    const set = new Set<string>();
    gallery.forEach((g) => {
      const loc = parseLocation(g.location).label;
      if (loc) set.add(loc);
    });
    return ["Semua", ...Array.from(set)];
  }, [gallery]);

  const filteredGallery = useMemo(() => {
    return gallery.filter((g) => {
      const loc = parseLocation(g.location).label;
      if (locationFilter !== "Semua" && loc !== locationFilter) {
        return false;
      }
      if (phaseFilter === "Semua") return true;
      const pra = isPraKknItem(g.takenDate, g.category);
      return phaseFilter === "Pra-KKN" ? pra : !pra;
    });
  }, [gallery, locationFilter, phaseFilter, startDateIso]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-line pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar -mx-4 flex flex-nowrap gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          <button
            type="button"
            onClick={() => setTab("jurnal")}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium transition-colors sm:px-4 sm:py-2.5 sm:text-sm ${
              tab === "jurnal"
                ? "bg-maroon text-paper"
                : "border border-line bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            <Notebook size={16} />
            <span>Cerita Harian ({filteredJournals.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("linimasa")}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium transition-colors sm:px-4 sm:py-2.5 sm:text-sm ${
              tab === "linimasa"
                ? "bg-maroon text-paper"
                : "border border-line bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            <ClockCounterClockwise size={16} />
            <span>Linimasa Harian</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("galeri")}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium transition-colors sm:px-4 sm:py-2.5 sm:text-sm ${
              tab === "galeri"
                ? "bg-maroon text-paper"
                : "border border-line bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            <Images size={16} />
            <span>Galeri Foto ({filteredGallery.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Filter babak kegiatan"
            className="inline-flex rounded-full border border-line bg-surface p-1 text-xs"
          >
            {(["Semua", "Pra-KKN", "Pelaksanaan"] as const).map((ph) => {
              const active = phaseFilter === ph;
              return (
                <button
                  key={ph}
                  type="button"
                  onClick={() => setPhaseFilter(ph)}
                  className={`cursor-pointer rounded-full px-3 py-1.5 font-medium transition-colors ${
                    active
                      ? "bg-maroon text-paper"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {ph}
                </button>
              );
            })}
          </div>

          {tab === "galeri" ? (
            <label className="flex items-center gap-2 text-sm text-ink-muted">
              <span className="sr-only">Filter wilayah</span>
              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="h-9 rounded-full border border-line bg-surface px-4 py-0 text-xs font-medium leading-9 text-ink focus:border-maroon focus:outline-none"
              >
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc === "Semua" ? "Semua Wilayah" : loc}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
      </div>

      {tab === "jurnal" ? (
        filteredJournals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center">
            <p className="font-display text-xl font-semibold text-ink">
              {journals.length === 0
                ? "Belum ada cerita harian"
                : `Belum ada catatan pada babak ${phaseFilter}`}
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              {journals.length === 0
                ? "Catatan kegiatan harian akan tampil di sini setelah ditambahkan melalui Portal Admin Pengurus."
                : "Pilih filter lain atau tambahkan catatan baru melalui Portal Admin Pengurus."}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredJournals.map((entry) => {
              const photos = parseJournalImages(entry.coverImage);
              return (
                <article
                  key={entry.id}
                  className="overflow-hidden rounded-2xl border border-line bg-surface/95 backdrop-blur-xs"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    {photos.length === 1 ? (
                      <button
                        type="button"
                        onClick={() => openJournal(entry, 0)}
                        className="block h-56 w-full cursor-pointer overflow-hidden bg-paper-deep text-left sm:h-64 lg:col-span-4 lg:h-[264px]"
                      >
                        <img
                          src={photos[0]}
                          alt={entry.title}
                          className="h-full w-full object-cover object-[center_22%] transition-transform duration-300 hover:scale-[1.02]"
                        />
                      </button>
                    ) : photos.length === 2 ? (
                      <div className="grid h-52 grid-cols-2 gap-1 bg-paper-deep sm:h-60 lg:col-span-4 lg:h-[264px]">
                        {photos.map((url, pIdx) => (
                          <button
                            key={url}
                            type="button"
                            onClick={() => openJournal(entry, pIdx)}
                            className="block h-full w-full cursor-pointer overflow-hidden text-left"
                          >
                            <img
                              src={url}
                              alt={`${entry.title} — foto ${pIdx + 1}`}
                              className="h-full w-full object-cover object-[center_22%] transition-transform duration-300 hover:scale-[1.03]"
                            />
                          </button>
                        ))}
                      </div>
                    ) : photos.length >= 3 ? (
                      <div className="grid h-56 grid-cols-2 grid-rows-2 gap-1 bg-paper-deep sm:h-60 lg:col-span-4 lg:h-[264px]">
                        <button
                          type="button"
                          onClick={() => openJournal(entry, 0)}
                          className="row-span-2 block h-full w-full cursor-pointer overflow-hidden text-left"
                        >
                          <img
                            src={photos[0]}
                            alt={`${entry.title} — foto 1`}
                            className="h-full w-full object-cover object-[center_22%] transition-transform duration-300 hover:scale-[1.03]"
                          />
                        </button>
                        {photos.slice(1, 3).map((url, subIdx) => (
                          <button
                            key={url}
                            type="button"
                            onClick={() => openJournal(entry, subIdx + 1)}
                            className="relative block h-full w-full cursor-pointer overflow-hidden text-left"
                          >
                            <img
                              src={url}
                              alt={`${entry.title} — foto ${subIdx + 2}`}
                              className="h-full w-full object-cover object-[center_22%] transition-transform duration-300 hover:scale-[1.03]"
                            />
                          </button>
                        ))}
                      </div>
                    ) : null}
                    <div
                      className={`flex flex-col justify-between p-6 sm:p-8 ${
                        photos.length > 0 ? "lg:col-span-8" : "lg:col-span-12"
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
                          <LocationLink rawLocation={entry.location} />
                        </div>

                        <h2 className="mt-3 font-display text-2xl font-semibold text-ink">
                          {entry.title}
                        </h2>
                        <div className="mt-2.5 max-w-[65ch] text-sm leading-relaxed text-ink-muted">
                          <RichInlineText text={entry.summary} />
                        </div>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
                        <span className="text-xs text-ink-muted">
                          Ditulis oleh {entry.author}
                          {photos.length > 1 ? ` · ${photos.length} foto` : ""}
                        </span>
                        <button
                          type="button"
                          onClick={() => openJournal(entry, 0)}
                          className="shrink-0 cursor-pointer whitespace-nowrap text-sm font-medium text-maroon hover:underline"
                        >
                          Baca catatan lengkap
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : tab === "linimasa" ? (
        /* NON-FORMAL WARM EDITORIAL DAILY TIMELINE */
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="border-b border-line pb-4">
            <h2 className="font-display text-2xl font-semibold text-ink">
              Jejak Harian KKN 111 di {settings.villageName}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Catatan kronologis aktivitas tim dari hari ke hari ({settings.scheduleLabel}).
            </p>
          </div>

          {chronologicalJournals.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center text-sm text-ink-muted">
              Belum ada jejak kegiatan yang tercatat.
            </div>
          ) : (
            <ol className="relative ml-2 space-y-6 border-l border-maroon/25 pl-5 sm:ml-0 sm:pl-8">
              {chronologicalJournals.map((entry, idx) => (
                <li key={entry.id} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 -left-[25px] flex h-3 w-3 rounded-full border-2 border-paper bg-maroon sm:-left-[37px]"
                  />
                  <article className="rounded-2xl border border-line bg-surface/95 p-5 backdrop-blur-xs sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                      <span className="font-semibold text-maroon">
                        {formatDayDateId(entry.date)}
                      </span>
                      <span className="inline-flex flex-wrap items-center gap-1.5">
                        <LocationLink rawLocation={entry.location} showIcon={false} />
                        <span>&mdash; Catatan #{idx + 1}</span>
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-col gap-4 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-xl font-semibold text-ink">
                          {entry.title}
                        </h3>
                        <div className="mt-2 text-sm leading-relaxed text-ink-muted">
                          <RichInlineText text={entry.content || entry.summary} />
                        </div>
                        <p className="mt-3 text-xs text-ink-muted">
                          Dokumentasi oleh {entry.author}
                        </p>
                      </div>
                      {(() => {
                        const photos = parseJournalImages(entry.coverImage);
                        if (photos.length === 0) return null;
                        if (photos.length === 1) {
                          return (
                            <button
                              type="button"
                              onClick={() => openJournal(entry, 0)}
                              className="block h-28 w-full shrink-0 cursor-pointer overflow-hidden rounded-xl sm:w-36"
                            >
                              <img
                                src={photos[0]}
                                alt={entry.title}
                                className="h-full w-full object-cover"
                              />
                            </button>
                          );
                        }
                        return (
                          <div className="grid w-full shrink-0 grid-cols-3 gap-1.5 sm:w-52">
                            {photos.map((url, pIdx) => (
                              <button
                                key={url}
                                type="button"
                                onClick={() => openJournal(entry, pIdx)}
                                className="block h-20 w-full cursor-pointer overflow-hidden rounded-lg bg-paper-deep"
                              >
                                <img
                                  src={url}
                                  alt={`${entry.title} — foto ${pIdx + 1}`}
                                  className="h-full w-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  </article>
                </li>
              ))}
            </ol>
          )}
        </div>
      ) : filteredGallery.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center">
          <p className="font-display text-xl font-semibold text-ink">
            {gallery.length === 0
              ? "Belum ada foto di galeri"
              : "Belum ada foto pada filter ini"}
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            {gallery.length === 0
              ? "Dokumentasi foto kegiatan dapat ditambahkan melalui Portal Admin Pengurus."
              : "Pilih babak atau wilayah lain, atau tambahkan foto baru dari Portal Admin."}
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
                  <LocationLink
                    rawLocation={item.location}
                    showIcon={false}
                    className="font-medium text-sage-deep"
                  />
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
              data-lenis-prevent
              className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-3xl border border-line bg-surface p-6 sm:p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-sage-deep">
                    <span>
                      {activeJournal.category} &mdash;{" "}
                      {formatDateId(activeJournal.date)} &mdash;
                    </span>
                    <LocationLink
                      rawLocation={activeJournal.location}
                      showIcon={false}
                    />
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

              {(() => {
                const modalPhotos = parseJournalImages(activeJournal.coverImage);
                if (modalPhotos.length === 0) return null;
                const safeIdx = Math.min(
                  activeJournalPhotoIdx,
                  modalPhotos.length - 1
                );
                return (
                  <div className="mt-5 space-y-2.5">
                    <div className="overflow-hidden rounded-2xl bg-paper-deep/65">
                      <img
                        src={modalPhotos[safeIdx]}
                        alt={`${activeJournal.title} — foto ${safeIdx + 1}`}
                        className="max-h-[380px] w-full object-contain"
                      />
                    </div>
                    {modalPhotos.length > 1 ? (
                      <div className="grid grid-cols-3 gap-2">
                        {modalPhotos.map((url, idx) => (
                          <button
                            key={url}
                            type="button"
                            onClick={() => setActiveJournalPhotoIdx(idx)}
                            className={`overflow-hidden rounded-xl border transition-all ${
                              idx === safeIdx
                                ? "border-maroon ring-2 ring-maroon/25"
                                : "cursor-pointer border-line opacity-75 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={url}
                              alt={`${activeJournal.title} — pratinjau ${idx + 1}`}
                              className="h-20 w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })()}

              <div className="mt-5 text-base leading-relaxed text-ink-muted">
                <RichInlineText
                  text={activeJournal.content}
                  className="space-y-4"
                />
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
              data-lenis-prevent
              className="max-h-[92dvh] w-full max-w-4xl overflow-y-auto overscroll-contain rounded-3xl border border-paper/20 bg-surface"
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-sage-deep">
                    <LocationLink
                      rawLocation={activePhoto.location}
                      showIcon={false}
                    />
                    <span>
                      &mdash; {activePhoto.category} &mdash;{" "}
                      {formatDateId(activePhoto.takenDate)}
                    </span>
                  </p>
                  {parseLocation(activePhoto.location).mapUrl ? (
                    <a
                      href={parseLocation(activePhoto.location).mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-maroon/25 bg-maroon-tint/50 px-3 py-1 text-[11px] font-semibold text-maroon hover:bg-maroon hover:text-paper"
                    >
                      <MapPin size={13} />
                      <span>Buka Google Maps</span>
                      <ArrowUpRight size={12} weight="bold" />
                    </a>
                  ) : null}
                </div>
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
