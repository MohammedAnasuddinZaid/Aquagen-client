import { Activity, Cpu, Droplets } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import type { PillarItem } from '../data/siteContent.ts';
import { useMotionCapabilities } from '../hooks/useDesktopMotion.ts';
import { GlassSpotlightCard } from './GlassSpotlightCard.tsx';

interface PillarCardProps {
  pillar: PillarItem;
  delayIndex: number;
  isActive?: boolean;
  onActivate?: (id: PillarItem['id']) => void;
}

const PILLAR_ICONS = {
  thermal: Droplets,
  power: Cpu,
  ai: Activity,
};

function PillarVectorSchematic({
  id,
  animate,
}: {
  id: PillarItem['id'];
  animate: boolean;
}) {
  if (id === 'thermal') {
    return (
      <svg
        viewBox="0 0 220 44"
        fill="none"
        aria-hidden="true"
        className="mt-5 h-10 w-full text-[#1D4ED8]"
      >
        <path
          d="M4 30 C 48 8, 92 38, 136 16 C 166 2, 192 28, 216 14"
          stroke="rgba(29, 78, 216, 0.16)"
          strokeWidth="1.5"
        />
        <path
          d="M4 30 C 48 8, 92 38, 136 16 C 166 2, 192 28, 216 14"
          stroke="currentColor"
          strokeWidth="1.5"
          className={animate ? 'flow-line-animated' : ''}
          strokeOpacity="0.55"
        />
        <path
          d="M4 18 C 52 38, 108 6, 158 28 C 182 38, 200 22, 216 26"
          stroke="rgba(2, 132, 199, 0.25)"
          strokeWidth="1.1"
        />
      </svg>
    );
  }

  if (id === 'power') {
    return (
      <svg
        viewBox="0 0 220 44"
        fill="none"
        aria-hidden="true"
        className="mt-5 h-10 w-full text-[#1D4ED8]"
      >
        <path
          d="M6 22 H 58 L 74 10 H 144 L 160 22 H 214"
          stroke="rgba(29, 78, 216, 0.18)"
          strokeWidth="1.5"
        />
        <path
          d="M6 22 H 58 L 74 10 H 144 L 160 22 H 214"
          stroke="currentColor"
          strokeWidth="1.6"
          className={animate ? 'flow-line-animated' : ''}
          strokeOpacity="0.65"
        />
        <path d="M58 22 L 74 34 H 144 L 160 22" stroke="rgba(2, 132, 199, 0.25)" strokeWidth="1.1" />
        <circle cx="58" cy="22" r="2.5" fill="currentColor" fillOpacity="0.65" />
        <circle cx="160" cy="22" r="2.5" fill="currentColor" fillOpacity="0.65" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 220 44"
      fill="none"
      aria-hidden="true"
      className="mt-5 h-10 w-full text-[#1D4ED8]"
    >
      <path
        d="M14 28 L 66 12 L 112 28 L 162 10 L 206 24"
        stroke="rgba(29, 78, 216, 0.2)"
        strokeWidth="1.25"
      />
      <path
        d="M14 28 L 66 12 L 112 28 L 162 10 L 206 24"
        stroke="currentColor"
        strokeWidth="1.4"
        className={animate ? 'flow-line-animated' : ''}
        strokeOpacity="0.55"
      />
      <path d="M66 12 L 162 10 M 14 28 L 112 28 L 206 24" stroke="rgba(2, 132, 199, 0.18)" strokeWidth="1" />
      <circle cx="14" cy="28" r="2.5" fill="currentColor" fillOpacity="0.6" />
      <circle cx="66" cy="12" r="2.5" fill="currentColor" fillOpacity="0.75" />
      <circle cx="112" cy="28" r="2.5" fill="currentColor" fillOpacity="0.6" />
      <circle cx="162" cy="10" r="2.5" fill="currentColor" fillOpacity="0.85" />
      <circle cx="206" cy="24" r="2.5" fill="currentColor" fillOpacity="0.6" />
    </svg>
  );
}

export function PillarCard({ pillar, delayIndex, isActive = false, onActivate }: PillarCardProps) {
  const Icon = PILLAR_ICONS[pillar.id];
  const prefersReducedMotion = useReducedMotion();
  const { isPageVisible } = useMotionCapabilities();

  return (
    <GlassSpotlightCard
      tone="frosted-light"
      delayIndex={delayIndex}
      className={`group flex flex-col justify-between p-7 sm:p-8 ${
        isActive ? 'ring-1 ring-[#1D4ED8]/45 border-[#1D4ED8]/50' : ''
      }`}
    >
      <div
        onMouseEnter={() => onActivate?.(pillar.id)}
        onFocusCapture={() => onActivate?.(pillar.id)}
        className="flex h-full flex-col justify-between"
      >
        <div>
          <div className="flex items-center justify-between gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200/80 bg-white/90 text-[#1D4ED8] transition-all duration-200 group-hover:bg-[#0A1930] group-hover:text-white group-hover:border-[#0A1930] group-hover:scale-105">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="font-mono text-xs font-medium tracking-wider text-slate-400 tabular-nums">
              {pillar.index}
            </span>
          </div>

          <h3 className="mt-6 font-display text-lg font-bold tracking-tight text-[#0B1424]">
            {pillar.title}
          </h3>
          <p className="mt-3 text-[15px] leading-[1.65] text-slate-600">{pillar.description}</p>
        </div>

        <PillarVectorSchematic
          id={pillar.id}
          animate={!prefersReducedMotion && isPageVisible}
        />
      </div>
    </GlassSpotlightCard>
  );
}
