import { useCallback, useEffect, useRef, useState } from 'react';
import { getSyncedBreathFactor } from '../lib/triangleWavePhysics.js';

export const SOUND_HUD_STORAGE_KEY = 'neural_os_sound_hud_v1';
export const SOUND_AMBIENT_STORAGE_KEY = 'neural_os_sound_ambient_v1';

// Escala pentatónica de Re menor (en armonía con el drone ambiental D2 / D3 / A3 / D4)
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

// Genera 3s de ruido rosa suave para la capa de "aire" en la respiración electrónica
function createPinkNoiseBuffer(ctx) {
  const sampleRate = ctx.sampleRate || 44100;
  const length = sampleRate * 3;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;

  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
    b6 = white * 0.115926;
  }

  return buffer;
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
  const pendingBootIntroRef = useRef(false);
  const lastIntroAtRef = useRef(0);
  const lastMutedSnapshotRef = useRef({ hud: true, ambient: true });
  const syncAmbientRef = useRef(null);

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

    if (!ctxRef.current || ctxRef.current.state === 'closed') {
      const ctx = new AudioCtx();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(14, ctx.currentTime);
      compressor.ratio.setValueAtTime(3.5, ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, ctx.currentTime);
      compressor.release.setValueAtTime(0.16, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.88, ctx.currentTime);

      master.connect(compressor);
      compressor.connect(ctx.destination);

      // Mantiene audioUnlocked sincronizado ante estados iOS 'interrupted' / 'suspended' / 'running'
      ctx.onstatechange = () => {
        const running = ctx.state === 'running';
        setAudioUnlocked(running);
        if (typeof syncAmbientRef.current === 'function') {
          syncAmbientRef.current(running);
        }
      };

      ctxRef.current = ctx;
      masterGainRef.current = master;
    }

    return ctxRef.current;
  }, []);

  const ensureAmbientGraph = useCallback(() => {
    const ctx = ctxRef.current;
    const master = masterGainRef.current;
    // Solo crear e iniciar osciladores cuando el AudioContext esté realmente 'running'
    if (!ctx || !master || ctx.state !== 'running') return null;
    if (ambientNodesRef.current) return ambientNodesRef.current;

    // 1. Pad armónico cálido audible tanto en parlantes de celular como en auriculares
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, ctx.currentTime);
    filter.Q.setValueAtTime(2.8, ctx.currentTime);

    const ambientGain = ctx.createGain();
    ambientGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    const oscDefs = [
      { type: 'sine', freq: 73.42, detune: 0, gain: 0.26 }, // D2 base cálida
      { type: 'sine', freq: 146.83, detune: 0, gain: 0.46 }, // D3 núcleo audible en iPhone
      { type: 'triangle', freq: 220.0, detune: 4.0, gain: 0.36 }, // A3 quinta resonante
      { type: 'sine', freq: 293.66, detune: -4.0, gain: 0.24 }, // D4 brillo armónico
    ];

    const oscillators = oscDefs.map((def) => {
      const osc = ctx.createOscillator();
      osc.type = def.type;
      osc.frequency.setValueAtTime(def.freq, ctx.currentTime);
      if (def.detune) osc.detune.setValueAtTime(def.detune, ctx.currentTime);
      const g = ctx.createGain();
      g.gain.setValueAtTime(def.gain, ctx.currentTime);
      osc.connect(g).connect(filter);
      osc.start();
      return osc;
    });

    filter.connect(ambientGain).connect(master);

    // 2. Capa sutil de "aire" de respiración (ruido rosa filtrado en sincronía)
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = createPinkNoiseBuffer(ctx);
    noiseSource.loop = true;

    const breathFilter = ctx.createBiquadFilter();
    breathFilter.type = 'bandpass';
    breathFilter.frequency.setValueAtTime(620, ctx.currentTime);
    breathFilter.Q.setValueAtTime(1.8, ctx.currentTime);

    const breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    noiseSource.connect(breathFilter).connect(breathGain).connect(master);
    noiseSource.start();

    ambientNodesRef.current = {
      filter,
      ambientGain,
      breathFilter,
      breathGain,
      oscillators,
      noiseSource,
    };
    return ambientNodesRef.current;
  }, []);

  const applyBreathModulation = useCallback((immediate = false) => {
    const c = ctxRef.current;
    const g = ambientNodesRef.current;
    if (!c || !g || c.state !== 'running') return;

    if (!ambientEnabledRef.current || document.visibilityState === 'hidden') {
      g.ambientGain.gain.setTargetAtTime(0.0001, c.currentTime, 0.16);
      g.breathGain.gain.setTargetAtTime(0.0001, c.currentTime, 0.14);
      return;
    }

    // Misma fase global exacta (Math.sin(t * 1.5)) que TriangleWaveBackground
    const phase = getSyncedBreathFactor(performance.now() / 1000);
    const padCutoff = 260 + phase * 1020; // 260Hz (exhalar) -> 1280Hz (inhalar)
    const padGain = 0.048 + phase * 0.127; // volumen presente y orgánico (0.048 -> 0.175)

    const airPhase = Math.pow(phase, 1.6);
    const airCutoff = 420 + airPhase * 930; // 420Hz -> 1350Hz
    const airGain = 0.005 + airPhase * 0.041; // 0.005 -> 0.046

    const now = c.currentTime;
    if (immediate) {
      g.filter.frequency.setValueAtTime(padCutoff, now);
      g.breathFilter.frequency.setValueAtTime(airCutoff, now);
      g.ambientGain.gain.cancelScheduledValues(now);
      g.breathGain.gain.cancelScheduledValues(now);
      g.ambientGain.gain.setValueAtTime(0.001, now);
      g.breathGain.gain.setValueAtTime(0.001, now);
      g.ambientGain.gain.linearRampToValueAtTime(padGain, now + 0.15);
      g.breathGain.gain.linearRampToValueAtTime(airGain, now + 0.15);
    } else {
      g.filter.frequency.setTargetAtTime(padCutoff, now, 0.045);
      g.ambientGain.gain.setTargetAtTime(padGain, now, 0.045);
      g.breathFilter.frequency.setTargetAtTime(airCutoff, now, 0.045);
      g.breathGain.gain.setTargetAtTime(airGain, now, 0.045);
    }
  }, []);

  const syncAmbientState = useCallback(
    (immediate = false) => {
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
          applyBreathModulation(immediate);
          breathIntervalRef.current = window.setInterval(() => {
            applyBreathModulation(false);
          }, 33); // ~30Hz para seguimiento fino de la respiración visual
        } else if (immediate) {
          applyBreathModulation(true);
        }
      } else {
        if (breathIntervalRef.current) {
          window.clearInterval(breathIntervalRef.current);
          breathIntervalRef.current = null;
        }
        if (ambientNodesRef.current && ctx.state === 'running') {
          ambientNodesRef.current.ambientGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.16);
          ambientNodesRef.current.breathGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.14);
        }
      }
    },
    [applyBreathModulation, ensureAmbientGraph],
  );

  useEffect(() => {
    syncAmbientRef.current = syncAmbientState;
  }, [syncAmbientState]);

  const scheduleIntroSynth = useCallback((ctx) => {
    if (!ctx || !masterGainRef.current || ctx.state !== 'running') return;
    const nowMs = performance.now();
    // Evita doble reproducción cuando touchend + click se disparan en el mismo toque (iOS)
    if (nowMs - lastIntroAtRef.current < 1200) return;
    lastIntroAtRef.current = nowMs;

    const now = ctx.currentTime;
    const master = masterGainRef.current;

    // Sweep futurista con armónicos claros para parlantes de celular y PC (~1.5s)
    const sweepFilter = ctx.createBiquadFilter();
    sweepFilter.type = 'lowpass';
    sweepFilter.frequency.setValueAtTime(300, now);
    sweepFilter.frequency.exponentialRampToValueAtTime(2200, now + 1.12);
    sweepFilter.Q.setValueAtTime(3.0, now);

    const sweepGain = ctx.createGain();
    sweepGain.gain.setValueAtTime(0.0001, now);
    sweepGain.gain.exponentialRampToValueAtTime(0.18, now + 0.32);
    sweepGain.gain.exponentialRampToValueAtTime(0.085, now + 1.12);
    sweepGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.52);

    const baseOsc = ctx.createOscillator();
    baseOsc.type = 'sine';
    baseOsc.frequency.setValueAtTime(146.83, now);
    baseOsc.frequency.exponentialRampToValueAtTime(293.66, now + 1.12);

    const harmOsc = ctx.createOscillator();
    harmOsc.type = 'triangle';
    harmOsc.frequency.setValueAtTime(220.0, now);
    harmOsc.frequency.exponentialRampToValueAtTime(440.0, now + 1.12);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.45, now);

    baseOsc.connect(sweepFilter);
    harmOsc.connect(harmGain).connect(sweepFilter);
    sweepFilter.connect(sweepGain).connect(master);

    baseOsc.start(now);
    harmOsc.start(now);
    baseOsc.stop(now + 1.56);
    harmOsc.stop(now + 1.56);

    // Chime cristalino al aparecer SYSTEM READY (~1.12s)
    const chimeStart = now + 1.12;
    [587.33, 880.0, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, chimeStart + idx * 0.055);
      gain.gain.setValueAtTime(0.0001, chimeStart + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.13 - idx * 0.02, chimeStart + idx * 0.055 + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, chimeStart + idx * 0.055 + 0.56);
      osc.connect(gain).connect(master);
      osc.start(chimeStart + idx * 0.055);
      osc.stop(chimeStart + idx * 0.055 + 0.6);
    });
  }, []);

  const runWithUnlockedAudio = useCallback(
    (callback, allowWhenDisabled = false) => {
      if (!allowWhenDisabled && !hudEnabledRef.current && !ambientEnabledRef.current) return null;
      const ctx = ensureAudioContext();
      if (!ctx) return null;

      const onRunning = () => {
        setAudioUnlocked(true);
        if (ambientEnabledRef.current) {
          syncAmbientState(true);
        }
        if (pendingBootIntroRef.current && hudEnabledRef.current) {
          pendingBootIntroRef.current = false;
          scheduleIntroSynth(ctx);
        }
        if (typeof callback === 'function') {
          callback(ctx);
        }
      };

      if (ctx.state === 'running') {
        onRunning();
        return ctx;
      }

      // Maneja tanto 'suspended' como el estado 'interrupted' de iOS Safari/PWA
      try {
        const silentBuf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // Ignora si no se permite el buffer silencioso
      }

      ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running') {
            onRunning();
          }
        })
        .catch(() => {});

      return ctx;
    },
    [ensureAudioContext, scheduleIntroSynth, syncAmbientState],
  );

  const unlockAudio = useCallback(() => {
    return runWithUnlockedAudio(null, true);
  }, [runWithUnlockedAudio]);

  // Listeners persistentes de desbloqueo/recuperación (incluye touchend para iOS WebKit)
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleGesture = () => {
      if (!hudEnabledRef.current && !ambientEnabledRef.current) return;
      if (!ctxRef.current || ctxRef.current.state !== 'running' || pendingBootIntroRef.current) {
        runWithUnlockedAudio(null, true);
      }
    };

    window.addEventListener('touchend', handleGesture, { passive: true });
    window.addEventListener('click', handleGesture, { passive: true });
    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (ctxRef.current && ctxRef.current.state !== 'running' && (hudEnabledRef.current || ambientEnabledRef.current)) {
          ctxRef.current.resume().then(() => syncAmbientState(true)).catch(() => {});
        } else {
          syncAmbientState(true);
        }
      } else {
        syncAmbientState(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('touchend', handleGesture);
      window.removeEventListener('click', handleGesture);
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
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
        try {
          ambientNodesRef.current.noiseSource.stop();
        } catch {
          // Ya detenido
        }
        ambientNodesRef.current = null;
      }
      if (ctxRef.current) {
        ctxRef.current.onstatechange = null;
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, [runWithUnlockedAudio, syncAmbientState]);

  // Re-sincronizar drone cuando cambia la preferencia del usuario
  useEffect(() => {
    syncAmbientState(ambientEnabled);
  }, [ambientEnabled, syncAmbientState]);

  const playSplashIntro = useCallback(
    (force = false) => {
      if (!force && !hudEnabledRef.current) {
        pendingBootIntroRef.current = false;
        return;
      }

      if (force) {
        pendingBootIntroRef.current = false;
        runWithUnlockedAudio((ctx) => {
          scheduleIntroSynth(ctx);
        }, true);
        return;
      }

      // En carga fría intentamos reproducir directo; si iOS/Chrome lo mantiene bloqueado,
      // dejamos pendingBootIntroRef = true para que el Splash lo dispare al primer toque.
      pendingBootIntroRef.current = true;
      const ctx = ensureAudioContext();
      if (!ctx) return;

      if (ctx.state === 'running') {
        pendingBootIntroRef.current = false;
        setAudioUnlocked(true);
        if (ambientEnabledRef.current) {
          syncAmbientState(true);
        }
        scheduleIntroSynth(ctx);
      } else {
        ctx
          .resume()
          .then(() => {
            if (ctx.state === 'running') {
              pendingBootIntroRef.current = false;
              setAudioUnlocked(true);
              if (ambientEnabledRef.current) {
                syncAmbientState(true);
              }
              scheduleIntroSynth(ctx);
            }
          })
          .catch(() => {});
      }
    },
    [ensureAudioContext, runWithUnlockedAudio, scheduleIntroSynth, syncAmbientState],
  );

  const playUiClick = useCallback(() => {
    if (!hudEnabledRef.current) return;
    runWithUnlockedAudio((ctx) => {
      if (!masterGainRef.current) return;
      const now = ctx.currentTime;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1450, now);
      filter.Q.setValueAtTime(1.8, now);

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1380, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.042);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.085, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

      osc.connect(filter).connect(gain).connect(masterGainRef.current);
      osc.start(now);
      osc.stop(now + 0.052);
    });
  }, [runWithUnlockedAudio]);

  const playCheckTone = useCallback(
    (isBoss = false) => {
      if (!hudEnabledRef.current) return;
      runWithUnlockedAudio((ctx) => {
        if (!masterGainRef.current) return;
        const now = ctx.currentTime;
        const notes = isBoss ? [587.33, 880.0, 1174.66] : [587.33, 880.0];
        const spacing = isBoss ? 0.085 : 0.065;
        const duration = isBoss ? 0.36 : 0.24;

        notes.forEach((freq, idx) => {
          const start = now + idx * spacing;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = isBoss ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, start);

          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.exponentialRampToValueAtTime(isBoss ? 0.115 : 0.095, start + 0.014);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

          osc.connect(gain).connect(masterGainRef.current);
          osc.start(start);
          osc.stop(start + duration + 0.02);
        });
      });
    },
    [runWithUnlockedAudio],
  );

  // Pulso espacial suave exclusivamente para clics/toques en el fondo animado
  const playWavePulse = useCallback(() => {
    if (!hudEnabledRef.current && !ambientEnabledRef.current) return;
    runWithUnlockedAudio((ctx) => {
      if (!masterGainRef.current) return;
      const now = ctx.currentTime;
      const baseFreq = WAVE_PULSE_NOTES[waveNoteIdxRef.current % WAVE_PULSE_NOTES.length];
      waveNoteIdxRef.current += 1;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(baseFreq * 3.4, now);
      filter.frequency.exponentialRampToValueAtTime(baseFreq * 0.95, now + 0.88);
      filter.Q.setValueAtTime(4.0, now);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.985, now + 0.88);

      const overtone = ctx.createOscillator();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(baseFreq * 1.5, now);
      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.28, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.105, now + 0.028);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

      osc.connect(filter);
      overtone.connect(overtoneGain).connect(filter);
      filter.connect(gain).connect(masterGainRef.current);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 0.98);
      overtone.stop(now + 0.98);
    });
  }, [runWithUnlockedAudio]);

  const setHudSoundEnabled = useCallback(
    (enabled) => {
      hudEnabledRef.current = enabled;
      setHudSoundEnabledState(enabled);
      saveBooleanPref(SOUND_HUD_STORAGE_KEY, enabled);
      if (enabled) {
        unlockAudio();
      } else {
        pendingBootIntroRef.current = false;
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
      syncAmbientState(enabled);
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
