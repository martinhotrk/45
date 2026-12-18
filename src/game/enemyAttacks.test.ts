import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DUPLICATE_CAPTURE_GOLD,
  DUPLICATE_CAPTURE_XP,
  ENEMY_ATTACK_PROFILES,
  MAX_COMMON_ATTACKERS_PER_TOWER,
  RECALL_REFUND_RATIO,
  STAGE_ORDER,
  STAGES,
  WAVE_RECOVERY_LIVING_RATIO,
  WAVE_REVIVE_INCAPACITATED_RATIO,
  gridCellToWorld,
} from './constants';
import {
  captureEnemyAction,
  placeTowerAtAction,
  removeTowerAction,
  resolveCaptureChoiceAction,
} from './actions/matchActions';
import { resetSimForStage } from './actions/matchLifecycle';
import {
  applyDamageToGuardian,
  canCaptureEnemy,
  computeActiveSynergies,
  computeGuardianMaxHp,
  computeSupportAuraForSlot,
  createEnemyForWave,
  getCharacterDef,
  samplePathPosition,
} from './rules';
import { createInitialSimState, stepSimulation } from './simulation';
import { awardEnemyKill } from './simulation/stepCombat';
import {
  countCommonAttackersOnSlot,
  stepEnemyAttacksAndProjectiles,
} from './simulation/stepEnemyAttacks';
import type { PlacedTower } from '../types/game';

function placeUnitOnFirstBuildTile(
  s: ReturnType<typeof createInitialSimState>,
  characterId: string,
  cellFilter?: (col: number, row: number) => boolean,
): PlacedTower {
  s.gold = 500;
  const unit = s.ownedUnits.find((u) => u.characterId === characterId);
  assert.ok(unit, `Expected owned unit ${characterId}`);
  const layout = STAGES[s.stageId].gridLayout;
  const cells = layout.cells.filter((c) => c.kind === 'build');
  for (const c of cells) {
    if (cellFilter && !cellFilter(c.col, c.row)) continue;
    const [wx, wz] = gridCellToWorld(c.col, c.row, layout);
    const res = placeTowerAtAction(s, unit.instanceId, [unit.instanceId], wx, wz, true);
    if (res.placed && res.towerId) {
      const tower = s.placedTowers.find((t) => t.slotId === res.towerId);
      assert.ok(tower);
      return tower;
    }
  }
  throw new Error(`Could not find valid build tile for ${characterId}`);
}

test('1. Inimigo na rota ataca criatura no alcance e reduz HP sem alterar energy', () => {
  const s = createInitialSimState('kenney-valley');
  const tower = placeUnitOnFirstBuildTile(s, 'cipoalho', (col, row) => col === 1 && row === 2);
  const initialHp = tower.hp;
  tower.energy = 2;

  const enemy = createEnemyForWave('scout', 1, 'en-att-1', s.stageId);
  const pathPos = samplePathPosition(0.01, s.stageId);
  enemy.pathProgress = 0.01;
  enemy.x = pathPos.x;
  enemy.y = pathPos.y;
  enemy.z = pathPos.z;
  s.enemies = [enemy];

  // Garante proximidade dentro do alcance do Tiquim
  const dist = Math.hypot(tower.x - enemy.x, tower.z - enemy.z);
  assert.ok(dist <= ENEMY_ATTACK_PROFILES.scout.range);

  for (let i = 0; i < 45; i++) {
    stepEnemyAttacksAndProjectiles(s, 0.02, {});
  }

  assert.ok(tower.hp < initialHp, `HP deveria cair de ${initialHp}, atual=${tower.hp}`);
  assert.equal(tower.energy, 2, 'Energy especial não pode ser convertida em vida nem alterada por dano');
});

test('2. Inimigo não ataca criatura fora do alcance do seu perfil', () => {
  const s = createInitialSimState('kenney-valley');
  const tower = placeUnitOnFirstBuildTile(s, 'zunzal', (col, row) => col === 7 && row === 2);
  const initialHp = tower.hp;

  const enemy = createEnemyForWave('scout', 1, 'en-far', s.stageId);
  const start = samplePathPosition(0.02, s.stageId);
  enemy.pathProgress = 0.02;
  enemy.x = start.x;
  enemy.y = start.y;
  enemy.z = start.z;
  s.enemies = [enemy];

  const dist = Math.hypot(tower.x - enemy.x, tower.z - enemy.z);
  assert.ok(dist > ENEMY_ATTACK_PROFILES.scout.range + 1.0);

  for (let i = 0; i < 50; i++) {
    stepEnemyAttacksAndProjectiles(s, 0.02, {});
  }

  assert.equal(tower.hp, initialHp);
  assert.equal(enemy.attackPhase, 'moving');
});

test('3. Inimigo retoma o movimento se o alvo for recolhido durante preparo do golpe', () => {
  const s = createInitialSimState('kenney-valley');
  const tower = placeUnitOnFirstBuildTile(s, 'cipoalho', (col, row) => col === 1 && row === 2);
  const enemy = createEnemyForWave('armored', 1, 'en-resume', s.stageId);
  const pos = samplePathPosition(0.01, s.stageId);
  enemy.pathProgress = 0.01;
  enemy.x = pos.x;
  enemy.y = pos.y;
  enemy.z = pos.z;
  s.enemies = [enemy];

  stepSimulation(s, 0.05, {});
  assert.equal(enemy.attackPhase, 'windup');
  const progressDuringWindup = enemy.pathProgress;

  // Recolhe o guardião antes da fase de commit
  assert.equal(removeTowerAction(s, tower.slotId, {}), true);

  stepSimulation(s, 0.05, {});
  assert.equal(enemy.attackPhase, 'moving');
  stepSimulation(s, 0.2, {});
  assert.ok(enemy.pathProgress > progressDuringWindup, 'Inimigo deve voltar a avançar na rota');
});

test('4. Limite máximo de atacantes comuns simultâneos impede excesso na mesma torre', () => {
  const s = createInitialSimState('kenney-valley');
  const tower = placeUnitOnFirstBuildTile(s, 'bumbatu', (col, row) => col === 1 && row === 2);
  const pos = samplePathPosition(0.01, s.stageId);

  const enemies = [1, 2, 3, 4].map((idx) => {
    const en = createEnemyForWave('scout', 1, `en-cap-${idx}`, s.stageId);
    en.pathProgress = 0.01;
    en.x = pos.x;
    en.y = pos.y;
    en.z = pos.z;
    return en;
  });
  s.enemies = enemies;

  stepEnemyAttacksAndProjectiles(s, 0.02, {});

  const attackers = countCommonAttackersOnSlot(s.enemies, tower.slotId);
  assert.equal(attackers, MAX_COMMON_ATTACKERS_PER_TOWER);
  const stillMoving = s.enemies.filter((e) => e.attackPhase === 'moving');
  assert.equal(stillMoving.length, 2, 'Os excedentes devem seguir pela rota');
});

test('5. Criatura incapacitada (0 HP) para de atacar, perde aura de suporte e não é alvo até a próxima onda', () => {
  const s = createInitialSimState('kenney-valley');
  const supportTower = placeUnitOnFirstBuildTile(s, 'birutim', (col, row) => col === 1 && row === 2);
  const allyTower = placeUnitOnFirstBuildTile(s, 'cipoalho', (col, row) => col === 2 && row === 2);

  assert.ok(computeSupportAuraForSlot(allyTower.slotId, s.placedTowers, s.ownedUnits) > 0);

  applyDamageToGuardian(s, supportTower.unitInstanceId, supportTower.maxHp + 50, {});
  assert.equal(supportTower.hp, 0);
  assert.equal(supportTower.incapacitated, true);
  assert.equal(supportTower.animState, 'Faint');
  assert.equal(computeSupportAuraForSlot(allyTower.slotId, s.placedTowers, s.ownedUnits), 0);

  const syns = computeActiveSynergies(s.placedTowers);
  assert.equal(syns.find((sy) => sy.faction === 'Combate')?.count ?? 0, 0);

  // Recolher um incapacitado e tentar reposicionar na mesma onda é bloqueado
  assert.equal(removeTowerAction(s, supportTower.slotId, {}), true);
  const [wx, wz] = gridCellToWorld(1, 2, STAGES[s.stageId].gridLayout);
  const redeploy = placeTowerAtAction(
    s,
    supportTower.unitInstanceId,
    [supportTower.unitInstanceId],
    wx,
    wz,
    true,
  );
  assert.equal(redeploy.placed, false);
});

test('6. Recolher não cura dano nem cancela ataque já iniciado (commit ou projétil de Assovio em voo)', () => {
  const s = createInitialSimState('kenney-valley');
  const tower = placeUnitOnFirstBuildTile(s, 'zunzal', (col, row) => col === 1 && row === 2);
  const wisp = createEnemyForWave('wisp', 1, 'wisp-1', s.stageId);
  const pos = samplePathPosition(0.01, s.stageId);
  wisp.pathProgress = 0.01;
  wisp.x = pos.x;
  wisp.y = pos.y;
  wisp.z = pos.z;
  s.enemies = [wisp];

  // Avança até disparar projétil do Assovio
  for (let i = 0; i < 45; i++) {
    stepEnemyAttacksAndProjectiles(s, 0.02, {});
    if (s.enemyProjectiles.length > 0) break;
  }
  assert.ok(s.enemyProjectiles.length > 0, 'Assovio deve lançar projétil após commit');

  // Recolhe antes do projétil atingir
  const hpBeforeHit = tower.hp;
  assert.equal(removeTowerAction(s, tower.slotId, {}), true);

  for (let i = 0; i < 40; i++) {
    stepEnemyAttacksAndProjectiles(s, 0.02, {});
  }

  const stored = s.unitHealthByInstanceId[tower.unitInstanceId];
  assert.ok(stored && stored.hp < hpBeforeHit, 'Dano do projétil já lançado deve aplicar mesmo após recolher');

  // Reposiciona na mesma onda: mantém dano sofrido!
  s.gold += 300;
  const [wx, wz] = gridCellToWorld(1, 2, STAGES[s.stageId].gridLayout);
  const redeploy = placeTowerAtAction(
    s,
    tower.unitInstanceId,
    [tower.unitInstanceId],
    wx,
    wz,
    true,
  );
  assert.equal(redeploy.placed, true);
  const newTower = s.placedTowers.find((t) => t.slotId === redeploy.towerId)!;
  assert.equal(newTower.hp, stored.hp);
});

test('7. Bordão possui golpe em área com aviso claro (windup) antes do impacto e reage a recolhimento', () => {
  const s = createInitialSimState('kenney-valley');
  const t1 = placeUnitOnFirstBuildTile(s, 'cipoalho', (col, row) => col === 1 && row === 2);
  const t2 = placeUnitOnFirstBuildTile(s, 'lamparim', (col, row) => col === 2 && row === 2);
  const boss = createEnemyForWave('boss', 1, 'boss-aoe', s.stageId);
  const pos = samplePathPosition(0.11, s.stageId);
  boss.pathProgress = 0.11;
  boss.x = pos.x;
  boss.y = pos.y;
  boss.z = pos.z;
  s.enemies = [boss];

  let telegraphed = false;
  stepEnemyAttacksAndProjectiles(s, 0.02, {
    onBossTelegraph: () => {
      telegraphed = true;
    },
  });

  assert.equal(telegraphed, true);
  assert.equal(boss.attackPhase, 'windup');
  assert.ok(boss.attackAoeX !== undefined && boss.attackAoeZ !== undefined);
  assert.equal(t1.hp, t1.maxHp, 'Durante windup inicial, dano ainda não caiu');

  const hp1Before = t1.hp;
  const hp2Before = t2.hp;
  // Completa windup + commit
  for (let i = 0; i < 85; i++) {
    stepEnemyAttacksAndProjectiles(s, 0.02, {});
  }

  assert.ok(t1.hp < hp1Before, 'AoE do Bordão deve atingir o primeiro guardião');
  assert.ok(t2.hp < hp2Before, 'AoE do Bordão deve atingir guardião vizinho dentro do raio');

  // Reação do jogador: recolher alvo durante aviso cancela o golpe de área e chefe retoma rota
  boss.attackCooldown = 0;
  stepEnemyAttacksAndProjectiles(s, 0.02, {});
  assert.equal(boss.attackPhase, 'windup');
  removeTowerAction(s, t1.slotId, {});
  removeTowerAction(s, t2.slotId, {});
  stepEnemyAttacksAndProjectiles(s, 0.02, {});
  assert.equal(boss.attackPhase, 'moving');
});

test('8. Recuperação entre ondas cura vivos (35%) e revive incapacitados (55%), e reset zera estados', () => {
  const s = createInitialSimState('kenney-valley');
  const living = placeUnitOnFirstBuildTile(s, 'bumbatu', (col, row) => col === 1 && row === 2);
  const fallen = placeUnitOnFirstBuildTile(s, 'birutim', (col, row) => col === 2 && row === 2);

  applyDamageToGuardian(s, living.unitInstanceId, 80, {});
  applyDamageToGuardian(s, fallen.unitInstanceId, fallen.maxHp + 40, {});
  assert.equal(fallen.incapacitated, true);

  const livingHpDamaged = living.hp;
  s.waveActive = true;
  s.spawnQueue = [];
  s.enemies = [];
  stepSimulation(s, 0.016, {});

  const expectedLiving = Math.min(
    living.maxHp,
    livingHpDamaged + Math.round(living.maxHp * WAVE_RECOVERY_LIVING_RATIO),
  );
  const expectedRevived = Math.round(fallen.maxHp * WAVE_REVIVE_INCAPACITATED_RATIO);
  assert.equal(living.hp, expectedLiving);
  assert.equal(fallen.incapacitated, false);
  assert.equal(fallen.hp, expectedRevived);
  assert.equal(fallen.animState, 'Idle');

  const reset = resetSimForStage('kenney-valley');
  assert.equal(Object.keys(reset.sim.unitHealthByInstanceId).length, 0);
  assert.equal(reset.sim.leakedCount, 0);
});

test('9. Os 4 tipos de inimigos possuem perfis distintos configurados por papel e classes têm vida proporcional', () => {
  const { scout, wisp, armored, boss } = ENEMY_ATTACK_PROFILES;
  assert.ok(wisp.range > scout.range && wisp.attackMode === 'ranged');
  assert.ok(armored.damage > scout.damage && armored.windupDuration > scout.windupDuration);
  assert.ok(boss.attackMode === 'boss_aoe' && (boss.aoeRadius ?? 0) > 1.2);
  assert.ok(boss.windupDuration >= 1.0);

  const heavyHp = computeGuardianMaxHp(getCharacterDef('bumbatu'), 1);
  const supportHp = computeGuardianMaxHp(getCharacterDef('birutim'), 1);
  assert.ok(heavyHp > supportHp, 'Caçador de Pesados deve ter mais HP que Suporte de Campo');
});

test('10. Apenas atacantes ganham XP, captura não duplica banco, leakedCount conta invasões e 50 fases seguem válidas', () => {
  assert.ok(STAGE_ORDER.length >= 50);

  // Apenas quem causou dano recebe XP
  const s = createInitialSimState('kenney-valley');
  const attacker = placeUnitOnFirstBuildTile(s, 'cipoalho', (col, row) => col === 1 && row === 2);
  const idleTower = placeUnitOnFirstBuildTile(s, 'zunzal', (col, row) => col === 7 && row === 2);
  const target = createEnemyForWave('scout', 1, 'en-xp', s.stageId);
  target.damagedByUnitIds = [attacker.unitInstanceId];
  s.enemies = [target];
  awardEnemyKill(s, target, {});

  const attUnit = s.ownedUnits.find((u) => u.instanceId === attacker.unitInstanceId)!;
  const idleUnit = s.ownedUnits.find((u) => u.instanceId === idleTower.unitInstanceId)!;
  assert.ok(attUnit.xp > 0, 'Guardião que atacou deve ganhar XP');
  assert.equal(idleUnit.xp, 0, 'Guardião ocioso NÃO deve ganhar XP');

  // Reembolso mais restrito ao recolher
  const goldBeforeRecall = s.gold;
  const cipoCost = getCharacterDef('cipoalho').cost;
  removeTowerAction(s, attacker.slotId, {});
  assert.equal(s.gold - goldBeforeRecall, Math.round(cipoCost * RECALL_REFUND_RATIO));

  // Captura repetida fortalece existente em vez de duplicar no Banco
  const cap1 = createEnemyForWave('scout', 1, 'cap-first', s.stageId);
  cap1.hp = Math.floor(cap1.maxHp * 0.2);
  const cap2 = createEnemyForWave('scout', 1, 'cap-second', s.stageId);
  cap2.hp = Math.floor(cap2.maxHp * 0.2);
  s.enemies = [cap1, cap2];
  assert.equal(canCaptureEnemy(cap1, s.captureCharges), true);

  captureEnemyAction(s, cap1.id, true);
  const countAfterFirst = s.ownedUnits.filter((u) => u.characterId === 'tiquim-cap').length;
  assert.equal(countAfterFirst, 1);

  const goldBeforeDup = s.gold;
  const dupRes = captureEnemyAction(s, cap2.id, true);
  assert.equal(dupRes.captured, true);
  assert.ok(dupRes.pendingChoice);
  resolveCaptureChoiceAction(
    s,
    dupRes.pendingChoice.token,
    'strengthen',
    dupRes.pendingChoice.existingUnitIds[0],
  );
  const countAfterSecond = s.ownedUnits.filter((u) => u.characterId === 'tiquim-cap').length;
  assert.equal(countAfterSecond, 1, 'Modo fortalecer não duplica criatura no banco');
  const existingCap = s.ownedUnits.find((u) => u.characterId === 'tiquim-cap')!;
  assert.equal(existingCap.xp, DUPLICATE_CAPTURE_XP);
  assert.equal(s.gold - goldBeforeDup, DUPLICATE_CAPTURE_GOLD);

  // Contagem de invasões (leakedCount) + aumento de HP nas ondas 2+
  const wave1Hp = createEnemyForWave('scout', 1, 'w1', s.stageId).maxHp;
  const wave3Hp = createEnemyForWave('scout', 3, 'w3', s.stageId).maxHp;
  assert.ok(wave3Hp > wave1Hp * 1.7);

  const invader = createEnemyForWave('armored', 1, 'inv-1', s.stageId);
  invader.pathProgress = 0.999;
  s.enemies = [invader];
  stepSimulation(s, 0.2, {});
  assert.equal(s.leakedCount, 1);
});
