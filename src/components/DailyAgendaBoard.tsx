"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarBlank, MapPin } from "@phosphor-icons/react";
import {
  formatWeekRangeFullId,
  getFullWeekdayId,
  getTodayIsoLocal,
  resolveDailyAgenda,
} from "@/lib/daily-agenda";
import { buildKknCalendar } from "@/lib/schedule";
import type { DailyAgendaEntry, DailyAgendaTag } from "@/types/kkn";

function tagStyle(tag?: DailyAgendaTag): { dot: string; pill: string } {
  switch (tag) {
    case "Warga & Sosial":
      return {
        dot: "bg-sage-deep",
        pill: "border-sage/30 bg-sage-tint/80 text-sage-deep",
      };
    case "Proker":
      return {
        dot: "bg-maroon",
        pill: "border-maroon/25 bg-maroon-tint/80 text-maroon",
      };
    case "Keagamaan":
      return {
        dot: "bg-amber-700",
        pill: "border-amber-700/25 bg-amber-50 text-amber-900",
      };
    case "Pendidikan":
      return {
        dot: "bg-sky-700",
        pill: "border-sky-700/25 bg-sky-50 text-sky-900",
      };
    case "Internal":
    default:
      return {
        dot: "bg-ink-muted",
        pill: "border-line-strong bg-paper text-ink-muted",
      };
  }
}

export function DailyAgendaBoard({
  dailyAgenda,
  startDate,
  endDate,
}: {
  dailyAgenda?: DailyAgendaEntry[];
  startDate?: string;
  endDate?: string;
}) {
  const calendar = useMemo(
    () => buildKknCalendar(startDate, endDate),
    [startDate, endDate]
  );
  const entries = useMemo(() => resolveDailyAgenda(dailyAgenda), [dailyAgenda]);
  const byDate = useMemo(
    () => new Map(entries.map((entry) => [entry.date, entry])),
    [entries]
  );

  const [weekFilter, setWeekFilter] = useState<"all" | number>("all");
  const [todayIso, setTodayIso] = useState<string>("");

  useEffect(() => {
    setTodayIso(getTodayIsoLocal());
  }, []);

  const visibleWeeks = useMemo(() => {
    if (weekFilter === "all") return calendar.weeks;
    return calendar.weeks.filter((w) => w.weekNumber === weekFilter);
  }, [calendar.weeks, weekFilter]);

  const scheduledDayCount = useMemo(() => {
    return calendar.days.filter((d) => {
      const e = byDate.get(d.isoDate);
      return e && e.activities.length > 0;
    }).length;
  }, [calendar.days, byDate]);

  return (
    <div className="space-y-6">
      {/* Editorial Header Strip */}
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-sage-deep">
            <CalendarBlank size={15} weight="bold" />
            <span>Acuan Kegiatan Harian Non-Formal · {calendar.rangeLabel}</span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
            Tabel Kegiatan Kelompok
          </h2>
          <p className="max-w-[65ch] text-sm leading-relaxed text-ink-muted">
            Jadwal keseharian kelompok di luar format formal LPPM — mulai dari
            pemberangkatan, survei dusun, Posyandu, silaturahmi warga, hingga
            pengajian rutin.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
          <div className="inline-flex items-baseline gap-1.5 rounded-xl border border-line bg-paper px-3.5 py-2">
            <span className="font-mono-num text-xl font-bold text-maroon">
              {scheduledDayCount}
            </span>
            <span className="text-xs text-ink-muted">
              / {calendar.days.length} hari terjadwal
            </span>
          </div>
        </div>
      </div>

      {/* Week Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          <button
            type="button"
            onClick={() => setWeekFilter("all")}
            className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              weekFilter === "all"
                ? "border-maroon bg-maroon text-paper"
                : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink"
            }`}
          >
            Semua Minggu ({calendar.weeks.length})
          </button>
          {calendar.weeks.map((wk) => {
            const filled = wk.days.filter(
              (d) => (byDate.get(d.isoDate)?.activities.length ?? 0) > 0
            ).length;
            return (
              <button
                key={wk.weekNumber}
                type="button"
                onClick={() => setWeekFilter(wk.weekNumber)}
                className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  weekFilter === wk.weekNumber
                    ? "border-maroon bg-maroon text-paper"
                    : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink"
                }`}
              >
                Minggu Ke-{wk.weekNumber}
                <span className="ml-1.5 opacity-75">
                  ({wk.shortRange} · {filled}/{wk.days.length})
                </span>
              </button>
            );
          })}
        </div>

        {/* Subtle Tag Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-muted">
          {(
            [
              "Warga & Sosial",
              "Proker",
              "Keagamaan",
              "Pendidikan",
              "Internal",
            ] as DailyAgendaTag[]
          ).map((tag) => (
            <span key={tag} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${tagStyle(tag).dot}`}
              />
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Weekly Calendar Boards */}
      <div className="space-y-6">
        {visibleWeeks.map((wk) => {
          const first = wk.days[0];
          const last = wk.days[wk.days.length - 1];
          const fullRange =
            first && last
              ? formatWeekRangeFullId(first.isoDate, last.isoDate)
              : wk.shortRange;
          const filledCount = wk.days.filter(
            (d) => (byDate.get(d.isoDate)?.activities.length ?? 0) > 0
          ).length;

          return (
            <section
              key={wk.weekNumber}
              className="overflow-hidden rounded-2xl border border-line bg-surface"
            >
              {/* Week Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper/80 px-5 py-3.5">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h3 className="font-display text-xl font-semibold text-maroon">
                    Minggu Ke-{wk.weekNumber}
                  </h3>
                  <span className="text-xs font-medium text-ink-muted">
                    {fullRange}
                  </span>
                </div>
                <span className="font-mono-num rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                  {filledCount}/{wk.days.length} hari terisi
                </span>
              </div>

              {/* Desktop 7-Day (or 6-Day) Editorial Grid */}
              <div
                className={`hidden divide-x divide-line lg:grid ${
                  wk.days.length === 6 ? "lg:grid-cols-6" : "lg:grid-cols-7"
                }`}
              >
                {wk.days.map((day) => {
                  const entry = byDate.get(day.isoDate);
                  const hasItems = Boolean(entry && entry.activities.length > 0);
                  const isToday = todayIso === day.isoDate;
                  const weekdayName = getFullWeekdayId(day.isoDate);
                  const style = tagStyle(entry?.tag);

                  return (
                    <div
                      key={day.isoDate}
                      className={`flex min-h-[168px] flex-col justify-between p-4 transition-colors ${
                        isToday
                          ? "bg-maroon-tint/45 ring-1 ring-inset ring-maroon/30"
                          : hasItems
                            ? "bg-surface"
                            : "bg-paper/35"
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-1 border-b border-line/80 pb-2.5">
                          <div>
                            <p
                              className={`text-xs font-semibold ${
                                isToday ? "text-maroon" : "text-ink"
                              }`}
                            >
                              {weekdayName}
                            </p>
                            <p className="font-mono-num mt-0.5 text-[11px] text-ink-muted">
                              {day.shortLabel} · H-{day.dayNumber}
                            </p>
                          </div>
                          {isToday ? (
                            <span className="rounded-full bg-maroon px-2 py-0.5 text-[10px] font-semibold text-paper">
                              Hari ini
                            </span>
                          ) : null}
                        </div>

                        {hasItems ? (
                          <ul className="mt-3 space-y-2">
                            {entry!.activities.map((act, idx) => (
                              <li
                                key={idx}
                                className="flex items-start gap-2 text-[13px] leading-snug text-ink"
                              >
                                <span
                                  aria-hidden="true"
                                  className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`}
                                />
                                <span>{act}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-4 text-xs italic text-ink-muted/65">
                            Belum dijadwalkan
                          </p>
                        )}
                      </div>

                      {hasItems && (entry?.tag || entry?.note) ? (
                        <div className="mt-4 space-y-1.5 border-t border-line/60 pt-2.5">
                          {entry?.note ? (
                            <p className="flex items-center gap-1 text-[11px] text-ink-muted">
                              <MapPin size={11} className="shrink-0" />
                              <span className="truncate">{entry.note}</span>
                            </p>
                          ) : null}
                          {entry?.tag ? (
                            <span
                              className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${style.pill}`}
                            >
                              {entry.tag}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {/* Mobile Vertical Card Stack (Zero horizontal table cramping) */}
              <div className="divide-y divide-line lg:hidden">
                {wk.days.map((day) => {
                  const entry = byDate.get(day.isoDate);
                  const hasItems = Boolean(entry && entry.activities.length > 0);
                  const isToday = todayIso === day.isoDate;
                  const weekdayName = getFullWeekdayId(day.isoDate);
                  const style = tagStyle(entry?.tag);

                  return (
                    <div
                      key={day.isoDate}
                      className={`flex gap-3.5 px-4 py-3.5 ${
                        isToday
                          ? "bg-maroon-tint/45"
                          : hasItems
                            ? "bg-surface"
                            : "bg-paper/30"
                      }`}
                    >
                      <div className="w-16 shrink-0">
                        <p
                          className={`text-xs font-bold ${
                            isToday ? "text-maroon" : "text-ink"
                          }`}
                        >
                          {weekdayName}
                        </p>
                        <p className="font-mono-num text-[11px] text-ink-muted">
                          {day.shortLabel}
                        </p>
                        <p className="font-mono-num text-[10px] text-ink-muted/80">
                          Hari ke-{day.dayNumber}
                        </p>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {isToday ? (
                            <span className="rounded-full bg-maroon px-2 py-0.5 text-[10px] font-semibold text-paper">
                              Hari ini
                            </span>
                          ) : null}
                          {hasItems && entry?.tag ? (
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${style.pill}`}
                            >
                              {entry.tag}
                            </span>
                          ) : null}
                        </div>

                        {hasItems ? (
                          <ul className="mt-1.5 space-y-1">
                            {entry!.activities.map((act, idx) => (
                              <li
                                key={idx}
                                className="flex items-start gap-2 text-sm leading-snug text-ink"
                              >
                                <span
                                  aria-hidden="true"
                                  className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`}
                                />
                                <span>{act}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-1 text-xs italic text-ink-muted/65">
                            Belum dijadwalkan
                          </p>
                        )}

                        {entry?.note ? (
                          <p className="mt-1.5 flex items-center gap-1 text-[11px] text-ink-muted">
                            <MapPin size={11} className="shrink-0" />
                            <span>{entry.note}</span>
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
