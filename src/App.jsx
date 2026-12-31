import React, { useCallback, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info, Sparkles, AlertTriangle } from 'lucide-react';
import { getGlobalStats } from './data/curriculum.js';
import { playHudChime } from './lib/storage.js';
import { useStudyProgress } from './hooks/useStudyProgress.js';
import { usePomodoroTimer } from './hooks/usePomodoroTimer.js';
import { DesktopSidebar, MobileBottomNav, MobileTopBar } from './components/Navigation.jsx';
import { DashboardView } from './components/DashboardView.jsx';
import { RoadmapView } from './components/RoadmapView.jsx';
import { TimerView } from './components/TimerView.jsx';
import { SettingsView } from './components/SettingsView.jsx';
import { AuthModal } from './components/AuthModal.jsx';

export default function App() {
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
          playHudChime('boss');
          showToast('¡Criterio de pase completado! Módulo 100% DOMINADO', 'violet');
        } else {
          playHudChime('complete');
        }
      }
      return completedNow;
    },
    [progress, showToast],
  );

  const handleContinue = useCallback((nextPending) => {
    setSelectedBlockId(nextPending.blockId);
    setFocusTarget({
      blockId: nextPending.blockId,
      moduleId: nextPending.moduleId,
      itemId: nextPending.itemId,
      ts: Date.now(),
    });
    setActiveTab('roadmap');
  }, []);

  const handleOpenBlock = useCallback((blockId) => {
    setSelectedBlockId(blockId);
    setFocusTarget(null);
    setActiveTab('roadmap');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenSync = useCallback(() => {
    setActiveTab('settings');
    if (progress.isSupabaseConfigured && !progress.user) {
      setIsAuthModalOpen(true);
    }
  }, [progress.isSupabaseConfigured, progress.user]);

  const handleSelectTab = useCallback((tab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const clearFocusTarget = useCallback(() => {
    setFocusTarget(null);
  }, []);

  return (
    <div className="relative min-h-screen text-slate-100">
      {/* Capas fijas de fondo técnico HUD */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 hud-bg-grid opacity-80" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 hud-bg-rings" />

      {/* Sidebar Desktop (>= 768px) */}
      <DesktopSidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        globalStats={globalStats}
        streakMetrics={progress.streakMetrics}
        syncStatus={progress.syncStatus}
        user={progress.user}
        timer={timer}
        onOpenSync={handleOpenSync}
      />

      {/* Top Bar Mobile (< 768px) */}
      <MobileTopBar
        streakMetrics={progress.streakMetrics}
        syncStatus={progress.syncStatus}
        timer={timer}
        onOpenSync={handleOpenSync}
        onSelectTab={handleSelectTab}
      />

      {/* Contenido Principal */}
      <main className="relative z-10 md:pl-64 lg:pl-72">
        <div className="mx-auto w-full max-w-6xl px-4 py-5 pb-28 sm:px-6 sm:py-7 md:pb-12">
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
              onToggleItem={handleToggleItem}
              onUpdateNote={progress.updateNote}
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
              onNotify={showToast}
            />
          )}
        </div>
      </main>

      {/* Bottom Nav Mobile (< 768px) */}
      <MobileBottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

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
        <div className="fixed bottom-24 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 md:bottom-6 md:left-auto md:right-6 md:translate-x-0 animate-hud-fade-up">
          <div
            className={`hud-chamfer-sm flex items-center gap-2.5 border px-4 py-3 font-mono text-xs shadow-xl backdrop-blur-xl ${
              toast.variant === 'violet'
                ? 'border-[#A855F7]/70 bg-[#140E26]/95 text-[#E8D0FF] shadow-glow-violet'
                : toast.variant === 'coral'
                  ? 'border-[#FF6B6B]/65 bg-[#230F16]/95 text-[#FFC2C2] shadow-glow-coral'
                  : toast.variant === 'neutral'
                    ? 'border-slate-500/45 bg-[#0F1726]/95 text-slate-200'
                    : 'border-[#00F0FF]/60 bg-[#0A1824]/95 text-[#9BF8FF] shadow-glow-cyan'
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
