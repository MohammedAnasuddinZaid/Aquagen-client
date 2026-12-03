export interface SpringConfig {
  stiffness: number;
  damping: number;
  mass: number;
  maxDisplacement: number;
  maxVelocity: number;
}

export interface SpringState2D {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
}

export const DEFAULT_POINTER_SPRING: SpringConfig = {
  stiffness: 140,
  damping: 22,
  mass: 1,
  maxDisplacement: 1,
  maxVelocity: 12,
};

export const CARD_TILT_SPRING: SpringConfig = {
  stiffness: 190,
  damping: 26,
  mass: 0.9,
  maxDisplacement: 2.2,
  maxVelocity: 24,
};

export function clampValue(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function createSpringState2D(initialX = 0, initialY = 0): SpringState2D {
  return {
    x: initialX,
    y: initialY,
    vx: 0,
    vy: 0,
    targetX: initialX,
    targetY: initialY,
  };
}

/**
 * Advances a 2D damped harmonic spring via semi-implicit Euler integration.
 * Clamps dt, velocity, and displacement to prevent instability across tab switches.
 */
export function stepSpring2D(
  state: SpringState2D,
  config: SpringConfig,
  dtSeconds: number
): boolean {
  const dt = clampValue(dtSeconds, 0.001, 0.05);
  const invMass = 1 / Math.max(0.1, config.mass);

  const fx = -config.stiffness * (state.x - state.targetX) - config.damping * state.vx;
  const fy = -config.stiffness * (state.y - state.targetY) - config.damping * state.vy;

  state.vx = clampValue(state.vx + fx * invMass * dt, -config.maxVelocity, config.maxVelocity);
  state.vy = clampValue(state.vy + fy * invMass * dt, -config.maxVelocity, config.maxVelocity);

  state.x = clampValue(state.x + state.vx * dt, -config.maxDisplacement, config.maxDisplacement);
  state.y = clampValue(state.y + state.vy * dt, -config.maxDisplacement, config.maxDisplacement);

  const isSettled =
    Math.abs(state.x - state.targetX) < 0.0015 &&
    Math.abs(state.y - state.targetY) < 0.0015 &&
    Math.abs(state.vx) < 0.005 &&
    Math.abs(state.vy) < 0.005;

  if (isSettled) {
    state.x = state.targetX;
    state.y = state.targetY;
    state.vx = 0;
    state.vy = 0;
  }

  return !isSettled;
}
