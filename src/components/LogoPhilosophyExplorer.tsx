"use client";

import { useId, useRef, useState } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowsInSimple, ArrowsOutSimple } from "@phosphor-icons/react";
import { LOGO_PHILOSOPHY } from "@/lib/seed-data";

interface MorphPart {
  id: string;
  src: string;
  alt: string;
  // Exact pixel-matched bounding box percentages on the 512x512 original logo
  assembledBox: {
    left: string;
    top: string;
    width: string;
    height: string;
  };
  // Aspect-ratio-locked dimensions when lined up vertically in the 4 breakdown rows
  rowSize: {
    width: number;
    height: number;
  };
}

const MORPH_PARTS: MorphPart[] = [
  {
    id: "lingkaran-luar",
    src: "/images/logo-parts/crop-ring.png",
    alt: "Lingkaran Tanpa Isi",
    assembledBox: {
      left: "11.7188%",
      top: "7.6172%",
      width: "84.7656%",
      height: "84.7656%",
    },
    rowSize: { width: 74, height: 74 },
  },
  {
    id: "lingkaran-penuh",
    src: "/images/logo-parts/crop-center-circle.png",
    alt: "Lingkaran Penuh di Bagian Tengah",
    assembledBox: {
      left: "41.9922%",
      top: "27.7344%",
      width: "21.2891%",
      height: "21.2891%",
    },
    rowSize: { width: 58, height: 58 },
  },
  {
    id: "dua-daun",
    src: "/images/logo-parts/crop-two-leaves.png",
    alt: "Dua Ornamen Daun Terpisah",
    assembledBox: {
      left: "3.3203%",
      top: "34.5703%",
      width: "48.0469%",
      height: "39.6484%",
    },
    rowSize: { width: 78, height: 64 },
  },
  {
    id: "rangkaian-daun",
    src: "/images/logo-parts/crop-leaf-cluster.png",
    alt: "Rangkaian Daun dari Satu Pusat",
    assembledBox: {
      left: "50.9766%",
      top: "40.6250%",
      width: "33.7891%",
      height: "40.6250%",
    },
    rowSize: { width: 62, height: 74 },
  },
];

const MORPH_SPRING = {
  type: "spring" as const,
  stiffness: 170,
  damping: 22,
  mass: 0.9,
};

export function LogoPhilosophyExplorer({ tagline }: { tagline: string }) {
  const uniqueScope = useId();
  const [isExpanded, setIsExpanded] = useState(false);
  const logoStageRef = useRef<HTMLButtonElement>(null);

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const tiltX = useSpring(useTransform(py, [0, 1], [8, -8]), {
    stiffness: 180,
    damping: 22,
  });
  const tiltY = useSpring(useTransform(px, [0, 1], [-8, 8]), {
    stiffness: 180,
    damping: 22,
  });

  function handlePointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const rect = logoStageRef.current?.getBoundingClientRect();
    if (!rect) return;
    px.set(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)));
    py.set(Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)));
  }

  function handlePointerLeave() {
    px.set(0.5);
    py.set(0.5);
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <LayoutGroup id={`logo-morph-${uniqueScope}`}>
        <motion.div
          layout
          transition={MORPH_SPRING}
          className="bg-maroon-grid overflow-hidden rounded-3xl border border-maroon/20 text-paper shadow-sm"
        >
          {/* Header Bar */}
          <div className="flex flex-col gap-4 border-b border-paper/15 px-6 py-6 sm:flex-row sm:items-end sm:justify-between sm:px-10 sm:py-8">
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

          {/* Main Morph Stage */}
          <div className="px-6 py-10 sm:px-10 sm:py-12">
            {!isExpanded ? (
              /* STATE 1: Unified Centered Logo — Click anywhere on logo to morph */
              <div className="flex min-h-[360px] flex-col items-center justify-center text-center sm:min-h-[420px]">
                <button
                  ref={logoStageRef}
                  type="button"
                  onClick={() => setIsExpanded(true)}
                  onPointerMove={handlePointerMove}
                  onPointerLeave={handlePointerLeave}
                  aria-label="Klik logo untuk memecah dan melihat filosofi tiap bagian"
                  style={{ perspective: 1000 }}
                  className="group relative flex h-64 w-64 cursor-pointer items-center justify-center rounded-full focus-visible:outline-paper sm:h-76 sm:w-76"
                >
                  <motion.div
                    style={{ rotateX: tiltX, rotateY: tiltY }}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.97 }}
                    transition={MORPH_SPRING}
                    className="relative h-60 w-60 sm:h-72 sm:w-72"
                  >
                    {MORPH_PARTS.map((part) => (
                      <motion.img
                        key={part.id}
                        layoutId={`morph-${part.id}`}
                        src={part.src}
                        alt={part.alt}
                        draggable={false}
                        transition={MORPH_SPRING}
                        style={{
                          left: part.assembledBox.left,
                          top: part.assembledBox.top,
                          width: part.assembledBox.width,
                          height: part.assembledBox.height,
                        }}
                        className="pointer-events-none absolute object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.28)]"
                      />
                    ))}
                  </motion.div>
                </button>

                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                  className="mt-6 max-w-lg"
                >
                  <p className="font-display text-xl text-paper sm:text-2xl">
                    KKN 111 Desa Muncang
                  </p>
                  <p className="mt-2 text-sm text-paper/75">
                    Klik logo di atas untuk melihat keempat elemennya terurai
                    menjadi makna filosofi masing-masing.
                  </p>
                </motion.div>
              </div>
            ) : (
              /* STATE 2: Morphed into 4 Vertical Rows (matching PowerPoint Morph & IG poster) */
              <div className="mx-auto max-w-4xl">
                <div className="divide-y divide-paper/15 overflow-hidden rounded-2xl border border-paper/18 bg-paper/[0.07] backdrop-blur-xs">
                  {MORPH_PARTS.map((part, idx) => {
                    const info = LOGO_PHILOSOPHY[idx];
                    return (
                      <div
                        key={part.id}
                        className="flex flex-col items-start gap-5 p-6 sm:flex-row sm:items-center sm:gap-8 sm:p-7"
                      >
                        {/* Left Column: Morphed Logo Piece lands cleanly here */}
                        <div className="flex h-22 w-24 shrink-0 items-center justify-center sm:h-24 sm:w-28">
                          <motion.img
                            layoutId={`morph-${part.id}`}
                            src={part.src}
                            alt={part.alt}
                            draggable={false}
                            transition={MORPH_SPRING}
                            style={{
                              width: part.rowSize.width,
                              height: part.rowSize.height,
                            }}
                            className="object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.3)]"
                          />
                        </div>

                        {/* Right Column: Staggered Philosophy Title & Description */}
                        <AnimatePresence>
                          <motion.div
                            key={`text-${part.id}`}
                            initial={{ opacity: 0, x: 18 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 12 }}
                            transition={{
                              duration: 0.42,
                              delay: 0.14 + idx * 0.08,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="min-w-0 flex-1"
                          >
                            <div className="flex items-baseline gap-2.5">
                              <span className="font-mono-num text-xs text-paper/55">
                                0{idx + 1}
                              </span>
                              <h3 className="font-display text-xl font-semibold text-paper sm:text-2xl">
                                {info.title}
                              </h3>
                            </div>
                            <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-paper/85 sm:text-base">
                              {info.description}
                            </p>
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setIsExpanded(false)}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-paper/30 bg-paper/10 px-5 text-xs font-medium text-paper transition-colors hover:bg-paper/20 active:scale-95"
                  >
                    <ArrowsInSimple size={15} weight="bold" />
                    <span>Satukan kembali menjadi logo utuh</span>
                  </button>
                </div>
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
                ? "Klik Satukan Logo untuk mengembalikan bentuk utuh"
                : "Klik logo untuk melihat animasi uraian"}
            </span>
          </div>
        </motion.div>
      </LayoutGroup>
    </section>
  );
}
