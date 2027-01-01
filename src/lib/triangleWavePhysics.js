export const MAX_ACTIVE_WAVES = 4;

export const BREATH_FREQ = 1.5; // ~4.19s por ciclo de respiración
export const BREATH_MIN_OPEN = 0.05; // 5% de apertura en reposo
export const BREATH_MAX_OPEN = 0.12; // 12% de apertura en reposo

// Sistema resorte-amortiguador subamortiguado: leve rebote mecánico y retorno en ~1.2–1.8s
export const SPRING_K = 52.0;
export const SPRING_DAMPING = 6.3;

export const MAX_APERTURE = 0.62;

export const WAVE_CONFIG = {
  move: {
    speed: 260,
    bandWidth: 85,
    maxAge: 1.5,
    decay: 1.45,
    strength: 0.42,
    openBoost: 0.24,
    impulse: 1.1,
  },
  pulse: {
    speed: 360,
    bandWidth: 108,
    maxAge: 2.5,
    decay: 0.95,
    strength: 1.0,
    openBoost: 0.46,
    impulse: 3.1,
  },
};

export function getSyncedBreathFactor(elapsedSec) {
  return 0.5 + 0.5 * Math.sin(elapsedSec * BREATH_FREQ);
}

export function computeBreathingOpen(elapsedSec, distFromCenter = 0) {
  const wave = 0.5 + 0.5 * Math.sin(elapsedSec * BREATH_FREQ - distFromCenter * 0.0045);
  return BREATH_MIN_OPEN + wave * (BREATH_MAX_OPEN - BREATH_MIN_OPEN);
}

export function stepSpringDamper(open, vel, targetOpen, dt) {
  const clampedDt = Math.min(0.033, Math.max(0.0001, dt));
  const accel = (targetOpen - open) * SPRING_K - vel * SPRING_DAMPING;
  let nextVel = vel + accel * clampedDt;
  let nextOpen = open + nextVel * clampedDt;

  if (nextOpen < 0) {
    nextOpen = 0;
    if (nextVel < 0) nextVel = -nextVel * 0.25;
  } else if (nextOpen > MAX_APERTURE) {
    nextOpen = MAX_APERTURE;
    if (nextVel > 0) nextVel = -nextVel * 0.2;
  }

  return { open: nextOpen, vel: nextVel };
}

export function pushWaveCapped(waves, wave, maxWaves = MAX_ACTIVE_WAVES) {
  waves.push(wave);
  while (waves.length > maxWaves) {
    waves.shift();
  }
  return waves;
}
