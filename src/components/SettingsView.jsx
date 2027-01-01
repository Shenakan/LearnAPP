import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  HardDrive,
  LogIn,
  LogOut,
  Play,
  RefreshCw,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import { formatRelativeTime, validateImportedBackup } from '../lib/storage.js';
import { HudCard, SyncBadge } from './HudPrimitives.jsx';

export function SettingsView({
  user,
  isSupabaseConfigured,
  syncStatus,
  lastSyncedAt,
  syncError,
  updatedAt,
  effectsEnabled = true,
  prefersReducedMotion = false,
  onToggleEffects,
  onReplaySplash,
  hudSoundEnabled = true,
  ambientEnabled = true,
  audioUnlocked = false,
  onToggleHudSound,
  onToggleAmbient,
  onTestIntroSound,
  onOpenAuth,
  onSignOut,
  onSyncNow,
  onExportBackup,
  onImportBackup,
  onResetProgress,
  onNotify,
}) {
  const fileInputRef = useRef(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [busyAction, setBusyAction] = useState(null);

  const handleSyncAction = async (direction) => {
    setBusyAction(direction);
    try {
      const res = await onSyncNow(direction);
      if (res?.ok) {
        if (direction === 'push' || res.direction === 'push' || res.direction === 'push-initial') {
          onNotify('Progreso subido a Supabase', 'cyan');
        } else {
          onNotify('Progreso sincronizado desde la nube', 'cyan');
        }
      } else if (res?.error) {
        onNotify(`Error de sync: ${res.error}`, 'coral');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validated = validateImportedBackup(parsed);
      onImportBackup(validated);
    } catch (err) {
      onNotify(err?.message || 'No se pudo leer el archivo JSON.', 'coral');
    }
  };

  const handleConfirmReset = async () => {
    setBusyAction('reset');
    try {
      await onResetProgress();
      setConfirmReset(false);
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6 animate-hud-fade-up">
      {/* Encabezado */}
      <div>
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#00F0FF]">
          SYSTEM_SYNC // CONFIGURACIÓN &amp; RESPALDO
        </div>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Sincronización y Ajustes
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Card de Sincronización Supabase */}
        <HudCard
          variant={syncStatus === 'cloud' ? 'cyan' : syncStatus === 'offline' ? 'coral' : 'violet'}
          label="CLOUD_BRIDGE // SUPABASE"
          statusTag={isSupabaseConfigured ? 'ENV: OK' : 'ENV: PENDIENTE'}
          innerClassName="p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">Sincronización en la Nube</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Guarda localmente al instante y sincroniza PC + celular con Supabase.
              </p>
            </div>
            <SyncBadge status={syncStatus} />
          </div>

          {/* Estado actual */}
          <div className="hud-chamfer-sm border border-white/10 bg-[#070B12]/75 p-4 space-y-2 font-mono text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">MODO</span>
              <span className={user ? 'text-[#00F0FF] font-semibold' : 'text-[#FFB36B]'}>
                {user ? 'CLOUD + LOCAL' : 'SOLO LOCAL (localStorage)'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">CUENTA</span>
              <span className="truncate text-white max-w-[200px]">
                {user ? user.email : 'Sin sesión iniciada'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">ÚLTIMA SYNC</span>
              <span className="text-slate-200">{formatRelativeTime(lastSyncedAt)}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">ÚLTIMO CAMBIO</span>
              <span className="text-slate-200">
                {updatedAt && Date.parse(updatedAt) > 0
                  ? formatRelativeTime(updatedAt)
                  : 'Sin cambios'}
              </span>
            </div>
          </div>

          {syncError && (
            <div className="hud-chamfer-xs flex items-start gap-2.5 border border-[#FF6B6B]/45 bg-[#FF6B6B]/10 p-3 text-xs text-[#FFB6B6]">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#FF6B6B]" />
              <span>{syncError}</span>
            </div>
          )}

          {!isSupabaseConfigured ? (
            <div className="hud-chamfer-sm border border-[#FF9F43]/35 bg-[#FF9F43]/10 p-4 space-y-2">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#FFC991]">
                <HardDrive className="h-4 w-4" />
                <span>Variables de entorno no configuradas</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                La app funciona sin problemas guardando todo en este dispositivo. Para activar
                la sincronización entre PC y celular:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-xs text-slate-300 font-mono">
                <li>
                  Ejecuta <code className="text-[#9BF8FF]">supabase_setup.sql</code> en Supabase.
                </li>
                <li>
                  Configura <code className="text-[#9BF8FF]">VITE_SUPABASE_URL</code> y{' '}
                  <code className="text-[#9BF8FF]">VITE_SUPABASE_ANON_KEY</code> en{' '}
                  <code className="text-[#9BF8FF]">.env</code> o GitHub Secrets.
                </li>
              </ol>
            </div>
          ) : user ? (
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={busyAction !== null || syncStatus === 'syncing'}
                onClick={() => handleSyncAction('auto')}
                className="hud-chamfer-sm flex w-full min-h-[46px] items-center justify-center gap-2 bg-gradient-to-r from-[#00F0FF]/25 to-[#A855F7]/30 border border-[#00F0FF]/55 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:brightness-125 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 text-[#00F0FF] ${
                    busyAction === 'auto' || syncStatus === 'syncing' ? 'animate-spin' : ''
                  }`}
                />
                <span>Sincronizar ahora</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleSyncAction('push')}
                  className="hud-chamfer-xs flex min-h-[44px] items-center justify-center gap-1.5 border border-[#00F0FF]/30 bg-[#070B12]/80 px-3 py-2 font-mono text-[11px] text-[#9BF8FF] transition hover:bg-[#00F0FF]/10 disabled:opacity-50"
                >
                  <CloudUpload className="h-4 w-4" />
                  <span>Forzar subida</span>
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleSyncAction('pull')}
                  className="hud-chamfer-xs flex min-h-[44px] items-center justify-center gap-1.5 border border-[#A855F7]/35 bg-[#070B12]/80 px-3 py-2 font-mono text-[11px] text-[#E2C6FF] transition hover:bg-[#A855F7]/15 disabled:opacity-50"
                >
                  <CloudDownload className="h-4 w-4" />
                  <span>Forzar descarga</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onSignOut}
                className="hud-chamfer-xs flex w-full min-h-[44px] items-center justify-center gap-2 border border-white/15 bg-white/[0.03] px-4 py-2 font-mono text-xs text-slate-300 transition hover:border-[#FF6B6B]/45 hover:text-[#FFB1B1]"
              >
                <LogOut className="h-4 w-4" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="hud-chamfer-sm flex w-full min-h-[48px] items-center justify-center gap-2 bg-gradient-to-r from-[#A855F7] to-[#7C3AED] px-4 py-3 font-mono text-xs font-bold uppercase tracking-[0.14em] text-white shadow-glow-violet transition hover:brightness-110 active:scale-[0.98]"
            >
              <LogIn className="h-4 w-4" />
              <span>Iniciar sesión / Registrarse</span>
            </button>
          )}
        </HudCard>

        {/* Columna derecha: Respaldo JSON + PWA + Reinicio */}
        <div className="space-y-5">
          {/* Respaldo manual JSON */}
          <HudCard
            variant="cyan"
            label="BACKUP_MODULE // JSON"
            statusTag="OFFLINE SAFE"
            innerClassName="p-5 sm:p-6 space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold text-white">Respaldo Manual</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Exporta todo tu progreso, notas, racha y sesiones a un archivo JSON o importa un
                respaldo previo.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="hud-chamfer-sm flex min-h-[46px] items-center justify-center gap-2 border border-[#00F0FF]/45 bg-[#00F0FF]/10 px-4 py-2.5 font-mono text-xs font-semibold text-[#9BF8FF] transition hover:bg-[#00F0FF]/20 active:scale-[0.98]"
              >
                <Download className="h-4 w-4" />
                <span>Exportar JSON</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="hud-chamfer-sm flex min-h-[46px] items-center justify-center gap-2 border border-[#A855F7]/45 bg-[#A855F7]/15 px-4 py-2.5 font-mono text-xs font-semibold text-[#E2C6FF] transition hover:bg-[#A855F7]/25 active:scale-[0.98]"
              >
                <Upload className="h-4 w-4" />
                <span>Importar JSON</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </HudCard>

          {/* Audio Procedural (Web Audio API) */}
          <HudCard
            variant={hudSoundEnabled || ambientEnabled ? 'violet' : 'neutral'}
            label="AUDIO_ENGINE // SONIDO PROCEDURAL"
            statusTag={audioUnlocked ? 'AUDIO: READY' : 'TOQUE P/ ACTIVAR'}
            innerClassName="p-5 space-y-3.5"
          >
            <div>
              <div className="flex items-center gap-2 text-white font-semibold text-sm">
                <Volume2 className="h-4 w-4 text-[#C084FC]" />
                <span>Síntesis Sci-Fi HUD &amp; Respiración</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Audio generado en tiempo real con Web Audio API (sin archivos externos). El pad
                ambiental inhala y exhala sincronizado con la malla triangular.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onToggleHudSound}
                className={`hud-chamfer-sm flex w-full min-h-[46px] items-center justify-between gap-2 border px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition active:scale-[0.98] ${
                  hudSoundEnabled
                    ? 'border-[#00F0FF]/55 bg-[#00F0FF]/15 text-[#9BF8FF] shadow-[0_0_12px_rgba(0,240,255,0.16)]'
                    : 'border-white/15 bg-[#070B12]/75 text-slate-400 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2">
                  {hudSoundEnabled ? (
                    <Volume2 className="h-4 w-4 shrink-0 text-[#00F0FF]" />
                  ) : (
                    <VolumeX className="h-4 w-4 shrink-0" />
                  )}
                  <span className="text-left">SONIDO HUD (CLICKS / INTRO)</span>
                </span>
                <span className="shrink-0">{hudSoundEnabled ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleAmbient}
                className={`hud-chamfer-sm flex w-full min-h-[46px] items-center justify-between gap-2 border px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition active:scale-[0.98] ${
                  ambientEnabled
                    ? 'border-[#A855F7]/65 bg-[#A855F7]/20 text-[#E8D0FF] shadow-glow-violet'
                    : 'border-white/15 bg-[#070B12]/75 text-slate-400 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Waves className={`h-4 w-4 shrink-0 ${ambientEnabled ? 'text-[#C084FC]' : ''}`} />
                  <span className="text-left">AMBIENTE RESPIRACIÓN</span>
                </span>
                <span className="shrink-0">{ambientEnabled ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            {typeof onTestIntroSound === 'function' && (
              <button
                type="button"
                onClick={() => onTestIntroSound(true)}
                className="hud-chamfer-xs inline-flex min-h-[42px] items-center gap-1.5 border border-[#00F0FF]/35 bg-[#00F0FF]/10 px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[#9BF8FF] transition hover:bg-[#00F0FF]/20 active:scale-95"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Probar sonido de intro</span>
              </button>
            )}
          </HudCard>

          {/* Efectos Visuales (Alive Geometry) */}
          <HudCard
            variant={effectsEnabled ? 'cyan' : 'neutral'}
            label="VISUAL_ENGINE // ALIVE GEOMETRY"
            statusTag={effectsEnabled ? '60FPS ACTIVO' : 'AHORRO BATERÍA'}
            innerClassName="p-5 space-y-3.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-white font-semibold text-sm">
                  <Sparkles className="h-4 w-4 text-[#00F0FF]" />
                  <span>Fondo de ondas y logo vivo</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Malla triangular interactiva estilo BMW Vision Next 100 y logo facetado
                  animado. Se pausa automáticamente cuando la pestaña no está visible.
                </p>
              </div>
            </div>

            {prefersReducedMotion && (
              <p className="font-mono text-[10px] text-[#FFB36B]">
                Preferencia del sistema detectada: movimiento reducido.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onToggleEffects}
                className={`hud-chamfer-sm flex min-h-[46px] flex-1 items-center justify-center gap-2 border px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.1em] transition active:scale-[0.98] ${
                  effectsEnabled
                    ? 'border-[#00F0FF]/60 bg-[#00F0FF]/15 text-[#9BF8FF] shadow-glow-cyan hover:bg-[#00F0FF]/25'
                    : 'border-white/15 bg-[#070B12]/80 text-slate-300 hover:border-[#00F0FF]/35 hover:text-white'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    effectsEnabled
                      ? 'bg-[#00F0FF] shadow-[0_0_8px_#00F0FF]'
                      : 'bg-slate-600'
                  }`}
                />
                <span>EFECTOS VISUALES: {effectsEnabled ? 'ON' : 'OFF'}</span>
              </button>

              {effectsEnabled && typeof onReplaySplash === 'function' && (
                <button
                  type="button"
                  onClick={onReplaySplash}
                  className="hud-chamfer-sm inline-flex min-h-[46px] items-center justify-center gap-1.5 border border-[#A855F7]/45 bg-[#A855F7]/15 px-3.5 py-2 font-mono text-[11px] font-semibold text-[#E2C6FF] transition hover:bg-[#A855F7]/25 active:scale-[0.98]"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Ver intro</span>
                </button>
              )}
            </div>
          </HudCard>

          {/* Instalación PWA */}
          <HudCard
            variant="neutral"
            label="MOBILE_PWA // INSTALACIÓN"
            statusTag="MANIFEST OK"
            innerClassName="p-5 space-y-2.5"
          >
            <div className="flex items-center gap-2 text-white font-semibold text-sm">
              <Smartphone className="h-4 w-4 text-[#00F0FF]" />
              <span>Instalar en la pantalla de inicio</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              <span className="text-slate-200 font-medium">Android (Chrome):</span> menú{' '}
              <span className="font-mono text-[#9BF8FF]">⋮</span> →{' '}
              <em>Agregar a pantalla principal</em>.{' '}
              <span className="text-slate-200 font-medium">iPhone (Safari):</span> botón{' '}
              <span className="font-mono text-[#9BF8FF]">Compartir</span> →{' '}
              <em>Agregar a inicio</em>.
            </p>
          </HudCard>

          {/* Zona de peligro: Reiniciar progreso */}
          <HudCard
            variant="coral"
            label="DANGER_ZONE // REINICIO"
            statusTag="IRREVERSIBLE"
            innerClassName="p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-white font-semibold text-sm">
              <Cloud className="h-4 w-4 text-[#FF6B6B]" />
              <span>Reiniciar todo el progreso</span>
            </div>
            <p className="text-xs text-slate-400">
              Borra todos los ítems tildados, notas, racha y sesiones registradas
              {user ? ' tanto en este dispositivo como en Supabase' : ' en este dispositivo'}.
            </p>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="hud-chamfer-sm flex w-full min-h-[44px] items-center justify-center gap-2 border border-[#FF6B6B]/45 bg-[#FF6B6B]/10 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#FFB1B1] transition hover:bg-[#FF6B6B]/20"
              >
                <Trash2 className="h-4 w-4" />
                <span>Reiniciar progreso</span>
              </button>
            ) : (
              <div className="space-y-2 pt-1">
                <div className="font-mono text-[11px] text-[#FF9E9E] text-center">
                  ¿Seguro? Esta acción no se puede deshacer.
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={busyAction === 'reset'}
                    onClick={handleConfirmReset}
                    className="hud-chamfer-xs min-h-[44px] bg-[#FF6B6B] px-3 py-2 font-mono text-xs font-bold uppercase text-[#070B12] transition hover:brightness-110 disabled:opacity-50"
                  >
                    {busyAction === 'reset' ? 'Borrando...' : 'Sí, reiniciar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="hud-chamfer-xs min-h-[44px] border border-white/20 bg-[#070B12] px-3 py-2 font-mono text-xs uppercase text-slate-300 transition hover:text-white"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </HudCard>
        </div>
      </div>
    </div>
  );
}
