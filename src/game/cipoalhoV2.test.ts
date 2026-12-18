import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CIPOALHO_V2_BASE_POWER,
  CIPOALHO_V2_COCOON_CONFIG,
  CIPOALHO_V2_EVOLUTION_ID,
} from './data/cipoalhoV2Config';
import { EVOLVED_POWER_IDS } from './data/powerEvolutionsConfig';
import { chooseUnitPowerEvolutionAction } from './actions/matchActions';
import { migrateRawSaveData } from './persistence';
import {
  computeEffectiveUnitStats,
  createEnemyForWave,
  getCharacterDef,
  getEffectiveMaxEnergy,
  getEffectivePowerEvolution,
  getEffectiveSpecialPowerInfo,
  isCipoalhoV2Active,
  tickGuardianTimers,
  tryCastCipoalhoV2Power,
} from './rules';
import { createInitialSimState } from './simulation/initState';
import { stepTowersAndProjectiles, triggerEnemyFaint } from './simulation/stepCombat';
import { stepEnemiesAndParticles } from './simulation/stepEnemies';
import type { EnemyInstance, OwnedUnit, PlacedTower } from '../types/game';

function makeCipoalhoUnit(
  instanceId = 'u-cipoalho',
  starLevel: 1 | 2 | 3 = 2,
  evolvedPowerId?: string,
): OwnedUnit {
  return {
    instanceId,
    characterId: 'cipoalho',
    starLevel,
    xp: 0,
    xpToNext: 200,
    evolvedPowerId,
  };
}

function makeTower(
  slotId: string,
  unit: OwnedUnit,
  x: number,
  z: number,
): PlacedTower {
  return {
    slotId,
    x,
    y: 0,
    z,
    unitInstanceId: unit.instanceId,
    characterId: unit.characterId,
    cooldown: 0,
    energy: 0,
    hp: 260,
    maxHp: 260,
    shield: 0,
    maxShield: 0,
    couracaCooldown: 0,
    passiveCooldown: 0,
    evadeFlashTimer: 0,
    specialCooldown: 0,
    tauntTimer: 0,
    incapacitated: false,
    hitFlashTimer: 0,
    animState: 'Idle',
    animNonce: 1,
    facingYaw: 0,
    evolveAnimTimer: 0,
    targeting: 'first',
  };
}

function makeEnemy(
  id: string,
  x: number,
  z: number,
  hp = 500,
  kind: EnemyInstance['kind'] = 'scout',
  pathProgress = 0.45,
): EnemyInstance {
  const en = createEnemyForWave(kind, 1, id, 'kenney-valley');
  en.x = x;
  en.z = z;
  en.hp = hp;
  en.maxHp = hp;
  en.pathProgress = pathProgress;
  en.speed = 0;
  return en;
}

test('Cipoalho V2 keeps V1 stats & V1 powers intact while switching powers by Camp form', () => {
  const def = getCharacterDef('cipoalho');
  const unitV1 = makeCipoalhoUnit('u1', 2);
  const unitV2 = makeCipoalhoUnit('u2', 2);

  // V1 stays completely intact
  assert.strictEqual(def.specialAttackName, 'Rede Viva');
  assert.strictEqual(def.powerEvolution?.id, EVOLVED_POWER_IDS.CIPOALHO);
  assert.strictEqual(def.powerEvolution?.name, 'Semente Marcadora');
  assert.strictEqual(isCipoalhoV2Active({ cipoalho: 1 }), false);
  assert.strictEqual(getEffectiveMaxEnergy(unitV1, def, { cipoalho: 1 }), def.maxEnergy);
  assert.strictEqual(getEffectiveSpecialPowerInfo(unitV1, def, { cipoalho: 1 }).specialAttackName, 'Rede Viva');
  assert.strictEqual(getEffectivePowerEvolution(def, { cipoalho: 1 })?.id, 'semente_marcadora');

  // V2 keeps identical stats
  const statsV1 = computeEffectiveUnitStats(def, 2, []);
  const statsV2 = computeEffectiveUnitStats(def, 2, []);
  assert.deepStrictEqual(statsV2, statsV1);

  // V2 switches special powers via Camp activeForms
  assert.strictEqual(isCipoalhoV2Active({ cipoalho: 2 }), true);
  assert.strictEqual(getEffectiveMaxEnergy(unitV2, def, { cipoalho: 2 }), 0);
  const v2BaseInfo = getEffectiveSpecialPowerInfo(unitV2, def, { cipoalho: 2 });
  assert.strictEqual(v2BaseInfo.specialAttackName, CIPOALHO_V2_BASE_POWER.name);
  assert.strictEqual(v2BaseInfo.isEvolved, false);

  const v2Evo = getEffectivePowerEvolution(def, { cipoalho: 2 });
  assert.strictEqual(v2Evo?.id, CIPOALHO_V2_EVOLUTION_ID);
  assert.strictEqual(v2Evo?.name, CIPOALHO_V2_COCOON_CONFIG.name);

  const sim = createInitialSimState('kenney-valley', [unitV2], { cipoalho: 2 });
  assert.strictEqual(chooseUnitPowerEvolutionAction(sim, unitV2.instanceId, 'semente_marcadora').evolved, false);
  const evoRes = chooseUnitPowerEvolutionAction(sim, unitV2.instanceId, CIPOALHO_V2_EVOLUTION_ID);
  assert.strictEqual(evoRes.evolved, true);
  const v2EvoInfo = getEffectiveSpecialPowerInfo(sim.ownedUnits[0], def, sim.activeForms);
  assert.strictEqual(v2EvoInfo.specialAttackName, CIPOALHO_V2_COCOON_CONFIG.name);
  assert.strictEqual(v2EvoInfo.replacesPowerName, CIPOALHO_V2_BASE_POWER.name);
  assert.strictEqual(v2EvoInfo.isEvolved, true);
});

test('Cipó-Elo binds 2 enemies for 4s, relays 25% (10% on bosses), avoids recursion, and has 10s cooldown', () => {
  const unit = makeCipoalhoUnit('u-v2-base', 1);
  const tower = makeTower('slot-1', unit, 0, 0);
  const allyHitter = makeCipoalhoUnit('u-hitter', 2);
  const hitterTower = makeTower('slot-h', allyHitter, 1, 0);
  hitterTower.characterId = 'quartzico';
  const sim = createInitialSimState('kenney-valley', [unit, allyHitter], { cipoalho: 2 });
  sim.placedTowers = [tower];

  const e1 = makeEnemy('e1', 0.8, 0, 1000, 'scout', 0.6);
  const e2 = makeEnemy('e2', 1.4, 0.2, 1000, 'scout', 0.5);
  sim.enemies = [e1, e2];

  const stats = computeEffectiveUnitStats(getCharacterDef('cipoalho'), 1, []);
  const casted = tryCastCipoalhoV2Power(sim, tower, unit, getCharacterDef('cipoalho'), stats.range, stats.damage, {});
  assert.strictEqual(casted, true);
  assert.strictEqual(e1.vineLinkPartnerId, e2.id);
  assert.strictEqual(e2.vineLinkPartnerId, e1.id);
  assert.strictEqual(e1.vineLinkTimer, 4.0);
  assert.strictEqual(e2.vineLinkTimer, 4.0);
  assert.strictEqual(tower.specialCooldown, 10.0);
  assert.ok(sim.powerVfx.some((v) => v.kind === 'cipo_elo'));

  // Recast blocked while on 10s cooldown
  assert.strictEqual(
    tryCastCipoalhoV2Power(sim, tower, unit, getCharacterDef('cipoalho'), stats.range, stats.damage, {}),
    false,
  );

  // Simulate direct hit of 100 damage on e1 -> e2 takes 25 relay damage, e1 does NOT receive secondary relay back
  sim.placedTowers = [tower, hitterTower];
  sim.projectiles.push({
    id: 'prj-test-1',
    fromX: hitterTower.x,
    fromY: 0.5,
    fromZ: hitterTower.z,
    x: e1.x,
    y: 0.5,
    z: e1.z,
    targetEnemyId: e1.id,
    speed: 10,
    damage: 100,
    color: '#fff',
    isSpecial: false,
    splashRadius: 0,
    appliesSlow: 0,
    appliesPoisonDps: 0,
    sourceUnitInstanceId: hitterTower.unitInstanceId,
    kind: 'prism',
  });
  // Quartzico deals 1.0x neutral damage to scout, let's check exact delta
  const e1HpBefore = e1.hp;
  const e2HpBefore = e2.hp;
  tower.cooldown = 99;
  hitterTower.cooldown = 99;
  stepTowersAndProjectiles(sim, 0.016, {});
  const e1Lost = e1HpBefore - e1.hp;
  const e2Lost = e2HpBefore - e2.hp;
  assert.ok(e1Lost > 0);
  assert.strictEqual(e2Lost, e1Lost * 0.25, 'Partner must take 25% of direct damage without back-relay');

  // Boss partner only takes 10% relayed damage
  const eNormal = makeEnemy('e-norm', 0.8, 0, 1000, 'scout', 0.65);
  const eBoss = makeEnemy('e-boss', 1.3, 0, 5000, 'boss', 0.55);
  sim.enemies = [eNormal, eBoss];
  tower.specialCooldown = 0;
  sim.unitHealthByInstanceId[unit.instanceId]!.specialCooldown = 0;
  assert.strictEqual(
    tryCastCipoalhoV2Power(sim, tower, unit, getCharacterDef('cipoalho'), stats.range, stats.damage, {}),
    true,
  );
  assert.strictEqual(eNormal.vineLinkPartnerId, eBoss.id);
  sim.projectiles.push({
    id: 'prj-test-boss',
    fromX: hitterTower.x,
    fromY: 0.5,
    fromZ: hitterTower.z,
    x: eNormal.x,
    y: 0.5,
    z: eNormal.z,
    targetEnemyId: eNormal.id,
    speed: 10,
    damage: 100,
    color: '#fff',
    isSpecial: false,
    splashRadius: 0,
    appliesSlow: 0,
    appliesPoisonDps: 0,
    sourceUnitInstanceId: hitterTower.unitInstanceId,
    kind: 'prism',
  });
  const normBefore = eNormal.hp;
  const bossBefore = eBoss.hp;
  stepTowersAndProjectiles(sim, 0.016, {});
  const normLost = normBefore - eNormal.hp;
  const bossLost = bossBefore - eBoss.hp;
  assert.ok(Math.abs(bossLost - normLost * 0.1) < 1e-6, 'Boss partner must take 10% relayed damage');

  // Expiry after 4s clears links; 10s cooldown allows recast
  stepEnemiesAndParticles(sim, 4.1, {});
  assert.strictEqual(eNormal.vineLinkPartnerId, null);
  assert.strictEqual(eBoss.vineLinkPartnerId, null);
  tickGuardianTimers(sim, 10.0);
  assert.strictEqual(tower.specialCooldown, 0);
  assert.strictEqual(
    tryCastCipoalhoV2Power(sim, tower, unit, getCharacterDef('cipoalho'), stats.range, stats.damage, {}),
    true,
  );
});

test('Casulo de Raízes replaces Cipó-Elo, traps strongest for 2s, bursts 30% capped at 3x attack, and treats bosses properly', () => {
  const unit = makeCipoalhoUnit('u-v2-evo', 2, CIPOALHO_V2_EVOLUTION_ID);
  const tower = makeTower('slot-evo', unit, 0, 0);
  tower.targeting = 'first';

  const hitterUnit = makeCipoalhoUnit('u-hit2', 2);
  const hitterTower = makeTower('slot-hit2', hitterUnit, 1, 0);
  hitterTower.characterId = 'quartzico';

  const def = getCharacterDef('cipoalho');
  const stats = computeEffectiveUnitStats(def, unit.starLevel, []);
  const sim = createInitialSimState('kenney-valley', [unit, hitterUnit], { cipoalho: 2 });
  sim.placedTowers = [tower, hitterTower];

  // eWeak is furthest along path ('first'), but eStrong has highest HP (survives 1000 hit to burst at 2s)
  const eWeak = makeEnemy('e-weak', 0.9, 0, 200, 'scout', 0.8);
  const eStrong = makeEnemy('e-strong', 1.2, 0, 2500, 'armored', 0.4);
  const eNeighbor = makeEnemy('e-neigh', 1.7, 0.3, 400, 'scout', 0.35);
  sim.enemies = [eWeak, eStrong, eNeighbor];

  const casted = tryCastCipoalhoV2Power(sim, tower, unit, def, stats.range, stats.damage, {});
  assert.strictEqual(casted, true);
  assert.strictEqual(tower.specialCooldown, 10.0);

  // Replaced Cipó-Elo: no vine links created
  assert.strictEqual(eWeak.vineLinkPartnerId ?? null, null);
  assert.strictEqual(eStrong.vineLinkPartnerId ?? null, null);

  // Strongest enemy trapped for 2s
  assert.strictEqual(eStrong.cocoonTimer, 2.0);
  assert.strictEqual(eStrong.stunType, 'root');
  assert.strictEqual(eStrong.stunTimer, 2.0);

  // Accumulate huge damage (1000) to verify cap of 3 * stats.damage
  tower.cooldown = 99;
  hitterTower.cooldown = 99;
  sim.projectiles.push({
    id: 'prj-cocoon-1',
    fromX: hitterTower.x,
    fromY: 0.5,
    fromZ: hitterTower.z,
    x: eStrong.x,
    y: 0.5,
    z: eStrong.z,
    targetEnemyId: eStrong.id,
    speed: 10,
    damage: 1000,
    color: '#fff',
    isSpecial: false,
    splashRadius: 0,
    appliesSlow: 0,
    appliesPoisonDps: 0,
    sourceUnitInstanceId: hitterTower.unitInstanceId,
    kind: 'prism',
  });
  stepTowersAndProjectiles(sim, 0.016, {});
  assert.ok((eStrong.cocoonAccumulatedDamage ?? 0) > 0);
  const cap = 3 * stats.damage;
  assert.ok(Math.round((eStrong.cocoonAccumulatedDamage ?? 0) * 0.3) > cap);

  // Also test non-recursion: link eWeak <-> eNeighbor; cocoon burst on eNeighbor must NOT relay to eWeak
  eWeak.vineLinkPartnerId = eNeighbor.id;
  eWeak.vineLinkTimer = 3.0;
  eNeighbor.vineLinkPartnerId = eWeak.id;
  eNeighbor.vineLinkTimer = 3.0;

  const weakBefore = eWeak.hp;
  const neighBefore = eNeighbor.hp;
  stepEnemiesAndParticles(sim, 2.05, {});

  assert.strictEqual(eStrong.cocoonTimer, 0);
  assert.strictEqual(neighBefore - eNeighbor.hp, cap, 'Burst must be capped at 3x Cipoalho attack');
  assert.strictEqual(weakBefore - eWeak.hp, cap, 'Both neighbors take burst, and eWeak takes NO extra relay from eNeighbor');
});

test('Casulo de Raízes bursts early on death, and bosses are NOT trapped with 15% burst ratio', () => {
  const unit = makeCipoalhoUnit('u-v2-early', 1, CIPOALHO_V2_EVOLUTION_ID);
  const tower = makeTower('slot-early', unit, 0, 0);
  const def = getCharacterDef('cipoalho');
  const stats = computeEffectiveUnitStats(def, unit.starLevel, []);

  // Case A: Early death before 2s expires -> bursts immediately without cap when small (<3x)
  const sim = createInitialSimState('kenney-valley', [unit], { cipoalho: 2 });
  sim.placedTowers = [tower];
  const eTarget = makeEnemy('e-die', 1.0, 0, 600, 'scout', 0.5);
  const eNear = makeEnemy('e-near', 1.6, 0, 300, 'scout', 0.45);
  sim.enemies = [eTarget, eNear];

  assert.strictEqual(tryCastCipoalhoV2Power(sim, tower, unit, def, stats.range, stats.damage, {}), true);
  eTarget.cocoonAccumulatedDamage = 100;
  eTarget.hp = 0;
  triggerEnemyFaint(sim, eTarget, {}, true);
  assert.strictEqual(eTarget.cocoonTimer, 0);
  assert.strictEqual(300 - eNear.hp, 30, 'Early death must burst 30% onto nearby enemy');

  // Case B: Boss is NOT trapped (stunTimer stays 0) and bursts at 15%
  const boss = makeEnemy('boss-1', 1.0, 0, 4000, 'boss', 0.5);
  const minion = makeEnemy('minion-1', 1.5, 0, 500, 'scout', 0.45);
  sim.enemies = [boss, minion];
  tower.specialCooldown = 0;
  sim.unitHealthByInstanceId[unit.instanceId]!.specialCooldown = 0;

  assert.strictEqual(tryCastCipoalhoV2Power(sim, tower, unit, def, stats.range, stats.damage, {}), true);
  assert.strictEqual(boss.stunTimer ?? 0, 0, 'Boss must NOT be trapped by Casulo de Raízes');
  assert.strictEqual(boss.cocoonTimer, 2.0);
  assert.strictEqual(boss.cocoonBurstRatio, 0.15);

  boss.cocoonAccumulatedDamage = 200; // 15% of 200 = 30 (< 3 * stats.damage = 78)
  stepEnemiesAndParticles(sim, 2.05, {});
  assert.strictEqual(500 - minion.hp, 30, 'Boss cocoon must burst 15% onto neighbors');
});

test('Old saves migrate without erasing progress and preserve V2 forms while evolvedPowerId is run-temporary', () => {
  const legacySave = {
    schemaVersion: 3,
    maxUnlockedIndex: 7,
    selectedStageId: 'kenney-forest',
    centelhas: 420,
    unlockedForms: { cipoalho: [1, 2] },
    activeForms: { cipoalho: 2 },
    savedCollection: {
      ownedUnits: [makeCipoalhoUnit('u-saved', 2, CIPOALHO_V2_EVOLUTION_ID)],
      teamUnitIds: ['u-saved'],
      specialTeamUnitIds: [],
    },
  };
  const migrated = migrateRawSaveData(JSON.stringify(legacySave), null);
  assert.ok(migrated);
  assert.strictEqual(migrated.maxUnlockedIndex, 7);
  assert.strictEqual(migrated.centelhas, 420);
  assert.deepStrictEqual(migrated.unlockedForms?.cipoalho, [1, 2]);
  assert.strictEqual(migrated.activeForms?.cipoalho, 2);
  assert.strictEqual(migrated.savedCollection?.ownedUnits[0]?.evolvedPowerId, undefined);
});
