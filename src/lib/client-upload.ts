"use client";

export type ClientUploadFolder = "members" | "gallery" | "journals" | "reports";

async function safeParseJson(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    if (res.status === 413) {
      return {
        error:
          "Ukuran file terlalu besar untuk server (> 4,5 MB). Coba kompres foto atau unggah ulang.",
      };
    }
    return { error: text.slice(0, 180) || `HTTP ${res.status}` };
  }
}

function inferImageMime(file: File): string {
  const raw = (file.type || "").trim().toLowerCase();
  if (raw === "image/jpg" || raw === "image/pjpeg") return "image/jpeg";
  if (raw === "image/x-png") return "image/png";
  if (raw) return raw;
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".avif")) return "image/avif";
  if (lower.endsWith(".heic") || lower.endsWith(".heif")) return "image/heic";
  return "image/jpeg";
}

function loadHtmlImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Browser tidak dapat membaca gambar ini."));
    };
    img.src = objectUrl;
  });
}

/**
 * Optimizes large camera images (often 4–12 MB on mobile) to crisp web-sized
 * JPEG/WebP (< ~700 KB) before upload so previews and public pages load fast
 * and never hit payload caps. Preserves animated GIFs and small PNGs/WebPs.
 */
async function prepareImageForUpload(
  file: File,
  folder: Exclude<ClientUploadFolder, "reports">
): Promise<File> {
  const mime = inferImageMime(file);
  const isHeic =
    mime === "image/heic" ||
    mime === "image/heif" ||
    /\.(heic|heif)$/i.test(file.name);

  if (mime === "image/gif") {
    return file;
  }

  const maxDim = folder === "members" ? 900 : 1920;
  const skipResizeUnderBytes = folder === "members" ? 450 * 1024 : 1400 * 1024;

  // Try decoding via canvas; required for HEIC conversion or large photos
  let width = 0;
  let height = 0;
  let bitmap: ImageBitmap | null = null;
  let htmlImg: HTMLImageElement | null = null;

  try {
    if (typeof createImageBitmap === "function") {
      bitmap = await createImageBitmap(file);
      width = bitmap.width;
      height = bitmap.height;
    } else {
      htmlImg = await loadHtmlImage(file);
      width = htmlImg.naturalWidth;
      height = htmlImg.naturalHeight;
    }
  } catch {
    if (isHeic) {
      throw new Error(
        "Format foto HEIC dari iPhone belum bisa dibaca otomatis oleh browser ini. Ubah dulu ke JPG/PNG lalu unggah lagi."
      );
    }
    // Fall back to uploading original file if browser canvas decoding fails
    return file;
  }

  const needsResize = width > maxDim || height > maxDim;
  const needsCompress = file.size > skipResizeUnderBytes || isHeic || mime === "image/avif";

  if (!needsResize && !needsCompress && file.type) {
    bitmap?.close();
    return file;
  }

  try {
    const scale = needsResize ? Math.min(maxDim / width, maxDim / height) : 1;
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap?.close();
      return file;
    }

    if (bitmap) {
      ctx.drawImage(bitmap, 0, 0, targetW, targetH);
      bitmap.close();
      bitmap = null;
    } else if (htmlImg) {
      ctx.drawImage(htmlImg, 0, 0, targetW, targetH);
    }

    // Keep PNG transparency only if small & originally PNG; otherwise crisp JPEG
    const outputMime =
      mime === "image/png" && file.size < 2 * 1024 * 1024
        ? "image/png"
        : "image/jpeg";
    const quality = folder === "members" ? 0.86 : 0.85;

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputMime, quality)
    );

    if (!blob) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "foto";
    const nextExt = outputMime === "image/png" ? ".png" : ".jpg";
    return new File([blob], `${baseName}${nextExt}`, {
      type: outputMime,
      lastModified: Date.now(),
    });
  } finally {
    bitmap?.close();
  }
}

export async function uploadClientMedia(
  rawFile: File,
  folder: ClientUploadFolder
): Promise<{ url: string; sizeLabel: string }> {
  const file =
    folder === "reports"
      ? rawFile
      : await prepareImageForUpload(rawFile, folder);

  const mimeType =
    folder === "reports" ? file.type || "application/pdf" : inferImageMime(file);

  // Step 1: Request a direct signed upload URL (bypasses Vercel's 4.5 MB payload limit)
  try {
    const signRes = await fetch("/api/admin/upload/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileName: file.name,
        mimeType,
        fileSize: file.size,
        folder,
      }),
    });
    const signJson = await safeParseJson(signRes);

    if (!signRes.ok) {
      throw new Error(
        String(signJson.error || "Gagal memvalidasi berkas unggahan.")
      );
    }

    if (
      signJson.mode === "signed" &&
      typeof signJson.signedUrl === "string" &&
      typeof signJson.publicUrl === "string"
    ) {
      const contentType = String(signJson.contentType || mimeType);
      const putRes = await fetch(signJson.signedUrl, {
        method: "PUT",
        headers: {
          "Content-Type": contentType,
          "x-upsert": "false",
        },
        body: file,
      });

      if (putRes.ok) {
        return {
          url: signJson.publicUrl,
          sizeLabel: String(signJson.sizeLabel || ""),
        };
      }
      // If direct PUT fails for any network reason, fall through to server proxy below
    }
  } catch (err) {
    // Re-throw clear validation errors immediately (format/size/auth)
    if (err instanceof Error && !/fetch|network/i.test(err.message)) {
      throw err;
    }
  }

  // Step 2: Proxy fallback (/api/admin/upload — used in local mode or if direct PUT failed)
  const fd = new FormData();
  fd.append("file", file);
  fd.append("folder", folder);

  const res = await fetch("/api/admin/upload", {
    method: "POST",
    body: fd,
  });
  const json = await safeParseJson(res);
  if (!res.ok) {
    throw new Error(String(json.error || "Gagal mengunggah berkas."));
  }
  if (typeof json.url !== "string" || !json.url) {
    throw new Error("Server tidak mengembalikan URL berkas.");
  }
  return {
    url: json.url,
    sizeLabel: String(json.sizeLabel || ""),
  };
}
