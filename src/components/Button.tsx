import { useRef } from 'react';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { useMotionCapabilities } from '../hooks/useDesktopMotion.ts';

type ButtonVariant = 'primary' | 'secondary' | 'outline-light';

interface SharedProps {
  variant?: ButtonVariant;
  children: ReactNode;
  className?: string;
}

type ButtonAsButton = SharedProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

type ButtonAsAnchor = SharedProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
  };

export type ButtonProps = ButtonAsButton | ButtonAsAnchor;

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'btn-sheen bg-[#0A1930] text-white hover:bg-[#1D4ED8] shadow-sm shadow-[#0A1930]/12 border border-transparent',
  secondary:
    'bg-white text-[#0B1424] border border-slate-300 hover:border-[#1D4ED8] hover:text-[#1D4ED8] hover:bg-[#F8FAFF]',
  'outline-light':
    'bg-transparent text-white border border-white/30 hover:bg-white/10 hover:border-white/60',
};

const BASE_CLASSES =
  'inline-flex items-center justify-center gap-2 rounded-full px-5 sm:px-6 py-3 text-sm font-semibold tracking-tight transition-colors duration-200 active:scale-[0.985] sm:whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer text-center';

export function Button({ variant = 'primary', children, className = '', ...props }: ButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const { hasFinePointer } = useMotionCapabilities();
  const wrapperRef = useRef<HTMLDivElement>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, { stiffness: 260, damping: 24, mass: 0.6 });
  const springY = useSpring(rawY, { stiffness: 260, damping: 24, mass: 0.6 });

  const isDisabled = 'disabled' in props && Boolean(props.disabled);
  const enableMagnetic =
    variant === 'primary' && hasFinePointer && !prefersReducedMotion && !isDisabled;

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!enableMagnetic || event.pointerType !== 'mouse') return;
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const relX = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    // Bounded magnetic attraction (±4px max) so click target never shifts noticeably
    rawX.set(Math.max(-4, Math.min(4, relX * 4)));
    rawY.set(Math.max(-3, Math.min(3, relY * 3)));
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const combined = `${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${className}`.trim();

  const control =
    'href' in props && props.href !== undefined ? (
      <a className={combined} {...props}>
        {children}
      </a>
    ) : (
      <button className={combined} {...(props as ButtonHTMLAttributes<HTMLButtonElement>)}>
        {children}
      </button>
    );

  return (
    <motion.div
      ref={wrapperRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={enableMagnetic ? { x: springX, y: springY } : undefined}
      className={className.includes('w-full') ? 'inline-block w-full sm:w-auto' : 'inline-block'}
    >
      {control}
    </motion.div>
  );
}
