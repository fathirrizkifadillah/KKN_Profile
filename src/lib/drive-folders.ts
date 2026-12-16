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

export const DRIVE_ROOT_FOLDER_ID = "1mQvfBEgniP9cZNoGmJVD9Ce3Jh1Nfm5Y";

export interface DriveQuickFolderOption {
  id: string;
  label: string;
  pathLabel: string;
  group: "Sekretaris" | "Divisi & Utama";
}

export const DRIVE_FOLDER_QUICK_PICKS: DriveQuickFolderOption[] = [
  {
    id: "1sC4N1ePu5OvH_3aOP9G9FpAm1wrX6wZ8",
    label: "Surat Izin",
    pathLabel: "Sekretaris / Persuratan / Surat Izin",
    group: "Sekretaris",
  },
  {
    id: "120tSLKLGEumfSMHXN6GLsP30LgvDM5Ru",
    label: "Surat Keluar",
    pathLabel: "Sekretaris / Persuratan / Surat Keluar",
    group: "Sekretaris",
  },
  {
    id: "1f83haSzPUY9GP9sYVXVxKpe-xtXVXCj5",
    label: "Berita Acara",
    pathLabel: "Sekretaris / LAPORAN KEGIATAN / BERITA ACARA",
    group: "Sekretaris",
  },
  {
    id: "1HSw7V2S3R6qcNuPKFB6Ig6SKbq_Bnf04",
    label: "DATA (Daftar Hadir & Profil)",
    pathLabel: "Sekretaris / DATA",
    group: "Sekretaris",
  },
  {
    id: "1btIeTseEaV6wlfQI0JQ5qz6zDAWvpckw",
    label: "HARIAN (Logbook Harian)",
    pathLabel: "Sekretaris / LAPORAN KEGIATAN / HARIAN",
    group: "Sekretaris",
  },
  {
    id: "1q9BMTigirv8fZg2CaH-MxormnuZtv-gB",
    label: "MINGGUAN (Laporan Mingguan)",
    pathLabel: "Sekretaris / LAPORAN KEGIATAN / MINGGUAN",
    group: "Sekretaris",
  },
  {
    id: "19fUEf3TDZfMLwiRCTAKARt_jD-RRQVRE",
    label: "LAPORAN KEGIATAN (Matriks & Rencana)",
    pathLabel: "Sekretaris / LAPORAN KEGIATAN",
    group: "Sekretaris",
  },
  {
    id: "1e80j4YCYOMd0LQ0p5HfPHwMHuBiNP9jB",
    label: "LAPORAN FINAL",
    pathLabel: "Sekretaris / LAPORAN KEGIATAN / LAPORAN FINAL",
    group: "Sekretaris",
  },
  {
    id: "16UpIc25JFHPrA8C0h1med0jmtjg8MaXO",
    label: "Persuratan (Induk)",
    pathLabel: "Sekretaris / Persuratan",
    group: "Sekretaris",
  },
  {
    id: "1XlD4MednjX8VKbiHux9Lp31JaIWp1wxv",
    label: "TEMPLATE Sekretaris",
    pathLabel: "Sekretaris / TEMPLATE",
    group: "Sekretaris",
  },
  {
    id: "1s1QmHQv3lRDPkM8uNajxiZWt7b21sj1E",
    label: "Folder Utama Sekretaris",
    pathLabel: "Sekretaris",
    group: "Sekretaris",
  },
  {
    id: "1mQvfBEgniP9cZNoGmJVD9Ce3Jh1Nfm5Y",
    label: "Folder Utama KKN 111 Muncang",
    pathLabel: "Folder KKN 111 Muncang",
    group: "Divisi & Utama",
  },
  {
    id: "1yRa0xgqlEOYt3sVVwdO_uRyiaKJ_Rv5T",
    label: "Divisi Acara",
    pathLabel: "Folder KKN 111 Muncang / Acara",
    group: "Divisi & Utama",
  },
  {
    id: "1PM_7aWy-NRlR0_QeaxXsRAl3V3o3dXPh",
    label: "Bendahara",
    pathLabel: "Folder KKN 111 Muncang / Bendahara",
    group: "Divisi & Utama",
  },
  {
    id: "1MELCC89Gr8op6TTWu0995ffoWY4rt0vL",
    label: "Divisi Deklog",
    pathLabel: "Folder KKN 111 Muncang / Deklog",
    group: "Divisi & Utama",
  },
  {
    id: "1ntYk0FMxxN9YoXiD-gNXMIkUOIXQW8Xv",
    label: "Divisi Humas",
    pathLabel: "Folder KKN 111 Muncang / Humas",
    group: "Divisi & Utama",
  },
  {
    id: "1-sWcB719aefpqBKSJmMSPuvUUqDnhJPb",
    label: "Divisi Konsumsi",
    pathLabel: "Folder KKN 111 Muncang / Konsumsi",
    group: "Divisi & Utama",
  },
  {
    id: "1c_hrge3jCBqyl3o-eslzb-YMP4ssJGL0",
    label: "Divisi PDD",
    pathLabel: "Folder KKN 111 Muncang / PDD",
    group: "Divisi & Utama",
  },
];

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

    // Mode baca file untuk fitur Buka & Edit dari Drive
    if (payload.action === "read" && payload.fileId) {
      const file = DriveApp.getFileById(String(payload.fileId));
      const mime = file.getMimeType();
      if (mime === MimeType.GOOGLE_DOCS) {
        const exportUrl =
          "https://docs.google.com/document/d/" +
          encodeURIComponent(file.getId()) +
          "/export?format=docx";
        const resp = UrlFetchApp.fetch(exportUrl, {
          headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() },
        });
        return jsonResponse({
          ok: true,
          fileName: file.getName(),
          mimeType:
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          base64: Utilities.base64Encode(resp.getContent()),
        });
      }
      const blob = file.getBlob();
      return jsonResponse({
        ok: true,
        fileName: file.getName(),
        mimeType: mime,
        base64: Utilities.base64Encode(blob.getBytes()),
      });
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
