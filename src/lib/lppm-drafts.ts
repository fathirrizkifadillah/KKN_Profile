import { splitParagraphLines } from "@/lib/docx-shared";
import { parseLocation } from "@/lib/location";
import {
  normalizeProkerStatus,
  PROGRAM_TIERS,
  resolveProgramTier,
} from "@/lib/proker-format";
import { buildKknCalendar } from "@/lib/schedule";
import type { ProgramKerja, SiteSettings } from "@/types/kkn";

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

export type LppmEditableDraft =
  | { kind: "matriks"; draft: MatriksDraft }
  | { kind: "rencana"; draft: RencanaDraft };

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
