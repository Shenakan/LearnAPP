import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Volume2 } from 'lucide-react';
import { AppLogo } from './AppLogo.jsx';

export function SplashScreen({
  onComplete,
  onStartSound,
  audioUnlocked = false,
  hudSoundEnabled = true,
  isAnyAudioEnabled = true,
}) {
  const [phase, setPhase] = useState('init'); // 'init' | 'ready' | 'await-tap' | 'exit'
  const phaseRef = useRef('init');
  const startingRef = useRef(false);
  const finishedRef = useRef(false);
  const timersRef = useRef([]);
  const onCompleteRef = useRef(onComplete);
  const onStartSoundRef = useRef(onStartSound);
  const audioUnlockedRef = useRef(audioUnlocked);
  const hudSoundEnabledRef = useRef(hudSoundEnabled);
  const isAnyAudioEnabledRef = useRef(isAnyAudioEnabled);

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

  useEffect(() => {
    isAnyAudioEnabledRef.current = isAnyAudioEnabled;
  }, [isAnyAudioEnabled]);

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

  const exitNow = useCallback(
    (delayMs = 0) => {
      if (finishedRef.current) return;
      clearAllTimers();
      if (delayMs > 0) {
        const tExit = window.setTimeout(() => {
          if (finishedRef.current) return;
          phaseRef.current = 'exit';
          setPhase('exit');
          const tDone = window.setTimeout(finish, 480);
          timersRef.current = [tDone];
        }, delayMs);
        timersRef.current = [tExit];
      } else {
        phaseRef.current = 'exit';
        setPhase('exit');
        const tDone = window.setTimeout(finish, 420);
        timersRef.current = [tDone];
      }
    },
    [clearAllTimers, finish],
  );

  // Al tocar/clicar INICIAR SISTEMA o el splash: desbloquea audio iOS/Chrome al instante,
  // dispara el sonido de intro + respiración ambiental y entra suavemente al Dashboard.
  const handleStartAndEnter = useCallback(() => {
    if (finishedRef.current || startingRef.current || phaseRef.current === 'exit') return;
    startingRef.current = true;
    const needsUnlock = isAnyAudioEnabledRef.current && !audioUnlockedRef.current;

    if (needsUnlock && typeof onStartSoundRef.current === 'function') {
      onStartSoundRef.current(true);
      // Breve pausa de 420ms para apreciar el pulso neón mientras suena el intro sweep
      exitNow(420);
      return;
    }

    exitNow(0);
  }, [exitNow]);

  const handleEnterSilent = useCallback(
    (e) => {
      e.stopPropagation();
      exitNow(0);
    },
    [exitNow],
  );

  // Ejecutar secuencia estrictamente una vez al montar (nunca reinicia por cambios de estado)
  useEffect(() => {
    if (typeof onStartSoundRef.current === 'function') {
      onStartSoundRef.current(false);
    }

    const tReady = window.setTimeout(() => {
      if (finishedRef.current || phaseRef.current === 'exit') return;
      phaseRef.current = 'ready';
      setPhase('ready');
    }, 1100);

    const tCheckAutoExit = window.setTimeout(() => {
      if (finishedRef.current || phaseRef.current === 'exit') return;
      // Si el navegador permitió autoplay o el audio está apagado, salimos solos (~2s total).
      // Si el audio está habilitado pero bloqueado (iOS Safari/PWA), esperamos 1 toque en INICIAR SISTEMA
      // para garantizar que el intro y la respiración se escuchen desde el primer instante.
      if (audioUnlockedRef.current || !isAnyAudioEnabledRef.current) {
        phaseRef.current = 'exit';
        setPhase('exit');
        const tDone = window.setTimeout(finish, 480);
        timersRef.current = [tDone];
      } else {
        phaseRef.current = 'await-tap';
        setPhase('await-tap');
      }
    }, 1520);

    timersRef.current = [tReady, tCheckAutoExit];

    const handleKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        handleStartAndEnter();
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      window.removeEventListener('keydown', handleKey);
      clearAllTimers();
    };
  }, [clearAllTimers, finish, handleStartAndEnter]);

  const waitingForTap = phase === 'await-tap';

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleStartAndEnter}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleStartAndEnter();
      }}
      aria-label="Pantalla de inicio NEURAL_OS. Toca para iniciar con audio."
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
              phase === 'ready' || phase === 'await-tap' || phase === 'exit'
                ? 'text-[#00F0FF] drop-shadow-[0_0_10px_rgba(0,240,255,0.7)]'
                : 'text-slate-400'
            }`}
          >
            {phase === 'ready' || phase === 'await-tap' || phase === 'exit'
              ? 'SYSTEM READY'
              : 'INITIALIZING TELEMETRY...'}
          </div>
        </div>

        {/* Botón de inicio de 1 toque (garantiza audio instantáneo en iOS Safari / PWA) */}
        {waitingForTap && (
          <div className="mt-2 flex flex-col items-center gap-3 animate-hud-fade-up">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleStartAndEnter();
              }}
              className="hud-chamfer-sm inline-flex min-h-[50px] items-center justify-center gap-2.5 bg-gradient-to-r from-[#00F0FF]/25 via-[#7C3AED]/70 to-[#A855F7] border border-[#00F0FF]/65 px-7 py-3 font-mono text-xs font-bold uppercase tracking-[0.16em] text-white shadow-glow-cyan transition-all hover:brightness-110 active:scale-95"
            >
              <Play className="h-4 w-4 fill-current text-[#00F0FF]" />
              <span>INICIAR SISTEMA</span>
              <Volume2 className="h-4 w-4 text-[#9BF8FF]" />
            </button>

            <button
              type="button"
              onClick={handleEnterSilent}
              className="min-h-[36px] px-3 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400 underline-offset-4 transition hover:text-slate-200 hover:underline"
            >
              Entrar sin audio
            </button>
          </div>
        )}
      </div>

      {!waitingForTap && (
        <span className="absolute bottom-8 pb-safe font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
          {hudSoundEnabled && !audioUnlocked
            ? 'Toca para iniciar con audio'
            : 'Toca para saltar'}
        </span>
      )}
    </div>
  );
}
