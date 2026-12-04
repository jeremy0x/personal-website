"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { useSeasonalTheme } from "@/utils/useSeasonalTheme";
import { SNOW_LAND_EVENT, type SnowLandDetail } from "@/utils/snowEvents";

interface ParticlesComponentProps {
  id: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  baseSize: number;
  opacity: number;
  baseOpacity: number;
  depth?: 0 | 1 | 2;
  swayPhase?: number;
  swaySpeed?: number;
  swayAmp?: number;
  sides?: number;
  angle?: number;
  spinSpeed?: number;
}

const BUCKET_W = 4;
const REPOSE_THRESHOLD = 0.95;
const DEPOSIT_KERNEL = [0.12, 0.36, 0.74, 1.0, 0.74, 0.36, 0.12];

function getPileMaxHeight(canvasHeight: number): number {
  return Math.min(34, canvasHeight * 0.045);
}

/** Deterministic 1D cosine-interpolated value noise in [0, 1]. */
function valueNoise1D(x: number, seed: number): number {
  const xi = Math.floor(x);
  const xf = x - xi;
  const hash = (n: number) => {
    const h = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453123;
    return h - Math.floor(h);
  };
  const u = (1 - Math.cos(xf * Math.PI)) * 0.5;
  return hash(xi) * (1 - u) + hash(xi + 1) * u;
}

function createBaselinePile(count: number, maxHeight: number): Float32Array {
  const heights = new Float32Array(count);
  const scale = Math.min(1, maxHeight / 34);
  for (let i = 0; i < count; i++) {
    const px = i * BUCKET_W;
    // Multi-octave organic noise so powder drifts look granular rather than sinusoidal
    const broad = valueNoise1D(px / 130, 1.3);
    const medium = valueNoise1D(px / 40, 2.7);
    const fine = valueNoise1D(px / 14, 5.1);
    const raw = (3.5 + broad * 4.5 + medium * 4.0 + fine * 3.0) * scale;
    heights[i] = Math.min(maxHeight, Math.max(2.5, raw));
  }
  return heights;
}

function resamplePile(
  prev: Float32Array,
  nextCount: number,
  maxHeight: number,
): Float32Array {
  if (prev.length === 0) return createBaselinePile(nextCount, maxHeight);
  const next = new Float32Array(nextCount);
  const lastPrev = prev.length - 1;
  const denom = Math.max(1, nextCount - 1);
  for (let i = 0; i < nextCount; i++) {
    const pos = (i / denom) * lastPrev;
    const lo = Math.floor(pos);
    const hi = Math.min(lastPrev, lo + 1);
    const frac = pos - lo;
    const value = prev[lo] * (1 - frac) + prev[hi] * frac;
    next[i] = Math.min(maxHeight, value);
  }
  return next;
}

function createBokehSprite(rgb: string): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = 32;
  sprite.height = 32;
  const sctx = sprite.getContext("2d");
  if (sctx) {
    const grad = sctx.createRadialGradient(16, 16, 1, 16, 16, 16);
    grad.addColorStop(0, `rgba(${rgb}, 1)`);
    grad.addColorStop(0.45, `rgba(${rgb}, 0.55)`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 32, 32);
  }
  return sprite;
}

function createSnowflake(
  width: number,
  height: number,
  spawnAtTop: boolean,
): Particle {
  const roll = Math.random();
  const depth: 0 | 1 | 2 = roll < 0.48 ? 0 : roll < 0.84 ? 1 : 2;

  let size: number;
  let vy: number;
  let opacity: number;
  let swayAmp: number;

  if (depth === 0) {
    size = 0.9 + Math.random() * 0.9;
    vy = 0.45 + Math.random() * 0.45;
    opacity = 0.22 + Math.random() * 0.16;
    swayAmp = 0.18 + Math.random() * 0.18;
  } else if (depth === 1) {
    size = 1.8 + Math.random() * 1.4;
    vy = 0.95 + Math.random() * 0.8;
    opacity = 0.42 + Math.random() * 0.26;
    swayAmp = 0.35 + Math.random() * 0.3;
  } else {
    size = 3.5 + Math.random() * 2.0;
    vy = 1.7 + Math.random() * 0.8;
    opacity = 0.32 + Math.random() * 0.22;
    swayAmp = 0.55 + Math.random() * 0.4;
  }

  return {
    x: Math.random() * width,
    y: spawnAtTop ? -size * 2 - Math.random() * 24 : Math.random() * height,
    vx: (Math.random() - 0.5) * 0.25,
    vy,
    size,
    baseSize: size,
    opacity,
    baseOpacity: opacity,
    depth,
    swayPhase: Math.random() * Math.PI * 2,
    swaySpeed: 0.012 + Math.random() * 0.018,
    swayAmp,
  };
}

function drawSmoothPilePath(
  ctx: CanvasRenderingContext2D,
  heights: Float32Array,
  canvasWidth: number,
  canvasHeight: number,
) {
  const len = heights.length;
  if (len < 2) return;

  // Light 3-tap blend preserves crisp powdery mounds while removing hard steps
  const smoothY = (idx: number) => {
    const l = Math.max(0, idx - 1);
    const r = Math.min(len - 1, idx + 1);
    const h = heights[l] * 0.15 + heights[idx] * 0.7 + heights[r] * 0.15;
    return canvasHeight - h;
  };

  ctx.beginPath();
  ctx.moveTo(0, smoothY(0));

  for (let i = 0; i < len - 1; i++) {
    const x0 = i * BUCKET_W;
    const y0 = smoothY(i);
    const x1 = Math.min(canvasWidth, (i + 1) * BUCKET_W);
    const y1 = smoothY(i + 1);
    ctx.quadraticCurveTo(x0, y0, (x0 + x1) * 0.5, (y0 + y1) * 0.5);
  }

  ctx.lineTo(canvasWidth, smoothY(len - 1));
  ctx.lineTo(canvasWidth, canvasHeight);
  ctx.lineTo(0, canvasHeight);
  ctx.closePath();
}

export default function ParticlesComponent({
  id,
}: ParticlesComponentProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";
  const isHoliday = useSeasonalTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let animationFrameId = 0;
    let particles: Particle[] = [];
    let pileHeights: Float32Array = new Float32Array(0);
    const mouse = { x: -1000, y: -1000, prevX: -1000 };

    const snowRgb = isDark ? "241, 247, 255" : "92, 122, 156";
    const bokehSprite = isHoliday ? createBokehSprite(snowRgb) : null;

    const initParticles = () => {
      particles = [];
      if (isHoliday) {
        const count = canvas.width < 640 ? 45 : 75;
        for (let i = 0; i < count; i++) {
          particles.push(createSnowflake(canvas.width, canvas.height, false));
        }
        return;
      }

      const count = 7;
      for (let i = 0; i < count; i++) {
        const size = Math.random() * 159.9 + 0.1;
        const opacity = isDark ? 0.15 : 0.16;

        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 3.0,
          vy: (Math.random() - 0.5) * 3.0,
          size,
          baseSize: size,
          opacity,
          baseOpacity: opacity,
          sides: 6,
          angle: Math.random() * Math.PI * 2,
          spinSpeed: (Math.random() - 0.5) * 0.005,
        });
      }
    };

    const drawPolygon = (
      context: CanvasRenderingContext2D,
      x: number,
      y: number,
      radius: number,
      sides: number,
      angle: number = 0,
    ) => {
      context.beginPath();
      for (let i = 0; i < sides; i++) {
        const theta = angle + (Math.PI * 2 * i) / sides;
        context.lineTo(
          x + radius * Math.cos(theta),
          y + radius * Math.sin(theta),
        );
      }
      context.closePath();
      context.fill();
    };

    const depositSnow = (x: number, flakeSize: number) => {
      if (pileHeights.length === 0) return;
      const clampedX = Math.max(0, Math.min(canvas.width, x));
      const maxHeight = getPileMaxHeight(canvas.height);
      const center = Math.max(
        0,
        Math.min(pileHeights.length - 1, Math.round(clampedX / BUCKET_W)),
      );
      const baseAmount = 0.22 * flakeSize;

      for (let offset = -3; offset <= 3; offset++) {
        const idx = center + offset;
        if (idx < 0 || idx >= pileHeights.length) continue;
        const current = pileHeights[idx];
        const headroom = Math.max(0, 1 - current / maxHeight);
        pileHeights[idx] = Math.min(
          maxHeight,
          current + baseAmount * DEPOSIT_KERNEL[offset + 3] * headroom,
        );
      }
    };

    const relaxPile = () => {
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < pileHeights.length - 1; i++) {
          const diff = pileHeights[i] - pileHeights[i + 1];
          if (Math.abs(diff) > REPOSE_THRESHOLD) {
            const transfer =
              (diff - Math.sign(diff) * REPOSE_THRESHOLD) * 0.28;
            pileHeights[i] -= transfer;
            pileHeights[i + 1] += transfer;
          }
        }
      }
    };

    const disturbPile = (
      cx: number,
      radiusPx: number,
      depthPx: number,
      puffCount: number,
    ) => {
      if (pileHeights.length === 0) return;
      const start = Math.max(0, Math.floor((cx - radiusPx) / BUCKET_W));
      const end = Math.min(
        pileHeights.length - 1,
        Math.ceil((cx + radiusPx) / BUCKET_W),
      );

      for (let i = start; i <= end; i++) {
        const bx = i * BUCKET_W;
        const dist = Math.abs(bx - cx);
        if (dist < radiusPx) {
          const factor = Math.cos((dist / radiusPx) * Math.PI * 0.5);
          pileHeights[i] = Math.max(1.5, pileHeights[i] - depthPx * factor);
        }
      }

      if (puffCount > 0 && particles.length < 110) {
        const centerIdx = Math.max(
          0,
          Math.min(pileHeights.length - 1, Math.round(cx / BUCKET_W)),
        );
        const baseY = canvas.height - pileHeights[centerIdx] - 2;
        for (let i = 0; i < puffCount; i++) {
          const flake = createSnowflake(canvas.width, canvas.height, false);
          flake.x = cx + (Math.random() - 0.5) * radiusPx * 0.7;
          flake.y = baseY;
          flake.vx = (Math.random() - 0.5) * 3.2;
          flake.vy = -(1.4 + Math.random() * 2.2);
          flake.depth = 1;
          flake.size = 1.6 + Math.random() * 1.4;
          flake.baseSize = flake.size;
          particles.push(flake);
        }
      }
    };

    const drawSnowPiles = () => {
      if (pileHeights.length < 2) return;
      let peakHeight = 0;
      for (let i = 0; i < pileHeights.length; i++) {
        if (pileHeights[i] > peakHeight) {
          peakHeight = pileHeights[i];
        }
      }

      ctx.save();
      drawSmoothPilePath(ctx, pileHeights, canvas.width, canvas.height);
      const snowGrad = ctx.createLinearGradient(
        0,
        canvas.height - peakHeight,
        0,
        canvas.height,
      );
      if (isDark) {
        snowGrad.addColorStop(0, "#ffffff");
        snowGrad.addColorStop(0.7, "#ffffff");
        snowGrad.addColorStop(1, "#f5f7fa");
        ctx.shadowBlur = 0;
      } else {
        snowGrad.addColorStop(0, "#f4f8fc");
        snowGrad.addColorStop(0.55, "#dce8f5");
        snowGrad.addColorStop(1, "#c4d8ec");
        ctx.shadowColor = "rgba(71, 108, 148, 0.34)";
        ctx.shadowBlur = 7;
        ctx.shadowOffsetY = -2;
      }
      ctx.fillStyle = snowGrad;
      ctx.fill();
      if (!isDark) {
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(100, 142, 184, 0.72)";
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
      ctx.restore();
    };

    const renderHolidayFrame = (stepPhysics: boolean) => {
      if (stepPhysics) {
        relaxPile();
      }

      const mouseDeltaX =
        mouse.prevX > -500 && mouse.x > -500 ? mouse.x - mouse.prevX : 0;
      mouse.prevX = mouse.x;

      if (
        stepPhysics &&
        mouse.x > 0 &&
        mouse.y > canvas.height - getPileMaxHeight(canvas.height) - 26 &&
        Math.abs(mouseDeltaX) > 2
      ) {
        disturbPile(mouse.x, 48, 0.45, Math.abs(mouseDeltaX) > 12 ? 1 : 0);
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (stepPhysics) {
          p.swayPhase = (p.swayPhase ?? 0) + (p.swaySpeed ?? 0.015);
          const swayX = Math.sin(p.swayPhase) * (p.swayAmp ?? 0.35);

          p.x += p.vx + swayX;
          p.y += p.vy;

          if (p.vy < 0.4) {
            p.vy += 0.08;
            p.vx *= 0.96;
          } else {
            p.vx *= 0.985;
          }

          if (p.x < -p.size * 2) p.x = canvas.width + p.size * 2;
          if (p.x > canvas.width + p.size * 2) p.x = -p.size * 2;
        }

        const dx = mouse.x - p.x;
        const dy = mouse.y - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        let drawSize = p.baseSize;
        let drawOpacity = p.baseOpacity;

        if (dist < 240) {
          const ratio = 1 - dist / 240;
          if (stepPhysics && dist > 1) {
            p.vx -= (dx / dist) * ratio * 0.035;
          }
          drawSize = p.baseSize + 1.4 * ratio;
          drawOpacity = Math.min(
            0.95,
            p.baseOpacity + (0.9 - p.baseOpacity) * ratio,
          );
        }

        if (stepPhysics && p.vy > 0 && pileHeights.length > 0) {
          const bucketIdx = Math.max(
            0,
            Math.min(pileHeights.length - 1, Math.round(p.x / BUCKET_W)),
          );
          const surfaceY = canvas.height - pileHeights[bucketIdx];
          if (p.y >= surfaceY) {
            depositSnow(p.x, p.baseSize);
            particles[i] = createSnowflake(canvas.width, canvas.height, true);
            continue;
          }
        }

        const renderOpacity = isDark
          ? drawOpacity
          : Math.min(0.85, drawOpacity * 1.45 + 0.16);

        if (p.depth === 2 && bokehSprite) {
          const diameter = drawSize * 3.2;
          ctx.save();
          ctx.globalAlpha = renderOpacity;
          ctx.drawImage(
            bokehSprite,
            p.x - diameter * 0.5,
            p.y - diameter * 0.5,
            diameter,
            diameter,
          );
          ctx.restore();
        } else {
          ctx.fillStyle = `rgba(${snowRgb}, ${renderOpacity})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, drawSize, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      drawSnowPiles();
    };

    const renderPolygonFrame = (stepPhysics: boolean) => {
      const baseColor = isDark ? "35, 35, 35" : "163, 163, 163";

      particles.forEach((p) => {
        if (stepPhysics) {
          p.x += p.vx;
          p.y += p.vy;

          if (p.angle !== undefined && p.spinSpeed !== undefined) {
            p.angle += p.spinSpeed;
          }

          const buffer = p.size * 2;
          if (p.x < -buffer) p.x = canvas.width + buffer;
          if (p.x > canvas.width + buffer) p.x = -buffer;
          if (p.y < -buffer) p.y = canvas.height + buffer;
          if (p.y > canvas.height + buffer) p.y = -buffer;
        }

        const dx = mouse.x - p.x;
        const dy = mouse.y - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        let drawOpacity = p.baseOpacity;

        if (dist < 200) {
          const force = (200 - dist) / 200;
          if (stepPhysics && dist > 0) {
            p.x -= (dx / dist) * force * 5;
            p.y -= (dy / dist) * force * 5;
          }

          drawOpacity = p.baseOpacity + (0.45 - p.baseOpacity) * force;
        }

        ctx.fillStyle = `rgba(${baseColor}, ${drawOpacity})`;
        if (p.sides && p.angle !== undefined) {
          drawPolygon(ctx, p.x, p.y, p.size, p.sides, p.angle);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    };

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (isHoliday) {
        renderHolidayFrame(!prefersReducedMotion);
      } else {
        renderPolygonFrame(!prefersReducedMotion);
      }

      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    const handleResize = () => {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;

      if (isHoliday) {
        const bucketCount = Math.max(2, Math.ceil(canvas.width / BUCKET_W) + 1);
        const maxHeight = getPileMaxHeight(canvas.height);
        pileHeights = resamplePile(pileHeights, bucketCount, maxHeight);
      }

      initParticles();
      if (prefersReducedMotion) {
        animate();
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const handleMouseLeave = () => {
      mouse.x = -1000;
      mouse.y = -1000;
      mouse.prevX = -1000;
    };

    const handleClick = (e: MouseEvent) => {
      if (prefersReducedMotion) return;
      const clickX = e.clientX;
      const clickY = e.clientY;

      if (isHoliday) {
        particles.forEach((p) => {
          const dx = p.x - clickX;
          const dy = p.y - clickY;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 200 && dist > 0) {
            const pushForce = (200 - dist) / 200;
            p.vx += (dx / dist) * pushForce * 6;
            p.vy += (dy / dist) * pushForce * 4;
          }
        });

        const pileTop = canvas.height - getPileMaxHeight(canvas.height) - 32;
        if (clickY >= pileTop) {
          disturbPile(clickX, 60, 4.5, 6);
        }
      } else {
        if (particles.length >= 25) {
          particles.shift();
        }
        const size = Math.random() * 159.9 + 0.1;
        particles.push({
          x: clickX,
          y: clickY,
          vx: (Math.random() - 0.5) * 3.0,
          vy: (Math.random() - 0.5) * 3.0,
          size,
          baseSize: size,
          opacity: isDark ? 0.15 : 0.16,
          baseOpacity: isDark ? 0.15 : 0.16,
          sides: 6,
          angle: Math.random() * Math.PI * 2,
          spinSpeed: (Math.random() - 0.5) * 0.005,
        });
      }
    };

    const handleSnowLand = (event: Event) => {
      if (!isHoliday || prefersReducedMotion) return;
      const detail = (event as CustomEvent<SnowLandDetail>).detail;
      if (!detail) return;
      depositSnow(detail.x, detail.size);
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("click", handleClick);
    window.addEventListener(SNOW_LAND_EVENT, handleSnowLand);

    handleResize();
    if (!prefersReducedMotion) {
      animate();
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("click", handleClick);
      window.removeEventListener(SNOW_LAND_EVENT, handleSnowLand);
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [isHoliday, isDark]);

  return (
    <canvas
      id={id}
      ref={canvasRef}
      className="pointer-events-none absolute top-0 left-0 -z-10 block h-full w-full"
    />
  );
}
