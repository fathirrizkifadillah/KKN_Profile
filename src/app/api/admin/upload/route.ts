import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { saveUploadedFile } from "@/lib/storage";

const ALLOWED_FOLDERS = new Set(["members", "gallery", "journals", "reports"]);

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") || "gallery");
    const folder = ALLOWED_FOLDERS.has(folderRaw)
      ? (folderRaw as "members" | "gallery" | "journals" | "reports")
      : "gallery";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File tidak ditemukan dalam permintaan." },
        { status: 400 }
      );
    }

    const uploaded = await saveUploadedFile(file, folder);
    return NextResponse.json({ ok: true, ...uploaded });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal mengunggah berkas." },
      { status: 400 }
    );
  }
}
