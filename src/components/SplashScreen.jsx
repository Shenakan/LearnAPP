import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppLogo } from './AppLogo.jsx';

export function SplashScreen({
  onComplete,
  onStartSound,
  audioUnlocked = false,
  hudSoundEnabled = true,
}) {
  const [phase, setPhase] = useState('init'); // 'init' | 'ready' | 'exit'
  const phaseRef = useRef('init');
  const finishedRef = useRef(false);
  const timersRef = useRef([]);
  const onCompleteRef = useRef(onComplete);
  const onStartSoundRef = useRef(onStartSound);
  const audioUnlockedRef = useRef(audioUnlocked);
  const hudSoundEnabledRef = useRef(hudSoundEnabled);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    onStartSoundRef.current = onStartSound;
  }, [onStartSound]);

  useEffect(() => {
    audioUnlockedRef.current = audioUnlocked;
  }, [audioUnlocked]);

  useEffect(() => {
    hudSoundEnabledRef.current = hudSoundEnabled;
  }, [hudSoundEnabled]);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearAllTimers();
    if (typeof onCompleteRef.current === 'function') {
      onCompleteRef.current();
    }
  }, [clearAllTimers]);

  const handleSkip = useCallback(() => {
    if (finishedRef.current || phaseRef.current === 'exit') return;
    if (
      typeof onStartSoundRef.current === 'function' &&
      hudSoundEnabledRef.current &&
      !audioUnlockedRef.current
    ) {
      onStartSoundRef.current(true);
    }
    clearAllTimers();
    phaseRef.current = 'exit';
    setPhase('exit');
    const exitId = window.setTimeout(finish, 260);
    timersRef.current = [exitId];
  }, [clearAllTimers, finish]);

  // Ejecutar la secuencia una sola vez al montar (nunca se reinicia por cambios de phase o re-renders)
  useEffect(() => {
    if (typeof onStartSoundRef.current === 'function') {
      onStartSoundRef.current();
    }

    const tReady = window.setTimeout(() => {
      if (finishedRef.current || phaseRef.current === 'exit') return;
      phaseRef.current = 'ready';
      setPhase('ready');
    }, 1120);

    const tExit = window.setTimeout(() => {
      if (finishedRef.current) return;
      phaseRef.current = 'exit';
      setPhase('exit');
    }, 1580);

    const tDone = window.setTimeout(finish, 2060);

    timersRef.current = [tReady, tExit, tDone];

    const handleKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        handleSkip();
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      window.removeEventListener('keydown', handleKey);
      clearAllTimers();
    };
  }, [clearAllTimers, finish, handleSkip]);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleSkip}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleSkip();
      }}
      aria-label="Pantalla de inicio NEURAL_OS. Toca para saltar."
      className={`fixed inset-0 z-50 flex cursor-pointer select-none flex-col items-center justify-center bg-[#070B12] px-6 transition-all duration-500 ease-out ${
        phase === 'exit' ? 'pointer-events-none scale-105 opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      {/* Grilla y halo radial sutil */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hud-bg-grid opacity-60" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-72 w-72 rounded-full bg-gradient-to-tr from-[#00F0FF]/15 via-[#A855F7]/10 to-transparent blur-3xl"
      />

      <div className="relative z-10 flex flex-col items-center gap-6">
        {/* Logo SVG con trazos progresivos y pulso */}
        <div className="relative">
          <AppLogo size={146} mode="splash" />
        </div>

        {/* Marca y estado de inicialización */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="font-mono text-2xl font-bold tracking-[0.26em] text-white drop-shadow-[0_0_16px_rgba(0,240,255,0.45)]">
            NEURAL_OS
          </div>

          <div className="h-[2px] w-48 overflow-hidden bg-white/10">
            <div className="hud-splash-bar h-full w-full bg-gradient-to-r from-[#00F0FF] via-[#60A5FA] to-[#A855F7] shadow-[0_0_12px_rgba(0,240,255,0.75)]" />
          </div>

          <div
            className={`font-mono text-[11px] font-semibold uppercase tracking-[0.22em] transition-colors duration-300 ${
              phase === 'ready' || phase === 'exit'
                ? 'text-[#00F0FF] drop-shadow-[0_0_10px_rgba(0,240,255,0.7)]'
                : 'text-slate-400'
            }`}
          >
            {phase === 'ready' || phase === 'exit'
              ? 'SYSTEM READY'
              : 'INITIALIZING TELEMETRY...'}
          </div>
        </div>
      </div>

      <span className="absolute bottom-8 pb-safe font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
        {hudSoundEnabled && !audioUnlocked
          ? 'Toca para activar audio y entrar'
          : 'Toca para saltar'}
      </span>
    </div>
  );
}
