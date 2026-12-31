import { useCallback, useEffect, useRef, useState } from 'react';
import { playHudChime } from '../lib/storage.js';

export const TIMER_PRESETS = [
  { id: 'focus-25', label: '25m', title: 'Pomodoro', minutes: 25, kind: 'study' },
  { id: 'focus-45', label: '45m', title: 'Deep Work', minutes: 45, kind: 'study' },
  { id: 'focus-60', label: '60m', title: 'Sprint', minutes: 60, kind: 'study' },
  { id: 'break-5', label: '5m', title: 'Descanso', minutes: 5, kind: 'break' },
  { id: 'break-15', label: '15m', title: 'Pausa larga', minutes: 15, kind: 'break' },
];

const DEFAULT_TITLE = 'NEURAL_OS // Ruta Ciencia de Datos & IA';

export function usePomodoroTimer({ onSessionComplete } = {}) {
  const [presetId, setPresetId] = useState('focus-25');
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedModuleId, setSelectedModuleId] = useState('mod-1.1');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [justFinished, setJustFinished] = useState(false);

  const endTimeRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);
  const presetIdRef = useRef(presetId);
  const moduleIdRef = useRef(selectedModuleId);
  const onCompleteRef = useRef(onSessionComplete);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    presetIdRef.current = presetId;
  }, [presetId]);

  useEffect(() => {
    moduleIdRef.current = selectedModuleId;
  }, [selectedModuleId]);

  useEffect(() => {
    onCompleteRef.current = onSessionComplete;
  }, [onSessionComplete]);

  const activePreset = TIMER_PRESETS.find((p) => p.id === presetId) || TIMER_PRESETS[0];

  useEffect(() => {
    if (!isRunning) return undefined;

    const tick = () => {
      if (!endTimeRef.current) return;
      const diffSec = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setRemainingSeconds(diffSec);

      if (diffSec <= 0) {
        endTimeRef.current = null;
        setIsRunning(false);
        setJustFinished(true);

        if (soundEnabledRef.current) {
          playHudChime('timer');
        }

        const preset = TIMER_PRESETS.find((p) => p.id === presetIdRef.current) || TIMER_PRESETS[0];
        if (preset.kind === 'study' && typeof onCompleteRef.current === 'function') {
          onCompleteRef.current({
            durationMinutes: preset.minutes,
            moduleId: moduleIdRef.current,
            label: `${preset.title} ${preset.minutes}m`,
          });
        }
      }
    };

    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [isRunning]);

  const selectPreset = useCallback((nextPresetId) => {
    const preset = TIMER_PRESETS.find((p) => p.id === nextPresetId);
    if (!preset) return;
    endTimeRef.current = null;
    setIsRunning(false);
    setJustFinished(false);
    setPresetId(preset.id);
    setTotalSeconds(preset.minutes * 60);
    setRemainingSeconds(preset.minutes * 60);
  }, []);

  const toggleStartPause = useCallback(() => {
    setJustFinished(false);
    if (isRunning) {
      if (endTimeRef.current) {
        const diffSec = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
        setRemainingSeconds(diffSec);
      }
      endTimeRef.current = null;
      setIsRunning(false);
    } else {
      const secs = remainingSeconds > 0 ? remainingSeconds : totalSeconds;
      if (remainingSeconds <= 0) {
        setRemainingSeconds(totalSeconds);
      }
      endTimeRef.current = Date.now() + secs * 1000;
      setIsRunning(true);
    }
  }, [isRunning, remainingSeconds, totalSeconds]);

  const reset = useCallback(() => {
    endTimeRef.current = null;
    setIsRunning(false);
    setJustFinished(false);
    setRemainingSeconds(totalSeconds);
  }, [totalSeconds]);

  const logElapsedAndReset = useCallback(() => {
    const elapsedSeconds = Math.max(0, totalSeconds - remainingSeconds);
    const elapsedMinutes = Math.floor(elapsedSeconds / 60);
    if (elapsedMinutes < 1) return false;

    if (typeof onCompleteRef.current === 'function') {
      onCompleteRef.current({
        durationMinutes: elapsedMinutes,
        moduleId: moduleIdRef.current,
        label: `Sesión parcial (${activePreset.title})`,
      });
    }

    endTimeRef.current = null;
    setIsRunning(false);
    setJustFinished(false);
    setRemainingSeconds(totalSeconds);
    return true;
  }, [activePreset.title, remainingSeconds, totalSeconds]);

  const elapsedSeconds = Math.max(0, totalSeconds - remainingSeconds);
  const progressPercent = totalSeconds > 0 ? Math.min(100, (elapsedSeconds / totalSeconds) * 100) : 0;
  const formattedTime = `${String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:${String(
    remainingSeconds % 60,
  ).padStart(2, '0')}`;

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    if (isRunning) {
      document.title = `${formattedTime} // NEURAL_OS`;
    } else {
      document.title = DEFAULT_TITLE;
    }
    return undefined;
  }, [isRunning, formattedTime]);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.title = DEFAULT_TITLE;
      }
    };
  }, []);

  return {
    presets: TIMER_PRESETS,
    activePreset,
    presetId,
    totalSeconds,
    remainingSeconds,
    elapsedSeconds,
    progressPercent,
    formattedTime,
    isRunning,
    selectedModuleId,
    setSelectedModuleId,
    soundEnabled,
    setSoundEnabled,
    justFinished,
    selectPreset,
    toggleStartPause,
    reset,
    logElapsedAndReset,
  };
}
