import { extractGoogleDriveFileId } from "@/lib/journal-media";

export interface LoadedDocImage {
  bytes: Uint8Array;
  docxType: "png" | "jpg";
  pdfFormat: "PNG" | "JPEG";
  dataUrl: string;
  width: number;
  height: number;
}

function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    const slice = bytes.subarray(i, Math.min(i + chunk, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToUint8(b64: string): Uint8Array {
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(b64, "base64"));
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function detectImageKind(bytes: Uint8Array): "png" | "jpeg" | "other" {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "png";
  }
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "jpeg";
  }
  return "other";
}

function parsePngDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 24 || detectImageKind(bytes) !== "png") return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const w = view.getUint32(16, false);
  const h = view.getUint32(20, false);
  return w > 0 && h > 0 ? { width: w, height: h } : null;
}

function parseJpegDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (detectImageKind(bytes) !== "jpeg") return null;
  let offset = 2;
  while (offset + 8 < bytes.length) {
    if (bytes[offset] !== 0xff) break;
    const marker = bytes[offset + 1];
    offset += 2;
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x00) continue;
    if (marker === 0xda) break;
    const len = (bytes[offset] << 8) | bytes[offset + 1];
    if (len < 2 || offset + len > bytes.length) break;
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof && len >= 7) {
      const h = (bytes[offset + 3] << 8) | bytes[offset + 4];
      const w = (bytes[offset + 5] << 8) | bytes[offset + 6];
      if (w > 0 && h > 0) return { width: w, height: h };
    }
    offset += len;
  }
  return null;
}

async function rasterizeViaCanvas(
  blobOrBytes: Uint8Array,
  mimeHint: string
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  if (typeof document === "undefined") return null;
  try {
    const safeBytes = new Uint8Array(blobOrBytes);
    const blob = new Blob([safeBytes.buffer], { type: mimeHint });
    const objUrl = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Image decode failed"));
        el.src = objUrl;
      });
      const width = img.naturalWidth || 800;
      const height = img.naturalHeight || 600;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, width, height);
      const pngBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (!pngBlob) return null;
      const bytes = new Uint8Array(await pngBlob.arrayBuffer());
      return { bytes, width, height };
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  } catch {
    return null;
  }
}

async function fetchUrlBytes(url: string): Promise<Uint8Array | null> {
  const driveId = extractGoogleDriveFileId(url);
  if (driveId && typeof window !== "undefined") {
    try {
      const proxyRes = await fetch(
        `/api/admin/drive/file?fileId=${encodeURIComponent(driveId)}`,
        { cache: "no-store" }
      );
      if (proxyRes.ok) {
        return new Uint8Array(await proxyRes.arrayBuffer());
      }
    } catch {
      // Fall back to direct URL below
    }
  }

  try {
    const directRes = await fetch(url, { cache: "force-cache" });
    if (directRes.ok) {
      return new Uint8Array(await directRes.arrayBuffer());
    }
  } catch {
    // Retry via authenticated proxy on browser CORS rejection
  }

  if (typeof window !== "undefined" && /^https?:\/\//i.test(url)) {
    try {
      const proxyRes = await fetch(
        `/api/admin/drive/file?url=${encodeURIComponent(url)}`,
        { cache: "no-store" }
      );
      if (proxyRes.ok) {
        return new Uint8Array(await proxyRes.arrayBuffer());
      }
    } catch {
      return null;
    }
  }

  return null;
}

/** Loads any local/uploaded/Drive/data image into PNG or JPEG bytes + pixel dimensions. */
export async function loadDocImageAsset(
  rawUrl: string
): Promise<LoadedDocImage | null> {
  const url = (rawUrl || "").trim();
  if (!url) return null;

  let bytes: Uint8Array | null = null;
  let dataMime = "image/png";

  if (url.startsWith("data:")) {
    const m = url.match(/^data:([^;]+);base64,([\s\S]+)$/);
    if (!m) return null;
    dataMime = m[1].toLowerCase();
    bytes = base64ToUint8(m[2].replace(/\s+/g, ""));
  } else {
    bytes = await fetchUrlBytes(url);
  }

  if (!bytes || bytes.length < 12) return null;

  const detected = detectImageKind(bytes);
  if (detected === "other") {
    const converted = await rasterizeViaCanvas(bytes, dataMime || "image/webp");
    if (!converted) return null;
    return {
      bytes: converted.bytes,
      docxType: "png",
      pdfFormat: "PNG",
      dataUrl: `data:image/png;base64,${uint8ToBase64(converted.bytes)}`,
      width: converted.width,
      height: converted.height,
    };
  }

  const dims =
    detected === "png"
      ? parsePngDimensions(bytes)
      : parseJpegDimensions(bytes);

  const width = dims?.width ?? 800;
  const height = dims?.height ?? 600;
  const mime = detected === "png" ? "image/png" : "image/jpeg";

  return {
    bytes,
    docxType: detected === "png" ? "png" : "jpg",
    pdfFormat: detected === "png" ? "PNG" : "JPEG",
    dataUrl: `data:${mime};base64,${uint8ToBase64(bytes)}`,
    width,
    height,
  };
}

/** Scales natural image pixels proportionally into [maxWidth, maxHeight]. */
export function fitImageDimensions(
  natW: number,
  natH: number,
  maxWidth: number,
  maxHeight: number
): { width: number; height: number } {
  const w = Math.max(1, natW);
  const h = Math.max(1, natH);
  const scale = Math.min(maxWidth / w, maxHeight / h, 100);
  return {
    width: Math.max(24, Math.round(w * scale)),
    height: Math.max(24, Math.round(h * scale)),
  };
}
