export const MAX_JOURNAL_PHOTOS = 3;

/**
 * Extracts a Google Drive file ID from common share/view/thumbnail URLs.
 */
export function extractGoogleDriveFileId(input: string): string | null {
  const trimmed = (input || "").trim();
  if (!trimmed) return null;

  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,})/i,
    /drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*\bid=([a-zA-Z0-9_-]{10,})/i,
    /lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,})/i,
  ];

  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m?.[1]) return m[1];
  }
  return null;
}

/**
 * Extracts a Google Drive folder ID from a folder share link or raw ID.
 */
export function extractGoogleDriveFolderId(input: string): string | null {
  const trimmed = (input || "").trim();
  if (!trimmed) return null;

  const patterns = [
    /drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]{10,})/i,
    /drive\.google\.com\/folderview\?[^#]*\bid=([a-zA-Z0-9_-]{10,})/i,
  ];

  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m?.[1]) return m[1];
  }

  if (/^[a-zA-Z0-9_-]{15,}$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

/**
 * Builds a reliable public image URL for a Google Drive file.
 * Uses Google's official thumbnail endpoint (sz=w1600) which avoids
 * drive.google.com/uc cookie/hotlink blocks for publicly shared files.
 */
export function toGoogleDriveImageUrl(fileId: string, width = 1600): string {
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w${width}`;
}

/**
 * Normalizes any pasted photo URL (converting Google Drive share links
 * automatically into direct renderable image URLs).
 */
export function normalizePhotoUrlInput(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return toGoogleDriveImageUrl(driveId, 1600);
  }

  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  ) {
    return trimmed;
  }
  return "";
}

/**
 * Parses `JournalEntry.coverImage` into an array of 0..3 image URLs.
 * Backwards-compatible with single-URL strings and JSON-encoded string arrays.
 */
export function parseJournalImages(raw?: string | null): string[] {
  const trimmed = (raw || "").trim();
  if (!trimmed) return [];

  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed
          .map((item) => (typeof item === "string" ? item.trim() : ""))
          .filter(Boolean)
          .slice(0, MAX_JOURNAL_PHOTOS);
      }
    } catch {
      // Fall through to single URL
    }
  }

  return [trimmed];
}

/**
 * Serializes 0..3 journal image URLs back into `JournalEntry.coverImage`.
 * Keeps 1-photo entries as a plain URL string for maximum compatibility.
 */
export function serializeJournalImages(urls: string[]): string {
  const cleaned = Array.from(
    new Set(urls.map((u) => u.trim()).filter(Boolean))
  ).slice(0, MAX_JOURNAL_PHOTOS);

  if (cleaned.length === 0) return "";
  if (cleaned.length === 1) return cleaned[0];
  return JSON.stringify(cleaned);
}
