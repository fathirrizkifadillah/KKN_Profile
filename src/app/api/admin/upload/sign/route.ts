import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { createSignedUploadSlot, type UploadFolder } from "@/lib/storage";

const ALLOWED_FOLDERS = new Set<UploadFolder>([
  "members",
  "gallery",
  "journals",
  "reports",
]);

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      fileName?: string;
      mimeType?: string;
      fileSize?: number;
      folder?: string;
    };

    const folderRaw = String(body.folder || "gallery") as UploadFolder;
    const folder: UploadFolder = ALLOWED_FOLDERS.has(folderRaw)
      ? folderRaw
      : "gallery";

    const slot = await createSignedUploadSlot({
      fileName: String(body.fileName || "upload.jpg"),
      mimeType: String(body.mimeType || ""),
      fileSize: Number(body.fileSize || 0),
      folder,
    });

    return NextResponse.json({ ok: true, ...slot });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal menyiapkan unggahan berkas.",
      },
      { status: 400 }
    );
  }
}
