export const STORAGE_KEY = 'neural_os_study_progress_v1';

const WEEKDAY_SHORT_ES = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateKey(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function getLastNDaysKeys(n = 7) {
  const days = [];
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = getLocalDateKey(d);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    days.push({
      key,
      weekday: WEEKDAY_SHORT_ES[d.getDay()],
      shortDate: `${dd}/${mm}`,
      isToday: i === 0,
    });
  }
  return days;
}

function computeLongestStreak(sortedUniqueKeys) {
  if (sortedUniqueKeys.length === 0) return 0;
  let longest = 1;
  let current = 1;

  for (let i = 1; i < sortedUniqueKeys.length; i += 1) {
    const prev = parseDateKey(sortedUniqueKeys[i - 1]);
    const curr = parseDateKey(sortedUniqueKeys[i]);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      current += 1;
      if (current > longest) longest = current;
    } else if (diffDays > 1) {
      current = 1;
    }
  }
  return longest;
}

export function normalizeStreakData(raw) {
  const activeDates = Array.isArray(raw?.activeDates)
    ? Array.from(new Set(raw.activeDates.filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)))).sort()
    : [];
  const computedLongest = computeLongestStreak(activeDates);
  const storedLongest = typeof raw?.longestStreak === 'number' ? raw.longestStreak : 0;

  return {
    activeDates,
    longestStreak: Math.max(computedLongest, storedLongest),
  };
}

export function recordTodayActivity(streakData) {
  const normalized = normalizeStreakData(streakData);
  const todayKey = getLocalDateKey();
  const activeSet = new Set(normalized.activeDates);
  activeSet.add(todayKey);
  const activeDates = Array.from(activeSet).sort();
  const longestStreak = Math.max(normalized.longestStreak, computeLongestStreak(activeDates));

  return {
    activeDates,
    longestStreak,
  };
}

export function calculateStreakMetrics(streakData) {
  const normalized = normalizeStreakData(streakData);
  const activeSet = new Set(normalized.activeDates);
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  const todayKey = getLocalDateKey(today);
  const isActiveToday = activeSet.has(todayKey);

  let currentStreak = 0;
  const cursor = new Date(today);
  if (!isActiveToday) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (activeSet.has(getLocalDateKey(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const last7DaysActivity = getLastNDaysKeys(7).map((day) => ({
    ...day,
    active: activeSet.has(day.key),
  }));

  return {
    currentStreak,
    longestStreak: Math.max(normalized.longestStreak, currentStreak),
    totalActiveDays: activeSet.size,
    isActiveToday,
    last7DaysActivity,
  };
}

const ALLOWED_RESOURCE_TYPES = new Set(['docs', 'interactive', 'course', 'video']);
const ALLOWED_RESOURCE_LANGS = new Set(['ES', 'EN']);

export function normalizeResourceUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Rechaza esquemas peligrosos explícitos
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return null;
  }

  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

export function sanitizeCustomResources(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }

  const cleaned = {};
  for (const [moduleId, list] of Object.entries(raw)) {
    if (!Array.isArray(list)) continue;
    const validItems = [];
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const title = typeof item.title === 'string' ? item.title.trim() : '';
      const url = normalizeResourceUrl(item.url);
      if (!title || !url) continue;
      const type = ALLOWED_RESOURCE_TYPES.has(item.type) ? item.type : 'docs';
      const lang = ALLOWED_RESOURCE_LANGS.has(item.lang) ? item.lang : 'ES';
      const id =
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim()
          : `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      validItems.push({
        id,
        title,
        url,
        type,
        lang,
        isCustom: true,
      });
    }
    if (validItems.length > 0) {
      cleaned[moduleId] = validItems;
    }
  }
  return cleaned;
}

export function createEmptyState() {
  return {
    completedItems: {},
    notes: {},
    customResources: {},
    sessions: [],
    streakData: {
      activeDates: [],
      longestStreak: 0,
    },
    updatedAt: new Date(0).toISOString(),
  };
}

export function sanitizeState(raw) {
  const completedItems =
    raw && typeof raw.completedItems === 'object' && raw.completedItems !== null && !Array.isArray(raw.completedItems)
      ? { ...raw.completedItems }
      : {};

  const notes =
    raw && typeof raw.notes === 'object' && raw.notes !== null && !Array.isArray(raw.notes)
      ? { ...raw.notes }
      : {};

  const customResources = sanitizeCustomResources(raw?.customResources);

  const sessions = Array.isArray(raw?.sessions)
    ? raw.sessions.filter(
        (s) =>
          s &&
          typeof s === 'object' &&
          typeof s.id === 'string' &&
          typeof s.dateKey === 'string' &&
          typeof s.durationMinutes === 'number' &&
          s.durationMinutes > 0,
      )
    : [];

  const streakData = normalizeStreakData(raw?.streakData);
  const updatedAt =
    typeof raw?.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt))
      ? raw.updatedAt
      : new Date().toISOString();

  return {
    completedItems,
    notes,
    customResources,
    sessions,
    streakData,
    updatedAt,
  };
}

export function loadLocalState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw);
    return sanitizeState(parsed);
  } catch {
    return createEmptyState();
  }
}

export function saveLocalState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Silencioso si el navegador bloquea o llena localStorage
  }
}

export function validateImportedBackup(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('El archivo JSON no tiene un formato válido.');
  }

  // Soporta tanto camelCase (backup local) como snake_case (exportación directa de Supabase)
  const candidate = {
    completedItems: raw.completedItems ?? raw.completed_items,
    notes: raw.notes,
    customResources: raw.customResources ?? raw.custom_resources,
    sessions: raw.sessions,
    streakData: raw.streakData ?? raw.streak_data,
    updatedAt: raw.updatedAt ?? raw.updated_at ?? new Date().toISOString(),
  };

  const hasKnownKey =
    candidate.completedItems !== undefined ||
    candidate.notes !== undefined ||
    candidate.customResources !== undefined ||
    candidate.sessions !== undefined ||
    candidate.streakData !== undefined;

  if (!hasKnownKey) {
    throw new Error('El archivo no contiene datos reconocibles de progreso.');
  }

  return sanitizeState({
    completedItems: candidate.completedItems ?? {},
    notes: candidate.notes ?? {},
    customResources: candidate.customResources ?? {},
    sessions: candidate.sessions ?? [],
    streakData: candidate.streakData ?? { activeDates: [], longestStreak: 0 },
    updatedAt: candidate.updatedAt,
  });
}

export function playHudChime(type = 'complete') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes =
      type === 'boss'
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === 'timer'
          ? [659.25, 880, 659.25, 987.77]
          : [587.33, 880];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type === 'timer' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);

      gain.gain.setValueAtTime(0.001, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.26);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1200);
  } catch {
    // Navegador sin soporte de AudioContext o bloqueado antes de interacción
  }
}

export function formatRelativeTime(isoString) {
  if (!isoString) return 'Nunca';
  const time = Date.parse(isoString);
  if (Number.isNaN(time)) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (diffSec < 10) return 'Hace instantes';
  if (diffSec < 60) return `Hace ${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `Hace ${diffHrs} h`;
  const date = new Date(time);
  return date.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildMinutesLast7Days(sessions = []) {
  const totalsByDate = {};
  for (const s of sessions) {
    totalsByDate[s.dateKey] = (totalsByDate[s.dateKey] || 0) + s.durationMinutes;
  }

  return getLastNDaysKeys(7).map((day) => ({
    ...day,
    minutes: totalsByDate[day.key] || 0,
  }));
}
