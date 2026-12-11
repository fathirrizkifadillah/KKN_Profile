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
import { createPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Kontak, Posko & Media Sosial",
  description:
    "Informasi alamat posko, email resmi, Instagram, dan TikTok KKN Kelompok 111 Universitas Siliwangi di Desa Muncang, Kecamatan Sodonghilir, Kabupaten Tasikmalaya.",
  path: "/kontak",
  keywords: [
    "Kontak KKN 111 Muncang",
    "Posko KKN Desa Muncang",
    "Instagram kkn111.muncang",
  ],
});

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
              className="flex items-start gap-3.5 rounded-2xl border border-line bg-surface/92 p-5 backdrop-blur-xs transition-colors hover:border-maroon/40 sm:gap-4 sm:p-6"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-maroon-tint text-maroon sm:h-12 sm:w-12">
                <EnvelopeSimple size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-ink-muted">Email Resmi</p>
                <p className="mt-0.5 break-all font-display text-base font-semibold text-ink sm:text-xl">
                  {settings.email}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Untuk surat-menyurat, undangan, dan kolaborasi program kerja.
                </p>
              </div>
            </a>

            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3.5 rounded-2xl border border-line bg-surface/92 p-5 backdrop-blur-xs transition-colors hover:border-maroon/40 sm:gap-4 sm:p-6"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-maroon-tint text-maroon sm:h-12 sm:w-12">
                <InstagramLogo size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-ink-muted">Instagram</p>
                <p className="mt-0.5 break-words font-display text-lg font-semibold text-ink sm:text-xl">
                  {settings.instagramHandle}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Publikasi harian, sorotan Pra-KKN, dan dokumentasi visual.
                </p>
              </div>
            </a>

            <a
              href={settings.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3.5 rounded-2xl border border-line bg-surface/92 p-5 backdrop-blur-xs transition-colors hover:border-maroon/40 sm:gap-4 sm:p-6"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sage-tint text-sage-deep sm:h-12 sm:w-12">
                <TiktokLogo size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-ink-muted">TikTok</p>
                <p className="mt-0.5 break-words font-display text-lg font-semibold text-ink sm:text-xl">
                  {settings.tiktokHandle}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Video pendek keseharian pengabdian dan potensi Desa Muncang.
                </p>
              </div>
            </a>

            <div className="rounded-2xl border border-line bg-surface/92 p-5 backdrop-blur-xs sm:p-6">
              <div className="flex items-start gap-3.5 sm:gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sage-tint text-sage-deep sm:h-12 sm:w-12">
                  <UserFocus size={22} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-ink-muted">
                    Dosen Pembimbing Lapangan (DPL)
                  </p>
                  <p className="mt-0.5 break-words font-display text-base font-semibold text-ink sm:text-lg">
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
              <div className="p-5 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <MapPin size={22} className="mt-0.5 shrink-0 text-maroon" />
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-xl font-semibold text-ink">
                        Lokasi Pengabdian &amp; Posko
                      </h2>
                      <p className="mt-1 break-words text-sm text-ink">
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
                    className="inline-flex h-9 w-full shrink-0 items-center justify-center gap-1.5 rounded-full border border-maroon/30 bg-maroon-tint/45 px-3.5 text-xs font-medium text-maroon transition-colors hover:bg-maroon hover:text-paper sm:w-auto"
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
