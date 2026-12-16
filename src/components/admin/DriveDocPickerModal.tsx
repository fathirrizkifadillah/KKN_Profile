"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowClockwise,
  CaretRight,
  FileDoc,
  Folder,
  GoogleDriveLogo,
  LinkSimple,
  MagnifyingGlass,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { parseDocxBufferToWordCanvas } from "@/lib/docx-import";
import {
  DRIVE_FOLDER_QUICK_PICKS,
  DRIVE_ROOT_FOLDER_ID,
  DRIVE_TARGET_FOLDERS,
  type DriveFolderKey,
} from "@/lib/drive-folders";
import {
  extractGoogleDriveFileId,
  extractGoogleDriveFolderId,
} from "@/lib/journal-media";
import type { WordCanvasDocument } from "@/lib/word-canvas-doc";

export interface PickedDriveDocument {
  fileId: string;
  fileName: string;
  mimeType: string;
  isGoogleDoc: boolean;
  folderId: string;
  folderPath: string;
  webViewLink: string;
  wordDoc: WordCanvasDocument;
}

interface DriveFolderItem {
  id: string;
  name: string;
}

interface DriveDocItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedDate: string;
  webViewLink: string;
  isGoogleDoc: boolean;
}

interface BreadcrumbNode {
  id: string;
  name: string;
}

function inferFolderKeyFromId(folderId: string): DriveFolderKey {
  for (const cfg of Object.values(DRIVE_TARGET_FOLDERS)) {
    if (cfg.defaultFolderId === folderId) return cfg.key;
  }
  return "surat-keluar";
}

function extractDirectGoogleDocId(raw: string): {
  fileId: string;
  isGoogleDoc: boolean;
} | null {
  const trimmed = (raw || "").trim();
  const docMatch = trimmed.match(
    /docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]{10,})/i
  );
  if (docMatch?.[1]) {
    return { fileId: docMatch[1], isGoogleDoc: true };
  }
  const fileId = extractGoogleDriveFileId(trimmed);
  if (fileId) {
    return { fileId, isGoogleDoc: false };
  }
  return null;
}

export function DriveDocPickerModal({
  open,
  onClose,
  onSelectDoc,
}: {
  open: boolean;
  onClose: () => void;
  onSelectDoc: (picked: PickedDriveDocument) => void;
}) {
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbNode[]>([
    { id: DRIVE_ROOT_FOLDER_ID, name: "Folder KKN 111 Muncang" },
  ]);
  const [folders, setFolders] = useState<DriveFolderItem[]>([]);
  const [docs, setDocs] = useState<DriveDocItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [openingFileId, setOpeningFileId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [search, setSearch] = useState("");
  const [linkInput, setLinkInput] = useState("");
  const [linkErr, setLinkErr] = useState("");

  const currentFolder = breadcrumbs[breadcrumbs.length - 1];
  const currentFolderId = currentFolder?.id ?? DRIVE_ROOT_FOLDER_ID;
  const currentPathLabel = breadcrumbs.map((b) => b.name).join(" / ");

  const fetchFolder = useCallback(async (folderId: string) => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/admin/drive?kind=docs&folderId=${encodeURIComponent(folderId)}`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        folders?: DriveFolderItem[];
        docs?: DriveDocItem[];
      };
      if (!json.ok) {
        setFolders([]);
        setDocs([]);
        setErrorMsg(json.error || "Gagal membaca isi folder Google Drive.");
        return;
      }
      setFolders(json.folders ?? []);
      setDocs(json.docs ?? []);
    } catch {
      setErrorMsg("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setBreadcrumbs([
      {
        id: DRIVE_TARGET_FOLDERS["surat-keluar"].defaultFolderId,
        name: "Surat Keluar",
      },
    ]);
    setSearch("");
    setLinkInput("");
    setLinkErr("");
    void fetchFolder(DRIVE_TARGET_FOLDERS["surat-keluar"].defaultFolderId);
  }, [open, fetchFolder]);

  const filteredFolders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return folders;
    return folders.filter((f) => f.name.toLowerCase().includes(q));
  }, [folders, search]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter((d) => d.name.toLowerCase().includes(q));
  }, [docs, search]);

  async function handleOpenDoc(docItem: DriveDocItem) {
    setOpeningFileId(docItem.id);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/admin/drive/file?fileId=${encodeURIComponent(docItem.id)}&mimeType=${encodeURIComponent(docItem.mimeType)}`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(
          errJson.error || `Gagal mengambil berkas Drive (${res.status}).`
        );
      }
      const buffer = await res.arrayBuffer();
      const folderKey = inferFolderKeyFromId(currentFolderId);
      const wordDoc = await parseDocxBufferToWordCanvas(buffer, {
        filename: docItem.name,
        folderKey,
      });

      onSelectDoc({
        fileId: docItem.id,
        fileName: docItem.name,
        mimeType: docItem.mimeType,
        isGoogleDoc: docItem.isGoogleDoc,
        folderId: currentFolderId,
        folderPath: currentPathLabel,
        webViewLink: docItem.webViewLink,
        wordDoc,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Dokumen tidak bisa diimpor ke Kanvas Word."
      );
    } finally {
      setOpeningFileId(null);
    }
  }

  async function handleApplyCustomLink() {
    setLinkErr("");
    const trimmed = linkInput.trim();
    if (!trimmed) {
      setLinkErr("Tempel link folder Drive atau link file Google Docs/.docx.");
      return;
    }

    const folderId = extractGoogleDriveFolderId(trimmed);
    const directDoc = extractDirectGoogleDocId(trimmed);

    // Priority: explicit folder URL opens browser; explicit file/doc URL imports doc directly
    if (
      folderId &&
      (/\/folders\//i.test(trimmed) || !directDoc)
    ) {
      setBreadcrumbs([{ id: folderId, name: "Folder Kustom Drive" }]);
      await fetchFolder(folderId);
      return;
    }

    if (directDoc) {
      const mimeType = directDoc.isGoogleDoc
        ? "application/vnd.google-apps.document"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      await handleOpenDoc({
        id: directDoc.fileId,
        name: "Dokumen_Drive_KKN111.docx",
        mimeType,
        modifiedDate: "",
        webViewLink: trimmed,
        isGoogleDoc: directDoc.isGoogleDoc,
      });
      return;
    }

    setLinkErr(
      "Link Google Drive tidak dikenali. Pastikan link folder atau file Docs/Word valid."
    );
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drive-doc-picker-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 p-3 backdrop-blur-xs sm:p-5"
      onClick={() => !openingFileId && onClose()}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-line bg-surface text-ink shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-line bg-paper/75 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-maroon">
              <GoogleDriveLogo size={22} weight="duotone" />
            </span>
            <div>
              <h3
                id="drive-doc-picker-title"
                className="font-display text-lg font-semibold text-ink sm:text-xl"
              >
                Buka &amp; Edit Dokumen dari Google Drive
              </h3>
              <p className="text-xs text-ink-muted">
                Pilih file <strong>.docx</strong> atau{" "}
                <strong>Google Docs</strong> untuk diedit langsung di Kanvas
                Word lalu disimpan kembali ke Drive.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={Boolean(openingFileId)}
            onClick={onClose}
            aria-label="Tutup"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-ink-muted hover:text-ink disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-5 py-4 sm:px-6">
          {/* Quick folder shortcuts */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-ink-muted">
              Pintasan Folder Drive KKN 111
            </p>
            <div className="no-scrollbar flex flex-wrap gap-1.5">
              {DRIVE_FOLDER_QUICK_PICKS.filter(
                (q) => q.group === "Sekretaris" || q.id === DRIVE_ROOT_FOLDER_ID
              ).map((item) => {
                const active = currentFolderId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setBreadcrumbs([{ id: item.id, name: item.label }]);
                      void fetchFolder(item.id);
                    }}
                    className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-[11px] font-medium transition-colors ${
                      active
                        ? "border-maroon bg-maroon text-paper"
                        : "border-line bg-paper text-ink hover:border-maroon hover:text-maroon"
                    }`}
                  >
                    <Folder size={12} weight="bold" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search & Paste Link */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="relative">
              <MagnifyingGlass
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama file .docx / folder..."
                className="h-9 w-full rounded-xl border border-line bg-paper/45 pr-3 pl-9 text-xs text-ink focus:border-maroon focus:bg-surface focus:outline-none"
              />
            </div>
            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <LinkSimple
                  size={15}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
                />
                <input
                  type="text"
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  placeholder="Tempel link folder / file Google Docs..."
                  className="h-9 w-full rounded-xl border border-line bg-paper/45 pr-3 pl-9 text-xs text-ink focus:border-maroon focus:bg-surface focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={loading || Boolean(openingFileId)}
                onClick={() => void handleApplyCustomLink()}
                className="inline-flex h-9 shrink-0 cursor-pointer items-center rounded-xl border border-maroon/35 bg-paper px-3 text-xs font-semibold text-maroon hover:bg-maroon-tint disabled:opacity-50"
              >
                Buka
              </button>
            </div>
          </div>
          {linkErr ? (
            <p className="text-xs font-medium text-red-700">{linkErr}</p>
          ) : null}

          {/* Breadcrumb + refresh */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-paper/50 px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-1">
              {breadcrumbs.map((node, idx) => (
                <span key={`${node.id}-${idx}`} className="inline-flex items-center gap-1">
                  {idx > 0 ? <CaretRight size={12} className="text-ink-muted" /> : null}
                  <button
                    type="button"
                    onClick={() => {
                      const nextTrail = breadcrumbs.slice(0, idx + 1);
                      setBreadcrumbs(nextTrail);
                      void fetchFolder(node.id);
                    }}
                    className={`cursor-pointer rounded px-1.5 py-0.5 font-medium hover:bg-surface ${
                      idx === breadcrumbs.length - 1
                        ? "font-bold text-maroon"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {node.name}
                  </button>
                </span>
              ))}
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => void fetchFolder(currentFolderId)}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface px-2 text-[11px] font-medium text-ink-muted hover:text-ink disabled:opacity-50"
            >
              <ArrowClockwise size={12} className={loading ? "animate-spin" : ""} />
              <span>Muat ulang</span>
            </button>
          </div>

          {errorMsg ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50/80 p-3.5 text-xs text-red-900">
              <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0 text-red-700" />
              <div className="space-y-1 leading-relaxed">
                <p className="font-semibold">Tidak dapat membuka dari Drive</p>
                <p>{errorMsg}</p>
              </div>
            </div>
          ) : null}

          {loading ? (
            <div className="space-y-2 py-4">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className="h-12 animate-pulse rounded-xl border border-line bg-paper/60"
                />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFolders.length > 0 ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredFolders.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setBreadcrumbs((prev) => [...prev, { id: f.id, name: f.name }]);
                        void fetchFolder(f.id);
                      }}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-paper/45 px-3 py-2.5 text-left text-xs font-semibold text-ink transition-colors hover:border-maroon hover:bg-surface"
                    >
                      <Folder size={18} weight="duotone" className="shrink-0 text-maroon" />
                      <span className="truncate">{f.name}</span>
                    </button>
                  ))}
                </div>
              ) : null}

              {filteredDocs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line-strong bg-paper/35 p-6 text-center text-xs text-ink-muted">
                  Tidak ada file <strong>.docx</strong> atau{" "}
                  <strong>Google Docs</strong> di folder ini. Coba pilih folder
                  lain di pintasan atas atau masuk ke subfolder.
                </div>
              ) : (
                <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                  {filteredDocs.map((docItem) => {
                    const isOpening = openingFileId === docItem.id;
                    return (
                      <div
                        key={docItem.id}
                        className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <FileDoc
                            size={20}
                            weight="duotone"
                            className="shrink-0 text-maroon"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-ink">
                              {docItem.name}
                            </p>
                            <p className="text-[11px] text-ink-muted">
                              {docItem.isGoogleDoc
                                ? "Google Docs (otomatis dikonversi)"
                                : "Dokumen Word (.docx)"}
                              {docItem.modifiedDate
                                ? ` · Diubah ${docItem.modifiedDate}`
                                : ""}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={Boolean(openingFileId)}
                          onClick={() => void handleOpenDoc(docItem)}
                          className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-maroon px-3 text-xs font-semibold text-paper transition-colors hover:bg-maroon-soft disabled:opacity-55"
                        >
                          {isOpening ? "Membuka..." : "Buka & Edit"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
