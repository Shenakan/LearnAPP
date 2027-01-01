import React from 'react';
import {
  Activity,
  CloudCog,
  Flame,
  Map,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AppLogo } from './AppLogo.jsx';
import { SegmentedBar, SyncBadge } from './HudPrimitives.jsx';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', code: '01', Icon: Activity },
  { id: 'roadmap', label: 'Mapa de Ruta', shortLabel: 'Ruta', code: '02', Icon: Map },
  { id: 'timer', label: 'Timer Pomodoro', shortLabel: 'Timer', code: '03', Icon: Timer },
  { id: 'settings', label: 'Sync / Ajustes', shortLabel: 'Sync', code: '04', Icon: CloudCog },
];

export function DesktopSidebar({
  activeTab,
  onSelectTab,
  globalStats,
  streakMetrics,
  syncStatus,
  user,
  timer,
  effectsEnabled = true,
  isAnyAudioEnabled = true,
  onToggleMasterMute,
  onOpenSync,
}) {
  return (
    <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 md:left-0 z-30 border-r border-[#00F0FF]/20 bg-[#0A111C]/70 backdrop-blur-[8px]">
      {/* Header identidad HUD */}
      <div className="border-b border-[#00F0FF]/15 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="hud-chamfer-sm flex h-11 w-11 items-center justify-center border border-[#00F0FF]/40 bg-[#070B12]/80 shadow-glow-cyan">
            <AppLogo size={36} mode={effectsEnabled ? 'live' : 'static'} />
          </div>
          <div>
            <div className="font-mono text-sm font-bold tracking-[0.14em] text-white">
              NEURAL_OS
            </div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#00F0FF]/80">
              DS &amp; AI // ROADMAP
            </div>
          </div>
        </div>
      </div>

      {/* Mini Telemetría Global */}
      <div className="border-b border-white/5 px-5 py-4 space-y-3">
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em]">
          <span className="text-slate-400">PROGRESO TOTAL</span>
          <span className="text-[#00F0FF] font-semibold">{globalStats.exactPercent}%</span>
        </div>
        <SegmentedBar percent={globalStats.percent} segments={14} color="cyan" height="sm" />

        <div className="flex items-center justify-between pt-1">
          <div className="inline-flex items-center gap-1.5 font-mono text-xs">
            <Flame
              className={`h-4 w-4 ${
                streakMetrics.currentStreak > 0 ? 'text-[#FF9F43]' : 'text-slate-500'
              }`}
            />
            <span className="font-semibold text-white">{streakMetrics.currentStreak}</span>
            <span className="text-[10px] uppercase text-slate-400">
              {streakMetrics.currentStreak === 1 ? 'día racha' : 'días racha'}
            </span>
          </div>
          <span className="font-mono text-[10px] text-[#C084FC]">
            {globalStats.masteredModules}/{globalStats.totalModules} BOSS
          </span>
        </div>
      </div>

      {/* Navegación principal */}
      <nav className="flex-1 space-y-1.5 px-3 py-4">
        <div className="px-2 pb-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">
          PANEL_DE_CONTROL
        </div>
        {NAV_ITEMS.map(({ id, label, code, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`hud-chamfer-sm group relative flex w-full min-h-[46px] items-center justify-between px-3.5 py-2.5 text-left transition-all duration-150 ${
                isActive
                  ? 'border border-[#A855F7]/65 bg-gradient-to-r from-[#A855F7]/25 to-[#00F0FF]/10 text-white shadow-glow-violet'
                  : 'border border-transparent text-slate-300 hover:border-[#00F0FF]/25 hover:bg-white/[0.04] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 transition-colors ${
                    isActive ? 'text-[#00F0FF]' : 'text-slate-400 group-hover:text-[#00F0FF]'
                  }`}
                />
                <span className="text-sm font-medium">{label}</span>
              </span>
              <span
                className={`font-mono text-[10px] ${
                  isActive ? 'text-[#00F0FF]' : 'text-slate-500'
                }`}
              >
                {code}
              </span>
            </button>
          );
        })}

        {/* Mini indicador de timer corriendo */}
        {timer?.isRunning && (
          <button
            type="button"
            onClick={() => onSelectTab('timer')}
            className="mt-4 hud-chamfer-sm flex w-full items-center justify-between border border-[#00F0FF]/40 bg-[#00F0FF]/10 px-3.5 py-2.5 text-left transition hover:bg-[#00F0FF]/15"
          >
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#00F0FF] text-[#00F0FF] animate-hud-pulse" />
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9BF8FF]">
                EN SESIÓN
              </span>
            </div>
            <span className="font-mono text-sm font-bold text-white">{timer.formattedTime}</span>
          </button>
        )}
      </nav>

      {/* Pie de barra lateral: estado de sincronización + audio */}
      <div className="border-t border-white/5 px-4 py-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <SyncBadge status={syncStatus} onClick={onOpenSync} />
          <div className="flex items-center gap-2">
            {typeof onToggleMasterMute === 'function' && (
              <button
                type="button"
                onClick={onToggleMasterMute}
                aria-label={isAnyAudioEnabled ? 'Silenciar audio HUD' : 'Activar audio HUD'}
                title={isAnyAudioEnabled ? 'Silenciar audio' : 'Activar audio'}
                className={`hud-chamfer-xs flex h-8 w-8 items-center justify-center border transition ${
                  isAnyAudioEnabled
                    ? 'border-[#00F0FF]/35 bg-[#00F0FF]/10 text-[#9BF8FF] hover:bg-[#00F0FF]/20'
                    : 'border-white/15 bg-white/[0.03] text-slate-500 hover:text-slate-200'
                }`}
              >
                {isAnyAudioEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
              </button>
            )}
            <span className="font-mono text-[10px] text-slate-500">v1.0</span>
          </div>
        </div>
        <div className="truncate font-mono text-[10px] text-slate-400">
          {user ? user.email : 'Modo offline // localStorage'}
        </div>
      </div>
    </aside>
  );
}

export function MobileTopBar({
  streakMetrics,
  syncStatus,
  timer,
  effectsEnabled = true,
  isAnyAudioEnabled = true,
  onToggleMasterMute,
  onOpenSync,
  onSelectTab,
}) {
  return (
    <header className="md:hidden sticky top-0 z-30 pt-safe border-b border-[#00F0FF]/20 bg-[#0A111C]/75 backdrop-blur-md">
      <div className="flex h-14 items-center justify-between px-3 gap-1.5">
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          className="flex items-center gap-2 min-w-0 shrink"
        >
          <div className="hud-chamfer-xs flex h-8 w-8 shrink-0 items-center justify-center border border-[#00F0FF]/40 bg-[#070B12]/80">
            <AppLogo size={26} mode={effectsEnabled ? 'live' : 'static'} />
          </div>
          <div className="truncate text-left">
            <div className="font-mono text-[11px] font-bold tracking-[0.12em] text-white leading-tight truncate">
              NEURAL_OS
            </div>
            <div className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-[#00F0FF]/80 leading-tight truncate">
              DS &amp; AI
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {timer?.isRunning && (
            <button
              type="button"
              onClick={() => onSelectTab('timer')}
              className="hud-chamfer-xs inline-flex h-8 items-center gap-1 border border-[#00F0FF]/40 bg-[#00F0FF]/10 px-1.5 font-mono text-[10px] font-bold text-[#9BF8FF]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#00F0FF] animate-hud-pulse" />
              {timer.formattedTime}
            </button>
          )}
          <div className="hud-chamfer-xs inline-flex h-8 items-center gap-1 border border-[#FF9F43]/35 bg-[#FF9F43]/10 px-2 font-mono text-[10px] font-semibold text-[#FFC991]">
            <Flame className="h-3 w-3 text-[#FF9F43]" />
            <span>{streakMetrics.currentStreak}d</span>
          </div>
          {typeof onToggleMasterMute === 'function' && (
            <button
              type="button"
              onClick={onToggleMasterMute}
              aria-label={isAnyAudioEnabled ? 'Silenciar audio HUD' : 'Activar audio HUD'}
              className={`hud-chamfer-xs flex h-8 w-8 items-center justify-center border transition active:scale-95 ${
                isAnyAudioEnabled
                  ? 'border-[#00F0FF]/35 bg-[#00F0FF]/10 text-[#9BF8FF]'
                  : 'border-white/15 bg-white/[0.03] text-slate-500'
              }`}
            >
              {isAnyAudioEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          <SyncBadge status={syncStatus} onClick={onOpenSync} compact />
        </div>
      </div>
    </header>
  );
}

export function MobileBottomNav({ activeTab, onSelectTab }) {
  return (
    <nav
      aria-label="Navegación principal"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 pb-safe border-t border-[#00F0FF]/20 bg-[#0A111C]/75 backdrop-blur-md"
    >
      <div className="grid grid-cols-4 gap-1 px-2 py-1.5">
        {NAV_ITEMS.map(({ id, shortLabel, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-sm transition-all active:scale-95 ${
                isActive ? 'text-[#00F0FF]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 h-[2px] w-10 bg-gradient-to-r from-[#00F0FF] to-[#A855F7] shadow-[0_0_8px_#00F0FF]" />
              )}
              <Icon
                className={`h-5 w-5 ${
                  isActive ? 'text-[#00F0FF] drop-shadow-[0_0_6px_rgba(0,240,255,0.6)]' : ''
                }`}
              />
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.06em]">
                {shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
