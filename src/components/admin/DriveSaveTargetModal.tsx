"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowClockwise,
  CaretRight,
  Check,
  CloudArrowUp,
  Folder,
  FolderOpen,
  GoogleDriveLogo,
  LinkSimple,
  MagnifyingGlass,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import {
  DRIVE_FOLDER_QUICK_PICKS,
  DRIVE_ROOT_FOLDER_ID,
  DRIVE_TARGET_FOLDERS,
  type DriveFolderKey,
} from "@/lib/drive-folders";
import { extractGoogleDriveFolderId } from "@/lib/journal-media";

export interface DriveSaveTarget {
  folderId: string;
  folderLabel: string;
  folderPath: string;
}

interface BrowseFolderItem {
  id: string;
  name: string;
}

interface BreadcrumbNode {
  id: string;
  name: string;
}

export function DriveSaveTargetModal({
  open,
  fileLabel,
  defaultFolderKey,
  defaultFolderOverride,
  onClose,
  onConfirm,
  busy = false,
}: {
  open: boolean;
  fileLabel: string;
  defaultFolderKey: DriveFolderKey;
  defaultFolderOverride?: DriveSaveTarget;
  onClose: () => void;
  onConfirm: (target: DriveSaveTarget) => void;
  busy?: boolean;
}) {
  const recommended = DRIVE_TARGET_FOLDERS[defaultFolderKey];

  const [tab, setTab] = useState<"quick" | "browse" | "custom">("quick");
  const [selected, setSelected] = useState<DriveSaveTarget>(
    defaultFolderOverride ?? {
      folderId: recommended.defaultFolderId,
      folderLabel: recommended.label,
      folderPath: recommended.pathLabel,
    }
  );

  // Live Drive Browser state
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbNode[]>([
    { id: DRIVE_ROOT_FOLDER_ID, name: "Folder KKN 111 Muncang" },
  ]);
  const [subfolders, setSubfolders] = useState<BrowseFolderItem[]>([]);
  const [browseLoading, setBrowseLoading] = useState(false);
  const [browseError, setBrowseError] = useState("");
  const [searchText, setSearchText] = useState("");

  // Custom URL state
  const [customInput, setCustomInput] = useState("");
  const [customLabel, setCustomLabel] = useState("");
  const [customErr, setCustomErr] = useState("");

  useEffect(() => {
    if (!open) return;
    if (defaultFolderOverride) {
      setSelected(defaultFolderOverride);
    } else {
      const def = DRIVE_TARGET_FOLDERS[defaultFolderKey];
      setSelected({
        folderId: def.defaultFolderId,
        folderLabel: def.label,
        folderPath: def.pathLabel,
      });
    }
    setTab("quick");
    setSearchText("");
    setCustomErr("");
  }, [open, defaultFolderKey, defaultFolderOverride]);

  const loadDriveFolder = useCallback(async (folderId: string) => {
    setBrowseLoading(true);
    setBrowseError("");
    try {
      const res = await fetch(
        `/api/admin/drive?folderId=${encodeURIComponent(folderId)}`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        folders?: BrowseFolderItem[];
      };
      if (!json.ok) {
        setSubfolders([]);
        setBrowseError(
          json.error ||
            "Folder ini belum diset publik untuk penjelajahan otomatis. Gunakan tab Pintasan Folder atau Link Folder Manual."
        );
      } else {
        setSubfolders(json.folders ?? []);
      }
    } catch {
      setBrowseError("Gagal menghubungi layanan penjelajah Google Drive.");
    } finally {
      setBrowseLoading(false);
    }
  }, []);

  function openFolderInBrowser(id: string, name: string, resetRoot = false) {
    const nextCrumbs = resetRoot
      ? [{ id, name }]
      : [...breadcrumbs, { id, name }];
    setBreadcrumbs(nextCrumbs);
    setTab("browse");
    void loadDriveFolder(id);
  }

  function handleApplyCustom() {
    const id = extractGoogleDriveFolderId(customInput);
    if (!id) {
      setCustomErr(
        "Link atau ID folder Google Drive tidak valid. Contoh: https://drive.google.com/drive/folders/1aBcD..."
      );
      return;
    }
    setCustomErr("");
    const label = customLabel.trim() || `Folder Custom (${id.slice(0, 8)}…)`;
    setSelected({
      folderId: id,
      folderLabel: label,
      folderPath: label,
    });
  }

  if (!open) return null;

  const q = searchText.trim().toLowerCase();
  const filteredQuick = DRIVE_FOLDER_QUICK_PICKS.filter(
    (item) =>
      !q ||
      item.label.toLowerCase().includes(q) ||
      item.pathLabel.toLowerCase().includes(q)
  );
  const sekrePicks = filteredQuick.filter((p) => p.group === "Sekretaris");
  const divisiPicks = filteredQuick.filter((p) => p.group === "Divisi & Utama");

  const currentBrowseNode = breadcrumbs[breadcrumbs.length - 1];
  const currentBrowsePath = breadcrumbs.map((b) => b.name).join(" / ");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drive-target-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/70 p-2.5 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-line bg-surface text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line bg-paper/80 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-maroon">
              <GoogleDriveLogo size={22} weight="duotone" />
            </span>
            <div className="min-w-0">
              <h3
                id="drive-target-title"
                className="font-display text-lg font-semibold text-ink sm:text-xl"
              >
                Pilih Folder Tujuan Google Drive
              </h3>
              <p className="truncate font-mono text-xs text-ink-muted">
                Berkas: {fileLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pilihan folder"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-ink-muted hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        {/* Active Target Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-sage-tint/45 px-5 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 text-xs">
            <FolderOpen size={16} weight="duotone" className="shrink-0 text-sage-deep" />
            <span className="font-semibold text-sage-deep">Tujuan dipilih:</span>
            <span className="truncate font-medium text-ink">
              {selected.folderPath}
            </span>
          </div>
          {selected.folderId === recommended.defaultFolderId ? (
            <span className="rounded-md border border-sage/35 bg-surface px-2 py-0.5 text-[11px] font-semibold text-sage-deep">
              Rekomendasi otomatis
            </span>
          ) : null}
        </div>

        {/* Mode Switch Tabs */}
        <div className="border-b border-line px-5 py-2.5 sm:px-6">
          <div className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-paper p-1">
            <button
              type="button"
              onClick={() => setTab("quick")}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                tab === "quick"
                  ? "bg-maroon text-paper"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Folder size={14} weight="bold" />
              <span>Pintasan Folder KKN</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("browse");
                if (subfolders.length === 0 && !browseError) {
                  void loadDriveFolder(currentBrowseNode.id);
                }
              }}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                tab === "browse"
                  ? "bg-maroon text-paper"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <FolderOpen size={14} weight="bold" />
              <span>Jelajah Subfolder Drive</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("custom")}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                tab === "custom"
                  ? "bg-maroon text-paper"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <LinkSimple size={14} weight="bold" />
              <span>Tempel Link Folder</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
          {tab === "quick" ? (
            <>
              <div className="relative">
                <MagnifyingGlass
                  size={15}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
                />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Cari nama folder Sekretaris / Divisi (misal: FINAL, HARIAN, Humas)..."
                  className="h-9 w-full rounded-xl border border-line bg-paper pr-3 pl-8 text-xs text-ink"
                />
              </div>

              {sekrePicks.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                    Folder Sekretaris &amp; Laporan
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {sekrePicks.map((item) => {
                      const active = selected.folderId === item.id;
                      const isRec = item.id === recommended.defaultFolderId;
                      return (
                        <div
                          key={item.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                            active
                              ? "border-maroon bg-maroon-tint/45"
                              : "border-line bg-paper/60 hover:border-line-strong"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setSelected({
                                folderId: item.id,
                                folderLabel: item.label,
                                folderPath: item.pathLabel,
                              })
                            }
                            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                          >
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                                active
                                  ? "border-maroon bg-maroon text-paper"
                                  : "border-line bg-surface text-maroon"
                              }`}
                            >
                              {active ? <Check size={14} weight="bold" /> : <Folder size={14} />}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-ink">
                                {item.label}
                                {isRec ? (
                                  <span className="ml-1.5 text-[10px] font-medium text-sage-deep">
                                    (Default)
                                  </span>
                                ) : null}
                              </p>
                              <p className="truncate text-[10px] text-ink-muted">
                                {item.pathLabel}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            title="Buka subfolder di dalamnya"
                            onClick={() =>
                              openFolderInBrowser(item.id, item.label, true)
                            }
                            className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-0.5 rounded-lg border border-line bg-surface px-2 text-[10px] font-medium text-ink-muted hover:border-maroon hover:text-maroon"
                          >
                            <span>Isi</span>
                            <CaretRight size={11} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {divisiPicks.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                    Folder Utama &amp; Divisi KKN 111
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {divisiPicks.map((item) => {
                      const active = selected.folderId === item.id;
                      return (
                        <div
                          key={item.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                            active
                              ? "border-maroon bg-maroon-tint/45"
                              : "border-line bg-paper/60 hover:border-line-strong"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setSelected({
                                folderId: item.id,
                                folderLabel: item.label,
                                folderPath: item.pathLabel,
                              })
                            }
                            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                          >
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                                active
                                  ? "border-maroon bg-maroon text-paper"
                                  : "border-line bg-surface text-maroon"
                              }`}
                            >
                              {active ? <Check size={14} weight="bold" /> : <Folder size={14} />}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-ink">
                                {item.label}
                              </p>
                              <p className="truncate text-[10px] text-ink-muted">
                                {item.pathLabel}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            title="Buka subfolder di dalamnya"
                            onClick={() =>
                              openFolderInBrowser(item.id, item.label, true)
                            }
                            className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-0.5 rounded-lg border border-line bg-surface px-2 text-[10px] font-medium text-ink-muted hover:border-maroon hover:text-maroon"
                          >
                            <span>Isi</span>
                            <CaretRight size={11} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </>
          ) : null}

          {tab === "browse" ? (
            <div className="space-y-3">
              {/* Breadcrumb */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-paper px-3 py-2">
                <div className="flex flex-wrap items-center gap-1 text-xs">
                  {breadcrumbs.map((b, idx) => (
                    <span key={`${b.id}-${idx}`} className="inline-flex items-center gap-1">
                      {idx > 0 ? <CaretRight size={12} className="text-ink-muted" /> : null}
                      <button
                        type="button"
                        onClick={() => {
                          const sliced = breadcrumbs.slice(0, idx + 1);
                          setBreadcrumbs(sliced);
                          void loadDriveFolder(b.id);
                        }}
                        className={`cursor-pointer rounded px-1.5 py-0.5 font-medium ${
                          idx === breadcrumbs.length - 1
                            ? "font-semibold text-maroon"
                            : "text-ink-muted hover:text-ink"
                        }`}
                      >
                        {b.name}
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void loadDriveFolder(currentBrowseNode.id)}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:text-ink"
                    title="Muat ulang isi folder"
                  >
                    <ArrowClockwise size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelected({
                        folderId: currentBrowseNode.id,
                        folderLabel: currentBrowseNode.name,
                        folderPath: currentBrowsePath,
                      })
                    }
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg bg-sage-deep px-2.5 text-[11px] font-semibold text-paper hover:opacity-90"
                  >
                    <Check size={12} weight="bold" />
                    <span>Pilih Folder Ini</span>
                  </button>
                </div>
              </div>

              {browseLoading ? (
                <div className="rounded-xl border border-line bg-paper/50 p-6 text-center text-xs text-ink-muted">
                  Memuat daftar subfolder Google Drive...
                </div>
              ) : browseError ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/70 bg-amber-50 p-3.5 text-xs text-amber-950">
                  <WarningCircle size={18} className="mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <p className="font-semibold">Tidak bisa membaca subfolder via API Key</p>
                    <p>{browseError}</p>
                    <p className="text-[11px] text-amber-900">
                      Tenang: kamu tetap bisa pilih dari <strong>Pintasan Folder KKN</strong>{" "}
                      atau tempel link foldernya langsung di tab <strong>Tempel Link Folder</strong>{" "}
                      (Apps Script tetap bisa mengunggah ke folder private akun KKN).
                    </p>
                  </div>
                </div>
              ) : subfolders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line-strong bg-paper/40 p-6 text-center text-xs text-ink-muted">
                  Tidak ada subfolder di dalam <strong>{currentBrowseNode.name}</strong>.
                  Klik <strong>Pilih Folder Ini</strong> di atas jika ingin menyimpan langsung ke folder ini.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {subfolders.map((sub) => {
                    const active = selected.folderId === sub.id;
                    return (
                      <div
                        key={sub.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 ${
                          active
                            ? "border-maroon bg-maroon-tint/45"
                            : "border-line bg-paper/60"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setSelected({
                              folderId: sub.id,
                              folderLabel: sub.name,
                              folderPath: `${currentBrowsePath} / ${sub.name}`,
                            })
                          }
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                        >
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                              active
                                ? "border-maroon bg-maroon text-paper"
                                : "border-line bg-surface text-maroon"
                            }`}
                          >
                            {active ? <Check size={14} weight="bold" /> : <Folder size={14} />}
                          </span>
                          <span className="truncate text-xs font-semibold text-ink">
                            {sub.name}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openFolderInBrowser(sub.id, sub.name, false)}
                          className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-0.5 rounded-lg border border-line bg-surface px-2 text-[10px] font-medium text-ink-muted hover:border-maroon hover:text-maroon"
                        >
                          <span>Buka</span>
                          <CaretRight size={11} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          {tab === "custom" ? (
            <div className="space-y-3 rounded-2xl border border-line bg-paper/60 p-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-ink">
                  Link atau Folder ID Google Drive Tujuan
                </label>
                <input
                  type="text"
                  value={customInput}
                  onChange={(e) => {
                    setCustomInput(e.target.value);
                    setCustomErr("");
                  }}
                  placeholder="https://drive.google.com/drive/folders/1e80j4YCYOMd0..."
                  className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-xs text-ink"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-ink">
                  Label Nama Folder (opsional)
                </label>
                <input
                  type="text"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="Misal: Folder Kegiatan Posyandu"
                  className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-xs text-ink"
                />
              </div>

              {customErr ? (
                <p className="text-xs font-medium text-red-700">{customErr}</p>
              ) : null}

              <button
                type="button"
                onClick={handleApplyCustom}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-maroon/30 bg-surface px-3.5 text-xs font-semibold text-maroon hover:bg-maroon-tint"
              >
                <Check size={14} weight="bold" />
                <span>Gunakan Folder dari Link Ini</span>
              </button>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-paper/75 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink-muted hover:text-ink sm:text-sm"
          >
            Batal
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => onConfirm(selected)}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-maroon px-4 text-xs font-semibold text-paper hover:bg-maroon-soft disabled:opacity-60 sm:text-sm"
          >
            <CloudArrowUp size={17} weight="bold" />
            <span>
              {busy
                ? "Mengirim ke Drive..."
                : `Simpan ke "${selected.folderLabel}"`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
