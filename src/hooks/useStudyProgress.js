import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';
import {
  buildMinutesLast7Days,
  calculateStreakMetrics,
  createEmptyState,
  getLocalDateKey,
  loadLocalState,
  normalizeResourceUrl,
  recordTodayActivity,
  sanitizeState,
  saveLocalState,
} from '../lib/storage.js';

function isStateEmpty(state) {
  const hasCustomResources = Object.values(state.customResources || {}).some(
    (list) => Array.isArray(list) && list.length > 0,
  );
  return (
    Object.keys(state.completedItems || {}).length === 0 &&
    Object.keys(state.notes || {}).length === 0 &&
    !hasCustomResources &&
    (state.sessions || []).length === 0 &&
    (state.streakData?.activeDates || []).length === 0
  );
}

function rowToState(row) {
  return sanitizeState({
    completedItems: row.completed_items,
    notes: row.notes,
    customResources: row.custom_resources,
    sessions: row.sessions,
    streakData: row.streak_data,
    updatedAt: row.updated_at,
  });
}

function formatSupabaseError(err, fallbackMessage) {
  const raw = err?.message || fallbackMessage;
  if (/custom_resources/i.test(raw)) {
    return 'Falta la columna custom_resources en Supabase. Vuelve a ejecutar supabase_setup.sql en SQL Editor.';
  }
  return raw;
}

export function useStudyProgress({ onNotify } = {}) {
  const [state, setState] = useState(() => loadLocalState());
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [syncStatus, setSyncStatus] = useState('local'); // 'local' | 'cloud' | 'syncing' | 'offline'
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [syncError, setSyncError] = useState(null);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  const stateRef = useRef(state);
  const userRef = useRef(user);
  const syncTimerRef = useRef(null);
  const syncInFlightRef = useRef(null);
  const notifyRef = useRef(onNotify);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    notifyRef.current = onNotify;
  }, [onNotify]);

  const emit = useCallback((message, variant = 'cyan') => {
    if (typeof notifyRef.current === 'function') {
      notifyRef.current(message, variant);
    }
  }, []);

  const pushStateToCloud = useCallback(async (targetState, targetUser) => {
    if (!supabase || !targetUser) return false;
    setSyncStatus('syncing');
    setSyncError(null);

    try {
      const payload = {
        user_id: targetUser.id,
        completed_items: targetState.completedItems,
        notes: targetState.notes,
        custom_resources: targetState.customResources || {},
        sessions: targetState.sessions,
        streak_data: targetState.streakData,
        updated_at: targetState.updatedAt,
      };

      const { data, error } = await supabase
        .from('user_progress')
        .upsert(payload, { onConflict: 'user_id' })
        .select('updated_at')
        .single();

      if (error) throw error;

      const syncedIso = data?.updated_at || new Date().toISOString();
      setLastSyncedAt(syncedIso);
      setSyncStatus('cloud');
      setSyncError(null);
      return true;
    } catch (err) {
      const message = formatSupabaseError(err, 'Error al sincronizar con Supabase.');
      setSyncError(message);
      setSyncStatus('offline');
      return false;
    }
  }, []);

  const scheduleCloudPush = useCallback(
    (nextState, delayMs = 650) => {
      if (!supabase || !userRef.current) return;
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
      syncTimerRef.current = window.setTimeout(() => {
        pushStateToCloud(nextState, userRef.current);
      }, delayMs);
    },
    [pushStateToCloud],
  );

  const syncWithCloud = useCallback(
    async (direction = 'auto', explicitUser = null) => {
      const activeUser = explicitUser || userRef.current;
      if (!supabase || !activeUser) {
        setSyncStatus('local');
        return { ok: false, reason: 'no-auth' };
      }

      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }

      // Evitar solicitudes concurrentes duplicadas al iniciar sesión / cargar página
      if (syncInFlightRef.current && direction === 'auto') {
        return syncInFlightRef.current;
      }

      setSyncStatus('syncing');
      setSyncError(null);

      const runSync = (async () => {
        try {
          if (direction === 'push') {
            const ok = await pushStateToCloud(stateRef.current, activeUser);
            return { ok, direction: 'push' };
          }

          const { data, error } = await supabase
            .from('user_progress')
            .select('completed_items, notes, custom_resources, sessions, streak_data, updated_at')
            .eq('user_id', activeUser.id)
            .maybeSingle();

          if (error) throw error;

          const local = stateRef.current;

          if (!data) {
            // Aún no existe fila en Supabase: subir estado local actual
            const initialPayload = {
              ...local,
              updatedAt: new Date().toISOString(),
            };
            const ok = await pushStateToCloud(initialPayload, activeUser);
            if (ok) {
              stateRef.current = initialPayload;
              setState(initialPayload);
              saveLocalState(initialPayload);
            }
            return { ok, direction: 'push-initial' };
          }

          const remote = rowToState(data);

          if (direction === 'pull') {
            stateRef.current = remote;
            setState(remote);
            saveLocalState(remote);
            setLastSyncedAt(new Date().toISOString());
            setSyncStatus('cloud');
            return { ok: true, direction: 'pull' };
          }

          // Modo 'auto': comparar timestamps para conservar el estado más reciente
          const remoteTime = Date.parse(remote.updatedAt) || 0;
          const localTime = Date.parse(local.updatedAt) || 0;

          if (isStateEmpty(local) && !isStateEmpty(remote)) {
            stateRef.current = remote;
            setState(remote);
            saveLocalState(remote);
            setLastSyncedAt(new Date().toISOString());
            setSyncStatus('cloud');
            return { ok: true, direction: 'pull' };
          }

          if (remoteTime >= localTime) {
            stateRef.current = remote;
            setState(remote);
            saveLocalState(remote);
            setLastSyncedAt(new Date().toISOString());
            setSyncStatus('cloud');
            return { ok: true, direction: 'pull' };
          }

          const ok = await pushStateToCloud(local, activeUser);
          return { ok, direction: 'push' };
        } catch (err) {
          const message = formatSupabaseError(err, 'No se pudo conectar con Supabase.');
          setSyncError(message);
          setSyncStatus('offline');
          return { ok: false, error: message };
        } finally {
          syncInFlightRef.current = null;
        }
      })();

      if (direction === 'auto') {
        syncInFlightRef.current = runSync;
      }

      return runSync;
    },
    [pushStateToCloud],
  );

  // Inicializar sesión de Supabase si está configurado
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthReady(true);
      setSyncStatus('local');
      return undefined;
    }

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!isMounted) return;
        const sessionUser = data?.session?.user || null;
        setUser(sessionUser);
        userRef.current = sessionUser;
        setAuthReady(true);
        if (sessionUser) {
          syncWithCloud('auto', sessionUser);
        } else {
          setSyncStatus('local');
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setAuthReady(true);
        setSyncStatus('local');
      });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;
      const nextUser = session?.user || null;
      setUser(nextUser);
      userRef.current = nextUser;

      if (event === 'SIGNED_IN' && nextUser) {
        syncWithCloud('auto', nextUser);
      } else if (event === 'SIGNED_OUT') {
        if (syncTimerRef.current) {
          window.clearTimeout(syncTimerRef.current);
          syncTimerRef.current = null;
        }
        setSyncStatus('local');
        setLastSyncedAt(null);
        setSyncError(null);
      }
    });

    return () => {
      isMounted = false;
      authListener?.subscription?.unsubscribe();
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, [syncWithCloud]);

  // Seguimiento de conectividad online/offline + reintento de sync automático
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (userRef.current && supabase) {
        syncWithCloud('auto', userRef.current);
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
      if (userRef.current && supabase) {
        setSyncStatus('offline');
      }
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncWithCloud]);

  const commitState = useCallback(
    (updater, debounceMs = 550) => {
      const next = updater(stateRef.current);
      const stamped = {
        ...next,
        updatedAt: new Date().toISOString(),
      };
      stateRef.current = stamped;
      setState(stamped);
      saveLocalState(stamped);
      scheduleCloudPush(stamped, debounceMs);
      return stamped;
    },
    [scheduleCloudPush],
  );

  const toggleItem = useCallback(
    (itemId) => {
      const nowCompleted = !stateRef.current.completedItems[itemId];
      commitState((prev) => {
        const completedItems = { ...prev.completedItems };
        let streakData = prev.streakData;

        if (!nowCompleted) {
          delete completedItems[itemId];
        } else {
          completedItems[itemId] = new Date().toISOString();
          streakData = recordTodayActivity(streakData);
        }

        return {
          ...prev,
          completedItems,
          streakData,
        };
      }, 450);
      return nowCompleted;
    },
    [commitState],
  );

  const updateNote = useCallback(
    (moduleId, text) => {
      commitState((prev) => ({
        ...prev,
        notes: {
          ...prev.notes,
          [moduleId]: text,
        },
      }), 900);
    },
    [commitState],
  );

  const addCustomResource = useCallback(
    (moduleId, { title, url, type = 'docs', lang = 'ES' }) => {
      const cleanTitle = typeof title === 'string' ? title.trim() : '';
      const cleanUrl = normalizeResourceUrl(url);
      if (!cleanTitle || !cleanUrl) {
        return { ok: false, error: 'Ingresa un título y una URL válida (http/https).' };
      }

      const validType = ['docs', 'interactive', 'course', 'video'].includes(type) ? type : 'docs';
      const validLang = lang === 'EN' ? 'EN' : 'ES';

      const newResource = {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: cleanTitle,
        url: cleanUrl,
        type: validType,
        lang: validLang,
        isCustom: true,
      };

      commitState((prev) => {
        const currentMap = prev.customResources || {};
        const existingList = Array.isArray(currentMap[moduleId]) ? currentMap[moduleId] : [];
        return {
          ...prev,
          customResources: {
            ...currentMap,
            [moduleId]: [...existingList, newResource],
          },
        };
      }, 450);

      emit('Recurso guardado en el módulo', 'cyan');
      return { ok: true, resource: newResource };
    },
    [commitState, emit],
  );

  const deleteCustomResource = useCallback(
    (moduleId, resourceId) => {
      commitState((prev) => {
        const currentMap = prev.customResources || {};
        const existingList = Array.isArray(currentMap[moduleId]) ? currentMap[moduleId] : [];
        const nextList = existingList.filter((item) => item.id !== resourceId);
        const nextMap = { ...currentMap };
        if (nextList.length > 0) {
          nextMap[moduleId] = nextList;
        } else {
          delete nextMap[moduleId];
        }
        return {
          ...prev,
          customResources: nextMap,
        };
      }, 450);

      emit('Recurso eliminado', 'neutral');
    },
    [commitState, emit],
  );

  const addSession = useCallback(
    ({ durationMinutes, moduleId = 'general', label = '' }) => {
      const mins = Math.max(1, Math.round(Number(durationMinutes) || 0));
      const now = new Date();
      const session = {
        id: `ses-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        dateKey: getLocalDateKey(now),
        timestamp: now.toISOString(),
        durationMinutes: mins,
        moduleId,
        label,
      };

      commitState((prev) => ({
        ...prev,
        sessions: [session, ...prev.sessions].slice(0, 300),
        streakData: recordTodayActivity(prev.streakData),
      }), 350);

      emit(`Sesión de ${mins} min registrada`, 'cyan');
      return session;
    },
    [commitState, emit],
  );

  const deleteSession = useCallback(
    (sessionId) => {
      commitState((prev) => ({
        ...prev,
        sessions: prev.sessions.filter((s) => s.id !== sessionId),
      }), 450);
      emit('Sesión eliminada', 'neutral');
    },
    [commitState, emit],
  );

  const exportBackup = useCallback(() => {
    const payload = {
      app: 'NEURAL_OS',
      version: 1,
      exportedAt: new Date().toISOString(),
      ...stateRef.current,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `neural-os-backup-${getLocalDateKey()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    emit('Respaldo JSON descargado', 'cyan');
  }, [emit]);

  const importBackup = useCallback(
    (importedState) => {
      const next = {
        ...importedState,
        updatedAt: new Date().toISOString(),
      };
      stateRef.current = next;
      setState(next);
      saveLocalState(next);
      scheduleCloudPush(next, 150);
      emit('Respaldo JSON importado correctamente', 'violet');
    },
    [emit, scheduleCloudPush],
  );

  const resetProgress = useCallback(async () => {
    const fresh = {
      ...createEmptyState(),
      updatedAt: new Date().toISOString(),
    };
    stateRef.current = fresh;
    setState(fresh);
    saveLocalState(fresh);
    if (supabase && userRef.current) {
      await pushStateToCloud(fresh, userRef.current);
    }
    emit('Progreso reiniciado por completo', 'coral');
  }, [emit, pushStateToCloud]);

  const signIn = useCallback(async (email, password) => {
    if (!supabase) throw new Error('Supabase no está configurado.');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }, []);

  const signUp = useCallback(async (email, password) => {
    if (!supabase) throw new Error('Supabase no está configurado.');
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    return data;
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setSyncStatus('local');
    emit('Sesión cerrada — modo local activo', 'neutral');
  }, [emit]);

  const streakMetrics = useMemo(() => calculateStreakMetrics(state.streakData), [state.streakData]);
  const last7DaysMinutes = useMemo(() => buildMinutesLast7Days(state.sessions), [state.sessions]);
  const totalMinutes7d = useMemo(
    () => last7DaysMinutes.reduce((acc, day) => acc + day.minutes, 0),
    [last7DaysMinutes],
  );
  const totalMinutesAll = useMemo(
    () => state.sessions.reduce((acc, s) => acc + s.durationMinutes, 0),
    [state.sessions],
  );

  const todayKey = getLocalDateKey();
  const todayMinutes = useMemo(
    () =>
      state.sessions.reduce(
        (acc, s) => acc + (s.dateKey === todayKey ? s.durationMinutes : 0),
        0,
      ),
    [state.sessions, todayKey],
  );
  const todayCompletedCount = useMemo(
    () =>
      Object.values(state.completedItems).reduce((acc, iso) => {
        if (typeof iso !== 'string') return acc;
        const parsed = new Date(iso);
        if (Number.isNaN(parsed.getTime())) return acc;
        return acc + (getLocalDateKey(parsed) === todayKey ? 1 : 0);
      }, 0),
    [state.completedItems, todayKey],
  );

  return {
    completedItems: state.completedItems,
    notes: state.notes,
    customResources: state.customResources || {},
    sessions: state.sessions,
    streakData: state.streakData,
    updatedAt: state.updatedAt,
    streakMetrics,
    last7DaysMinutes,
    totalMinutes7d,
    totalMinutesAll,
    todayMinutes,
    todayCompletedCount,
    user,
    authReady,
    isOnline,
    isSupabaseConfigured,
    syncStatus,
    lastSyncedAt,
    syncError,
    toggleItem,
    updateNote,
    addCustomResource,
    deleteCustomResource,
    addSession,
    deleteSession,
    syncNow: syncWithCloud,
    exportBackup,
    importBackup,
    resetProgress,
    signIn,
    signUp,
    signOut,
  };
}
