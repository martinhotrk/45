import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHARACTER_ROSTER,
  INITIAL_CAPTURE_CHARGES,
  INITIAL_GOLD,
  STAGE_ORDER,
} from './constants';
import {
  createInitialOwnedUnits,
  createInitialTeamIds,
} from './simulation/initState';
import {
  computeCaptureOverview,
  computeLobbyMetrics,
  computeLobbyShowcaseIds,
  computeTeamSynergyPreview,
} from './rules/lobbyRules';
import {
  loadUiSettings,
  persistUiSettings,
  UI_SETTINGS_STORAGE_KEY,
} from './useUiSettingsState';

test('computeLobbyMetrics derives real chapter, unlock, economy, capture and roster capacity values', () => {
  const owned = createInitialOwnedUnits();
  const base = computeLobbyMetrics({
    stageId: 'kenney-valley',
    maxUnlockedIndex: 0,
    gold: INITIAL_GOLD,
    captureCharges: INITIAL_CAPTURE_CHARGES,
    ownedUnits: owned,
  });

  assert.equal(base.chapterNumber, 1);
  assert.equal(base.chapterTitle, 'Vale Clássico');
  assert.equal(base.stageNumber, 1);
  assert.equal(base.totalStages, STAGE_ORDER.length);
  assert.equal(base.unlockedStagesCount, 1);
  assert.equal(base.totalChapters, 5);
  assert.equal(base.gold, INITIAL_GOLD);
  assert.equal(base.captureCharges, INITIAL_CAPTURE_CHARGES);
  assert.equal(base.capturedUnitsCount, 0);
  assert.equal(base.capturedSpeciesCount, 0);
  assert.equal(base.totalCapturableSpecies, 3);
  assert.equal(base.ownedSpeciesCount, 17);
  assert.equal(base.totalRosterSpecies, CHARACTER_ROSTER.length);

  // After capturing Tiquim (including 1 duplicate copy) and advancing to stage 12
  const updatedOwned = [
    ...owned,
    {
      instanceId: 'unit-cap-1',
      characterId: 'tiquim-cap',
      starLevel: 1 as const,
      xp: 0,
      xpToNext: 100,
      capturedFromWave: 2,
    },
    {
      instanceId: 'unit-cap-2',
      characterId: 'tiquim-cap',
      starLevel: 1 as const,
      xp: 0,
      xpToNext: 100,
      capturedFromWave: 4,
    },
  ];

  const progressed = computeLobbyMetrics({
    stageId: STAGE_ORDER[11],
    maxUnlockedIndex: 11,
    gold: 245,
    captureCharges: 1,
    ownedUnits: updatedOwned,
  });

  assert.equal(progressed.chapterNumber, 2);
  assert.equal(progressed.stageNumber, 12);
  assert.equal(progressed.unlockedStagesCount, 12);
  assert.equal(progressed.gold, 245);
  assert.equal(progressed.captureCharges, 1);
  assert.equal(progressed.capturedUnitsCount, 2);
  assert.equal(progressed.capturedSpeciesCount, 1);
  assert.equal(progressed.ownedSpeciesCount, 18);
  assert.equal(progressed.ownedInstanceCount, 19);
});

test('computeTeamSynergyPreview counts distinct faction species in equipped slots', () => {
  const owned = createInitialOwnedUnits();
  const teamIds = createInitialTeamIds(owned); // cipoalho (Fera), lamparim (Místico), conchelo (Aço), zunzal (Fera), bumbatu (Combate), birutim (Combate)
  const routes = computeTeamSynergyPreview(owned, teamIds, []);

  const fera = routes.find((r) => r.faction === 'Fera');
  const combate = routes.find((r) => r.faction === 'Combate');
  const mistico = routes.find((r) => r.faction === 'Místico');

  assert.ok(fera && combate && mistico);
  assert.equal(fera.activeSynergy.count, 2);
  assert.equal(fera.activeSynergy.tier, 2);
  assert.equal(combate.activeSynergy.count, 2);
  assert.equal(combate.activeSynergy.tier, 2);
  assert.equal(mistico.activeSynergy.count, 1);
  assert.equal(mistico.activeSynergy.tier, 0);
});

test('computeCaptureOverview distinguishes charges from captured variants and tracks highest star', () => {
  const owned = [
    ...createInitialOwnedUnits(),
    {
      instanceId: 'unit-cap-assovio',
      characterId: 'assovio-cap',
      starLevel: 2 as const,
      xp: 40,
      xpToNext: 240,
      capturedFromWave: 3,
    },
  ];
  const overview = computeCaptureOverview(owned, 2);
  assert.equal(overview.captureCharges, 2);
  assert.equal(overview.capturedUnitsCount, 1);
  assert.equal(overview.capturedSpeciesCount, 1);
  assert.equal(overview.totalCapturableSpecies, 3);
  const assovio = overview.capturables.find((c) => c.def.id === 'assovio-cap');
  assert.equal(assovio?.copiesOwned, 1);
  assert.equal(assovio?.highestStar, 2);
});

test('computeLobbyShowcaseIds returns 4 distinct guardian ids prioritizing active team', () => {
  const owned = createInitialOwnedUnits();
  const teamIds = createInitialTeamIds(owned);
  const showcase = computeLobbyShowcaseIds(owned, teamIds, []);
  assert.equal(showcase.length, 4);
  assert.equal(new Set(showcase).size, 4);
});

test('ui settings persistence round-trips safely and rejects corrupted payloads', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };

  assert.deepEqual(loadUiSettings(mockStorage), {
    muted: false,
    mentorEnabled: true,
    speedMultiplier: 1,
    autoWave: false,
  });

  persistUiSettings(
    {
      muted: true,
      mentorEnabled: false,
      speedMultiplier: 2,
      autoWave: true,
    },
    mockStorage,
  );

  assert.deepEqual(loadUiSettings(mockStorage), {
    muted: true,
    mentorEnabled: false,
    speedMultiplier: 2,
    autoWave: true,
  });

  store.set(UI_SETTINGS_STORAGE_KEY, '{corrupted-json');
  assert.deepEqual(loadUiSettings(mockStorage), {
    muted: false,
    mentorEnabled: true,
    speedMultiplier: 1,
    autoWave: false,
  });
});
