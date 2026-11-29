import type { Metadata } from "next";
import { ReportsHub } from "@/components/ReportsHub";
import { getDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Laporan Mingguan & Arsip",
};

export default async function LaporanPage() {
  const db = await getDatabase();
  const { settings, weeklyReports, reports } = db;

  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-maroon sm:text-5xl">
            Laporan Mingguan &amp; Arsip Dokumen
          </h1>
          <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-ink-muted">
            Laporan berkala mingguan KKN Kelompok 111 sesuai format resmi LPPM
            Universitas Siliwangi (siap cetak PDF &amp; unduh Word `.docx`)
            serta arsip dokumen publik desa.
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
