"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowCounterClockwise,
  Eye,
  FileDoc,
  PencilSimple,
  Plus,
  Trash,
} from "@phosphor-icons/react";
import { RichTextareaField } from "@/components/admin/RichTextareaField";
import { SecretaryWordCanvas } from "@/components/admin/SecretaryWordCanvas";
import type { ManualEditSubMode } from "@/components/admin/SecretaryManualEditor";
import type {
  AgendaDraft,
  HarianDraft,
  HarianRowDraft,
  LppmEditableDraft,
  MatriksDraft,
  MatriksRowDraft,
  MingguanDraft,
  RencanaDraft,
  RencanaRowDraft,
} from "@/lib/lppm-drafts";
import {
  wordBlocksToHtml,
  type WordCanvasDocument,
  type WordDocBlock,
} from "@/lib/word-canvas-doc";
import type { SiteSettings } from "@/types/kkn";

function EditorSection({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
        <h4 className="text-xs font-bold tracking-wide text-maroon uppercase">
          {title}
        </h4>
        {action}
      </div>
      {children}
    </section>
  );
}

function InputField({
  label,
  value,
  onChange,
  placeholder,
  mono,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  mono?: boolean;
  className?: string;
}) {
  return (
    <div className={`space-y-1 ${className}`}>
      <label className="block text-[11px] font-semibold text-ink-muted">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`h-9 w-full rounded-xl border border-line bg-paper/40 px-3 text-sm text-ink focus:border-maroon focus:bg-surface focus:outline-none ${
          mono ? "font-mono-num" : ""
        }`}
      />
    </div>
  );
}

function TextareaField({
  label,
  value,
  onChange,
  rows = 2,
  placeholder,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  rows?: number;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`space-y-1 ${className}`}>
      <label className="block text-[11px] font-semibold text-ink-muted">
        {label}
      </label>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-line bg-paper/40 px-3 py-2 text-sm text-ink focus:border-maroon focus:bg-surface focus:outline-none"
      />
    </div>
  );
}

function SignatureAndSpacingCard({
  mengetahuiLabel,
  leftRole,
  leftName,
  rightRole,
  rightName,
  signatureTopGapPt,
  signatureInnerGapPt,
  noteText,
  onUpdate,
}: {
  mengetahuiLabel: string;
  leftRole: string;
  leftName: string;
  rightRole: string;
  rightName: string;
  signatureTopGapPt: number;
  signatureInnerGapPt: number;
  noteText?: string;
  onUpdate: (patch: {
    mengetahuiLabel?: string;
    leftRole?: string;
    leftName?: string;
    rightRole?: string;
    rightName?: string;
    signatureTopGapPt?: number;
    signatureInnerGapPt?: number;
    noteText?: string;
  }) => void;
}) {
  return (
    <EditorSection title="Tanda Tangan, Jarak Spasi & Catatan">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <InputField
          label="Label Atas Kiri"
          value={mengetahuiLabel}
          onChange={(v) => onUpdate({ mengetahuiLabel: v })}
          placeholder="Mengetahui,"
          className="md:col-span-2"
        />
        <InputField
          label="Jabatan Penandatangan Kiri"
          value={leftRole}
          onChange={(v) => onUpdate({ leftRole: v })}
        />
        <InputField
          label="Jabatan Penandatangan Kanan"
          value={rightRole}
          onChange={(v) => onUpdate({ rightRole: v })}
        />
        <InputField
          label="Nama Penandatangan Kiri (Tebal)"
          value={leftName}
          onChange={(v) => onUpdate({ leftName: v })}
        />
        <InputField
          label="Nama Penandatangan Kanan (Tebal)"
          value={rightName}
          onChange={(v) => onUpdate({ rightName: v })}
        />

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-ink-muted">
            <label htmlFor="sig-top-gap">Jarak Tabel ke Tanda Tangan</label>
            <span className="font-mono-num text-maroon">
              {signatureTopGapPt} pt
            </span>
          </div>
          <input
            id="sig-top-gap"
            type="range"
            min={14}
            max={76}
            step={2}
            value={signatureTopGapPt}
            onChange={(e) =>
              onUpdate({ signatureTopGapPt: Number(e.target.value) })
            }
            className="h-2 w-full cursor-pointer accent-maroon"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-ink-muted">
            <label htmlFor="sig-inner-gap">Jarak Jabatan ke Nama</label>
            <span className="font-mono-num text-maroon">
              {signatureInnerGapPt} pt
            </span>
          </div>
          <input
            id="sig-inner-gap"
            type="range"
            min={24}
            max={96}
            step={2}
            value={signatureInnerGapPt}
            onChange={(e) =>
              onUpdate({ signatureInnerGapPt: Number(e.target.value) })
            }
            className="h-2 w-full cursor-pointer accent-maroon"
          />
        </div>

        {noteText !== undefined ? (
          <TextareaField
            label="Catatan Bawah (opsional — biarkan kosong jika tidak ditampilkan)"
            value={noteText}
            onChange={(v) => onUpdate({ noteText: v })}
            rows={2}
            placeholder="Kosongkan agar tidak ada tulisan Catatan di bawah tanda tangan"
            className="md:col-span-2"
          />
        ) : null}
      </div>
    </EditorSection>
  );
}

function MatriksFormFields({
  draft,
  onChange,
}: {
  draft: MatriksDraft;
  onChange: (next: MatriksDraft) => void;
}) {
  function updateTierRow(
    tierIndex: number,
    rowIndex: number,
    patch: Partial<MatriksRowDraft>
  ) {
    const nextTiers = draft.tiers.map((group, gi) =>
      gi === tierIndex
        ? {
            ...group,
            rows: group.rows.map((r, ri) =>
              ri === rowIndex ? { ...r, ...patch } : r
            ),
          }
        : group
    );
    onChange({ ...draft, tiers: nextTiers });
  }

  function addTierRow(tierIndex: number) {
    const nextTiers = draft.tiers.map((group, gi) =>
      gi === tierIndex
        ? {
            ...group,
            rows: [
              ...group.rows,
              {
                no: String(group.rows.length + 1),
                title: "",
                days: [],
                status: "Belum Berjalan",
              },
            ],
          }
        : group
    );
    onChange({ ...draft, tiers: nextTiers });
  }

  function removeTierRow(tierIndex: number, rowIndex: number) {
    const nextTiers = draft.tiers.map((group, gi) =>
      gi === tierIndex
        ? {
            ...group,
            rows: group.rows
              .filter((_, ri) => ri !== rowIndex)
              .map((r, idx) => ({ ...r, no: String(idx + 1) })),
          }
        : group
    );
    onChange({ ...draft, tiers: nextTiers });
  }

  function toggleRowDay(tierIndex: number, rowIndex: number, dayNum: number) {
    const curr = draft.tiers[tierIndex]?.rows[rowIndex]?.days ?? [];
    const exists = curr.includes(dayNum);
    const nextDays = exists
      ? curr.filter((d) => d !== dayNum)
      : [...curr, dayNum].sort((a, b) => a - b);
    updateTierRow(tierIndex, rowIndex, { days: nextDays });
  }

  return (
    <div className="space-y-4">
      <EditorSection title="Identitas & Kepala Matriks">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <InputField
            label="Judul Dokumen"
            value={draft.heading}
            onChange={(v) => onChange({ ...draft, heading: v })}
          />
          <InputField
            label="Nama File Ekspor"
            value={draft.filenameBase}
            onChange={(v) => onChange({ ...draft, filenameBase: v })}
          />
          <InputField
            label="KELOMPOK"
            value={draft.kelompok}
            onChange={(v) => onChange({ ...draft, kelompok: v })}
          />
          <InputField
            label="DESA"
            value={draft.desa}
            onChange={(v) => onChange({ ...draft, desa: v })}
          />
          <InputField
            label="KECAMATAN"
            value={draft.kecamatan}
            onChange={(v) => onChange({ ...draft, kecamatan: v })}
          />
          <InputField
            label="KABUPATEN/KOTA"
            value={draft.kabupaten}
            onChange={(v) => onChange({ ...draft, kabupaten: v })}
          />
          <InputField
            label="TEMA"
            value={draft.tema}
            onChange={(v) => onChange({ ...draft, tema: v })}
          />
          <InputField
            label="BULAN & RENTANG"
            value={draft.bulan}
            onChange={(v) => onChange({ ...draft, bulan: v })}
          />
        </div>
      </EditorSection>

      {draft.tiers.map((group, tierIndex) => (
        <EditorSection
          key={group.tier}
          title={group.tier}
          action={
            <button
              type="button"
              onClick={() => addTierRow(tierIndex)}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-line bg-paper px-2.5 text-[11px] font-semibold text-ink hover:border-maroon hover:text-maroon"
            >
              <Plus size={12} weight="bold" />
              <span>Tambah Baris</span>
            </button>
          }
        >
          {group.rows.length === 0 ? (
            <p className="text-xs text-ink-muted italic">
              Belum ada baris pada kategori ini. Klik Tambah Baris untuk mengisi.
            </p>
          ) : (
            <div className="space-y-3">
              {group.rows.map((rowItem, rowIndex) => (
                <div
                  key={`${group.tier}-${rowIndex}`}
                  className="space-y-2.5 rounded-xl border border-line bg-paper/45 p-3"
                >
                  <div className="flex flex-wrap items-end gap-2">
                    <div className="w-14 shrink-0">
                      <InputField
                        label="No"
                        value={rowItem.no}
                        onChange={(v) =>
                          updateTierRow(tierIndex, rowIndex, { no: v })
                        }
                        mono
                      />
                    </div>
                    <div className="min-w-[200px] flex-1">
                      <InputField
                        label="Nama Kegiatan"
                        value={rowItem.title}
                        onChange={(v) =>
                          updateTierRow(tierIndex, rowIndex, { title: v })
                        }
                      />
                    </div>
                    <div className="w-40 shrink-0">
                      <InputField
                        label="Keterangan / Status"
                        value={rowItem.status}
                        onChange={(v) =>
                          updateTierRow(tierIndex, rowIndex, { status: v })
                        }
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeTierRow(tierIndex, rowIndex)}
                      title="Hapus baris"
                      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface text-ink-muted hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash size={14} weight="bold" />
                    </button>
                  </div>

                  <div className="space-y-1">
                    <span className="block text-[11px] font-semibold text-ink-muted">
                      Jadwal Hari Pelaksanaan (sel hijau):
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {draft.dayNumbers.map((dayNum) => {
                        const active = rowItem.days.includes(dayNum);
                        return (
                          <button
                            key={dayNum}
                            type="button"
                            onClick={() =>
                              toggleRowDay(tierIndex, rowIndex, dayNum)
                            }
                            aria-pressed={active}
                            className={`h-7 min-w-[28px] cursor-pointer rounded-md border px-1.5 font-mono-num text-[11px] font-semibold transition-colors ${
                              active
                                ? "border-[#008A3E] bg-[#00B050] text-white"
                                : "border-line bg-surface text-ink-muted hover:border-maroon/40 hover:text-ink"
                            }`}
                          >
                            {dayNum}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </EditorSection>
      ))}

      <SignatureAndSpacingCard
        mengetahuiLabel={draft.mengetahuiLabel}
        leftRole={draft.leftRole}
        leftName={draft.leftName}
        rightRole={draft.rightRole}
        rightName={draft.rightName}
        signatureTopGapPt={draft.signatureTopGapPt}
        signatureInnerGapPt={draft.signatureInnerGapPt}
        noteText={draft.noteText}
        onUpdate={(patch) => onChange({ ...draft, ...patch })}
      />
    </div>
  );
}

function RencanaFormFields({
  draft,
  onChange,
}: {
  draft: RencanaDraft;
  onChange: (next: RencanaDraft) => void;
}) {
  function updateTierRow(
    tierIndex: number,
    rowIndex: number,
    patch: Partial<RencanaRowDraft>
  ) {
    const nextTiers = draft.tiers.map((group, gi) =>
      gi === tierIndex
        ? {
            ...group,
            rows: group.rows.map((r, ri) =>
              ri === rowIndex ? { ...r, ...patch } : r
            ),
          }
        : group
    );
    onChange({ ...draft, tiers: nextTiers });
  }

  function addTierRow(tierIndex: number) {
    const nextTiers = draft.tiers.map((group, gi) =>
      gi === tierIndex
        ? {
            ...group,
            rows: [
              ...group.rows,
              {
                no: String(group.rows.length + 1),
                title: "",
                initiator: "",
                audience: "",
                location: "",
                budget: "-",
                budgetSource: "-",
                duration: "",
                notes: "",
              },
            ],
          }
        : group
    );
    onChange({ ...draft, tiers: nextTiers });
  }

  function removeTierRow(tierIndex: number, rowIndex: number) {
    const nextTiers = draft.tiers.map((group, gi) =>
      gi === tierIndex
        ? {
            ...group,
            rows: group.rows
              .filter((_, ri) => ri !== rowIndex)
              .map((r, idx) => ({ ...r, no: String(idx + 1) })),
          }
        : group
    );
    onChange({ ...draft, tiers: nextTiers });
  }

  return (
    <div className="space-y-4">
      <EditorSection title="Identitas & Kepala Rencana Program">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <InputField
            label="Judul Dokumen"
            value={draft.heading}
            onChange={(v) => onChange({ ...draft, heading: v })}
          />
          <InputField
            label="Nama File Ekspor"
            value={draft.filenameBase}
            onChange={(v) => onChange({ ...draft, filenameBase: v })}
          />
          <InputField
            label="KELOMPOK"
            value={draft.kelompok}
            onChange={(v) => onChange({ ...draft, kelompok: v })}
          />
          <InputField
            label="DESA"
            value={draft.desa}
            onChange={(v) => onChange({ ...draft, desa: v })}
          />
          <InputField
            label="KECAMATAN"
            value={draft.kecamatan}
            onChange={(v) => onChange({ ...draft, kecamatan: v })}
          />
          <InputField
            label="KABUPATEN/KOTA"
            value={draft.kabupaten}
            onChange={(v) => onChange({ ...draft, kabupaten: v })}
          />
          <InputField
            label="TEMA"
            value={draft.tema}
            onChange={(v) => onChange({ ...draft, tema: v })}
            className="md:col-span-2"
          />
        </div>
      </EditorSection>

      {draft.tiers.map((group, tierIndex) => (
        <EditorSection
          key={group.tier}
          title={group.tier}
          action={
            <button
              type="button"
              onClick={() => addTierRow(tierIndex)}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-line bg-paper px-2.5 text-[11px] font-semibold text-ink hover:border-maroon hover:text-maroon"
            >
              <Plus size={12} weight="bold" />
              <span>Tambah Baris</span>
            </button>
          }
        >
          {group.rows.length === 0 ? (
            <p className="text-xs text-ink-muted italic">
              Belum ada baris pada kategori ini. Klik Tambah Baris untuk mengisi.
            </p>
          ) : (
            <div className="space-y-3">
              {group.rows.map((rowItem, rowIndex) => (
                <div
                  key={`${group.tier}-${rowIndex}`}
                  className="space-y-2.5 rounded-xl border border-line bg-paper/45 p-3"
                >
                  <div className="flex flex-wrap items-end gap-2">
                    <div className="w-14 shrink-0">
                      <InputField
                        label="No"
                        value={rowItem.no}
                        onChange={(v) =>
                          updateTierRow(tierIndex, rowIndex, { no: v })
                        }
                        mono
                      />
                    </div>
                    <div className="min-w-[200px] flex-1">
                      <InputField
                        label="Jenis Kegiatan"
                        value={rowItem.title}
                        onChange={(v) =>
                          updateTierRow(tierIndex, rowIndex, { title: v })
                        }
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeTierRow(tierIndex, rowIndex)}
                      title="Hapus baris"
                      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface text-ink-muted hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash size={14} weight="bold" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    <InputField
                      label="Pencetus Ide / Inisiator"
                      value={rowItem.initiator}
                      onChange={(v) =>
                        updateTierRow(tierIndex, rowIndex, { initiator: v })
                      }
                    />
                    <InputField
                      label="Tempat Kegiatan"
                      value={rowItem.location}
                      onChange={(v) =>
                        updateTierRow(tierIndex, rowIndex, { location: v })
                      }
                    />
                    <InputField
                      label="Biaya Kegiatan"
                      value={rowItem.budget}
                      onChange={(v) =>
                        updateTierRow(tierIndex, rowIndex, { budget: v })
                      }
                    />
                    <InputField
                      label="Sumber Biaya"
                      value={rowItem.budgetSource}
                      onChange={(v) =>
                        updateTierRow(tierIndex, rowIndex, { budgetSource: v })
                      }
                    />
                    <InputField
                      label="Lama Kegiatan"
                      value={rowItem.duration}
                      onChange={(v) =>
                        updateTierRow(tierIndex, rowIndex, { duration: v })
                      }
                      className="md:col-span-2"
                    />
                    <TextareaField
                      label="Peserta Kegiatan"
                      value={rowItem.audience}
                      onChange={(v) =>
                        updateTierRow(tierIndex, rowIndex, { audience: v })
                      }
                      rows={2}
                    />
                    <TextareaField
                      label="Keterangan / Luaran"
                      value={rowItem.notes}
                      onChange={(v) =>
                        updateTierRow(tierIndex, rowIndex, { notes: v })
                      }
                      rows={2}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </EditorSection>
      ))}

      <SignatureAndSpacingCard
        mengetahuiLabel={draft.mengetahuiLabel}
        leftRole={draft.leftRole}
        leftName={draft.leftName}
        rightRole={draft.rightRole}
        rightName={draft.rightName}
        signatureTopGapPt={draft.signatureTopGapPt}
        signatureInnerGapPt={draft.signatureInnerGapPt}
        onUpdate={(patch) => onChange({ ...draft, ...patch })}
      />
    </div>
  );
}

function HarianFormFields({
  draft,
  onChange,
}: {
  draft: HarianDraft;
  onChange: (next: HarianDraft) => void;
}) {
  function updateEntry(index: number, patch: Partial<HarianRowDraft>) {
    onChange({
      ...draft,
      entries: draft.entries.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      ),
    });
  }

  function addEntry() {
    onChange({
      ...draft,
      entries: [
        ...draft.entries,
        {
          dateText: "",
          entryTitle: "",
          bodyContent: "",
        },
      ],
    });
  }

  function removeEntry(index: number) {
    if (draft.entries.length <= 1) return;
    onChange({
      ...draft,
      entries: draft.entries.filter((_, idx) => idx !== index),
    });
  }

  return (
    <div className="space-y-4">
      <EditorSection title="Identitas & Kepala Kegiatan Harian">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <InputField
            label="Judul Dokumen"
            value={draft.heading}
            onChange={(v) => onChange({ ...draft, heading: v })}
          />
          <InputField
            label="Nama File Ekspor"
            value={draft.filenameBase}
            onChange={(v) => onChange({ ...draft, filenameBase: v })}
          />
          <InputField
            label="Kelompok"
            value={draft.kelompok}
            onChange={(v) => onChange({ ...draft, kelompok: v })}
          />
          <InputField
            label="Tema"
            value={draft.tema}
            onChange={(v) => onChange({ ...draft, tema: v })}
          />
          <InputField
            label="Desa"
            value={draft.desa}
            onChange={(v) => onChange({ ...draft, desa: v })}
          />
          <InputField
            label="Kecamatan"
            value={draft.kecamatan}
            onChange={(v) => onChange({ ...draft, kecamatan: v })}
          />
          <InputField
            label="Kabupaten"
            value={draft.kabupaten}
            onChange={(v) => onChange({ ...draft, kabupaten: v })}
            className="md:col-span-2"
          />
        </div>
      </EditorSection>

      <EditorSection
        title={
          draft.singleDayMode
            ? "Isi Kegiatan Harian"
            : `Daftar Baris Kegiatan (${draft.entries.length})`
        }
        action={
          !draft.singleDayMode ? (
            <button
              type="button"
              onClick={addEntry}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-line bg-paper px-2.5 text-[11px] font-semibold text-maroon hover:border-maroon"
            >
              <Plus size={12} weight="bold" />
              <span>Tambah Baris</span>
            </button>
          ) : undefined
        }
      >
        <div className="space-y-3">
          {draft.entries.map((entry, idx) => (
            <div
              key={idx}
              className="space-y-2.5 rounded-xl border border-line bg-paper/35 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-num text-[11px] font-bold text-ink-muted">
                  #{idx + 1} {entry.dateText || "Tanggal belum diisi"}
                </span>
                {draft.entries.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeEntry(idx)}
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface px-2 text-[11px] font-medium text-ink-muted hover:border-red-300 hover:text-red-700"
                    title="Hapus baris"
                  >
                    <Trash size={12} weight="bold" />
                    <span>Hapus</span>
                  </button>
                ) : null}
              </div>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                <InputField
                  label="Hari / Tanggal"
                  value={entry.dateText}
                  onChange={(v) => updateEntry(idx, { dateText: v })}
                />
                <InputField
                  label="Judul Kegiatan (Tebal di Atas Uraian)"
                  value={entry.entryTitle}
                  onChange={(v) => updateEntry(idx, { entryTitle: v })}
                />
              </div>
              <RichTextareaField
                label="Uraian Tentang Kegiatan"
                value={entry.bodyContent}
                onChange={(v) => updateEntry(idx, { bodyContent: v })}
                rows={draft.singleDayMode ? 8 : 5}
              />
            </div>
          ))}
        </div>
      </EditorSection>

      <EditorSection title="Kotak Pemeriksaan & Tanda Tangan Pembimbing">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <InputField
            label="Baris Pemeriksaan"
            value={draft.approverDatePrompt}
            onChange={(v) => onChange({ ...draft, approverDatePrompt: v })}
            className="md:col-span-2"
          />
          <InputField
            label="Label Komentar / Saran"
            value={draft.commentPrompt}
            onChange={(v) => onChange({ ...draft, commentPrompt: v })}
          />
          <InputField
            label="Label Tanda Tangan"
            value={draft.signPrompt}
            onChange={(v) => onChange({ ...draft, signPrompt: v })}
          />
          <InputField
            label="Nama Pembimbing (Tebal)"
            value={draft.approverName}
            onChange={(v) => onChange({ ...draft, approverName: v })}
          />
          <InputField
            label="Baris NIP / Identitas"
            value={draft.approverIdLine}
            onChange={(v) => onChange({ ...draft, approverIdLine: v })}
          />
        </div>
      </EditorSection>
    </div>
  );
}

function MingguanFormFields({
  draft,
  onChange,
}: {
  draft: MingguanDraft;
  onChange: (next: MingguanDraft) => void;
}) {
  return (
    <div className="space-y-4">
      <EditorSection title="Identitas & Kepala Laporan Mingguan">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <InputField
            label="Judul Dokumen"
            value={draft.heading}
            onChange={(v) => onChange({ ...draft, heading: v })}
          />
          <InputField
            label="Nama File Ekspor"
            value={draft.filenameBase}
            onChange={(v) => onChange({ ...draft, filenameBase: v })}
          />
          <InputField
            label="Kelompok KKN"
            value={draft.kelompok}
            onChange={(v) => onChange({ ...draft, kelompok: v })}
          />
          <InputField
            label="Laporan Berkala Minggu Ke"
            value={draft.weekLabel}
            onChange={(v) => onChange({ ...draft, weekLabel: v })}
          />
          <InputField
            label="Jumlah Peserta per Kelompok"
            value={draft.participantCount}
            onChange={(v) => onChange({ ...draft, participantCount: v })}
          />
          <InputField
            label="Tema KKN"
            value={draft.tema}
            onChange={(v) => onChange({ ...draft, tema: v })}
          />
          <TextareaField
            label="Lokasi (1 baris per tingkat wilayah)"
            rows={3}
            value={draft.lokasi}
            onChange={(v) => onChange({ ...draft, lokasi: v })}
            className="md:col-span-2"
          />
        </div>
      </EditorSection>

      <EditorSection title="Isi Narasi Laporan Mingguan">
        <div className="space-y-3">
          <RichTextareaField
            label="A. Program KKN yang telah dilaksanakan"
            value={draft.programsExecuted}
            onChange={(v) => onChange({ ...draft, programsExecuted: v })}
            rows={6}
          />
          <RichTextareaField
            label="B. Tingkat pencapaian pelaksanaan program KKN"
            value={draft.achievementLevel}
            onChange={(v) => onChange({ ...draft, achievementLevel: v })}
            rows={5}
          />
          <RichTextareaField
            label="C. Kendala dalam pelaksanaan program dan upaya pemecahan masalah"
            value={draft.obstaclesAndSolutions}
            onChange={(v) => onChange({ ...draft, obstaclesAndSolutions: v })}
            rows={5}
          />
        </div>
      </EditorSection>

      <EditorSection title="Tanggal & Tanda Tangan">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <InputField
            label="Tanggal Penandatanganan (Kanan)"
            value={draft.signDateLine}
            onChange={(v) => onChange({ ...draft, signDateLine: v })}
          />
          <InputField
            label="Teks Pengantar (Tengah)"
            value={draft.mengetahuiLabel}
            onChange={(v) => onChange({ ...draft, mengetahuiLabel: v })}
          />
          <InputField
            label="Jabatan Kiri"
            value={draft.leftRole}
            onChange={(v) => onChange({ ...draft, leftRole: v })}
          />
          <InputField
            label="Jabatan Kanan"
            value={draft.rightRole}
            onChange={(v) => onChange({ ...draft, rightRole: v })}
          />
          <InputField
            label="Nama Pejabat Kiri (Tebal)"
            value={draft.leftName}
            onChange={(v) => onChange({ ...draft, leftName: v })}
          />
          <InputField
            label="Nama Pejabat Kanan (Tebal)"
            value={draft.rightName}
            onChange={(v) => onChange({ ...draft, rightName: v })}
          />
          <InputField
            label="NIP / Identitas Kiri"
            value={draft.leftIdLine}
            onChange={(v) => onChange({ ...draft, leftIdLine: v })}
          />
          <InputField
            label="NPM / Identitas Kanan"
            value={draft.rightIdLine}
            onChange={(v) => onChange({ ...draft, rightIdLine: v })}
          />
        </div>
      </EditorSection>
    </div>
  );
}

function AgendaFormFields({
  draft,
  onChange,
}: {
  draft: AgendaDraft;
  onChange: (next: AgendaDraft) => void;
}) {
  const [activeWeekIdx, setActiveWeekIdx] = useState(0);
  const safeIdx = Math.min(activeWeekIdx, Math.max(0, draft.weeks.length - 1));
  const activeWeek = draft.weeks[safeIdx];

  function updateWeekRange(weekIdx: number, rangeTitle: string) {
    onChange({
      ...draft,
      weeks: draft.weeks.map((wk, wi) =>
        wi === weekIdx ? { ...wk, rangeTitle } : wk
      ),
    });
  }

  function updateDay(
    weekIdx: number,
    dayIdx: number,
    patch: { weekday?: string; activitiesText?: string }
  ) {
    onChange({
      ...draft,
      weeks: draft.weeks.map((wk, wi) =>
        wi === weekIdx
          ? {
              ...wk,
              days: wk.days.map((d, di) =>
                di === dayIdx ? { ...d, ...patch } : d
              ),
            }
          : wk
      ),
    });
  }

  return (
    <div className="space-y-4">
      <EditorSection title="Identitas Tabel Kegiatan Kelompok">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <InputField
            label="Judul Dokumen"
            value={draft.heading}
            onChange={(v) => onChange({ ...draft, heading: v })}
          />
          <InputField
            label="Nama File Ekspor"
            value={draft.filenameBase}
            onChange={(v) => onChange({ ...draft, filenameBase: v })}
          />
        </div>
      </EditorSection>

      {activeWeek ? (
        <EditorSection
          title={`Minggu Ke-${activeWeek.weekNumber}`}
          action={
            <div className="flex flex-wrap gap-1">
              {draft.weeks.map((wk, idx) => (
                <button
                  key={wk.weekNumber}
                  type="button"
                  onClick={() => setActiveWeekIdx(idx)}
                  className={`h-7 cursor-pointer rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                    idx === safeIdx
                      ? "bg-maroon text-paper"
                      : "border border-line bg-paper text-ink-muted hover:border-maroon hover:text-ink"
                  }`}
                >
                  M{wk.weekNumber}
                </button>
              ))}
            </div>
          }
        >
          <InputField
            label="Rentang Tanggal Minggu Ini"
            value={activeWeek.rangeTitle}
            onChange={(v) => updateWeekRange(safeIdx, v)}
          />
          <p className="text-[11px] text-ink-muted">
            Pisahkan beberapa kegiatan dengan baris baru (otomatis diberi tanda{" "}
            <code>-</code> jika lebih dari 1 baris).
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {activeWeek.days.map((day, dIdx) => (
              <div
                key={day.isoDate}
                className="space-y-2 rounded-xl border border-line bg-paper/35 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-[11px] text-ink-muted">
                    {day.isoDate}
                  </span>
                </div>
                <InputField
                  label="Nama Hari"
                  value={day.weekday}
                  onChange={(v) => updateDay(safeIdx, dIdx, { weekday: v })}
                />
                <TextareaField
                  label="Kegiatan Hari Ini"
                  rows={3}
                  value={day.activitiesText}
                  onChange={(v) =>
                    updateDay(safeIdx, dIdx, { activitiesText: v })
                  }
                />
              </div>
            ))}
          </div>
        </EditorSection>
      ) : null}
    </div>
  );
}

/**
 * Dual-mode manual editor for LPPM & group administration documents:
 * - "Kanvas Word" mode: A4 WYSIWYG Word surface (landscape for Matriks/Rencana, portrait for Harian/Mingguan/Agenda)
 * - "Per Bagian" mode: Structured section/row editors matching each document schema
 */
export function LppmManualEditor({
  settings,
  value,
  wordDoc,
  wordSeedKey,
  editSubMode,
  isDirty,
  wordDirty,
  busy,
  onEditSubModeChange,
  onChange,
  onWordBlocksChange,
  onReset,
  onApplyPreview,
}: {
  settings: SiteSettings;
  value: LppmEditableDraft;
  wordDoc: WordCanvasDocument;
  wordSeedKey: string;
  editSubMode: ManualEditSubMode;
  isDirty: boolean;
  wordDirty: boolean;
  busy: boolean;
  onEditSubModeChange: (next: ManualEditSubMode) => void;
  onChange: (next: LppmEditableDraft) => void;
  onWordBlocksChange: (blocks: WordDocBlock[]) => void;
  onReset: () => void;
  onApplyPreview: () => void;
}) {
  const isLandscape = wordDoc.orientation === "landscape";

  return (
    <div
      className={`mx-auto space-y-4 ${
        editSubMode === "word"
          ? isLandscape
            ? "max-w-5xl"
            : "max-w-4xl"
          : "max-w-3xl"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-line bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label="Mode edit manual"
            className="inline-flex rounded-xl border border-line bg-paper-deep/65 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={editSubMode === "word"}
              onClick={() => onEditSubModeChange("word")}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                editSubMode === "word"
                  ? "bg-surface text-maroon shadow-xs"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <FileDoc size={14} weight="bold" />
              <span>Kanvas Word</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={editSubMode === "form"}
              onClick={() => onEditSubModeChange("form")}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                editSubMode === "form"
                  ? "bg-surface text-maroon shadow-xs"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <PencilSimple size={14} weight="bold" />
              <span>Per Bagian</span>
            </button>
          </div>
          <span className="text-xs text-ink-muted">
            {editSubMode === "word"
              ? value.kind === "matriks"
                ? "Ketik langsung di kertas Word landscape · klik kotak tanggal untuk blok hijau."
                : isLandscape
                  ? "Ketik, edit isi sel, & atur spasi langsung di kertas Word landscape."
                  : "Ketik, bold/enter, & atur spasi langsung di kertas Word A4 portrait."
              : "Ubah isi tiap bagian dokumen dengan rapi sebelum menerapkan preview."}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDirty ? (
            <button
              type="button"
              disabled={busy}
              onClick={onReset}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-paper px-2.5 text-xs font-medium text-ink-muted hover:border-maroon hover:text-maroon disabled:opacity-60"
            >
              <ArrowCounterClockwise size={14} weight="bold" />
              <span>Reset Bawaan</span>
            </button>
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={onApplyPreview}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-maroon px-3 text-xs font-semibold text-paper hover:bg-maroon-soft disabled:opacity-60"
          >
            <Eye size={14} weight="bold" />
            <span>{busy ? "Menyiapkan..." : "Terapkan & Lihat Preview"}</span>
          </button>
        </div>
      </div>

      {editSubMode === "word" ? (
        <SecretaryWordCanvas
          settings={settings}
          orientation={isLandscape ? "landscape" : "portrait"}
          compactHeader={Boolean(wordDoc.compactHeader)}
          initialHtml={wordBlocksToHtml(wordDoc.blocks)}
          seedKey={wordSeedKey}
          onBlocksChange={onWordBlocksChange}
          hintText={
            value.kind === "matriks"
              ? "Klik sel teks untuk mengetik · klik kotak hari untuk aktif/nonaktif hijau · Enter tambah spasi"
              : undefined
          }
        />
      ) : (
        <>
          {wordDirty ? (
            <div className="rounded-xl border border-amber-700/20 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
              Dokumen saat ini memakai susunan bebas dari{" "}
              <strong>Kanvas Word</strong>. Mengubah kolom di bawah akan
              membangun ulang isi dokumen mengikuti input Per Bagian.
            </div>
          ) : null}

          {value.kind === "matriks" ? (
            <MatriksFormFields
              draft={value.draft}
              onChange={(draft) => onChange({ kind: "matriks", draft })}
            />
          ) : value.kind === "rencana" ? (
            <RencanaFormFields
              draft={value.draft}
              onChange={(draft) => onChange({ kind: "rencana", draft })}
            />
          ) : value.kind === "harian" ? (
            <HarianFormFields
              draft={value.draft}
              onChange={(draft) => onChange({ kind: "harian", draft })}
            />
          ) : value.kind === "mingguan" ? (
            <MingguanFormFields
              draft={value.draft}
              onChange={(draft) => onChange({ kind: "mingguan", draft })}
            />
          ) : (
            <AgendaFormFields
              draft={value.draft}
              onChange={(draft) => onChange({ kind: "agenda", draft })}
            />
          )}
        </>
      )}
    </div>
  );
}
