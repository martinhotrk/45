import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, gridCellToWorld } from './constants';
import {
  applySpecialPowerOnHit,
  computeDamageAgainstEnemy,
  computeEffectiveUnitStats,
  computeFocusDamageMultiplier,
  computeRasanteDistanceMultiplier,
  createEnemyForWave,
  getAttackEffectiveness,
  getCharacterDef,
} from './rules';
import { activateGravityCallAction } from './actions/elementalActions';
import { rescueAllyAction } from './actions/heroActions';
import { createInitialSimState } from './simulation/initState';
import { stepEnemiesAndParticles } from './simulation/stepEnemies';
import { stepTowersAndProjectiles, triggerEnemyFaint } from './simulation/stepCombat';
import type { PlacedTower } from '../types/game';

function makeTestTower(
  slotId: string,
  characterId: string,
  x = 0,
  z = 0,
): PlacedTower {
  return {
    slotId,
    x,
    y: 0.27,
    z,
    unitInstanceId: `u-${slotId}`,
    characterId,
    cooldown: 0,
    energy: 4,
    hp: 150,
    maxHp: 150,
    incapacitated: false,
    animState: 'Idle',
    animNonce: 0,
    facingYaw: 0,
    evolveAnimTimer: 0,
    targeting: 'first',
  };
}

test('1. Cipoalho (Rede Viva): cria zona que retarda e enraíza cada inimigo uma única vez', () => {
  const s = createInitialSimState();
  const en = createEnemyForWave('scout', 1, 'en-1', s.stageId);
  en.pathProgress = 0.25;
  s.enemies = [en];
  stepEnemiesAndParticles(s, 0.016, {});

  const tower = makeTestTower('tw-1', 'cipoalho');
  const def = getCharacterDef('cipoalho');

  applySpecialPowerOnHit(s, tower, def, en, 20, {}, () => {});

  assert.equal(s.hazardZones.length, 1);
  const zone = s.hazardZones[0];
  assert.equal(zone.kind, 'spore');
  assert.ok(en.stunTimer && en.stunTimer > 1.0);
  assert.equal(en.stunType, 'root');
  assert.ok(zone.rootedEnemyIds?.includes('en-1'));

  // Após terminar o primeiro enraízamento, reentrar na mesma zona não enraíza de novo
  en.stunTimer = 0;
  en.stunType = undefined;
  stepEnemiesAndParticles(s, 0.1, {});
  assert.equal(en.stunTimer ?? 0, 0);
  assert.ok(en.slowTimer > 0);
});

test('2. Lamparim (Pó de Vaga-luz): marca alvo e espalha faíscas ao morrer sem encadear', () => {
  const s = createInitialSimState();
  const marked = createEnemyForWave('scout', 1, 'en-marked', s.stageId);
  marked.x = 0;
  marked.z = 0;
  marked.hp = 10;

  const neighbor = createEnemyForWave('scout', 1, 'en-neighbor', s.stageId);
  neighbor.x = 0.9;
  neighbor.z = 0;
  neighbor.hp = 10;

  const far = createEnemyForWave('scout', 1, 'en-far', s.stageId);
  far.x = 2.2;
  far.z = 0;
  far.hp = 50;

  s.enemies = [marked, neighbor, far];

  const tower = makeTestTower('tw-1', 'lamparim');
  const def = getCharacterDef('lamparim');
  applySpecialPowerOnHit(s, tower, def, marked, 40, {}, () => {});

  assert.ok((marked.fireflyMarkTimer ?? 0) > 4.0);
  assert.equal(marked.effectivenessNotice?.text, 'PÓ DE VAGA-LUZ!');

  // Simula morte do inimigo marcado por dano de veneno/zona (sem hit direto)
  marked.poisonTimer = 1.0;
  marked.poisonDps = 200;
  stepEnemiesAndParticles(s, 0.1, {});

  assert.equal(marked.fainting, true);
  // Neighbor morreu pela faísca (10 HP <= sparkDmg), mas NÃO pode encadear para far!
  assert.equal(neighbor.fainting, true);
  assert.equal(far.hp, 50, 'Faíscas de Pó de Vaga-luz não podem encadear em cadeia');

  // Testa explicitamente triggerEnemyFaint com allowFireflyBurst
  const s2 = createInitialSimState();
  const a = createEnemyForWave('scout', 1, 'a', s2.stageId);
  a.x = 0;
  a.z = 0;
  a.fireflyMarkTimer = 5;
  a.fireflyMarkDamage = 25;
  a.fireflyMarkRadius = 1.85;
  const b = createEnemyForWave('scout', 1, 'b', s2.stageId);
  b.x = 0.8;
  b.z = 0;
  b.hp = 15;
  b.fireflyMarkTimer = 5;
  b.fireflyMarkDamage = 25;
  b.fireflyMarkRadius = 1.85;
  const c = createEnemyForWave('scout', 1, 'c', s2.stageId);
  c.x = 2.0;
  c.z = 0;
  c.hp = 40;
  s2.enemies = [a, b, c];

  triggerEnemyFaint(s2, a, {}, true);
  assert.equal(b.fainting, true);
  assert.equal(c.hp, 40, 'Inimigo fora do raio de A não deve sofrer faísca secundária de B');
});

test('3. Conchelo (Badalada): empurra alvo e vizinhos para trás na trilha', () => {
  const s = createInitialSimState();
  const target = createEnemyForWave('scout', 1, 'en-1', s.stageId);
  target.pathProgress = 0.35;
  const neighbor = createEnemyForWave('scout', 1, 'en-2', s.stageId);
  neighbor.pathProgress = 0.36;
  s.enemies = [target, neighbor];

  // Sincroniza coordenadas pela trilha
  stepEnemiesAndParticles(s, 0.016, {});
  const targetProgBefore = target.pathProgress;
  const neighborProgBefore = neighbor.pathProgress;

  const tower = makeTestTower('tw-1', 'conchelo');
  const def = getCharacterDef('conchelo');
  applySpecialPowerOnHit(s, tower, def, target, 22, {}, () => {});

  assert.ok(target.pathProgress < targetProgBefore);
  assert.ok(neighbor.pathProgress < neighborProgBefore);
  assert.equal(target.effectivenessNotice?.text, 'BADALADA!');
});

test('4. Zunzal (Rasante): dano especial escala positivamente com a distância dentro do alcance', () => {
  const def = getCharacterDef('zunzal');
  const scout = createEnemyForWave('scout', 1, 'en-1');

  const closeMult = computeRasanteDistanceMultiplier(0.4, def.range, 0.75);
  const farMult = computeRasanteDistanceMultiplier(def.range, def.range, 0.75);
  assert.ok(farMult > closeMult);

  const closeDmg = computeDamageAgainstEnemy(22, def, scout, true, {
    distanceToTarget: 0.4,
    effectiveRange: def.range,
  });
  const farDmg = computeDamageAgainstEnemy(22, def, scout, true, {
    distanceToTarget: def.range,
    effectiveRange: def.range,
  });
  assert.ok(farDmg > closeDmg, `Esperado dano distante (${farDmg}) > próximo (${closeDmg})`);
});

test('5. Bumbatu (Rufar): rompe armadura do alvo por 4s', () => {
  const s = createInitialSimState();
  const armored = createEnemyForWave('armored', 1, 'en-1', s.stageId);
  s.enemies = [armored];

  const tower = makeTestTower('tw-1', 'bumbatu');
  const def = getCharacterDef('bumbatu');
  const archerDef = getCharacterDef('zunzal');

  const dmgBefore = computeDamageAgainstEnemy(30, archerDef, armored, false);
  applySpecialPowerOnHit(s, tower, def, armored, 35, {}, () => {});
  const dmgAfter = computeDamageAgainstEnemy(30, archerDef, armored, false);

  assert.equal(armored.armorStripTimer, 4.0);
  assert.equal(armored.effectivenessNotice?.text, 'ARMADURA QUEBRADA!');
  assert.ok(dmgAfter > dmgBefore);
});

test('6. Quartzico (Foco Prisma): acumula cargas de foco até 4x no mesmo alvo', () => {
  const s = createInitialSimState();
  const en = createEnemyForWave('armored', 1, 'en-1', s.stageId);
  s.enemies = [en];

  const tower = makeTestTower('tw-1', 'quartzico');
  const def = getCharacterDef('quartzico');

  assert.equal(computeFocusDamageMultiplier(0), 1.0);
  for (let i = 1; i <= 5; i++) {
    applySpecialPowerOnHit(s, tower, def, en, 42, {}, () => {});
  }
  assert.equal(en.focusStacks, 4);
  assert.equal(computeFocusDamageMultiplier(en.focusStacks ?? 0), 2.4);
});

test('7. Birutim (Vento a Favor): acelera aliados no alcance de forma não acumulável e decai no loop', () => {
  const s = createInitialSimState();
  const birutimTower = makeTestTower('tw-1', 'birutim', 0, 0);
  const allyNear = makeTestTower('tw-2', 'zunzal', 1.4, 0);
  const allyFar = makeTestTower('tw-3', 'conchelo', 4.5, 0);
  s.placedTowers = [birutimTower, allyNear, allyFar];
  s.ownedUnits = [
    { instanceId: 'u-tw-1', characterId: 'birutim', starLevel: 1, xp: 0, xpToNext: 100 },
    { instanceId: 'u-tw-2', characterId: 'zunzal', starLevel: 1, xp: 0, xpToNext: 100 },
    { instanceId: 'u-tw-3', characterId: 'conchelo', starLevel: 1, xp: 0, xpToNext: 100 },
  ];

  const en = createEnemyForWave('scout', 1, 'en-1', s.stageId);
  s.enemies = [en];

  const def = getCharacterDef('birutim');
  applySpecialPowerOnHit(s, birutimTower, def, en, 18, {}, () => {});
  // Segundo cast imediato não pode empilhar acima de 0.35
  applySpecialPowerOnHit(s, birutimTower, def, en, 18, {}, () => {});

  assert.equal(allyNear.speedBuffAmount, 0.35);
  assert.ok((allyNear.speedBuffTimer ?? 0) > 4.0);
  assert.equal(allyFar.speedBuffAmount ?? 0, 0);

  const buffedStats = computeEffectiveUnitStats(
    getCharacterDef('zunzal'),
    1,
    [],
    0,
    allyNear.speedBuffAmount ?? 0,
  );
  const baseStats = computeEffectiveUnitStats(getCharacterDef('zunzal'), 1, []);
  assert.ok(buffedStats.attackSpeed > baseStats.attackSpeed);

  // Avança simulação para confirmar decaimento do buff
  stepTowersAndProjectiles(s, 5.0, {});
  assert.equal(allyNear.speedBuffTimer, 0);
  assert.equal(allyNear.speedBuffAmount, 0);
});

test('8. Nevoar (Véu): amplia dano de todas as fontes na área de forma não acumulável', () => {
  const s = createInitialSimState();
  const en = createEnemyForWave('armored', 1, 'en-1', s.stageId);
  en.x = 0;
  en.z = 0;
  s.enemies = [en];

  const tower = makeTestTower('tw-1', 'nevoar');
  const def = getCharacterDef('nevoar');
  const archerDef = getCharacterDef('zunzal');

  const dmgBase = computeDamageAgainstEnemy(40, archerDef, en, false);

  applySpecialPowerOnHit(s, tower, def, en, 23, {}, () => {});
  applySpecialPowerOnHit(s, tower, def, en, 23, {}, () => {});

  assert.equal(s.hazardZones.length, 2);
  assert.equal(en.veilDamageAmp, 0.28);

  const dmgWithVeil = computeDamageAgainstEnemy(40, archerDef, en, false);
  assert.ok(dmgWithVeil > dmgBase);
});

test('9. Tiquim (Bote Final): executa dano bônus abaixo de 40% de vida', () => {
  const s = createInitialSimState();
  const en = createEnemyForWave('armored', 1, 'en-1', s.stageId);
  en.hp = Math.round(en.maxHp * 0.35);
  s.enemies = [en];

  const tower = makeTestTower('tw-1', 'tiquim-cap');
  const def = getCharacterDef('tiquim-cap');

  let bonusTriggered = false;
  applySpecialPowerOnHit(s, tower, def, en, 18, {}, (_hit, scale) => {
    if (scale === 2.0) bonusTriggered = true;
  });

  assert.equal(bonusTriggered, true);
  assert.equal(en.effectivenessNotice?.text, 'BOTE FINAL!');
});

test('10. Assovio (Nota Suspensa): paralisa inimigo por 2s', () => {
  const s = createInitialSimState();
  const en = createEnemyForWave('scout', 1, 'en-1', s.stageId);
  s.enemies = [en];

  const tower = makeTestTower('tw-1', 'assovio-cap');
  const def = getCharacterDef('assovio-cap');
  applySpecialPowerOnHit(s, tower, def, en, 19, {}, () => {});

  assert.equal(en.stunTimer, 2.0);
  assert.equal(en.stunType, 'stun');
  assert.equal(en.effectivenessNotice?.text, 'NOTA SUSPENSA!');
});

test('11. Lajota (Desabar): atordoa por 2s e rompe armadura por 3,5s', () => {
  const s = createInitialSimState();
  const en = createEnemyForWave('armored', 1, 'en-1', s.stageId);
  s.enemies = [en];

  const tower = makeTestTower('tw-1', 'lajota-cap');
  const def = getCharacterDef('lajota-cap');
  applySpecialPowerOnHit(s, tower, def, en, 36, {}, () => {});

  assert.equal(en.stunTimer, 2.0);
  assert.equal(en.armorStripTimer, 3.5);
  assert.equal(en.effectivenessNotice?.text, 'DESABAR!');
});

test('Bordão (chefe) tira 4 vidas ao vazar e notificações usam Vantagem! / Resistiu', () => {
  const s = createInitialSimState();
  const initialLives = s.lives;
  const boss = createEnemyForWave('boss', 1, 'boss-1', s.stageId);
  assert.equal(boss.name, 'Bordão');
  boss.pathProgress = 0.999;
  s.enemies = [boss];

  stepEnemiesAndParticles(s, 0.2, {});
  assert.equal(s.lives, initialLives - 4);

  const lajotaEnemy = createEnemyForWave('armored', 1, 'arm-1', s.stageId);
  assert.equal(getAttackEffectiveness(getCharacterDef('bumbatu'), lajotaEnemy), 'super');
  assert.equal(getAttackEffectiveness(getCharacterDef('zunzal'), lajotaEnemy), 'resist');
});

test('12. powerVfx emite eventos tipados para todos os 10 poderes e respeita contrato não-combatente de Pactário', () => {
  const s = createInitialSimState();
  const enemy = createEnemyForWave('armored', 1, 'en-vfx-1', s.stageId);
  enemy.x = 1.8;
  enemy.z = 0;
  enemy.hp = 80;
  const neighbor = createEnemyForWave('scout', 1, 'en-vfx-2', s.stageId);
  neighbor.x = 2.4;
  neighbor.z = 0;
  neighbor.hp = 12;
  s.enemies = [enemy, neighbor];

  const onHitCases: Array<[string, string]> = [
    ['cipoalho', 'rede_viva'],
    ['lamparim', 'po_vagaluz'],
    ['conchelo', 'knockback'],
    ['bumbatu', 'armor_strip'],
    ['nevoar', 'veu'],
  ];

  for (const [charId, expectedKind] of onHitCases) {
    s.powerVfx = [];
    const tower = makeTestTower(`tw-${charId}`, charId, 0, 0);
    const def = getCharacterDef(charId);
    applySpecialPowerOnHit(s, tower, def, enemy, 25, {}, () => {});
    const match = s.powerVfx.find((v) => v.kind === expectedKind);
    assert.ok(match, `Esperado evento powerVfx "${expectedKind}" para ${charId}`);
  }

  // Lamparim firefly_sparks ao abater inimigo marcado
  s.powerVfx = [];
  enemy.fireflyMarkTimer = 5;
  enemy.fireflyMarkDamage = 25;
  enemy.fireflyMarkRadius = 1.85;
  triggerEnemyFaint(s, enemy, {}, true);
  assert.ok(
    s.powerVfx.some((v) => v.kind === 'firefly_sparks'),
    'Esperado firefly_sparks ao abater inimigo marcado',
  );

  // Zunzal Rasante: intensidade escala positivamente entre alvo próximo e distante
  const zunzalDef = getCharacterDef('zunzal');
  const zunzalTower = makeTestTower('tw-zun', 'zunzal', 0, 0);
  const closeEnemy = createEnemyForWave('scout', 1, 'en-close', s.stageId);
  closeEnemy.x = 0.5;
  closeEnemy.z = 0;
  const farEnemy = createEnemyForWave('scout', 1, 'en-far', s.stageId);
  farEnemy.x = zunzalDef.range;
  farEnemy.z = 0;
  s.enemies = [closeEnemy, farEnemy];

  s.powerVfx = [];
  applySpecialPowerOnHit(s, zunzalTower, zunzalDef, closeEnemy, 22, {}, () => {});
  const closeIntensity = s.powerVfx[0]?.intensity ?? 0;

  s.powerVfx = [];
  applySpecialPowerOnHit(s, zunzalTower, zunzalDef, farEnemy, 22, {}, () => {});
  const farIntensity = s.powerVfx[0]?.intensity ?? 0;
  assert.ok(
    farIntensity > closeIntensity,
    `Esperado intensidade Rasante distante (${farIntensity}) > próxima (${closeIntensity})`,
  );

  // Birutim (Vento a Favor): emite vento_favor para aliado próximo
  s.powerVfx = [];
  const birutimTower = makeTestTower('tw-bir', 'birutim', 0, 0);
  const nearAlly = makeTestTower('tw-near', 'zunzal', 1.2, 0);
  s.placedTowers = [birutimTower, nearAlly];
  applySpecialPowerOnHit(s, birutimTower, getCharacterDef('birutim'), closeEnemy, 18, {}, () => {});
  assert.ok(s.powerVfx.some((v) => v.kind === 'vento_favor'));

  // Dobrim (Laço de Resgate) e Lunálito (Chamado da Gravidade) em células válidas de grama
  const layout = STAGES[s.stageId].gridLayout;
  const [dx, dz] = gridCellToWorld(1, 2, layout);
  const [ax, az] = gridCellToWorld(1, 3, layout);
  const destCell = layout.cells.find((c) => c.kind === 'build' && c.col !== 1);
  assert.ok(destCell, 'Deveria existir célula livre de destino');
  const [destX, destZ] = gridCellToWorld(destCell.col, destCell.row, layout);

  const dobrim = makeTestTower('tw-dob', 'dobrim', dx, dz);
  dobrim.energy = getCharacterDef('dobrim').maxEnergy;
  const allyRescue = makeTestTower('tw-res', 'cipoalho', ax, az);
  const lunalito = makeTestTower('tw-lun', 'lunalito', dx + 0.1, dz + 0.1);
  lunalito.energy = getCharacterDef('lunalito').maxEnergy;

  s.placedTowers = [dobrim, allyRescue];
  s.powerVfx = [];
  const rescueRes = rescueAllyAction(s, dobrim.slotId, allyRescue.slotId, destX, destZ);
  assert.equal(rescueRes.rescued, true, rescueRes.reason);
  const lassoVfx = s.powerVfx.find((v) => v.kind === 'rescue_lasso');
  assert.ok(lassoVfx);
  assert.equal(lassoVfx.originX, ax);
  assert.equal(lassoVfx.originZ, az);
  assert.equal(lassoVfx.targetX, destX);
  assert.equal(lassoVfx.targetZ, destZ);
  assert.equal(lassoVfx.targetSlotId, allyRescue.slotId);

  s.placedTowers = [lunalito];
  s.enemies = [closeEnemy];
  s.powerVfx = [];
  const gravRes = activateGravityCallAction(s, lunalito.slotId);
  assert.equal(gravRes.activated, true);
  assert.ok(s.powerVfx.some((v) => v.kind === 'gravity_call'));

  // Pactário permanece com Contrato do Farol não-combatente (sem barra de energia nem VFX especial de ataque)
  const pactarioDef = getCharacterDef('pactario');
  assert.equal(pactarioDef.maxEnergy, 0);
  assert.equal(pactarioDef.specialAttackName, 'Contrato do Farol');
  assert.equal(pactarioDef.specialPower, undefined);
  s.powerVfx = [];
  applySpecialPowerOnHit(s, makeTestTower('tw-pac', 'pactario'), pactarioDef, closeEnemy, 0, {}, () => {});
  assert.equal(s.powerVfx.length, 0);

  // Avanço de simulação expira powerVfx
  s.powerVfx = [
    {
      id: 'vfx-exp',
      kind: 'gravity_call',
      x: 0,
      y: 0.4,
      z: 0,
      radius: 2,
      intensity: 1,
      color: '#93c5fd',
      duration: 0.5,
      age: 0,
    },
  ];
  stepEnemiesAndParticles(s, 0.6, {});
  assert.equal(s.powerVfx.length, 0);
});
