import { useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { useMotionCapabilities } from '../hooks/useDesktopMotion.ts';
import { ARCHITECTURAL_EASE, VIEWPORT_ONCE } from '../motion/variants.ts';

interface GlassSpotlightCardProps {
  children: ReactNode;
  tone?: 'light' | 'dark' | 'frosted-light' | 'frosted-dark';
  delayIndex?: number;
  enableTilt?: boolean;
  className?: string;
}

export function GlassSpotlightCard({
  children,
  tone = 'light',
  delayIndex = 0,
  enableTilt = true,
  className = '',
}: GlassSpotlightCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const { hasFinePointer, isDesktop } = useMotionCapabilities();
  const cardRef = useRef<HTMLElement>(null);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 190, damping: 24, mass: 0.9 });
  const rotateY = useSpring(rawRotateY, { stiffness: 190, damping: 24, mass: 0.9 });

  const canTrackPointer = hasFinePointer && !prefersReducedMotion;

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (!canTrackPointer || event.pointerType !== 'mouse') return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    event.currentTarget.style.setProperty('--spot-x', `${x}px`);
    event.currentTarget.style.setProperty('--spot-y', `${y}px`);

    if (enableTilt && isDesktop) {
      const nx = (x / rect.width) * 2 - 1;
      const ny = (y / rect.height) * 2 - 1;
      // Bounded subtle perspective tilt (±1.6deg max)
      rawRotateY.set(nx * 1.6);
      rawRotateX.set(-ny * 1.6);
    }
  };

  const handlePointerLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  const toneClass =
    tone === 'dark'
      ? 'architectural-card-dark border border-white/12 bg-[#0A1930] text-white hover:border-sky-400/40'
      : tone === 'frosted-dark'
        ? 'architectural-card-dark glass-surface-dark text-white hover:border-sky-300/40'
        : tone === 'frosted-light'
          ? 'architectural-card glass-surface-light text-[#0B1424] hover:border-[#1D4ED8]/35'
          : 'architectural-card border border-slate-200 bg-white text-[#0B1424] hover:border-[#1D4ED8]/40';

  const isDarkTone = tone === 'dark' || tone === 'frosted-dark';

  return (
    <motion.article
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        canTrackPointer && enableTilt && isDesktop
          ? {
              rotateX,
              rotateY,
              transformPerspective: 1000,
              transformStyle: 'preserve-3d',
            }
          : undefined
      }
      initial={prefersReducedMotion ? false : { opacity: 0, y: isDesktop ? 18 : 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{
        duration: isDesktop ? 0.48 : 0.36,
        delay: prefersReducedMotion ? 0 : delayIndex * (isDesktop ? 0.07 : 0.04),
        ease: ARCHITECTURAL_EASE,
      }}
      className={`group relative rounded-2xl ${toneClass} ${className}`.trim()}
    >
      {/* Subtle Animated Top Accent Hairline on Fine-Pointer Hover */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-6 top-0 h-[1.5px] origin-left scale-x-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 ${
          isDarkTone
            ? 'bg-gradient-to-r from-sky-400/70 to-transparent'
            : 'bg-gradient-to-r from-[#1D4ED8]/65 to-transparent'
        }`}
      />
      {children}
    </motion.article>
  );
}
