import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COFRELO_DEF,
  COFRELO_ECONOMY_CONFIG,
  COFRELO_ID,
  INITIAL_GOLD,
  WAVE_COMPLETION_BASE_GOLD,
  WAVE_COMPLETION_STEP_GOLD,
  computeCofreloDividend,
} from './constants';
import { createInitialSimState } from './simulation/initState';
import { stepEnemiesAndParticles } from './simulation/stepEnemies';
import { captureEnemyAction, placeTowerAtAction } from './actions/matchActions';
import { createEnemyForWave } from './rules';
import { sanitizeSavedUnitCollection } from './persistence';

test('1. Economia revisada possui valores iniciais e progressão de onda conservadores', () => {
  assert.equal(INITIAL_GOLD, 175);
  assert.equal(WAVE_COMPLETION_BASE_GOLD, 12);
  assert.equal(WAVE_COMPLETION_STEP_GOLD, 2);

  // Onda 1 (waveIndex 0) deve conceder 12
  const sim = createInitialSimState('kenney-valley');
  sim.waveActive = true;
  sim.waveIndex = 0;
  sim.spawnQueue = [];
  sim.enemies = [];
  const goldStart = sim.gold;
  stepEnemiesAndParticles(sim, 0.016, {});
  assert.equal(sim.gold - goldStart, 12);

  // Onda 8 (waveIndex 7) deve conceder 12 + 7 * 2 = 26
  sim.waveActive = true;
  sim.waveIndex = 7;
  sim.spawnQueue = [];
  sim.enemies = [];
  const goldWave8 = sim.gold;
  stepEnemiesAndParticles(sim, 0.016, {});
  assert.equal(sim.gold - goldWave8, 26);
});

test('2. Cofrelo possui dados consistentes, fraqueza evidente e função pura de dividendos com teto', () => {
  assert.equal(COFRELO_DEF.id, 'cofrelo');
  assert.equal(COFRELO_DEF.cost, 80);
  assert.equal(COFRELO_DEF.unitClass, 'Suporte de Campo');
  assert.equal(COFRELO_DEF.faction, 'Aço');
  // Fraqueza em combate: dano muito inferior aos combatentes (~20 a 35)
  assert.equal(COFRELO_DEF.baseDamage, 11);
  assert.equal(COFRELO_DEF.range, 2.38);

  // Abaixo de 25 moedas não rende juros
  assert.equal(computeCofreloDividend(0, 1), 0);
  assert.equal(computeCofreloDividend(20, 1), 0);

  // 6% de 50 moedas = 3 moedas
  assert.equal(computeCofreloDividend(50, 1), 3);

  // 6% de 100 moedas = 6 moedas
  assert.equal(computeCofreloDividend(100, 1), 6);

  // Teto estrito no 1★ (máximo 8 moedas, mesmo com 300 ou 1000 moedas)
  assert.equal(computeCofreloDividend(150, 1), 8);
  assert.equal(computeCofreloDividend(1000, 1), 8);

  // Teto estrito no 2★ (máximo 12 moedas)
  assert.equal(computeCofreloDividend(200, 2), 12);
  assert.equal(computeCofreloDividend(1000, 2), 12);

  // Teto estrito no 3★ (máximo 16 moedas)
  assert.equal(computeCofreloDividend(300, 3), 16);
  assert.equal(computeCofreloDividend(5000, 3), 16);
});

test('3. Cofrelo em campo concede dividendos ao fim da onda somente se ativo e não incapacitado', () => {
  const sim = createInitialSimState('kenney-valley');
  sim.gold = 100;

  // Sem Cofrelo posicionado: apenas bônus normal de onda (15)
  sim.waveActive = true;
  sim.waveIndex = 0;
  sim.spawnQueue = [];
  sim.enemies = [];
  stepEnemiesAndParticles(sim, 0.016, {});
  assert.equal(sim.gold, 112); // 100 + 12

  // Posiciona Cofrelo no campo (1★)
  const cofreloUnit = sim.ownedUnits.find((u) => u.characterId === COFRELO_ID)!;
  assert.ok(cofreloUnit);
  sim.gold = 100;
  sim.placedTowers.push({
    slotId: 'tw-cofrelo-1',
    x: 0,
    y: 0,
    z: 0,
    unitInstanceId: cofreloUnit.instanceId,
    characterId: COFRELO_ID,
    cooldown: 0,
    energy: 0,
    hp: 100,
    maxHp: 100,
    incapacitated: false,
    animState: 'Idle',
    animNonce: 0,
    facingYaw: 0,
    evolveAnimTimer: 0,
    targeting: 'first',
  });

  // Com Cofrelo ativo e lúcido: 100 ouro poupado -> dividendos = 6 ouro + 18 da onda 2 (waveIndex 1) = 124
  sim.waveActive = true;
  sim.waveIndex = 1;
  sim.spawnQueue = [];
  sim.enemies = [];
  stepEnemiesAndParticles(sim, 0.016, {});
  assert.equal(sim.gold, 120); // 100 + 14 + 6

  // Se o Cofrelo for incapacitado no combate da onda: NÃO gera dividendos!
  sim.placedTowers[0].incapacitated = true;
  sim.placedTowers[0].hp = 0;
  sim.gold = 100;
  sim.waveActive = true;
  sim.waveIndex = 2;
  sim.spawnQueue = [];
  sim.enemies = [];
  stepEnemiesAndParticles(sim, 0.016, {});
  // Apenas bônus normal de onda 3 (15 + 2*3 = 21), sem dividendos do Cofrelo
  assert.equal(sim.gold, 116);
});

test('4. Captura com Cofrelo ativo concede bônus de minérios soltos (+4 ouro), e zero se incapacitado', () => {
  const sim = createInitialSimState('kenney-valley');
  const cofreloUnit = sim.ownedUnits.find((u) => u.characterId === COFRELO_ID)!;
  sim.placedTowers.push({
    slotId: 'tw-cofrelo-cap',
    x: 0,
    y: 0,
    z: 0,
    unitInstanceId: cofreloUnit.instanceId,
    characterId: COFRELO_ID,
    cooldown: 0,
    energy: 0,
    hp: 100,
    maxHp: 100,
    incapacitated: false,
    animState: 'Idle',
    animNonce: 0,
    facingYaw: 0,
    evolveAnimTimer: 0,
    targeting: 'first',
  });

  // Cria inimigo com vida baixa para captura
  const enemy = createEnemyForWave('scout', 1, 'en-test-cap', sim.stageId);
  enemy.hp = Math.round(enemy.maxHp * 0.2); // 20% de vida, elegível
  sim.enemies = [enemy];
  sim.captureCharges = 3;
  sim.gold = 50;

  // Captura com sucesso
  const res = captureEnemyAction(sim, enemy.id, true);
  assert.equal(res.captured, true);
  assert.equal(sim.gold, 50 + COFRELO_ECONOMY_CONFIG.captureBonusGold); // 54

  // Se o Cofrelo estiver incapacitado na hora da captura, não concede bônus
  sim.placedTowers[0].incapacitated = true;
  sim.placedTowers[0].hp = 0;
  const enemy2 = createEnemyForWave('wisp', 1, 'en-test-cap2', sim.stageId);
  enemy2.hp = Math.round(enemy2.maxHp * 0.2);
  sim.enemies = [enemy2];
  const goldBeforeIncapCap = sim.gold;
  const res2 = captureEnemyAction(sim, enemy2.id, true);
  assert.equal(res2.captured, true);
  assert.equal(sim.gold, goldBeforeIncapCap); // Sem bônus adicional
});

test('5. Sanitização de save preserva o Cofrelo na coleção sem corromper saves existentes', () => {
  const rawSave = {
    ownedUnits: [
      {
        instanceId: 'unit-cof-1',
        characterId: COFRELO_ID,
        starLevel: 2,
        xp: 30,
      },
      {
        instanceId: 'unit-cip-1',
        characterId: 'cipoalho',
        starLevel: 1,
        xp: 10,
      },
    ],
    teamUnitIds: ['unit-cof-1', 'unit-cip-1'],
  };

  const sanitized = sanitizeSavedUnitCollection(rawSave);
  assert.ok(sanitized);
  assert.equal(sanitized.ownedUnits.length, 2);
  assert.equal(sanitized.ownedUnits[0].characterId, COFRELO_ID);
  assert.equal(sanitized.ownedUnits[0].starLevel, 2);
  assert.equal(sanitized.teamUnitIds.includes('unit-cof-1'), true);
});

test('6. Múltiplos Cofrelos não empilham juros nem bônus de captura além do teto único', () => {
  const sim = createInitialSimState('kenney-valley');
  const cofrelo1 = sim.ownedUnits.find((u) => u.characterId === COFRELO_ID)!;
  const cofrelo2 = {
    instanceId: 'unit-cofrelo-2',
    characterId: COFRELO_ID,
    starLevel: 2 as const,
    xp: 0,
    xpToNext: 240,
  };
  sim.ownedUnits.push(cofrelo2);

  sim.placedTowers.push(
    {
      slotId: 'tw-c1',
      x: -2.2,
      y: 0,
      z: -2.2,
      unitInstanceId: cofrelo1.instanceId,
      characterId: COFRELO_ID,
      cooldown: 0,
      energy: 0,
      hp: 100,
      maxHp: 100,
      incapacitated: false,
      animState: 'Idle',
      animNonce: 0,
      facingYaw: 0,
      evolveAnimTimer: 0,
      targeting: 'first',
    },
    {
      slotId: 'tw-c2',
      x: 2.2,
      y: 0,
      z: -2.2,
      unitInstanceId: cofrelo2.instanceId,
      characterId: COFRELO_ID,
      cooldown: 0,
      energy: 0,
      hp: 125,
      maxHp: 125,
      incapacitated: false,
      animState: 'Idle',
      animNonce: 0,
      facingYaw: 0,
      evolveAnimTimer: 0,
      targeting: 'first',
    },
  );

  // Com 250₽ poupados: 6% = 15₽, limitado ao teto da maior estrela ativa (2★ -> 12₽), sem somar os dois Cofrelos
  sim.gold = 250;
  sim.waveActive = true;
  sim.waveIndex = 0; // +12₽ da onda 1
  sim.spawnQueue = [];
  sim.enemies = [];
  stepEnemiesAndParticles(sim, 0.016, {});
  assert.equal(sim.gold, 250 + 12 + 12);

  // Captura com 2 Cofrelos ativos concede apenas +4₽ uma única vez
  const enemy = createEnemyForWave('scout', 1, 'en-nonstack-cap', sim.stageId);
  enemy.hp = Math.round(enemy.maxHp * 0.2);
  sim.enemies = [enemy];
  sim.captureCharges = 3;
  const goldBeforeCap = sim.gold;
  const capRes = captureEnemyAction(sim, enemy.id, true);
  assert.equal(capRes.captured, true);
  assert.equal(sim.gold, goldBeforeCap + COFRELO_ECONOMY_CONFIG.captureBonusGold);
});

