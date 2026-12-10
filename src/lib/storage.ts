import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";
import { createServiceSupabase } from "@/lib/supabase/server";

export type UploadFolder = "members" | "gallery" | "journals" | "reports";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const ALLOWED_DOC_TYPES = new Set(["application/pdf"]);

const MAX_IMAGE_BYTES = 12 * 1024 * 1024; // 12 MB (direct signed upload / compressed client upload)
const MAX_DOC_BYTES = 15 * 1024 * 1024; // 15 MB

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".jfif": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".pdf": "application/pdf",
};

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
  "application/pdf": ".pdf",
};

export function normalizeMimeType(fileName: string, rawMimeType?: string): string {
  const cleaned = (rawMimeType || "").trim().toLowerCase();
  if (cleaned === "image/jpg" || cleaned === "image/pjpeg") return "image/jpeg";
  if (cleaned === "image/x-png") return "image/png";
  if (cleaned && (ALLOWED_IMAGE_TYPES.has(cleaned) || ALLOWED_DOC_TYPES.has(cleaned))) {
    return cleaned;
  }

  const ext = path.extname(fileName || "").toLowerCase();
  if (EXT_TO_MIME[ext]) {
    return EXT_TO_MIME[ext];
  }
  return cleaned;
}

export function formatFileSizeLabel(bytes: number): string {
  const sizeKb = Math.max(1, Math.round(bytes / 1024));
  return sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
}

export function validateUploadMeta(
  fileName: string,
  rawMimeType: string,
  fileSize: number,
  folder: UploadFolder
): { contentType: string; ext: string; sizeLabel: string } {
  const isDoc = folder === "reports";
  const contentType = normalizeMimeType(fileName, rawMimeType);
  const allowed = isDoc ? ALLOWED_DOC_TYPES : ALLOWED_IMAGE_TYPES;
  const maxBytes = isDoc ? MAX_DOC_BYTES : MAX_IMAGE_BYTES;

  if (
    !isDoc &&
    (contentType === "image/heic" ||
      contentType === "image/heif" ||
      /\.(heic|heif)$/i.test(fileName || ""))
  ) {
    throw new Error(
      "Format foto HEIC/HEIF belum didukung langsung oleh web. Silakan simpan/ekspor sebagai JPG atau PNG terlebih dahulu."
    );
  }

  if (!allowed.has(contentType)) {
    throw new Error(
      isDoc
        ? "Format file laporan harus berupa PDF (.pdf)."
        : "Format gambar harus JPG, PNG, WebP, GIF, atau AVIF."
    );
  }

  if (!Number.isFinite(fileSize) || fileSize <= 0) {
    throw new Error("Ukuran berkas tidak valid atau berkas kosong.");
  }

  if (fileSize > maxBytes) {
    throw new Error(
      isDoc
        ? "Ukuran file PDF maksimal 15 MB."
        : "Ukuran gambar maksimal 12 MB."
    );
  }

  const ext = MIME_TO_EXT[contentType] || ".bin";
  return {
    contentType,
    ext,
    sizeLabel: formatFileSizeLabel(fileSize),
  };
}

export async function createSignedUploadSlot(params: {
  fileName: string;
  mimeType: string;
  fileSize: number;
  folder: UploadFolder;
}): Promise<
  | {
      mode: "signed";
      signedUrl: string;
      publicUrl: string;
      contentType: string;
      sizeLabel: string;
    }
  | {
      mode: "proxy";
      contentType: string;
      sizeLabel: string;
    }
> {
  const { contentType, ext, sizeLabel } = validateUploadMeta(
    params.fileName,
    params.mimeType,
    params.fileSize,
    params.folder
  );

  if (!isSupabaseAdminConfigured()) {
    return { mode: "proxy", contentType, sizeLabel };
  }

  const stamp = Date.now();
  const rand = crypto.randomBytes(4).toString("hex");
  const filename = `${params.folder}-${stamp}-${rand}${ext}`;
  const objectPath = `${params.folder}/${filename}`;

  const supabase = createServiceSupabase();
  const { data, error } = await supabase.storage
    .from("kkn-media")
    .createSignedUploadUrl(objectPath);

  if (error || !data?.signedUrl) {
    throw new Error(
      `Gagal menyiapkan unggahan ke Supabase Storage: ${error?.message || "URL tidak tersedia"}`
    );
  }

  const { data: pub } = supabase.storage
    .from("kkn-media")
    .getPublicUrl(objectPath);

  return {
    mode: "signed",
    signedUrl: data.signedUrl,
    publicUrl: pub.publicUrl,
    contentType,
    sizeLabel,
  };
}

export async function saveUploadedFile(
  file: File,
  folder: UploadFolder
): Promise<{ url: string; sizeLabel: string }> {
  const { contentType, ext, sizeLabel } = validateUploadMeta(
    file.name,
    file.type,
    file.size,
    folder
  );

  const stamp = Date.now();
  const rand = crypto.randomBytes(4).toString("hex");
  const filename = `${folder}-${stamp}-${rand}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceSupabase();
    const objectPath = `${folder}/${filename}`;
    const { error } = await supabase.storage
      .from("kkn-media")
      .upload(objectPath, buffer, {
        contentType,
        upsert: false,
      });

    if (error) {
      throw new Error(`Gagal mengunggah ke Supabase Storage: ${error.message}`);
    }

    const { data } = supabase.storage.from("kkn-media").getPublicUrl(objectPath);
    return { url: data.publicUrl, sizeLabel };
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
  await fs.mkdir(uploadDir, { recursive: true });
  const filePath = path.join(uploadDir, filename);
  await fs.writeFile(filePath, buffer);

  return {
    url: `/uploads/${folder}/${filename}`,
    sizeLabel,
  };
}
