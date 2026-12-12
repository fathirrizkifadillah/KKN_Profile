"use client";

import { useState } from "react";
import { Check, Copy, GoogleDriveLogo, X } from "@phosphor-icons/react";
import {
  DRIVE_TARGET_FOLDERS,
  GOOGLE_APPS_SCRIPT_BRIDGE_CODE,
} from "@/lib/drive-folders";

export function DriveSetupModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_BRIDGE_CODE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drive-bridge-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 p-3 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-line bg-surface text-ink shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-line bg-paper/70 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-maroon">
              <GoogleDriveLogo size={22} weight="duotone" />
            </span>
            <div>
              <h3
                id="drive-bridge-title"
                className="font-display text-lg font-semibold text-ink sm:text-xl"
              >
                Hubungkan Fitur Simpan ke Google Drive
              </h3>
              <p className="text-xs text-ink-muted">
                Setup sekali (±2 menit) lewat Google Apps Script agar tombol{" "}
                <strong>Simpan ke Drive</strong> otomatis menaruh file{" "}
                <strong>.docx</strong> dan <strong>.pdf</strong> langsung ke
                folder Sekretaris.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-ink-muted hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 text-sm sm:px-6">
          <ol className="space-y-3 leading-relaxed text-ink">
            <li className="flex items-start gap-3">
              <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper text-xs font-semibold text-maroon ring-1 ring-line">
                1
              </span>
              <span>
                Buka{" "}
                <a
                  href="https://script.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-maroon underline"
                >
                  script.google.com
                </a>{" "}
                menggunakan akun{" "}
                <code className="rounded bg-paper px-1.5 py-0.5 text-xs">
                  kknunsildesamuncang@gmail.com
                </code>{" "}
                lalu klik <strong>New project</strong>.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper text-xs font-semibold text-maroon ring-1 ring-line">
                2
              </span>
              <span>
                Hapus isi editor, lalu tempel seluruh kode di bawah dan simpan.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper text-xs font-semibold text-maroon ring-1 ring-line">
                3
              </span>
              <span>
                Klik <strong>Deploy &rarr; New deployment &rarr; Web app</strong>.
                Setel <em>Execute as</em> ke <strong>Me</strong>, dan{" "}
                <em>Who has access</em> ke <strong>Anyone</strong>, lalu klik{" "}
                <strong>Deploy</strong> (izinkan akses Drive saat diminta) dan
                salin <strong>Web App URL</strong>-nya.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper text-xs font-semibold text-maroon ring-1 ring-line">
                4
              </span>
              <span>
                Di <strong>Vercel &rarr; Settings &rarr; Environment Variables</strong>{" "}
                tambahkan{" "}
                <code className="rounded bg-paper px-1.5 py-0.5 text-xs">
                  GOOGLE_DRIVE_UPLOAD_WEBHOOK_URL
                </code>{" "}
                (isi URL Web App) dan{" "}
                <code className="rounded bg-paper px-1.5 py-0.5 text-xs">
                  GOOGLE_DRIVE_UPLOAD_SECRET
                </code>{" "}
                (<code className="rounded bg-paper px-1.5 py-0.5 text-xs">KKN111-MUNCANG-2026</code>),
                lalu <strong>Redeploy</strong>.
              </span>
            </li>
          </ol>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-ink">
                Kode Google Apps Script (Code.gs)
              </p>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-maroon/30 bg-paper px-3 text-xs font-semibold text-maroon hover:bg-maroon-tint"
              >
                {copied ? <Check size={14} weight="bold" /> : <Copy size={14} />}
                <span>{copied ? "Tersalin" : "Salin kode"}</span>
              </button>
            </div>
            <pre className="max-h-56 overflow-auto rounded-xl border border-line bg-paper/75 p-3.5 font-mono text-[11px] leading-relaxed text-ink">
              {GOOGLE_APPS_SCRIPT_BRIDGE_CODE}
            </pre>
          </div>

          <div className="space-y-2 rounded-2xl border border-line bg-paper/55 p-4">
            <p className="text-xs font-semibold text-ink">
              Pemetaan Folder Otomatis di Drive KKN 111
            </p>
            <div className="grid grid-cols-1 gap-1.5 text-xs text-ink-muted sm:grid-cols-2">
              {Object.values(DRIVE_TARGET_FOLDERS).map((f) => (
                <div key={f.key} className="flex flex-col">
                  <span className="font-medium text-ink">{f.label}</span>
                  <span>{f.pathLabel}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-line bg-paper/60 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="h-9 cursor-pointer rounded-xl bg-maroon px-5 text-xs font-semibold text-paper hover:bg-maroon-soft"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
