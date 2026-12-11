import { LogoPhilosophyExplorer } from "@/components/LogoPhilosophyExplorer";
import { TeamDirectory } from "@/components/TeamDirectory";
import { getDatabase } from "@/lib/db";
import { createPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Tim, Struktur Kepanitiaan & Filosofi Logo",
  description:
    "Susunan anggota, divisi, Dosen Pembimbing Lapangan (DPL), dan filosofi logo resmi KKN Kelompok 111 Universitas Siliwangi di Desa Muncang, Kec. Sodonghilir, Kab. Tasikmalaya.",
  path: "/tim",
  keywords: [
    "Anggota KKN 111 Desa Muncang",
    "Logo KKN 111 Muncang",
    "Mahasiswa KKN Universitas Siliwangi",
  ],
});

export default async function TimPage() {
  const db = await getDatabase();
  const { settings, members } = db;
  const filledCount = members.filter((m) => !m.isVacant).length;

  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h1 className="font-display text-4xl font-semibold tracking-tight text-maroon sm:text-5xl">
                Tim KKN Kelompok 111
              </h1>
              <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-ink-muted">
                Mahasiswa lintas program studi {settings.university} yang
                terhimpun dalam enam divisi kerja untuk mengabdi, belajar, dan
                tumbuh bersama masyarakat {settings.villageName}.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface/90 p-5 backdrop-blur-xs lg:col-span-5">
              <dl className="divide-y divide-line text-sm">
                <div className="flex flex-col gap-0.5 py-2.5 first:pt-0 sm:flex-row sm:justify-between sm:gap-4">
                  <dt className="shrink-0 text-ink-muted">DPL</dt>
                  <dd className="font-medium text-ink sm:text-right">
                    {settings.dplName}
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                  <dt className="shrink-0 text-ink-muted">Anggota Terdaftar</dt>
                  <dd className="font-mono-num font-medium text-maroon sm:text-right">
                    {filledCount === members.length
                      ? `${filledCount} mahasiswa`
                      : `${filledCount} dari ${members.length} slot`}
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5 py-2.5 last:pb-0 sm:flex-row sm:justify-between sm:gap-4">
                  <dt className="shrink-0 text-ink-muted">Periode</dt>
                  <dd className="font-medium text-ink sm:text-right">
                    {settings.periodLabel}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <TeamDirectory members={members} showNpm={settings.showMemberNpm} />
      </section>

      <LogoPhilosophyExplorer tagline={settings.tagline} />
    </>
  );
}
