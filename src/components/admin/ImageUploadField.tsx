"use client";

import { useEffect, useState } from "react";
import {
  GoogleDriveLogo,
  ImageSquare,
  LinkSimple,
  UploadSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import {
  DrivePhotoPickerModal,
  type PickedDrivePhoto,
} from "@/components/admin/DrivePhotoPickerModal";
import {
  uploadClientMedia,
  type ClientUploadFolder,
} from "@/lib/client-upload";
import { normalizePhotoUrlInput } from "@/lib/journal-media";

export function ImageUploadField({
  folder,
  value,
  onChange,
  onDrivePicked,
  onUploadingChange,
  onNotify,
  label,
  buttonLabel = "Pilih & unggah foto",
  removeLabel = "Hapus foto",
  previewVariant = "landscape",
  helperText = "Otomatis dikompres untuk web · JPG, PNG, WebP, GIF (maks. 12 MB)",
  enableDrivePicker = false,
  driveFolderUrl,
}: {
  folder: Exclude<ClientUploadFolder, "reports">;
  value: string;
  onChange: (nextUrl: string) => void;
  onDrivePicked?: (photo: PickedDrivePhoto) => void;
  onUploadingChange?: (busy: boolean) => void;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
  label: string;
  buttonLabel?: string;
  removeLabel?: string;
  previewVariant?: "landscape" | "square";
  helperText?: string;
  enableDrivePicker?: boolean;
  driveFolderUrl?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [localPreview, setLocalPreview] = useState<string>("");
  const [uploadError, setUploadError] = useState<string>("");
  const [imgBroken, setImgBroken] = useState(false);
  const [uploadedSize, setUploadedSize] = useState<string>("");
  const [driveOpen, setDriveOpen] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkDraft, setLinkDraft] = useState("");

  useEffect(() => {
    setImgBroken(false);
  }, [value, localPreview]);

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    setUploadError("");
    setImgBroken(false);
    setUploadedSize("");

    const nextLocalPreview = URL.createObjectURL(file);
    setLocalPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextLocalPreview;
    });

    setUploading(true);
    onUploadingChange?.(true);

    try {
      const res = await uploadClientMedia(file, folder);
      onChange(res.url);
      setUploadedSize(res.sizeLabel);
      setLocalPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return "";
      });
      onNotify(
        res.sizeLabel
          ? `Foto berhasil diunggah (${res.sizeLabel}).`
          : "Foto berhasil diunggah."
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengunggah foto.";
      setUploadError(msg);
      setLocalPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return "";
      });
      onNotify(msg, "err");
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  }

  function handleApplyLink() {
    const normalized = normalizePhotoUrlInput(linkDraft);
    if (!normalized) {
      setUploadError(
        "Tautan foto tidak valid. Gunakan link Google Drive atau URL gambar (https://...)."
      );
      return;
    }
    setUploadError("");
    onChange(normalized);
    setUploadedSize("Google Drive");
    setLinkDraft("");
    setShowLinkInput(false);
    onNotify("Foto dari tautan berhasil dipilih.");
  }

  const displaySrc = localPreview || value;
  const previewBoxClass =
    previewVariant === "square"
      ? "h-20 w-20 shrink-0 rounded-xl"
      : "h-24 w-36 shrink-0 rounded-xl";

  return (
    <div className="space-y-2 md:col-span-2">
      <label className="block text-xs font-semibold text-ink">{label}</label>
      <div className="space-y-3 rounded-xl border border-line bg-paper/55 p-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div
            className={`relative overflow-hidden border border-line bg-surface ${previewBoxClass}`}
          >
            {displaySrc && !imgBroken ? (
              <>
                <img
                  src={displaySrc}
                  alt="Pratinjau foto"
                  onError={() => setImgBroken(true)}
                  className={`h-full w-full object-cover transition-opacity ${
                    uploading ? "opacity-55" : "opacity-100"
                  }`}
                />
                {uploading ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-ink/45 px-2 text-center text-[11px] font-semibold text-paper">
                    Mengunggah...
                  </div>
                ) : null}
              </>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-2 text-center text-[11px] text-ink-muted">
                <ImageSquare size={20} className="opacity-60" />
                <span>{imgBroken ? "Gagal muat" : "Belum ada"}</span>
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {enableDrivePicker ? (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setDriveOpen(true)}
                  className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-maroon px-3 text-xs font-semibold text-paper hover:bg-maroon-soft disabled:opacity-60"
                >
                  <GoogleDriveLogo size={15} weight="bold" />
                  <span>Pilih dari Google Drive</span>
                </button>
              ) : null}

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
                    : value
                      ? "Ganti foto"
                      : buttonLabel}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  className="hidden"
                  onChange={handleFileSelect}
                />
              </label>

              {enableDrivePicker ? (
                <button
                  type="button"
                  onClick={() => setShowLinkInput((v) => !v)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink-muted hover:border-maroon/40 hover:text-ink"
                >
                  <LinkSimple size={14} />
                  <span>Tempel link</span>
                </button>
              ) : null}

              {value && !uploading ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    setUploadError("");
                    setUploadedSize("");
                  }}
                  className="h-9 cursor-pointer rounded-lg border border-line bg-surface px-3 text-xs text-ink-muted hover:border-red-200 hover:text-red-700"
                >
                  {removeLabel}
                </button>
              ) : null}
            </div>

            {uploadError ? (
              <p className="flex items-start gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-800">
                <WarningCircle
                  size={15}
                  weight="fill"
                  className="mt-0.5 shrink-0"
                />
                <span>{uploadError}</span>
              </p>
            ) : imgBroken && value ? (
              <p className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
                <WarningCircle
                  size={15}
                  weight="fill"
                  className="mt-0.5 shrink-0"
                />
                <span>
                  Pratinjau foto tidak dapat dimuat. Pastikan file Google Drive
                  diset publik atau unggah ulang foto ini.
                </span>
              </p>
            ) : (
              <p className="text-[11px] leading-relaxed text-ink-muted">
                {uploadedSize
                  ? `Siap disimpan (${uploadedSize}) · Jangan lupa klik tombol Simpan di bawah.`
                  : value
                    ? "Foto tersimpan · Klik Ganti foto untuk memperbarui."
                    : helperText}
              </p>
            )}
          </div>
        </div>

        {showLinkInput ? (
          <div className="flex flex-col gap-2 border-t border-line pt-2.5 sm:flex-row">
            <input
              type="text"
              value={linkDraft}
              onChange={(e) => setLinkDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleApplyLink();
                }
              }}
              placeholder="Tempel link foto Google Drive (https://drive.google.com/file/d/.../view)"
              className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-xs"
            />
            <button
              type="button"
              onClick={handleApplyLink}
              className="h-9 shrink-0 cursor-pointer rounded-lg border border-maroon/30 bg-maroon-tint px-3.5 text-xs font-semibold text-maroon hover:bg-maroon hover:text-paper"
            >
              Pakai link
            </button>
          </div>
        ) : null}
      </div>

      {enableDrivePicker ? (
        <DrivePhotoPickerModal
          open={driveOpen}
          onClose={() => setDriveOpen(false)}
          maxSelect={1}
          initialFolderUrl={driveFolderUrl}
          alreadySelectedUrls={value ? [value] : []}
          onConfirm={(picked) => {
            const first = picked[0];
            if (!first) return;
            onChange(first.url);
            setUploadedSize("Google Drive");
            onDrivePicked?.(first);
            onNotify("Foto dari Google Drive dipilih.");
          }}
        />
      ) : null}
    </div>
  );
}
