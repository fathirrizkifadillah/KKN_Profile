import Link from "next/link";
import {
  EnvelopeSimple,
  InstagramLogo,
  LockKey,
  MapPin,
  TiktokLogo,
} from "@phosphor-icons/react/dist/ssr";
import { PwaInstallButton } from "@/components/PwaInstallButton";
import { sanitizeMapsUrl } from "@/lib/location";
import type { SiteSettings } from "@/types/kkn";

export function Footer({ settings }: { settings: SiteSettings }) {
  const poskoHref = sanitizeMapsUrl(settings.poskoMapUrl || "");
  return (
    <footer className="bg-maroon-grid mt-24 border-t border-paper/15 text-paper">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-3">
              <img
                src="/images/logo-kelompok.png"
                alt="Logo KKN 111 Desa Muncang"
                className="h-12 w-12 shrink-0 object-contain"
              />
              <div>
                <p className="font-display text-xl font-semibold text-paper">
                  {settings.groupName}
                </p>
                <p className="text-sm text-paper/75">
                  {settings.university} ({settings.year})
                </p>
              </div>
            </div>

            <p className="mt-5 max-w-md text-sm leading-relaxed text-paper/80">
              {settings.tagline} Dokumentasi pengabdian, pemetaan potensi wilayah,
              dan kolaborasi bersama masyarakat {settings.villageName},{" "}
              {settings.districtName}, {settings.regencyName}.
            </p>

            <div className="mt-6 flex items-center gap-3">
              <div className="flex items-center gap-3 rounded-2xl border border-paper/15 bg-paper/5 px-4 py-2.5">
                <img
                  src="/images/logo-unsil.png"
                  alt="Logo Universitas Siliwangi"
                  className="h-8 w-8 object-contain"
                />
                <img
                  src="/images/logo-blu.png"
                  alt="Logo Badan Layanan Umum"
                  className="h-8 w-8 object-contain"
                />
                <img
                  src="/images/logo-kelompok.png"
                  alt="Logo KKN 111 Desa Muncang"
                  className="h-8 w-8 object-contain"
                />
                <span className="border-l border-paper/20 pl-3 text-xs text-paper/80">
                  Unsil &middot; BLU &middot; KKN 111
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-sm font-semibold text-paper">Navigasi</h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-paper/75 lg:grid-cols-1">
              <li>
                <Link href="/" className="hover:text-paper">
                  Beranda
                </Link>
              </li>
              <li>
                <Link href="/tim" className="hover:text-paper">
                  Tim &amp; Kepanitiaan
                </Link>
              </li>
              <li>
                <Link href="/desa" className="hover:text-paper">
                  Profil Desa Muncang
                </Link>
              </li>
              <li>
                <Link href="/proker" className="hover:text-paper">
                  Program Kerja
                </Link>
              </li>
              <li>
                <Link href="/dokumentasi" className="hover:text-paper">
                  Jurnal &amp; Galeri
                </Link>
              </li>
              <li>
                <Link href="/laporan" className="hover:text-paper">
                  Arsip Laporan
                </Link>
              </li>
              <li>
                <Link href="/kontak" className="hover:text-paper">
                  Kontak &amp; Posko
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-4">
            <h2 className="text-sm font-semibold text-paper">Kontak Resmi</h2>
            <div className="mt-4 space-y-3 text-sm text-paper/80">
              <div className="rounded-xl border border-paper/15 bg-paper/5 p-3.5">
                <p className="text-xs text-paper/65">
                  Dosen Pembimbing Lapangan (DPL)
                </p>
                <p className="mt-0.5 font-medium text-paper">
                  {settings.dplName}
                </p>
              </div>

              <a
                href={`mailto:${settings.email}`}
                className="flex items-center gap-2.5 text-paper/85 hover:text-paper"
              >
                <EnvelopeSimple size={18} weight="regular" />
                <span>{settings.email}</span>
              </a>

              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 text-paper/85 hover:text-paper"
              >
                <InstagramLogo size={18} weight="regular" />
                <span>Instagram {settings.instagramHandle}</span>
              </a>

              <a
                href={settings.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 text-paper/85 hover:text-paper"
              >
                <TiktokLogo size={18} weight="regular" />
                <span>TikTok {settings.tiktokHandle}</span>
              </a>

              {poskoHref ? (
                <a
                  href={poskoHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-2.5 text-paper/85 hover:text-paper hover:underline"
                >
                  <MapPin size={18} weight="regular" className="mt-0.5 shrink-0" />
                  <span>{settings.poskoAddress}</span>
                </a>
              ) : (
                <p className="flex items-start gap-2.5 text-paper/75">
                  <MapPin size={18} weight="regular" className="mt-0.5 shrink-0" />
                  <span>{settings.poskoAddress}</span>
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-full border border-paper/30 bg-paper/10 px-4 py-2 text-xs font-medium text-paper transition-colors hover:bg-paper/20"
              >
                <LockKey size={15} weight="bold" />
                <span>Portal Admin Pengurus</span>
              </Link>
              <PwaInstallButton variant="footer" />
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-paper/15 pt-6 text-xs text-paper/65 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {settings.year} {settings.groupName} &mdash;{" "}
            {settings.university}.
          </p>
          <p>
            {settings.villageName}, {settings.districtName},{" "}
            {settings.regencyName}, {settings.provinceName}
          </p>
        </div>
      </div>
    </footer>
  );
}
