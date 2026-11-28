"use client";

import { useState } from "react";
import { FloppyDisk } from "@phosphor-icons/react";
import type { VerificationStatus, VillageProfile } from "@/types/kkn";

export function AdminVillageTab({
  village,
  onSaved,
  onNotify,
}: {
  village: VillageProfile;
  onSaved: (next: VillageProfile) => void;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
}) {
  const [form, setForm] = useState<VillageProfile>(village);
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/village", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan profil desa.");
      onSaved(json.data);
      onNotify("Profil Desa Muncang & status verifikasi berhasil diperbarui.");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal menyimpan profil desa.",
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
          <h2 className="text-xl font-bold text-ink">
            Profil Desa Muncang &amp; Verifikasi Lapangan
          </h2>
          <p className="text-sm text-ink-muted">
            Perbarui data hasil konfirmasi Pemerintah Desa serta status 12
            indikator lapangan.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-maroon px-4 text-sm font-semibold text-paper hover:bg-maroon-soft disabled:opacity-60"
        >
          <FloppyDisk size={17} weight="bold" />
          <span>{saving ? "Menyimpan..." : "Simpan data desa"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="space-y-1.5 md:col-span-3">
          <label className="block text-xs font-semibold text-ink">
            Ringkasan Desa Muncang
          </label>
          <textarea
            rows={3}
            value={form.overview}
            onChange={(e) => setForm({ ...form, overview: e.target.value })}
            className="w-full rounded-xl border border-line bg-surface p-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-ink">
            Nama Kepala Desa
          </label>
          <input
            type="text"
            value={form.villageHeadName}
            onChange={(e) =>
              setForm({ ...form, villageHeadName: e.target.value })
            }
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-ink">
            Luas Wilayah (km²)
          </label>
          <input
            type="text"
            value={form.areaKm2}
            onChange={(e) => setForm({ ...form, areaKm2: e.target.value })}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-ink">
            Penduduk Acuan (jiwa)
          </label>
          <input
            type="number"
            value={form.populationBps2023}
            onChange={(e) =>
              setForm({
                ...form,
                populationBps2023: Number(e.target.value) || 0,
              })
            }
            className="font-mono-num h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5 md:col-span-3">
          <label className="block text-xs font-semibold text-ink">
            Catatan Pembagian Wilayah (Dusun / Kedusunan)
          </label>
          <textarea
            rows={2}
            value={form.dusunCountUpdateNote}
            onChange={(e) =>
              setForm({ ...form, dusunCountUpdateNote: e.target.value })
            }
            className="w-full rounded-xl border border-line bg-surface p-3 text-sm"
          />
        </div>
      </div>

      <div className="space-y-3 border-t border-line pt-5">
        <h3 className="text-sm font-bold text-ink">
          Checklist 12 Data Verifikasi Lapangan
        </h3>
        <div className="space-y-3">
          {form.verificationItems.map((item, idx) => (
            <div
              key={item.id}
              className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-surface p-4 md:grid-cols-12"
            >
              <div className="md:col-span-4">
                <p className="text-sm font-semibold text-ink">
                  {idx + 1}. {item.topic}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">{item.detail}</p>
              </div>
              <div className="md:col-span-3">
                <label className="mb-1 block text-[11px] font-medium text-ink-muted">
                  Status
                </label>
                <select
                  value={item.status}
                  onChange={(e) => {
                    const next = [...form.verificationItems];
                    next[idx] = {
                      ...next[idx],
                      status: e.target.value as VerificationStatus,
                    };
                    setForm({ ...form, verificationItems: next });
                  }}
                  className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-xs"
                >
                  <option value="Belum Diverifikasi">Belum Diverifikasi</option>
                  <option value="Sedang Konfirmasi">Sedang Konfirmasi</option>
                  <option value="Terverifikasi">Terverifikasi</option>
                </select>
              </div>
              <div className="md:col-span-5">
                <label className="mb-1 block text-[11px] font-medium text-ink-muted">
                  Hasil / Catatan Lapangan
                </label>
                <input
                  type="text"
                  value={item.fieldNotes}
                  onChange={(e) => {
                    const next = [...form.verificationItems];
                    next[idx] = { ...next[idx], fieldNotes: e.target.value };
                    setForm({ ...form, verificationItems: next });
                  }}
                  placeholder="Isi angka/temuan setelah konfirmasi desa..."
                  className="h-9 w-full rounded-lg border border-line px-2.5 text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
