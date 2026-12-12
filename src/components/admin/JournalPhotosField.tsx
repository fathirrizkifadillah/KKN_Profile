"use client";

import { useState } from "react";
import {
  GoogleDriveLogo,
  LinkSimple,
  Star,
  Trash,
  UploadSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import { DrivePhotoPickerModal } from "@/components/admin/DrivePhotoPickerModal";
import { uploadClientMedia } from "@/lib/client-upload";
import {
  MAX_JOURNAL_PHOTOS,
  normalizePhotoUrlInput,
  parseJournalImages,
  serializeJournalImages,
} from "@/lib/journal-media";

export function JournalPhotosField({
  value,
  onChange,
  onUploadingChange,
  onNotify,
  driveFolderUrl,
}: {
  value: string;
  onChange: (nextSerialized: string) => void;
  onUploadingChange?: (busy: boolean) => void;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
  driveFolderUrl?: string;
}) {
  const photos = parseJournalImages(value);
  const remainingSlots = Math.max(0, MAX_JOURNAL_PHOTOS - photos.length);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [driveOpen, setDriveOpen] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkDraft, setLinkDraft] = useState("");

  function commitPhotos(nextList: string[]) {
    onChange(serializeJournalImages(nextList));
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (files.length === 0) return;

    const batch = files.slice(0, remainingSlots);
    if (batch.length === 0) {
      onNotify(`Maksimal ${MAX_JOURNAL_PHOTOS} foto per cerita harian.`, "err");
      return;
    }

    setUploadError("");
    setUploading(true);
    onUploadingChange?.(true);

    try {
      const uploadedUrls: string[] = [];
      for (const file of batch) {
        const res = await uploadClientMedia(file, "journals");
        uploadedUrls.push(res.url);
      }
      commitPhotos([...photos, ...uploadedUrls]);
      onNotify(
        uploadedUrls.length > 1
          ? `${uploadedUrls.length} foto berhasil diunggah.`
          : "Foto berhasil diunggah."
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengunggah foto.";
      setUploadError(msg);
      onNotify(msg, "err");
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  }

  function handleAddLink() {
    const normalized = normalizePhotoUrlInput(linkDraft);
    if (!normalized) {
      setUploadError(
        "Tautan foto tidak valid. Gunakan link Google Drive atau URL gambar (https://...)."
      );
      return;
    }
    setUploadError("");
    commitPhotos([...photos, normalized]);
    setLinkDraft("");
    setShowLinkInput(false);
    onNotify("Foto dari tautan berhasil ditambahkan.");
  }

  function makePrimary(idx: number) {
    if (idx <= 0 || idx >= photos.length) return;
    const picked = photos[idx];
    const next = [picked, ...photos.filter((_, i) => i !== idx)];
    commitPhotos(next);
  }

  function removeAt(idx: number) {
    commitPhotos(photos.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-2.5 md:col-span-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label className="block text-xs font-semibold text-ink">
          Foto Dokumentasi Cerita Harian (maks. {MAX_JOURNAL_PHOTOS} foto)
        </label>
        <span className="font-mono-num text-[11px] text-ink-muted">
          {photos.length} / {MAX_JOURNAL_PHOTOS} foto
        </span>
      </div>

      <div className="space-y-3 rounded-xl border border-line bg-paper/55 p-3.5">
        {/* Photo Slots Grid */}
        {photos.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {photos.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="overflow-hidden rounded-xl border border-line bg-surface"
              >
                <div className="relative h-28 w-full bg-paper">
                  <img
                    src={url}
                    alt={`Foto ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  {idx === 0 ? (
                    <span className="absolute top-2 left-2 rounded-md bg-maroon/90 px-2 py-0.5 text-[10px] font-semibold text-paper">
                      Sampul Utama
                    </span>
                  ) : (
                    <span className="font-mono-num absolute top-2 left-2 rounded-md bg-ink/70 px-1.5 py-0.5 text-[10px] font-medium text-paper">
                      Foto {idx + 1}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-1.5 px-2.5 py-2">
                  {idx > 0 ? (
                    <button
                      type="button"
                      onClick={() => makePrimary(idx)}
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-ink-muted hover:text-maroon"
                    >
                      <Star size={12} />
                      <span>Jadikan sampul</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-ink-muted">
                      Tampil pertama
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeAt(idx)}
                    aria-label={`Hapus foto ${idx + 1}`}
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-ink-muted">
            Belum ada foto. Pilih sampai {MAX_JOURNAL_PHOTOS} foto langsung dari
            Google Drive KKN atau unggah dari perangkat.
          </p>
        )}

        {/* Action Buttons */}
        {remainingSlots > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => setDriveOpen(true)}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-maroon px-3.5 text-xs font-semibold text-paper hover:bg-maroon-soft disabled:opacity-60"
            >
              <GoogleDriveLogo size={15} weight="bold" />
              <span>Pilih dari Google Drive</span>
            </button>

            <label
              className={`inline-flex h-9 items-center gap-2 rounded-lg border border-maroon/30 bg-surface px-3 text-xs font-semibold text-maroon transition-colors ${
                uploading
                  ? "cursor-wait opacity-60"
                  : "cursor-pointer hover:bg-maroon-tint"
              }`}
            >
              <UploadSimple size={15} weight="bold" />
              <span>
                {uploading
                  ? "Mengompres & mengunggah..."
                  : `Unggah dari HP/Laptop (${remainingSlots} slot)`}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={uploading}
                className="hidden"
                onChange={handleFileSelect}
              />
            </label>

            <button
              type="button"
              onClick={() => setShowLinkInput((v) => !v)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink-muted hover:border-maroon/40 hover:text-ink"
            >
              <LinkSimple size={14} />
              <span>Tempel link Drive</span>
            </button>
          </div>
        ) : (
          <p className="text-[11px] text-ink-muted">
            Slot penuh ({MAX_JOURNAL_PHOTOS}/{MAX_JOURNAL_PHOTOS} foto). Hapus
            salah satu foto jika ingin mengganti.
          </p>
        )}

        {/* Optional direct link input */}
        {showLinkInput && remainingSlots > 0 ? (
          <div className="flex flex-col gap-2 border-t border-line pt-2.5 sm:flex-row">
            <input
              type="text"
              value={linkDraft}
              onChange={(e) => setLinkDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddLink();
                }
              }}
              placeholder="Tempel link foto Google Drive (https://drive.google.com/file/d/.../view)"
              className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-xs"
            />
            <button
              type="button"
              onClick={handleAddLink}
              className="h-9 shrink-0 cursor-pointer rounded-lg border border-maroon/30 bg-maroon-tint px-3.5 text-xs font-semibold text-maroon hover:bg-maroon hover:text-paper"
            >
              Tambahkan
            </button>
          </div>
        ) : null}

        {uploadError ? (
          <p className="flex items-start gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-800">
            <WarningCircle
              size={15}
              weight="fill"
              className="mt-0.5 shrink-0"
            />
            <span>{uploadError}</span>
          </p>
        ) : null}
      </div>

      <DrivePhotoPickerModal
        open={driveOpen}
        onClose={() => setDriveOpen(false)}
        maxSelect={remainingSlots}
        initialFolderUrl={driveFolderUrl}
        alreadySelectedUrls={photos}
        onConfirm={(picked) => {
          const urls = picked.map((p) => p.url);
          commitPhotos([...photos, ...urls]);
          onNotify(
            urls.length > 1
              ? `${urls.length} foto dari Google Drive ditambahkan.`
              : "Foto dari Google Drive ditambahkan."
          );
        }}
      />
    </div>
  );
}
