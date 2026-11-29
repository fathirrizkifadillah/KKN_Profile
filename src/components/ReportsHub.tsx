"use client";

import { useState } from "react";
import {
  ArrowSquareOut,
  Clock,
  FileDoc,
  FilePdf,
  FileText,
  Printer,
} from "@phosphor-icons/react";
import { downloadWeeklyReportDocx } from "@/lib/export-lppm-docx";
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
  const [tab, setTab] = useState<"mingguan" | "arsip">("mingguan");
  const [selectedWeek, setSelectedWeek] = useState<number>(
    weeklyReports[0]?.weekNumber ?? 1
  );
  const [exporting, setExporting] = useState(false);

  const activeWeekly =
    weeklyReports.find((w) => w.weekNumber === selectedWeek) ?? weeklyReports[0];

  async function handleExportWeekly() {
    if (!activeWeekly) return;
    setExporting(true);
    try {
      await downloadWeeklyReportDocx(settings, activeWeekly);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Main Tab Switcher */}
      <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("mingguan")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === "mingguan"
                ? "bg-maroon text-paper"
                : "border border-line bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            <FileText size={17} />
            <span>Laporan Mingguan LPPM ({weeklyReports.length})</span>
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
            <span>Arsip Dokumen PDF ({reports.length})</span>
          </button>
        </div>

        {tab === "mingguan" && activeWeekly ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportWeekly}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-maroon px-4 text-xs font-semibold text-paper transition-colors hover:bg-maroon-soft disabled:opacity-60"
            >
              <FileDoc size={16} weight="bold" />
              <span>
                {exporting
                  ? "Menyiapkan..."
                  : `Unduh Word Minggu ${activeWeekly.weekNumber} (.docx)`}
              </span>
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

      {tab === "mingguan" ? (
        <div className="space-y-6">
          {/* Week selector */}
          <div className="flex flex-wrap items-center gap-2">
            {weeklyReports.map((wk) => {
              const active = wk.weekNumber === selectedWeek;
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
                  Minggu ke-{wk.weekNumber} ({wk.status})
                </button>
              );
            })}
          </div>

          {/* Official LPPM Weekly Report Sheet */}
          {activeWeekly ? (
            <article className="mx-auto max-w-4xl rounded-2xl border border-line bg-surface p-6 shadow-2xs sm:p-10">
              <h2 className="text-center font-display text-xl font-bold tracking-wide text-ink sm:text-2xl">
                LAPORAN MINGGUAN KELOMPOK
              </h2>

              <dl className="mt-6 space-y-1.5 text-sm">
                <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-12">
                  <dt className="text-ink-muted sm:col-span-5">Kelompok KKN</dt>
                  <dd className="font-medium text-ink sm:col-span-7">: 111</dd>
                </div>
                <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-12">
                  <dt className="text-ink-muted sm:col-span-5">Lokasi</dt>
                  <dd className="font-medium text-ink sm:col-span-7">
                    : {settings.villageName}, {settings.districtName},{" "}
                    {settings.regencyName}
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-12">
                  <dt className="text-ink-muted sm:col-span-5">Tema KKN</dt>
                  <dd className="font-medium text-ink sm:col-span-7">
                    : {settings.themeName || "Belum ditentukan"}
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-12">
                  <dt className="text-ink-muted sm:col-span-5">
                    Jumlah Peserta KKN per Kelompok
                  </dt>
                  <dd className="font-mono-num font-medium text-ink sm:col-span-7">
                    : {activeWeekly.participantCount}
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-12">
                  <dt className="text-ink-muted sm:col-span-5">
                    Laporan berkala minggu ke
                  </dt>
                  <dd className="font-mono-num font-medium text-ink sm:col-span-7">
                    : {activeWeekly.weekNumber}
                  </dd>
                </div>
              </dl>

              <div className="mt-8 space-y-6 border-t border-line pt-6 text-sm">
                <section>
                  <h3 className="font-semibold text-ink">
                    1. Program KKN yang telah dilaksanakan
                  </h3>
                  <p className="mt-2 whitespace-pre-line pl-4 leading-relaxed text-ink-muted">
                    {activeWeekly.programsExecuted || "Belum ada"}
                  </p>
                </section>

                <section>
                  <h3 className="font-semibold text-ink">
                    2. Tingkat pencapaian pelaksanaan program KKN
                  </h3>
                  <p className="mt-2 whitespace-pre-line pl-4 leading-relaxed text-ink-muted">
                    {activeWeekly.achievementLevel || "Belum ada"}
                  </p>
                </section>

                <section>
                  <h3 className="font-semibold text-ink">
                    3. Kendala dalam pelaksanaan program dan upaya pemecahan
                    masalah (problem solving) yang dilakukan :
                  </h3>
                  <p className="mt-2 whitespace-pre-line pl-4 leading-relaxed text-ink-muted">
                    {activeWeekly.obstaclesAndSolutions || "Belum ada"}
                  </p>
                </section>
              </div>

              <div className="mt-10 border-t border-line pt-6 text-sm">
                <p className="text-right text-ink">
                  Tasikmalaya, {activeWeekly.signDate || "………………… 2026"}
                </p>
                <p className="mt-4 text-center text-ink">Mengetahui,</p>

                <div className="mt-5 grid grid-cols-1 gap-8 text-center sm:grid-cols-2">
                  <div>
                    <p className="text-ink">Dosen Pembimbing</p>
                    <div className="mt-16">
                      <p className="font-semibold text-ink">
                        {settings.dplShortName || settings.dplName}
                      </p>
                      <p className="font-mono-num text-xs text-ink-muted">
                        NIP. {settings.dplNip}
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-ink">Koordinator Desa</p>
                    <div className="mt-16">
                      <p className="font-semibold text-ink">
                        {settings.kordesName}
                      </p>
                      <p className="font-mono-num text-xs text-ink-muted">
                        NPM. {settings.kordesNpm}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          ) : null}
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
