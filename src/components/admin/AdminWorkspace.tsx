"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowSquareOut,
  CalendarCheck,
  CheckCircle,
  Compass,
  FilePdf,
  FileText,
  GearSix,
  House,
  Images,
  List,
  MapTrifold,
  Notebook,
  SignOut,
  UsersThree,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { PwaInstallButton } from "@/components/PwaInstallButton";
import { AdminAgendaTab } from "@/components/admin/AdminAgendaTab";
import { AdminSecretaryTab } from "@/components/admin/AdminSecretaryTab";
import {
  AdminGalleryTab,
  AdminJournalsTab,
  AdminProkerTab,
  AdminReportsTab,
} from "@/components/admin/AdminContentTabs";
import { AdminMembersTab } from "@/components/admin/AdminMembersTab";
import { AdminSettingsTab } from "@/components/admin/AdminSettingsTab";
import { AdminVillageTab } from "@/components/admin/AdminVillageTab";
import { AdminWeeklyReportsTab } from "@/components/admin/AdminWeeklyReportsTab";
import type { AdminSession } from "@/lib/auth";
import type { KknDatabase } from "@/types/kkn";

type AdminTab =
  | "overview"
  | "settings"
  | "members"
  | "village"
  | "proker"
  | "agenda"
  | "secretary"
  | "journals"
  | "gallery"
  | "weekly"
  | "reports";

const MENU: { key: AdminTab; label: string; icon: typeof House }[] = [
  { key: "overview", label: "Ringkasan", icon: House },
  { key: "members", label: "Anggota & IG", icon: UsersThree },
  { key: "proker", label: "Matriks & Proker", icon: Compass },
  { key: "agenda", label: "Agenda Harian", icon: CalendarCheck },
  { key: "secretary", label: "Administrasi & Surat", icon: FileText },
  { key: "journals", label: "Jurnal & Logbook", icon: Notebook },
  { key: "weekly", label: "Laporan Mingguan", icon: FilePdf },
  { key: "gallery", label: "Galeri Foto", icon: Images },
  { key: "reports", label: "Arsip Dokumen", icon: FilePdf },
  { key: "village", label: "Profil Desa", icon: MapTrifold },
  { key: "settings", label: "Pengaturan", icon: GearSix },
];

export function AdminWorkspace({
  initialDb,
  session,
}: {
  initialDb: KknDatabase;
  session: AdminSession;
}) {
  const router = useRouter();
  const [db, setDb] = useState<KknDatabase>(initialDb);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone: "ok" | "err" } | null>(
    null
  );

  function notify(msg: string, tone: "ok" | "err" = "ok") {
    setToast({ msg, tone });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, tone === "err" ? 6000 : 4000);
  }

  function commitDb(updater: (prev: KknDatabase) => KknDatabase) {
    setDb(updater);
    router.refresh();
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const missingPhotos = db.members.filter((m) => !m.isVacant && !m.photoUrl).length;
  const missingIg = db.members.filter((m) => !m.isVacant && !m.instagram).length;
  const vacantSlots = db.members.filter((m) => m.isVacant).length;
  const verifiedVillage = db.village.verificationItems.filter(
    (v) => v.status === "Terverifikasi"
  ).length;

  return (
    <div className="min-h-[100dvh] bg-paper font-sans text-ink">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-line bg-surface px-3 sm:px-4 lg:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle menu admin"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line lg:hidden"
          >
            {mobileMenuOpen ? <X size={18} /> : <List size={18} />}
          </button>
          <img
            src="/images/logo-kelompok.png"
            alt="Logo KKN 111 Desa Muncang"
            className="h-8 w-8 shrink-0 object-contain sm:h-9 sm:w-9"
          />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-xs font-bold text-ink sm:text-sm">
              Dashboard Pengurus KKN 111
            </p>
            <p className="truncate text-[11px] text-ink-muted">
              {session.email} ({session.mode === "supabase" ? "Supabase" : "Lokal"})
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <PwaInstallButton variant="admin" />
          <Link
            href="/"
            target="_blank"
            aria-label="Lihat Web Publik"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-paper px-2.5 text-xs font-semibold text-ink hover:border-maroon hover:text-maroon sm:px-3"
          >
            <span className="hidden sm:inline">Lihat Web</span>
            <ArrowSquareOut size={15} />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Keluar dari Dashboard"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs font-semibold text-ink-muted hover:border-red-300 hover:text-red-700 sm:px-3"
          >
            <SignOut size={15} />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 lg:grid-cols-12">
        {/* Sidebar */}
        <aside
          className={`${
            mobileMenuOpen ? "block" : "hidden"
          } border-b border-line bg-surface p-4 lg:col-span-3 lg:block lg:min-h-[calc(100dvh-4rem)] lg:border-r lg:border-b-0`}
        >
          <nav className="space-y-1" aria-label="Menu admin">
            {MENU.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setTab(item.key);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-maroon text-paper"
                      : "text-ink-muted hover:bg-paper hover:text-ink"
                  }`}
                >
                  <Icon size={18} weight={active ? "fill" : "regular"} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="p-4 sm:p-6 lg:col-span-9 lg:p-8">
          {toast ? (
            <div
              role="status"
              className={`fixed right-4 bottom-4 left-4 z-50 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg backdrop-blur-xs sm:left-auto sm:max-w-md ${
                toast.tone === "ok"
                  ? "border-sage/35 bg-surface/95 text-sage-deep"
                  : "border-red-300 bg-red-50/95 text-red-900"
              }`}
            >
              {toast.tone === "ok" ? (
                <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
              ) : (
                <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
              )}
              <span className="min-w-0 flex-1 leading-snug">{toast.msg}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Tutup notifikasi"
                className="shrink-0 cursor-pointer rounded-md p-0.5 opacity-70 hover:opacity-100"
              >
                <X size={15} />
              </button>
            </div>
          ) : null}

          {tab === "overview" ? (
            <div className="space-y-6">
              <div className="border-b border-line pb-4">
                <h1 className="text-2xl font-bold tracking-tight text-ink">
                  Ringkasan Konten KKN 111
                </h1>
                <p className="mt-1 text-sm text-ink-muted">
                  Pantau kelengkapan data kelompok, profil Desa Muncang, dan
                  publikasi kegiatan dari satu tempat.
                </p>
              </div>

              <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-surface sm:grid-cols-4">
                {[
                  ["Anggota Aktif", `${db.members.length - vacantSlots}/${db.members.length}`],
                  ["Program Kerja", String(db.proker.length)],
                  ["Jurnal & Galeri", `${db.journals.length} / ${db.gallery.length}`],
                  ["Verifikasi Desa", `${verifiedVillage}/${db.village.verificationItems.length}`],
                ].map(([label, val], idx) => (
                  <div
                    key={label}
                    className={`p-4 ${
                      idx % 2 === 1 ? "border-l border-line" : ""
                    } ${
                      idx >= 2 ? "border-t border-line sm:border-t-0" : ""
                    } ${idx > 0 ? "sm:border-l sm:border-line" : ""}`}
                  >
                    <dt className="text-xs text-ink-muted">{label}</dt>
                    <dd className="font-mono-num mt-1.5 text-xl font-bold text-ink sm:text-2xl">
                      {val}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="rounded-2xl border border-line bg-surface p-5">
                <h2 className="text-sm font-bold text-ink">
                  Daftar Kelengkapan Data yang Masih Bisa Dilengkapi
                </h2>
                <ul className="mt-3 divide-y divide-line text-sm">
                  <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <span>
                      <strong>{missingPhotos} anggota</strong> belum memiliki foto
                      profil (masih memakai avatar inisial)
                    </span>
                    <button
                      type="button"
                      onClick={() => setTab("members")}
                      className="w-fit cursor-pointer text-xs font-semibold text-maroon hover:underline"
                    >
                      Unggah foto anggota
                    </button>
                  </li>
                  <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <span>
                      <strong>{missingIg} anggota</strong> belum ditautkan akun
                      Instagram pribadinya
                    </span>
                    <button
                      type="button"
                      onClick={() => setTab("members")}
                      className="w-fit cursor-pointer text-xs font-semibold text-maroon hover:underline"
                    >
                      Isi akun IG
                    </button>
                  </li>
                  {vacantSlots > 0 ? (
                    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <span>
                        <strong>{vacantSlots} posisi kepanitiaan</strong>{" "}
                        (Sekretaris 2) masih berstatus kosong
                      </span>
                      <button
                        type="button"
                        onClick={() => setTab("members")}
                        className="w-fit cursor-pointer text-xs font-semibold text-maroon hover:underline"
                      >
                        Lengkapi posisi
                      </button>
                    </li>
                  ) : null}
                  <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <span>
                      Jadwal pelaksanaan &amp; alamat lengkap posko dapat
                      diperbarui kapan saja setelah final
                    </span>
                    <button
                      type="button"
                      onClick={() => setTab("settings")}
                      className="w-fit cursor-pointer text-xs font-semibold text-maroon hover:underline"
                    >
                      Buka pengaturan
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          ) : null}

          {tab === "settings" ? (
            <AdminSettingsTab
              settings={db.settings}
              onSaved={(settings) => commitDb((prev) => ({ ...prev, settings }))}
              onNotify={notify}
            />
          ) : null}

          {tab === "members" ? (
            <AdminMembersTab
              members={db.members}
              driveFolderUrl={db.settings.driveFolderUrl}
              onChange={(members) => commitDb((prev) => ({ ...prev, members }))}
              onNotify={notify}
            />
          ) : null}

          {tab === "village" ? (
            <AdminVillageTab
              village={db.village}
              onSaved={(village) => commitDb((prev) => ({ ...prev, village }))}
              onNotify={notify}
            />
          ) : null}

          {tab === "proker" ? (
            <AdminProkerTab
              settings={db.settings}
              members={db.members}
              items={db.proker}
              onChange={(proker) => commitDb((prev) => ({ ...prev, proker }))}
              onNotify={notify}
            />
          ) : null}

          {tab === "agenda" ? (
            <AdminAgendaTab
              settings={db.settings}
              onSaved={(dailyAgenda) =>
                commitDb((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, dailyAgenda },
                }))
              }
              onNotify={notify}
            />
          ) : null}

          {tab === "secretary" ? (
            <AdminSecretaryTab
              settings={db.settings}
              members={db.members}
              proker={db.proker}
              onSettingsUpdated={(nextSettings) =>
                commitDb((prev) => ({ ...prev, settings: nextSettings }))
              }
              onNotify={notify}
            />
          ) : null}

          {tab === "journals" ? (
            <AdminJournalsTab
              settings={db.settings}
              items={db.journals}
              onChange={(journals) => commitDb((prev) => ({ ...prev, journals }))}
              onNotify={notify}
            />
          ) : null}

          {tab === "gallery" ? (
            <AdminGalleryTab
              settings={db.settings}
              items={db.gallery}
              onChange={(gallery) => commitDb((prev) => ({ ...prev, gallery }))}
              onNotify={notify}
            />
          ) : null}

          {tab === "weekly" ? (
            <AdminWeeklyReportsTab
              settings={db.settings}
              items={db.weeklyReports}
              onChange={(weeklyReports) =>
                commitDb((prev) => ({ ...prev, weeklyReports }))
              }
              onNotify={notify}
            />
          ) : null}

          {tab === "reports" ? (
            <AdminReportsTab
              items={db.reports}
              onChange={(reports) => commitDb((prev) => ({ ...prev, reports }))}
              onNotify={notify}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}
