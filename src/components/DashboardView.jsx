import React from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Flame,
  Play,
  ShieldCheck,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  CURRICULUM_BLOCKS,
  findNextPendingItem,
  getBlockStats,
  getGlobalStats,
} from '../data/curriculum.js';
import { CodeText, HudCard, RadialGauge, SegmentedBar } from './HudPrimitives.jsx';

export function DashboardView({
  completedItems,
  streakMetrics,
  totalMinutes7d,
  totalMinutesAll,
  todayMinutes = 0,
  todayCompletedCount = 0,
  onContinue,
  onOpenBlock,
  onOpenTimer,
}) {
  const globalStats = getGlobalStats(completedItems);
  const nextPending = findNextPendingItem(completedItems);

  return (
    <div className="space-y-6 animate-hud-fade-up">
      {/* Encabezado de sección */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#00F0FF]">
            TELEMETRY_DECK // INICIO
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Panel de Control — Ciencia de Datos e IA
          </h1>
        </div>
        <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
          STATUS:{' '}
          <span className={globalStats.percent === 100 ? 'text-[#00F0FF]' : 'text-[#C084FC]'}>
            {globalStats.percent === 100 ? 'MISSION_COMPLETE' : 'ACTIVE_TRAINING'}
          </span>
        </div>
      </div>

      {/* Grilla principal: Anillo Radial + Racha */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Progreso Global + Botón Continuar donde dejé */}
        <HudCard
          variant="cyan"
          label="CORE_TELEMETRY // PROGRESO GLOBAL"
          statusTag={`MODS: ${globalStats.masteredModules}/${globalStats.totalModules}`}
          className="lg:col-span-7"
          innerClassName="p-5 sm:p-6 flex flex-col justify-between gap-6"
        >
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="shrink-0">
              <RadialGauge
                percent={globalStats.percent}
                exactPercent={globalStats.exactPercent}
                completed={globalStats.completed}
                total={globalStats.total}
                masteredModules={globalStats.masteredModules}
                totalModules={globalStats.totalModules}
                size={212}
              />
            </div>

            <div className="w-full space-y-4">
              {/* Mini estadísticas */}
              <div className="grid grid-cols-2 gap-3">
                <div className="hud-chamfer-sm border border-[#00F0FF]/20 bg-[#070B12]/70 p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">
                    <Clock className="h-3.5 w-3.5 text-[#00F0FF]" />
                    <span>7 DÍAS</span>
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold text-white">
                    {totalMinutes7d}
                    <span className="ml-1 text-xs font-normal text-slate-400">min</span>
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-[#00F0FF]/80">
                    HOY: {todayMinutes}m
                  </div>
                </div>
                <div className="hud-chamfer-sm border border-[#A855F7]/25 bg-[#070B12]/70 p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">
                    <Trophy className="h-3.5 w-3.5 text-[#C084FC]" />
                    <span>DOMINADOS</span>
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold text-white">
                    {globalStats.masteredModules}
                    <span className="ml-1 text-xs font-normal text-slate-400">
                      / {globalStats.totalModules}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-[#C084FC]/90">
                    HOY: +{todayCompletedCount} ítem{todayCompletedCount === 1 ? '' : 's'}
                  </div>
                </div>
              </div>

              {/* Bloque "Continuar donde dejé" */}
              {nextPending ? (
                <div className="hud-chamfer-sm border border-[#A855F7]/35 bg-gradient-to-br from-[#A855F7]/15 via-[#0F1726] to-[#00F0FF]/10 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C084FC]">
                      {nextPending.isBoss ? 'BOSS_CHECK PENDIENTE' : 'SIGUIENTE OBJETIVO'}
                    </span>
                    <span className="font-mono text-[10px] text-[#00F0FF]">
                      {nextPending.moduleCode}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-200 line-clamp-3">
                    <CodeText text={nextPending.itemText} />
                  </p>
                  <button
                    type="button"
                    onClick={() => onContinue(nextPending)}
                    className="hud-chamfer-sm flex w-full min-h-[46px] items-center justify-center gap-2 bg-gradient-to-r from-[#A855F7] to-[#7C3AED] px-4 py-2.5 text-sm font-semibold text-white shadow-glow-violet transition-all hover:brightness-110 active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Continuar donde dejé</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="hud-chamfer-sm border border-[#00F0FF]/45 bg-[#00F0FF]/10 p-4 text-center space-y-2">
                  <CheckCircle2 className="mx-auto h-7 w-7 text-[#00F0FF]" />
                  <div className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#00F0FF]">
                    ¡HOJA DE RUTA 100% DOMINADA!
                  </div>
                  <p className="text-xs text-slate-300">
                    Completaste todos los módulos y criterios de pase.
                  </p>
                </div>
              )}
            </div>
          </div>
        </HudCard>

        {/* Racha de estudio (Streak) + Días activos */}
        <HudCard
          variant="coral"
          label="STREAK_CORE // CONSTANCIA"
          statusTag={streakMetrics.isActiveToday ? 'HOY: ACTIVO' : 'HOY: PENDIENTE'}
          className="lg:col-span-5"
          innerClassName="p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-5xl font-bold tracking-tight text-white drop-shadow-[0_0_16px_rgba(255,159,67,0.4)]">
                  {streakMetrics.currentStreak}
                </span>
                <span className="font-mono text-sm uppercase tracking-[0.12em] text-[#FFB36B]">
                  {streakMetrics.currentStreak === 1 ? 'DÍA' : 'DÍAS'}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-slate-300">
                {streakMetrics.isActiveToday
                  ? '¡Racha asegurada hoy! Sigue sumando puntos.'
                  : 'Completa 1 ítem o registra una sesión hoy para mantener la racha.'}
              </p>
            </div>
            <div
              className={`hud-chamfer-sm flex h-14 w-14 shrink-0 items-center justify-center border ${
                streakMetrics.isActiveToday
                  ? 'border-[#FF9F43]/60 bg-[#FF9F43]/20 shadow-[0_0_24px_rgba(255,159,67,0.35)]'
                  : 'border-[#FF6B6B]/30 bg-[#FF6B6B]/10'
              }`}
            >
              <Flame
                className={`h-8 w-8 ${
                  streakMetrics.isActiveToday ? 'text-[#FF9F43]' : 'text-[#FF6B6B]/70'
                }`}
              />
            </div>
          </div>

          {/* Matriz de últimos 7 días */}
          <div>
            <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
              <span>ÚLTIMOS 7 DÍAS</span>
              <span>
                {streakMetrics.last7DaysActivity.filter((d) => d.active).length}/7 ACTIVOS
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {streakMetrics.last7DaysActivity.map((day) => (
                <div
                  key={day.key}
                  className={`hud-chamfer-xs flex flex-col items-center justify-center gap-1 border py-2.5 transition-all ${
                    day.active
                      ? 'border-[#FF9F43]/65 bg-gradient-to-b from-[#FF9F43]/30 to-[#FF6B6B]/20 text-white shadow-[0_0_12px_rgba(255,159,67,0.22)]'
                      : day.isToday
                        ? 'border-[#00F0FF]/45 bg-[#00F0FF]/10 text-slate-200'
                        : 'border-white/10 bg-[#070B12]/60 text-slate-500'
                  }`}
                >
                  <span className="font-mono text-[10px] font-semibold">{day.weekday}</span>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      day.active
                        ? 'bg-[#FF9F43] shadow-[0_0_8px_#FF9F43]'
                        : day.isToday
                          ? 'bg-[#00F0FF]/50'
                          : 'bg-slate-700'
                    }`}
                  />
                  <span className="font-mono text-[9px] opacity-75">{day.shortDate.slice(0, 2)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Contadores extra + acceso rápido a Timer */}
          <div className="grid grid-cols-3 gap-2.5 border-t border-white/5 pt-4">
            <div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-400">
                MEJOR RACHA
              </div>
              <div className="mt-0.5 font-mono text-base font-bold text-[#FFB36B]">
                {streakMetrics.longestStreak}d
              </div>
            </div>
            <div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-400">
                DÍAS ACTIVOS
              </div>
              <div className="mt-0.5 flex items-center gap-1 font-mono text-base font-bold text-white">
                <CalendarDays className="h-3.5 w-3.5 text-[#00F0FF]" />
                {streakMetrics.totalActiveDays}
              </div>
            </div>
            <div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-400">
                TOTAL HORAS
              </div>
              <div className="mt-0.5 font-mono text-base font-bold text-[#C084FC]">
                {(totalMinutesAll / 60).toFixed(1)}h
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenTimer}
            className="hud-chamfer-sm flex w-full min-h-[44px] items-center justify-center gap-2 border border-[#FF9F43]/40 bg-[#FF9F43]/10 px-3 py-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FFC991] transition hover:bg-[#FF9F43]/20 active:scale-[0.98]"
          >
            <Zap className="h-4 w-4 text-[#FF9F43]" />
            <span>Iniciar bloque de estudio</span>
          </button>
        </HudCard>
      </div>

      {/* Resumen por Bloque (3 columnas en desktop) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-[#00F0FF]" />
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-slate-200">
              SECTORES // RESUMEN POR BLOQUE
            </h2>
          </div>
          <span className="font-mono text-[10px] text-slate-400">
            TOCA UN BLOQUE PARA ABRIR
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CURRICULUM_BLOCKS.map((block) => {
            const stats = getBlockStats(block, completedItems);
            const accentColor =
              block.accent === 'violet'
                ? 'violet'
                : block.accent === 'coral'
                  ? 'coral'
                  : 'cyan';
            const textAccent =
              accentColor === 'violet'
                ? 'text-[#C084FC]'
                : accentColor === 'coral'
                  ? 'text-[#FF8787]'
                  : 'text-[#00F0FF]';

            return (
              <HudCard
                key={block.id}
                variant={accentColor}
                label={block.code}
                statusTag={block.subtitle}
                onClick={() => onOpenBlock(block.id)}
                innerClassName="p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <h3 className="text-base font-bold leading-snug text-white">
                    {block.title}
                  </h3>
                  <div className="mt-2 flex items-baseline justify-between font-mono">
                    <span className={`text-2xl font-bold ${textAccent}`}>{stats.percent}%</span>
                    <span className="text-xs text-slate-400">
                      {stats.completed}/{stats.total} ítems
                    </span>
                  </div>
                </div>

                <SegmentedBar
                  percent={stats.percent}
                  segments={16}
                  color={accentColor}
                  height="md"
                />

                <div className="flex items-center justify-between pt-1 border-t border-white/5 font-mono text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-slate-300">
                    <ShieldCheck className={`h-3.5 w-3.5 ${textAccent}`} />
                    {stats.masteredModules}/{stats.totalModules} módulos dominados
                  </span>
                  <ArrowRight className={`h-4 w-4 ${textAccent}`} />
                </div>
              </HudCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}
