"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowsInSimple, ArrowsOutSimple } from "@phosphor-icons/react";
import { LOGO_PHILOSOPHY } from "@/lib/seed-data";

/**
 * Single-stage continuous morph animation for the 4 official KKN 111 logo parts.
 * Because the 4 layers stay mounted inside one fixed-height desktop stage and animate
 * strictly via GPU transforms (x, y, scale) with a silky ease-out-expo curve,
 * exploding & reassembling never snaps, jumps, or remounts DOM nodes.
 */

interface PartGeometry {
  id: string;
  src: string;
  alt: string;
  // Exact pixel coordinates on a 256x256 assembled logo centered at (x=0, y=0)
  // Computed directly from the 512x512 crop bounding boxes:
  // ring: (60,39)-(494,473) -> center (277,256), size 434x434
  // center: (215,142)-(324,251) -> center (269.5,196.5), size 109x109
  // two-leaves: (17,177)-(263,380) -> center (140,278.5), size 246x203
  // cluster: (261,208)-(434,416) -> center (347.5,312), size 173x208
  assembled: {
    cx: number; // offset from 256x256 logo center (px)
    cy: number;
    w: number;
    h: number;
  };
  // Aspect-ratio-locked display scale when lined up vertically in the 4 rows
  rowScale: number;
}

const PARTS: PartGeometry[] = [
  {
    id: "lingkaran-luar",
    src: "/images/logo-parts/crop-ring.png",
    alt: "Lingkaran Tanpa Isi",
    assembled: { cx: 10.5, cy: 0, w: 217, h: 217 },
    rowScale: 0.34, // -> ~74x74
  },
  {
    id: "lingkaran-penuh",
    src: "/images/logo-parts/crop-center-circle.png",
    alt: "Lingkaran Penuh di Bagian Tengah",
    assembled: { cx: 6.75, cy: -29.75, w: 54.5, h: 54.5 },
    rowScale: 1.05, // -> ~57x57
  },
  {
    id: "dua-daun",
    src: "/images/logo-parts/crop-two-leaves.png",
    alt: "Dua Ornamen Daun Terpisah",
    assembled: { cx: -58, cy: 11.25, w: 123, h: 101.5 },
    rowScale: 0.62, // -> ~76x63
  },
  {
    id: "rangkaian-daun",
    src: "/images/logo-parts/crop-leaf-cluster.png",
    alt: "Rangkaian Daun dari Satu Pusat",
    assembled: { cx: 45.75, cy: 28, w: 86.5, h: 104 },
    rowScale: 0.68, // -> ~59x71
  },
];

// Silky cinematic curve — smooth deceleration, zero jarring bounce
const SILKY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

// Vertical row centers inside the 560px desktop stage (4 even rows)
const DESKTOP_ROW_Y = [-204, -68, 68, 204];

export function LogoPhilosophyExplorer({ tagline }: { tagline: string }) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="bg-maroon-grid overflow-hidden rounded-3xl border border-maroon/20 text-paper shadow-sm">
        {/* Header Bar */}
        <div className="flex flex-col gap-4 border-b border-paper/15 px-6 py-6 sm:flex-row sm:items-end sm:justify-between sm:px-10 sm:py-7">
          <div>
            <p className="text-xs font-medium text-paper/70">
              Identitas Visual KKN Kelompok 111 Desa Muncang
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
              Filosofi Logo
            </h2>
            <p className="mt-1.5 text-sm text-paper/75">{tagline}</p>
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="inline-flex h-10 w-fit shrink-0 cursor-pointer items-center gap-2 rounded-full border border-paper/30 bg-paper/10 px-4 text-xs font-medium text-paper transition-colors hover:bg-paper/20 active:scale-95"
          >
            {isExpanded ? (
              <>
                <ArrowsInSimple size={15} weight="bold" />
                <span>Satukan Logo</span>
              </>
            ) : (
              <>
                <ArrowsOutSimple size={15} weight="bold" />
                <span>Uraikan Filosofi Logo</span>
              </>
            )}
          </button>
        </div>

        {/* DESKTOP CONTINUOUS SINGLE-STAGE MORPH (md+): Zero DOM unmount, silky 60fps */}
        <div className="relative hidden h-[580px] overflow-hidden px-10 md:block">
          {/* Centered Click Hit-Target when Assembled */}
          {!isExpanded ? (
            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              aria-label="Klik logo untuk menguraikan keempat elemen filosofi"
              className="absolute top-[42%] left-1/2 z-30 h-72 w-72 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full focus-visible:outline-paper"
            />
          ) : null}

          {/* Centered Prompt Text when Assembled */}
          <motion.div
            animate={{
              opacity: isExpanded ? 0 : 1,
              y: isExpanded ? 16 : 0,
            }}
            transition={{ duration: 0.35, ease: SILKY_EASE }}
            style={{ pointerEvents: isExpanded ? "none" : "auto" }}
            className="absolute inset-x-0 bottom-12 z-20 mx-auto max-w-md text-center"
          >
            <p className="font-display text-2xl text-paper">
              KKN 111 Desa Muncang
            </p>
            <p className="mt-2 text-sm text-paper/75">
              Klik logo di atas untuk menguraikan keempat elemennya secara halus.
            </p>
          </motion.div>

          {/* The 4 Continuously Mounted Logo Layers — Glide smoothly between Center & Left Rail */}
          <div className="pointer-events-none absolute inset-0">
            {PARTS.map((part, idx) => {
              // Origin is stage center (50%, 50%).
              // When assembled: center at (0, -44) so logo sits gracefully above caption.
              // When expanded: glide to left rail (-370px or responsive left-based anchor!).
              return (
                <motion.div
                  key={part.id}
                  initial={false}
                  animate={{
                    left: isExpanded ? "11%" : "50%",
                    top: "50%",
                    x: isExpanded
                      ? "-50%"
                      : `calc(-50% + ${part.assembled.cx}px)`,
                    y: isExpanded
                      ? `calc(-50% + ${DESKTOP_ROW_Y[idx]}px)`
                      : `calc(-50% + ${part.assembled.cy - 44}px)`,
                    scale: isExpanded ? part.rowScale : 1,
                  }}
                  transition={{
                    duration: 0.85,
                    delay: isExpanded ? idx * 0.045 : (3 - idx) * 0.035,
                    ease: SILKY_EASE,
                  }}
                  style={{
                    width: part.assembled.w,
                    height: part.assembled.h,
                    willChange: "transform, left",
                  }}
                  className="absolute z-20"
                >
                  <img
                    src={part.src}
                    alt={part.alt}
                    draggable={false}
                    className="h-full w-full object-contain drop-shadow-[0_6px_16px_rgba(0,0,0,0.3)]"
                  />
                </motion.div>
              );
            })}
          </div>

          {/* 4 Philosophy Explanation Rows aligned cleanly to the right of the left rail */}
          <div
            style={{ pointerEvents: isExpanded ? "auto" : "none" }}
            className="absolute inset-y-4 right-10 left-[21%] z-10 flex flex-col justify-center divide-y divide-paper/15"
          >
            {LOGO_PHILOSOPHY.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={false}
                animate={{
                  opacity: isExpanded ? 1 : 0,
                  x: isExpanded ? 0 : 28,
                }}
                transition={{
                  duration: isExpanded ? 0.55 : 0.28,
                  delay: isExpanded ? 0.24 + idx * 0.07 : 0,
                  ease: SILKY_EASE,
                }}
                className="flex h-[136px] flex-col justify-center py-3 pl-4"
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono-num text-xs text-paper/55">
                    0{idx + 1}
                  </span>
                  <h3 className="font-display text-xl font-semibold text-paper">
                    {item.title}
                  </h3>
                </div>
                <p className="mt-1.5 max-w-[66ch] text-sm leading-relaxed text-paper/82">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* MOBILE RESPONSIVE LAYOUT (< md) */}
        <div className="px-6 py-10 md:hidden">
          {!isExpanded ? (
            <div className="flex flex-col items-center text-center">
              <button
                type="button"
                onClick={() => setIsExpanded(true)}
                aria-label="Klik logo untuk melihat filosofi tiap bagian"
                className="relative h-56 w-56 cursor-pointer"
              >
                <img
                  src="/images/logo-kelompok.png"
                  alt="Logo KKN 111 Desa Muncang"
                  className="h-full w-full object-contain drop-shadow-md"
                />
              </button>
              <p className="mt-5 font-display text-xl text-paper">
                KKN 111 Desa Muncang
              </p>
              <p className="mt-1.5 text-sm text-paper/75">
                Ketuk logo untuk menguraikan filosofi tiap bagiannya.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-paper/15">
              {PARTS.map((part, idx) => {
                const item = LOGO_PHILOSOPHY[idx];
                return (
                  <motion.div
                    key={part.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.45,
                      delay: idx * 0.07,
                      ease: SILKY_EASE,
                    }}
                    className="flex items-start gap-4 py-5 first:pt-0 last:pb-0"
                  >
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center">
                      <img
                        src={part.src}
                        alt={part.alt}
                        className="max-h-14 max-w-14 object-contain"
                      />
                    </div>
                    <div>
                      <p className="font-mono-num text-[11px] text-paper/55">
                        0{idx + 1}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-paper">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-paper/82">
                        {item.description}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Institutional Crest Footer Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-paper/15 px-6 py-4 sm:px-10">
          <div className="flex items-center gap-3">
            <img
              src="/images/logo-unsil.png"
              alt="Logo Universitas Siliwangi"
              className="h-7 w-7 object-contain"
            />
            <img
              src="/images/logo-blu.png"
              alt="Logo Badan Layanan Umum"
              className="h-7 w-7 object-contain"
            />
            <img
              src="/images/logo-kelompok.png"
              alt="Logo KKN 111 Desa Muncang"
              className="h-7 w-7 object-contain"
            />
            <span className="text-xs text-paper/75">
              Universitas Siliwangi &middot; BLU &middot; KKN 111 Desa Muncang
            </span>
          </div>
          <span className="text-xs text-paper/60">
            {isExpanded
              ? "Klik Satukan Logo untuk menyatukan kembali"
              : "Klik logo untuk melihat uraian makna"}
          </span>
        </div>
      </div>
    </section>
  );
}
