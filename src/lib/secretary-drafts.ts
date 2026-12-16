import {
  formatIndonesianDateLong,
  formatIndonesianWeekdayAndDate,
} from "@/lib/docx-shared";
import type { SiteSettings } from "@/types/kkn";

export interface SecretaryAttachmentTable {
  headers: string[];
  rows: string[][];
}

export interface SecretaryAttachmentImage {
  url: string;
  caption: string;
}

export interface SecretaryAttachmentDraft {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  bodyText: string;
  table?: SecretaryAttachmentTable | null;
  images: SecretaryAttachmentImage[];
  pageBreakBefore?: boolean;
}

export type AttachmentPresetKind =
  | "blank"
  | "rundown"
  | "equipment"
  | "participants"
  | "photos";

export function toRomanUpper(num: number): string {
  const n = Math.max(1, Math.min(50, Math.floor(num)));
  const map: Array<[number, string]> = [
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let rem = n;
  let out = "";
  for (const [val, sym] of map) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

export function createAttachmentPreset(
  kind: AttachmentPresetKind,
  nextIndex: number
): SecretaryAttachmentDraft {
  const id = `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const label = `LAMPIRAN ${toRomanUpper(nextIndex)}`;
  switch (kind) {
    case "rundown":
      return {
        id,
        label,
        title: "SUSUNAN ACARA KEGIATAN",
        subtitle: "",
        bodyText: "",
        table: {
          headers: ["Waktu", "Kegiatan", "Penanggung Jawab", "Tempat"],
          rows: [
            ["08.00 - 08.30 WIB", "Registrasi Peserta", "Sekretaris", "Aula"],
            ["08.30 - 09.00 WIB", "Pembukaan & Sambutan", "MC / Kordes", "Aula"],
            ["09.00 - 11.00 WIB", "Materi Inti Kegiatan", "Pemateri", "Aula"],
            ["11.00 - 11.30 WIB", "Tanya Jawab & Penutup", "Moderator", "Aula"],
          ],
        },
        images: [],
        pageBreakBefore: true,
      };
    case "equipment":
      return {
        id,
        label,
        title: "DAFTAR PERLENGKAPAN YANG DIPINJAM / DIBUTUHKAN",
        subtitle: "",
        bodyText: "",
        table: {
          headers: ["No", "Nama Barang", "Jumlah", "Keterangan"],
          rows: [
            ["1", "Sound System / Mikrofon", "1 Set", "Kegiatan utama"],
            ["2", "Proyektor & Layar", "1 Unit", "Pemaparan materi"],
            ["3", "Kursi Peserta", "30 Buah", "Kondisi baik"],
          ],
        },
        images: [],
        pageBreakBefore: true,
      };
    case "participants":
      return {
        id,
        label,
        title: "DAFTAR NAMA PESERTA / PANITIA",
        subtitle: "",
        bodyText: "",
        table: {
          headers: ["No", "Nama Lengkap", "NPM / Unsur", "Jabatan"],
          rows: [
            ["1", "", "", "Ketua Pelaksana"],
            ["2", "", "", "Sekretaris"],
            ["3", "", "", "Anggota"],
          ],
        },
        images: [],
        pageBreakBefore: true,
      };
    case "photos":
      return {
        id,
        label,
        title: "DOKUMENTASI FOTO KEGIATAN",
        subtitle: "",
        bodyText: "",
        table: null,
        images: [],
        pageBreakBefore: true,
      };
    default:
      return {
        id,
        label,
        title: "LAMPIRAN PENDUKUNG",
        subtitle: "",
        bodyText: "",
        table: null,
        images: [],
        pageBreakBefore: true,
      };
  }
}

export interface SuratIzinInput {
  memberName: string;
  memberNpm: string;
  startDate: string;
  endDate?: string;
  reason: string;
  letterDate: string;
  attachments?: SecretaryAttachmentDraft[];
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
  attachments?: SecretaryAttachmentDraft[];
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
  attachments?: SecretaryAttachmentDraft[];
}

export interface DaftarHadirInput {
  title: string;
  date: string;
  location: string;
  timeRange: string;
  sessionNumber: string;
  rowCount: number;
  picName: string;
  picNpm: string;
  attachments?: SecretaryAttachmentDraft[];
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
  attachments?: SecretaryAttachmentDraft[];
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
  attachments?: SecretaryAttachmentDraft[];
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
  attachments?: SecretaryAttachmentDraft[];
}

export interface DaftarHadirRowDraft {
  no: string;
  name: string;
  address: string;
  role: string;
}

export interface DaftarHadirDraft {
  filenameBase: string;
  heading: string;
  kelompok: string;
  title: string;
  dateText: string;
  location: string;
  timeRange: string;
  sessionNumber: string;
  rows: DaftarHadirRowDraft[];
  leftRole: string;
  leftName: string;
  leftIdLine: string;
  rightRole: string;
  rightName: string;
  rightIdLine: string;
  approverPrefix: string;
  approverRole: string;
  approverName: string;
  approverIdLine: string;
  attachments?: SecretaryAttachmentDraft[];
}

export type SecretaryEditableDraft =
  | { kind: "surat-izin"; draft: SuratIzinDraft }
  | { kind: "berita-acara"; draft: BeritaAcaraDraft }
  | { kind: "daftar-hadir"; draft: DaftarHadirDraft }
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

function cloneAttachments(
  list?: SecretaryAttachmentDraft[]
): SecretaryAttachmentDraft[] | undefined {
  if (!list || list.length === 0) return undefined;
  return list.map((att) => ({
    ...att,
    table: att.table
      ? {
          headers: [...att.table.headers],
          rows: att.table.rows.map((r) => [...r]),
        }
      : null,
    images: (att.images ?? []).map((img) => ({ ...img })),
  }));
}

export function sanitizeDraftSnapshot(
  editable: SecretaryEditableDraft
): Record<string, unknown> {
  const cloned = structuredClone(editable) as unknown as {
    kind: string;
    draft: { attachments?: SecretaryAttachmentDraft[] };
  };
  if (Array.isArray(cloned.draft?.attachments)) {
    cloned.draft.attachments = cloned.draft.attachments.map((att) => ({
      ...att,
      images: (att.images ?? []).filter(
        (img) => !(img.url.startsWith("data:") && img.url.length > 80_000)
      ),
    }));
  }
  return cloned as unknown as Record<string, unknown>;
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
  const attachments = cloneAttachments(input.attachments);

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
    ...(attachments ? { attachments } : {}),
  };
}

/** Build default editable draft for Berita Acara Kegiatan. */
export function buildBeritaAcaraDraft(
  _settings: SiteSettings,
  input: BeritaAcaraInput
): BeritaAcaraDraft {
  const dateInfo = formatIndonesianWeekdayAndDate(input.date);
  const safeTitle = sanitizeFilenameSegment(input.title || "", "Kegiatan");
  const attachments = cloneAttachments(input.attachments);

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
    ...(attachments ? { attachments } : {}),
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
  const attachments = cloneAttachments(input.attachments);
  const rawAttLabel = input.attachment.trim();
  const effectiveAttLabel =
    (!rawAttLabel || rawAttLabel === "-") && attachments?.length
      ? `${attachments.length} Berkas`
      : rawAttLabel || "-";

  return {
    filenameBase: `${seqPrefix}._${safeSubject}`,
    dateLine: `Tasikmalaya, ${letterDateLabel}`,
    refNumber: input.refNumber || "-",
    attachment: effectiveAttLabel,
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
    ...(attachments ? { attachments } : {}),
  };
}

export function buildDaftarHadirDraft(
  settings: SiteSettings,
  input: DaftarHadirInput
): DaftarHadirDraft {
  const dateInfo = formatIndonesianWeekdayAndDate(input.date);
  const count = Math.max(
    2,
    Math.min(120, Math.round(Number(input.rowCount) || 24))
  );
  const safeTitle = sanitizeFilenameSegment(input.title || "", "Kegiatan");
  const attachments = cloneAttachments(input.attachments);

  return {
    filenameBase: `Daftar_Hadir_${safeTitle}_${input.date || "KKN111"}`,
    heading: "DAFTAR HADIR KEGIATAN",
    kelompok: "111",
    title: input.title || "-",
    dateText: dateInfo.full || "-",
    location: input.location || "-",
    timeRange: input.timeRange || "08.00 WIB s.d. selesai",
    sessionNumber: input.sessionNumber || "-",
    rows: Array.from({ length: count }, (_, idx) => ({
      no: String(idx + 1),
      name: "",
      address: "",
      role: "",
    })),
    leftRole: "Koordinator Desa",
    leftName: settings.kordesName,
    leftIdLine: `NPM. ${settings.kordesNpm}`,
    rightRole: "Penanggung Jawab",
    rightName: input.picName || settings.kordesName,
    rightIdLine: `NPM. ${input.picNpm || settings.kordesNpm}`,
    approverPrefix: "Mengetahui,",
    approverRole: "Dosen Pembimbing",
    approverName: settings.dplShortName || settings.dplName,
    approverIdLine: `NIP. ${settings.dplNip}`,
    ...(attachments ? { attachments } : {}),
  };
}

export function resolveDaftarHadirDraft(
  settings: SiteSettings,
  input: DaftarHadirInput | DaftarHadirDraft
): DaftarHadirDraft {
  return "rows" in input ? input : buildDaftarHadirDraft(settings, input);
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
