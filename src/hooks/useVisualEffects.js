import { useCallback, useEffect, useState } from 'react';

export const VISUAL_EFFECTS_STORAGE_KEY = 'neural_os_visual_effects_v1';

function readReducedMotionPreference() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function readStoredEffectsPreference() {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(VISUAL_EFFECTS_STORAGE_KEY);
    if (val === 'on' || val === 'off') return val;
    return null;
  } catch {
    return null;
  }
}

export function useVisualEffects() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(readReducedMotionPreference);
  const [storedPreference, setStoredPreference] = useState(readStoredEffectsPreference);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event) => {
      setPrefersReducedMotion(Boolean(event.matches));
    };

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    if (typeof mq.addListener === 'function') {
      mq.addListener(handleChange);
      return () => mq.removeListener(handleChange);
    }
    return undefined;
  }, []);

  const effectsEnabled =
    storedPreference === 'on'
      ? true
      : storedPreference === 'off'
        ? false
        : !prefersReducedMotion;

  const setEffectsEnabled = useCallback((enabled) => {
    const nextValue = enabled ? 'on' : 'off';
    setStoredPreference(nextValue);
    try {
      window.localStorage.setItem(VISUAL_EFFECTS_STORAGE_KEY, nextValue);
    } catch {
      // Ignora errores de almacenamiento restringido
    }
  }, []);

  const toggleEffects = useCallback(() => {
    setEffectsEnabled(!effectsEnabled);
  }, [effectsEnabled, setEffectsEnabled]);

  return {
    effectsEnabled,
    prefersReducedMotion,
    toggleEffects,
    setEffectsEnabled,
  };
}
