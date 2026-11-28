import type { Metadata } from "next";
import {
  ArrowSquareOut,
  Clock,
  FilePdf,
} from "@phosphor-icons/react/dist/ssr";
import { getDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Arsip Laporan",
};

export default async function LaporanPage() {
  const db = await getDatabase();
  const { reports } = db;

  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-maroon sm:text-5xl">
            Arsip Laporan &amp; Dokumen
          </h1>
          <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-ink-muted">
            Kumpulan dokumen publik KKN Kelompok 111 Desa Muncang meliputi
            profil desa, proposal, matriks program kerja, dan laporan akhir.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {reports.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface/90 p-12 text-center backdrop-blur-xs">
            <p className="font-display text-xl font-semibold text-ink">
              Belum ada dokumen publik
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              Pengurus dapat mengunggah berkas PDF atau menautkan dokumen dari
              Portal Admin.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface/92 backdrop-blur-xs">
            {reports.map((doc) => {
              const ready = doc.status === "Tersedia" && Boolean(doc.fileUrl);
              return (
                <article
                  key={doc.id}
                  className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                        ready
                          ? "bg-maroon-tint text-maroon"
                          : "bg-paper-deep text-ink-muted"
                      }`}
                    >
                      {ready ? (
                        <FilePdf size={24} weight="duotone" />
                      ) : (
                        <Clock size={22} />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-maroon">
                          {doc.category}
                        </span>
                        <span className="text-line-strong">/</span>
                        <span className="text-ink-muted">
                          {doc.publishedDate}
                        </span>
                        {doc.fileSizeLabel ? (
                          <span className="text-ink-muted">
                            &mdash; {doc.fileSizeLabel}
                          </span>
                        ) : null}
                      </div>
                      <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">
                        {doc.title}
                      </h2>
                      <p className="mt-1 max-w-[65ch] text-sm leading-relaxed text-ink-muted">
                        {doc.description}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {ready ? (
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-11 items-center gap-2 rounded-full bg-maroon px-5 text-sm font-medium text-paper transition-colors hover:bg-maroon-soft"
                      >
                        <span>Buka Dokumen</span>
                        <ArrowSquareOut size={16} />
                      </a>
                    ) : (
                      <span className="inline-flex h-10 items-center rounded-full border border-line bg-paper px-4 text-xs font-medium text-ink-muted">
                        Segera Terbit
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
