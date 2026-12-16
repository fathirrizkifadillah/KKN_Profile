"use client";

import { useMemo, useState } from "react";
import { FloppyDisk } from "@phosphor-icons/react";
import { DocumentExportBar } from "@/components/admin/DocxDriveButton";
import { useLppmEditableModal } from "@/components/admin/useLppmEditableModal";
import {
  formatWeekRangeFullId,
  getFullWeekdayId,
  resolveDailyAgenda,
} from "@/lib/daily-agenda";
import { exportGroupAgendaDocx } from "@/lib/export-lppm-docx";
import { exportGroupAgendaPdf } from "@/lib/export-lppm-pdf";
import { buildAgendaDraft } from "@/lib/lppm-drafts";
import { buildKknCalendar } from "@/lib/schedule";
import type { DailyAgendaEntry, SiteSettings } from "@/types/kkn";

interface DayDraft {
  text: string;
  note: string;
}

export function AdminAgendaTab({
  settings,
  onSaved,
  onNotify,
}: {
  settings: SiteSettings;
  onSaved: (nextAgenda: DailyAgendaEntry[]) => void;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
}) {
  const calendar = useMemo(
    () => buildKknCalendar(settings.startDate, settings.endDate),
    [settings.startDate, settings.endDate]
  );

  const [drafts, setDrafts] = useState<Record<string, DayDraft>>(() => {
    const initial = resolveDailyAgenda(settings.dailyAgenda);
    const map: Record<string, DayDraft> = {};
    for (const item of initial) {
      map[item.date] = {
        text: item.activities.join("\n"),
        note: item.note ?? "",
      };
    }
    return map;
  });

  const [activeWeek, setActiveWeek] = useState<number>(1);
  const [saving, setSaving] = useState(false);

  function buildPayload(): DailyAgendaEntry[] {
    const result: DailyAgendaEntry[] = [];
    for (const day of calendar.days) {
      const d = drafts[day.isoDate];
      if (!d) continue;
      const activities = d.text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      if (activities.length === 0) continue;
      result.push({
        date: day.isoDate,
        activities,
        ...(d.note.trim() ? { note: d.note.trim() } : {}),
      });
    }
    return result;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const dailyAgenda = buildPayload();
      const res = await fetch("/api/admin/agenda", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dailyAgenda }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal menyimpan agenda kegiatan.");
      }
      onSaved(json.data as DailyAgendaEntry[]);
      onNotify("Tabel kegiatan harian berhasil disimpan ke web publik.");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal menyimpan agenda.",
        "err"
      );
    } finally {
      setSaving(false);
    }
  }

  const currentWeek =
    calendar.weeks.find((w) => w.weekNumber === activeWeek) ?? calendar.weeks[0];

  const totalFilled = useMemo(() => {
    return calendar.days.filter((d) =>
      Boolean(drafts[d.isoDate]?.text?.trim())
    ).length;
  }, [calendar.days, drafts]);

  const agendaModal = useLppmEditableModal(settings, onNotify);

  function openAgendaModal(openAs: "preview" | "edit") {
    void agendaModal.openEditableModal({
      editable: {
        kind: "agenda",
        draft: buildAgendaDraft(settings, buildPayload()),
      },
      previewTitle: "Tabel Kegiatan Kelompok (Non-Formal)",
      folderKey: "laporan-kegiatan",
      openAs,
    });
  }

  return (
    <>
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-ink">
            Agenda Harian Kelompok ({totalFilled}/{calendar.days.length} hari)
          </h2>
          <p className="text-sm text-ink-muted">
            Jadwal kegiatan non-formal per hari (pengajian, survei, Posyandu,
            silaturahmi RT, rapat) yang tampil di tab Agenda Harian pada halaman
            Program Kerja.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DocumentExportBar
            previewTitle="Tabel Kegiatan Kelompok (Non-Formal)"
            defaultFolderKey="laporan-kegiatan"
            onPreviewClick={() => openAgendaModal("preview")}
            onEditManual={() => openAgendaModal("edit")}
            onPreviewPdf={() =>
              exportGroupAgendaPdf(settings, buildPayload(), "preview")
            }
            onDownloadDocx={() =>
              exportGroupAgendaDocx(settings, buildPayload(), "download")
            }
            onDownloadPdf={() =>
              exportGroupAgendaPdf(settings, buildPayload(), "download")
            }
            onDriveDocx={(folderIdOverride) =>
              exportGroupAgendaDocx(settings, buildPayload(), {
                mode: "drive",
                folderIdOverride,
              })
            }
            onDrivePdf={(folderIdOverride) =>
              exportGroupAgendaPdf(settings, buildPayload(), {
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
            <FloppyDisk size={16} weight="bold" />
            <span>{saving ? "Menyimpan..." : "Simpan agenda"}</span>
          </button>
        </div>
      </div>

      {/* Week Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {calendar.weeks.map((wk) => {
          const filled = wk.days.filter((d) =>
            Boolean(drafts[d.isoDate]?.text?.trim())
          ).length;
          const active = wk.weekNumber === currentWeek?.weekNumber;
          return (
            <button
              key={wk.weekNumber}
              type="button"
              onClick={() => setActiveWeek(wk.weekNumber)}
              className={`cursor-pointer rounded-xl border px-3.5 py-2 text-left text-xs font-semibold transition-colors ${
                active
                  ? "border-maroon bg-maroon text-paper"
                  : "border-line bg-surface text-ink hover:border-line-strong"
              }`}
            >
              <span>Minggu Ke-{wk.weekNumber}</span>
              <span className="ml-1.5 opacity-80">
                ({wk.shortRange} · {filled}/{wk.days.length})
              </span>
            </button>
          );
        })}
      </div>

      {currentWeek ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-line bg-paper/70 px-4 py-2.5">
            <p className="text-sm font-bold text-maroon">
              Minggu Ke-{currentWeek.weekNumber} &mdash;{" "}
              {formatWeekRangeFullId(
                currentWeek.days[0].isoDate,
                currentWeek.days[currentWeek.days.length - 1].isoDate
              )}
            </p>
            <p className="text-xs text-ink-muted">
              Tips: tekan Enter untuk memisahkan beberapa kegiatan dalam satu
              hari.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {currentWeek.days.map((day) => {
              const draft = drafts[day.isoDate] ?? {
                text: "",
                note: "",
              };
              const weekday = getFullWeekdayId(day.isoDate);

              const updateDay = (patch: Partial<DayDraft>) => {
                setDrafts((prev) => ({
                  ...prev,
                  [day.isoDate]: {
                    ...(prev[day.isoDate] ?? { text: "", note: "" }),
                    ...patch,
                  },
                }));
              };

              return (
                <div
                  key={day.isoDate}
                  className="space-y-3 rounded-2xl border border-line bg-surface p-4"
                >
                  <div className="flex items-baseline justify-between gap-2 border-b border-line pb-2.5">
                    <p className="text-sm font-bold text-ink">
                      {weekday}, {day.shortLabel}
                    </p>
                    <p className="font-mono-num text-[11px] text-ink-muted">
                      Hari ke-{day.dayNumber}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold text-ink-muted">
                      Daftar Kegiatan (1 baris = 1 kegiatan)
                    </label>
                    <textarea
                      rows={3}
                      value={draft.text}
                      onChange={(e) => updateDay({ text: e.target.value })}
                      placeholder="Contoh:&#10;Silaturahmi ke Ketua RT 02&#10;Pengajian rutin warga"
                      className="w-full rounded-xl border border-line bg-surface p-2.5 text-sm leading-relaxed"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-ink-muted">
                      Catatan / Lokasi Singkat (opsional)
                    </label>
                    <input
                      type="text"
                      value={draft.note}
                      onChange={(e) => updateDay({ note: e.target.value })}
                      placeholder="Contoh: Posko / Balai Dusun Cipende / Pagi & Sore"
                      className="h-9 w-full rounded-xl border border-line bg-surface px-3 text-xs"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </form>
    {agendaModal.modalElements}
    </>
  );
}
