import React, { useCallback, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info, Sparkles, AlertTriangle } from 'lucide-react';
import { getGlobalStats } from './data/curriculum.js';
import { useStudyProgress } from './hooks/useStudyProgress.js';
import { usePomodoroTimer } from './hooks/usePomodoroTimer.js';
import { useVisualEffects } from './hooks/useVisualEffects.js';
import { useSoundEngine } from './hooks/useSoundEngine.js';
import { DesktopSidebar, MobileBottomNav, MobileTopBar } from './components/Navigation.jsx';
import { DashboardView } from './components/DashboardView.jsx';
import { RoadmapView } from './components/RoadmapView.jsx';
import { TimerView } from './components/TimerView.jsx';
import { SettingsView } from './components/SettingsView.jsx';
import { AuthModal } from './components/AuthModal.jsx';
import { SplashScreen } from './components/SplashScreen.jsx';
import { TriangleWaveBackground } from './components/TriangleWaveBackground.jsx';

export default function App() {
  const { effectsEnabled, prefersReducedMotion, toggleEffects } = useVisualEffects();
  const sound = useSoundEngine();
  const [showSplash, setShowSplash] = useState(() => effectsEnabled);
  const [hasEntered, setHasEntered] = useState(() => !effectsEnabled);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedBlockId, setSelectedBlockId] = useState('block-01');
  const [focusTarget, setFocusTarget] = useState(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, variant = 'cyan') => {
    setToast({ id: Date.now(), message, variant });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  const progress = useStudyProgress({ onNotify: showToast });

  const timer = usePomodoroTimer({
    onSessionComplete: (sessionData) => {
      progress.addSession(sessionData);
    },
  });

  const globalStats = useMemo(
    () => getGlobalStats(progress.completedItems),
    [progress.completedItems],
  );

  const handleToggleItem = useCallback(
    (itemId, isBoss = false) => {
      const completedNow = progress.toggleItem(itemId);
      if (completedNow) {
        if (isBoss) {
          sound.playCheckTone(true);
          showToast('¡Criterio de pase completado! Módulo 100% DOMINADO', 'violet');
        } else {
          sound.playCheckTone(false);
        }
      } else {
        sound.playUiClick();
      }
      return completedNow;
    },
    [progress, showToast, sound],
  );

  const handleContinue = useCallback((nextPending) => {
    sound.playUiClick();
    setSelectedBlockId(nextPending.blockId);
    setFocusTarget({
      blockId: nextPending.blockId,
      moduleId: nextPending.moduleId,
      itemId: nextPending.itemId,
      ts: Date.now(),
    });
    setActiveTab('roadmap');
  }, [sound]);

  const handleOpenBlock = useCallback((blockId) => {
    sound.playUiClick();
    setSelectedBlockId(blockId);
    setFocusTarget(null);
    setActiveTab('roadmap');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [sound]);

  const handleOpenSync = useCallback(() => {
    sound.playUiClick();
    setActiveTab('settings');
    if (progress.isSupabaseConfigured && !progress.user) {
      setIsAuthModalOpen(true);
    }
  }, [progress.isSupabaseConfigured, progress.user, sound]);

  const handleSelectTab = useCallback((tab) => {
    sound.playUiClick();
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [sound]);

  const clearFocusTarget = useCallback(() => {
    setFocusTarget(null);
  }, []);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
    setHasEntered(true);
  }, []);

  const handleReplaySplash = useCallback(() => {
    setShowSplash(true);
  }, []);

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden text-slate-100">
      {/* Fondo vivo estilo BMW Vision Next 100 ("mar de triángulos") */}
      <TriangleWaveBackground
        enabled={effectsEnabled}
        onBackgroundPulse={sound.playWavePulse}
      />

      {/* Capas fijas de fondo técnico HUD */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-0 hud-bg-grid transition-opacity duration-500 ${
          effectsEnabled ? 'opacity-35' : 'opacity-80'
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-0 hud-bg-rings transition-opacity duration-500 ${
          effectsEnabled ? 'opacity-45' : 'opacity-90'
        }`}
      />

      {/* Sidebar Desktop (>= 768px) */}
      <DesktopSidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        globalStats={globalStats}
        streakMetrics={progress.streakMetrics}
        syncStatus={progress.syncStatus}
        user={progress.user}
        timer={timer}
        effectsEnabled={effectsEnabled}
        isAnyAudioEnabled={sound.isAnyAudioEnabled}
        onToggleMasterMute={sound.toggleMasterMute}
        onOpenSync={handleOpenSync}
      />

      {/* Top Bar Mobile (< 768px) */}
      <MobileTopBar
        streakMetrics={progress.streakMetrics}
        syncStatus={progress.syncStatus}
        timer={timer}
        effectsEnabled={effectsEnabled}
        isAnyAudioEnabled={sound.isAnyAudioEnabled}
        onToggleMasterMute={sound.toggleMasterMute}
        onOpenSync={handleOpenSync}
        onSelectTab={handleSelectTab}
      />

      {/* Contenido Principal */}
      <main
        className={`relative z-10 md:pl-64 lg:pl-72 ${
          hasEntered && effectsEnabled && !showSplash ? 'animate-hud-reveal' : ''
        }`}
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-5 pb-nav-safe sm:px-6 sm:py-7 md:pb-12">
          {activeTab === 'dashboard' && (
            <DashboardView
              completedItems={progress.completedItems}
              streakMetrics={progress.streakMetrics}
              totalMinutes7d={progress.totalMinutes7d}
              totalMinutesAll={progress.totalMinutesAll}
              todayMinutes={progress.todayMinutes}
              todayCompletedCount={progress.todayCompletedCount}
              onContinue={handleContinue}
              onOpenBlock={handleOpenBlock}
              onOpenTimer={() => handleSelectTab('timer')}
            />
          )}

          {activeTab === 'roadmap' && (
            <RoadmapView
              selectedBlockId={selectedBlockId}
              onSelectBlock={setSelectedBlockId}
              completedItems={progress.completedItems}
              notes={progress.notes}
              customResources={progress.customResources}
              onToggleItem={handleToggleItem}
              onUpdateNote={progress.updateNote}
              onAddCustomResource={progress.addCustomResource}
              onDeleteCustomResource={progress.deleteCustomResource}
              onUiClick={sound.playUiClick}
              focusTarget={focusTarget}
              onClearFocusTarget={clearFocusTarget}
            />
          )}

          {activeTab === 'timer' && (
            <TimerView
              timer={timer}
              sessions={progress.sessions}
              last7DaysMinutes={progress.last7DaysMinutes}
              totalMinutes7d={progress.totalMinutes7d}
              todayMinutes={progress.todayMinutes}
              onAddSession={progress.addSession}
              onDeleteSession={progress.deleteSession}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              user={progress.user}
              isSupabaseConfigured={progress.isSupabaseConfigured}
              syncStatus={progress.syncStatus}
              lastSyncedAt={progress.lastSyncedAt}
              syncError={progress.syncError}
              updatedAt={progress.updatedAt}
              onOpenAuth={() => setIsAuthModalOpen(true)}
              onSignOut={progress.signOut}
              onSyncNow={progress.syncNow}
              onExportBackup={progress.exportBackup}
              onImportBackup={progress.importBackup}
              onResetProgress={progress.resetProgress}
              effectsEnabled={effectsEnabled}
              prefersReducedMotion={prefersReducedMotion}
              onToggleEffects={toggleEffects}
              onReplaySplash={handleReplaySplash}
              hudSoundEnabled={sound.hudSoundEnabled}
              ambientEnabled={sound.ambientEnabled}
              audioUnlocked={sound.audioUnlocked}
              onToggleHudSound={sound.toggleHudSound}
              onToggleAmbient={sound.toggleAmbient}
              onTestIntroSound={sound.playSplashIntro}
              onNotify={showToast}
            />
          )}
        </div>
      </main>

      {/* Bottom Nav Mobile (< 768px) */}
      <MobileBottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

      {/* Splash Screen de entrada (no bloquea la carga de Supabase en segundo plano) */}
      {showSplash && (
        <SplashScreen
          onComplete={handleSplashComplete}
          onStartSound={sound.playSplashIntro}
          audioUnlocked={sound.audioUnlocked}
          hudSoundEnabled={sound.hudSoundEnabled}
          isAnyAudioEnabled={sound.isAnyAudioEnabled}
        />
      )}

      {/* Modal de Autenticación HUD */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSignIn={progress.signIn}
        onSignUp={progress.signUp}
        onNotify={showToast}
      />

      {/* Toast HUD */}
      {toast && (
        <div className="fixed bottom-toast-safe left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 md:bottom-6 md:left-auto md:right-6 md:translate-x-0 animate-hud-fade-up">
          <div
            className={`hud-chamfer-sm flex items-center gap-2.5 border px-4 py-3 font-mono text-xs shadow-xl backdrop-blur-[8px] ${
              toast.variant === 'violet'
                ? 'border-[#A855F7]/70 bg-[#140E26]/70 text-[#E8D0FF] shadow-glow-violet'
                : toast.variant === 'coral'
                  ? 'border-[#FF6B6B]/65 bg-[#230F16]/70 text-[#FFC2C2] shadow-glow-coral'
                  : toast.variant === 'neutral'
                    ? 'border-slate-500/45 bg-[#0F1726]/70 text-slate-200'
                    : 'border-[#00F0FF]/60 bg-[#0A1824]/70 text-[#9BF8FF] shadow-glow-cyan'
            }`}
          >
            {toast.variant === 'violet' ? (
              <Sparkles className="h-4 w-4 shrink-0 text-[#00F0FF]" />
            ) : toast.variant === 'coral' ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#FF6B6B]" />
            ) : toast.variant === 'neutral' ? (
              <Info className="h-4 w-4 shrink-0 text-slate-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00F0FF]" />
            )}
            <span className="leading-snug">{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
