import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE_ORDER, STAGES, gridCellToWorld } from './constants';
import { getEnemyAiStageBandConfig } from './data/enemyCombatConfig';
import { createEnemyForWave, getCharacterDef } from './rules';
import {
  createInitialSimState,
  stepSimulation,
} from './simulation';
import { stepEnemyAbilities } from './simulation/stepEnemyAbilities';
import { placeTowerAtAction, removeTowerAction } from './actions/matchActions';
import type { EnemyInstance, EnemyKind } from '../types/game';

function firstBuildPos(stageId: string): [number, number] {
  const layout = STAGES[stageId].gridLayout;
  const cell = layout.cells.find((c) => c.kind === 'build');
  assert.ok(cell, `Expected build cell on ${stageId}`);
  return gridCellToWorld(cell.col, cell.row, layout);
}

function hasSimultaneousWindup(enemy: EnemyInstance): boolean {
  return enemy.abilityPhase === 'windup' && enemy.attackPhase === 'windup';
}

function totalStageWaveHp(stageId: string): number {
  const stage = STAGES[stageId];
  let sum = 0;
  for (const wave of stage.waves) {
    for (const grp of wave.groups) {
      const sample = createEnemyForWave(grp.kind, wave.waveNumber, 'hp-probe', stageId);
      sum += sample.maxHp * grp.count;
    }
  }
  return sum;
}

function collectKindsOnStage(stageId: string): Set<EnemyKind> {
  const kinds = new Set<EnemyKind>();
  for (const wave of STAGES[stageId].waves) {
    for (const grp of wave.groups) {
      kinds.add(grp.kind);
    }
  }
  return kinds;
}

test('50-stage campaign HP progression increases smoothly without abrupt Stage 11 spike', () => {
  const stageHps = STAGE_ORDER.map((id) => totalStageWaveHp(id));
  for (let i = 1; i < stageHps.length; i += 1) {
    assert.ok(
      stageHps[i] >= stageHps[i - 1],
      `Stage ${i + 1} total HP (${stageHps[i]}) dipped below Stage ${i} (${stageHps[i - 1]})`,
    );
  }

  // Stage 11 transitions gradually without Wave-5 boss spike
  const stage11Wave5 = STAGES[STAGE_ORDER[10]].waves[4];
  assert.equal(Boolean(stage11Wave5.isBossWave), false);
  assert.ok(!stage11Wave5.groups.some((g) => g.kind === 'boss'));

  // Wave-5 boss returns at Stage 15+, Wave-8 double boss at Stage 20+
  assert.equal(STAGES[STAGE_ORDER[14]].waves[4].isBossWave, true);
  const stage20Wave8BossCount = STAGES[STAGE_ORDER[19]].waves[7].groups
    .filter((g) => g.kind === 'boss')
    .reduce((acc, g) => acc + g.count, 0);
  assert.equal(stage20Wave8BossCount, 2);

  // Counter-enemy debuts match stage bands
  assert.ok(collectKindsOnStage(STAGE_ORDER[4]).has('berranteiro'));
  assert.ok(!collectKindsOnStage(STAGE_ORDER[12]).has('escudeco'));
  assert.ok(collectKindsOnStage(STAGE_ORDER[13]).has('escudeco'));
  assert.ok(!collectKindsOnStage(STAGE_ORDER[16]).has('desatador'));
  assert.ok(collectKindsOnStage(STAGE_ORDER[17]).has('desatador'));
  assert.ok(!collectKindsOnStage(STAGE_ORDER[22]).has('quebra_selo'));
  assert.ok(collectKindsOnStage(STAGE_ORDER[23]).has('quebra_selo'));
  assert.ok(!collectKindsOnStage(STAGE_ORDER[28]).has('rastreiro'));
  assert.ok(collectKindsOnStage(STAGE_ORDER[29]).has('rastreiro'));
});

test('Enemy AI uses stage-band scaling, predictable windup->commit, and revalidates targets cleanly', () => {
  const band1 = getEnemyAiStageBandConfig(1);
  const band5 = getEnemyAiStageBandConfig(50);
  assert.equal(band1.initialDelayMult, 1);
  assert.ok(band5.initialDelayMult < band1.initialDelayMult);
  assert.ok(band5.abilityCooldownMult < band1.abilityCooldownMult);

  // Windup cancels cleanly if target tower is recalled mid-windup
  const simCancel = createInitialSimState(STAGE_ORDER[4]);
  simCancel.gold = 500;
  const unitId = simCancel.ownedUnits[0].instanceId;
  const [bx, bz] = firstBuildPos(simCancel.stageId);
  const placed = placeTowerAtAction(simCancel, unitId, [unitId], bx, bz, true);
  assert.equal(placed.placed, true);

  const berranteiro = createEnemyForWave('berranteiro', 5, 'berr-1', simCancel.stageId);
  berranteiro.x = bx + 0.8;
  berranteiro.z = bz;
  berranteiro.abilityCooldown = 0;
  simCancel.enemies = [berranteiro];
  simCancel.waveActive = true;

  stepEnemyAbilities(simCancel, 0.1);
  assert.equal(berranteiro.abilityPhase, 'windup');

  // Recall the only tower before windup finishes
  assert.equal(removeTowerAction(simCancel, placed.towerId!, {}), true);
  stepEnemyAbilities(simCancel, 0.1);
  assert.equal(berranteiro.abilityPhase, 'idle');
  assert.ok((berranteiro.abilityCooldown ?? 0) > 0);
});

test('Counter AI ignores fainted/captured units and camouflaged towers, and enforces mutual exclusion on Quebra-Selo', () => {
  const stageId = STAGE_ORDER[49];
  const sim = createInitialSimState(stageId);
  sim.gold = 900;
  const unitId = sim.ownedUnits[0].instanceId;
  const [bx, bz] = firstBuildPos(stageId);
  const placed = placeTowerAtAction(sim, unitId, [unitId], bx, bz, true);
  assert.equal(placed.placed, true);
  const tower = sim.placedTowers[0];

  // Camouflaged tower cannot trigger Quebra-Selo ability or attack
  tower.camouflageTimer = 3.0;
  const qsCamo = createEnemyForWave('quebra_selo', 8, 'qs-camo', stageId);
  qsCamo.x = bx + 0.9;
  qsCamo.z = bz;
  qsCamo.abilityCooldown = 0;
  qsCamo.attackCooldown = 0;
  sim.enemies = [qsCamo];
  sim.waveActive = true;

  stepSimulation(sim, 0.5, {});
  assert.equal(qsCamo.abilityPhase, 'idle');
  assert.equal(qsCamo.attackPhase, 'moving');

  // Uncamouflaged tower allows predictable Quebra-Selo windup -> pulse & attack mutual exclusion
  tower.camouflageTimer = 0;
  let observedMutualExclusion = true;
  let sawAbilityPulse = false;
  for (let i = 0; i < 60; i += 1) {
    stepSimulation(sim, 0.1, {});
    if (hasSimultaneousWindup(qsCamo)) {
      observedMutualExclusion = false;
    }
    if ((tower.auraInterferenceTimer ?? 0) > 0) {
      sawAbilityPulse = true;
    }
  }
  assert.equal(observedMutualExclusion, true);
  assert.equal(sawAbilityPulse, true);

  // Dead/captured enemy never activates ability or attack commit
  const qsDead = createEnemyForWave('quebra_selo', 8, 'qs-dead', stageId);
  qsDead.x = bx + 0.9;
  qsDead.z = bz;
  qsDead.abilityPhase = 'windup';
  qsDead.abilityWarningTimer = 0.05;
  qsDead.captured = true;
  qsDead.fainting = true;
  qsDead.hp = 0;
  tower.auraInterferenceTimer = 0;
  sim.enemies = [qsDead];
  stepEnemyAbilities(sim, 0.1);
  assert.equal(tower.auraInterferenceTimer ?? 0, 0);
  assert.ok(getCharacterDef('cipoalho').cost > 0);
});
