import type { Metadata } from "next";
import { LogoPhilosophyExplorer } from "@/components/LogoPhilosophyExplorer";
import { TeamDirectory } from "@/components/TeamDirectory";
import { getDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tim & Kepanitiaan",
};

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
                <div className="flex justify-between gap-4 py-2 first:pt-0">
                  <dt className="text-ink-muted">DPL</dt>
                  <dd className="text-right font-medium text-ink">
                    {settings.dplName}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-ink-muted">Anggota Terdaftar</dt>
                  <dd className="font-mono-num text-right font-medium text-maroon">
                    {filledCount === members.length
                      ? `${filledCount} mahasiswa`
                      : `${filledCount} dari ${members.length} slot`}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2 last:pb-0">
                  <dt className="text-ink-muted">Periode</dt>
                  <dd className="text-right font-medium text-ink">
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
