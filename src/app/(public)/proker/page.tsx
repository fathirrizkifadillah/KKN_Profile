import type { Metadata } from "next";
import { ProkerCatalog } from "@/components/ProkerCatalog";
import { getDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Matriks Kegiatan & Program Kerja",
};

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
