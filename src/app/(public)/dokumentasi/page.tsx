import { DocumentationHub } from "@/components/DocumentationHub";
import { getDatabase } from "@/lib/db";
import { createPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Cerita Harian, Linimasa & Galeri Dokumentasi",
  description:
    "Catatan kegiatan harian, linimasa pengabdian, dan galeri foto KKN Kelompok 111 Universitas Siliwangi selama bertugas di Desa Muncang, Kecamatan Sodonghilir, Kabupaten Tasikmalaya.",
  path: "/dokumentasi",
  keywords: [
    "Dokumentasi KKN 111 Muncang",
    "Jurnal Harian KKN Unsil",
    "Galeri Desa Muncang Sodonghilir",
  ],
});

export default async function DokumentasiPage() {
  const db = await getDatabase();
  const { settings, journals, gallery } = db;

  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-maroon sm:text-5xl">
            Jurnal Harian &amp; Galeri
          </h1>
          <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-ink-muted">
            Rekaman aktivitas, catatan koordinasi Pra-KKN, hingga dokumentasi
            visual dari berbagai kampung di {settings.villageName}.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <DocumentationHub
          settings={settings}
          journals={journals}
          gallery={gallery}
        />
      </section>
    </>
  );
}
