export interface KknCalendarDay {
  dayNumber: number;
  isoDate: string;
  dayOfMonth: number;
  shortWeekday: string;
  shortMonth: string;
  shortLabel: string;
}

export interface KknCalendarWeek {
  weekNumber: number;
  label: string;
  shortRange: string;
  days: KknCalendarDay[];
}

const SHORT_WEEKDAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agt",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];
const FULL_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function parseIsoLocal(iso: string): Date | null {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatScheduleRange(startIso?: string, endIso?: string): string {
  const s = parseIsoLocal(startIso || "2026-12-05");
  const e = parseIsoLocal(endIso || "2026-12-31");
  if (!s || !e || e < s) return "5–31 Desember 2026";

  const sameYear = s.getFullYear() === e.getFullYear();
  const sameMonth = sameYear && s.getMonth() === e.getMonth();

  if (sameMonth) {
    return `${s.getDate()}–${e.getDate()} ${FULL_MONTHS[s.getMonth()]} ${s.getFullYear()}`;
  }
  if (sameYear) {
    return `${s.getDate()} ${FULL_MONTHS[s.getMonth()]} – ${e.getDate()} ${FULL_MONTHS[e.getMonth()]} ${s.getFullYear()}`;
  }
  return `${s.getDate()} ${SHORT_MONTHS[s.getMonth()]} ${s.getFullYear()} – ${e.getDate()} ${SHORT_MONTHS[e.getMonth()]} ${e.getFullYear()}`;
}

export function buildKknCalendar(startIso?: string, endIso?: string): {
  days: KknCalendarDay[];
  weeks: KknCalendarWeek[];
  rangeLabel: string;
} {
  const s = parseIsoLocal(startIso || "2026-12-05") ?? new Date(2026, 11, 5);
  const e = parseIsoLocal(endIso || "2026-12-31") ?? new Date(2026, 11, 31);

  const msPerDay = 24 * 60 * 60 * 1000;
  const rawDiff = Math.round((e.getTime() - s.getTime()) / msPerDay) + 1;
  const totalDays = Math.min(60, Math.max(7, rawDiff > 0 ? rawDiff : 27));

  const days: KknCalendarDay[] = [];
  for (let i = 0; i < totalDays; i++) {
    const cur = new Date(s.getFullYear(), s.getMonth(), s.getDate() + i);
    const yyyy = cur.getFullYear();
    const mm = String(cur.getMonth() + 1).padStart(2, "0");
    const dd = String(cur.getDate()).padStart(2, "0");
    const shortMonth = SHORT_MONTHS[cur.getMonth()];
    days.push({
      dayNumber: i + 1,
      isoDate: `${yyyy}-${mm}-${dd}`,
      dayOfMonth: cur.getDate(),
      shortWeekday: SHORT_WEEKDAYS[cur.getDay()],
      shortMonth,
      shortLabel: `${cur.getDate()} ${shortMonth}`,
    });
  }

  // Group cleanly into 4 weeks (or 7-day chunks, absorbing final short tail into Week 4 if <= 31 days)
  const weeks: KknCalendarWeek[] = [];
  let cursor = 0;
  let wkNum = 1;
  while (cursor < days.length) {
    const remaining = days.length - cursor;
    // If on week 4 and remaining days are <= 10 (e.g., 6 days for 27-day KKN or 9 days for 30-day KKN), keep them together in Minggu 4
    const chunkSize = wkNum === 4 && remaining <= 10 ? remaining : Math.min(7, remaining);
    const slice = days.slice(cursor, cursor + chunkSize);
    const first = slice[0];
    const last = slice[slice.length - 1];
    const shortRange =
      first.shortMonth === last.shortMonth
        ? `${first.dayOfMonth}–${last.dayOfMonth} ${first.shortMonth}`
        : `${first.shortLabel}–${last.shortLabel}`;
    weeks.push({
      weekNumber: wkNum,
      label: `Minggu ${wkNum}`,
      shortRange,
      days: slice,
    });
    cursor += chunkSize;
    wkNum += 1;
  }

  return {
    days,
    weeks,
    rangeLabel: formatScheduleRange(startIso, endIso),
  };
}
