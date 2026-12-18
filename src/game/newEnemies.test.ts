import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, STAGE_ORDER, gridCellToWorld } from './constants';
import { SUSSURIO_HEAL_CONFIG } from './data/enemyCombatConfig';
import { captureEnemyAction, placeTowerAtAction } from './actions/matchActions';
import {
  canCaptureEnemy,
  createEnemyForWave,
  getEnemyLeakLives,
  isEnemyKindCapturable,
  samplePathPosition,
} from './rules';
import { createInitialSimState, stepSimulation } from './simulation';
import { awardEnemyKill, triggerEnemyFaint } from './simulation/stepCombat';
import { stepEnemyAttacksAndProjectiles } from './simulation/stepEnemyAttacks';
import { stepEnemyHealing } from './simulation/stepEnemyHealing';

test('1. Sussúrio canaliza cura com aviso (windup) em aliado ferido não-chefe e respeita maxHp', () => {
  const s = createInitialSimState('kenney-valley');
  const healer = createEnemyForWave('healer', 2, 'heal-1', s.stageId);
  const ally = createEnemyForWave('armored', 2, 'ally-1', s.stageId);
  const pos = samplePathPosition(0.15, s.stageId);

  healer.healCooldown = 0;
  healer.x = pos.x;
  healer.y = pos.y;
  healer.z = pos.z;

  ally.x = pos.x + 0.4;
  ally.y = pos.y;
  ally.z = pos.z;
  ally.hp = Math.floor(ally.maxHp * 0.4);
  const damagedHp = ally.hp;

  s.enemies = [healer, ally];

  // Entra em windup antes de curar
  stepEnemyHealing(s, 0.05);
  assert.equal(healer.healPhase, 'windup');
  assert.equal(healer.healTargetEnemyId, ally.id);
  assert.equal(ally.hp, damagedHp, 'Não deve curar antes de concluir windup');

  // Conclui windup
  for (let i = 0; i < 60; i++) {
    stepEnemyHealing(s, 0.02);
  }
  assert.equal(healer.healPhase, 'idle');
  assert.ok(ally.hp > damagedHp && ally.hp <= ally.maxHp);

  // Se quase cheio, nunca excede maxHp
  ally.hp = ally.maxHp - 3;
  ally.healStacksInWindow = 0;
  ally.healWindowTimer = 0;
  healer.healCooldown = 0;
  for (let i = 0; i < 65; i++) {
    stepEnemyHealing(s, 0.02);
  }
  assert.equal(ally.hp, ally.maxHp);
});

test('2. Sussúrio nunca cura a si mesmo, nem Bordão, mortos ou capturados', () => {
  const s = createInitialSimState('kenney-valley');
  const healer = createEnemyForWave('healer', 2, 'heal-self', s.stageId);
  const boss = createEnemyForWave('boss', 2, 'boss-1', s.stageId);
  const fainted = createEnemyForWave('scout', 2, 'dead-1', s.stageId);
  const pos = samplePathPosition(0.2, s.stageId);

  for (const en of [healer, boss, fainted]) {
    en.x = pos.x;
    en.y = pos.y;
    en.z = pos.z;
  }

  healer.healCooldown = 0;
  healer.hp = Math.floor(healer.maxHp * 0.5);
  boss.hp = Math.floor(boss.maxHp * 0.4);
  fainted.hp = Math.floor(fainted.maxHp * 0.4);
  fainted.fainting = true;

  const healerHp = healer.hp;
  const bossHp = boss.hp;
  const faintedHp = fainted.hp;

  s.enemies = [healer, boss, fainted];
  for (let i = 0; i < 80; i++) {
    stepEnemyHealing(s, 0.02);
  }

  assert.equal(healer.hp, healerHp, 'Sussúrio não cura a si mesmo');
  assert.equal(boss.hp, bossHp, 'Sussúrio não cura Bordão (chefe)');
  assert.equal(fainted.hp, faintedHp, 'Sussúrio não cura inimigo desmaiando');
});

test('3. Anti-stack impede cura infinita simultânea de múltiplos Sussúrios no mesmo alvo', () => {
  const s = createInitialSimState('kenney-valley');
  const h1 = createEnemyForWave('healer', 2, 'h1', s.stageId);
  const h2 = createEnemyForWave('healer', 2, 'h2', s.stageId);
  const target = createEnemyForWave('armored', 2, 't-antistack', s.stageId);
  const pos = samplePathPosition(0.25, s.stageId);

  for (const en of [h1, h2, target]) {
    en.x = pos.x;
    en.y = pos.y;
    en.z = pos.z;
  }
  h1.healCooldown = 0;
  h2.healCooldown = 0;
  target.hp = 10;
  s.enemies = [h1, h2, target];

  for (let i = 0; i < 70; i++) {
    stepEnemyHealing(s, 0.02);
  }

  const singleHealExpected = Math.min(
    target.maxHp,
    10 +
      Math.min(
        SUSSURIO_HEAL_CONFIG.maxHealFlat,
        Math.max(
          SUSSURIO_HEAL_CONFIG.minHealFlat,
          Math.round(target.maxHp * SUSSURIO_HEAL_CONFIG.healRatio),
        ),
      ),
  );
  assert.equal(target.hp, singleHealExpected, 'Segundo Sussúrio deve ser bloqueado na janela');
});

test('4. Atordoamento, abate ou saída de alcance interrompe canalização do Sussúrio e ele continua andando na rota', () => {
  const s = createInitialSimState('kenney-valley');
  const layout = STAGES[s.stageId].gridLayout;
  const buildCell = layout.cells.find((c) => c.kind === 'build' && c.col === 1 && c.row === 2)!;
  const [wx, wz] = gridCellToWorld(buildCell.col, buildCell.row, layout);
  const unit = s.ownedUnits.find((u) => u.characterId === 'cipoalho')!;
  const towerPlace = placeTowerAtAction(s, unit.instanceId, [unit.instanceId], wx, wz, true);
  assert.equal(towerPlace.placed, true);
  const tower = s.placedTowers[0];

  const healer = createEnemyForWave('healer', 1, 'h-walk', s.stageId);
  const ally = createEnemyForWave('scout', 1, 'ally-w', s.stageId);
  const pos = samplePathPosition(0.05, s.stageId);
  healer.pathProgress = 0.05;
  healer.x = pos.x;
  healer.y = pos.y;
  healer.z = pos.z;
  healer.healCooldown = 0;

  ally.pathProgress = 0.08;
  ally.x = pos.x + 0.3;
  ally.y = pos.y;
  ally.z = pos.z;
  ally.hp = Math.floor(ally.maxHp * 0.4);
  const allyHpBefore = ally.hp;

  s.enemies = [healer, ally];

  // Sussúrio inicia windup e NÃO para de atacar torres (support_only) nem para de andar
  stepEnemyHealing(s, 0.05);
  assert.equal(healer.healPhase, 'windup');

  stepEnemyAttacksAndProjectiles(s, 0.05, {});
  assert.equal(healer.attackPhase, 'moving', 'Sussúrio não trava atacando guardiões');
  assert.equal(tower.hp, tower.maxHp);

  // Atordoamento cancela windup sem curar
  healer.stunTimer = 1.0;
  healer.stunType = 'stun';
  stepEnemyHealing(s, 0.05);
  assert.equal(healer.healPhase, 'idle');
  assert.equal(ally.hp, allyHpBefore);

  // Quando não atordoado, Sussúrio avança na trilha
  healer.stunTimer = 0;
  const startProg = healer.pathProgress;
  s.waveActive = true;
  stepSimulation(s, 0.25, {});
  assert.ok(healer.pathProgress > startProg, 'Sussúrio deve avançar pela rota');
});

test('5. Cascalho gera exatamente 2 fragmentos ao ser derrotado por dano; fragmentos não dividem, não dão ouro/XP, não são capturáveis e mantêm onda ativa', () => {
  const s = createInitialSimState('kenney-valley');
  const cipo = s.ownedUnits.find((u) => u.characterId === 'cipoalho')!;
  const layout = STAGES[s.stageId].gridLayout;
  const buildCell = layout.cells.find((c) => c.kind === 'build' && c.col === 1 && c.row === 2)!;
  const [wx, wz] = gridCellToWorld(buildCell.col, buildCell.row, layout);
  placeTowerAtAction(s, cipo.instanceId, [cipo.instanceId], wx, wz, true);

  const cascalho = createEnemyForWave('splitter', 1, 'casc-1', s.stageId);
  cascalho.pathProgress = 0.45;
  cascalho.damagedByUnitIds = [cipo.instanceId];
  s.enemies = [cascalho];
  s.waveActive = true;
  s.spawnQueue = [];

  // Cascalho não é capturável nem mesmo com < 25% HP
  cascalho.hp = Math.floor(cascalho.maxHp * 0.2);
  assert.equal(isEnemyKindCapturable('splitter'), false);
  assert.equal(canCaptureEnemy(cascalho, 3), false);
  const capAttempt = captureEnemyAction(s, cascalho.id, false);
  assert.equal(capAttempt.captured, false);

  // Abate por dano gera exatamente 2 fragmentos
  triggerEnemyFaint(s, cascalho, {}, true);
  const fragments = s.enemies.filter((e) => e.kind === 'splitter_fragment');
  assert.equal(fragments.length, 2, 'Cascalho deve gerar exatamente 2 fragmentos');
  assert.notEqual(fragments[0].pathProgress, fragments[1].pathProgress);

  for (const frag of fragments) {
    assert.ok(frag.maxHp < cascalho.maxHp);
    assert.equal(frag.isFragment, true);
    assert.equal(frag.rewardGold, 0);
    assert.equal(frag.rewardXp, 0);
    assert.notEqual(frag.kind, 'boss');
    assert.equal(isEnemyKindCapturable(frag.kind), false);
    frag.hp = 1;
    assert.equal(canCaptureEnemy(frag, 5), false);
  }

  // Onda NÃO encerra enquanto fragmentos estiverem vivos
  stepSimulation(s, 1 / 60, {});
  assert.equal(s.waveActive, true);

  // Derrotar fragmentos não gera novos fragmentos, nem ouro, nem XP
  const goldBeforeFrag = s.gold;
  const unitBeforeFrag = s.ownedUnits.find((u) => u.instanceId === cipo.instanceId)!.xp;

  for (const frag of fragments) {
    frag.damagedByUnitIds = [cipo.instanceId];
    triggerEnemyFaint(s, frag, {}, true);
  }
  const extraFrags = s.enemies.filter(
    (e) => e.kind === 'splitter_fragment' && !e.fainting,
  );
  assert.equal(extraFrags.length, 0, 'Fragmento nunca deve se dividir novamente');
  assert.equal(s.gold, goldBeforeFrag, 'Fragmento concede 0 ouro');
  assert.equal(
    s.ownedUnits.find((u) => u.instanceId === cipo.instanceId)!.xp,
    unitBeforeFrag,
    'Fragmento concede 0 XP',
  );
});

test('6. Dano ao Farol e aparição gradual nas ondas preservam campanha existente', () => {
  assert.equal(getEnemyLeakLives('scout', 0, 8), 1);
  assert.equal(getEnemyLeakLives('wisp', 0, 8), 1);
  assert.equal(getEnemyLeakLives('armored', 0, 8), 2);
  assert.equal(getEnemyLeakLives('armored', 7, 8), 3);
  assert.equal(getEnemyLeakLives('boss', 0, 8), 4);
  assert.equal(getEnemyLeakLives('boss', 7, 8), 5);
  assert.equal(getEnemyLeakLives('healer', 0, 8), 1);
  assert.equal(getEnemyLeakLives('splitter', 0, 8), 2);
  assert.equal(getEnemyLeakLives('splitter_fragment', 0, 8), 1);

  const stage1 = STAGES['kenney-valley'];
  const wave1Kinds = new Set(stage1.waves[0].groups.map((g) => g.kind));
  assert.equal(wave1Kinds.has('healer'), false);
  assert.equal(wave1Kinds.has('splitter'), false);

  const hasHealerInCampaign = STAGE_ORDER.some((id) =>
    STAGES[id].waves.some((w) => w.groups.some((g) => g.kind === 'healer')),
  );
  const hasSplitterInCampaign = STAGE_ORDER.some((id) =>
    STAGES[id].waves.some((w) => w.groups.some((g) => g.kind === 'splitter')),
  );
  assert.equal(hasHealerInCampaign, true);
  assert.equal(hasSplitterInCampaign, true);
});
