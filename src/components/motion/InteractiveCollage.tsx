"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CaretLeft,
  CaretRight,
  Images,
  MagnifyingGlassPlus,
  X,
} from "@phosphor-icons/react";
import { parseLocation } from "@/lib/location";
import type { GalleryItem } from "@/types/kkn";

interface SlidePhoto {
  id: string;
  src: string;
  alt: string;
  label: string;
  sublabel: string;
}

const AUTO_SLIDE_MS = 3800;

function getCircularOffset(index: number, active: number, total: number): number {
  let diff = index - active;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export function InteractiveCollage({
  galleryItems = [],
}: {
  galleryItems?: GalleryItem[];
}) {
  const photos = useMemo<SlidePhoto[]>(() => {
    return galleryItems.slice(0, 8).map((g) => ({
      id: g.id,
      src: g.imageUrl,
      alt: g.title,
      label: g.title,
      sublabel: g.caption || parseLocation(g.location).label,
    }));
  }, [galleryItems]);

  const total = photos.length;
  const [activeIdx, setActiveIdx] = useState(total >= 3 ? 1 : 0);
  const safeActiveIdx = total > 0 ? activeIdx % total : 0;
  const [isPaused, setIsPaused] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Automatic rotating slide
  useEffect(() => {
    if (isPaused || lightboxIdx !== null || total <= 1) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % total);
    }, AUTO_SLIDE_MS);
    return () => clearInterval(timer);
  }, [isPaused, lightboxIdx, total]);

  // Keyboard navigation in Lightbox
  useEffect(() => {
    if (lightboxIdx === null || total === 0) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight") {
        setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % total));
      }
      if (e.key === "ArrowLeft") {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + total) % total
        );
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIdx, total]);

  if (total === 0) {
    return (
      <div className="mx-auto flex h-[340px] w-full max-w-md flex-col items-center justify-center rounded-3xl border border-line bg-maroon-grid p-8 text-center text-paper sm:h-[400px]">
        <img
          src="/images/logo-kelompok.png"
          alt="Logo KKN 111 Desa Muncang"
          className="h-28 w-28 object-contain"
        />
        <p className="mt-5 font-display text-2xl font-semibold">
          KKN 111 Desa Muncang
        </p>
        <p className="mt-1.5 text-sm text-paper/80">
          One Identity, One Purpose, One Journey.
        </p>
        <Link
          href="/dokumentasi"
          className="mt-6 inline-flex items-center gap-2 rounded-full border border-paper/30 bg-paper/10 px-4 py-2 text-xs font-medium text-paper transition-colors hover:bg-paper/20"
        >
          <Images size={15} />
          <span>Ruang Galeri Dokumentasi</span>
        </Link>
      </div>
    );
  }

  function step(delta: number) {
    setActiveIdx((prev) => (prev + delta + total) % total);
  }

  const activePhoto = photos[safeActiveIdx];
  const lightboxPhoto =
    lightboxIdx !== null ? photos[lightboxIdx % total] : null;

  return (
    <>
      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="relative flex flex-col items-center"
      >
        {/* 3D Overlapping Coverflow Stage */}
        <div
          style={{ perspective: 1100 }}
          className="relative flex h-[310px] w-full items-center justify-center overflow-hidden sm:h-[420px] sm:overflow-visible"
        >
          {/* Left Arrow (sm+ side controls; mobile uses clean bottom controls to avoid covering photos) */}
          {total > 1 ? (
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Geser ke foto sebelumnya"
              className="absolute left-1 z-40 hidden h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line bg-surface/90 text-maroon shadow-sm backdrop-blur-xs transition-all hover:scale-105 hover:border-maroon hover:bg-maroon hover:text-paper active:scale-95 sm:inline-flex"
            >
              <CaretLeft size={20} weight="bold" />
            </button>
          ) : null}

          {/* Overlapping Sliding Cards */}
          <div className="relative flex h-full w-full items-center justify-center overflow-visible">
            {photos.map((photo, idx) => {
              const offset = getCircularOffset(idx, safeActiveIdx, total);
              const isCenter = offset === 0;
              const isLeft = offset === -1;
              const isRight = offset === 1;
              const isVisible = isCenter || isLeft || isRight;

              const xTarget = isCenter
                ? "0%"
                : isLeft
                ? "-46%"
                : isRight
                ? "46%"
                : offset < 0
                ? "-72%"
                : "72%";

              const yTarget = isCenter ? -10 : 18;
              const scaleTarget = isCenter ? 1 : isVisible ? 0.82 : 0.7;
              const rotateYTarget = isCenter ? 0 : isLeft ? 12 : isRight ? -12 : 0;
              const zIndex = isCenter ? 30 : isVisible ? 20 : 10;

              return (
                <motion.button
                  key={photo.id}
                  type="button"
                  onClick={() => {
                    if (isCenter) {
                      setLightboxIdx(idx);
                    } else {
                      setActiveIdx(idx);
                    }
                  }}
                  aria-label={
                    isCenter
                      ? `Perbesar foto ${photo.label}`
                      : `Tampilkan foto ${photo.label} ke tengah`
                  }
                  initial={false}
                  animate={{
                    x: xTarget,
                    y: yTarget,
                    scale: scaleTarget,
                    rotateY: rotateYTarget,
                    opacity: isCenter ? 1 : isVisible ? 0.86 : 0,
                    zIndex,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 185,
                    damping: 24,
                    mass: 0.9,
                  }}
                  style={{
                    pointerEvents: isVisible ? "auto" : "none",
                    transformStyle: "preserve-3d",
                  }}
                  className={`group absolute h-[256px] w-[178px] cursor-pointer overflow-hidden rounded-3xl border text-left shadow-xl sm:h-[355px] sm:w-[248px] ${
                    isCenter
                      ? "border-paper/80 shadow-[0_22px_45px_-14px_rgba(34,26,27,0.45)]"
                      : "border-line shadow-[0_14px_28px_-14px_rgba(34,26,27,0.3)]"
                  }`}
                >
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    draggable={false}
                    className={`h-full w-full object-cover transition-all duration-500 ${
                      isCenter
                        ? "brightness-100 group-hover:scale-105"
                        : "brightness-90 saturate-90 group-hover:brightness-100"
                    }`}
                  />

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 via-ink/35 to-transparent p-4 text-paper">
                    <p className="line-clamp-1 text-xs font-semibold sm:text-sm">
                      {photo.label}
                    </p>
                    {isCenter ? (
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-paper/80">
                        {photo.sublabel}
                      </p>
                    ) : null}
                  </div>

                  {isCenter ? (
                    <span className="pointer-events-none absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-ink/55 text-paper opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                      <MagnifyingGlassPlus size={16} />
                    </span>
                  ) : null}
                </motion.button>
              );
            })}
          </div>

          {/* Right Arrow (sm+ only) */}
          {total > 1 ? (
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Geser ke foto berikutnya"
              className="absolute right-1 z-40 hidden h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line bg-surface/90 text-maroon shadow-sm backdrop-blur-xs transition-all hover:scale-105 hover:border-maroon hover:bg-maroon hover:text-paper active:scale-95 sm:inline-flex"
            >
              <CaretRight size={20} weight="bold" />
            </button>
          ) : null}
        </div>

        {/* Caption & Minimal Slide Indicators */}
        <div className="mt-2 flex w-full max-w-md flex-col items-center gap-2 text-center">
          {total > 1 ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Geser ke foto sebelumnya"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-maroon active:scale-95 sm:hidden"
              >
                <CaretLeft size={16} weight="bold" />
              </button>
              <div className="flex items-center gap-1.5">
                {photos.map((p, idx) => {
                  const active = idx === safeActiveIdx;
                  return (
                    <button
                      key={`dot-${p.id}`}
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      aria-label={`Pilih foto ${p.label}`}
                      className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                        active ? "w-7 bg-maroon" : "w-2 bg-line-strong hover:bg-maroon/40"
                      }`}
                    />
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Geser ke foto berikutnya"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-maroon active:scale-95 sm:hidden"
              >
                <CaretRight size={16} weight="bold" />
              </button>
            </div>
          ) : null}
          <p className="text-xs font-medium text-maroon">{activePhoto.label}</p>
          <p className="text-[11px] text-ink-muted">
            Klik foto di tengah untuk membuka ukuran penuh
          </p>
        </div>
      </div>

      {/* Fullscreen Interactive Lightbox Modal */}
      <AnimatePresence>
        {lightboxPhoto !== null && lightboxIdx !== null ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="hero-lightbox-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/85 p-4 backdrop-blur-xs"
            onClick={() => setLightboxIdx(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[92dvh] w-full max-w-4xl overflow-hidden rounded-3xl border border-paper/20 bg-surface shadow-2xl"
            >
              <div className="relative flex items-center justify-center bg-ink">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={lightboxPhoto.id}
                    src={lightboxPhoto.src}
                    alt={lightboxPhoto.alt}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.26 }}
                    className="max-h-[70dvh] w-full object-contain"
                  />
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  aria-label="Tutup tampilan foto"
                  className="absolute top-4 right-4 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-surface/90 text-ink transition-colors hover:bg-surface"
                >
                  <X size={18} weight="bold" />
                </button>

                {total > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIdx((lightboxIdx - 1 + total) % total)
                      }
                      aria-label="Foto sebelumnya"
                      className="absolute left-4 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-surface/85 text-ink transition-colors hover:bg-surface"
                    >
                      <CaretLeft size={18} weight="bold" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLightboxIdx((lightboxIdx + 1) % total)}
                      aria-label="Foto berikutnya"
                      className="absolute right-4 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-surface/85 text-ink transition-colors hover:bg-surface"
                    >
                      <CaretRight size={18} weight="bold" />
                    </button>
                  </>
                ) : null}
              </div>

              <div className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <h3
                    id="hero-lightbox-title"
                    className="font-display text-xl font-semibold text-ink"
                  >
                    {lightboxPhoto.label}
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    {lightboxPhoto.sublabel}
                  </p>
                </div>
                <span className="font-mono-num shrink-0 text-xs text-ink-muted">
                  Foto {lightboxIdx + 1} dari {total}
                </span>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
