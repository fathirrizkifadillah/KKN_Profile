import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const GDOC_MIME = "application/vnd.google-apps.document";

const ALLOWED_PROXY_HOSTS = [
  "supabase.co",
  "supabase.in",
  "drive.google.com",
  "lh3.googleusercontent.com",
  "docs.google.com",
];

function isAllowedImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_PROXY_HOSTS.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`)
    );
  } catch {
    return false;
  }
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "");
}

async function tryAppsScriptRead(
  fileId: string,
  mimeType: string
): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
  const webhookUrl = (process.env.GOOGLE_DRIVE_UPLOAD_WEBHOOK_URL || "").trim();
  if (!webhookUrl) return null;
  const secret = (process.env.GOOGLE_DRIVE_UPLOAD_SECRET || "").trim();
  try {
    const upstream = await fetch(webhookUrl, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "read",
        secret,
        fileId,
        mimeType,
      }),
    });
    if (!upstream.ok) return null;
    const json = (await upstream.json()) as {
      ok?: boolean;
      base64?: string;
      mimeType?: string;
    };
    if (!json.ok || !json.base64) return null;
    return {
      bytes: new Uint8Array(Buffer.from(json.base64, "base64")),
      mimeType: json.mimeType || DOCX_MIME,
    };
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rawFileId = (searchParams.get("fileId") || "").trim();
  const mimeType = (searchParams.get("mimeType") || "").trim();
  const externalUrl = (searchParams.get("url") || "").trim();

  // Case 1: Safe allowlisted image proxy (avoids browser canvas/fetch CORS tainting)
  if (externalUrl) {
    if (!isAllowedImageUrl(externalUrl)) {
      return NextResponse.json(
        { error: "URL media eksternal tidak diizinkan." },
        { status: 400 }
      );
    }
    try {
      const upstream = await fetch(externalUrl, { cache: "no-store" });
      if (!upstream.ok) {
        return NextResponse.json(
          { error: `Gagal mengunduh gambar (${upstream.status}).` },
          { status: 502 }
        );
      }
      const ctype = upstream.headers.get("content-type") || "image/jpeg";
      if (!ctype.startsWith("image/")) {
        return NextResponse.json(
          { error: "Berkas bukan gambar." },
          { status: 400 }
        );
      }
      const buf = await upstream.arrayBuffer();
      return new NextResponse(buf, {
        status: 200,
        headers: {
          "Content-Type": ctype,
          "Cache-Control": "no-store",
        },
      });
    } catch {
      return NextResponse.json(
        { error: "Gagal mengambil gambar dari server tujuan." },
        { status: 502 }
      );
    }
  }

  // Case 2: Fetch Drive file binary (or Google Docs exported as .docx)
  const fileId = sanitizeId(rawFileId);
  if (!fileId) {
    return NextResponse.json(
      { error: "Parameter fileId atau url diperlukan." },
      { status: 400 }
    );
  }

  const apiKey = (process.env.GOOGLE_DRIVE_API_KEY || "").trim();
  const isGoogleDoc = mimeType === GDOC_MIME;

  if (apiKey) {
    const driveEndpoint = isGoogleDoc
      ? `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/export?mimeType=${encodeURIComponent(DOCX_MIME)}&key=${encodeURIComponent(apiKey)}`
      : `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true&key=${encodeURIComponent(apiKey)}`;

    try {
      const res = await fetch(driveEndpoint, { cache: "no-store" });
      if (res.ok) {
        const buf = await res.arrayBuffer();
        const contentType = isGoogleDoc
          ? DOCX_MIME
          : res.headers.get("content-type") || "application/octet-stream";
        return new NextResponse(buf, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Cache-Control": "no-store",
          },
        });
      }
    } catch {
      // Fall through to Apps Script fallback below
    }
  }

  // Fallback for private folders via updated Apps Script bridge
  const fromBridge = await tryAppsScriptRead(fileId, mimeType);
  if (fromBridge) {
    return new NextResponse(Buffer.from(fromBridge.bytes), {
      status: 200,
      headers: {
        "Content-Type": fromBridge.mimeType,
        "Cache-Control": "no-store",
      },
    });
  }

  // Fallback for image thumbnail if Drive API key lacks access
  if (!mimeType || mimeType.startsWith("image/")) {
    try {
      const thumbRes = await fetch(
        `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1600`,
        { cache: "no-store" }
      );
      const thumbType = thumbRes.headers.get("content-type") || "";
      if (thumbRes.ok && thumbType.startsWith("image/")) {
        return new NextResponse(await thumbRes.arrayBuffer(), {
          status: 200,
          headers: {
            "Content-Type": thumbType,
            "Cache-Control": "no-store",
          },
        });
      }
    } catch {
      // Ignore
    }
  }

  return NextResponse.json(
    {
      error:
        "File tidak dapat diunduh dari Drive. Pastikan akses folder diset 'Siapa saja yang memiliki link (Pelihat)' atau perbarui Apps Script lewat menu Hubungkan Drive.",
    },
    { status: 502 }
  );
}
