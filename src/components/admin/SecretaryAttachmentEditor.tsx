"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Camera,
  CaretDown,
  CaretUp,
  GoogleDriveLogo,
  ListChecks,
  Package,
  Paperclip,
  Plus,
  Table as TableIcon,
  Trash,
  UploadSimple,
  Users,
  X,
} from "@phosphor-icons/react";
import { DrivePhotoPickerModal } from "@/components/admin/DrivePhotoPickerModal";
import { RichTextareaField } from "@/components/admin/RichTextareaField";
import { uploadClientMedia } from "@/lib/client-upload";
import {
  type AttachmentPresetKind,
  createAttachmentPreset,
  type SecretaryAttachmentDraft,
  type SecretaryAttachmentTable,
} from "@/lib/secretary-drafts";

const PRESET_ACTIONS: Array<{
  kind: AttachmentPresetKind;
  label: string;
}> = [
  { kind: "rundown", label: "Susunan Acara" },
  { kind: "equipment", label: "Daftar Alat" },
  { kind: "participants", label: "Daftar Peserta" },
  { kind: "photos", label: "Foto Dokumentasi" },
  { kind: "blank", label: "Lampiran Kosong" },
];

function PresetIcon({ kind }: { kind: AttachmentPresetKind }) {
  switch (kind) {
    case "rundown":
      return <ListChecks size={13} weight="bold" />;
    case "equipment":
      return <Package size={13} weight="bold" />;
    case "participants":
      return <Users size={13} weight="bold" />;
    case "photos":
      return <Camera size={13} weight="bold" />;
    default:
      return <Plus size={13} weight="bold" />;
  }
}

export function SecretaryAttachmentEditor({
  attachments,
  onChange,
  driveFolderUrl,
  onNotifyError,
  title = "Lampiran Tambahan (Halaman Berikutnya)",
}: {
  attachments: SecretaryAttachmentDraft[];
  onChange: (next: SecretaryAttachmentDraft[]) => void;
  driveFolderUrl?: string;
  onNotifyError?: (msg: string) => void;
  title?: string;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(
    attachments[0]?.id ?? null
  );
  const [drivePickerForId, setDrivePickerForId] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  function addPreset(kind: AttachmentPresetKind) {
    const nextItem = createAttachmentPreset(kind, attachments.length + 1);
    onChange([...attachments, nextItem]);
    setExpandedId(nextItem.id);
  }

  function updateItem(id: string, patch: Partial<SecretaryAttachmentDraft>) {
    onChange(
      attachments.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  function removeItem(id: string) {
    const next = attachments.filter((item) => item.id !== id);
    onChange(next);
    if (expandedId === id) {
      setExpandedId(next[0]?.id ?? null);
    }
  }

  function moveItem(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= attachments.length) return;
    const next = [...attachments];
    const [picked] = next.splice(index, 1);
    next.splice(target, 0, picked);
    onChange(next);
  }

  function updateTable(
    id: string,
    updater: (cur: SecretaryAttachmentTable) => SecretaryAttachmentTable
  ) {
    const found = attachments.find((a) => a.id === id);
    if (!found?.table) return;
    updateItem(id, { table: updater(found.table) });
  }

  async function handleLocalPhotoUpload(attId: string, files: FileList | null) {
    if (!files || files.length === 0) return;
    const target = attachments.find((a) => a.id === attId);
    if (!target) return;

    setUploadingId(attId);
    try {
      const uploaded: Array<{ url: string; caption: string }> = [];
      for (const file of Array.from(files).slice(0, 6)) {
        const res = await uploadClientMedia(file, "journals");
        const cleanName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
        uploaded.push({ url: res.url, caption: cleanName });
      }
      updateItem(attId, {
        images: [...(target.images ?? []), ...uploaded],
      });
    } catch (err) {
      onNotifyError?.(
        err instanceof Error ? err.message : "Gagal mengunggah foto lampiran."
      );
    } finally {
      setUploadingId(null);
    }
  }

  const activeDriveTarget = attachments.find((a) => a.id === drivePickerForId);

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-paper/45 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Paperclip size={15} weight="bold" className="text-maroon" />
          <h4 className="text-xs font-bold tracking-wide text-ink uppercase">
            {title} ({attachments.length})
          </h4>
        </div>
        <span className="text-[11px] text-ink-muted">
          Otomatis masuk ke halaman belakang dokumen Word (.docx) &amp; PDF
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PRESET_ACTIONS.map((preset) => (
          <button
            key={preset.kind}
            type="button"
            onClick={() => addPreset(preset.kind)}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:border-maroon hover:text-maroon active:scale-[0.98]"
          >
            <PresetIcon kind={preset.kind} />
            <span>+ {preset.label}</span>
          </button>
        ))}
      </div>

      {attachments.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-surface/60 px-3.5 py-2.5 text-xs text-ink-muted">
          Belum ada lampiran. Klik salah satu template di atas jika surat ini
          membutuhkan halaman susunan acara, daftar alat, daftar panitia, atau
          foto dokumentasi.
        </p>
      ) : (
        <div className="space-y-2.5">
          {attachments.map((att, idx) => {
            const isOpen = expandedId === att.id;
            const table = att.table;
            return (
              <div
                key={att.id}
                className="overflow-hidden rounded-xl border border-line bg-surface"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper/55 px-3.5 py-2.5">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : att.id)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                  >
                    {isOpen ? (
                      <CaretUp size={14} weight="bold" className="shrink-0 text-maroon" />
                    ) : (
                      <CaretDown size={14} weight="bold" className="shrink-0 text-ink-muted" />
                    )}
                    <span className="truncate text-xs font-bold text-ink">
                      {att.label || `Lampiran ${idx + 1}`}
                      {att.title ? ` — ${att.title}` : ""}
                    </span>
                    <span className="shrink-0 text-[11px] text-ink-muted">
                      {[
                        table ? `Tabel ${table.rows.length}x${table.headers.length}` : "",
                        att.images.length > 0 ? `${att.images.length} foto` : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      title="Naikkan urutan"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:text-ink disabled:opacity-40"
                    >
                      <ArrowUp size={12} weight="bold" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === attachments.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      title="Turunkan urutan"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:text-ink disabled:opacity-40"
                    >
                      <ArrowDown size={12} weight="bold" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(att.id)}
                      title="Hapus lampiran"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:border-red-300 hover:text-red-700"
                    >
                      <Trash size={12} weight="bold" />
                    </button>
                  </div>
                </div>

                {isOpen ? (
                  <div className="space-y-3.5 p-3.5">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-ink-muted">
                          Label Lampiran (misal: LAMPIRAN I)
                        </label>
                        <input
                          type="text"
                          value={att.label}
                          onChange={(e) =>
                            updateItem(att.id, { label: e.target.value })
                          }
                          className="h-9 w-full rounded-xl border border-line bg-paper/40 px-3 text-sm text-ink focus:border-maroon focus:bg-surface focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-ink-muted">
                          Judul Lampiran
                        </label>
                        <input
                          type="text"
                          value={att.title}
                          onChange={(e) =>
                            updateItem(att.id, { title: e.target.value })
                          }
                          className="h-9 w-full rounded-xl border border-line bg-paper/40 px-3 text-sm text-ink focus:border-maroon focus:bg-surface focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-ink-muted">
                          Subjudul / Nomor Surat Acuan (opsional)
                        </label>
                        <input
                          type="text"
                          value={att.subtitle}
                          onChange={(e) =>
                            updateItem(att.id, { subtitle: e.target.value })
                          }
                          placeholder="Contoh: Nomor: 003/KKN111-UNSIL/XII/2026 — Perihal: Permohonan Peminjaman Alat"
                          className="h-9 w-full rounded-xl border border-line bg-paper/40 px-3 text-sm text-ink focus:border-maroon focus:bg-surface focus:outline-none"
                        />
                      </div>
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink">
                      <input
                        type="checkbox"
                        checked={att.pageBreakBefore !== false}
                        onChange={(e) =>
                          updateItem(att.id, {
                            pageBreakBefore: e.target.checked,
                          })
                        }
                        className="h-4 w-4 accent-maroon"
                      />
                      <span>Mulai lampiran ini di halaman baru</span>
                    </label>

                    <RichTextareaField
                      label="Paragraf Pengantar / Keterangan Lampiran (opsional)"
                      rows={3}
                      value={att.bodyText}
                      onChange={(bodyText) => updateItem(att.id, { bodyText })}
                      placeholder="Tambahkan keterangan atau catatan bila perlu..."
                    />

                    {/* Dynamic Table Section */}
                    <div className="space-y-2 rounded-xl border border-line bg-paper/35 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                          <TableIcon size={14} weight="bold" className="text-maroon" />
                          <span>Tabel Lampiran</span>
                        </span>
                        {!table ? (
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(att.id, {
                                table: {
                                  headers: ["No", "Uraian", "Keterangan"],
                                  rows: [["1", "", ""]],
                                },
                              })
                            }
                            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-[11px] font-semibold text-maroon hover:border-maroon"
                          >
                            <Plus size={12} weight="bold" />
                            <span>Tambah Tabel</span>
                          </button>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateTable(att.id, (cur) => ({
                                  headers: [
                                    ...cur.headers,
                                    `Kolom ${cur.headers.length + 1}`,
                                  ],
                                  rows: cur.rows.map((r) => [...r, ""]),
                                }))
                              }
                              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface px-2 text-[11px] font-medium hover:border-maroon"
                            >
                              + Kolom
                            </button>
                            {table.headers.length > 1 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  updateTable(att.id, (cur) => ({
                                    headers: cur.headers.slice(0, -1),
                                    rows: cur.rows.map((r) => r.slice(0, -1)),
                                  }))
                                }
                                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface px-2 text-[11px] font-medium hover:border-maroon"
                              >
                                - Kolom
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() =>
                                updateTable(att.id, (cur) => ({
                                  ...cur,
                                  rows: [
                                    ...cur.rows,
                                    Array.from(
                                      { length: cur.headers.length },
                                      (_, ci) =>
                                        ci === 0 &&
                                        cur.headers[0]?.trim().toLowerCase() === "no"
                                          ? String(cur.rows.length + 1)
                                          : ""
                                    ),
                                  ],
                                }))
                              }
                              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface px-2 text-[11px] font-semibold text-maroon hover:border-maroon"
                            >
                              + Baris
                            </button>
                            <button
                              type="button"
                              onClick={() => updateItem(att.id, { table: null })}
                              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface px-2 text-[11px] text-ink-muted hover:text-red-700"
                            >
                              Hapus Tabel
                            </button>
                          </div>
                        )}
                      </div>

                      {table ? (
                        <div className="overflow-x-auto rounded-lg border border-line bg-surface">
                          <table className="w-full min-w-[460px] border-collapse text-xs">
                            <thead className="bg-paper-deep/65">
                              <tr>
                                {table.headers.map((hdr, hi) => (
                                  <th
                                    key={hi}
                                    className="border-b border-line p-1.5 font-semibold"
                                  >
                                    <input
                                      type="text"
                                      value={hdr}
                                      onChange={(e) =>
                                        updateTable(att.id, (cur) => ({
                                          ...cur,
                                          headers: cur.headers.map((h, i) =>
                                            i === hi ? e.target.value : h
                                          ),
                                        }))
                                      }
                                      placeholder={`Header ${hi + 1}`}
                                      className="h-7 w-full rounded border border-line bg-surface px-2 text-xs font-semibold"
                                    />
                                  </th>
                                ))}
                                <th className="w-8 border-b border-line" />
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                              {table.rows.map((row, ri) => (
                                <tr key={ri}>
                                  {table.headers.map((_, ci) => (
                                    <td key={ci} className="p-1">
                                      <input
                                        type="text"
                                        value={row[ci] ?? ""}
                                        onChange={(e) =>
                                          updateTable(att.id, (cur) => ({
                                            ...cur,
                                            rows: cur.rows.map((r, rIdx) =>
                                              rIdx === ri
                                                ? cur.headers.map((__, cIdx) =>
                                                    cIdx === ci
                                                      ? e.target.value
                                                      : r[cIdx] ?? ""
                                                  )
                                                : r
                                            ),
                                          }))
                                        }
                                        className="h-7 w-full rounded border border-line px-2 text-xs"
                                      />
                                    </td>
                                  ))}
                                  <td className="p-1 text-center">
                                    <button
                                      type="button"
                                      disabled={table.rows.length <= 1}
                                      onClick={() =>
                                        updateTable(att.id, (cur) => ({
                                          ...cur,
                                          rows: cur.rows.filter(
                                            (_, rIdx) => rIdx !== ri
                                          ),
                                        }))
                                      }
                                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-ink-muted hover:text-red-700 disabled:opacity-35"
                                    >
                                      <X size={12} />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : null}
                    </div>

                    {/* Attachment Photos Section */}
                    <div className="space-y-2.5 rounded-xl border border-line bg-paper/35 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                          <Camera size={14} weight="bold" className="text-maroon" />
                          <span>Foto / Gambar Lampiran ({att.images.length})</span>
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <label className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-[11px] font-semibold text-ink hover:border-maroon hover:text-maroon">
                            <UploadSimple size={12} weight="bold" />
                            <span>
                              {uploadingId === att.id
                                ? "Mengunggah..."
                                : "Unggah Foto"}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              disabled={uploadingId === att.id}
                              onChange={(e) => {
                                void handleLocalPhotoUpload(
                                  att.id,
                                  e.target.files
                                );
                                e.target.value = "";
                              }}
                              className="sr-only"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setDrivePickerForId(att.id)}
                            className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-sage/40 bg-sage-tint/60 px-2.5 text-[11px] font-semibold text-sage-deep hover:bg-sage-tint"
                          >
                            <GoogleDriveLogo size={12} weight="bold" />
                            <span>Pilih dari Drive</span>
                          </button>
                        </div>
                      </div>

                      {att.images.length > 0 ? (
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {att.images.map((img, imIdx) => (
                            <div
                              key={`${att.id}-img-${imIdx}`}
                              className="flex items-start gap-2.5 rounded-xl border border-line bg-surface p-2"
                            >
                              <img
                                src={img.url}
                                alt={img.caption || "Foto lampiran"}
                                className="h-16 w-20 shrink-0 rounded-lg border border-line object-cover"
                              />
                              <div className="min-w-0 flex-1 space-y-1">
                                <input
                                  type="text"
                                  value={img.caption}
                                  onChange={(e) =>
                                    updateItem(att.id, {
                                      images: att.images.map((item, i) =>
                                        i === imIdx
                                          ? { ...item, caption: e.target.value }
                                          : item
                                      ),
                                    })
                                  }
                                  placeholder="Keterangan gambar (opsional)"
                                  className="h-7 w-full rounded border border-line px-2 text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateItem(att.id, {
                                      images: att.images.filter(
                                        (_, i) => i !== imIdx
                                      ),
                                    })
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-ink-muted hover:text-red-700"
                                >
                                  <Trash size={11} />
                                  <span>Hapus foto</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <DrivePhotoPickerModal
        open={Boolean(activeDriveTarget)}
        onClose={() => setDrivePickerForId(null)}
        maxSelect={6}
        initialFolderUrl={driveFolderUrl}
        alreadySelectedUrls={
          activeDriveTarget?.images.map((i) => i.url) ?? []
        }
        onConfirm={(picked) => {
          if (!activeDriveTarget) return;
          const existing = new Set(activeDriveTarget.images.map((i) => i.url));
          const additions = picked
            .filter((p) => !existing.has(p.url))
            .map((p) => ({
              url: p.url,
              caption: p.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
            }));
          updateItem(activeDriveTarget.id, {
            images: [...activeDriveTarget.images, ...additions],
          });
          setDrivePickerForId(null);
        }}
      />
    </section>
  );
}
