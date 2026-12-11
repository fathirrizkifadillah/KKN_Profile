import { ReportsHub } from "@/components/ReportsHub";
import { getDatabase } from "@/lib/db";
import { createPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Rekap Mingguan & Arsip Dokumen",
  description:
    "Rekap kemajuan mingguan serta arsip dokumen proposal, matriks program kerja, profil desa, dan laporan KKN Kelompok 111 Universitas Siliwangi di Desa Muncang.",
  path: "/laporan",
  keywords: [
    "Laporan KKN 111 Muncang",
    "Arsip Dokumen KKN Universitas Siliwangi",
  ],
});

export default async function LaporanPage() {
  const db = await getDatabase();
  const { settings, weeklyReports, reports } = db;

  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-maroon sm:text-5xl">
            Rekap Mingguan &amp; Arsip
          </h1>
          <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-ink-muted">
            Ringkasan perjalanan kegiatan mingguan KKN Kelompok 111 selama masa
            pengabdian ({settings.scheduleLabel}) beserta arsip dokumen publik
            desa.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <ReportsHub
          settings={settings}
          weeklyReports={weeklyReports}
          reports={reports}
        />
      </section>
    </>
  );
}
