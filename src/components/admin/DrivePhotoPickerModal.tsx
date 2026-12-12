"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowClockwise,
  CaretRight,
  Check,
  Folder,
  GoogleDriveLogo,
  LinkSimple,
  MagnifyingGlass,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import {
  extractGoogleDriveFolderId,
  normalizePhotoUrlInput,
} from "@/lib/journal-media";

export interface PickedDrivePhoto {
  url: string;
  name: string;
  date?: string;
}

interface DriveFolderItem {
  id: string;
  name: string;
}

interface DriveImageItem {
  id: string;
  name: string;
  mimeType: string;
  thumbUrl: string;
  fullUrl: string;
  modifiedDate: string;
}

interface BreadcrumbNode {
  id: string;
  name: string;
}

export function DrivePhotoPickerModal({
  open,
  onClose,
  onConfirm,
  maxSelect = 1,
  initialFolderUrl,
  alreadySelectedUrls = [],
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (photos: PickedDrivePhoto[]) => void;
  maxSelect?: number;
  initialFolderUrl?: string;
  alreadySelectedUrls?: string[];
}) {
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbNode[]>([
    { id: "", name: "Folder Utama KKN" },
  ]);
  const [folders, setFolders] = useState<DriveFolderItem[]>([]);
  const [images, setImages] = useState<DriveImageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const [search, setSearch] = useState("");
  const [folderUrlInput, setFolderUrlInput] = useState("");
  const [directLinkInput, setDirectLinkInput] = useState("");
  const [directLinkErr, setDirectLinkErr] = useState("");
  const [selectedMap, setSelectedMap] = useState<
    Record<string, PickedDrivePhoto>
  >({});

  const currentFolderId = breadcrumbs[breadcrumbs.length - 1]?.id ?? "";

  const fetchFolder = useCallback(async (folderIdOrUrl: string) => {
    setLoading(true);
    setErrorMsg("");
    setErrorCode("");
    try {
      const qs = folderIdOrUrl
        ? `?folderId=${encodeURIComponent(folderIdOrUrl)}`
        : "";
      const res = await fetch(`/api/admin/drive${qs}`, { cache: "no-store" });
      const json = (await res.json()) as {
        ok?: boolean;
        code?: string;
        error?: string;
        folderId?: string;
        folders?: DriveFolderItem[];
        images?: DriveImageItem[];
      };
      if (!json.ok) {
        setFolders([]);
        setImages([]);
        setErrorCode(json.code || "ERROR");
        setErrorMsg(json.error || "Gagal memuat folder Google Drive.");
        return;
      }
      setFolders(json.folders ?? []);
      setImages(json.images ?? []);
    } catch (err) {
      setFolders([]);
      setImages([]);
      setErrorCode("NETWORK_ERROR");
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memuat Google Drive."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setSelectedMap({});
    setSearch("");
    setDirectLinkInput("");
    setDirectLinkErr("");
    const rootId = extractGoogleDriveFolderId(initialFolderUrl || "") || "";
    setBreadcrumbs([{ id: rootId, name: "Folder Utama KKN" }]);
    void fetchFolder(rootId);
  }, [open, initialFolderUrl, fetchFolder]);

  const filteredFolders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return folders;
    return folders.filter((f) => f.name.toLowerCase().includes(q));
  }, [folders, search]);

  const filteredImages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return images;
    return images.filter((img) => img.name.toLowerCase().includes(q));
  }, [images, search]);

  const selectedList = useMemo(() => Object.values(selectedMap), [selectedMap]);

  if (!open) return null;

  function openSubfolder(folder: DriveFolderItem) {
    setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
    setSearch("");
    void fetchFolder(folder.id);
  }

  function jumpBreadcrumb(index: number) {
    const next = breadcrumbs.slice(0, index + 1);
    setBreadcrumbs(next);
    setSearch("");
    void fetchFolder(next[next.length - 1]?.id ?? "");
  }

  function handleOpenCustomFolder() {
    const id = extractGoogleDriveFolderId(folderUrlInput);
    if (!id) {
      setErrorMsg(
        "Link folder Google Drive tidak valid. Salin tautan folder seperti https://drive.google.com/drive/folders/..."
      );
      return;
    }
    setBreadcrumbs([{ id, name: "Folder Drive Dipilih" }]);
    setFolderUrlInput("");
    setSearch("");
    void fetchFolder(id);
  }

  function toggleImage(img: DriveImageItem) {
    setSelectedMap((prev) => {
      if (prev[img.id]) {
        const next = { ...prev };
        delete next[img.id];
        return next;
      }
      if (maxSelect === 1) {
        return {
          [img.id]: {
            url: img.fullUrl,
            name: img.name.replace(/\.[^.]+$/, ""),
            date: img.modifiedDate,
          },
        };
      }
      if (Object.keys(prev).length >= maxSelect) {
        return prev;
      }
      return {
        ...prev,
        [img.id]: {
          url: img.fullUrl,
          name: img.name.replace(/\.[^.]+$/, ""),
          date: img.modifiedDate,
        },
      };
    });
  }

  function handleDirectLinkAdd() {
    const normalized = normalizePhotoUrlInput(directLinkInput);
    if (!normalized) {
      setDirectLinkErr(
        "Tempel tautan foto Google Drive yang valid (contoh: https://drive.google.com/file/d/.../view)."
      );
      return;
    }
    setDirectLinkErr("");
    onConfirm([{ url: normalized, name: "Foto Google Drive" }]);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drive-picker-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 p-3 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-line bg-surface text-ink shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line bg-paper/70 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-maroon">
              <GoogleDriveLogo size={22} weight="duotone" />
            </span>
            <div>
              <h3
                id="drive-picker-title"
                className="font-display text-lg font-semibold text-ink sm:text-xl"
              >
                Pilih Foto dari Google Drive
              </h3>
              <p className="text-xs text-ink-muted">
                {maxSelect > 1
                  ? `Centang hingga ${maxSelect} foto langsung dari folder dokumentasi KKN.`
                  : "Pilih 1 foto langsung dari folder dokumentasi KKN."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela Google Drive"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-ink-muted hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        {/* Toolbar: Breadcrumbs + Search + Custom Folder */}
        <div className="space-y-3 border-b border-line px-5 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <nav
              aria-label="Jalur folder Google Drive"
              className="flex flex-wrap items-center gap-1 text-xs"
            >
              {breadcrumbs.map((node, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <span key={`${node.id}-${idx}`} className="inline-flex items-center gap-1">
                    {idx > 0 ? (
                      <CaretRight size={12} className="text-ink-muted" />
                    ) : null}
                    <button
                      type="button"
                      disabled={isLast}
                      onClick={() => jumpBreadcrumb(idx)}
                      className={`rounded-md px-1.5 py-0.5 font-medium ${
                        isLast
                          ? "cursor-default font-semibold text-maroon"
                          : "cursor-pointer text-ink-muted hover:bg-paper hover:text-ink"
                      }`}
                    >
                      {node.name}
                    </button>
                  </span>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <div className="relative">
                <MagnifyingGlass
                  size={14}
                  className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-muted"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama file..."
                  className="h-8 w-40 rounded-lg border border-line bg-paper/60 pr-2.5 pl-8 text-xs sm:w-52"
                />
              </div>
              <button
                type="button"
                onClick={() => void fetchFolder(currentFolderId)}
                disabled={loading}
                aria-label="Muat ulang folder"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:border-maroon hover:text-maroon disabled:opacity-50"
              >
                <ArrowClockwise
                  size={15}
                  className={loading ? "animate-spin" : ""}
                />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={folderUrlInput}
              onChange={(e) => setFolderUrlInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleOpenCustomFolder();
                }
              }}
              placeholder="Atau tempel link folder Google Drive lain (publik) untuk dibuka di sini..."
              className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-xs"
            />
            <button
              type="button"
              onClick={handleOpenCustomFolder}
              className="h-8 shrink-0 cursor-pointer rounded-lg border border-line bg-paper px-3 text-xs font-medium text-ink hover:border-maroon hover:text-maroon"
            >
              Buka folder ini
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="h-32 animate-pulse rounded-xl border border-line bg-paper/70"
                />
              ))}
            </div>
          ) : errorMsg ? (
            <div className="space-y-4 rounded-2xl border border-line bg-paper/60 p-5">
              <div className="flex items-start gap-2.5 text-sm text-ink">
                <WarningCircle
                  size={18}
                  weight="fill"
                  className="mt-0.5 shrink-0 text-maroon"
                />
                <div className="space-y-1">
                  <p className="font-semibold text-ink">{errorMsg}</p>
                  {errorCode === "MISSING_API_KEY" ? (
                    <p className="text-xs leading-relaxed text-ink-muted">
                      Untuk menampilkan isi folder Google Drive secara otomatis,
                      tambahkan <code>GOOGLE_DRIVE_API_KEY</code> di Environment
                      Variables Vercel (atau <code>.env.local</code>) dan atur
                      link folder Drive di menu <strong>Pengaturan</strong>.
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Instant fallback: paste single Drive photo link */}
              <div className="space-y-2 border-t border-line pt-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <LinkSimple size={14} className="text-maroon" />
                  <span>
                    Tetap bisa tempel tautan foto Google Drive langsung:
                  </span>
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={directLinkInput}
                    onChange={(e) => {
                      setDirectLinkInput(e.target.value);
                      setDirectLinkErr("");
                    }}
                    placeholder="https://drive.google.com/file/d/.../view"
                    className="h-9 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleDirectLinkAdd}
                    className="h-9 shrink-0 cursor-pointer rounded-xl bg-maroon px-4 text-xs font-semibold text-paper hover:bg-maroon-soft"
                  >
                    Pakai link foto ini
                  </button>
                </div>
                {directLinkErr ? (
                  <p className="text-xs text-red-700">{directLinkErr}</p>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Subfolders */}
              {filteredFolders.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-ink-muted">
                    Subfolder ({filteredFolders.length})
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                    {filteredFolders.map((folder) => (
                      <button
                        key={folder.id}
                        type="button"
                        onClick={() => openSubfolder(folder)}
                        className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-paper/55 px-3.5 py-2.5 text-left text-xs font-medium text-ink transition-colors hover:border-maroon/40 hover:bg-maroon-tint/40"
                      >
                        <Folder
                          size={18}
                          weight="duotone"
                          className="shrink-0 text-maroon"
                        />
                        <span className="min-w-0 flex-1 truncate">
                          {folder.name}
                        </span>
                        <CaretRight
                          size={13}
                          className="shrink-0 text-ink-muted"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Photos */}
              {filteredImages.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-ink-muted">
                    Foto ({filteredImages.length})
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                    {filteredImages.map((img) => {
                      const isSelected = Boolean(selectedMap[img.id]);
                      const alreadyUsed = alreadySelectedUrls.includes(
                        img.fullUrl
                      );
                      const limitReached =
                        !isSelected &&
                        maxSelect > 1 &&
                        selectedList.length >= maxSelect;

                      return (
                        <button
                          key={img.id}
                          type="button"
                          disabled={alreadyUsed || limitReached}
                          onClick={() => toggleImage(img)}
                          className={`group relative overflow-hidden rounded-xl border text-left transition-all ${
                            isSelected
                              ? "border-maroon ring-2 ring-maroon/30"
                              : alreadyUsed
                                ? "cursor-not-allowed border-line opacity-50"
                                : limitReached
                                  ? "cursor-not-allowed border-line opacity-55"
                                  : "cursor-pointer border-line hover:border-maroon/45"
                          }`}
                        >
                          <div className="relative h-28 w-full bg-paper sm:h-32">
                            <img
                              src={img.thumbUrl}
                              alt={img.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                            <span
                              className={`absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full border text-xs transition-colors ${
                                isSelected
                                  ? "border-maroon bg-maroon text-paper"
                                  : "border-paper/80 bg-ink/40 text-transparent group-hover:border-paper"
                              }`}
                            >
                              <Check size={13} weight="bold" />
                            </span>
                            {alreadyUsed ? (
                              <span className="absolute right-2 bottom-2 rounded-md bg-ink/75 px-1.5 py-0.5 text-[10px] font-medium text-paper">
                                Sudah dipilih
                              </span>
                            ) : null}
                          </div>
                          <div className="bg-surface px-2.5 py-2">
                            <p className="truncate text-[11px] font-medium text-ink">
                              {img.name}
                            </p>
                            {img.modifiedDate ? (
                              <p className="font-mono-num text-[10px] text-ink-muted">
                                {img.modifiedDate}
                              </p>
                            ) : null}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : filteredFolders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line-strong bg-paper/40 p-10 text-center text-sm text-ink-muted">
                  Tidak ada foto atau subfolder di lokasi ini.
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper/60 px-5 py-3.5 sm:px-6">
          <p className="text-xs text-ink-muted">
            {selectedList.length > 0 ? (
              <>
                <strong className="text-maroon">{selectedList.length}</strong>{" "}
                / {maxSelect} foto dipilih
              </>
            ) : (
              "Klik foto untuk memilih"
            )}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 cursor-pointer rounded-xl border border-line bg-surface px-4 text-xs font-medium text-ink-muted hover:text-ink"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={selectedList.length === 0}
              onClick={() => {
                onConfirm(selectedList);
                onClose();
              }}
              className="h-9 cursor-pointer rounded-xl bg-maroon px-4 text-xs font-semibold text-paper hover:bg-maroon-soft disabled:cursor-not-allowed disabled:opacity-50"
            >
              Gunakan{" "}
              {selectedList.length > 0 ? `${selectedList.length} Foto` : "Foto"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
