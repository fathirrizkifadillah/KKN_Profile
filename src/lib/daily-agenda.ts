import type { DailyAgendaEntry, DailyAgendaTag } from "@/types/kkn";

export const DAILY_AGENDA_TAGS: DailyAgendaTag[] = [
  "Warga & Sosial",
  "Proker",
  "Keagamaan",
  "Pendidikan",
  "Internal",
];

const FULL_WEEKDAYS = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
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

export const DEFAULT_DAILY_AGENDA: DailyAgendaEntry[] = [
  {
    date: "2026-12-05",
    activities: ["Pelepasan"],
    tag: "Internal",
  },
  {
    date: "2026-12-06",
    activities: ["Pemberangkatan menuju Posko"],
    tag: "Internal",
  },
  {
    date: "2026-12-07",
    activities: ["Rapat penentuan survei"],
    tag: "Internal",
  },
  {
    date: "2026-12-08",
    activities: ["Survei per dusun"],
    tag: "Warga & Sosial",
  },
  {
    date: "2026-12-09",
    activities: ["Posyandu"],
    tag: "Warga & Sosial",
  },
  {
    date: "2026-12-10",
    activities: ["Pekan Olahraga Antar Kelas"],
    tag: "Pendidikan",
  },
  {
    date: "2026-12-11",
    activities: [
      "Mengikuti pengajian pagi (perempuan)",
      "Mengikuti pengajian sore (laki-laki)",
    ],
    tag: "Keagamaan",
  },
];

export function resolveDailyAgenda(
  stored?: DailyAgendaEntry[]
): DailyAgendaEntry[] {
  if (Array.isArray(stored)) return stored;
  return DEFAULT_DAILY_AGENDA;
}

export function getFullWeekdayId(isoDate: string): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return FULL_WEEKDAYS[d.getDay()] ?? "";
}

export function formatWeekRangeFullId(
  firstIso: string,
  lastIso: string
): string {
  const m1 = firstIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const m2 = lastIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m1 || !m2) return `${firstIso} – ${lastIso}`;

  const y1 = Number(m1[1]);
  const mo1 = Number(m1[2]) - 1;
  const d1 = Number(m1[3]);

  const y2 = Number(m2[1]);
  const mo2 = Number(m2[2]) - 1;
  const d2 = Number(m2[3]);

  if (y1 === y2 && mo1 === mo2) {
    return `${d1}–${d2} ${FULL_MONTHS[mo1]} ${y1}`;
  }
  if (y1 === y2) {
    return `${d1} ${FULL_MONTHS[mo1]} – ${d2} ${FULL_MONTHS[mo2]} ${y1}`;
  }
  return `${d1} ${FULL_MONTHS[mo1]} ${y1} – ${d2} ${FULL_MONTHS[mo2]} ${y2}`;
}

export function getTodayIsoLocal(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}
