"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowSquareOut,
  CalendarBlank,
  Clock,
  FilePdf,
  FileText,
  MapPin,
  Notebook,
  UsersThree,
} from "@phosphor-icons/react";
import { RichInlineText } from "@/components/RichInlineText";
import { buildKknCalendar } from "@/lib/schedule";
import type { ReportDoc, SiteSettings, WeeklyReport } from "@/types/kkn";

export function ReportsHub({
  settings,
  weeklyReports,
  reports,
}: {
  settings: SiteSettings;
  weeklyReports: WeeklyReport[];
  reports: ReportDoc[];
}) {
  const calendar = useMemo(
    () => buildKknCalendar(settings.startDate, settings.endDate),
    [settings.startDate, settings.endDate]
  );

  const publishedBa = useMemo(() => {
    const records = settings.secretary?.records ?? [];
    return records.filter(
      (r) => r.kind === "berita-acara" && r.publicSummary === true
    );
  }, [settings.secretary]);

  const [tab, setTab] = useState<"mingguan" | "arsip" | "berita-acara">(
    "mingguan"
  );
  const [selectedWeek, setSelectedWeek] = useState<number>(
    weeklyReports[0]?.weekNumber ?? 1
  );

  const activeWeekly =
    weeklyReports.find((w) => w.weekNumber === selectedWeek) ?? weeklyReports[0];
  const matchedCalWeek = calendar.weeks.find(
    (w) => w.weekNumber === activeWeekly?.weekNumber
  );

  return (
    <div className="space-y-8">
      {/* Main Tab Switcher */}
      <div className="flex flex-wrap gap-2 border-b border-line pb-5">
        <button
          type="button"
          onClick={() => setTab("mingguan")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
            tab === "mingguan"
              ? "bg-maroon text-paper"
              : "border border-line bg-surface text-ink-muted hover:text-ink"
          }`}
        >
          <Notebook size={17} />
          <span>Rekap Mingguan ({weeklyReports.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("arsip")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
            tab === "arsip"
              ? "bg-maroon text-paper"
              : "border border-line bg-surface text-ink-muted hover:text-ink"
          }`}
        >
          <FilePdf size={17} />
          <span>Arsip Dokumen ({reports.length})</span>
        </button>
        {publishedBa.length > 0 ? (
          <button
            type="button"
            onClick={() => setTab("berita-acara")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === "berita-acara"
                ? "bg-maroon text-paper"
                : "border border-line bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            <FileText size={17} />
            <span>Berita Acara ({publishedBa.length})</span>
          </button>
        ) : null}
      </div>

      {tab === "mingguan" ? (
        <div className="space-y-6">
          {/* Dynamic Week Selector with Calendar Ranges */}
          <div className="flex flex-wrap items-center gap-2">
            {weeklyReports.map((wk) => {
              const active = wk.weekNumber === selectedWeek;
              const isPra = wk.weekNumber === 0;
              const calWk = calendar.weeks.find(
                (w) => w.weekNumber === wk.weekNumber
              );
              return (
                <button
                  key={wk.id}
                  type="button"
                  onClick={() => setSelectedWeek(wk.weekNumber)}
                  className={`cursor-pointer rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "border-maroon bg-maroon-tint text-maroon"
                      : "border-line bg-surface text-ink-muted hover:text-ink"
                  }`}
                >
                  {isPra
                    ? "Pra-KKN"
                    : `Minggu ${wk.weekNumber}${calWk ? ` · ${calWk.shortRange}` : ""}`}
                </button>
              );
            })}
          </div>

          {/* Warm Editorial Non-Formal Weekly Recap */}
          <AnimatePresence mode="wait">
            {activeWeekly ? (
              <motion.article
                key={activeWeekly.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-line bg-surface/95 backdrop-blur-xs"
              >
                <div className="border-b border-line bg-paper/70 px-6 py-6 sm:px-9 sm:py-7">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                    <span className="font-semibold text-maroon">
                      {activeWeekly.weekNumber === 0
                        ? `Tahap Pra-KKN — Sebelum ${calendar.days[0]?.shortLabel ?? "5 Des"}`
                        : `Kilas Balik Minggu ke-${activeWeekly.weekNumber}${
                            matchedCalWeek ? ` — ${matchedCalWeek.shortRange}` : ""
                          }`}
                    </span>
                    <span>
                      {settings.villageName} &middot; {activeWeekly.participantCount} anggota
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
                    {activeWeekly.weekNumber === 0
                      ? "Rekap Persiapan Pra-KKN"
                      : `Rekap Kegiatan Minggu ke-${activeWeekly.weekNumber}`}
                  </h2>
                  {settings.themeName &&
                  settings.themeName !== "Belum ditentukan" ? (
                    <p className="mt-1 text-sm text-ink-muted">
                      Tema: {settings.themeName}
                    </p>
                  ) : null}
                </div>

                <div className="divide-y divide-line px-6 py-2 sm:px-9">
                  <section className="grid grid-cols-1 gap-2 py-6 sm:grid-cols-12 sm:gap-6">
                    <div className="sm:col-span-4">
                      <span className="font-mono-num text-xs text-sage-deep">
                        01
                      </span>
                      <h3 className="mt-1 font-display text-lg font-semibold text-ink">
                        Kegiatan yang Dijalankan
                      </h3>
                    </div>
                    <div className="text-sm leading-relaxed text-ink-muted sm:col-span-8 sm:text-base">
                      {activeWeekly.programsExecuted === "Belum ada" ? (
                        <p>
                          Catatan kegiatan minggu ini akan diperbarui seiring
                          berlangsungnya program di Desa Muncang.
                        </p>
                      ) : (
                        <RichInlineText text={activeWeekly.programsExecuted} />
                      )}
                    </div>
                  </section>

                  <section className="grid grid-cols-1 gap-2 py-6 sm:grid-cols-12 sm:gap-6">
                    <div className="sm:col-span-4">
                      <span className="font-mono-num text-xs text-sage-deep">
                        02
                      </span>
                      <h3 className="mt-1 font-display text-lg font-semibold text-ink">
                        Capaian Minggu Ini
                      </h3>
                    </div>
                    <div className="text-sm leading-relaxed text-ink-muted sm:col-span-8 sm:text-base">
                      {activeWeekly.achievementLevel === "Belum ada" ? (
                        <p>
                          Ringkasan capaian dan hasil lapangan akan tercatat
                          setelah evaluasi akhir minggu.
                        </p>
                      ) : (
                        <RichInlineText text={activeWeekly.achievementLevel} />
                      )}
                    </div>
                  </section>

                  <section className="grid grid-cols-1 gap-2 py-6 sm:grid-cols-12 sm:gap-6">
                    <div className="sm:col-span-4">
                      <span className="font-mono-num text-xs text-sage-deep">
                        03
                      </span>
                      <h3 className="mt-1 font-display text-lg font-semibold text-ink">
                        Tantangan &amp; Solusi Lapangan
                      </h3>
                    </div>
                    <div className="text-sm leading-relaxed text-ink-muted sm:col-span-8 sm:text-base">
                      {activeWeekly.obstaclesAndSolutions === "Belum ada" ? (
                        <p>
                          Evaluasi kendala dan langkah penyesuaian tim akan
                          dirangkum di sini.
                        </p>
                      ) : (
                        <RichInlineText
                          text={activeWeekly.obstaclesAndSolutions}
                        />
                      )}
                    </div>
                  </section>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-paper/45 px-6 py-4 text-xs text-ink-muted sm:px-9">
                  <span>Status catatan: {activeWeekly.status}</span>
                  <span>
                    Pembaruan terakhir: {activeWeekly.updatedAt || "2026"}
                  </span>
                </div>
              </motion.article>
            ) : null}
          </AnimatePresence>
        </div>
      ) : tab === "berita-acara" ? (
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface/92 backdrop-blur-xs">
          {publishedBa.map((ba) => (
            <article
              key={ba.id}
              className="flex flex-col gap-4 p-6 sm:flex-row sm:items-start sm:justify-between sm:p-7"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                  <span className="font-semibold text-maroon">Berita Acara</span>
                  <span className="text-line-strong">/</span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarBlank size={14} />
                    {ba.date}
                  </span>
                  {ba.location ? (
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={14} />
                      {ba.location}
                    </span>
                  ) : null}
                  {ba.participantCount ? (
                    <span className="inline-flex items-center gap-1">
                      <UsersThree size={14} />
                      {ba.participantCount} peserta
                    </span>
                  ) : null}
                </div>
                <h2 className="font-display text-xl font-semibold text-ink">
                  {ba.title}
                </h2>
                {ba.description ? (
                  <div className="max-w-[65ch] text-sm leading-relaxed text-ink-muted">
                    <RichInlineText text={ba.description} autoProseIndent />
                  </div>
                ) : ba.targetSummary ? (
                  <p className="text-sm text-ink-muted">{ba.targetSummary}</p>
                ) : null}
                {ba.picName ? (
                  <p className="text-xs text-ink-muted">
                    Penanggung jawab: {ba.picName}
                  </p>
                ) : null}
              </div>

              {ba.driveUrl ? (
                <div className="shrink-0">
                  <a
                    href={ba.driveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-maroon/30 bg-surface px-4 text-xs font-semibold text-maroon transition-colors hover:bg-maroon-tint"
                  >
                    <span>Lihat Berkas</span>
                    <ArrowSquareOut size={14} />
                  </a>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface/90 p-12 text-center backdrop-blur-xs">
          <p className="font-display text-xl font-semibold text-ink">
            Belum ada dokumen publik
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            Pengurus dapat mengunggah berkas PDF atau menautkan dokumen dari
            Portal Admin.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface/92 backdrop-blur-xs">
          {reports.map((doc) => {
            const ready = doc.status === "Tersedia" && Boolean(doc.fileUrl);
            return (
              <article
                key={doc.id}
                className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                      ready
                        ? "bg-maroon-tint text-maroon"
                        : "bg-paper-deep text-ink-muted"
                    }`}
                  >
                    {ready ? (
                      <FilePdf size={24} weight="duotone" />
                    ) : (
                      <Clock size={22} />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-maroon">
                        {doc.category}
                      </span>
                      <span className="text-line-strong">/</span>
                      <span className="text-ink-muted">
                        {doc.publishedDate}
                      </span>
                      {doc.fileSizeLabel ? (
                        <span className="text-ink-muted">
                          &mdash; {doc.fileSizeLabel}
                        </span>
                      ) : null}
                    </div>
                    <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">
                      {doc.title}
                    </h2>
                    <p className="mt-1 max-w-[65ch] text-sm leading-relaxed text-ink-muted">
                      {doc.description}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {ready ? (
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-maroon px-5 text-sm font-medium text-paper transition-colors hover:bg-maroon-soft"
                    >
                      <span>Buka Dokumen</span>
                      <ArrowSquareOut size={16} />
                    </a>
                  ) : (
                    <span className="inline-flex h-10 items-center rounded-full border border-line bg-paper px-4 text-xs font-medium text-ink-muted">
                      Segera Terbit
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
