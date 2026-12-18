import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, gridCellToWorld } from './constants';
import {
  POTIRA_ATTACK_SPEED,
  POTIRA_COST,
  POTIRA_ID,
  POTIRA_MAX_ENERGY,
  POTIRA_RANGE,
} from './data/potiraConfig';
import { sendToTeamFromStudioAction, placeTowerAtAction } from './actions/matchActions';
import {
  applySpecialPowerOnHit,
  createEnemyForWave,
  getCharacterDef,
  getUnitCategory,
} from './rules';
import { createInitialSimState } from './simulation/initState';
import { stepTowersAndProjectiles } from './simulation/stepCombat';
import { stepEnemiesAndParticles } from './simulation/stepEnemies';
import type { PlacedTower } from '../types/game';

function makePotiraTower(x: number, z: number, unitInstanceId: string): PlacedTower {
  return {
    slotId: 'tw-potira',
    x,
    y: 0.27,
    z,
    unitInstanceId,
    characterId: POTIRA_ID,
    cooldown: 0,
    energy: 0,
    hp: 160,
    maxHp: 160,
    incapacitated: false,
    animState: 'Idle',
    animNonce: 0,
    facingYaw: 0,
    evolveAnimTimer: 0,
    targeting: 'first',
  };
}

test('Potira integrates into roster as Heróis archer with unique range and team deployment', () => {
  const def = getCharacterDef(POTIRA_ID);
  assert.equal(def.name, 'Potira');
  assert.equal(def.archetype, 'forest_archer');
  assert.equal(def.cost, POTIRA_COST);
  assert.equal(def.attackSpeed, POTIRA_ATTACK_SPEED);
  assert.equal(def.range, POTIRA_RANGE);
  assert.equal(def.maxEnergy, POTIRA_MAX_ENERGY);
  assert.equal(getUnitCategory(def), 'Heróis');
  assert.equal(def.specialPower?.kind, 'flecha_travessia');

  const sim = createInitialSimState('kenney-valley');
  const potiraOwned = sim.ownedUnits.find((u) => u.characterId === POTIRA_ID);
  assert.ok(potiraOwned, 'Potira deve iniciar no elenco desbloqueado do jogador');

  const team = sim.ownedUnits.slice(0, 6).map((u) => u.instanceId);
  const specialTeam: string[] = [];
  const sent = sendToTeamFromStudioAction(sim, team, POTIRA_ID, specialTeam);
  assert.equal(sent.ok, true);
  assert.ok(sent.nextSpecialTeamUnitIds?.includes(potiraOwned.instanceId));

  const buildCell = STAGES[sim.stageId].gridLayout.cells.find((c) => c.kind === 'build');
  assert.ok(buildCell);
  const [bx, bz] = gridCellToWorld(buildCell.col, buildCell.row, STAGES[sim.stageId].gridLayout);
  const placed = placeTowerAtAction(
    sim,
    potiraOwned.instanceId,
    team,
    bx,
    bz,
    true,
  );
  assert.equal(placed.placed, true);
  assert.equal(sim.gold, 175 - POTIRA_COST);
});

test('Potira basic attack spawns arrow projectiles and Flecha de Travessia pierces aligned enemies without hitting off-axis enemies', () => {
  const sim = createInitialSimState('kenney-valley');
  const potiraOwned = sim.ownedUnits.find((u) => u.characterId === POTIRA_ID)!;
  const tower = makePotiraTower(0, 0, potiraOwned.instanceId);
  sim.placedTowers = [tower];

  // Primeiro disparo: ataque básico ('arrow')
  const leadEnemy = createEnemyForWave('armored', 1, 'en-lead', sim.stageId);
  leadEnemy.x = 0;
  leadEnemy.z = 2.0;
  leadEnemy.pathProgress = 0.4;
  leadEnemy.hp = 500;
  leadEnemy.maxHp = 500;

  const secondAligned = createEnemyForWave('armored', 1, 'en-aligned-2', sim.stageId);
  secondAligned.x = 0.2;
  secondAligned.z = 3.6;
  secondAligned.pathProgress = 0.25;
  secondAligned.hp = 500;
  secondAligned.maxHp = 500;

  const thirdAligned = createEnemyForWave('armored', 1, 'en-aligned-3', sim.stageId);
  thirdAligned.x = -0.15;
  thirdAligned.z = 4.1;
  thirdAligned.pathProgress = 0.15;
  thirdAligned.hp = 500;
  thirdAligned.maxHp = 500;

  const offAxis = createEnemyForWave('armored', 1, 'en-offaxis', sim.stageId);
  offAxis.x = 1.45;
  offAxis.z = 2.2;
  offAxis.pathProgress = 0.2;
  offAxis.hp = 500;
  offAxis.maxHp = 500;

  const tooFar = createEnemyForWave('armored', 1, 'en-toofar', sim.stageId);
  tooFar.x = 0;
  tooFar.z = 5.2;
  tooFar.pathProgress = 0.1;
  tooFar.hp = 500;
  tooFar.maxHp = 500;

  sim.enemies = [leadEnemy, secondAligned, thirdAligned, offAxis, tooFar];

  const shotIds: string[] = [];
  stepTowersAndProjectiles(sim, 0.016, {
    onShot: (_el, charId) => {
      if (charId) shotIds.push(charId);
    },
  });

  assert.equal(shotIds[0], POTIRA_ID);
  assert.equal(sim.projectiles.length, 1);
  assert.equal(sim.projectiles[0].kind, 'arrow');
  assert.equal(sim.projectiles[0].isSpecial, false);
  assert.equal(tower.animState, 'Attack_Basic');
  assert.ok(tower.cooldown > 2.0, 'Recarga base do Potira próxima de ~2,2s');

  // Carrega energia cheia e dispara Flecha de Travessia
  sim.projectiles = [];
  tower.cooldown = 0;
  tower.energy = POTIRA_MAX_ENERGY;
  const specialIds: string[] = [];
  stepTowersAndProjectiles(sim, 0.016, {
    onSpecial: (_el, charId) => {
      if (charId) specialIds.push(charId);
    },
  });

  assert.equal(specialIds[0], POTIRA_ID);
  assert.equal(tower.animState, 'Attack_Special');
  assert.equal(sim.projectiles.length, 1);
  assert.equal(sim.projectiles[0].kind, 'arrow');
  assert.equal(sim.projectiles[0].isSpecial, true);
  assert.equal(sim.projectiles[0].splashRadius, 0);

  // Avança projétil até o impacto
  const leadHpBefore = leadEnemy.hp;
  const secondHpBefore = secondAligned.hp;
  const thirdHpBefore = thirdAligned.hp;
  const offAxisHpBefore = offAxis.hp;
  const tooFarHpBefore = tooFar.hp;

  for (let i = 0; i < 30 && sim.projectiles.length > 0; i++) {
    stepTowersAndProjectiles(sim, 0.05, {});
  }

  assert.ok(leadEnemy.hp < leadHpBefore, 'Alvo primário sofreu dano');
  assert.ok(secondAligned.hp < secondHpBefore, 'Segundo inimigo alinhado sofreu travessia');
  assert.ok(thirdAligned.hp < thirdHpBefore, 'Terceiro inimigo alinhado atrás sofreu travessia');
  assert.equal(offAxis.hp, offAxisHpBefore, 'Inimigo fora da linha reta não foi atingido');
  assert.equal(tooFar.hp, tooFarHpBefore, 'Inimigo além do alcance da travessia não foi atingido');

  const vfx = sim.powerVfx.find((v) => v.kind === 'flecha_travessia');
  assert.ok(vfx, 'Flecha de Travessia deve emitir VFX dedicado');
  assert.equal(vfx.intensity, 2);

  // Garantir que applySpecialPowerOnHit direto atinge exatamente os alinhados
  const testDef = getCharacterDef(POTIRA_ID);
  const directHits: string[] = [];
  applySpecialPowerOnHit(
    sim,
    tower,
    testDef,
    leadEnemy,
    56,
    {},
    (en) => directHits.push(en.id),
  );
  assert.deepEqual(directHits.sort(), ['en-aligned-2', 'en-aligned-3']);

  // Expira VFX corretamente após duração
  stepEnemiesAndParticles(sim, 1.0, {});
  assert.equal(
    sim.powerVfx.some((v) => v.kind === 'flecha_travessia'),
    false,
  );
});
