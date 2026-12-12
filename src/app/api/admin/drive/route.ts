import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import {
  extractGoogleDriveFolderId,
  toGoogleDriveImageUrl,
} from "@/lib/journal-media";

export interface DriveFolderItem {
  id: string;
  name: string;
}

export interface DriveImageItem {
  id: string;
  name: string;
  mimeType: string;
  thumbUrl: string;
  fullUrl: string;
  modifiedDate: string;
}

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const apiKey = (process.env.GOOGLE_DRIVE_API_KEY || "").trim();
  const { searchParams } = new URL(request.url);
  const rawFolderParam = (searchParams.get("folderId") || "").trim();

  const db = await getDatabase();
  const fallbackFolderRaw =
    db.settings.driveFolderUrl || process.env.GOOGLE_DRIVE_FOLDER_ID || "";

  const folderId =
    extractGoogleDriveFolderId(rawFolderParam) ||
    extractGoogleDriveFolderId(fallbackFolderRaw);

  if (!apiKey) {
    return NextResponse.json(
      {
        ok: false,
        code: "MISSING_API_KEY",
        error:
          "GOOGLE_DRIVE_API_KEY belum dipasang di Environment Variables server.",
        folderId: folderId || "",
      },
      { status: 200 }
    );
  }

  if (!folderId) {
    return NextResponse.json(
      {
        ok: false,
        code: "MISSING_FOLDER",
        error:
          "Link folder Google Drive belum diatur. Isi di Pengaturan atau tempel link folder Drive di atas.",
        folderId: "",
      },
      { status: 200 }
    );
  }

  try {
    const query = [
      `'${folderId.replace(/'/g, "")}' in parents`,
      "trashed = false",
      "(mimeType = 'application/vnd.google-apps.folder' or mimeType contains 'image/')",
    ].join(" and ");

    const apiUrl = new URL("https://www.googleapis.com/drive/v3/files");
    apiUrl.searchParams.set("q", query);
    apiUrl.searchParams.set(
      "fields",
      "files(id,name,mimeType,modifiedTime,createdTime)"
    );
    apiUrl.searchParams.set("orderBy", "folder,modifiedTime desc");
    apiUrl.searchParams.set("pageSize", "100");
    apiUrl.searchParams.set("supportsAllDrives", "true");
    apiUrl.searchParams.set("includeItemsFromAllDrives", "true");
    apiUrl.searchParams.set("key", apiKey);

    const res = await fetch(apiUrl.toString(), {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });

    const json = (await res.json().catch(() => ({}))) as {
      files?: Array<{
        id: string;
        name: string;
        mimeType: string;
        modifiedTime?: string;
        createdTime?: string;
      }>;
      error?: { message?: string; code?: number };
    };

    if (!res.ok) {
      const msg = json.error?.message || `Google Drive API HTTP ${res.status}`;
      return NextResponse.json(
        {
          ok: false,
          code: "DRIVE_API_ERROR",
          error:
            res.status === 404
              ? "Folder Google Drive tidak ditemukan atau belum diset ke 'Siapa saja yang memiliki link (Pelihat)'."
              : res.status === 403
                ? `Akses Google Drive ditolak (${msg}). Pastikan Google Drive API aktif dan folder diset publik.`
                : msg,
          folderId,
        },
        { status: 200 }
      );
    }

    const files = json.files ?? [];
    const folders: DriveFolderItem[] = [];
    const images: DriveImageItem[] = [];

    for (const f of files) {
      if (f.mimeType === "application/vnd.google-apps.folder") {
        folders.push({ id: f.id, name: f.name });
      } else if (f.mimeType.startsWith("image/")) {
        const iso = (f.createdTime || f.modifiedTime || "").slice(0, 10);
        images.push({
          id: f.id,
          name: f.name,
          mimeType: f.mimeType,
          thumbUrl: toGoogleDriveImageUrl(f.id, 600),
          fullUrl: toGoogleDriveImageUrl(f.id, 1600),
          modifiedDate: iso,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      folderId,
      folders,
      images,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        code: "NETWORK_ERROR",
        error:
          err instanceof Error
            ? err.message
            : "Gagal menghubungi Google Drive.",
        folderId,
      },
      { status: 200 }
    );
  }
}
