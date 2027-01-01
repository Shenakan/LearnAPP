import { useCallback, useEffect, useRef, useState } from 'react';
import { getSyncedBreathFactor } from '../lib/triangleWavePhysics.js';

export const SOUND_HUD_STORAGE_KEY = 'neural_os_sound_hud_v1';
export const SOUND_AMBIENT_STORAGE_KEY = 'neural_os_sound_ambient_v1';

// Escala pentatónica de Re menor (en armonía con el drone ambiental en D2 / A2 / D3)
const WAVE_PULSE_NOTES = [293.66, 329.63, 440.0, 523.25, 587.33];

function readBooleanPref(key, fallback = true) {
  if (typeof window === 'undefined') return fallback;
  try {
    const val = window.localStorage.getItem(key);
    if (val === 'on') return true;
    if (val === 'off') return false;
    return fallback;
  } catch {
    return fallback;
  }
}

function saveBooleanPref(key, enabled) {
  try {
    window.localStorage.setItem(key, enabled ? 'on' : 'off');
  } catch {
    // Silencioso si el almacenamiento está restringido
  }
}

export function useSoundEngine() {
  const [hudSoundEnabled, setHudSoundEnabledState] = useState(() =>
    readBooleanPref(SOUND_HUD_STORAGE_KEY, true),
  );
  const [ambientEnabled, setAmbientEnabledState] = useState(() =>
    readBooleanPref(SOUND_AMBIENT_STORAGE_KEY, true),
  );
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  const hudEnabledRef = useRef(hudSoundEnabled);
  const ambientEnabledRef = useRef(ambientEnabled);
  const ctxRef = useRef(null);
  const masterGainRef = useRef(null);
  const ambientNodesRef = useRef(null);
  const breathIntervalRef = useRef(null);
  const waveNoteIdxRef = useRef(0);
  const introPlayedOnBootRef = useRef(false);
  const lastMutedSnapshotRef = useRef({ hud: true, ambient: true });

  useEffect(() => {
    hudEnabledRef.current = hudSoundEnabled;
  }, [hudSoundEnabled]);

  useEffect(() => {
    ambientEnabledRef.current = ambientEnabled;
  }, [ambientEnabled]);

  const ensureAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!ctxRef.current) {
      const ctx = new AudioCtx();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-18, ctx.currentTime);
      compressor.knee.setValueAtTime(16, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.005, ctx.currentTime);
      compressor.release.setValueAtTime(0.18, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.72, ctx.currentTime);

      master.connect(compressor);
      compressor.connect(ctx.destination);

      ctxRef.current = ctx;
      masterGainRef.current = master;
    }

    return ctxRef.current;
  }, []);

  const ensureAmbientGraph = useCallback(() => {
    const ctx = ctxRef.current;
    const master = masterGainRef.current;
    if (!ctx || !master) return null;
    if (ambientNodesRef.current) return ambientNodesRef.current;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, ctx.currentTime);
    filter.Q.setValueAtTime(2.4, ctx.currentTime);

    const ambientGain = ctx.createGain();
    ambientGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    // Acorde abierto en Re (D2 + A2 + D3) levemente desafinado para calidez analógica
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(73.42, ctx.currentTime);
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.55, ctx.currentTime);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(110.0, ctx.currentTime);
    osc2.detune.setValueAtTime(3.2, ctx.currentTime);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.28, ctx.currentTime);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(146.83, ctx.currentTime);
    osc3.detune.setValueAtTime(-4.0, ctx.currentTime);
    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.22, ctx.currentTime);

    osc1.connect(g1).connect(filter);
    osc2.connect(g2).connect(filter);
    osc3.connect(g3).connect(filter);
    filter.connect(ambientGain).connect(master);

    osc1.start();
    osc2.start();
    osc3.start();

    ambientNodesRef.current = {
      filter,
      ambientGain,
      oscillators: [osc1, osc2, osc3],
    };
    return ambientNodesRef.current;
  }, []);

  const syncAmbientState = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;

    const shouldPlay =
      ambientEnabledRef.current &&
      ctx.state === 'running' &&
      (typeof document === 'undefined' || document.visibilityState !== 'hidden');

    if (shouldPlay) {
      const graph = ensureAmbientGraph();
      if (!graph) return;

      if (!breathIntervalRef.current) {
        const updateBreath = () => {
          const c = ctxRef.current;
          const g = ambientNodesRef.current;
          if (!c || !g || c.state !== 'running') return;
          if (!ambientEnabledRef.current || document.visibilityState === 'hidden') {
            g.ambientGain.gain.setTargetAtTime(0.0001, c.currentTime, 0.25);
            return;
          }
          // Sincronizado con la misma frecuencia (Math.sin(t * 1.5)) del fondo triangular
          const phase = getSyncedBreathFactor(performance.now() / 1000);
          const cutoff = 190 + phase * 370; // 190Hz (exhalar) -> 560Hz (inhalar)
          const targetGain = 0.014 + phase * 0.024; // muy suave y no invasivo
          g.filter.frequency.setTargetAtTime(cutoff, c.currentTime, 0.14);
          g.ambientGain.gain.setTargetAtTime(targetGain, c.currentTime, 0.22);
        };
        updateBreath();
        breathIntervalRef.current = window.setInterval(updateBreath, 66);
      }
    } else {
      if (breathIntervalRef.current) {
        window.clearInterval(breathIntervalRef.current);
        breathIntervalRef.current = null;
      }
      if (ambientNodesRef.current) {
        ambientNodesRef.current.ambientGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.22);
      }
    }
  }, [ensureAmbientGraph]);

  const unlockAudio = useCallback(() => {
    const ctx = ensureAudioContext();
    if (!ctx) return null;

    const finishUnlock = () => {
      if (ctx.state === 'running') {
        setAudioUnlocked(true);
        syncAmbientState();
      }
    };

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          // Pulso silencioso de 1 muestra para desbloquear audio en iOS Safari
          try {
            const buffer = ctx.createBuffer(1, 1, 22050);
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(ctx.destination);
            source.start(0);
          } catch {
            // Ignora si no se permite el buffer silencioso
          }
          finishUnlock();
        })
        .catch(() => {});
    } else {
      finishUnlock();
    }

    return ctx;
  }, [ensureAudioContext, syncAmbientState]);

  // Desbloquear automáticamente en el primer gesto del usuario (iOS Safari + Chrome)
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleFirstGesture = () => {
      unlockAudio();
      if (ctxRef.current?.state === 'running') {
        window.removeEventListener('pointerdown', handleFirstGesture);
        window.removeEventListener('touchstart', handleFirstGesture);
        window.removeEventListener('keydown', handleFirstGesture);
        window.removeEventListener('click', handleFirstGesture);
      }
    };

    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('touchstart', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
    window.addEventListener('click', handleFirstGesture, { passive: true });

    const handleVisibility = () => {
      syncAmbientState();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('touchstart', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      window.removeEventListener('click', handleFirstGesture);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (breathIntervalRef.current) {
        window.clearInterval(breathIntervalRef.current);
        breathIntervalRef.current = null;
      }
      if (ambientNodesRef.current) {
        for (const osc of ambientNodesRef.current.oscillators) {
          try {
            osc.stop();
          } catch {
            // Ya detenido
          }
        }
        ambientNodesRef.current = null;
      }
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, [syncAmbientState, unlockAudio]);

  // Re-sincronizar drone cuando cambia la preferencia del usuario
  useEffect(() => {
    syncAmbientState();
  }, [ambientEnabled, syncAmbientState]);

  const playSplashIntro = useCallback(
    (force = false) => {
      if (!force && !hudEnabledRef.current) return;
      const ctx = force ? unlockAudio() : ensureAudioContext();
      if (!ctx || !masterGainRef.current) return;

      const scheduleIntro = () => {
        if (ctx.state !== 'running') return;
        const now = ctx.currentTime;
        const master = masterGainRef.current;

        // Sweep futurista suave (1.45s) + filtro ascendente
        const sweepFilter = ctx.createBiquadFilter();
        sweepFilter.type = 'lowpass';
        sweepFilter.frequency.setValueAtTime(260, now);
        sweepFilter.frequency.exponentialRampToValueAtTime(1850, now + 1.15);
        sweepFilter.Q.setValueAtTime(3.2, now);

        const sweepGain = ctx.createGain();
        sweepGain.gain.setValueAtTime(0.0001, now);
        sweepGain.gain.exponentialRampToValueAtTime(0.09, now + 0.35);
        sweepGain.gain.exponentialRampToValueAtTime(0.04, now + 1.15);
        sweepGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.52);

        const baseOsc = ctx.createOscillator();
        baseOsc.type = 'sine';
        baseOsc.frequency.setValueAtTime(110, now);
        baseOsc.frequency.exponentialRampToValueAtTime(293.66, now + 1.15);

        const harmOsc = ctx.createOscillator();
        harmOsc.type = 'triangle';
        harmOsc.frequency.setValueAtTime(165, now);
        harmOsc.frequency.exponentialRampToValueAtTime(440, now + 1.15);

        const harmGain = ctx.createGain();
        harmGain.gain.setValueAtTime(0.32, now);

        baseOsc.connect(sweepFilter);
        harmOsc.connect(harmGain).connect(sweepFilter);
        sweepFilter.connect(sweepGain).connect(master);

        baseOsc.start(now);
        harmOsc.start(now);
        baseOsc.stop(now + 1.55);
        harmOsc.stop(now + 1.55);

        // Chime cristalino cuando aparece SYSTEM READY (~1.12s)
        const chimeStart = now + 1.12;
        [659.25, 987.77].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, chimeStart + idx * 0.06);
          gain.gain.setValueAtTime(0.0001, chimeStart + idx * 0.06);
          gain.gain.exponentialRampToValueAtTime(0.065, chimeStart + idx * 0.06 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, chimeStart + idx * 0.06 + 0.52);
          osc.connect(gain).connect(master);
          osc.start(chimeStart + idx * 0.06);
          osc.stop(chimeStart + idx * 0.06 + 0.55);
        });
      };

      if (ctx.state === 'running') {
        scheduleIntro();
      } else if (force) {
        ctx.resume().then(() => {
          setAudioUnlocked(true);
          syncAmbientState();
          scheduleIntro();
        }).catch(() => {});
      } else if (!introPlayedOnBootRef.current) {
        introPlayedOnBootRef.current = true;
      }
    },
    [ensureAudioContext, syncAmbientState, unlockAudio],
  );

  const playUiClick = useCallback(() => {
    if (!hudEnabledRef.current) return;
    const ctx = unlockAudio();
    if (!ctx || ctx.state !== 'running' || !masterGainRef.current) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.setValueAtTime(1.8, now);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1350, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.042);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    osc.connect(filter).connect(gain).connect(masterGainRef.current);
    osc.start(now);
    osc.stop(now + 0.052);
  }, [unlockAudio]);

  const playCheckTone = useCallback(
    (isBoss = false) => {
      if (!hudEnabledRef.current) return;
      const ctx = unlockAudio();
      if (!ctx || ctx.state !== 'running' || !masterGainRef.current) return;

      const now = ctx.currentTime;
      const notes = isBoss ? [587.33, 880.0, 1174.66] : [587.33, 880.0];
      const spacing = isBoss ? 0.085 : 0.065;
      const duration = isBoss ? 0.34 : 0.22;

      notes.forEach((freq, idx) => {
        const start = now + idx * spacing;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = isBoss ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(isBoss ? 0.075 : 0.06, start + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

        osc.connect(gain).connect(masterGainRef.current);
        osc.start(start);
        osc.stop(start + duration + 0.02);
      });
    },
    [unlockAudio],
  );

  // Pulso espacial suave exclusivamente para clics/toques en el fondo animado
  const playWavePulse = useCallback(() => {
    if (!hudEnabledRef.current && !ambientEnabledRef.current) return;
    const ctx = unlockAudio();
    if (!ctx || ctx.state !== 'running' || !masterGainRef.current) return;

    const now = ctx.currentTime;
    const baseFreq = WAVE_PULSE_NOTES[waveNoteIdxRef.current % WAVE_PULSE_NOTES.length];
    waveNoteIdxRef.current += 1;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(baseFreq * 3.2, now);
    filter.frequency.exponentialRampToValueAtTime(baseFreq * 0.9, now + 0.85);
    filter.Q.setValueAtTime(4.2, now);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.985, now + 0.85);

    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(baseFreq * 1.5, now);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.22, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.052, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);

    osc.connect(filter);
    overtone.connect(overtoneGain).connect(filter);
    filter.connect(gain).connect(masterGainRef.current);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.95);
    overtone.stop(now + 0.95);
  }, [unlockAudio]);

  const setHudSoundEnabled = useCallback(
    (enabled) => {
      hudEnabledRef.current = enabled;
      setHudSoundEnabledState(enabled);
      saveBooleanPref(SOUND_HUD_STORAGE_KEY, enabled);
      if (enabled) {
        unlockAudio();
      }
    },
    [unlockAudio],
  );

  const setAmbientEnabled = useCallback(
    (enabled) => {
      ambientEnabledRef.current = enabled;
      setAmbientEnabledState(enabled);
      saveBooleanPref(SOUND_AMBIENT_STORAGE_KEY, enabled);
      if (enabled) {
        unlockAudio();
      }
      syncAmbientState();
    },
    [syncAmbientState, unlockAudio],
  );

  const toggleHudSound = useCallback(() => {
    setHudSoundEnabled(!hudEnabledRef.current);
  }, [setHudSoundEnabled]);

  const toggleAmbient = useCallback(() => {
    setAmbientEnabled(!ambientEnabledRef.current);
  }, [setAmbientEnabled]);

  const isAnyAudioEnabled = hudSoundEnabled || ambientEnabled;

  const toggleMasterMute = useCallback(() => {
    if (hudEnabledRef.current || ambientEnabledRef.current) {
      lastMutedSnapshotRef.current = {
        hud: hudEnabledRef.current,
        ambient: ambientEnabledRef.current,
      };
      setHudSoundEnabled(false);
      setAmbientEnabled(false);
    } else {
      const restore = lastMutedSnapshotRef.current;
      const nextHud = restore.hud || !restore.ambient ? true : restore.hud;
      setHudSoundEnabled(nextHud);
      setAmbientEnabled(restore.ambient);
    }
  }, [setAmbientEnabled, setHudSoundEnabled]);

  return {
    hudSoundEnabled,
    ambientEnabled,
    audioUnlocked,
    isAnyAudioEnabled,
    toggleHudSound,
    toggleAmbient,
    toggleMasterMute,
    playSplashIntro,
    playUiClick,
    playCheckTone,
    playWavePulse,
    unlockAudio,
  };
}
