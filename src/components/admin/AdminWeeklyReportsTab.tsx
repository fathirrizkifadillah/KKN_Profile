"use client";

import { useState } from "react";
import { FloppyDisk } from "@phosphor-icons/react";
import { DocumentExportBar } from "@/components/admin/DocxDriveButton";
import { exportWeeklyReportDocx } from "@/lib/export-lppm-docx";
import { exportWeeklyReportPdf } from "@/lib/export-lppm-pdf";
import type { SiteSettings, WeeklyReport } from "@/types/kkn";

export function AdminWeeklyReportsTab({
  settings,
  items,
  onChange,
  onNotify,
}: {
  settings: SiteSettings;
  items: WeeklyReport[];
  onChange: (next: WeeklyReport[]) => void;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
}) {
  const [activeWeek, setActiveWeek] = useState<number>(
    items[0]?.weekNumber ?? 1
  );
  const current =
    items.find((w) => w.weekNumber === activeWeek) ?? items[0];
  const [form, setForm] = useState<WeeklyReport>(current);
  const [saving, setSaving] = useState(false);

  function selectWeek(wkNum: number) {
    setActiveWeek(wkNum);
    const found = items.find((w) => w.weekNumber === wkNum);
    if (found) setForm(found);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/weekly-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan laporan.");
      const saved = json.data as WeeklyReport;
      const exists = items.some((w) => w.id === saved.id);
      const next = exists
        ? items.map((w) => (w.id === saved.id ? saved : w))
        : [...items, saved].sort((a, b) => a.weekNumber - b.weekNumber);
      onChange(next);
      setForm(saved);
      onNotify(
        saved.weekNumber === 0
          ? "Rekap Pra-KKN berhasil disimpan."
          : `Laporan Mingguan ke-${saved.weekNumber} berhasil disimpan.`
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal menyimpan laporan mingguan.",
        "err"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-ink">
            Laporan Mingguan Kelompok (Format LPPM Unsil)
          </h2>
          <p className="text-sm text-ink-muted">
            Isi laporan berkala Pra-KKN &amp; Minggu 1–4; otomatis tayang di halaman
            Laporan dan bisa langsung diunduh atau dikirim ke Drive (.docx &amp;
            .pdf) resmi.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DocumentExportBar
            previewTitle={`Laporan Mingguan ${form.weekNumber === 0 ? "Pra-KKN" : `Ke-${form.weekNumber}`}`}
            defaultFolderKey="mingguan"
            onPreviewPdf={() =>
              exportWeeklyReportPdf(settings, form, "preview")
            }
            onDownloadDocx={() =>
              exportWeeklyReportDocx(settings, form, "download")
            }
            onDownloadPdf={() =>
              exportWeeklyReportPdf(settings, form, "download")
            }
            onDriveDocx={(folderIdOverride) =>
              exportWeeklyReportDocx(settings, form, {
                mode: "drive",
                folderIdOverride,
              })
            }
            onDrivePdf={(folderIdOverride) =>
              exportWeeklyReportPdf(settings, form, {
                mode: "drive",
                folderIdOverride,
              })
            }
            onNotify={onNotify}
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-maroon px-4 text-sm font-semibold text-paper hover:bg-maroon-soft disabled:opacity-60"
          >
            <FloppyDisk size={17} weight="bold" />
            <span>{saving ? "Menyimpan..." : "Simpan laporan"}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {items.map((wk) => (
          <button
            key={wk.id}
            type="button"
            onClick={() => selectWeek(wk.weekNumber)}
            className={`cursor-pointer rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
              wk.weekNumber === activeWeek
                ? "border-maroon bg-maroon text-paper"
                : "border-line bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            {wk.weekNumber === 0
              ? `Pra-KKN (${wk.status})`
              : `Minggu ke-${wk.weekNumber} (${wk.status})`}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-ink">
            Jumlah Peserta KKN
          </label>
          <input
            type="number"
            min={1}
            value={form.participantCount}
            onChange={(e) =>
              setForm({
                ...form,
                participantCount: Number(e.target.value) || 17,
              })
            }
            className="font-mono-num h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-ink">
            Tanggal Tanda Tangan (Tasikmalaya, ...)
          </label>
          <input
            type="text"
            value={form.signDate}
            onChange={(e) => setForm({ ...form, signDate: e.target.value })}
            placeholder="Contoh: 7 Desember 2026"
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-ink">
            Status Laporan
          </label>
          <select
            value={form.status}
            onChange={(e) =>
              setForm({
                ...form,
                status: e.target.value === "Final" ? "Final" : "Draft",
              })
            }
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          >
            <option value="Draft">Draft</option>
            <option value="Final">Final</option>
          </select>
        </div>

        <div className="space-y-1.5 md:col-span-3">
          <label className="block text-xs font-semibold text-ink">
            1. Program KKN yang telah dilaksanakan
          </label>
          <textarea
            rows={4}
            value={form.programsExecuted}
            onChange={(e) =>
              setForm({ ...form, programsExecuted: e.target.value })
            }
            placeholder="Tuliskan daftar program yang telah berjalan pada minggu ini..."
            className="w-full rounded-xl border border-line bg-surface p-3 text-sm"
          />
        </div>

        <div className="space-y-1.5 md:col-span-3">
          <label className="block text-xs font-semibold text-ink">
            2. Tingkat pencapaian pelaksanaan program KKN
          </label>
          <textarea
            rows={4}
            value={form.achievementLevel}
            onChange={(e) =>
              setForm({ ...form, achievementLevel: e.target.value })
            }
            placeholder="Tuliskan persentase capaian atau hasil konkret yang telah tercapai..."
            className="w-full rounded-xl border border-line bg-surface p-3 text-sm"
          />
        </div>

        <div className="space-y-1.5 md:col-span-3">
          <label className="block text-xs font-semibold text-ink">
            3. Kendala dalam pelaksanaan program dan upaya pemecahan masalah
            (problem solving)
          </label>
          <textarea
            rows={4}
            value={form.obstaclesAndSolutions}
            onChange={(e) =>
              setForm({ ...form, obstaclesAndSolutions: e.target.value })
            }
            placeholder="Tuliskan kendala di lapangan beserta solusi yang dilakukan tim..."
            className="w-full rounded-xl border border-line bg-surface p-3 text-sm"
          />
        </div>
      </div>

      <div className="rounded-xl border border-line bg-paper/70 p-4 text-xs text-ink-muted">
        Tema KKN saat ini:{" "}
        <strong className="text-ink">{settings.themeName}</strong> &mdash; DPL:{" "}
        <strong className="text-ink">{settings.dplShortName}</strong> (NIP.{" "}
        {settings.dplNip}) &mdash; Kordes:{" "}
        <strong className="text-ink">{settings.kordesName}</strong> (NPM.{" "}
        {settings.kordesNpm}). Ubah data penanda tangan di menu{" "}
        <strong>Pengaturan</strong>.
      </div>
    </form>
  );
}
