"use client";

import { useEffect, useRef } from "react";

interface WavePoint {
  baseX: number;
  baseY: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  strength: number;
}

/**
 * Interactive Silk Contour Waves Background (inspired by React Bits Waves & Topography).
 * Renders smoothly undulating terraced contour waves reflecting Desa Muncang's 481 mdpl
 * slopes & Sungai Cilongan, with spring-physics cursor/touch displacement and click ripples.
 */
export function LivingAmbientBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let lines: WavePoint[][] = [];
    const ripples: Ripple[] = [];

    const pointer = {
      x: -1000,
      y: -1000,
      lx: -1000,
      ly: -1000,
      vx: 0,
      vy: 0,
      active: false,
    };

    function buildGrid() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (!canvas || !ctx) return;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const xGap = width < 768 ? 28 : 26;
      const yGap = width < 768 ? 42 : 38;
      const totalRows = Math.ceil((height + 120) / yGap);
      const totalCols = Math.ceil((width + 120) / xGap);

      lines = [];
      for (let r = 0; r <= totalRows; r++) {
        const row: WavePoint[] = [];
        const baseY = r * yGap - 40;
        for (let c = 0; c <= totalCols; c++) {
          const baseX = c * xGap - 40;
          row.push({
            baseX,
            baseY,
            ox: 0,
            oy: 0,
            vx: 0,
            vy: 0,
          });
        }
        lines.push(row);
      }
    }

    function onPointerMove(e: PointerEvent) {
      const nx = e.clientX;
      const ny = e.clientY;
      if (pointer.active) {
        pointer.vx = (nx - pointer.lx) * 0.45;
        pointer.vy = (ny - pointer.ly) * 0.45;
      }
      pointer.lx = nx;
      pointer.ly = ny;
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    function onPointerDown(e: PointerEvent) {
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 0,
        maxRadius: Math.max(width, height) * 0.42,
        strength: 26,
      });
      if (ripples.length > 4) ripples.shift();
    }

    buildGrid();
    window.addEventListener("resize", buildGrid, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });

    let rafId = 0;
    let time = 0;
    let isHidden = false;

    function onVisibility() {
      isHidden = document.hidden;
    }
    document.addEventListener("visibilitychange", onVisibility);

    function render() {
      rafId = requestAnimationFrame(render);
      if (isHidden || !ctx) return;

      time += reducedMotion ? 0 : 0.014;
      pointer.vx *= 0.88;
      pointer.vy *= 0.88;

      ctx.clearRect(0, 0, width, height);

      // Update active click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += 7.5;
        rp.strength *= 0.965;
        if (rp.radius > rp.maxRadius || rp.strength < 0.4) {
          ripples.splice(i, 1);
        }
      }

      // Pure physical contour wave displacement without neon cursor blotch

      const influenceRadius = width < 768 ? 135 : 190;
      const tension = 0.028;
      const friction = 0.89;

      for (let r = 0; r < lines.length; r++) {
        const row = lines[r];
        const isMaroonLine = r % 3 === 0;

        ctx.beginPath();
        ctx.lineWidth = isMaroonLine ? 1.35 : 1.05;
        ctx.strokeStyle = isMaroonLine
          ? "rgba(66, 20, 26, 0.21)"
          : "rgba(109, 123, 82, 0.28)";

        for (let c = 0; c < row.length; c++) {
          const p = row[c];

          // Smooth organic terraced wave displacement (always visible even when idle)
          const wave1 = Math.sin(p.baseX * 0.0055 + time * 1.15 + r * 0.38) * 14;
          const wave2 = Math.cos(p.baseX * 0.0028 - time * 0.72 + r * 0.22) * 9;
          const waveX = Math.sin(p.baseY * 0.006 + time * 0.85) * 6;

          const curX = p.baseX + waveX + p.ox;
          const curY = p.baseY + wave1 + wave2 + p.oy;

          // Spring cursor / touch physics
          if (pointer.active) {
            const dx = curX - pointer.x;
            const dy = curY - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < influenceRadius && dist > 0.001) {
              const force = (1 - dist / influenceRadius) * 2.2;
              const angle = Math.atan2(dy, dx);
              p.vx += Math.cos(angle) * force * 2.8 + pointer.vx * force * 0.16;
              p.vy += Math.sin(angle) * force * 2.8 + pointer.vy * force * 0.16;
            }
          }

          // Click/tap expanding ripple wave
          for (let k = 0; k < ripples.length; k++) {
            const rp = ripples[k];
            const dx = curX - rp.x;
            const dy = curY - rp.y;
            const dist = Math.hypot(dx, dy);
            const band = Math.abs(dist - rp.radius);
            if (band < 42 && dist > 0.001) {
              const push = (1 - band / 42) * rp.strength * 0.085;
              p.vx += (dx / dist) * push;
              p.vy += (dy / dist) * push;
            }
          }

          // Spring back to equilibrium
          p.vx += -p.ox * tension;
          p.vy += -p.oy * tension;
          p.vx *= friction;
          p.vy *= friction;
          p.ox += p.vx;
          p.oy += p.vy;

          const finalX = p.baseX + waveX + p.ox;
          const finalY = p.baseY + wave1 + wave2 + p.oy;

          if (c === 0) {
            ctx.moveTo(finalX, finalY);
          } else {
            const prev = row[c - 1];
            const prevWave1 =
              Math.sin(prev.baseX * 0.0055 + time * 1.15 + r * 0.38) * 14;
            const prevWave2 =
              Math.cos(prev.baseX * 0.0028 - time * 0.72 + r * 0.22) * 9;
            const prevWaveX = Math.sin(prev.baseY * 0.006 + time * 0.85) * 6;
            const px = prev.baseX + prevWaveX + prev.ox;
            const py = prev.baseY + prevWave1 + prevWave2 + prev.oy;
            const midX = (px + finalX) * 0.5;
            const midY = (py + finalY) * 0.5;
            ctx.quadraticCurveTo(px, py, midX, midY);
          }
        }
        ctx.stroke();

        // Highlight subtle intersection nodes along maroon crest lines
        if (isMaroonLine) {
          ctx.fillStyle = "rgba(66, 20, 26, 0.28)";
          for (let c = 2; c < row.length; c += 6) {
            const p = row[c];
            const wave1 =
              Math.sin(p.baseX * 0.0055 + time * 1.15 + r * 0.38) * 14;
            const wave2 =
              Math.cos(p.baseX * 0.0028 - time * 0.72 + r * 0.22) * 9;
            const waveX = Math.sin(p.baseY * 0.006 + time * 0.85) * 6;
            const nx = p.baseX + waveX + p.ox;
            const ny = p.baseY + wave1 + wave2 + p.oy;
            const displaced = Math.hypot(p.ox, p.oy);
            const dotR = displaced > 6 ? 2.4 : 1.5;
            ctx.beginPath();
            ctx.arc(nx, ny, dotR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Draw crisp expanding ripple ring feedback on click/tap
      for (let k = 0; k < ripples.length; k++) {
        const rp = ripples[k];
        const alpha = Math.max(0, (1 - rp.radius / rp.maxRadius) * 0.28);
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(66, 20, 26, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", buildGrid);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 block h-full w-full"
    />
  );
}
