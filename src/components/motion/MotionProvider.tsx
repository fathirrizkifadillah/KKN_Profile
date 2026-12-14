"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { MotionConfig, motion, useScroll, useSpring } from "framer-motion";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 28,
    restDelta: 0.001,
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
      prevent: (node) => {
        if (
          node.closest(
            "[data-lenis-prevent], [role='dialog'], [aria-modal='true']"
          )
        ) {
          return true;
        }
        let cur: HTMLElement | null = node;
        while (cur && cur !== document.documentElement) {
          const style = window.getComputedStyle(cur);
          const oy = style.overflowY;
          const ox = style.overflowX;
          if (
            ((oy === "auto" || oy === "scroll" || oy === "overlay") &&
              cur.scrollHeight > cur.clientHeight + 1) ||
            ((ox === "auto" || ox === "scroll" || ox === "overlay") &&
              cur.scrollWidth > cur.clientWidth + 1)
          ) {
            return true;
          }
          cur = cur.parentElement;
        }
        return false;
      },
    });

    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="pointer-events-none fixed top-0 right-0 left-0 z-50 h-[2px] origin-left bg-maroon"
      />
      {children}
    </MotionConfig>
  );
}
