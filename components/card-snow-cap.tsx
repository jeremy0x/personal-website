"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { useSeasonalTheme } from "@/utils/useSeasonalTheme";
import { emitSnowShed } from "@/utils/snowEvents";

interface CardSnowCapProps {
  variant?: "project" | "contact";
  seed?: number;
  shedSignal?: number;
  shedVx?: number;
  className?: string;
}

const COL_STEP = 2;
const BASE_Y = 14;
const SNOW_THRESHOLD = 0.35;

export const CardSnowCap = ({
  variant = "contact",
  seed = 0,
  shedSignal = 0,
  shedVx = 0,
  className = "",
}: CardSnowCapProps) => {
  const isSeasonal = useSeasonalTheme();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const prevSignalRef = useRef(shedSignal);
  const shedFnRef = useRef<((vx: number) => void) | null>(null);

  useEffect(() => {
    if (!isSeasonal) return;
    if (shedSignal <= prevSignalRef.current) return;
    prevSignalRef.current = shedSignal;
    shedFnRef.current?.(shedVx);
  }, [shedSignal, shedVx, isSeasonal]);

  useEffect(() => {
    if (!isSeasonal) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const isProject = variant === "project";
    const canvasH = isProject ? 34 : 28;
    const radius = isProject ? 16 : 22;
    const peakHeight = isProject ? 10.5 : 8.5;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let rafId = 0;
    let borderY = new Float32Array(0);
    let maxSnow = new Float32Array(0);
    let snowDepth = new Float32Array(0);
    let overhang = new Float32Array(0);
    let waveTimeouts: number[] = [];
    let prevMouseX = -1000;
    let brushCooldown = 0;

    const clearWaveTimeouts = () => {
      for (let i = 0; i < waveTimeouts.length; i++) {
        window.clearTimeout(waveTimeouts[i]);
      }
      waveTimeouts = [];
    };

    const buildProfile = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 20) return;

      width = rect.width;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(canvasH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cols = Math.max(2, Math.floor(width / COL_STEP) + 1);
      const nextBorder = new Float32Array(cols);
      const nextMax = new Float32Array(cols);
      const nextOverhang = new Float32Array(cols);
      const prevDepth = snowDepth;
      const nextDepth = new Float32Array(cols);

      const s1 = seed * 1.7 + 0.4;
      const s2 = seed * 2.9 + 1.3;

      for (let c = 0; c < cols; c++) {
        const x = Math.min(width, c * COL_STEP);
        let by = BASE_Y;
        let slopeFactor = 1;

        if (x < radius) {
          const dx = radius - x;
          const dy = Math.sqrt(Math.max(0, radius * radius - dx * dx));
          by = BASE_Y + (radius - dy);
          const slope = dx / Math.max(2, dy);
          slopeFactor = Math.max(0, 1 - slope * 0.85);
        } else if (x > width - radius) {
          const dx = x - (width - radius);
          const dy = Math.sqrt(Math.max(0, radius * radius - dx * dx));
          by = BASE_Y + (radius - dy);
          const slope = dx / Math.max(2, dy);
          slopeFactor = Math.max(0, 1 - slope * 0.85);
        }

        const edgeInset = Math.min(x, width - x);
        const edgeTaper = Math.min(1, Math.max(0, (edgeInset - 3) / 10));

        const t = x / Math.max(1, width);
        const drift =
          0.74 +
          0.16 * Math.sin(t * Math.PI * 3.2 + s1) +
          0.1 * Math.cos(t * Math.PI * 7.4 + s2) +
          0.05 * Math.sin(t * Math.PI * 13.1 + s1);

        nextBorder[c] = by;
        nextMax[c] = peakHeight * drift * slopeFactor * edgeTaper;
        nextOverhang[c] =
          (1.6 +
            1.4 * (0.5 + 0.5 * Math.sin(t * Math.PI * 8.5 + s2)) +
            0.8 * Math.cos(t * Math.PI * 15.2 + s1)) *
          slopeFactor *
          edgeTaper;

        if (prevDepth.length === cols) {
          nextDepth[c] = Math.min(nextMax[c], prevDepth[c]);
        } else {
          nextDepth[c] = nextMax[c];
        }
      }

      borderY = nextBorder;
      maxSnow = nextMax;
      overhang = nextOverhang;
      snowDepth = nextDepth;
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, canvasH);
      const cols = borderY.length;
      if (cols < 4) return;

      let c = 0;
      while (c < cols) {
        if (snowDepth[c] <= SNOW_THRESHOLD) {
          c++;
          continue;
        }

        const start = c;
        let end = c;
        while (end + 1 < cols && snowDepth[end + 1] > SNOW_THRESHOLD) {
          end++;
        }

        if (end - start >= 2) {
          const startX = Math.min(width, start * COL_STEP);
          const endX = Math.min(width, end * COL_STEP);

          // 1. Subtle back snow ridge for this snowy segment only
          ctx.beginPath();
          ctx.moveTo(startX, borderY[start]);
          for (let i = start; i <= end; i++) {
            const x = Math.min(width, i * COL_STEP);
            const depthRatio = Math.min(1, snowDepth[i] / 3.5);
            const y = borderY[i] - snowDepth[i] * 0.86 - 1.1 * depthRatio;
            if (i === start) {
              ctx.lineTo(x, y);
            } else {
              const px = Math.min(width, (i - 1) * COL_STEP);
              const pRatio = Math.min(1, snowDepth[i - 1] / 3.5);
              const py =
                borderY[i - 1] - snowDepth[i - 1] * 0.86 - 1.1 * pRatio;
              ctx.quadraticCurveTo(px, py, (px + x) * 0.5, (py + y) * 0.5);
            }
          }
          ctx.lineTo(endX, borderY[end]);
          for (let i = end; i >= start; i--) {
            ctx.lineTo(Math.min(width, i * COL_STEP), borderY[i] + 0.5);
          }
          ctx.closePath();
          ctx.fillStyle = isDark
            ? "rgba(186, 230, 253, 0.25)"
            : "rgba(203, 220, 240, 0.55)";
          ctx.fill();

          // 2. Main plush snow mound with zero ghost overhang on bare spots
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(startX, borderY[start]);

          for (let i = start; i <= end; i++) {
            const x = Math.min(width, i * COL_STEP);
            const y = borderY[i] - snowDepth[i];
            if (i === start) {
              ctx.lineTo(x, y);
            } else {
              const px = Math.min(width, (i - 1) * COL_STEP);
              const py = borderY[i - 1] - snowDepth[i - 1];
              ctx.quadraticCurveTo(px, py, (px + x) * 0.5, (py + y) * 0.5);
            }
          }

          ctx.lineTo(endX, borderY[end]);

          for (let i = end; i >= start; i--) {
            const x = Math.min(width, i * COL_STEP);
            const lip = overhang[i] * Math.min(1, snowDepth[i] / 3.5);
            const y = borderY[i] + lip;
            if (i === end) {
              ctx.lineTo(x, y);
            } else {
              const nx = Math.min(width, (i + 1) * COL_STEP);
              const nLip =
                overhang[i + 1] * Math.min(1, snowDepth[i + 1] / 3.5);
              const ny = borderY[i + 1] + nLip;
              ctx.quadraticCurveTo(nx, ny, (nx + x) * 0.5, (ny + y) * 0.5);
            }
          }
          ctx.closePath();

          const grad = ctx.createLinearGradient(
            0,
            BASE_Y - peakHeight,
            0,
            BASE_Y + 6,
          );
          if (isDark) {
            grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
            grad.addColorStop(0.55, "rgba(224, 242, 254, 0.94)");
            grad.addColorStop(1, "rgba(186, 230, 253, 0.88)");
            ctx.shadowColor = "rgba(0, 0, 0, 0.38)";
          } else {
            grad.addColorStop(0, "rgba(255, 255, 255, 0.99)");
            grad.addColorStop(0.55, "rgba(230, 242, 252, 0.96)");
            grad.addColorStop(1, "rgba(199, 220, 240, 0.92)");
            ctx.shadowColor = "rgba(148, 163, 184, 0.32)";
          }
          ctx.shadowBlur = 5;
          ctx.shadowOffsetY = 2;
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.restore();

          if (!isDark) {
            ctx.beginPath();
            ctx.moveTo(startX, borderY[start]);
            for (let i = start; i <= end; i++) {
              const x = Math.min(width, i * COL_STEP);
              const y = borderY[i] - snowDepth[i];
              if (i === start) {
                ctx.lineTo(x, y);
              } else {
                const px = Math.min(width, (i - 1) * COL_STEP);
                const py = borderY[i - 1] - snowDepth[i - 1];
                ctx.quadraticCurveTo(px, py, (px + x) * 0.5, (py + y) * 0.5);
              }
            }
            ctx.strokeStyle = "rgba(148, 163, 184, 0.42)";
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }

        c = end + 1;
      }
    };

    const tick = () => {
      if (brushCooldown > 0) brushCooldown--;

      // Gentle neighbor relaxation
      for (let i = 0; i < snowDepth.length - 1; i++) {
        const diff = snowDepth[i] - snowDepth[i + 1];
        if (Math.abs(diff) > 0.75) {
          const transfer = (diff - Math.sign(diff) * 0.75) * 0.16;
          snowDepth[i] = Math.min(maxSnow[i], snowDepth[i] - transfer);
          snowDepth[i + 1] = Math.min(
            maxSnow[i + 1],
            snowDepth[i + 1] + transfer,
          );
        }
      }

      let needsMore = false;
      for (let c = 0; c < snowDepth.length; c++) {
        if (snowDepth[c] < maxSnow[c] - 0.02) {
          snowDepth[c] = Math.min(maxSnow[c], snowDepth[c] + 0.0075);
          needsMore = true;
        }
      }

      draw();
      if (needsMore) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const carveCrater = (
      centerCol: number,
      craterRadius: number,
      vx: number,
      count: number,
    ) => {
      const cols = snowDepth.length;
      if (cols < 4) return;
      const rect = canvas.getBoundingClientRect();

      let carvedAny = false;
      for (let offset = -craterRadius; offset <= craterRadius; offset++) {
        const idx = centerCol + offset;
        if (idx < 0 || idx >= cols) continue;
        if (snowDepth[idx] > 0.35) carvedAny = true;
        const factor = Math.cos((offset / craterRadius) * Math.PI * 0.5);
        // Carve right down to 0 at chunk center so bare card edge is visible
        const drop = Math.max(0, 1 - 1.15 * factor);
        snowDepth[idx] = snowDepth[idx] * drop;
        if (snowDepth[idx] < 0.25) snowDepth[idx] = 0;
      }

      if (carvedAny) {
        emitSnowShed({
          x: rect.left + (centerCol / cols) * rect.width,
          y: rect.top + BASE_Y,
          width: craterRadius * COL_STEP * 1.4,
          vx,
          vy: 0.45,
          count,
        });
      }
    };

    shedFnRef.current = (vx: number) => {
      const cols = snowDepth.length;
      if (cols < 10) return;

      if (isProject) {
        const chunkCount = 2 + (Math.random() < 0.5 ? 1 : 0);
        const bias = vx > 0.3 ? 0.62 : vx < -0.3 ? 0.38 : 0.5;
        for (let k = 0; k < chunkCount; k++) {
          const spanStart = Math.floor(cols * (bias - 0.34));
          const spanEnd = Math.floor(cols * (bias + 0.34));
          const center = Math.max(
            Math.floor(cols * 0.1),
            Math.min(
              Math.floor(cols * 0.9),
              spanStart +
                Math.floor(Math.random() * Math.max(1, spanEnd - spanStart)),
            ),
          );
          carveCrater(center, 13, vx, 5);
        }
        if (!prefersReducedMotion && !rafId) {
          rafId = requestAnimationFrame(tick);
        }
        return;
      }

      // Contact card: 3 staggered lift/bend shedding waves
      clearWaveTimeouts();
      const waves = [
        { delay: 0, centers: [0.22, 0.72], radius: 13 },
        { delay: 110, centers: [0.46], radius: 14 },
        { delay: 230, centers: [0.34, 0.62], radius: 11 },
      ];

      waves.forEach((wave) => {
        const runWave = () => {
          wave.centers.forEach((u) => {
            const jitter = (Math.random() - 0.5) * 0.08;
            const center = Math.max(
              Math.floor(cols * 0.1),
              Math.min(Math.floor(cols * 0.9), Math.round((u + jitter) * cols)),
            );
            carveCrater(center, wave.radius, (Math.random() - 0.5) * 0.9, 5);
          });
          if (!prefersReducedMotion && !rafId) {
            rafId = requestAnimationFrame(tick);
          }
        };

        if (wave.delay === 0) {
          runWave();
        } else {
          const tid = window.setTimeout(runWave, wave.delay);
          waveTimeouts.push(tid);
        }
      });
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (prefersReducedMotion || isProject || snowDepth.length < 10) return;
      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top - 4 ||
        e.clientY > rect.bottom + 8
      ) {
        prevMouseX = -1000;
        return;
      }

      const lx = e.clientX - rect.left;
      const vx =
        prevMouseX > -500
          ? Math.max(-3.5, Math.min(3.5, (lx - prevMouseX) * 0.25))
          : 0;
      prevMouseX = lx;

      const centerCol = Math.round(lx / COL_STEP);
      if (
        centerCol >= 0 &&
        centerCol < snowDepth.length &&
        snowDepth[centerCol] > 0.8 &&
        brushCooldown === 0
      ) {
        carveCrater(centerCol, 9, vx, 5);
        brushCooldown = 8;
        if (!rafId) {
          rafId = requestAnimationFrame(tick);
        }
      }
    };

    const observer = new ResizeObserver(() => {
      buildProfile();
      draw();
    });
    observer.observe(canvas);

    buildProfile();
    draw();
    if (!prefersReducedMotion && !isProject) {
      window.addEventListener("mousemove", handleMouseMove);
    }

    return () => {
      shedFnRef.current = null;
      clearWaveTimeouts();
      observer.disconnect();
      window.removeEventListener("mousemove", handleMouseMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [variant, seed, isSeasonal, isDark]);

  if (!isSeasonal) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 -top-3.5 z-20 w-full select-none ${
        variant === "project" ? "h-[34px]" : "h-[28px]"
      } ${className}`}
    />
  );
};
