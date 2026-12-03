import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { useReducedMotion } from 'motion/react';
import { useMotionCapabilities } from './useDesktopMotion.ts';
import {
  DEFAULT_POINTER_SPRING,
  clampValue,
  createSpringState2D,
  stepSpring2D,
} from '../motion/physics.ts';
import type { SpringConfig } from '../motion/physics.ts';

export interface SpringPointerOptions {
  config?: SpringConfig;
  /** CSS variables written onto targetRef: --spring-x, --spring-y in [-1, 1] */
  onUpdate?: (x: number, y: number) => void;
}

/**
 * Attaches normalized [-1, 1] pointer tracking with damped spring physics to an element.
 * Runs exclusively on fine-pointer desktop devices when motion is enabled, with zero React re-renders.
 */
export function useSpringPointer(
  elementRef: RefObject<HTMLElement | null>,
  options: SpringPointerOptions = {}
) {
  const prefersReducedMotion = useReducedMotion();
  const { hasFinePointer, isPageVisible } = useMotionCapabilities();
  const configRef = useRef<SpringConfig>(options.config ?? DEFAULT_POINTER_SPRING);
  const onUpdateRef = useRef(options.onUpdate);
  onUpdateRef.current = options.onUpdate;

  useEffect(() => {
    const el = elementRef.current;
    if (!el || prefersReducedMotion || !hasFinePointer || !isPageVisible) {
      if (el) {
        el.style.setProperty('--spring-x', '0');
        el.style.setProperty('--spring-y', '0');
      }
      return;
    }

    const spring = createSpringState2D(0, 0);
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const moving = stepSpring2D(spring, configRef.current, dt);
      el.style.setProperty('--spring-x', spring.x.toFixed(4));
      el.style.setProperty('--spring-y', spring.y.toFixed(4));
      onUpdateRef.current?.(spring.x, spring.y);

      if (moving) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const ensureRunning = () => {
      if (rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const nx = clampValue(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      const ny = clampValue(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      spring.targetX = nx * configRef.current.maxDisplacement;
      spring.targetY = ny * configRef.current.maxDisplacement;
      ensureRunning();
    };

    const handlePointerLeave = () => {
      spring.targetX = 0;
      spring.targetY = 0;
      ensureRunning();
    };

    el.addEventListener('pointermove', handlePointerMove, { passive: true });
    el.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    return () => {
      el.removeEventListener('pointermove', handlePointerMove);
      el.removeEventListener('pointerleave', handlePointerLeave);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [elementRef, prefersReducedMotion, hasFinePointer, isPageVisible]);
}
