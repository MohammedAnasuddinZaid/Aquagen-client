import type { Transition, Variants } from 'motion/react';

export const ARCHITECTURAL_EASE = [0.22, 1, 0.36, 1] as const;

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.16,
} as const;

export const REVEAL_TRANSITION: Transition = {
  duration: 0.55,
  ease: ARCHITECTURAL_EASE,
};

export const fadeUpVariant: Variants = {
  hidden: {
    opacity: 0,
    y: 20,
  },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.52,
      delay,
      ease: ARCHITECTURAL_EASE,
    },
  }),
};

export const clipRevealVariant: Variants = {
  hidden: {
    opacity: 0,
    clipPath: 'inset(6% 0% 0% 0% round 16px)',
  },
  visible: {
    opacity: 1,
    clipPath: 'inset(0% 0% 0% 0% round 16px)',
    transition: {
      duration: 0.72,
      ease: ARCHITECTURAL_EASE,
    },
  },
};

export const dividerGrowVariant: Variants = {
  hidden: {
    scaleX: 0,
    opacity: 0.4,
  },
  visible: {
    scaleX: 1,
    opacity: 1,
    transition: {
      duration: 0.65,
      ease: ARCHITECTURAL_EASE,
    },
  },
};
