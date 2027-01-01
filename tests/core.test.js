import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CURRICULUM_BLOCKS,
  findNextPendingItem,
  getAllModules,
  getBlockStats,
  getGlobalStats,
  getModuleById,
  getModuleStats,
} from '../src/data/curriculum.js';

import {
  BREATH_MAX_OPEN,
  BREATH_MIN_OPEN,
  MAX_ACTIVE_WAVES,
  computeBreathingOpen,
  getSyncedBreathFactor,
  pushWaveCapped,
  stepSpringDamper,
} from '../src/lib/triangleWavePhysics.js';

import {
  buildMinutesLast7Days,
  calculateStreakMetrics,
  createEmptyState,
  getLastNDaysKeys,
  getLocalDateKey,
  normalizeResourceUrl,
  recordTodayActivity,
  sanitizeCustomResources,
  validateImportedBackup,
} from '../src/lib/storage.js';

function dateOffsetKey(daysAgo) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return getLocalDateKey(d);
}

test('curriculum has exact structure: 3 blocks, 8 modules, 35 subtopics, 8 boss checks', () => {
  assert.equal(CURRICULUM_BLOCKS.length, 3);
  const allModules = getAllModules();
  assert.equal(allModules.length, 8);

  const subtopics = allModules.reduce((acc, m) => acc + m.items.length, 0);
  assert.equal(subtopics, 35);

  const global = getGlobalStats({});
  assert.equal(global.total, 43);
  assert.equal(global.completed, 0);
  assert.equal(global.percent, 0);
  assert.equal(global.exactPercent, '0.0');
  assert.equal(global.masteredModules, 0);
  assert.equal(global.totalModules, 8);
});

test('getModuleStats transitions correctly from PENDING -> ACTIVE -> DOMINADO', () => {
  const mod = getModuleById('mod-1.1');
  assert.ok(mod);

  const pending = getModuleStats(mod, {});
  assert.equal(pending.status, 'PENDING');
  assert.equal(pending.completed, 0);
  assert.equal(pending.percent, 0);
  assert.equal(pending.bossDone, false);

  const active = getModuleStats(mod, { 'm1.1-1': '2026-12-31T10:00:00.000Z' });
  assert.equal(active.status, 'ACTIVE');
  assert.equal(active.subDone, 1);
  assert.equal(active.completed, 1);
  assert.equal(active.percent, 25);

  const dominated = getModuleStats(mod, { 'm1.1-boss': '2026-12-31T10:05:00.000Z' });
  assert.equal(dominated.status, 'DOMINADO');
  assert.equal(dominated.bossDone, true);
  assert.equal(dominated.subDone, 0);
  assert.equal(dominated.completed, 1);
});

test('getBlockStats and getGlobalStats compute accurate totals and percentages', () => {
  const block1 = CURRICULUM_BLOCKS[0];
  const completed = {
    'm1.1-1': '2026-12-31T10:00:00.000Z',
    'm1.1-2': '2026-12-31T10:01:00.000Z',
    'm1.1-3': '2026-12-31T10:02:00.000Z',
    'm1.1-boss': '2026-12-31T10:03:00.000Z',
  };

  const bs = getBlockStats(block1, completed);
  assert.equal(bs.completed, 4);
  assert.equal(bs.masteredModules, 1);
  assert.equal(bs.totalModules, 4);
  assert.equal(bs.total, 23); // 19 subtopics + 4 boss checks in Block 1

  const gs = getGlobalStats(completed);
  assert.equal(gs.completed, 4);
  assert.equal(gs.masteredModules, 1);
  assert.equal(gs.exactPercent, ((4 / 43) * 100).toFixed(1));
});

test('findNextPendingItem handles empty, mid-module, boss-pending, and 100% complete', () => {
  const first = findNextPendingItem({});
  assert.ok(first);
  assert.equal(first.itemId, 'm1.1-1');
  assert.equal(first.isBoss, false);

  const bossPending = findNextPendingItem({
    'm1.1-1': 'x',
    'm1.1-2': 'x',
    'm1.1-3': 'x',
  });
  assert.ok(bossPending);
  assert.equal(bossPending.itemId, 'm1.1-boss');
  assert.equal(bossPending.isBoss, true);

  const nextMod = findNextPendingItem({
    'm1.1-1': 'x',
    'm1.1-2': 'x',
    'm1.1-3': 'x',
    'm1.1-boss': 'x',
  });
  assert.ok(nextMod);
  assert.equal(nextMod.moduleId, 'mod-1.2');
  assert.equal(nextMod.itemId, 'm1.2-1');

  const allCompleted = {};
  for (const mod of getAllModules()) {
    for (const item of mod.items) allCompleted[item.id] = 'done';
    allCompleted[mod.boss.id] = 'done';
  }
  assert.equal(findNextPendingItem(allCompleted), null);
});

test('getLocalDateKey formats YYYY-MM-DD in local time', () => {
  const d = new Date(2026, 0, 5, 23, 55, 0);
  assert.equal(getLocalDateKey(d), '2026-01-05');
});

test('calculateStreakMetrics handles 0, today, consecutive, yesterday-alive, and broken streaks', () => {
  // 0 days
  const empty = calculateStreakMetrics({ activeDates: [], longestStreak: 0 });
  assert.equal(empty.currentStreak, 0);
  assert.equal(empty.longestStreak, 0);
  assert.equal(empty.isActiveToday, false);
  assert.equal(empty.last7DaysActivity.length, 7);

  // Active today only
  const todayOnly = recordTodayActivity({ activeDates: [], longestStreak: 0 });
  const mToday = calculateStreakMetrics(todayOnly);
  assert.equal(mToday.currentStreak, 1);
  assert.equal(mToday.longestStreak, 1);
  assert.equal(mToday.isActiveToday, true);

  // Active yesterday + today
  const twoDays = calculateStreakMetrics({
    activeDates: [dateOffsetKey(1), dateOffsetKey(0)],
    longestStreak: 0,
  });
  assert.equal(twoDays.currentStreak, 2);
  assert.equal(twoDays.longestStreak, 2);
  assert.equal(twoDays.totalActiveDays, 2);

  // Active yesterday only keeps streak alive!
  const yesterdayAlive = calculateStreakMetrics({
    activeDates: [dateOffsetKey(3), dateOffsetKey(2), dateOffsetKey(1)],
    longestStreak: 0,
  });
  assert.equal(yesterdayAlive.currentStreak, 3);
  assert.equal(yesterdayAlive.isActiveToday, false);

  // Broken streak resets current to 0 while preserving longestStreak
  const broken = calculateStreakMetrics({
    activeDates: [dateOffsetKey(10), dateOffsetKey(9), dateOffsetKey(8), dateOffsetKey(7)],
    longestStreak: 4,
  });
  assert.equal(broken.currentStreak, 0);
  assert.equal(broken.longestStreak, 4);
  assert.equal(broken.totalActiveDays, 4);
});

test('buildMinutesLast7Days aggregates sessions per local day accurately', () => {
  const today = dateOffsetKey(0);
  const twoDaysAgo = dateOffsetKey(2);
  const old = dateOffsetKey(15);

  const days = buildMinutesLast7Days([
    { id: '1', dateKey: today, durationMinutes: 25 },
    { id: '2', dateKey: today, durationMinutes: 45 },
    { id: '3', dateKey: twoDaysAgo, durationMinutes: 30 },
    { id: '4', dateKey: old, durationMinutes: 90 },
  ]);

  assert.equal(days.length, 7);
  assert.equal(days[6].key, today);
  assert.equal(days[6].minutes, 70);
  assert.equal(days[4].key, twoDaysAgo);
  assert.equal(days[4].minutes, 30);
  assert.equal(days[0].minutes, 0);
});

test('getLastNDaysKeys returns chronological window ending today', () => {
  const keys = getLastNDaysKeys(7);
  assert.equal(keys.length, 7);
  assert.equal(keys[6].isToday, true);
  assert.equal(keys[0].isToday, false);
  assert.equal(keys[6].key, dateOffsetKey(0));
});

test('validateImportedBackup supports camelCase, snake_case, and rejects invalid inputs', () => {
  const camel = validateImportedBackup({
    completedItems: { 'm1.1-1': '2026-12-31T10:00:00Z' },
    notes: { 'mod-1.1': 'Apunte test' },
    sessions: [{ id: 's1', dateKey: '2026-12-31', durationMinutes: 25 }],
    streakData: { activeDates: ['2026-12-31'], longestStreak: 1 },
  });
  assert.equal(camel.notes['mod-1.1'], 'Apunte test');
  assert.equal(camel.sessions.length, 1);

  const snake = validateImportedBackup({
    completed_items: { 'm1.2-1': '2026-12-31T10:00:00Z' },
    notes: {},
    sessions: [],
    streak_data: { activeDates: ['2026-12-30', '2026-12-31'], longestStreak: 2 },
    updated_at: '2026-12-31T12:00:00.000Z',
  });
  assert.ok(snake.completedItems['m1.2-1']);
  assert.equal(snake.streakData.longestStreak, 2);

  assert.throws(() => validateImportedBackup(null));
  assert.throws(() => validateImportedBackup([]));
  assert.throws(() => validateImportedBackup({ foo: 'bar' }));

  // Backup con customResources en camelCase y custom_resources en snake_case
  const withCustomCamel = validateImportedBackup({
    customResources: {
      'mod-1.1': [
        { id: 'c1', title: 'Video CLI', url: 'https://youtu.be/dQw4w9WgXcQ', type: 'video', lang: 'ES' },
      ],
    },
  });
  assert.equal(withCustomCamel.customResources['mod-1.1'].length, 1);
  assert.equal(withCustomCamel.customResources['mod-1.1'][0].isCustom, true);

  const withCustomSnake = validateImportedBackup({
    custom_resources: {
      'mod-2.1': [
        { id: 'c2', title: 'SQL Guide', url: 'sqlbolt.com', type: 'interactive', lang: 'EN' },
      ],
    },
  });
  assert.equal(withCustomSnake.customResources['mod-2.1'][0].url, 'https://sqlbolt.com/');

  // Backups legacy sin customResources siguen siendo válidos
  assert.deepEqual(camel.customResources, {});

  const empty = createEmptyState();
  assert.deepEqual(empty.sessions, []);
  assert.deepEqual(empty.customResources, {});
});

test('all 8 modules include curated valid resources (26 total)', () => {
  const allModules = getAllModules();
  const seenIds = new Set();
  const validTypes = new Set(['docs', 'interactive', 'course', 'video']);
  const validLangs = new Set(['ES', 'EN']);
  let totalResources = 0;

  for (const mod of allModules) {
    assert.ok(Array.isArray(mod.resources), `${mod.code} missing resources array`);
    assert.ok(mod.resources.length >= 3, `${mod.code} should have at least 3 resources`);
    for (const res of mod.resources) {
      assert.ok(res.id && !seenIds.has(res.id), `duplicate or missing id: ${res.id}`);
      seenIds.add(res.id);
      assert.ok(res.title && res.title.trim().length > 0);
      assert.ok(res.url.startsWith('https://'), `expected https:// URL for ${res.id}: ${res.url}`);
      assert.equal(normalizeResourceUrl(res.url), res.url);
      assert.ok(validTypes.has(res.type), `invalid type for ${res.id}: ${res.type}`);
      assert.ok(validLangs.has(res.lang), `invalid lang for ${res.id}: ${res.lang}`);
      totalResources += 1;
    }
  }

  assert.equal(totalResources, 26);
});

test('normalizeResourceUrl and sanitizeCustomResources block unsafe/invalid URLs', () => {
  assert.equal(normalizeResourceUrl('https://pytorch.org/'), 'https://pytorch.org/');
  assert.equal(normalizeResourceUrl('sqlbolt.com'), 'https://sqlbolt.com/');
  assert.equal(normalizeResourceUrl('javascript:alert(1)'), null);
  assert.equal(normalizeResourceUrl('data:text/html,hi'), null);
  assert.equal(normalizeResourceUrl('not-a-url'), null);
  assert.equal(normalizeResourceUrl(''), null);

  const sanitized = sanitizeCustomResources({
    'mod-1.1': [
      { id: 'ok', title: 'Valid', url: 'https://youtu.be/abc', type: 'video', lang: 'ES' },
      { id: 'bad1', title: 'XSS', url: 'javascript:alert(1)', type: 'docs', lang: 'ES' },
      { id: 'bad2', title: '   ', url: 'https://example.com', type: 'docs', lang: 'ES' },
    ],
    'mod-1.2': 'not-an-array',
  });
  assert.equal(sanitized['mod-1.1'].length, 1);
  assert.equal(sanitized['mod-1.1'][0].id, 'ok');
  assert.equal(sanitized['mod-1.2'], undefined);
});

test('all 8 modules include exact Simple Icons tech slugs', () => {
  const expected = {
    'mod-1.1': ['gnubash'],
    'mod-1.2': ['git', 'github'],
    'mod-1.3': ['python'],
    'mod-1.4': ['numpy', 'pandas', 'jupyter'],
    'mod-2.1': ['postgresql'],
    'mod-2.2': ['streamlit'],
    'mod-3.1': ['scikitlearn'],
    'mod-3.2': ['pytorch', 'huggingface'],
  };

  for (const [modId, slugs] of Object.entries(expected)) {
    const mod = getModuleById(modId);
    assert.ok(mod, `missing module ${modId}`);
    assert.deepEqual(
      (mod.techs || []).map((t) => t.slug),
      slugs,
      `tech slugs mismatch for ${modId}`,
    );
  }
});

test('triangle wave breathing stays within 5%-12% with spatial offset', () => {
  let minObserved = Infinity;
  let maxObserved = -Infinity;
  for (let t = 0; t <= 10; t += 0.1) {
    for (const d of [0, 150, 400, 900]) {
      const val = computeBreathingOpen(t, d);
      assert.ok(val >= BREATH_MIN_OPEN - 1e-9 && val <= BREATH_MAX_OPEN + 1e-9);
      if (val < minObserved) minObserved = val;
      if (val > maxObserved) maxObserved = val;
    }
  }
  assert.ok(minObserved <= 0.055 && maxObserved >= 0.115);
  assert.notEqual(computeBreathingOpen(1.2, 0), computeBreathingOpen(1.2, 350));
});

test('spring-damper exhibits subtle rebound and settles within 1.8s', () => {
  const target = 0.085;
  let open = 0.48;
  let vel = 0;
  let wentBelowTarget = false;
  const dt = 1 / 60;

  for (let step = 0; step < 108; step += 1) {
    const next = stepSpringDamper(open, vel, target, dt);
    open = next.open;
    vel = next.vel;
    if (open < target - 0.005) wentBelowTarget = true;
  }

  assert.equal(wentBelowTarget, true, 'expected slight underdamped mechanical rebound');
  assert.ok(
    Math.abs(open - target) <= 0.015,
    `expected spring to settle within ±0.015 of ${target}, got ${open}`,
  );
});

test('pushWaveCapped strictly limits simultaneous active waves to 4', () => {
  const waves = [];
  for (let i = 1; i <= 7; i += 1) {
    pushWaveCapped(waves, { id: i });
  }
  assert.equal(waves.length, MAX_ACTIVE_WAVES);
  assert.deepEqual(
    waves.map((w) => w.id),
    [4, 5, 6, 7],
  );
});

test('getSyncedBreathFactor stays within [0, 1] and matches breathing frequency', () => {
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (let t = 0; t <= 10; t += 0.05) {
    const f = getSyncedBreathFactor(t);
    assert.ok(f >= -1e-9 && f <= 1 + 1e-9);
    if (f < minVal) minVal = f;
    if (f > maxVal) maxVal = f;
  }
  assert.ok(minVal <= 0.01 && maxVal >= 0.99);
  const period = (Math.PI * 2) / 1.5;
  assert.ok(Math.abs(getSyncedBreathFactor(0) - getSyncedBreathFactor(period)) < 1e-6);
});
