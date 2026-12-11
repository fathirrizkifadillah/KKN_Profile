import { VillageExplorer } from "@/components/VillageExplorer";
import { getDatabase } from "@/lib/db";
import { createPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Profil Desa Muncang 2026 — Kec. Sodonghilir, Tasikmalaya",
  description:
    "Data resmi Profil Desa Muncang Tahun 2026 (Kec. Sodonghilir, Kab. Tasikmalaya): luas 926,5 Ha, 5.887 jiwa, 9 kedusunan (18 RW / 36 RT), BUMDes Mekar Mandiri, infrastruktur, pendidikan, kesehatan, struktur Pemdes & BPD, serta peta digital interaktif.",
  path: "/desa",
  keywords: [
    "Profil Desa Muncang 2026",
    "Desa Muncang Sodonghilir",
    "9 Kedusunan Desa Muncang",
    "BUMDes Mekar Mandiri",
    "Peta Digital Desa Muncang",
    "Curug Epot Muncang",
    "Sepatu Zeintin Muncang",
  ],
});

export default async function DesaPage() {
  const db = await getDatabase();
  const { village } = db;

  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h1 className="font-display text-4xl font-semibold tracking-tight text-maroon sm:text-5xl">
                Profil Desa Muncang
              </h1>
              <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-ink-muted">
                Diselaraskan dengan dokumen resmi{" "}
                <strong className="font-medium text-ink">
                  Profil Desa Muncang Tahun 2026
                </strong>{" "}
                (Pemerintah Desa Muncang, 31 Desember 2025) serta peta digital
                dan rujukan BPS untuk Desa Muncang, Kecamatan Sodonghilir,
                Kabupaten Tasikmalaya (Kode Wilayah{" "}
                <span className="font-mono-num text-ink">{village.villageCode}</span>).
              </p>

              <dl className="mt-6 flex flex-wrap gap-6 border-t border-line pt-5 text-sm">
                <div>
                  <dt className="text-xs text-ink-muted">Luas Wilayah</dt>
                  <dd className="font-mono-num mt-0.5 text-lg font-semibold text-ink">
                    {village.areaHa}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-muted">Penduduk (Akhir 2025)</dt>
                  <dd className="font-mono-num mt-0.5 text-lg font-semibold text-ink">
                    {village.populationBps2023.toLocaleString("id-ID")} jiwa
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-muted">Wilayah Administratif</dt>
                  <dd className="font-mono-num mt-0.5 text-lg font-semibold text-ink">
                    {village.dusunCountBps} Dusun &middot; {village.rwCountBps} RW &middot;{" "}
                    {village.rtCountBps} RT
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-muted">Lahan Sawah</dt>
                  <dd className="font-mono-num mt-0.5 text-lg font-semibold text-ink">
                    {village.riceFieldHa}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="overflow-hidden rounded-3xl border border-line bg-surface lg:col-span-5">
              <img
                src="/images/muncang/pemandangan-1.jpg"
                alt="Bentang alam Desa Muncang, Kecamatan Sodonghilir"
                className="h-64 w-full object-cover sm:h-72"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <VillageExplorer village={village} />
      </section>
    </>
  );
}
