"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarBlank,
  CheckCircle,
  MapPin,
  Printer,
  SquaresFour,
  Table,
  Target,
  User,
  X,
} from "@phosphor-icons/react";
import { DIVISIONS } from "@/lib/seed-data";
import type { ProgramKerja, ProkerStatus } from "@/types/kkn";

const STATUSES: ("Semua" | ProkerStatus)[] = [
  "Semua",
  "Pra-KKN",
  "Direncanakan",
  "Berjalan",
  "Selesai",
];

type DayRangeKey = "all" | "m1" | "m2" | "m3" | "m4";

const DAY_RANGES: { key: DayRangeKey; label: string; days: number[] }[] = [
  {
    key: "all",
    label: "Semua Hari (1–30)",
    days: Array.from({ length: 30 }, (_, i) => i + 1),
  },
  { key: "m1", label: "Minggu 1 (H1–H7)", days: [1, 2, 3, 4, 5, 6, 7] },
  { key: "m2", label: "Minggu 2 (H8–H14)", days: [8, 9, 10, 11, 12, 13, 14] },
  { key: "m3", label: "Minggu 3 (H15–H21)", days: [15, 16, 17, 18, 19, 20, 21] },
  {
    key: "m4",
    label: "Minggu 4 (H22–H30)",
    days: [22, 23, 24, 25, 26, 27, 28, 29, 30],
  },
];

function summarizeDays(days: number[], praKkn: boolean): string {
  const parts: string[] = [];
  if (praKkn) parts.push("Pra-KKN");
  if (days.length > 0) {
    const sorted = [...days].sort((a, b) => a - b);
    if (sorted.length === 30) {
      parts.push("Hari 1–30");
    } else if (sorted.length <= 5) {
      parts.push(`Hari ${sorted.join(", ")}`);
    } else {
      parts.push(`Hari ${sorted[0]}–${sorted[sorted.length - 1]} (${sorted.length} hari)`);
    }
  }
  return parts.join(" · ") || "Belum dijadwalkan";
}

export function ProkerCatalog({ items }: { items: ProgramKerja[] }) {
  const [view, setView] = useState<"matrix" | "cards">("matrix");
  const [dayRange, setDayRange] = useState<DayRangeKey>("all");
  const [statusFilter, setStatusFilter] = useState<"Semua" | ProkerStatus>("Semua");
  const [divisionFilter, setDivisionFilter] = useState<string>("Semua");
  const [activeItem, setActiveItem] = useState<ProgramKerja | null>(null);

  const visibleDays = useMemo(() => {
    return DAY_RANGES.find((r) => r.key === dayRange)?.days ?? DAY_RANGES[0].days;
  }, [dayRange]);

  const filtered = useMemo(() => {
    return items.filter((p) => {
      if (statusFilter !== "Semua" && p.status !== statusFilter) return false;
      if (divisionFilter !== "Semua" && p.division !== divisionFilter) return false;
      return true;
    });
  }, [items, statusFilter, divisionFilter]);

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-4 border-b border-line pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-line bg-surface p-1">
            <button
              type="button"
              onClick={() => setView("matrix")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                view === "matrix"
                  ? "bg-maroon text-paper"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Table size={15} />
              <span>Matriks Harian</span>
            </button>
            <button
              type="button"
              onClick={() => setView("cards")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                view === "cards"
                  ? "bg-maroon text-paper"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <SquaresFour size={15} />
              <span>Detail Program</span>
            </button>
          </div>

          <span className="hidden h-5 w-px bg-line sm:inline-block" />

          {STATUSES.map((st) => {
            const count =
              st === "Semua"
                ? items.length
                : items.filter((p) => p.status === st).length;
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`relative cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "text-paper"
                    : "border border-line bg-surface text-ink-muted hover:text-ink"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="proker-status-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 -z-10 rounded-full bg-maroon"
                  />
                ) : null}
                <span>
                  {st} ({count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Saring berdasarkan divisi"
            value={divisionFilter}
            onChange={(e) => setDivisionFilter(e.target.value)}
            className="h-9 rounded-full border border-line bg-surface px-3.5 text-xs font-medium text-ink focus:border-maroon focus:outline-none"
          >
            <option value="Semua">Semua Divisi</option>
            {DIVISIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:border-maroon hover:text-maroon"
          >
            <Printer size={15} />
            <span>Cetak Matriks</span>
          </button>
        </div>
      </div>

      {/* Day Range Zoom Bar for Daily Matrix */}
      {view === "matrix" ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-ink-muted">
              Rentang Hari:
            </span>
            {DAY_RANGES.map((r) => {
              const active = dayRange === r.key;
              return (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setDayRange(r.key)}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-maroon bg-maroon-tint text-maroon"
                      : "border-line bg-surface text-ink-muted hover:text-ink"
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-ink-muted">
            Geser tabel ke kanan untuk melihat seluruh hari
          </span>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface/90 p-12 text-center">
          <p className="font-display text-xl font-semibold text-ink">
            Belum ada kegiatan pada filter ini
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            Daftar kegiatan &amp; jadwal harian dapat ditambahkan kapan saja
            melalui Portal Admin Pengurus.
          </p>
        </div>
      ) : view === "matrix" ? (
        /* DAILY MATRIX VIEW (Pra-KKN + Hari 1..30) */
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-2xs">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                {dayRange === "all" ? (
                  <tr className="border-b border-line bg-paper text-[11px] text-ink-muted">
                    <th
                      rowSpan={2}
                      className="sticky left-0 z-20 min-w-[240px] border-r border-line bg-paper px-4 py-3 font-semibold text-ink sm:min-w-[290px]"
                    >
                      Kegiatan, Divisi &amp; PJ
                    </th>
                    <th
                      rowSpan={2}
                      className="w-12 border-r border-line px-2 py-3 text-center font-semibold"
                    >
                      Pra
                    </th>
                    <th
                      colSpan={7}
                      className="border-r border-line px-2 py-2 text-center font-semibold text-maroon"
                    >
                      Minggu 1 (Hari 1–7)
                    </th>
                    <th
                      colSpan={7}
                      className="border-r border-line px-2 py-2 text-center font-semibold text-sage-deep"
                    >
                      Minggu 2 (Hari 8–14)
                    </th>
                    <th
                      colSpan={7}
                      className="border-r border-line px-2 py-2 text-center font-semibold text-maroon"
                    >
                      Minggu 3 (Hari 15–21)
                    </th>
                    <th
                      colSpan={9}
                      className="border-r border-line px-2 py-2 text-center font-semibold text-sage-deep"
                    >
                      Minggu 4 (Hari 22–30)
                    </th>
                    <th
                      rowSpan={2}
                      className="w-24 px-3 py-3 text-right font-semibold"
                    >
                      Progres
                    </th>
                  </tr>
                ) : null}

                <tr className="border-b border-line bg-paper/75 text-[11px] text-ink-muted">
                  {dayRange !== "all" ? (
                    <>
                      <th className="sticky left-0 z-20 min-w-[240px] border-r border-line bg-paper px-4 py-3 font-semibold text-ink sm:min-w-[290px]">
                        Kegiatan, Divisi &amp; PJ
                      </th>
                      <th className="w-12 border-r border-line px-2 py-3 text-center font-semibold">
                        Pra
                      </th>
                    </>
                  ) : null}

                  {visibleDays.map((day) => {
                    const isWeekEnd = day === 7 || day === 14 || day === 21 || day === 30;
                    return (
                      <th
                        key={day}
                        title={`Hari ke-${day}`}
                        className={`font-mono-num min-w-[30px] px-1 py-2 text-center font-medium ${
                          isWeekEnd ? "border-r border-line" : "border-r border-line/45"
                        }`}
                      >
                        {day}
                      </th>
                    );
                  })}

                  {dayRange !== "all" ? (
                    <th className="w-24 px-3 py-3 text-right font-semibold">
                      Progres
                    </th>
                  ) : null}
                </tr>
              </thead>

              <tbody className="divide-y divide-line">
                {filtered.map((item, idx) => {
                  const daySet = new Set(item.days ?? []);
                  const barColor =
                    item.status === "Selesai"
                      ? "bg-sage-deep"
                      : item.status === "Berjalan"
                      ? "bg-maroon"
                      : "bg-maroon/40";

                  return (
                    <tr
                      key={item.id}
                      onClick={() => setActiveItem(item)}
                      className="group cursor-pointer transition-colors hover:bg-paper/60"
                    >
                      <td className="sticky left-0 z-10 border-r border-line bg-surface px-4 py-3.5 align-top transition-colors group-hover:bg-paper">
                        <div className="flex items-start gap-2.5">
                          <span className="font-mono-num mt-0.5 text-[11px] text-ink-muted">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <p className="font-display text-sm font-semibold leading-snug text-ink">
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-ink-muted">
                              {item.division.replace(/^Divisi\s+/i, "")}
                              {item.pic ? ` · PJ: ${item.pic}` : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Pra-KKN Cell */}
                      <td className="border-r border-line px-1.5 py-3 text-center align-middle">
                        {item.praKkn ? (
                          <span
                            title={`${item.title} — Pra-KKN`}
                            className={`mx-auto block h-5 w-5 rounded-xs ${barColor}`}
                          />
                        ) : (
                          <span className="text-line-strong">&ndash;</span>
                        )}
                      </td>

                      {/* Day 1..30 Cells */}
                      {visibleDays.map((day) => {
                        const scheduled = daySet.has(day);
                        const isWeekEnd =
                          day === 7 || day === 14 || day === 21 || day === 30;
                        return (
                          <td
                            key={day}
                            className={`px-0.5 py-3 text-center align-middle ${
                              isWeekEnd
                                ? "border-r border-line"
                                : "border-r border-line/40"
                            }`}
                          >
                            {scheduled ? (
                              <span
                                title={`${item.title} — Hari ke-${day}`}
                                className={`mx-auto block h-5 w-5 rounded-xs ${barColor}`}
                              />
                            ) : null}
                          </td>
                        );
                      })}

                      <td className="px-3 py-3 text-right align-middle">
                        <p
                          className={`text-[11px] font-semibold ${
                            item.status === "Selesai"
                              ? "text-sage-deep"
                              : item.status === "Berjalan"
                              ? "text-maroon"
                              : "text-ink-muted"
                          }`}
                        >
                          {item.status}
                        </p>
                        <p className="font-mono-num text-[11px] text-ink-muted">
                          {item.progress}%
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-ink-muted">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded-xs bg-maroon/40" />
                Direncanakan / Pra-KKN
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded-xs bg-maroon" />
                Sedang Berjalan
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded-xs bg-sage-deep" />
                Selesai
              </span>
            </div>
            <span>Klik salah satu baris kegiatan untuk melihat rincian lengkap.</span>
          </div>
        </div>
      ) : (
        /* DETAIL CARDS VIEW */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-line bg-surface/95 p-6 backdrop-blur-xs sm:p-7"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-semibold ${
                        item.status === "Selesai"
                          ? "text-sage-deep"
                          : item.status === "Berjalan"
                          ? "text-maroon"
                          : "text-ink-muted"
                      }`}
                    >
                      {item.status}
                    </span>
                    <span className="text-line-strong">/</span>
                    <span className="text-ink-muted">{item.category}</span>
                  </div>
                  <span className="text-ink-muted">{item.division}</span>
                </div>

                <h2 className="mt-3 font-display text-2xl font-semibold text-ink">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {item.summary}
                </p>

                <dl className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-line bg-paper/60 p-3.5 text-xs sm:grid-cols-2">
                  {item.pic ? (
                    <div>
                      <dt className="text-ink-muted">Penanggung Jawab</dt>
                      <dd className="mt-0.5 font-medium text-ink">{item.pic}</dd>
                    </div>
                  ) : null}
                  {item.targetAudience ? (
                    <div>
                      <dt className="text-ink-muted">Sasaran</dt>
                      <dd className="mt-0.5 font-medium text-ink">
                        {item.targetAudience}
                      </dd>
                    </div>
                  ) : null}
                  {item.output ? (
                    <div className="sm:col-span-2">
                      <dt className="text-ink-muted">Target Luaran</dt>
                      <dd className="mt-0.5 font-medium text-sage-deep">
                        {item.output}
                      </dd>
                    </div>
                  ) : null}
                </dl>

                {item.objectives.length > 0 ? (
                  <ul className="mt-4 space-y-2 border-t border-line pt-4 text-sm text-ink">
                    {item.objectives.map((obj, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle
                          size={16}
                          weight="fill"
                          className="mt-0.5 shrink-0 text-sage"
                        />
                        <span className="text-ink-muted">{obj}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="mt-6 space-y-3 border-t border-line pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={14} />
                    {item.targetLocation}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarBlank size={14} />
                    {summarizeDays(item.days ?? [], Boolean(item.praKkn))}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-paper-deep">
                    <div
                      className="h-full rounded-full bg-maroon transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(0, item.progress))}%`,
                      }}
                    />
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-ink">
                    {item.progress}%
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Row Detail Modal */}
      <AnimatePresence>
        {activeItem ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="proker-detail-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 p-4 backdrop-blur-xs"
            onClick={() => setActiveItem(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-line bg-surface p-6 sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-maroon">
                    {activeItem.status} &mdash; {activeItem.category} &mdash;{" "}
                    {activeItem.division}
                  </p>
                  <h3
                    id="proker-detail-title"
                    className="mt-1 font-display text-2xl font-semibold text-ink"
                  >
                    {activeItem.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveItem(null)}
                  aria-label="Tutup detail kegiatan"
                  className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line text-ink hover:bg-paper"
                >
                  <X size={18} />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                {activeItem.summary}
              </p>

              <dl className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-line bg-paper/60 p-4 text-xs sm:grid-cols-2">
                <div className="flex items-start gap-2">
                  <User size={15} className="mt-0.5 text-maroon" />
                  <div>
                    <dt className="text-ink-muted">Penanggung Jawab (PJ)</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {activeItem.pic || activeItem.division}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Target size={15} className="mt-0.5 text-sage-deep" />
                  <div>
                    <dt className="text-ink-muted">Sasaran</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {activeItem.targetAudience || "Masyarakat Desa Muncang"}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin size={15} className="mt-0.5 text-maroon" />
                  <div>
                    <dt className="text-ink-muted">Lokasi</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {activeItem.targetLocation}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CalendarBlank size={15} className="mt-0.5 text-sage-deep" />
                  <div>
                    <dt className="text-ink-muted">Jadwal Harian</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {summarizeDays(
                        activeItem.days ?? [],
                        Boolean(activeItem.praKkn)
                      )}
                    </dd>
                  </div>
                </div>
              </dl>

              {activeItem.output ? (
                <div className="mt-4 rounded-xl border border-line bg-surface p-3.5 text-xs">
                  <span className="font-semibold text-sage-deep">
                    Target Luaran:{" "}
                  </span>
                  <span className="text-ink">{activeItem.output}</span>
                </div>
              ) : null}

              {activeItem.objectives.length > 0 ? (
                <div className="mt-5">
                  <p className="text-xs font-semibold text-ink">
                    Rincian Target Capaian
                  </p>
                  <ul className="mt-2 space-y-2 text-sm text-ink-muted">
                    {activeItem.objectives.map((o, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle
                          size={16}
                          weight="fill"
                          className="mt-0.5 shrink-0 text-sage"
                        />
                        <span>{o}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="mt-6 flex items-center gap-3 border-t border-line pt-4">
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-paper-deep">
                  <div
                    className="h-full rounded-full bg-maroon"
                    style={{ width: `${activeItem.progress}%` }}
                  />
                </div>
                <span className="font-mono-num text-xs font-semibold text-ink">
                  {activeItem.progress}%
                </span>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
