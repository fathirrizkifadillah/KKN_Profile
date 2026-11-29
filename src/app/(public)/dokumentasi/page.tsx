import type { Metadata } from "next";
import { DocumentationHub } from "@/components/DocumentationHub";
import { getDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Jurnal Harian & Galeri",
};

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
