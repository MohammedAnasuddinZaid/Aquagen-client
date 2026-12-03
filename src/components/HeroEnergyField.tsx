import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { useMotionCapabilities } from '../hooks/useDesktopMotion.ts';

interface HeroEnergyFieldProps {
  pointerRef: React.RefObject<{ x: number; y: number }>;
}

// Deterministic seeded PRNG to prevent visual instability across renders
function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Typed-array stride: [x, y, baseY, speed, amplitude, phase, size, alpha]
const STRIDE = 8;

export function HeroEnergyField({ pointerRef }: HeroEnergyFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const { isDesktop, hasFinePointer, isPageVisible } = useMotionCapabilities();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particleCount = isDesktop ? 36 : 16;
    const buffer = new Float32Array(particleCount * STRIDE);
    const rand = createSeededRandom(20260401);

    let width = canvas.clientWidth || 1200;
    let height = canvas.clientHeight || 680;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const initParticles = () => {
      for (let i = 0; i < particleCount; i++) {
        const offset = i * STRIDE;
        const baseY = 0.08 + rand() * 0.84;
        buffer[offset + 0] = rand() * width; // x
        buffer[offset + 1] = baseY * height; // y
        buffer[offset + 2] = baseY; // normalized baseY
        buffer[offset + 3] = 18 + rand() * 26; // speed px/sec
        buffer[offset + 4] = 10 + rand() * 22; // streamline wave amplitude
        buffer[offset + 5] = rand() * Math.PI * 2; // phase
        buffer[offset + 6] = 1.2 + rand() * 1.4; // radius
        buffer[offset + 7] = 0.14 + rand() * 0.24; // base alpha
      }
    };

    const resize = () => {
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    initParticles();
    window.addEventListener('resize', resize, { passive: true });

    let isInViewport = true;
    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isInViewport = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.01 }
          )
        : null;
    observer?.observe(canvas);

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (isInViewport && isPageVisible) {
        ctx.clearRect(0, 0, width, height);
        const timeSec = now * 0.001;

        const pointerPxX = (pointerRef.current.x * 0.5 + 0.5) * width;
        const pointerPxY = (pointerRef.current.y * 0.5 + 0.5) * height;

        // Draw restrained streamline guides
        ctx.lineWidth = 1;
        for (let lineIdx = 0; lineIdx < 3; lineIdx++) {
          const laneY = height * (0.22 + lineIdx * 0.28);
          ctx.beginPath();
          for (let sx = 0; sx <= width; sx += 48) {
            const sy =
              laneY + Math.sin(sx * 0.0045 + timeSec * 0.45 + lineIdx * 1.8) * (14 + lineIdx * 4);
            if (sx === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.strokeStyle = 'rgba(29, 78, 216, 0.055)';
          ctx.stroke();
        }

        // Advance and render bounded particles with zero heap allocations
        for (let i = 0; i < particleCount; i++) {
          const offset = i * STRIDE;
          let x = buffer[offset + 0] + buffer[offset + 3] * dt;
          if (x > width + 24) {
            x = -24;
          }
          buffer[offset + 0] = x;

          const baseY = buffer[offset + 2] * height;
          const waveY =
            Math.sin(x * 0.0055 + timeSec * 0.65 + buffer[offset + 5]) * buffer[offset + 4];
          let y = baseY + waveY;

          // Subtle damped pointer deflection on desktop fine pointers
          if (hasFinePointer) {
            const dx = x - pointerPxX;
            const dy = y - pointerPxY;
            const distSq = dx * dx + dy * dy;
            if (distSq < 22_500 && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const influence = (1 - dist / 150) * 14;
              y += (dy / dist) * influence;
            }
          }

          buffer[offset + 1] = y;

          // Fade smoothly at horizontal scene boundaries and keep headline zone quiet
          const edgeFade = Math.min(x / 110, (width - x) / 110, 1);
          const alpha = Math.max(0, edgeFade) * buffer[offset + 7];
          if (alpha <= 0.01) continue;

          const radius = buffer[offset + 6];
          ctx.fillStyle = `rgba(29, 78, 216, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      observer?.disconnect();
    };
  }, [prefersReducedMotion, isDesktop, hasFinePointer, isPageVisible, pointerRef]);

  if (prefersReducedMotion) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
