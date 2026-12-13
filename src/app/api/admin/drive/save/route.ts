import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  DRIVE_TARGET_FOLDERS,
  type DriveFolderKey,
} from "@/lib/drive-folders";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const webhookUrl = (process.env.GOOGLE_DRIVE_UPLOAD_WEBHOOK_URL || "").trim();
  const hasSecret = Boolean((process.env.GOOGLE_DRIVE_UPLOAD_SECRET || "").trim());

  return NextResponse.json({
    ok: true,
    configured: Boolean(webhookUrl),
    hasSecret,
    folders: Object.values(DRIVE_TARGET_FOLDERS),
  });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const webhookUrl = (process.env.GOOGLE_DRIVE_UPLOAD_WEBHOOK_URL || "").trim();
  if (!webhookUrl) {
    return NextResponse.json(
      {
        ok: false,
        code: "MISSING_WEBHOOK",
        error:
          "Simpan ke Google Drive belum dihubungkan. Klik 'Hubungkan Simpan ke Drive' untuk memasang Google Apps Script dalam 2 menit.",
      },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json()) as {
      filename?: string;
      folderKey?: DriveFolderKey;
      folderIdOverride?: string;
      mimeType?: string;
      base64?: string;
    };

    const filename = String(body.filename || "").trim();
    const base64 = String(body.base64 || "").trim();
    if (!filename || !base64) {
      return NextResponse.json(
        { error: "Nama berkas dan konten dokumen diperlukan." },
        { status: 400 }
      );
    }

    const folderCfg =
      (body.folderKey && DRIVE_TARGET_FOLDERS[body.folderKey]) ||
      DRIVE_TARGET_FOLDERS["laporan-kegiatan"];
    const targetFolderId =
      String(body.folderIdOverride || "").trim() || folderCfg.defaultFolderId;

    const secret = (process.env.GOOGLE_DRIVE_UPLOAD_SECRET || "").trim();

    const upstream = await fetch(webhookUrl, {
      method: "POST",
      redirect: "follow",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify({
        secret,
        folderId: targetFolderId,
        filename,
        mimeType:
          body.mimeType ||
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        base64,
      }),
    });

    const rawText = await upstream.text();
    let parsed: {
      ok?: boolean;
      error?: string;
      fileId?: string;
      fileName?: string;
      webViewLink?: string;
      folderName?: string;
    } = {};

    try {
      parsed = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Respon Apps Script tidak terbaca. Pastikan deployment diset 'Who has access: Anyone' dan URL diakhiri /exec.",
        },
        { status: 502 }
      );
    }

    if (!upstream.ok || !parsed.ok) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error ||
            `Gagal menyimpan ke Google Drive (HTTP ${upstream.status}).`,
        },
        { status: 502 }
      );
    }

    const overrideId = String(body.folderIdOverride || "").trim();
    const isCustomFolder =
      Boolean(overrideId) && overrideId !== folderCfg.defaultFolderId;
    const resolvedFolderName = parsed.folderName || folderCfg.label;

    return NextResponse.json({
      ok: true,
      fileId: parsed.fileId || "",
      fileName: parsed.fileName || filename,
      webViewLink: parsed.webViewLink || "",
      folderName: resolvedFolderName,
      folderPath: isCustomFolder ? resolvedFolderName : folderCfg.pathLabel,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Gagal menghubungi layanan Google Drive.",
      },
      { status: 500 }
    );
  }
}
