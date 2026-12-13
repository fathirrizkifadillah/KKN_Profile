import {
  formatIndonesianDateLong,
  formatIndonesianWeekdayAndDate,
} from "@/lib/docx-shared";
import type { SiteSettings } from "@/types/kkn";

export interface SuratIzinInput {
  memberName: string;
  memberNpm: string;
  startDate: string;
  endDate?: string;
  reason: string;
  letterDate: string;
}

export interface BeritaAcaraInput {
  title: string;
  date: string;
  location: string;
  timeRange: string;
  targetAudience: string;
  participantCount: number;
  description: string;
  partnerRole: string;
  partnerName: string;
  picName: string;
  picNpm: string;
}

export interface SuratKeluarInput {
  refNumber: string;
  attachment: string;
  subject: string;
  recipient: string;
  recipientPlace: string;
  letterDate: string;
  openingBody: string;
  eventDate: string;
  eventTime: string;
  eventPlace: string;
  eventAgenda?: string;
  closingBody: string;
  picName?: string;
  picNpm?: string;
  secretaryName: string;
  secretaryNpm: string;
}

export interface SuratIzinDraft {
  filenameBase: string;
  heading: string;
  introParagraph: string;
  detailIntroLine: string;
  memberLabel: string;
  memberName: string;
  npmLabel: string;
  memberNpm: string;
  bodyParagraphs: string;
  dateLine: string;
  leaderRole: string;
  leaderName: string;
  leaderIdLine: string;
  approverPrefix: string;
  approverRole: string;
  approverName: string;
  approverIdLine: string;
}

export interface BeritaAcaraDraft {
  filenameBase: string;
  heading: string;
  introParagraph: string;
  titleLabel: string;
  title: string;
  locationLabel: string;
  location: string;
  timeLabel: string;
  timeRange: string;
  audienceLabel: string;
  targetAudience: string;
  participantLabel: string;
  participantText: string;
  descriptionLabel: string;
  descriptionBody: string;
  dateLine: string;
  mengetahuiLabel: string;
  leftRole: string;
  leftName: string;
  leftIdLine: string;
  rightRole: string;
  rightName: string;
  rightIdLine: string;
}

export interface SuratKeluarDraft {
  filenameBase: string;
  dateLine: string;
  refNumber: string;
  attachment: string;
  subject: string;
  recipientPrefix: string;
  recipient: string;
  recipientPlace: string;
  openingBody: string;
  eventDateText: string;
  eventTime: string;
  eventPlace: string;
  eventAgenda: string;
  closingBody: string;
  leftRole: string;
  leftName: string;
  leftIdLine: string;
  rightRole: string;
  rightName: string;
  rightIdLine: string;
  bottomPrefix: string;
  bottomRole: string;
  bottomName: string;
  bottomIdLine: string;
}

export type SecretaryEditableDraft =
  | { kind: "surat-izin"; draft: SuratIzinDraft }
  | { kind: "berita-acara"; draft: BeritaAcaraDraft }
  | { kind: "surat-keluar"; draft: SuratKeluarDraft };

function sanitizeFilenameSegment(value: string, fallback: string): string {
  const cleaned = value
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .replace(/\s+/g, "_");
  return cleaned || fallback;
}

/**
 * Checks whether a value is a blank/ellipsis placeholder such as "............".
 */
export function isBlankOrDotsPlaceholder(value: string): boolean {
  const trimmed = value.trim();
  return trimmed === "" || /^[.\u2026\s_-]+$/.test(trimmed);
}

/** Build default editable draft for Surat Izin Meninggalkan Lokasi KKN. */
export function buildSuratIzinDraft(
  settings: SiteSettings,
  input: SuratIzinInput
): SuratIzinDraft {
  const startInfo = formatIndonesianWeekdayAndDate(input.startDate);
  const hasRange =
    Boolean(input.endDate) &&
    input.endDate!.trim() !== "" &&
    input.endDate !== input.startDate;
  const endInfo = hasRange
    ? formatIndonesianWeekdayAndDate(input.endDate!)
    : null;

  const datePhrase = endInfo
    ? `Pada hari ${startInfo.weekday} tanggal ${startInfo.dateText} sampai dengan hari ${endInfo.weekday} tanggal ${endInfo.dateText}`
    : `Pada hari ${startInfo.weekday || "………"} tanggal ${startInfo.dateText || "……………"}`;

  const cleanReason = (input.reason || "")
    .trim()
    .replace(/\.(?=(?:\*\*)?$)/, "");
  const bodyStatement = `${datePhrase} tidak berada di lokasi KKN untuk keperluan ${cleanReason}.`;
  const letterDateLabel = formatIndonesianDateLong(input.letterDate);
  const safeMember = sanitizeFilenameSegment(input.memberName || "", "Anggota");

  return {
    filenameBase: `Surat_Izin_${safeMember}_${input.startDate || "KKN111"}`,
    heading: "IZIN MENINGGALKAN LOKASI KKN",
    introParagraph: `Yang bertanda tangan di bawah ini Koordinator ${settings.villageName} ${settings.districtName} ${settings.regencyName}`,
    detailIntroLine: "Menerangkan bahwa :",
    memberLabel: "Nama Mahasiswa",
    memberName: input.memberName || "-",
    npmLabel: "NPM",
    memberNpm: input.memberNpm || "-",
    bodyParagraphs: bodyStatement,
    dateLine: `Tasikmalaya, ${letterDateLabel}`,
    leaderRole: "Ketua Kelompok,",
    leaderName: settings.kordesName,
    leaderIdLine: `NPM. ${settings.kordesNpm}`,
    approverPrefix: "Disetujui oleh :",
    approverRole: "Dosen Pembimbing,",
    approverName: settings.dplShortName || settings.dplName,
    approverIdLine: `NIP. ${settings.dplNip}`,
  };
}

/** Build default editable draft for Berita Acara Kegiatan. */
export function buildBeritaAcaraDraft(
  _settings: SiteSettings,
  input: BeritaAcaraInput
): BeritaAcaraDraft {
  const dateInfo = formatIndonesianWeekdayAndDate(input.date);
  const safeTitle = sanitizeFilenameSegment(input.title || "", "Kegiatan");

  return {
    filenameBase: `BA_${safeTitle}_${input.date || "KKN111"}`,
    heading: "BERITA ACARA",
    introParagraph: `Pada hari ini, ${dateInfo.full || "………"} telah dilaksanakan :`,
    titleLabel: "1. Nama Kegiatan",
    title: input.title || "-",
    locationLabel: "2. Lokasi",
    location: input.location || "-",
    timeLabel: "3. Waktu",
    timeRange: input.timeRange || "08.00 WIB s.d. selesai",
    audienceLabel: "4. Sasaran",
    targetAudience: input.targetAudience || "Masyarakat Desa Muncang",
    participantLabel: "5. Jumlah Peserta",
    participantText: `${input.participantCount || 0} orang`,
    descriptionLabel: "6. Deskripsi Kegiatan",
    descriptionBody: input.description || "",
    dateLine: `Tasikmalaya, ${dateInfo.dateText || "……… 2026"}`,
    mengetahuiLabel: "Mengetahui,",
    leftRole: input.partnerRole || "Kepala Desa Muncang",
    leftName: input.partnerName.trim() || "………………………………",
    leftIdLine: "",
    rightRole: "Penanggung jawab Kegiatan,",
    rightName: input.picName || "-",
    rightIdLine: `NPM. ${input.picNpm || "-"}`,
  };
}

/** Build default editable draft for Surat Keluar. */
export function buildSuratKeluarDraft(
  settings: SiteSettings,
  input: SuratKeluarInput
): SuratKeluarDraft {
  const letterDateLabel = formatIndonesianDateLong(input.letterDate);
  const eventDateInfo = input.eventDate
    ? formatIndonesianWeekdayAndDate(input.eventDate)
    : null;

  const resolvedPicName = (input.picName || "").trim() || settings.kordesName;
  const resolvedPicNpm = (input.picNpm || "").trim() || settings.kordesNpm;

  const seqPrefix =
    (input.refNumber.split("/")[0] || "Surat").replace(/[^a-zA-Z0-9-]/g, "") ||
    "Surat";
  const safeSubject = sanitizeFilenameSegment(input.subject || "", "Surat");

  return {
    filenameBase: `${seqPrefix}._${safeSubject}`,
    dateLine: `Tasikmalaya, ${letterDateLabel}`,
    refNumber: input.refNumber || "-",
    attachment: input.attachment.trim() || "-",
    subject: input.subject || "-",
    recipientPrefix: "Kepada Yth.",
    recipient: input.recipient || "-",
    recipientPlace: input.recipientPlace.trim() || "Di Tempat",
    openingBody: input.openingBody || "",
    eventDateText: eventDateInfo?.full || "",
    eventTime: input.eventTime.trim(),
    eventPlace: input.eventPlace.trim(),
    eventAgenda: input.eventAgenda?.trim() || "",
    closingBody: input.closingBody || "",
    leftRole: "Penanggung Jawab,",
    leftName: resolvedPicName,
    leftIdLine: `NPM. ${resolvedPicNpm}`,
    rightRole: "Sekretaris,",
    rightName: input.secretaryName,
    rightIdLine: `NPM. ${input.secretaryNpm}`,
    bottomPrefix: "Mengetahui,",
    bottomRole: "Ketua Kelompok,",
    bottomName: settings.kordesName,
    bottomIdLine: `NPM. ${settings.kordesNpm}`,
  };
}

export function resolveSuratIzinDraft(
  settings: SiteSettings,
  input: SuratIzinInput | SuratIzinDraft
): SuratIzinDraft {
  return "bodyParagraphs" in input
    ? input
    : buildSuratIzinDraft(settings, input);
}

export function resolveBeritaAcaraDraft(
  settings: SiteSettings,
  input: BeritaAcaraInput | BeritaAcaraDraft
): BeritaAcaraDraft {
  return "descriptionBody" in input
    ? input
    : buildBeritaAcaraDraft(settings, input);
}

export function resolveSuratKeluarDraft(
  settings: SiteSettings,
  input: SuratKeluarInput | SuratKeluarDraft
): SuratKeluarDraft {
  return "filenameBase" in input
    ? input
    : buildSuratKeluarDraft(settings, input);
}
