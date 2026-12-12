export type DriveFolderKey =
  | "surat-izin"
  | "surat-keluar"
  | "berita-acara"
  | "daftar-hadir"
  | "harian"
  | "mingguan"
  | "laporan-kegiatan";

export interface DriveTargetFolder {
  key: DriveFolderKey;
  label: string;
  pathLabel: string;
  defaultFolderId: string;
}

export const DRIVE_TARGET_FOLDERS: Record<DriveFolderKey, DriveTargetFolder> = {
  "surat-izin": {
    key: "surat-izin",
    label: "Surat Izin Anggota",
    pathLabel: "Sekretaris / Persuratan / Surat Izin",
    defaultFolderId: "1sC4N1ePu5OvH_3aOP9G9FpAm1wrX6wZ8",
  },
  "surat-keluar": {
    key: "surat-keluar",
    label: "Surat Keluar",
    pathLabel: "Sekretaris / Persuratan / Surat Keluar",
    defaultFolderId: "120tSLKLGEumfSMHXN6GLsP30LgvDM5Ru",
  },
  "berita-acara": {
    key: "berita-acara",
    label: "Berita Acara Kegiatan",
    pathLabel: "Sekretaris / LAPORAN KEGIATAN / BERITA ACARA",
    defaultFolderId: "1f83haSzPUY9GP9sYVXVxKpe-xtXVXCj5",
  },
  "daftar-hadir": {
    key: "daftar-hadir",
    label: "Daftar Hadir",
    pathLabel: "Sekretaris / DATA",
    defaultFolderId: "1HSw7V2S3R6qcNuPKFB6Ig6SKbq_Bnf04",
  },
  harian: {
    key: "harian",
    label: "Logbook Harian",
    pathLabel: "Sekretaris / LAPORAN KEGIATAN / HARIAN",
    defaultFolderId: "1btIeTseEaV6wlfQI0JQ5qz6zDAWvpckw",
  },
  mingguan: {
    key: "mingguan",
    label: "Laporan Mingguan",
    pathLabel: "Sekretaris / LAPORAN KEGIATAN / MINGGUAN",
    defaultFolderId: "1q9BMTigirv8fZg2CaH-MxormnuZtv-gB",
  },
  "laporan-kegiatan": {
    key: "laporan-kegiatan",
    label: "Matriks, Rencana & Tabel Kegiatan",
    pathLabel: "Sekretaris / LAPORAN KEGIATAN",
    defaultFolderId: "19fUEf3TDZfMLwiRCTAKARt_jD-RRQVRE",
  },
};

export const GOOGLE_APPS_SCRIPT_BRIDGE_CODE = `// Tempel di script.google.com menggunakan akun kknunsildesamuncang@gmail.com
// Jangan ubah nama fungsi doPost(e)

const SECRET_TOKEN = "KKN111-MUNCANG-2026"; // Boleh diganti, samakan dengan GOOGLE_DRIVE_UPLOAD_SECRET di Vercel
const DEFAULT_FOLDER_ID = "19fUEf3TDZfMLwiRCTAKARt_jD-RRQVRE";

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || "{}");

    if (SECRET_TOKEN && payload.secret !== SECRET_TOKEN) {
      return jsonResponse({ ok: false, error: "Token keamanan tidak cocok." });
    }

    const folderId = payload.folderId || DEFAULT_FOLDER_ID;
    const filename = String(payload.filename || "dokumen-kkn111.docx");
    const mimeType = String(
      payload.mimeType ||
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    const bytes = Utilities.base64Decode(String(payload.base64 || ""));
    const blob = Utilities.newBlob(bytes, mimeType, filename);

    const folder = DriveApp.getFolderById(folderId);

    // Jika file dengan nama yang persis sama sudah ada di folder, pindahkan versi lama ke Sampah agar tetap rapi
    const existing = folder.getFilesByName(filename);
    while (existing.hasNext()) {
      existing.next().setTrashed(true);
    }

    const created = folder.createFile(blob);
    return jsonResponse({
      ok: true,
      fileId: created.getId(),
      fileName: created.getName(),
      webViewLink: created.getUrl(),
      folderName: folder.getName(),
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
`;
