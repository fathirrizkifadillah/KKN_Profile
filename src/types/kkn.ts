export type KknPhase = "Pra-KKN" | "Pelaksanaan" | "Pasca-KKN";

export type DivisionName =
  | "Steering Committee"
  | "Divisi Acara"
  | "Divisi Hubungan dan Masyarakat"
  | "Divisi Publikasi, Dokumentasi, dan Desain"
  | "Divisi Dekorasi dan Logistik"
  | "Divisi Konsumsi";

export type ProkerStatus =
  | "Pra-KKN"
  | "Belum Berjalan"
  | "Sedang Berjalan"
  | "Selesai"
  | "Gagal / Tidak Jadi"
  | "Direncanakan"
  | "Berjalan";

export type MatrixWeek = "Pra-KKN" | "M1" | "M2" | "M3" | "M4";

export type ProgramTier =
  | "Program Utama (50%)"
  | "Program Pendukung (40%)"
  | "Program Tambahan (10%)";

export type ProkerCategory =
  | ProgramTier
  | "Pra-KKN"
  | "Pendidikan"
  | "Ekonomi & UMKM"
  | "Kesehatan"
  | "Lingkungan"
  | "Sosial & Keagamaan"
  | "Digitalisasi";

export type GalleryCategory =
  | "Lanskap Desa"
  | "Pra-KKN"
  | "Program Kerja"
  | "Sosial Kemasyarakatan"
  | "Potensi Lokal";

export type ReportCategory =
  | "Proposal"
  | "Matriks Proker"
  | "Profil Desa"
  | "Laporan Kemajuan"
  | "Laporan Akhir"
  | "Lainnya";

export type VerificationStatus =
  | "Belum Diverifikasi"
  | "Sedang Konfirmasi"
  | "Terverifikasi";

export type DailyAgendaTag =
  | "Warga & Sosial"
  | "Proker"
  | "Keagamaan"
  | "Pendidikan"
  | "Internal";

export interface DailyAgendaEntry {
  date: string;
  activities: string[];
  tag?: DailyAgendaTag;
  note?: string;
}

export type SecretaryDocKind =
  | "surat-izin"
  | "berita-acara"
  | "daftar-hadir"
  | "surat-keluar";

export interface SecretaryRecord {
  id: string;
  kind: SecretaryDocKind;
  title: string;
  refNumber?: string;
  date: string;
  targetSummary: string;
  location?: string;
  timeRange?: string;
  participantCount?: number;
  description?: string;
  picName?: string;
  driveUrl?: string;
  driveFolderId?: string;
  driveFileId?: string;
  draftSnapshot?: Record<string, unknown>;
  publicSummary?: boolean;
  createdAt: string;
}

export interface SecretaryArchiveData {
  nextLetterSeq: number;
  records: SecretaryRecord[];
}

export interface GroupPrinciple {
  title: string;
  description: string;
}

export interface SiteSettings {
  groupName: string;
  shortName: string;
  university: string;
  year: string;
  periodLabel: string;
  scheduleLabel: string;
  startDate: string;
  endDate: string;
  phase: KknPhase;
  themeName: string;
  tagline: string;
  heroIntro: string;
  dplName: string;
  dplShortName: string;
  dplNip: string;
  kordesName: string;
  kordesNpm: string;
  villageName: string;
  districtName: string;
  regencyName: string;
  provinceName: string;
  poskoAddress: string;
  poskoMapUrl?: string;
  poskoNote: string;
  email: string;
  instagramHandle: string;
  instagramUrl: string;
  tiktokHandle: string;
  tiktokUrl: string;
  driveFolderUrl?: string;
  showMemberNpm: boolean;
  principles: GroupPrinciple[];
  dailyAgenda?: DailyAgendaEntry[];
  secretary?: SecretaryArchiveData;
}

export interface Member {
  id: string;
  order: number;
  name: string;
  npm: string;
  role: string;
  division: DivisionName;
  major: string;
  instagram: string;
  photoUrl: string;
  isVacant: boolean;
}

export interface ProgramKerja {
  id: string;
  title: string;
  category: ProkerCategory;
  division: string;
  pic: string;
  targetAudience: string;
  output: string;
  weeks: MatrixWeek[];
  days: number[];
  praKkn: boolean;
  status: ProkerStatus;
  progress: number;
  targetLocation: string;
  schedule: string;
  budget?: string;
  budgetSource?: string;
  summary: string;
  objectives: string[];
  createdAt: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  date: string;
  location: string;
  author: string;
  category: string;
  summary: string;
  content: string;
  coverImage: string;
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  location: string;
  category: GalleryCategory;
  imageUrl: string;
  takenDate: string;
  createdAt: string;
}

export interface ReportDoc {
  id: string;
  title: string;
  category: ReportCategory;
  description: string;
  fileUrl: string;
  publishedDate: string;
  fileSizeLabel: string;
  status: "Tersedia" | "Segera Terbit";
  createdAt: string;
}

export interface VillageVerificationItem {
  id: string;
  topic: string;
  detail: string;
  status: VerificationStatus;
  fieldNotes: string;
}

export interface VillageProfile {
  overview: string;
  villageCode: string;
  areaKm2: string;
  areaHa: string;
  districtSharePct: string;
  topography: string;
  elevationMdpl: string;
  distanceDistrictKm: string;
  distanceRegencyKm: string;
  riceFieldHa: string;
  riverName: string;
  populationBps2023: number;
  maleBps2023: number;
  femaleBps2023: number;
  densityPerKm2: number;
  sexRatio: number;
  villageHeadName: string;
  dusunCountBps: number;
  kampungCountBps: number;
  rwCountBps: number;
  rtCountBps: number;
  dusunCountUpdateNote: string;
  expansionNote: string;
  verificationItems: VillageVerificationItem[];
}

export interface WeeklyReport {
  id: string;
  weekNumber: number;
  periodRange: string;
  participantCount: number;
  programsExecuted: string;
  achievementLevel: string;
  obstaclesAndSolutions: string;
  signDate: string;
  status: "Draft" | "Final";
  updatedAt: string;
}

export interface KknDatabase {
  settings: SiteSettings;
  members: Member[];
  proker: ProgramKerja[];
  journals: JournalEntry[];
  gallery: GalleryItem[];
  reports: ReportDoc[];
  weeklyReports: WeeklyReport[];
  village: VillageProfile;
}
