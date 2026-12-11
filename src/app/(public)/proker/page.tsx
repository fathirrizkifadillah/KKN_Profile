import { ProkerCatalog } from "@/components/ProkerCatalog";
import { getDatabase } from "@/lib/db";
import { createPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Matriks Kegiatan, Program Kerja & Agenda Harian",
  description:
    "Matriks program kerja KKN 111 Desa Muncang (Utama 50%, Pendukung 40%, Tambahan 10%) serta tabel agenda kegiatan harian kelompok di Desa Muncang, Kec. Sodonghilir, Tasikmalaya.",
  path: "/proker",
  keywords: [
    "Program Kerja KKN 111 Muncang",
    "Matriks KKN Universitas Siliwangi",
    "Muncang Berdaya",
    "Agenda Kegiatan KKN",
  ],
});

export default async function ProkerPage() {
  const db = await getDatabase();
  const { settings, proker } = db;

  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-maroon sm:text-5xl">
            Matriks Kegiatan &amp; Program Kerja
          </h1>
          <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-ink-muted">
            Matriks jadwal kegiatan ({settings.scheduleLabel})
            {settings.themeName && settings.themeName !== "Belum ditentukan"
              ? ` bertema "${settings.themeName}"`
              : ""}{" "}
            yang dikelompokkan dalam Program Utama (50%), Program Pendukung
            (40%), dan Program Tambahan (10%) KKN Kelompok 111 di{" "}
            {settings.villageName}.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <ProkerCatalog
          items={proker}
          dailyAgenda={settings.dailyAgenda}
          startDate={settings.startDate}
          endDate={settings.endDate}
        />
      </section>
    </>
  );
}
