import React, { useState } from 'react';
import {
  BarChart3,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getAllModules, getModuleById } from '../data/curriculum.js';
import { HudCard } from './HudPrimitives.jsx';

const EQUALIZER_CELLS = 10;

export function TimerView({
  timer,
  sessions,
  last7DaysMinutes,
  totalMinutes7d,
  todayMinutes = 0,
  onAddSession,
  onDeleteSession,
}) {
  const [customMinutes, setCustomMinutes] = useState('30');
  const allModules = getAllModules();

  const maxDayMinutes = Math.max(
    45,
    ...last7DaysMinutes.map((d) => d.minutes),
  );
  const avgDailyMinutes = Math.round(totalMinutes7d / 7);

  // Geometría del anillo circular del Timer
  const size = 240;
  const center = size / 2;
  const radius = 96;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (timer.progressPercent / 100) * circumference;

  const isBreak = timer.activePreset.kind === 'break';
  const strokeColor = isBreak ? '#A855F7' : '#00F0FF';

  const handleManualLog = (mins) => {
    const valid = Math.max(1, Math.min(600, Math.round(Number(mins) || 0)));
    if (!valid) return;
    onAddSession({
      durationMinutes: valid,
      moduleId: timer.selectedModuleId,
      label: `Registro manual ${valid}m`,
    });
  };

  return (
    <div className="space-y-6 animate-hud-fade-up">
      {/* Encabezado */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#00F0FF]">
            FOCUS_CORE // REGISTRO DE SESIONES
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Timer Pomodoro &amp; Telemetría 7D
          </h1>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs text-slate-400">
          <span>
            HOY: <span className="font-bold text-[#C084FC]">{todayMinutes} min</span>
          </span>
          <span className="text-slate-600">|</span>
          <span>
            SEMANA: <span className="font-bold text-[#00F0FF]">{totalMinutes7d} min</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Columna izquierda: Timer Pomodoro */}
        <HudCard
          variant={isBreak ? 'violet' : 'cyan'}
          label={isBreak ? 'RECOVERY_MODE // DESCANSO' : 'CHRONO_ENGINE // ENFOQUE'}
          statusTag={timer.isRunning ? 'RUNNING' : timer.justFinished ? 'COMPLETE' : 'STANDBY'}
          className="lg:col-span-7"
          innerClassName="p-5 sm:p-6 space-y-6"
        >
          {/* Selector de presets */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {timer.presets.map((preset) => {
              const active = timer.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => timer.selectPreset(preset.id)}
                  className={`hud-chamfer-xs min-h-[42px] border px-3.5 py-2 font-mono text-xs font-semibold transition-all ${
                    active
                      ? preset.kind === 'break'
                        ? 'border-[#A855F7]/75 bg-[#A855F7]/25 text-white shadow-glow-violet'
                        : 'border-[#00F0FF]/75 bg-[#00F0FF]/20 text-white shadow-glow-cyan'
                      : 'border-white/10 bg-[#070B12]/70 text-slate-400 hover:border-[#00F0FF]/40 hover:text-white'
                  }`}
                >
                  <span>{preset.label}</span>
                  <span className="ml-1.5 hidden sm:inline text-[10px] opacity-75">
                    {preset.title}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Anillo HUD del reloj */}
          <div className="flex flex-col items-center justify-center">
            <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
              <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full">
                <defs>
                  <filter id="timerGlow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <circle
                  cx={center}
                  cy={center}
                  r={radius + 14}
                  fill="none"
                  stroke="rgba(148,163,184,0.18)"
                  strokeWidth="1"
                  strokeDasharray="3 8"
                />
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="11"
                />
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="11"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  transform={`rotate(-90 ${center} ${center})`}
                  filter="url(#timerGlow)"
                  className="transition-all duration-300"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                  {timer.activePreset.title}
                </span>
                <span className="mt-1 font-mono text-5xl font-bold tracking-wider text-white tabular-nums">
                  {timer.formattedTime}
                </span>
                <span
                  className={`mt-2 font-mono text-[10px] uppercase tracking-[0.16em] ${
                    isBreak ? 'text-[#C084FC]' : 'text-[#00F0FF]'
                  }`}
                >
                  {timer.isRunning
                    ? 'SESIÓN EN CURSO'
                    : timer.justFinished
                      ? '¡BLOQUE COMPLETADO!'
                      : 'LISTO PARA INICIAR'}
                </span>
              </div>
            </div>
          </div>

          {/* Selector de módulo + sonido */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <select
              value={timer.selectedModuleId}
              onChange={(e) => timer.setSelectedModuleId(e.target.value)}
              aria-label="Seleccionar módulo de estudio"
              className="hud-chamfer-sm min-h-[44px] flex-1 border border-[#00F0FF]/25 bg-[#070B12]/90 px-3 py-2 font-mono text-base sm:text-xs text-slate-100 focus:border-[#00F0FF]/70 focus:outline-none"
            >
              <option value="general">GENERAL // Estudio libre</option>
              {allModules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.code} — {m.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => timer.setSoundEnabled((v) => !v)}
              className={`hud-chamfer-sm inline-flex min-h-[44px] items-center justify-center gap-2 border px-3.5 font-mono text-xs transition ${
                timer.soundEnabled
                  ? 'border-[#00F0FF]/35 bg-[#00F0FF]/10 text-[#9BF8FF]'
                  : 'border-white/10 bg-[#070B12]/70 text-slate-400'
              }`}
              title="Activar/desactivar sonido al finalizar"
            >
              {timer.soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
              <span>{timer.soundEnabled ? 'AUDIO ON' : 'AUDIO OFF'}</span>
            </button>
          </div>

          {/* Controles principales */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              onClick={timer.toggleStartPause}
              className={`hud-chamfer-sm sm:col-span-2 flex min-h-[50px] items-center justify-center gap-2 px-5 py-3 font-mono text-xs font-bold uppercase tracking-[0.14em] text-white transition-all active:scale-[0.98] ${
                timer.isRunning
                  ? 'border border-[#FF9F43]/70 bg-[#FF9F43]/25 text-[#FFD2A1]'
                  : 'bg-gradient-to-r from-[#A855F7] to-[#7C3AED] shadow-glow-violet hover:brightness-110'
              }`}
            >
              {timer.isRunning ? (
                <>
                  <Pause className="h-4 w-4 fill-current" />
                  <span>Pausar sesión</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>{timer.elapsedSeconds > 0 ? 'Reanudar' : 'Iniciar timer'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={timer.reset}
              className="hud-chamfer-sm flex min-h-[50px] items-center justify-center gap-2 border border-white/15 bg-[#070B12]/80 px-4 py-3 font-mono text-xs uppercase tracking-[0.12em] text-slate-300 transition hover:border-[#00F0FF]/40 hover:text-white active:scale-[0.98]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reiniciar</span>
            </button>
          </div>

          {/* Registrar sesión parcial si ya transcurrió ≥ 1 min */}
          {timer.elapsedSeconds >= 60 && !isBreak && (
            <button
              type="button"
              onClick={timer.logElapsedAndReset}
              className="hud-chamfer-sm flex w-full min-h-[44px] items-center justify-center gap-2 border border-[#00F0FF]/45 bg-[#00F0FF]/10 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#9BF8FF] transition hover:bg-[#00F0FF]/20"
            >
              <Save className="h-4 w-4" />
              <span>
                Finalizar y registrar {Math.floor(timer.elapsedSeconds / 60)} min
              </span>
            </button>
          )}

          {/* Registro rápido manual (sin esperar al timer) */}
          <div className="border-t border-white/10 pt-4 space-y-2.5">
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">
              REGISTRO RÁPIDO MANUAL
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[15, 25, 45, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleManualLog(m)}
                  className="hud-chamfer-xs min-h-[42px] border border-[#00F0FF]/25 bg-[#00F0FF]/10 px-3 py-1.5 font-mono text-xs font-semibold text-[#9BF8FF] transition hover:bg-[#00F0FF]/20 active:scale-95"
                >
                  +{m}m
                </button>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleManualLog(customMinutes);
                }}
                className="flex items-center gap-1.5 ml-auto"
              >
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  className="hud-chamfer-xs h-[42px] w-[72px] border border-white/15 bg-[#070B12] px-2 text-center font-mono text-base sm:text-xs text-white focus:border-[#00F0FF]/60 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  aria-label="Minutos personalizados"
                />
                <button
                  type="submit"
                  className="hud-chamfer-xs inline-flex h-[42px] items-center gap-1 border border-[#A855F7]/50 bg-[#A855F7]/20 px-3 font-mono text-xs font-semibold text-white transition hover:bg-[#A855F7]/30 active:scale-95"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Log</span>
                </button>
              </form>
            </div>
          </div>
        </HudCard>

        {/* Columna derecha: Ecualizador 7 días + Historial */}
        <div className="space-y-5 lg:col-span-5">
          {/* Gráfico de barras estilo ecualizador */}
          <HudCard
            variant="violet"
            label="EQUALIZER_7D // MINUTOS ESTUDIADOS"
            statusTag={`PROM: ${avgDailyMinutes}m/día`}
            innerClassName="p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#00F0FF]" />
                <span className="text-sm font-semibold text-white">Últimos 7 días</span>
              </div>
              <span className="font-mono text-xs text-[#C084FC]">
                TOTAL: {totalMinutes7d}m
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 pt-2">
              {last7DaysMinutes.map((day) => {
                const ratio = day.minutes / maxDayMinutes;
                const litCells =
                  day.minutes === 0
                    ? 0
                    : Math.max(1, Math.min(EQUALIZER_CELLS, Math.round(ratio * EQUALIZER_CELLS)));

                return (
                  <div key={day.key} className="flex flex-col items-center gap-2">
                    <span className="font-mono text-[10px] text-slate-300 h-4">
                      {day.minutes > 0 ? `${day.minutes}` : ''}
                    </span>
                    <div className="flex w-full max-w-[34px] flex-col-reverse gap-[3px]">
                      {Array.from({ length: EQUALIZER_CELLS }).map((_, cellIdx) => {
                        const isLit = cellIdx < litCells;
                        const isPeak = cellIdx >= EQUALIZER_CELLS - 2;
                        const cellColor = isPeak
                          ? 'bg-[#A855F7] shadow-[0_0_7px_rgba(168,85,247,0.75)]'
                          : 'bg-[#00F0FF] shadow-[0_0_7px_rgba(0,240,255,0.6)]';

                        return (
                          <span
                            key={cellIdx}
                            className={`h-2.5 w-full rounded-[1px] transition-all duration-300 ${
                              isLit
                                ? cellColor
                                : 'bg-white/[0.05] border border-white/[0.04]'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <div className="text-center leading-tight">
                      <div
                        className={`font-mono text-[10px] font-bold ${
                          day.isToday ? 'text-[#00F0FF]' : 'text-slate-400'
                        }`}
                      >
                        {day.weekday}
                      </div>
                      <div className="font-mono text-[9px] text-slate-500">
                        {day.shortDate.slice(0, 2)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </HudCard>

          {/* Sesiones recientes */}
          <HudCard
            variant="neutral"
            label="SESSION_LOG // RECIENTES"
            statusTag={`${sessions.length} REG`}
            innerClassName="p-5 space-y-3"
          >
            {sessions.length === 0 ? (
              <p className="py-6 text-center font-mono text-xs text-slate-500">
                Aún no registraste sesiones de estudio.
                <br />
                Inicia el timer o usa el registro rápido.
              </p>
            ) : (
              <ul className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {sessions.slice(0, 12).map((session) => {
                  const mod =
                    session.moduleId && session.moduleId !== 'general'
                      ? getModuleById(session.moduleId)
                      : null;
                  const timeLabel = new Date(session.timestamp).toLocaleString('es-AR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  });

                  return (
                    <li
                      key={session.id}
                      className="hud-chamfer-xs flex items-center justify-between gap-2 border border-white/10 bg-[#070B12]/70 px-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#00F0FF]">
                            {session.durationMinutes} min
                          </span>
                          <span className="truncate font-mono text-[10px] text-[#C084FC]">
                            {mod ? mod.code : 'GENERAL'}
                          </span>
                        </div>
                        <div className="truncate text-[11px] text-slate-400">
                          {session.label || 'Sesión de estudio'} · {timeLabel}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteSession(session.id)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-slate-500 transition hover:bg-[#FF6B6B]/15 hover:text-[#FF6B6B]"
                        title="Eliminar sesión"
                        aria-label="Eliminar sesión"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </HudCard>
        </div>
      </div>
    </div>
  );
}
