"use client";

import { useState } from "react";
import { ArrowSquareOut, FloppyDisk } from "@phosphor-icons/react";
import {
  buildGoogleMapsSearchUrl,
  isShortMapsUrl,
  sanitizeMapsUrl,
} from "@/lib/location";
import { formatScheduleRange } from "@/lib/schedule";
import type { KknPhase, SiteSettings } from "@/types/kkn";

export function AdminSettingsTab({
  settings,
  onSaved,
  onNotify,
}: {
  settings: SiteSettings;
  onSaved: (next: SiteSettings) => void;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
}) {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [resolvingMap, setResolvingMap] = useState(false);

  async function handlePoskoMapChange(raw: string) {
    setForm((prev) => ({ ...prev, poskoMapUrl: raw }));
    const cleaned = sanitizeMapsUrl(raw);
    if (!cleaned || !isShortMapsUrl(cleaned)) return;
    setResolvingMap(true);
    try {
      const res = await fetch("/api/admin/maps-resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: cleaned }),
      });
      if (res.ok) {
        const json = (await res.json()) as { resolvedUrl?: string };
        if (json.resolvedUrl) {
          setForm((prev) => ({ ...prev, poskoMapUrl: json.resolvedUrl }));
        }
      }
    } catch {
      // Keep pasted link intact
    } finally {
      setResolvingMap(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan.");
      onSaved(json.data);
      onNotify("Pengaturan umum berhasil disimpan.");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal menyimpan pengaturan.",
        "err"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-ink">Pengaturan Umum Kelompok</h2>
          <p className="text-sm text-ink-muted">
            Perbarui periode pelaksanaan, alamat posko, tagline, prinsip kerja,
            dan visibilitas NPM.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-maroon px-4 text-sm font-semibold text-paper hover:bg-maroon-soft disabled:opacity-60"
        >
          <FloppyDisk size={17} weight="bold" />
          <span>{saving ? "Menyimpan..." : "Simpan perubahan"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            Nama Kelompok
          </label>
          <input
            type="text"
            value={form.groupName}
            onChange={(e) => setForm({ ...form, groupName: e.target.value })}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            Fase Pelaksanaan Saat Ini
          </label>
          <select
            value={form.phase}
            onChange={(e) =>
              setForm({ ...form, phase: e.target.value as KknPhase })
            }
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          >
            <option value="Pra-KKN">Pra-KKN</option>
            <option value="Pelaksanaan">Pelaksanaan</option>
            <option value="Pasca-KKN">Pasca-KKN</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            Periode KKN
          </label>
          <input
            type="text"
            value={form.periodLabel}
            onChange={(e) => setForm({ ...form, periodLabel: e.target.value })}
            placeholder="Contoh: Periode I, Tahun Akademik 2026/2027"
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            Tanggal Mulai KKN (mengatur Matriks Harian)
          </label>
          <input
            type="date"
            value={form.startDate || "2026-12-05"}
            onChange={(e) => {
              const nextStart = e.target.value;
              setForm({
                ...form,
                startDate: nextStart,
                scheduleLabel: formatScheduleRange(nextStart, form.endDate),
              });
            }}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            Tanggal Selesai KKN (mengatur Matriks Harian)
          </label>
          <input
            type="date"
            value={form.endDate || "2026-12-31"}
            onChange={(e) => {
              const nextEnd = e.target.value;
              setForm({
                ...form,
                endDate: nextEnd,
                scheduleLabel: formatScheduleRange(form.startDate, nextEnd),
              });
            }}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            Teks Jadwal Pelaksanaan (tampil di Beranda)
          </label>
          <input
            type="text"
            value={form.scheduleLabel}
            onChange={(e) => setForm({ ...form, scheduleLabel: e.target.value })}
            placeholder="Contoh: 5–31 Desember 2026"
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            Tema KKN (untuk Kop Laporan LPPM)
          </label>
          <input
            type="text"
            value={form.themeName}
            onChange={(e) => setForm({ ...form, themeName: e.target.value })}
            placeholder="Contoh: Pemberdayaan Ekonomi Kreatif & Digitalisasi Desa"
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            Tagline / Slogan Kelompok
          </label>
          <input
            type="text"
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <label className="block text-sm font-medium text-ink">
            Deskripsi Pengantar Beranda
          </label>
          <textarea
            rows={3}
            value={form.heroIntro}
            onChange={(e) => setForm({ ...form, heroIntro: e.target.value })}
            className="w-full rounded-xl border border-line bg-surface p-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            Dosen Pembimbing Lapangan (Gelar Lengkap)
          </label>
          <input
            type="text"
            value={form.dplName}
            onChange={(e) => setForm({ ...form, dplName: e.target.value })}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            Nama DPL di Tanda Tangan Laporan &amp; NIP
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={form.dplShortName}
              onChange={(e) =>
                setForm({ ...form, dplShortName: e.target.value })
              }
              placeholder="Ir. Randi Rizal, Ph.D."
              className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
            />
            <input
              type="text"
              value={form.dplNip}
              onChange={(e) => setForm({ ...form, dplNip: e.target.value })}
              placeholder="NIP DPL"
              className="font-mono-num h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            Koordinator Desa (Nama &amp; NPM di Tanda Tangan)
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={form.kordesName}
              onChange={(e) => setForm({ ...form, kordesName: e.target.value })}
              className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
            />
            <input
              type="text"
              value={form.kordesNpm}
              onChange={(e) => setForm({ ...form, kordesNpm: e.target.value })}
              className="font-mono-num h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            Email Resmi
          </label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            Alamat Posko Desa Muncang
          </label>
          <input
            type="text"
            value={form.poskoAddress}
            onChange={(e) => setForm({ ...form, poskoAddress: e.target.value })}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            Catatan Status Posko
          </label>
          <input
            type="text"
            value={form.poskoNote}
            onChange={(e) => setForm({ ...form, poskoNote: e.target.value })}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-sm font-medium text-ink">
              Tautan Google Maps Posko / Lokasi (opsional — tampil di halaman Kontak)
            </label>
            <a
              href={
                form.poskoMapUrl
                  ? sanitizeMapsUrl(form.poskoMapUrl) ||
                    buildGoogleMapsSearchUrl(form.poskoAddress)
                  : buildGoogleMapsSearchUrl(form.poskoAddress)
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-maroon hover:underline"
            >
              <span>Buka Google Maps</span>
              <ArrowSquareOut size={13} />
            </a>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="url"
              value={form.poskoMapUrl ?? ""}
              onChange={(e) => handlePoskoMapChange(e.target.value)}
              placeholder="Tempel pin Google Maps (https://maps.app.goo.gl/... atau https://www.google.com/maps/...)"
              className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-sm"
            />
            {form.poskoMapUrl ? (
              <button
                type="button"
                onClick={() => setForm({ ...form, poskoMapUrl: "" })}
                className="h-10 cursor-pointer rounded-xl border border-line bg-surface px-3 text-xs text-ink-muted hover:text-red-700"
              >
                Reset
              </button>
            ) : null}
          </div>
          {resolvingMap ? (
            <p className="text-xs text-ink-muted">
              Menghubungkan pin Google Maps...
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            Instagram Handle
          </label>
          <input
            type="text"
            value={form.instagramHandle}
            onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">
            TikTok Handle
          </label>
          <input
            type="text"
            value={form.tiktokHandle}
            onChange={(e) => setForm({ ...form, tiktokHandle: e.target.value })}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <label className="block text-sm font-medium text-ink">
            Link Folder Google Drive Dokumentasi (untuk PDD)
          </label>
          <input
            type="text"
            inputMode="url"
            value={form.driveFolderUrl ?? ""}
            onChange={(e) =>
              setForm({ ...form, driveFolderUrl: e.target.value })
            }
            placeholder="https://drive.google.com/drive/folders/..."
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
          <p className="text-xs text-ink-muted">
            Setel akses folder dokumentasi KKN di Google Drive ke{" "}
            <strong>Siapa saja yang memiliki link (Pelihat)</strong>. Setelah
            disimpan, PDD bisa langsung memilih foto dari folder ini di tab
            Jurnal &amp; Galeri.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-surface p-4">
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-ink">
              Tampilkan NPM pada halaman publik Tim KKN
            </p>
            <p className="text-xs text-ink-muted">
              Jika dinonaktifkan, NPM hanya tersimpan di dalam dashboard admin.
            </p>
          </div>
          <input
            type="checkbox"
            checked={form.showMemberNpm}
            onChange={(e) =>
              setForm({ ...form, showMemberNpm: e.target.checked })
            }
            className="h-5 w-5 accent-maroon"
          />
        </label>
      </div>

      <div className="space-y-3 border-t border-line pt-5">
        <h3 className="text-sm font-bold text-ink">
          Prinsip / Arah Pengabdian Kelompok
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {form.principles.map((p, idx) => (
            <div
              key={idx}
              className="space-y-2 rounded-xl border border-line bg-surface p-4"
            >
              <label className="block text-xs font-medium text-ink-muted">
                Judul Prinsip {idx + 1}
              </label>
              <input
                type="text"
                value={p.title}
                onChange={(e) => {
                  const next = [...form.principles];
                  next[idx] = { ...next[idx], title: e.target.value };
                  setForm({ ...form, principles: next });
                }}
                className="h-9 w-full rounded-lg border border-line px-2.5 text-sm"
              />
              <label className="block text-xs font-medium text-ink-muted">
                Penjelasan
              </label>
              <textarea
                rows={3}
                value={p.description}
                onChange={(e) => {
                  const next = [...form.principles];
                  next[idx] = { ...next[idx], description: e.target.value };
                  setForm({ ...form, principles: next });
                }}
                className="w-full rounded-lg border border-line p-2.5 text-xs"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
