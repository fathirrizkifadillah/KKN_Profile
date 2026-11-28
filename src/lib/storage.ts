import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";
import { createServiceSupabase } from "@/lib/supabase/server";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const ALLOWED_DOC_TYPES = new Set(["application/pdf"]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_DOC_BYTES = 15 * 1024 * 1024; // 15 MB

function getSafeExtension(fileName: string, mimeType: string): string {
  const mimeMap: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "application/pdf": ".pdf",
  };
  if (mimeMap[mimeType]) return mimeMap[mimeType];
  const ext = path.extname(fileName).toLowerCase().replace(/[^a-z0-9.]/g, "");
  return ext || ".bin";
}

export async function saveUploadedFile(
  file: File,
  folder: "members" | "gallery" | "journals" | "reports"
): Promise<{ url: string; sizeLabel: string }> {
  const isDoc = folder === "reports";
  const allowed = isDoc ? ALLOWED_DOC_TYPES : ALLOWED_IMAGE_TYPES;
  const maxBytes = isDoc ? MAX_DOC_BYTES : MAX_IMAGE_BYTES;

  if (!allowed.has(file.type)) {
    throw new Error(
      isDoc
        ? "Format file laporan harus berupa PDF (.pdf)."
        : "Format gambar harus JPG, PNG, WebP, atau GIF."
    );
  }

  if (file.size > maxBytes) {
    throw new Error(
      isDoc
        ? "Ukuran file PDF maksimal 15 MB."
        : "Ukuran gambar maksimal 5 MB."
    );
  }

  const ext = getSafeExtension(file.name, file.type);
  const stamp = Date.now();
  const rand = crypto.randomBytes(4).toString("hex");
  const filename = `${folder}-${stamp}-${rand}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const sizeKb = Math.max(1, Math.round(file.size / 1024));
  const sizeLabel =
    sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;

  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceSupabase();
    const objectPath = `${folder}/${filename}`;
    const { error } = await supabase.storage
      .from("kkn-media")
      .upload(objectPath, buffer, {
        contentType: file.type,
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
