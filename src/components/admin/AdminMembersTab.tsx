"use client";

import { useState } from "react";
import {
  InstagramLogo,
  PencilSimple,
  Plus,
  Trash,
  UploadSimple,
  X,
} from "@phosphor-icons/react";
import { DIVISIONS } from "@/lib/seed-data";
import type { DivisionName, Member } from "@/types/kkn";

const EMPTY_MEMBER: Omit<Member, "id"> = {
  order: 19,
  name: "",
  npm: "",
  role: "Anggota",
  division: "Divisi Acara",
  major: "",
  instagram: "",
  photoUrl: "",
  isVacant: false,
};

export function AdminMembersTab({
  members,
  onChange,
  onNotify,
}: {
  members: Member[];
  onChange: (next: Member[]) => void;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
}) {
  const [editing, setEditing] = useState<(Omit<Member, "id"> & { id?: string }) | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function handlePhotoUpload(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "members");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengunggah foto.");
      setEditing((prev) => (prev ? { ...prev, photoUrl: json.url } : prev));
      onNotify("Foto anggota berhasil diunggah.");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal mengunggah foto.",
        "err"
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan anggota.");
      const saved = json.data as Member;
      const exists = members.some((m) => m.id === saved.id);
      const next = exists
        ? members.map((m) => (m.id === saved.id ? saved : m))
        : [...members, saved];
      next.sort((a, b) => a.order - b.order);
      onChange(next);
      setEditing(null);
      onNotify(`Data ${saved.name} berhasil disimpan.`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal menyimpan anggota.",
        "err"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(member: Member) {
    if (!confirm(`Hapus ${member.name} dari daftar kepanitiaan?`)) return;
    try {
      const res = await fetch(`/api/admin/members?id=${encodeURIComponent(member.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Gagal menghapus anggota.");
      const reindexed = members
        .filter((m) => m.id !== member.id)
        .map((m, idx) => ({ ...m, order: idx + 1 }));
      onChange(reindexed);
      onNotify(`${member.name} telah dihapus.`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal menghapus anggota.",
        "err"
      );
    }
  }

  const activeCount = members.filter((m) => !m.isVacant).length;
  const vacantCount = members.length - activeCount;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-ink">
            Anggota &amp; Kepanitiaan ({activeCount} anggota
            {vacantCount > 0 ? `, ${vacantCount} kosong` : ""})
          </h2>
          <p className="text-sm text-ink-muted">
            Unggah atau ganti foto anggota, lengkapi username Instagram, dan
            kelola susunan kepanitiaan kelompok.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              ...EMPTY_MEMBER,
              order: members.length + 1,
            })
          }
          className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-maroon px-4 text-sm font-semibold text-paper hover:bg-maroon-soft"
        >
          <Plus size={17} weight="bold" />
          <span>Tambah anggota</span>
        </button>
      </div>

      {editing ? (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-maroon/25 bg-surface p-5 sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-base font-bold text-ink">
              {editing.id ? "Edit Data Anggota" : "Tambah Anggota Baru"}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Tutup form anggota"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line text-ink-muted hover:text-ink"
            >
              <X size={16} />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) =>
                  setEditing({ ...editing, name: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">NPM</label>
              <input
                type="text"
                required
                value={editing.npm}
                onChange={(e) =>
                  setEditing({ ...editing, npm: e.target.value })
                }
                className="font-mono-num h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Divisi
              </label>
              <select
                value={editing.division}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    division: e.target.value as DivisionName,
                  })
                }
                className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
              >
                {DIVISIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Jabatan
              </label>
              <input
                type="text"
                required
                value={editing.role}
                onChange={(e) =>
                  setEditing({ ...editing, role: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Jurusan / Program Studi
              </label>
              <input
                type="text"
                required
                value={editing.major}
                onChange={(e) =>
                  setEditing({ ...editing, major: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Username Instagram (tanpa @)
              </label>
              <input
                type="text"
                value={editing.instagram}
                onChange={(e) =>
                  setEditing({ ...editing, instagram: e.target.value })
                }
                placeholder="contoh: fathir.rf"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Urutan Tampil
              </label>
              <input
                type="number"
                min={1}
                value={editing.order}
                onChange={(e) =>
                  setEditing({ ...editing, order: Number(e.target.value) || 1 })
                }
                className="font-mono-num h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={editing.isVacant}
                  onChange={(e) =>
                    setEditing({ ...editing, isVacant: e.target.checked })
                  }
                  className="h-4 w-4 accent-maroon"
                />
                <span>Tandai sebagai slot belum terisi</span>
              </label>
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Foto Profil Anggota
              </label>
              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-paper/60 p-4">
                {editing.photoUrl ? (
                  <img
                    src={editing.photoUrl}
                    alt="Pratinjau foto anggota"
                    className="h-16 w-16 rounded-xl object-cover ring-1 ring-line"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface text-xs text-ink-muted">
                    Belum ada
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-maroon/30 bg-surface px-3 text-xs font-semibold text-maroon hover:bg-maroon-tint">
                    <UploadSimple size={15} weight="bold" />
                    <span>{uploading ? "Mengunggah..." : "Unggah foto"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploading}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handlePhotoUpload(f);
                      }}
                    />
                  </label>
                  {editing.photoUrl ? (
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, photoUrl: "" })}
                      className="h-9 cursor-pointer rounded-lg border border-line bg-surface px-3 text-xs text-ink-muted hover:text-red-700"
                    >
                      Hapus foto
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-10 cursor-pointer rounded-xl border border-line px-4 text-sm font-medium text-ink-muted"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="h-10 cursor-pointer rounded-xl bg-maroon px-5 text-sm font-semibold text-paper hover:bg-maroon-soft disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan anggota"}
            </button>
          </div>
        </form>
      ) : null}

      {/* Mobile Card List (< md) — Zero cramped table scrolling */}
      <div className="space-y-3 md:hidden">
        {members.map((m, idx) => (
          <div
            key={`card-${m.id}`}
            className="rounded-2xl border border-line bg-surface p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                {m.photoUrl ? (
                  <img
                    src={m.photoUrl}
                    alt={m.name}
                    className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-line"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-paper-deep text-xs font-semibold text-ink-muted">
                    {m.isVacant ? "-" : m.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">
                    <span className="font-mono-num mr-1.5 text-xs text-ink-muted">
                      #{idx + 1}
                    </span>
                    {m.name}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    {m.role} &middot; {m.division.replace(/^Divisi\s+/i, "")}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-ink-muted">
                    {m.major} &middot;{" "}
                    <span className="font-mono-num text-ink">{m.npm}</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <div className="text-xs">
                {m.instagram ? (
                  <a
                    href={`https://www.instagram.com/${m.instagram.replace(/^@+/, "")}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-maroon hover:underline"
                  >
                    <InstagramLogo size={14} />@{m.instagram.replace(/^@+/, "")}
                  </a>
                ) : (
                  <span className="text-ink-muted">IG belum diisi</span>
                )}
              </div>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditing(m)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink hover:border-maroon hover:text-maroon"
                >
                  <PencilSimple size={14} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(m)}
                  aria-label={`Hapus ${m.name}`}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:border-red-300 hover:text-red-700"
                >
                  <Trash size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table (md+) */}
      <div className="hidden overflow-x-auto rounded-2xl border border-line bg-surface md:block">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-paper/60 text-xs text-ink-muted">
              <th className="px-4 py-3 font-semibold">#</th>
              <th className="px-4 py-3 font-semibold">Anggota</th>
              <th className="px-4 py-3 font-semibold">NPM</th>
              <th className="px-4 py-3 font-semibold">Divisi &amp; Jabatan</th>
              <th className="px-4 py-3 font-semibold">Instagram</th>
              <th className="px-4 py-3 text-right font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {members.map((m, idx) => (
              <tr key={m.id} className="hover:bg-paper/40">
                <td className="font-mono-num px-4 py-3 text-xs text-ink-muted">
                  {idx + 1}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {m.photoUrl ? (
                      <img
                        src={m.photoUrl}
                        alt={m.name}
                        className="h-9 w-9 rounded-lg object-cover ring-1 ring-line"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-paper-deep text-xs font-semibold text-ink-muted">
                        {m.isVacant ? "-" : m.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-ink">
                        {m.name}
                        {m.isVacant ? (
                          <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                            Kosong
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs text-ink-muted">{m.major}</p>
                    </div>
                  </div>
                </td>
                <td className="font-mono-num px-4 py-3 text-xs text-ink">
                  {m.npm}
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-ink">{m.role}</p>
                  <p className="text-xs text-ink-muted">
                    {m.division.replace(/^Divisi\s+/i, "")}
                  </p>
                </td>
                <td className="px-4 py-3 text-xs">
                  {m.instagram ? (
                    <a
                      href={`https://www.instagram.com/${m.instagram.replace(/^@+/, "")}/`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-maroon hover:underline"
                    >
                      <InstagramLogo size={14} />@{m.instagram.replace(/^@+/, "")}
                    </a>
                  ) : (
                    <span className="text-ink-muted">Belum diisi</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditing(m)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink hover:border-maroon hover:text-maroon"
                    >
                      <PencilSimple size={14} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(m)}
                      aria-label={`Hapus ${m.name}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:border-red-300 hover:text-red-700"
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
