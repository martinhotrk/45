import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE_ORDER, STAGES, gridCellToWorld } from './constants';
import {
  ROOT_POST_IMMUNITY_SECONDS,
  createEnemyForWave,
  getCharacterDef,
  isPowerEvolutionActive,
  isUnitXpUpgradeReady,
  tryApplyRootToEnemy,
} from './rules';
import {
  chooseUnitPowerEvolutionAction,
  evolveUnitByXpAction,
  placeTowerAtAction,
  resolveCaptureChoiceAction,
} from './actions/matchActions';
import { applyBatchFourSpecialPower } from './rules/batchFourPowerRules';
import { awardEnemyKill } from './simulation/stepCombat';
import { createInitialSimState } from './simulation';
import { stepEnemiesAndParticles } from './simulation/stepEnemies';
import type { OwnedUnit } from '../types/game';

function getBuildPos(stageId: string, index: number): [number, number] {
  const layout = STAGES[stageId].gridLayout;
  const cells = layout.cells.filter((c) => c.kind === 'build');
  const cell = cells[index];
  assert.ok(cell, `Expected build cell #${index} on ${stageId}`);
  return gridCellToWorld(cell.col, cell.row, layout);
}

test('Cipoalho root immunity blocks back-to-back stunlock while preserving single root value', () => {
  const enemy = createEnemyForWave('scout', 15, 'root-probe', 'kenney-valley');

  const first = tryApplyRootToEnemy(enemy, 1.35);
  assert.equal(first.applied, true);
  assert.equal(enemy.stunType, 'root');
  assert.ok((enemy.stunTimer ?? 0) > 1.2);
  assert.equal(
    enemy.rootImmunityTimer,
    Number((1.35 + ROOT_POST_IMMUNITY_SECONDS).toFixed(4)),
  );

  // Overlapping/second Cipoalho root during immunity cannot refresh stun
  const prevTimer = enemy.stunTimer ?? 0;
  const second = tryApplyRootToEnemy(enemy, 1.35);
  assert.equal(second.applied, false);
  assert.equal(enemy.stunTimer, prevTimer);

  // Desatador still resists initial root by 40%
  const des = createEnemyForWave('desatador', 18, 'des-root', 'kenney-valley');
  const desRes = tryApplyRootToEnemy(des, 1.35);
  assert.equal(desRes.applied, true);
  assert.ok((des.stunTimer ?? 0) < 1.0);
});

test('Cipoalho economy cost (95) prevents double-Cipoalho opening at t=0', () => {
  const cipo = getCharacterDef('cipoalho');
  assert.equal(cipo.cost, 95);

  const stage15Id = STAGE_ORDER[14];
  const sim = createInitialSimState(stage15Id);
  const cipoUnit = sim.ownedUnits.find((u) => u.characterId === 'cipoalho')!;
  const extraCopy: OwnedUnit = {
    instanceId: 'unit-cipo-copy',
    characterId: 'cipoalho',
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  };
  sim.ownedUnits.push(extraCopy);
  const [bx0, bz0] = getBuildPos(stage15Id, 0);
  const [bx1, bz1] = getBuildPos(stage15Id, 1);

  const firstPlace = placeTowerAtAction(
    sim,
    cipoUnit.instanceId,
    [cipoUnit.instanceId, extraCopy.instanceId],
    bx0,
    bz0,
    true,
  );
  assert.equal(firstPlace.placed, true);
  assert.equal(sim.gold, 80);

  const secondPlace = placeTowerAtAction(
    sim,
    extraCopy.instanceId,
    [cipoUnit.instanceId, extraCopy.instanceId],
    bx1,
    bz1,
    true,
  );
  assert.equal(secondPlace.placed, false);
});

test('Combat kill XP & capture XP notify player without auto-evolving until manual confirmation', () => {
  const sim = createInitialSimState('kenney-valley');
  const [bx, bz] = getBuildPos('kenney-valley', 0);
  const unit = sim.ownedUnits[0];
  unit.xp = 90;
  unit.xpToNext = 100;

  placeTowerAtAction(sim, unit.instanceId, [unit.instanceId], bx, bz, true);

  const enemy = createEnemyForWave('armored', 1, 'xp-enemy', 'kenney-valley');
  enemy.damagedByUnitIds = [unit.instanceId];

  const notifiedUnits: string[] = [];
  awardEnemyKill(sim, enemy, {
    onXpUpgradeReady: (u) => notifiedUnits.push(u.instanceId),
  });

  const updated = sim.ownedUnits.find((u) => u.instanceId === unit.instanceId)!;
  assert.equal(updated.starLevel, 1, 'Kill XP must NOT auto-promote star level');
  assert.equal(isUnitXpUpgradeReady(updated), true);
  assert.deepEqual(notifiedUnits, [unit.instanceId]);

  // Duplicate capture XP also never auto-evolves
  updated.xp = 60;
  sim.pendingCaptureChoice = {
    token: 'cap-test',
    enemyId: 'e-cap',
    characterId: updated.characterId,
    waveNumber: 1,
    canRecruitCopy: false,
    existingUnitIds: [updated.instanceId],
  };
  const capRes = resolveCaptureChoiceAction(sim, 'cap-test', 'strengthen', updated.instanceId);
  assert.equal(capRes.evolved, false);
  assert.equal(capRes.upgradeReady, true);
  assert.equal(sim.ownedUnits[0].starLevel, 1);

  // Manual evolution promotes star at 0 gold
  const goldBefore = sim.gold;
  const evoRes = evolveUnitByXpAction(sim, updated.instanceId, true);
  assert.equal(evoRes.evolved, true);
  assert.equal(sim.gold, goldBefore);
  assert.equal(sim.ownedUnits[0].starLevel, 2);
});

test('Optional Batch 4 power evolution replaces base power exclusively when chosen', () => {
  const sim = createInitialSimState('kenney-valley');
  const melUnit: OwnedUnit = {
    instanceId: 'u-mel-test',
    characterId: 'melirio',
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  };
  sim.ownedUnits = [melUnit];
  const melDef = getCharacterDef('melirio');
  const melTower = {
    slotId: 'tw-mel',
    x: 0,
    y: 0.27,
    z: 0,
    unitInstanceId: melUnit.instanceId,
    characterId: 'melirio',
    cooldown: 0,
    energy: 0,
    hp: 150,
    maxHp: 150,
    shield: 0,
    maxShield: 0,
    incapacitated: false,
    hitFlashTimer: 0,
    animState: 'Idle' as const,
    animNonce: 1,
    facingYaw: 0,
    evolveAnimTimer: 0,
    targeting: 'first' as const,
  };
  sim.placedTowers = [melTower];
  const enemy = createEnemyForWave('scout', 1, 'en-mel', 'kenney-valley');
  enemy.x = 1;
  enemy.z = 0;
  sim.enemies = [enemy];

  // Deferring keeps base power active
  assert.equal(isPowerEvolutionActive(melUnit, melDef), false);
  const goldBeforeBase = sim.gold;
  applyBatchFourSpecialPower(sim, melTower, melUnit, melDef, enemy, 15, 3, {}, () => {});
  assert.equal(sim.gold, goldBeforeBase + 12);
  assert.equal(melTower.shield, 0);

  // Choosing replaces base power cleanly (no nectar gold/floral bed anymore)
  chooseUnitPowerEvolutionAction(sim, melUnit.instanceId, melDef.powerEvolution!.id);
  const evolvedUnit = sim.ownedUnits[0];
  sim.hazardZones = [];
  const goldBeforeEvo = sim.gold;
  applyBatchFourSpecialPower(sim, melTower, evolvedUnit, melDef, enemy, 15, 3, {}, () => {});
  assert.equal(sim.gold, goldBeforeEvo);
  assert.equal(sim.hazardZones.length, 0);
  assert.ok((melTower.shield ?? 0) > 0);

  // Stepping simulation ticks post-root immunity cleanly
  stepEnemiesAndParticles(sim, 0.2, {});
});
