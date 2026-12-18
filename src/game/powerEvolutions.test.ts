import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTER_ROSTER } from './data/characters';
import { EVOLVED_POWER_IDS } from './data/powerEvolutionsConfig';
import {
  activateContractAction,
  generateContractOffer,
  syncContractState,
} from './actions/contractActions';
import {
  activateGravityCallAction,
  activateImpulseRibbonAction,
  chooseUnitPowerEvolutionAction,
  getEligibleImpulseTargets,
  getEligibleRescueTargets,
  rescueAllyAction,
} from './actions/matchActions';
import { migrateRawSaveData, persistProgressSave } from './persistence';
import {
  applyEvolvedSpecialPowerOnHit,
  createEnemyForWave,
  getCharacterDef,
  getEffectiveActivatableKind,
  getEffectiveMaxEnergy,
  getEffectiveSpecialPowerInfo,
  isPactarioContractEnabled,
  isPowerEvolutionActive,
  tickGuardianTimers,
  tryTriggerEvolutionDeflect,
} from './rules';
import { createInitialSimState } from './simulation/initState';
import { stepEnemiesAndParticles } from './simulation/stepEnemies';
import { stepEnemyAttacksAndProjectiles } from './simulation/stepEnemyAttacks';
import type { EnemyInstance, OwnedUnit, PlacedTower } from '../types/game';

function makeUnit(
  instanceId: string,
  characterId: string,
  evolvedPowerId?: string,
  starLevel: 1 | 2 | 3 = 2,
): OwnedUnit {
  return {
    instanceId,
    characterId,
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
    hp: 250,
    maxHp: 250,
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

function makeEnemy(id: string, x: number, z: number, hp = 400): EnemyInstance {
  const en = createEnemyForWave('scout', 1, id, 'kenney-valley');
  en.x = x;
  en.z = z;
  en.hp = hp;
  en.maxHp = hp;
  en.pathProgress = 0.45;
  return en;
}

test('exact 16 characters have optional powerEvolution and 4 untouched species have none', () => {
  const expectedEvolved = [
    'cipoalho', 'lamparim', 'cofrelo', 'conchelo', 'bumbatu', 'birutim',
    'nevoar', 'zunzal', 'potira', 'lunalito', 'dobrim', 'pactario',
    'alquimista', 'melirio', 'marulhinho', 'penumbrim',
  ];
  const expectedUntouched = ['quartzico', 'tiquim-cap', 'assovio-cap', 'lajota-cap'];

  const actualEvolved = CHARACTER_ROSTER.filter((c) => Boolean(c.powerEvolution)).map((c) => c.id);
  assert.deepStrictEqual(actualEvolved.sort(), [...expectedEvolved].sort());

  for (const id of expectedUntouched) {
    assert.strictEqual(getCharacterDef(id).powerEvolution, undefined, `${id} must remain without powerEvolution`);
  }
  assert.strictEqual(getCharacterDef('lunalito').name, 'Lunálito');
  assert.strictEqual(getCharacterDef('cofrelo').specialAttackName, 'Giro do Mealheiro');
});

test('deferral keeps base power active and acceptance replaces it exclusively without auto-evolving', () => {
  const sim = createInitialSimState('kenney-valley', [makeUnit('u-cip', 'cipoalho')]);
  const def = getCharacterDef('cipoalho');
  const unitBefore = sim.ownedUnits[0];
  assert.strictEqual(isPowerEvolutionActive(unitBefore, def), false);
  assert.strictEqual(getEffectiveSpecialPowerInfo(unitBefore, def).specialAttackName, 'Rede Viva');

  const res = chooseUnitPowerEvolutionAction(sim, 'u-cip', EVOLVED_POWER_IDS.CIPOALHO);
  assert.strictEqual(res.evolved, true);
  const unitAfter = sim.ownedUnits[0];
  assert.strictEqual(isPowerEvolutionActive(unitAfter, def), true);
  const info = getEffectiveSpecialPowerInfo(unitAfter, def);
  assert.strictEqual(info.specialAttackName, 'Semente Marcadora');
  assert.strictEqual(info.replacesPowerName, 'Rede Viva');
  assert.strictEqual(chooseUnitPowerEvolutionAction(sim, 'u-cip', EVOLVED_POWER_IDS.CIPOALHO).evolved, false);
});

test('Cipoalho (Semente Marcadora) & Lamparim (Farol de Brasa) replace base mechanics cleanly', () => {
  const uCip = makeUnit('u1', 'cipoalho', EVOLVED_POWER_IDS.CIPOALHO);
  const tCip = makeTower('tw1', uCip, 0, 0);
  const eCip = makeEnemy('e1', 1, 0);
  const sim = createInitialSimState('kenney-valley', [uCip]);
  sim.placedTowers = [tCip];
  sim.enemies = [eCip];

  applyEvolvedSpecialPowerOnHit(sim, tCip, uCip, getCharacterDef('cipoalho'), eCip, 2.5, {}, (en, s = 1) => {
    en.hp -= Math.round(30 * s);
  });
  assert.ok((eCip.targetMarkTimer ?? 0) > 0 && eCip.poisonTimer > 0);
  assert.strictEqual(sim.hazardZones.length, 0);
  assert.ok(sim.powerVfx.some((v) => v.kind === 'semente_marcadora'));

  const uLamp = makeUnit('u2', 'lamparim', EVOLVED_POWER_IDS.LAMPARIM);
  const tLamp = makeTower('tw2', uLamp, 0, 0);
  const eFront1 = makeEnemy('ef1', 1.4, 0, 300);
  const eFront2 = makeEnemy('ef2', 2.0, 0.35, 300);
  const eBack = makeEnemy('eb', -1.8, 0, 300);
  sim.ownedUnits = [uLamp];
  sim.placedTowers = [tLamp];
  sim.enemies = [eFront1, eFront2, eBack];
  sim.powerVfx = [];

  applyEvolvedSpecialPowerOnHit(sim, tLamp, uLamp, getCharacterDef('lamparim'), eFront1, 3.0, {}, (en, s = 1) => {
    en.hp -= Math.round(40 * s);
  });
  assert.ok((eFront1.targetMarkTimer ?? 0) > 0 && (eFront2.targetMarkTimer ?? 0) > 0);
  assert.ok(eFront2.hp < 300 && eBack.hp === 300);
  assert.strictEqual(eFront1.fireflyMarkTimer ?? 0, 0);
  assert.ok(sim.powerVfx.some((v) => v.kind === 'farol_brasa'));
});

test('Cofrelo (Escotilha Blindada) & Conchelo (Casco Ressonante) deflect semantics differ cleanly', () => {
  const uCof = makeUnit('u-cof', 'cofrelo', EVOLVED_POWER_IDS.COFRELO);
  const uCon = makeUnit('u-con', 'conchelo', EVOLVED_POWER_IDS.CONCHELO);
  const tCof = makeTower('tw-cof', uCof, 0, 0);
  const tCon = makeTower('tw-con', uCon, 2, 0);
  const e1 = makeEnemy('e1', 0.8, 0, 300);
  const e2 = makeEnemy('e2', 2.6, 0, 300);
  const sim = createInitialSimState('kenney-valley', [uCof, uCon]);
  sim.placedTowers = [tCof, tCon];
  sim.enemies = [e1, e2];

  applyEvolvedSpecialPowerOnHit(sim, tCof, uCof, getCharacterDef('cofrelo'), e1, 2.0, {}, () => {});
  assert.strictEqual(e1.stunTimer ?? 0, 0);
  assert.strictEqual(tCof.hatchBlocksRemaining, 2);
  assert.ok((tCof.shield ?? 0) > 0);
  assert.strictEqual(tryTriggerEvolutionDeflect(sim, uCof.instanceId, false), true);
  assert.strictEqual(tryTriggerEvolutionDeflect(sim, uCof.instanceId, true), true);
  assert.strictEqual(tCof.hatchBlocksRemaining, 0);

  const prevProgress = e2.pathProgress;
  applyEvolvedSpecialPowerOnHit(sim, tCon, uCon, getCharacterDef('conchelo'), e2, 2.2, {}, () => {});
  assert.strictEqual(e2.pathProgress, prevProgress);
  assert.ok(e2.slowTimer > 0);
  assert.strictEqual(tCon.sonicBlocksRemaining, 2);
  assert.strictEqual(tryTriggerEvolutionDeflect(sim, uCon.instanceId, false), false, 'Casco must NOT block melee hits');
  assert.strictEqual(tryTriggerEvolutionDeflect(sim, uCon.instanceId, true), true, 'Casco blocks ranged projectiles');

  // Ranged projectile integration check in stepEnemyAttacks
  sim.enemyProjectiles.push({
    id: 'ep-1',
    fromX: tCon.x,
    fromY: 0.4,
    fromZ: tCon.z,
    x: tCon.x,
    y: 0.4,
    z: tCon.z,
    targetUnitInstanceId: tCon.unitInstanceId,
    targetX: tCon.x,
    targetY: 0.4,
    targetZ: tCon.z,
    sourceEnemyKind: 'scout',
    damage: 25,
    speed: 6,
    color: '#fff',
  });
  stepEnemyAttacksAndProjectiles(sim, 0.05, {});
  assert.strictEqual(tCon.hp, 250);
  assert.strictEqual(tCon.sonicBlocksRemaining, 0);
});

test('Bumbatu (Baqueta Sísmica), Birutim (Brisa), Nevoar (Nuvem), Zunzal (Giro) & Potira (Flecha)', () => {
  const uBum = makeUnit('ub', 'bumbatu', EVOLVED_POWER_IDS.BUMBATU);
  const uBir = makeUnit('ubi', 'birutim', EVOLVED_POWER_IDS.BIRUTIM);
  const uNev = makeUnit('un', 'nevoar', EVOLVED_POWER_IDS.NEVOAR);
  const uZun = makeUnit('uz', 'zunzal', EVOLVED_POWER_IDS.ZUNZAL);
  const uPot = makeUnit('up', 'potira', EVOLVED_POWER_IDS.POTIRA);

  const tBum = makeTower('tb', uBum, 0, 0);
  const tBir = makeTower('tbi', uBir, 2, 0);
  const tNev = makeTower('tn', uNev, 4, 0);
  const tAlly = makeTower('ta', uPot, 4.8, 0);
  const tZun = makeTower('tz', uZun, 7, 0);

  const sim = createInitialSimState('kenney-valley', [uBum, uBir, uNev, uZun, uPot]);
  sim.placedTowers = [tBum, tBir, tNev, tAlly, tZun];

  // Bumbatu: stuns without 4s armorStrip
  const eb1 = makeEnemy('eb1', 1.2, 0, 300);
  const eb2 = makeEnemy('eb2', 1.5, 0.5, 300);
  sim.enemies = [eb1, eb2];
  applyEvolvedSpecialPowerOnHit(sim, tBum, uBum, getCharacterDef('bumbatu'), eb1, 2.5, {}, (en, s = 1) => {
    en.hp -= Math.round(30 * s);
  });
  assert.ok((eb1.stunTimer ?? 0) > 0 && (eb2.stunTimer ?? 0) > 0);
  assert.strictEqual(eb1.armorStripTimer ?? 0, 0);

  // Birutim: deflect charge on self + ally, no speedBuffTimer
  applyEvolvedSpecialPowerOnHit(sim, tBir, uBir, getCharacterDef('birutim'), eb1, 2.6, {}, () => {});
  assert.strictEqual(tBir.breezeBlocksRemaining, 1);
  assert.strictEqual(tBir.speedBuffTimer ?? 0, 0);
  assert.strictEqual(tryTriggerEvolutionDeflect(sim, uBir.instanceId, false), true);

  // Nevoar: dew charges on nearest ally (tAlly), no veu hazard zone
  applyEvolvedSpecialPowerOnHit(sim, tNev, uNev, getCharacterDef('nevoar'), eb1, 2.6, {}, () => {});
  assert.strictEqual(tAlly.dewBlocksRemaining, 2);
  assert.strictEqual(sim.hazardZones.filter((z) => z.sourceCharacterId === 'nevoar').length, 0);
  assert.strictEqual(tryTriggerEvolutionDeflect(sim, tAlly.unitInstanceId, true), true);

  // Zunzal: multi-target arc without Rasante distance multiplier
  const ez1 = makeEnemy('ez1', 7.2, 0, 500);
  const ez2 = makeEnemy('ez2', 7.5, 0, 500);
  sim.enemies = [ez1, ez2];
  applyEvolvedSpecialPowerOnHit(sim, tZun, uZun, getCharacterDef('zunzal'), ez1, 2.5, {}, (en, s = 1) => {
    en.hp -= Math.round(40 * s);
  });
  ez1.hp -= 40;
  assert.ok(ez1.hp < 500 && ez2.hp < 500);
  assert.ok(sim.powerVfx.some((v) => v.kind === 'giro_eletrico'));

  // Potira: places flare_beacon and marks enemies inside it
  const ep = makeEnemy('ep', 5.0, 1.0, 400);
  ep.speed = 0;
  sim.enemies = [ep];
  sim.hazardZones = [];
  applyEvolvedSpecialPowerOnHit(sim, tAlly, uPot, getCharacterDef('potira'), ep, 4.0, {}, () => {});
  assert.strictEqual(sim.hazardZones[0]?.kind, 'flare_beacon');
  ep.targetMarkTimer = 0;
  stepEnemiesAndParticles(sim, 0.1, {});
  assert.ok((ep.targetMarkTimer ?? 0) > 0);
});

test('Lunálito (Âncora Lunar) & Dobrim (Fita de Impulso) evolved activatables work cleanly', () => {
  const uLun = makeUnit('ul', 'lunalito', EVOLVED_POWER_IDS.LUNALITO);
  const uDob = makeUnit('ud', 'dobrim', EVOLVED_POWER_IDS.DOBRIM);
  const uTarget = makeUnit('ut', 'cipoalho');
  const tLun = makeTower('tl', uLun, 1, 1);
  const tDob = makeTower('td', uDob, 2, 1);
  const tTarget = makeTower('tt', uTarget, 3, 1);
  tLun.energy = getCharacterDef('lunalito').maxEnergy;
  tDob.energy = getCharacterDef('dobrim').maxEnergy;
  tTarget.specialCooldown = 5;
  tTarget.energy = 0;

  const enemy = makeEnemy('el', 1.8, 1.1, 400);
  const sim = createInitialSimState('kenney-valley', [uLun, uDob, uTarget]);
  sim.placedTowers = [tLun, tDob, tTarget];
  sim.enemies = [enemy];

  assert.strictEqual(getEffectiveActivatableKind(uLun, getCharacterDef('lunalito')), 'lunar_anchor');
  const gravRes = activateGravityCallAction(sim, tLun.slotId, {});
  assert.strictEqual(gravRes.activated, true);
  assert.strictEqual(tLun.tauntTimer ?? 0, 0);
  assert.strictEqual(enemy.tauntTimer ?? 0, 0);
  assert.strictEqual(sim.hazardZones.some((z) => z.kind === 'lunar_anchor'), true);
  assert.strictEqual(sim.powerVfx.some((v) => v.kind === 'ancora_lunar'), true);

  assert.strictEqual(getEffectiveActivatableKind(uDob, getCharacterDef('dobrim')), 'impulse_ribbon');
  assert.strictEqual(getEligibleRescueTargets(sim, tDob.slotId).length, 0);
  assert.strictEqual(rescueAllyAction(sim, tDob.slotId, tTarget.slotId, 4, 4).rescued, false);
  assert.strictEqual(getEligibleImpulseTargets(sim, tDob.slotId).length, 2);

  const impRes = activateImpulseRibbonAction(sim, tDob.slotId, tTarget.slotId, {});
  assert.strictEqual(impRes.activated, true);
  assert.ok((tTarget.impulseBuffTimer ?? 0) > 0 && tTarget.energy === 1);
  assert.strictEqual(tTarget.specialCooldown, 2);
  assert.strictEqual(sim.powerVfx.some((v) => v.kind === 'fita_impulso'), true);

  tickGuardianTimers(sim, 6.0);
  assert.strictEqual(tTarget.impulseBuffTimer ?? 0, 0);
});

test('Pactário (Selo de Anulação) disables contracts, charges 3 energy, shatters shields & interrupts windups', () => {
  const uPacBase = makeUnit('up-base', 'pactario');
  assert.strictEqual(getEffectiveMaxEnergy(uPacBase, getCharacterDef('pactario')), 0);
  assert.strictEqual(isPactarioContractEnabled(uPacBase), true);

  const sim = createInitialSimState('kenney-valley', [uPacBase]);
  const tPac = makeTower('tp', uPacBase, 0, 0);
  sim.placedTowers = [tPac];
  assert.ok(generateContractOffer(sim, [uPacBase.instanceId], []));
  const offer = generateContractOffer(sim, [uPacBase.instanceId], [])!;
  assert.strictEqual(activateContractAction(sim, offer, offer.availableBets[0]).activated, true);

  chooseUnitPowerEvolutionAction(sim, uPacBase.instanceId, EVOLVED_POWER_IDS.PACTARIO);
  const uPacEvo = sim.ownedUnits[0];
  assert.strictEqual(getEffectiveMaxEnergy(uPacEvo, getCharacterDef('pactario')), 3);
  assert.strictEqual(isPactarioContractEnabled(uPacEvo), false);
  assert.strictEqual(syncContractState(sim, [uPacEvo.instanceId], []), 'not_equipped');
  assert.strictEqual(sim.activeContract?.suspended, true);

  const esc = createEnemyForWave('escudeco', 8, 'esc-1', 'kenney-valley');
  esc.x = 1.0;
  esc.z = 0;
  esc.shieldHp = 120;
  esc.abilityPhase = 'windup';
  esc.abilityWarningTimer = 0.5;
  sim.enemies = [esc];

  tPac.energy = 3;
  tPac.cooldown = 0;
  applyEvolvedSpecialPowerOnHit(sim, tPac, uPacEvo, getCharacterDef('pactario'), esc, 2.8, {}, (en, s = 1) => {
    en.hp -= Math.round(22 * s);
  });
  assert.strictEqual(esc.shieldHp, 0);
  assert.strictEqual(esc.abilityPhase, 'idle');
  assert.ok((esc.armorStripTimer ?? 0) > 0);
  assert.ok(sim.powerVfx.some((v) => v.kind === 'selo_anulacao'));
});

test('evolvedPowerId is omitted in save/load roundtrip as power evolutions are run-temporary', () => {
  const saved = makeUnit('u-save', 'lamparim', EVOLVED_POWER_IDS.LAMPARIM, 2);
  persistProgressSave({
    maxUnlockedIndex: 4,
    selectedStageId: 'kenney-valley',
    savedCollection: {
      ownedUnits: [saved],
      teamUnitIds: ['u-save'],
      specialTeamUnitIds: [],
    },
  });
  const migrated = migrateRawSaveData(
    JSON.stringify({
      schemaVersion: 3,
      maxUnlockedIndex: 4,
      selectedStageId: 'kenney-valley',
      savedCollection: {
        ownedUnits: [saved],
        teamUnitIds: ['u-save'],
        specialTeamUnitIds: [],
      },
    }),
    null,
  );
  assert.strictEqual(migrated?.savedCollection?.ownedUnits[0]?.evolvedPowerId, undefined);
});
