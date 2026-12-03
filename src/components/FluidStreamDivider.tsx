import { useReducedMotion } from 'motion/react';
import { useMotionCapabilities } from '../hooks/useDesktopMotion.ts';

interface FluidStreamDividerProps {
  tone?: 'light' | 'dark';
  flip?: boolean;
}

export function FluidStreamDivider({ tone = 'light', flip = false }: FluidStreamDividerProps) {
  const prefersReducedMotion = useReducedMotion();
  const { isPageVisible } = useMotionCapabilities();
  const animate = !prefersReducedMotion && isPageVisible;

  const baseStroke = tone === 'dark' ? 'rgba(125, 211, 252, 0.16)' : 'rgba(29, 78, 216, 0.12)';
  const flowStroke = tone === 'dark' ? 'rgba(56, 189, 248, 0.55)' : 'rgba(29, 78, 216, 0.42)';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative w-full overflow-hidden ${
        tone === 'dark' ? 'bg-[#061021]' : 'bg-white'
      }`}
    >
      <svg
        viewBox="0 0 1440 44"
        fill="none"
        preserveAspectRatio="none"
        className={`block h-8 sm:h-11 w-full ${flip ? '-scale-x-100' : ''}`}
      >
        <path
          d="M0 22 C 320 4, 580 40, 920 20 C 1140 8, 1300 32, 1440 22"
          stroke={baseStroke}
          strokeWidth="1"
        />
        <path
          d="M0 22 C 320 4, 580 40, 920 20 C 1140 8, 1300 32, 1440 22"
          stroke={flowStroke}
          strokeWidth="1.25"
          className={animate ? 'flow-line-animated' : ''}
        />
        <path
          d="M0 30 C 380 14, 720 38, 1080 16 C 1260 6, 1360 28, 1440 26"
          stroke={baseStroke}
          strokeWidth="0.75"
        />
      </svg>
    </div>
  );
}
