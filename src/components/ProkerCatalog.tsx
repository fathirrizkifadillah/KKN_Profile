"use client";

import { Fragment, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarBlank,
  CalendarCheck,
  CheckCircle,
  MapPin,
  Printer,
  SquaresFour,
  Table,
  Target,
  User,
  X,
} from "@phosphor-icons/react";
import { DailyAgendaBoard } from "@/components/DailyAgendaBoard";
import { LocationLink } from "@/components/LocationLink";
import { parseLocation } from "@/lib/location";
import {
  normalizeProkerStatus,
  PROGRAM_TIERS,
  PROKER_STATUS_OPTIONS,
  resolveProgramTier,
} from "@/lib/proker-format";
import { buildKknCalendar, type KknCalendarDay } from "@/lib/schedule";
import type {
  DailyAgendaEntry,
  ProgramKerja,
  ProgramTier,
  ProkerStatus,
} from "@/types/kkn";

const TIER_FILTERS: ("Semua" | ProgramTier)[] = ["Semua", ...PROGRAM_TIERS];

function statusTone(rawStatus: string): { bar: string; text: string } {
  const s = normalizeProkerStatus(rawStatus);
  if (s === "Selesai") {
    return { bar: "bg-sage-deep", text: "text-sage-deep" };
  }
  if (s === "Sedang Berjalan") {
    return { bar: "bg-maroon", text: "text-maroon" };
  }
  if (s === "Gagal / Tidak Jadi") {
    return { bar: "bg-red-700/65", text: "text-red-700" };
  }
  return { bar: "bg-maroon/40", text: "text-ink-muted" };
}

function summarizeDates(
  dayNumbers: number[],
  praKkn: boolean,
  allDays: KknCalendarDay[]
): string {
  const dayMap = new Map(allDays.map((d) => [d.dayNumber, d]));
  const parts: string[] = [];
  if (praKkn) parts.push("Pra-KKN");

  const valid = [...dayNumbers]
    .filter((n) => dayMap.has(n))
    .sort((a, b) => a - b);

  if (valid.length > 0) {
    const first = dayMap.get(valid[0])!;
    const last = dayMap.get(valid[valid.length - 1])!;
    if (valid.length === allDays.length) {
      parts.push(`${first.shortLabel} – ${last.shortLabel}`);
    } else if (valid.length <= 3) {
      parts.push(valid.map((n) => dayMap.get(n)!.shortLabel).join(", "));
    } else {
      parts.push(
        `${first.shortLabel} – ${last.shortLabel} (${valid.length} hari)`
      );
    }
  }
  return parts.join(" · ") || "Belum dijadwalkan";
}

export function ProkerCatalog({
  items,
  dailyAgenda,
  startDate,
  endDate,
}: {
  items: ProgramKerja[];
  dailyAgenda?: DailyAgendaEntry[];
  startDate?: string;
  endDate?: string;
}) {
  const calendar = useMemo(
    () => buildKknCalendar(startDate, endDate),
    [startDate, endDate]
  );

  const [view, setView] = useState<"matrix" | "cards" | "agenda">("matrix");
  const [weekFilter, setWeekFilter] = useState<"all" | number>("all");
  const [tierFilter, setTierFilter] = useState<"Semua" | ProgramTier>("Semua");
  const [statusFilter, setStatusFilter] = useState<"Semua" | ProkerStatus>("Semua");
  const [pjFilter, setPjFilter] = useState<string>("Semua");
  const [activeItem, setActiveItem] = useState<ProgramKerja | null>(null);

  const pjOptions = useMemo(() => {
    const set = new Set<string>();
    for (const p of items) {
      const label = (p.pic || p.division || "").trim();
      if (label) set.add(label);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
  }, [items]);

  const visibleDays = useMemo(() => {
    if (weekFilter === "all") return calendar.days;
    return (
      calendar.weeks.find((w) => w.weekNumber === weekFilter)?.days ??
      calendar.days
    );
  }, [calendar, weekFilter]);

  const weekEndDaySet = useMemo(() => {
    return new Set(
      calendar.weeks.map((w) => w.days[w.days.length - 1]?.dayNumber)
    );
  }, [calendar.weeks]);

  const filtered = useMemo(() => {
    return items.filter((p) => {
      if (tierFilter !== "Semua" && resolveProgramTier(p.category) !== tierFilter) {
        return false;
      }
      if (
        statusFilter !== "Semua" &&
        normalizeProkerStatus(p.status) !== statusFilter
      ) {
        return false;
      }
      if (
        pjFilter !== "Semua" &&
        (p.pic || p.division || "").trim() !== pjFilter
      ) {
        return false;
      }
      return true;
    });
  }, [items, tierFilter, statusFilter, pjFilter]);

  const groupedByTier = useMemo(() => {
    const tiersToShow = tierFilter === "Semua" ? PROGRAM_TIERS : [tierFilter];
    return tiersToShow
      .map((tier) => ({
        tier,
        items: filtered.filter((p) => resolveProgramTier(p.category) === tier),
      }))
      .filter((group) => group.items.length > 0);
  }, [filtered, tierFilter]);

  const praKknItems = useMemo(() => {
    return filtered.filter(
      (p) => p.praKkn || normalizeProkerStatus(p.status) === "Pra-KKN"
    );
  }, [filtered]);

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-4 border-b border-line pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="no-scrollbar -mx-4 flex max-w-[calc(100vw-2rem)] overflow-x-auto px-4 sm:mx-0 sm:max-w-none sm:overflow-visible sm:px-0">
            <div className="inline-flex w-fit shrink-0 rounded-full border border-line bg-surface p-1">
              <button
                type="button"
                onClick={() => setView("matrix")}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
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
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  view === "cards"
                    ? "bg-maroon text-paper"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <SquaresFour size={15} />
                <span>Detail Program</span>
              </button>
              <button
                type="button"
                onClick={() => setView("agenda")}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  view === "agenda"
                    ? "bg-maroon text-paper"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <CalendarCheck size={15} />
                <span>Agenda Harian</span>
              </button>
            </div>
          </div>

          {view !== "agenda" ? (
            <>
              <span className="hidden h-5 w-px bg-line sm:inline-block" />

              <div className="no-scrollbar -mx-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                {TIER_FILTERS.map((tr) => {
                  const count =
                    tr === "Semua"
                      ? items.length
                      : items.filter((p) => resolveProgramTier(p.category) === tr)
                          .length;
                  const active = tierFilter === tr;
                  const shortLabel =
                    tr === "Semua"
                      ? "Semua"
                      : tr.replace(/^Program\s+/i, "");
                  return (
                    <button
                      key={tr}
                      type="button"
                      onClick={() => setTierFilter(tr)}
                      className={`relative shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "text-paper"
                          : "border border-line bg-surface text-ink-muted hover:text-ink"
                      }`}
                    >
                      {active ? (
                        <motion.span
                          layoutId="proker-tier-pill"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 30,
                          }}
                          className="absolute inset-0 -z-10 rounded-full bg-maroon"
                        />
                      ) : null}
                      <span>
                        {shortLabel} ({count})
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {view !== "agenda" ? (
            <>
              <select
                aria-label="Saring berdasarkan status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "Semua" | ProkerStatus)
                }
                className="h-9 rounded-full border border-line bg-surface px-3.5 py-0 text-xs font-medium leading-9 text-ink focus:border-maroon focus:outline-none"
              >
                <option value="Semua">Semua Status</option>
                {PROKER_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              {pjOptions.length > 0 ? (
                <select
                  aria-label="Saring berdasarkan penanggung jawab"
                  value={pjFilter}
                  onChange={(e) => setPjFilter(e.target.value)}
                  className="h-9 max-w-[200px] rounded-full border border-line bg-surface px-3.5 py-0 text-xs font-medium leading-9 text-ink focus:border-maroon focus:outline-none"
                >
                  <option value="Semua">Semua PJ</option>
                  {pjOptions.map((pj) => (
                    <option key={pj} value={pj}>
                      {pj}
                    </option>
                  ))}
                </select>
              ) : null}
            </>
          ) : null}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:border-maroon hover:text-maroon"
          >
            <Printer size={15} />
            <span>{view === "agenda" ? "Cetak Agenda" : "Cetak Matriks"}</span>
          </button>
        </div>
      </div>

      {/* Dynamic Calendar Range Switcher */}
      {view === "matrix" ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-ink-muted">
              Rentang Tanggal:
            </span>
            <button
              type="button"
              onClick={() => setWeekFilter("all")}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                weekFilter === "all"
                  ? "border-maroon bg-maroon-tint text-maroon"
                  : "border-line bg-surface text-ink-muted hover:text-ink"
              }`}
            >
              Semua ({calendar.rangeLabel})
            </button>
            {calendar.weeks.map((wk) => {
              const active = weekFilter === wk.weekNumber;
              return (
                <button
                  key={wk.weekNumber}
                  type="button"
                  onClick={() => setWeekFilter(wk.weekNumber)}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-maroon bg-maroon-tint text-maroon"
                      : "border-line bg-surface text-ink-muted hover:text-ink"
                  }`}
                >
                  {wk.label} ({wk.shortRange})
                </button>
              );
            })}
          </div>
          <span className="text-xs text-ink-muted">
            Geser tabel ke kanan untuk melihat seluruh tanggal
          </span>
        </div>
      ) : null}

      {view === "agenda" ? (
        <DailyAgendaBoard
          dailyAgenda={dailyAgenda}
          startDate={startDate}
          endDate={endDate}
        />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface/90 p-12 text-center">
          <p className="font-display text-xl font-semibold text-ink">
            {items.length === 0
              ? "Belum ada agenda program kerja"
              : "Belum ada kegiatan pada filter ini"}
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            Daftar kegiatan &amp; jadwal harian dapat ditambahkan kapan saja
            melalui Portal Admin Pengurus.
          </p>
        </div>
      ) : view === "matrix" ? (
        /* DYNAMIC CALENDAR DAILY MATRIX + AGENDA PRA-KKN */
        <div className="space-y-6">
          {praKknItems.length > 0 ? (
            <div className="rounded-2xl border border-line bg-surface/95 p-5 backdrop-blur-xs sm:p-6">
              <div className="flex flex-col gap-1 border-b border-line pb-3 sm:flex-row sm:items-baseline sm:justify-between">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Agenda Pra-KKN (Sebelum {calendar.days[0]?.shortLabel ?? "5 Des"})
                </h2>
                <span className="text-xs text-ink-muted">
                  {praKknItems.length} kegiatan persiapan tercatat
                </span>
              </div>
              <div className="mt-3 divide-y divide-line">
                {praKknItems.map((item) => (
                  <button
                    key={`pra-${item.id}`}
                    type="button"
                    onClick={() => setActiveItem(item)}
                    className="grid w-full cursor-pointer grid-cols-1 gap-1.5 py-3 text-left transition-colors hover:bg-paper/60 sm:grid-cols-12 sm:items-center sm:gap-4"
                  >
                    <span className="font-mono-num text-xs font-medium text-maroon sm:col-span-3">
                      {item.schedule || "Tahap Pra-KKN"}
                    </span>
                    <div className="sm:col-span-6">
                      <p className="font-medium text-ink">{item.title}</p>
                      <p className="text-xs text-ink-muted">
                        {item.division.replace(/^Divisi\s+/i, "")}
                        {item.pic ? ` · PJ: ${item.pic}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-xs sm:col-span-3 sm:justify-end sm:gap-3">
                      <span className="text-ink-muted">
                        {parseLocation(item.targetLocation).label || "Lokasi fleksibel"}
                      </span>
                      <span className="font-semibold text-sage-deep">
                        {item.status}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-2xs">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                {weekFilter === "all" ? (
                  <tr className="border-b border-line bg-paper text-[11px] text-ink-muted">
                    <th
                      rowSpan={2}
                      className="sticky left-0 z-20 w-[144px] min-w-[144px] max-w-[156px] border-r border-line bg-paper px-2.5 py-2.5 font-semibold text-ink sm:w-auto sm:min-w-[260px] sm:max-w-none sm:px-4 sm:py-3"
                    >
                      Kegiatan, Divisi &amp; PJ
                    </th>
                    <th
                      rowSpan={2}
                      className="w-10 border-r border-line px-1 py-2.5 text-center font-semibold sm:w-12 sm:px-2 sm:py-3"
                    >
                      Pra
                    </th>
                    {calendar.weeks.map((wk, wIdx) => (
                      <th
                        key={wk.weekNumber}
                        colSpan={wk.days.length}
                        className={`border-r border-line px-2.5 py-2 text-left font-semibold sm:text-center ${
                          wIdx % 2 === 0 ? "text-maroon" : "text-sage-deep"
                        }`}
                      >
                        {wk.label} ({wk.shortRange})
                      </th>
                    ))}
                    <th
                      rowSpan={2}
                      className="w-20 px-2.5 py-2.5 text-right font-semibold sm:w-24 sm:px-3 sm:py-3"
                    >
                      Progres
                    </th>
                  </tr>
                ) : null}

                <tr className="border-b border-line bg-paper/75 text-[11px] text-ink-muted">
                  {weekFilter !== "all" ? (
                    <>
                      <th className="sticky left-0 z-20 w-[144px] min-w-[144px] max-w-[156px] border-r border-line bg-paper px-2.5 py-2.5 font-semibold text-ink sm:w-auto sm:min-w-[260px] sm:max-w-none sm:px-4 sm:py-3">
                        Kegiatan, Divisi &amp; PJ
                      </th>
                      <th className="w-10 border-r border-line px-1 py-2.5 text-center font-semibold sm:w-12 sm:px-2 sm:py-3">
                        Pra
                      </th>
                    </>
                  ) : null}

                  {visibleDays.map((day) => {
                    const isWeekEnd = weekEndDaySet.has(day.dayNumber);
                    const isWeekendDay =
                      day.shortWeekday === "Min" || day.shortWeekday === "Sab";
                    return (
                      <th
                        key={day.dayNumber}
                        title={`Hari ke-${day.dayNumber} — ${day.shortWeekday}, ${day.shortLabel}`}
                        className={`min-w-[34px] px-1 py-2 text-center font-medium ${
                          isWeekEnd
                            ? "border-r border-line"
                            : "border-r border-line/45"
                        } ${isWeekendDay ? "bg-maroon-tint/35" : ""}`}
                      >
                        <span className="font-mono-num block text-[11px] font-semibold text-ink">
                          {day.dayOfMonth}
                        </span>
                        <span className="block text-[9px] text-ink-muted">
                          {day.shortWeekday}
                        </span>
                      </th>
                    );
                  })}

                  {weekFilter !== "all" ? (
                    <th className="w-24 px-3 py-3 text-right font-semibold">
                      Progres
                    </th>
                  ) : null}
                </tr>
              </thead>

              <tbody className="divide-y divide-line">
                {groupedByTier.map((group) => (
                  <Fragment key={group.tier}>
                    <tr className="bg-paper/90">
                      <td
                        colSpan={visibleDays.length + 3}
                        className="sticky left-0 z-10 px-3 py-2 text-[11px] font-semibold tracking-wide text-maroon sm:px-4"
                      >
                        {group.tier}{" "}
                        <span className="font-normal text-ink-muted">
                          &middot; {group.items.length} kegiatan
                        </span>
                      </td>
                    </tr>
                    {group.items.map((item, idx) => {
                      const daySet = new Set(item.days ?? []);
                      const statusLabel = normalizeProkerStatus(item.status);
                      const tone = statusTone(item.status);

                      return (
                        <tr
                          key={item.id}
                          onClick={() => setActiveItem(item)}
                          className="group cursor-pointer transition-colors hover:bg-paper/60"
                        >
                          <td className="sticky left-0 z-10 w-[144px] min-w-[144px] max-w-[156px] border-r border-line bg-surface px-2.5 py-2.5 align-top transition-colors group-hover:bg-paper sm:w-auto sm:min-w-[260px] sm:max-w-none sm:px-4 sm:py-3.5">
                            <div className="flex items-start gap-1.5 sm:gap-2.5">
                              <span className="font-mono-num mt-0.5 hidden text-[11px] text-ink-muted sm:inline">
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                              <div className="min-w-0">
                                <p className="font-display text-xs font-semibold leading-snug text-ink sm:text-sm">
                                  {item.title}
                                </p>
                                <p className="mt-0.5 line-clamp-2 text-[10px] text-ink-muted sm:line-clamp-none sm:text-[11px]">
                                  PJ: {item.pic || item.division || "Belum ditentukan"}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Pra-KKN Cell */}
                          <td className="border-r border-line px-1.5 py-3 text-center align-middle">
                            {item.praKkn ? (
                              <span
                                title={`${item.title} — Pra-KKN`}
                                className={`mx-auto block h-5 w-5 rounded-xs ${tone.bar}`}
                              />
                            ) : (
                              <span className="text-line-strong">&ndash;</span>
                            )}
                          </td>

                          {/* Calendar Day Cells */}
                          {visibleDays.map((day) => {
                            const scheduled = daySet.has(day.dayNumber);
                            const isWeekEnd = weekEndDaySet.has(day.dayNumber);
                            const isWeekendDay =
                              day.shortWeekday === "Min" ||
                              day.shortWeekday === "Sab";
                            return (
                              <td
                                key={day.dayNumber}
                                className={`px-0.5 py-3 text-center align-middle ${
                                  isWeekEnd
                                    ? "border-r border-line"
                                    : "border-r border-line/40"
                                } ${isWeekendDay ? "bg-maroon-tint/20" : ""}`}
                              >
                                {scheduled ? (
                                  <span
                                    title={`${item.title} — ${day.shortWeekday}, ${day.shortLabel} (Hari ke-${day.dayNumber})`}
                                    className={`mx-auto block h-5 w-5 rounded-xs ${tone.bar}`}
                                  />
                                ) : null}
                              </td>
                            );
                          })}

                          <td className="px-3 py-3 text-right align-middle">
                            <p className={`text-[11px] font-semibold ${tone.text}`}>
                              {statusLabel}
                            </p>
                            <p className="font-mono-num text-[11px] text-ink-muted">
                              {item.progress}%
                            </p>
                          </td>
                        </tr>
                      );
                    })}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-ink-muted">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded-xs bg-maroon/40" />
                Belum Berjalan / Pra-KKN
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded-xs bg-maroon" />
                Sedang Berjalan
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded-xs bg-sage-deep" />
                Selesai
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded-xs bg-red-700/65" />
                Gagal / Tidak Jadi
              </span>
            </div>
            <span>Klik salah satu baris kegiatan untuk melihat rincian lengkap.</span>
          </div>
        </div>
      ) : (
        /* DETAIL CARDS VIEW GROUPED BY 50% / 40% / 10% TIER */
        <div className="space-y-8">
          {groupedByTier.map((group) => (
            <section key={group.tier} className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-line pb-2.5">
                <h2 className="font-display text-xl font-semibold text-maroon">
                  {group.tier}
                </h2>
                <span className="text-xs text-ink-muted">
                  {group.items.length} kegiatan
                </span>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {group.items.map((item) => {
                  const statusLabel = normalizeProkerStatus(item.status);
                  const tone = statusTone(item.status);
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between rounded-2xl border border-line bg-surface/95 p-6 backdrop-blur-xs sm:p-7"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-xs">
                          <div className="flex items-center gap-2">
                            <span className={`font-semibold ${tone.text}`}>
                              {statusLabel}
                            </span>
                            <span className="text-line-strong">/</span>
                            <span className="text-ink-muted">
                              {resolveProgramTier(item.category)}
                            </span>
                          </div>
                          <span className="text-ink-muted">
                            PJ: {item.pic || item.division || "-"}
                          </span>
                        </div>

                        <h3 className="mt-3 font-display text-2xl font-semibold text-ink">
                          {item.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                          {item.summary}
                        </p>

                        <dl className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-line bg-paper/60 p-3.5 text-xs sm:grid-cols-2">
                          {item.pic || item.division ? (
                            <div>
                              <dt className="text-ink-muted">Penanggung Jawab</dt>
                              <dd className="mt-0.5 font-medium text-ink">
                                {item.pic || item.division}
                              </dd>
                            </div>
                          ) : null}
                          {item.targetAudience ? (
                            <div>
                              <dt className="text-ink-muted">Peserta / Sasaran</dt>
                              <dd className="mt-0.5 font-medium text-ink">
                                {item.targetAudience}
                              </dd>
                            </div>
                          ) : null}
                          {item.output ? (
                            <div className="sm:col-span-2">
                              <dt className="text-ink-muted">
                                Target Luaran / Keterangan
                              </dt>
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
                          <LocationLink rawLocation={item.targetLocation} />
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarBlank size={14} />
                            {item.schedule ||
                              summarizeDates(
                                item.days ?? [],
                                Boolean(item.praKkn),
                                calendar.days
                              )}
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
                  );
                })}
              </div>
            </section>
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
                    {normalizeProkerStatus(activeItem.status)} &mdash;{" "}
                    {resolveProgramTier(activeItem.category)}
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
                      <LocationLink
                        rawLocation={activeItem.targetLocation}
                        showIcon={false}
                      />
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CalendarBlank size={15} className="mt-0.5 text-sage-deep" />
                  <div>
                    <dt className="text-ink-muted">Jadwal Pelaksanaan</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {summarizeDates(
                        activeItem.days ?? [],
                        Boolean(activeItem.praKkn),
                        calendar.days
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
