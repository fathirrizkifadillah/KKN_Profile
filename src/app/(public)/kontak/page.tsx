import type { Metadata } from "next";
import {
  ArrowSquareOut,
  EnvelopeSimple,
  InstagramLogo,
  MapPin,
  TiktokLogo,
  UserFocus,
} from "@phosphor-icons/react/dist/ssr";
import { getDatabase } from "@/lib/db";
import {
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsSearchUrl,
  sanitizeMapsUrl,
} from "@/lib/location";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kontak & Posko",
};

export default async function KontakPage() {
  const db = await getDatabase();
  const { settings } = db;
  const poskoMapHref =
    sanitizeMapsUrl(settings.poskoMapUrl || "") ||
    buildGoogleMapsSearchUrl(settings.poskoAddress);
  const poskoEmbedUrl = buildGoogleMapsEmbedUrl(
    settings.poskoMapUrl || "",
    settings.poskoAddress
  );

  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-maroon sm:text-5xl">
            Kontak Resmi &amp; Posko
          </h1>
          <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-ink-muted">
            Saluran komunikasi resmi untuk koordinasi bersama Pemerintah Desa
            Muncang, warga, mitra kegiatan, serta sivitas akademika{" "}
            {settings.university}.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <a
              href={`mailto:${settings.email}`}
              className="flex items-start gap-4 rounded-2xl border border-line bg-surface/92 p-6 backdrop-blur-xs transition-colors hover:border-maroon/40"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-maroon-tint text-maroon">
                <EnvelopeSimple size={22} />
              </span>
              <div>
                <p className="text-xs font-medium text-ink-muted">Email Resmi</p>
                <p className="mt-0.5 font-display text-xl font-semibold text-ink">
                  {settings.email}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Untuk surat-menyurat, undangan, dan kolaborasi program kerja.
                </p>
              </div>
            </a>

            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 rounded-2xl border border-line bg-surface/92 p-6 backdrop-blur-xs transition-colors hover:border-maroon/40"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-maroon-tint text-maroon">
                <InstagramLogo size={22} />
              </span>
              <div>
                <p className="text-xs font-medium text-ink-muted">Instagram</p>
                <p className="mt-0.5 font-display text-xl font-semibold text-ink">
                  {settings.instagramHandle}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Publikasi harian, sorotan Pra-KKN, dan dokumentasi visual.
                </p>
              </div>
            </a>

            <a
              href={settings.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 rounded-2xl border border-line bg-surface/92 p-6 backdrop-blur-xs transition-colors hover:border-maroon/40"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sage-tint text-sage-deep">
                <TiktokLogo size={22} />
              </span>
              <div>
                <p className="text-xs font-medium text-ink-muted">TikTok</p>
                <p className="mt-0.5 font-display text-xl font-semibold text-ink">
                  {settings.tiktokHandle}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Video pendek keseharian pengabdian dan potensi Desa Muncang.
                </p>
              </div>
            </a>

            <div className="rounded-2xl border border-line bg-surface/92 p-6 backdrop-blur-xs">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sage-tint text-sage-deep">
                  <UserFocus size={22} />
                </span>
                <div>
                  <p className="text-xs font-medium text-ink-muted">
                    Dosen Pembimbing Lapangan (DPL)
                  </p>
                  <p className="mt-0.5 font-display text-lg font-semibold text-ink">
                    {settings.dplName}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {settings.university}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-line bg-surface/92 backdrop-blur-xs">
              <div className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <MapPin size={22} className="mt-0.5 shrink-0 text-maroon" />
                    <div>
                      <h2 className="font-display text-xl font-semibold text-ink">
                        Lokasi Pengabdian &amp; Posko
                      </h2>
                      <p className="mt-1 text-sm text-ink">
                        {settings.poskoAddress}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                        {settings.poskoNote}
                      </p>
                    </div>
                  </div>
                  <a
                    href={poskoMapHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-maroon/30 bg-maroon-tint/45 px-3.5 text-xs font-medium text-maroon transition-colors hover:bg-maroon hover:text-paper"
                  >
                    <span>Buka Google Maps</span>
                    <ArrowSquareOut size={14} />
                  </a>
                </div>
              </div>
              <iframe
                title={`Peta Lokasi ${settings.poskoAddress}`}
                src={poskoEmbedUrl}
                loading="lazy"
                className="h-80 w-full border-t border-line"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
