import { MUNCANG_LOCATIONS } from "@/lib/seed-data";

export const GENERAL_LOCATIONS: string[] = [
  "Kampus 1 Universitas Siliwangi, Tasikmalaya",
  "Kampus 2 Mugarsari, Universitas Siliwangi",
  "Kota Tasikmalaya",
  "Online / Rapat Daring",
];

const MAP_MARKER = " |map: ";
const MUNCANG_SET = new Set(MUNCANG_LOCATIONS.map((l) => l.toLowerCase()));
const PRESET_SET = new Set(
  [...MUNCANG_LOCATIONS, ...GENERAL_LOCATIONS].map((l) => l.toLowerCase())
);

export interface ParsedLocation {
  label: string;
  mapUrl: string;
}

export function sanitizeMapsUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(
      trimmed.startsWith("http://") || trimmed.startsWith("https://")
        ? trimmed
        : `https://${trimmed}`
    );
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    return parsed.toString();
  } catch {
    return "";
  }
}

export function splitLocationRaw(raw?: string | null): ParsedLocation {
  const text = raw ?? "";
  if (!text) return { label: "", mapUrl: "" };
  const idx = text.lastIndexOf(MAP_MARKER);
  if (idx === -1) {
    return { label: text, mapUrl: "" };
  }
  return {
    label: text.slice(0, idx),
    mapUrl: text.slice(idx + MAP_MARKER.length),
  };
}

export function joinLocationRaw(label: string, mapUrl?: string): string {
  const safeLabel = label.replaceAll(MAP_MARKER, " ");
  const safeUrl = mapUrl ?? "";
  if (!safeUrl) return safeLabel;
  return `${safeLabel}${MAP_MARKER}${safeUrl}`;
}

export function parseLocation(raw?: string | null): ParsedLocation {
  const { label, mapUrl } = splitLocationRaw(raw);
  const cleanLabel = label.trim();
  const cleanUrl = sanitizeMapsUrl(mapUrl);
  if (!cleanLabel && !cleanUrl) return { label: "", mapUrl: "" };
  return { label: cleanLabel || "Lokasi Tersemat", mapUrl: cleanUrl };
}

export function formatLocationValue(label: string, mapUrl?: string): string {
  const cleanLabel = label.trim();
  const cleanUrl = sanitizeMapsUrl((mapUrl ?? "").trim());
  if (!cleanUrl) return cleanLabel;
  return `${cleanLabel || "Lokasi Tersemat"}${MAP_MARKER}${cleanUrl}`;
}

export function normalizeLocationValue(raw?: string | null): string {
  const { label, mapUrl } = splitLocationRaw(raw);
  return formatLocationValue(label, mapUrl);
}

export function isPresetLocation(label: string): boolean {
  return PRESET_SET.has(label.trim().toLowerCase());
}

export function isMuncangLocation(label: string): boolean {
  return MUNCANG_SET.has(label.trim().toLowerCase());
}

export function isOnlineLocation(label: string): boolean {
  const lower = label.toLowerCase();
  return (
    lower.includes("online") ||
    lower.includes("daring") ||
    lower.includes("zoom") ||
    lower.includes("google meet") ||
    lower.includes("gmeet") ||
    lower.includes("discord") ||
    lower.includes("virtual")
  );
}

export function buildGoogleMapsSearchUrl(label: string): string {
  const clean = label.trim();
  if (!clean) {
    return "https://www.google.com/maps/search/?api=1&query=Tasikmalaya";
  }
  const query = isMuncangLocation(clean)
    ? `${clean}, Kecamatan Sodonghilir, Kabupaten Tasikmalaya`
    : clean;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function extractPlaceFromMapsUrl(urlStr: string): string {
  try {
    const u = new URL(urlStr);
    const qParam = u.searchParams.get("q") || u.searchParams.get("query");
    if (qParam && !/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(qParam.trim())) {
      return decodeURIComponent(qParam.replace(/\+/g, " ")).trim();
    }
    const placeMatch = u.pathname.match(/\/maps\/place\/([^/]+)/i);
    if (placeMatch?.[1]) {
      return decodeURIComponent(placeMatch[1].replace(/\+/g, " ")).trim();
    }
    const searchMatch = u.pathname.match(/\/maps\/search\/([^/]+)/i);
    if (searchMatch?.[1]) {
      return decodeURIComponent(searchMatch[1].replace(/\+/g, " ")).trim();
    }
  } catch {
    // Ignore invalid URL
  }
  return "";
}

export function extractCoordsFromMapsUrl(
  urlStr: string
): { lat: string; lng: string } | null {
  if (!urlStr) return null;
  const atMatch = urlStr.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) return { lat: atMatch[1], lng: atMatch[2] };

  const pbMatch = urlStr.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (pbMatch) return { lat: pbMatch[1], lng: pbMatch[2] };

  try {
    const u = new URL(urlStr);
    const q = u.searchParams.get("q") || u.searchParams.get("ll") || "";
    const qCoords = q.match(/^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/);
    if (qCoords) return { lat: qCoords[1], lng: qCoords[2] };
  } catch {
    // Ignore invalid URL
  }
  return null;
}

export function buildGoogleMapsEmbedUrl(
  mapUrl: string,
  fallbackAddress: string
): string {
  const coords = extractCoordsFromMapsUrl(mapUrl);
  if (coords) {
    return `https://www.google.com/maps?q=${coords.lat},${coords.lng}&z=16&output=embed`;
  }
  const place = mapUrl ? extractPlaceFromMapsUrl(mapUrl) : "";
  const query =
    place ||
    fallbackAddress.trim() ||
    "Desa Muncang, Sodonghilir, Tasikmalaya";
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
}

export function isShortMapsUrl(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    const host = u.hostname.toLowerCase();
    return (
      host === "maps.app.goo.gl" ||
      (host === "goo.gl" && u.pathname.startsWith("/maps"))
    );
  } catch {
    return false;
  }
}
