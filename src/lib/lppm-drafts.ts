import {
  formatWeekRangeFullId,
  getFullWeekdayId,
  resolveDailyAgenda,
} from "@/lib/daily-agenda";
import { splitParagraphLines } from "@/lib/docx-shared";
import { parseLocation } from "@/lib/location";
import {
  normalizeProkerStatus,
  PROGRAM_TIERS,
  resolveProgramTier,
} from "@/lib/proker-format";
import { buildKknCalendar } from "@/lib/schedule";
import type {
  DailyAgendaEntry,
  JournalEntry,
  ProgramKerja,
  SiteSettings,
  WeeklyReport,
} from "@/types/kkn";

export interface MatriksRowDraft {
  no: string;
  title: string;
  days: number[];
  status: string;
}

export interface MatriksTierGroup {
  tier: string;
  rows: MatriksRowDraft[];
}

export interface MatriksDraft {
  filenameBase: string;
  heading: string;
  kelompok: string;
  desa: string;
  kecamatan: string;
  kabupaten: string;
  tema: string;
  bulan: string;
  dayNumbers: number[];
  tiers: MatriksTierGroup[];
  mengetahuiLabel: string;
  leftRole: string;
  leftName: string;
  rightRole: string;
  rightName: string;
  noteText: string;
  signatureTopGapPt: number;
  signatureInnerGapPt: number;
}

export interface RencanaRowDraft {
  no: string;
  title: string;
  initiator: string;
  audience: string;
  location: string;
  budget: string;
  budgetSource: string;
  duration: string;
  notes: string;
}

export interface RencanaTierGroup {
  tier: string;
  rows: RencanaRowDraft[];
}

export interface RencanaDraft {
  filenameBase: string;
  heading: string;
  kelompok: string;
  desa: string;
  kecamatan: string;
  kabupaten: string;
  tema: string;
  tiers: RencanaTierGroup[];
  mengetahuiLabel: string;
  leftRole: string;
  leftName: string;
  rightRole: string;
  rightName: string;
  signatureTopGapPt: number;
  signatureInnerGapPt: number;
}

export interface HarianRowDraft {
  dateText: string;
  entryTitle: string;
  bodyContent: string;
}

export interface HarianDraft {
  filenameBase: string;
  heading: string;
  kelompok: string;
  desa: string;
  kecamatan: string;
  kabupaten: string;
  tema: string;
  singleDayMode: boolean;
  entries: HarianRowDraft[];
  approverDatePrompt: string;
  commentPrompt: string;
  signPrompt: string;
  approverName: string;
  approverIdLine: string;
}

export interface MingguanDraft {
  filenameBase: string;
  heading: string;
  kelompok: string;
  lokasi: string;
  tema: string;
  participantCount: string;
  weekLabel: string;
  programsExecuted: string;
  achievementLevel: string;
  obstaclesAndSolutions: string;
  signDateLine: string;
  mengetahuiLabel: string;
  leftRole: string;
  leftName: string;
  leftIdLine: string;
  rightRole: string;
  rightName: string;
  rightIdLine: string;
}

export interface AgendaWeekDayDraft {
  isoDate: string;
  weekday: string;
  activitiesText: string;
}

export interface AgendaWeekDraft {
  weekNumber: number;
  rangeTitle: string;
  days: AgendaWeekDayDraft[];
}

export interface AgendaDraft {
  filenameBase: string;
  heading: string;
  weeks: AgendaWeekDraft[];
}

export type LppmEditableDraft =
  | { kind: "matriks"; draft: MatriksDraft }
  | { kind: "rencana"; draft: RencanaDraft }
  | { kind: "harian"; draft: HarianDraft }
  | { kind: "mingguan"; draft: MingguanDraft }
  | { kind: "agenda"; draft: AgendaDraft };

function upperClean(value: string, prefixRe?: RegExp): string {
  const cleaned = prefixRe ? value.replace(prefixRe, "") : value;
  return cleaned.trim().toUpperCase();
}

function deriveMonthUpper(settings: SiteSettings): string {
  const iso = settings.startDate || "2026-12-05";
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return "DESEMBER";
  return new Intl.DateTimeFormat("id-ID", { month: "long" })
    .format(parsed)
    .toUpperCase();
}

/** Build default editable draft for Matriks Program (Time Schedule). */
export function buildMatriksDraft(
  settings: SiteSettings,
  items: ProgramKerja[]
): MatriksDraft {
  const calendar = buildKknCalendar(settings.startDate, settings.endDate);
  const monthLine = `${deriveMonthUpper(settings)} (${calendar.rangeLabel.toUpperCase()})`;

  const tiers: MatriksTierGroup[] = PROGRAM_TIERS.map((tier) => {
    const groupItems = items.filter((p) => resolveProgramTier(p.category) === tier);
    const rows: MatriksRowDraft[] =
      groupItems.length > 0
        ? groupItems.map((item, idx) => ({
            no: String(idx + 1),
            title: item.title || "",
            days: [...(item.days ?? [])].sort((a, b) => a - b),
            status: normalizeProkerStatus(item.status),
          }))
        : [{ no: "1", title: "", days: [], status: "" }];
    return { tier, rows };
  });

  return {
    filenameBase: "MATRIKS PROGRAM KKN 111",
    heading: "MATRIKS PROGRAM (TIME SCHEDULE)",
    kelompok: "111",
    desa: upperClean(settings.villageName, /^Desa\s+/i),
    kecamatan: upperClean(settings.districtName, /^Kecamatan\s+/i),
    kabupaten: upperClean(settings.regencyName, /^Kabupaten\s+/i),
    tema: upperClean(settings.themeName || "MUNCANG BERDAYA"),
    bulan: monthLine,
    dayNumbers: calendar.days.map((d) => d.dayNumber),
    tiers,
    mengetahuiLabel: "Mengetahui,",
    leftRole: "Dosen Pembimbing,",
    leftName: settings.dplShortName || "Ir. Randi Rizal, Ph.D.",
    rightRole: "Ketua Kelompok,",
    rightName: settings.kordesName || "Budi Adi Saputra",
    noteText: "",
    signatureTopGapPt: 34,
    signatureInnerGapPt: 54,
  };
}

/** Build default editable draft for Rencana Program KKN. */
export function buildRencanaDraft(
  settings: SiteSettings,
  items: ProgramKerja[]
): RencanaDraft {
  const tiers: RencanaTierGroup[] = PROGRAM_TIERS.map((tier) => {
    const groupItems = items.filter((p) => resolveProgramTier(p.category) === tier);
    const rows: RencanaRowDraft[] =
      groupItems.length > 0
        ? groupItems.map((item, idx) => {
            const locLabel =
              parseLocation(item.targetLocation).label.replace(/\.$/, "") || "-";
            const dayCount = item.days?.length ?? 0;
            const durationLabel = item.schedule
              ? dayCount > 0
                ? `${dayCount} hari (${item.schedule})`
                : item.schedule
              : dayCount > 0
                ? `${dayCount} hari`
                : "Pra-KKN";
            return {
              no: String(idx + 1),
              title: item.title || "",
              initiator: item.pic || item.division || "-",
              audience: splitParagraphLines(item.targetAudience || "-").join("\n"),
              location: locLabel,
              budget: item.budget?.trim() || "-",
              budgetSource: item.budgetSource?.trim() || "-",
              duration: durationLabel,
              notes: splitParagraphLines(
                item.output || normalizeProkerStatus(item.status)
              ).join("\n"),
            };
          })
        : [
            {
              no: "1",
              title: "",
              initiator: "",
              audience: "",
              location: "",
              budget: "",
              budgetSource: "",
              duration: "",
              notes: "",
            },
          ];
    return { tier, rows };
  });

  return {
    filenameBase: "RENCANA PROGRAM KKN",
    heading: "RENCANA PROGRAM KKN",
    kelompok: "111",
    desa: upperClean(settings.villageName, /^Desa\s+/i),
    kecamatan: upperClean(settings.districtName, /^Kecamatan\s+/i),
    kabupaten: upperClean(settings.regencyName, /^Kabupaten\s+/i),
    tema: upperClean(settings.themeName || "MUNCANG BERDAYA"),
    tiers,
    mengetahuiLabel: "Mengetahui,",
    leftRole: "Dosen Pembimbing,",
    leftName: settings.dplShortName || "Ir. Randi Rizal, Ph.D.",
    rightRole: "Ketua Kelompok,",
    rightName: settings.kordesName || "Budi Adi Saputra",
    signatureTopGapPt: 38,
    signatureInnerGapPt: 58,
  };
}

export function resolveMatriksDraft(
  settings: SiteSettings,
  input: ProgramKerja[] | MatriksDraft
): MatriksDraft {
  return Array.isArray(input) ? buildMatriksDraft(settings, input) : input;
}

export function resolveRencanaDraft(
  settings: SiteSettings,
  input: ProgramKerja[] | RencanaDraft
): RencanaDraft {
  return Array.isArray(input) ? buildRencanaDraft(settings, input) : input;
}

function formatHarianDayDateId(dateStr: string): string {
  const match = (dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const parsed = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

/** Build default editable draft for Kegiatan Harian Kelompok (single or multi-day). */
export function buildHarianDraft(
  settings: SiteSettings,
  input: JournalEntry | JournalEntry[],
  opts?: { fileBase?: string; singleDayMode?: boolean }
): HarianDraft {
  const list = Array.isArray(input)
    ? [...input].sort((a, b) => a.date.localeCompare(b.date))
    : [input];
  const singleDayMode = opts?.singleDayMode ?? !Array.isArray(input);
  const dplName = settings.dplShortName || settings.dplName;

  return {
    filenameBase:
      opts?.fileBase ||
      (singleDayMode
        ? "HARI KE-1"
        : "Kegiatan_Harian_Kelompok_111_Desa_Muncang"),
    heading: "KEGIATAN HARIAN KELOMPOK",
    kelompok: "111",
    desa: settings.villageName.replace(/^Desa\s+/i, ""),
    kecamatan: settings.districtName.replace(/^Kecamatan\s+/i, ""),
    kabupaten: settings.regencyName.replace(/^Kabupaten\s+/i, ""),
    tema: settings.themeName || "Muncang Berdaya",
    singleDayMode,
    entries:
      list.length > 0
        ? list.map((entry) => ({
            dateText: formatHarianDayDateId(entry.date),
            entryTitle: entry.title || "",
            bodyContent: entry.content || entry.summary || "",
          }))
        : [
            {
              dateText: "-",
              entryTitle: "",
              bodyContent: "Belum ada catatan kegiatan harian.",
            },
          ],
    approverDatePrompt:
      "Diperiksa oleh Pembimbing, tanggal : ………………………………………",
    commentPrompt:
      "Komentar atau saran tentang kegiatan yang dilaksanakan :",
    signPrompt: "Tanda tangan Pembimbing :",
    approverName: dplName,
    approverIdLine: `NIP. ${settings.dplNip}`,
  };
}

export function resolveHarianDraft(
  settings: SiteSettings,
  input: JournalEntry | JournalEntry[] | HarianDraft,
  opts?: { fileBase?: string; singleDayMode?: boolean }
): HarianDraft {
  return !Array.isArray(input) && "entries" in input
    ? input
    : buildHarianDraft(settings, input, opts);
}

/** Build default editable draft for Laporan Mingguan Kelompok. */
export function buildMingguanDraft(
  settings: SiteSettings,
  report: WeeklyReport
): MingguanDraft {
  const label = report.weekNumber === 0 ? "Pra-KKN" : `Ke-${report.weekNumber}`;
  const dplName = settings.dplShortName || settings.dplName;

  return {
    filenameBase: `Laporan_Mingguan_${label}_KKN_111_Desa_Muncang`,
    heading: "LAPORAN MINGGUAN KELOMPOK",
    kelompok: "111",
    lokasi: `${settings.villageName}\n${settings.districtName}\n${settings.regencyName}`,
    tema: settings.themeName || "Muncang Berdaya",
    participantCount: String(report.participantCount),
    weekLabel: report.weekNumber === 0 ? "Pra-KKN" : String(report.weekNumber),
    programsExecuted: report.programsExecuted || "Belum ada",
    achievementLevel: report.achievementLevel || "Belum ada",
    obstaclesAndSolutions: report.obstaclesAndSolutions || "Belum ada",
    signDateLine: `Tasikmalaya, ${report.signDate || "………………… 2026"}`,
    mengetahuiLabel: "Mengetahui,",
    leftRole: "Dosen Pembimbing,",
    leftName: dplName,
    leftIdLine: `NIP. ${settings.dplNip}`,
    rightRole: "Koordinator Desa,",
    rightName: settings.kordesName,
    rightIdLine: `NPM. ${settings.kordesNpm}`,
  };
}

export function resolveMingguanDraft(
  settings: SiteSettings,
  input: WeeklyReport | MingguanDraft
): MingguanDraft {
  return "filenameBase" in input ? input : buildMingguanDraft(settings, input);
}

/** Build default editable draft for Tabel Kegiatan Kelompok (Agenda Harian). */
export function buildAgendaDraft(
  settings: SiteSettings,
  dailyAgenda?: DailyAgendaEntry[]
): AgendaDraft {
  const calendar = buildKknCalendar(settings.startDate, settings.endDate);
  const entries = resolveDailyAgenda(dailyAgenda ?? settings.dailyAgenda);
  const byDate = new Map(entries.map((e) => [e.date, e]));

  return {
    filenameBase: "TABEL KEGIATAN KELOMPOK",
    heading: "TABEL KEGIATAN KELOMPOK",
    weeks: calendar.weeks.map((wk) => {
      const first = wk.days[0];
      const last = wk.days[wk.days.length - 1];
      const rangeTitle =
        first && last
          ? formatWeekRangeFullId(first.isoDate, last.isoDate)
          : wk.shortRange;
      return {
        weekNumber: wk.weekNumber,
        rangeTitle,
        days: wk.days.map((d) => {
          const item = byDate.get(d.isoDate);
          const lines = item?.activities?.length ? item.activities : [];
          return {
            isoDate: d.isoDate,
            weekday: getFullWeekdayId(d.isoDate),
            activitiesText: lines.join("\n"),
          };
        }),
      };
    }),
  };
}

export function resolveAgendaDraft(
  settings: SiteSettings,
  input?: DailyAgendaEntry[] | AgendaDraft
): AgendaDraft {
  if (input && !Array.isArray(input) && "weeks" in input) {
    return input;
  }
  return buildAgendaDraft(settings, input);
}
