import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GameModals } from '../components/ui/GameModals';
import { RosterUnitCard } from '../components/ui/RosterUnitCard';
import { placeTowerAtAction, sendToTeamFromStudioAction } from './actions/matchActions';
import {
  CHARACTER_ROSTER,
  MAX_SPECIAL_TEAM_SLOTS,
  STAGE_ORDER,
  STAGES,
  gridCellToWorld,
  isSpecialUnitCategory,
} from './constants';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  SAVE_STORAGE_KEY,
  loadProgressSave,
  migrateRawSaveData,
  persistProgressSave,
  sanitizeSavedUnitCollection,
} from './persistence';
import {
  CENTELHAS_BOSS_FIRST_WIN,
  CENTELHAS_FIRST_CLEAR,
  CENTELHAS_PER_NEW_STAR,
  INITIAL_CENTELHAS,
  canAddUnitToSpecialTeam,
  canAddUnitToTeam,
  computeVictoryStars,
  doesStageHaveBoss,
  getUnitCategory,
  resolveStageVictoryRewards,
} from './rules';
import { createInitialSimState } from './simulation';
import { stepEnemiesAndParticles } from './simulation/stepEnemies';

const NOOP = () => {};

test('1. Novo save começa com 0 Centelhas e migração preserva saldos v4 sem zerar', () => {
  const fresh = loadProgressSave(null);
  assert.equal(fresh.schemaVersion, CURRENT_SAVE_SCHEMA_VERSION);
  assert.equal(fresh.centelhas, INITIAL_CENTELHAS);
  assert.equal(fresh.centelhas, 0);

  const v1Migrated = migrateRawSaveData(
    JSON.stringify({ schemaVersion: 1, maxUnlockedIndex: 4 }),
    null,
  );
  assert.equal(v1Migrated.centelhas, 0);
  assert.deepEqual(v1Migrated.stageProgress, {});

  const v4Raw = JSON.stringify({
    schemaVersion: 4,
    maxUnlockedIndex: 11,
    centelhas: 420,
    unlockedForms: { cipoalho: [1, 2], lamparim: [1] },
    activeForms: { cipoalho: 2, lamparim: 1 },
  });
  const v4Migrated = migrateRawSaveData(v4Raw, null);
  assert.equal(v4Migrated.schemaVersion, CURRENT_SAVE_SCHEMA_VERSION);
  assert.equal(v4Migrated.centelhas, 420);
  assert.equal(v4Migrated.maxUnlockedIndex, 11);
  assert.deepEqual(v4Migrated.unlockedForms?.cipoalho, [1, 2]);
});

test('2. Vitória concede Centelhas com idempotência por marco e bloqueia farm infinito no replay', () => {
  const stage1 = STAGE_ORDER[0];
  const stage10Boss = STAGE_ORDER[9];

  assert.equal(doesStageHaveBoss(stage1), false);
  assert.equal(doesStageHaveBoss(stage10Boss), true);

  assert.equal(computeVictoryStars(20, 0), 3);
  assert.equal(computeVictoryStars(15, 2), 2);
  assert.equal(computeVictoryStars(10, 4), 2);
  assert.equal(computeVictoryStars(9, 5), 1);

  // 1ª vitória na Fase 1 com 2 estrelas: 100 + 2*25 = 150
  const firstWin = resolveStageVictoryRewards({
    stageId: stage1,
    lives: 14,
    leakedCount: 2,
    currentCentelhas: 0,
    stageProgress: {},
  });
  assert.equal(firstWin.breakdown.starsEarned, 2);
  assert.equal(firstWin.breakdown.firstClearBonus, CENTELHAS_FIRST_CLEAR);
  assert.equal(firstWin.breakdown.newStarsBonus, 2 * CENTELHAS_PER_NEW_STAR);
  assert.equal(firstWin.breakdown.bossFirstWinBonus, 0);
  assert.equal(firstWin.breakdown.totalCentelhasEarned, 150);
  assert.equal(firstWin.nextCentelhas, 150);

  // Replay melhorando para 3 estrelas: ganha só +25 pela 3ª estrela nova
  const improvedStar = resolveStageVictoryRewards({
    stageId: stage1,
    lives: 20,
    leakedCount: 0,
    currentCentelhas: firstWin.nextCentelhas,
    stageProgress: firstWin.nextStageProgress,
  });
  assert.equal(improvedStar.breakdown.isFirstClear, false);
  assert.equal(improvedStar.breakdown.firstClearBonus, 0);
  assert.equal(improvedStar.breakdown.newStarsCount, 1);
  assert.equal(improvedStar.breakdown.newStarsBonus, 25);
  assert.equal(improvedStar.breakdown.totalCentelhasEarned, 25);
  assert.equal(improvedStar.nextCentelhas, 175);

  // Replay repetido após 3 estrelas: 0 Centelhas (sem farm)
  const replayZero = resolveStageVictoryRewards({
    stageId: stage1,
    lives: 20,
    leakedCount: 0,
    currentCentelhas: improvedStar.nextCentelhas,
    stageProgress: improvedStar.nextStageProgress,
  });
  assert.equal(replayZero.breakdown.totalCentelhasEarned, 0);
  assert.equal(replayZero.nextCentelhas, 175);

  // 1ª vitória em fase com chefe (Fase 10, 3★): 100 + 75 + 300 = 475
  const bossFirstWin = resolveStageVictoryRewards({
    stageId: stage10Boss,
    lives: 20,
    leakedCount: 0,
    currentCentelhas: replayZero.nextCentelhas,
    stageProgress: replayZero.nextStageProgress,
  });
  assert.equal(bossFirstWin.breakdown.bossFirstWinBonus, CENTELHAS_BOSS_FIRST_WIN);
  assert.equal(bossFirstWin.breakdown.totalCentelhasEarned, 475);
  assert.equal(bossFirstWin.nextCentelhas, 650);

  // Replay no chefe não repete bônus de chefe nem de 1ª vitória
  const bossReplay = resolveStageVictoryRewards({
    stageId: stage10Boss,
    lives: 20,
    leakedCount: 0,
    currentCentelhas: bossFirstWin.nextCentelhas,
    stageProgress: bossFirstWin.nextStageProgress,
  });
  assert.equal(bossReplay.breakdown.totalCentelhasEarned, 0);
  assert.equal(bossReplay.nextCentelhas, 650);

  // Persistência round-trip mantém stageProgress e centelhas
  const dump: Record<string, string> = {};
  const storage = {
    getItem: (k: string) => dump[k] ?? null,
    setItem: (k: string, v: string) => {
      dump[k] = v;
    },
  };
  assert.equal(
    persistProgressSave(
      {
        maxUnlockedIndex: 10,
        centelhas: bossFirstWin.nextCentelhas,
        stageProgress: bossFirstWin.nextStageProgress,
      },
      storage,
    ),
    true,
  );
  const reloaded = loadProgressSave(storage);
  assert.equal(reloaded.centelhas, 650);
  assert.equal(reloaded.stageProgress?.[stage10Boss]?.cleared, true);
  assert.equal(reloaded.stageProgress?.[stage10Boss]?.bestStars, 3);
  assert.equal(reloaded.stageProgress?.[stage10Boss]?.bossBonusClaimed, true);
  assert.ok(dump[SAVE_STORAGE_KEY]);
});

test('3. stepEnemiesAndParticles dispara onVictory no máximo uma vez por partida (inclusive Fase 50)', () => {
  const stage50 = STAGE_ORDER[STAGE_ORDER.length - 1];
  const sim = createInitialSimState(stage50);
  sim.waveActive = true;
  sim.waveIndex = STAGES[stage50].waves.length - 1;
  sim.spawnQueue = [];
  sim.enemies = [];

  let victoryCalls = 0;
  let lastUnlock: number | null | undefined;
  stepEnemiesAndParticles(sim, 0.016, {
    onVictory: (unlock: number | null) => {
      victoryCalls += 1;
      lastUnlock = unlock;
    },
  });
  // Simula um segundo tick antes da UI pausar
  sim.waveActive = true;
  stepEnemiesAndParticles(sim, 0.016, {
    onVictory: () => {
      victoryCalls += 1;
    },
  });

  assert.equal(victoryCalls, 1);
  assert.equal(lastUnlock, null);
});

test('4. Unidades de Elementares e Heróis são bloqueadas do time normal em regras, Estúdio, posicionamento e persistência', () => {
  const sim = createInitialSimState(STAGE_ORDER[0]);
  const normalUnits = sim.ownedUnits.filter(
    (u) => !isSpecialUnitCategory(getUnitCategory(CHARACTER_ROSTER.find((c) => c.id === u.characterId)!)),
  );
  const specialUnits = sim.ownedUnits.filter((u) =>
    isSpecialUnitCategory(getUnitCategory(CHARACTER_ROSTER.find((c) => c.id === u.characterId)!)),
  );
  assert.ok(normalUnits.length >= 2);
  assert.equal(specialUnits.length, 8); // 4 Elementares + 4 Heróis

  // Nenhuma unidade especial pode entrar no time normal via canAddUnitToTeam
  for (const sp of specialUnits) {
    const res = canAddUnitToTeam(sim.ownedUnits, [], sp.instanceId, []);
    assert.equal(res.allowed, false, `${sp.characterId} não pode entrar no time normal`);
    const spRes = canAddUnitToSpecialTeam(sim.ownedUnits, [], [], sp.instanceId);
    assert.equal(spRes.allowed, true, `${sp.characterId} deve ser aceito nos espaços especiais`);
  }

  // Estúdio .GLB não faz fallback de especial para teamUnitIds quando os 3 espaços especiais estão cheios
  const team = normalUnits.slice(0, 4).map((u) => u.instanceId);
  const fullSpecial = specialUnits.slice(0, MAX_SPECIAL_TEAM_SLOTS).map((u) => u.instanceId);
  const extraHero = specialUnits[MAX_SPECIAL_TEAM_SLOTS];
  const blockedStudio = sendToTeamFromStudioAction(
    sim,
    team,
    extraHero.characterId,
    fullSpecial,
  );
  assert.equal(blockedStudio.ok, false);
  assert.equal(blockedStudio.nextTeamUnitIds, undefined);

  // placeTowerAtAction com teamPools impede posicionar especial que não esteja em specialTeamUnitIds
  const buildCell = STAGES[sim.stageId].gridLayout.cells.find((c) => c.kind === 'build')!;
  const [bx, bz] = gridCellToWorld(buildCell.col, buildCell.row, STAGES[sim.stageId].gridLayout);
  const illegalPlace = placeTowerAtAction(
    sim,
    extraHero.instanceId,
    [...team, ...fullSpecial],
    bx,
    bz,
    true,
    { normalTeamUnitIds: team, specialTeamUnitIds: fullSpecial },
  );
  assert.equal(illegalPlace.placed, false);
  assert.equal(illegalPlace.sfx, 'error');

  // Migração de save legado com especiais em teamUnitIds:
  // - Move o primeiro para vaga livre em specialTeamUnitIds
  // - Devolve excedentes ao Banco preservando ownedUnits intacto
  const cipo = normalUnits.find((u) => u.characterId === 'cipoalho')!;
  const luna = specialUnits.find((u) => u.characterId === 'lunalito')!;
  const dobrim = specialUnits.find((u) => u.characterId === 'dobrim')!;
  const potira = specialUnits.find((u) => u.characterId === 'potira')!;
  const penumbrim = specialUnits.find((u) => u.characterId === 'penumbrim')!;

  const sanitized = sanitizeSavedUnitCollection({
    ownedUnits: [cipo, luna, dobrim, potira, penumbrim],
    teamUnitIds: [cipo.instanceId, potira.instanceId, penumbrim.instanceId],
    specialTeamUnitIds: [luna.instanceId, dobrim.instanceId],
  });
  assert.ok(sanitized);
  assert.deepEqual(sanitized.teamUnitIds, [cipo.instanceId]);
  assert.deepEqual(sanitized.specialTeamUnitIds, [
    luna.instanceId,
    dobrim.instanceId,
    potira.instanceId,
  ]);
  assert.equal(sanitized.ownedUnits.length, 5);
  assert.ok(sanitized.ownedUnits.some((u) => u.instanceId === penumbrim.instanceId));
});

test('5. UI exibe detalhamento de Centelhas na vitória e oculta botão Time em cards especiais', () => {
  const victoryHtml = renderToStaticMarkup(
    React.createElement(GameModals, {
      status: 'victory',
      stageName: 'Kenney Valley',
      stageNumber: 1,
      hasNextStage: true,
      waveReached: 8,
      totalWaves: 8,
      gold: 210,
      lives: 20,
      leakedCount: 0,
      capturedCount: 1,
      victoryReward: {
        stageId: STAGE_ORDER[0],
        starsEarned: 3,
        previousBestStars: 0,
        isFirstClear: true,
        firstClearBonus: 100,
        newStarsCount: 3,
        newStarsBonus: 75,
        isBossStage: false,
        bossFirstWinBonus: 0,
        replayBonus: 0,
        totalCentelhasEarned: 175,
        nextBalance: 175,
      },
      centelhasBalance: 175,
      muted: false,
      mentorEnabled: true,
      onToggleMute: NOOP,
      onToggleMentor: NOOP,
      onResetCamera: NOOP,
      onResume: NOOP,
      onRestart: NOOP,
      onNextStage: NOOP,
      onOpenStageSelector: NOOP,
    }),
  );
  assert.ok(victoryHtml.includes('+175 Centelhas'));
  assert.ok(victoryHtml.includes('1ª vitória da fase'));
  assert.ok(victoryHtml.includes('Estrelas novas (3★)'));
  assert.ok(victoryHtml.includes('175 Centelhas'));

  const sim = createInitialSimState(STAGE_ORDER[0]);
  const dobrim = sim.ownedUnits.find((u) => u.characterId === 'dobrim')!;
  const specialCardHtml = renderToStaticMarkup(
    React.createElement(RosterUnitCard, {
      unit: dobrim,
      copyNumber: 1,
      speciesTotalCount: 1,
      isFirstCardForSpecies: true,
      ownedUnits: sim.ownedUnits,
      teamUnitIds: [],
      specialTeamUnitIds: [],
      placedTowers: [],
      gold: 175,
      hasCustomGlb: false,
      showStudio: false,
      onToggleTeamMember: NOOP,
      onToggleSpecialTeamMember: NOOP,
      onRecruitAllyCopy: NOOP,
      onPromoteUnit: NOOP,
      onOpenUnitInStudio: NOOP,
    }),
  );
  assert.ok(specialCardHtml.includes('Escalar no Especial'));
  assert.equal(specialCardHtml.includes('>Time<'), false);
});
