import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTER_ROSTER } from './data/characters';
import {
  ALQUIMISTA_DEF,
  MARULHINHO_DEF,
  MELIRIO_DEF,
  PENUMBRIM_DEF,
} from './data/batchFourConfig';
import {
  buildAlchemistModel,
  buildBeekeeperModel,
  buildShadowVigilanteModel,
  buildTideMasterModel,
} from '../three/models/builders/batchFourBuilders';
import { CREATURE_MOTION_PROFILES } from '../three/models/rigProfiles';
import { buildCreatureSvgDataUri } from './creatureArt';
import { CREATURE_SCALE_MAP } from './creatureScaleMap';
import {
  applyBatchFourSpecialPower,
  applyTargetMarkState,
  applyWetState,
  ALCHEMY_MIXTURE_NAMES,
  getEffectiveSpecialPowerInfo,
  isPowerEvolutionActive,
  resolveWetElementalReaction,
} from './rules/batchFourPowerRules';
import { computeDamageAgainstEnemy, createEnemyForWave } from './rules/combatRules';
import { tryTriggerCamouflageEvade } from './rules/guardianCombatRules';
import { createInitialSimState } from './simulation/initState';
import { stepEnemiesAndParticles } from './simulation/stepEnemies';
import { chooseUnitPowerEvolutionAction } from './actions/matchActions';
import { CURRENT_SAVE_SCHEMA_VERSION, migrateRawSaveData, persistProgressSave } from './persistence';
import type { EnemyInstance, OwnedUnit, PlacedTower } from '../types/game';

function makePlacedTower(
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
    hp: 200,
    maxHp: 200,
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

function makeTestEnemy(id: string, x: number, z: number, hp = 300): EnemyInstance {
  const en = createEnemyForWave('scout', 1, id, 'kenney-valley');
  en.x = x;
  en.z = z;
  en.hp = hp;
  en.maxHp = hp;
  en.pathProgress = 0.45;
  return en;
}

test('Batch 4 guardians (Melírio, Marulhinho, Alquimista, Penumbrim) are defined in roster', () => {
  const ids = ['melirio', 'marulhinho', 'alquimista', 'penumbrim'];

  for (const id of ids) {
    const character = CHARACTER_ROSTER.find((c) => c.id === id);
    assert.ok(character, `Character ${id} must exist in CHARACTER_ROSTER`);
    assert.ok(character.cost > 0, `${id} must have a valid positive cost`);
    assert.ok(character.baseDamage > 0, `${id} must have positive damage`);
    assert.ok(character.range > 0, `${id} must have positive range`);
    assert.ok(character.attackSpeed > 0, `${id} must have positive attack speed`);
    assert.ok(character.specialPower, `${id} must have a special power configured`);
    assert.ok(character.powerEvolution, `${id} must have an optional powerEvolution configured`);

    const uri = buildCreatureSvgDataUri(id, '#72A24A');
    assert.ok(uri.startsWith('data:image/svg+xml'), `${id} must generate an SVG data URI`);
    assert.ok(CREATURE_SCALE_MAP[id], `${id} must have a scale defined in CREATURE_SCALE_MAP`);
  }
});

test('Batch 4 guardians match specific visual, rig, and mechanical profiles', () => {
  assert.strictEqual(MELIRIO_DEF.roleLabel, 'Invocador de Enxame');
  assert.strictEqual(MELIRIO_DEF.specialPower?.kind, 'swarm_harvest');
  assert.strictEqual(MELIRIO_DEF.specialPower?.bonusGold, 12);
  assert.strictEqual(MELIRIO_DEF.powerEvolution?.id, 'escudo_cera_protetora');

  assert.strictEqual(MARULHINHO_DEF.roleLabel, 'Mestre das Águas');
  assert.strictEqual(MARULHINHO_DEF.specialPower?.kind, 'tide_wave');
  assert.strictEqual(MARULHINHO_DEF.specialPower?.pushBackDistance, 1.6);
  assert.strictEqual(MARULHINHO_DEF.powerEvolution?.id, 'redemoinho_baixamar');

  assert.strictEqual(ALQUIMISTA_DEF.roleLabel, 'Mestre dos Frascos');
  assert.strictEqual(ALQUIMISTA_DEF.specialPower?.kind, 'alchemy_splash');
  assert.strictEqual(ALQUIMISTA_DEF.specialPower?.splashRadius, 1.8);
  assert.strictEqual(ALQUIMISTA_DEF.powerEvolution?.id, 'catalisador_bancada');

  assert.strictEqual(PENUMBRIM_DEF.roleLabel, 'Assassino Sombrio');
  assert.strictEqual(PENUMBRIM_DEF.specialPower?.kind, 'shadow_strike');
  assert.strictEqual(PENUMBRIM_DEF.specialPower?.criticalMultiplier, 2.4);
  assert.strictEqual(PENUMBRIM_DEF.powerEvolution?.id, 'fio_de_prisma');

  assert.strictEqual(CREATURE_MOTION_PROFILES[MELIRIO_DEF.archetype].basicAttack, 'honey_dipper');
  assert.strictEqual(CREATURE_MOTION_PROFILES[MARULHINHO_DEF.archetype].basicAttack, 'water_jet');
  assert.strictEqual(CREATURE_MOTION_PROFILES[ALQUIMISTA_DEF.archetype].basicAttack, 'flask_toss');
  assert.strictEqual(CREATURE_MOTION_PROFILES[PENUMBRIM_DEF.archetype].basicAttack, 'tactical_dart');
});

test('Batch 4 procedural 3D model builders execute without error', () => {
  const beekeeper = buildBeekeeperModel({ primaryColor: '#E5A93C', accentColor: '#4A3525' });
  assert.ok(beekeeper && beekeeper.children.length > 0, 'Melírio model must build');

  const tideMaster = buildTideMasterModel({ primaryColor: '#3A88B8', accentColor: '#7CE8E2' });
  assert.ok(tideMaster && tideMaster.children.length > 0, 'Marulhinho model must build');

  const alchemist = buildAlchemistModel({ primaryColor: '#4B3E6B', accentColor: '#78C850' });
  assert.ok(alchemist && alchemist.children.length > 0, 'Alquimista model must build');

  const shadowVigilante = buildShadowVigilanteModel({ primaryColor: '#242436', accentColor: '#8E44AD' });
  assert.ok(shadowVigilante && shadowVigilante.children.length > 0, 'Penumbrim model must build');
});

test('Melírio: base Sinergia Floral & Coleta de Néctar vs evolved Escudo de Cera Protetora', () => {
  const s = createInitialSimState('kenney-valley');
  const melirioUnit: OwnedUnit = {
    instanceId: 'u-mel',
    characterId: 'melirio',
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  };
  const allyUnit: OwnedUnit = {
    instanceId: 'u-ally',
    characterId: 'cipoalho',
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  };
  s.ownedUnits = [melirioUnit, allyUnit];
  const melTower = makePlacedTower('tw-mel', melirioUnit, 0, 0);
  const allyTower = makePlacedTower('tw-ally', allyUnit, 1.5, 0);
  s.placedTowers = [melTower, allyTower];

  const enemy = makeTestEnemy('e1', 1, 1);
  s.enemies = [enemy];
  const startGold = s.gold;

  // Base power
  const infoBase = getEffectiveSpecialPowerInfo(melirioUnit, MELIRIO_DEF);
  assert.strictEqual(infoBase.isEvolved, false);
  assert.strictEqual(infoBase.specialAttackName, MELIRIO_DEF.specialAttackName);

  applyBatchFourSpecialPower(
    s,
    melTower,
    melirioUnit,
    MELIRIO_DEF,
    enemy,
    MELIRIO_DEF.baseDamage,
    MELIRIO_DEF.range,
    {},
    () => {},
  );

  assert.strictEqual(s.gold, startGold + 12, 'Coleta de Néctar must grant +12 gold');
  assert.strictEqual(s.hazardZones.length, 1);
  assert.strictEqual(s.hazardZones[0].kind, 'floral', 'Sinergia Floral creates floral bed');
  assert.strictEqual(enemy.stunType, 'root', 'Sinergia Floral roots enemy in area');
  assert.strictEqual(melTower.shield, 0, 'Base Melírio does not grant wax shield');

  // Optional player-chosen evolution replaces Sinergia Floral & Coleta de Néctar
  const evoResult = chooseUnitPowerEvolutionAction(s, 'u-mel', 'escudo_cera_protetora');
  assert.strictEqual(evoResult.evolved, true);
  const evolvedMel = s.ownedUnits.find((u) => u.instanceId === 'u-mel')!;
  assert.strictEqual(isPowerEvolutionActive(evolvedMel, MELIRIO_DEF), true);

  s.hazardZones = [];
  const goldBeforeEvo = s.gold;
  applyBatchFourSpecialPower(
    s,
    melTower,
    evolvedMel,
    MELIRIO_DEF,
    enemy,
    MELIRIO_DEF.baseDamage,
    MELIRIO_DEF.range,
    {},
    () => {},
  );

  assert.strictEqual(s.gold, goldBeforeEvo, 'Evolved Melírio must NOT grant Nectar gold');
  assert.strictEqual(s.hazardZones.length, 0, 'Evolved Melírio must NOT spawn floral bed');
  assert.ok((melTower.shield ?? 0) > 0, 'Escudo de Cera Protetora shields Melírio');
  assert.ok((allyTower.shield ?? 0) > 0, 'Escudo de Cera Protetora shields nearby ally');
  assert.ok((melTower.waxShieldTimer ?? 0) > 0);
});

test('Marulhinho: Estado Molhado synergies, base Onda de Maré vs evolved Redemoinho de Baixamar', () => {
  const s = createInitialSimState('kenney-valley');
  const marUnit: OwnedUnit = {
    instanceId: 'u-mar',
    characterId: 'marulhinho',
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  };
  s.ownedUnits = [marUnit];
  const marTower = makePlacedTower('tw-mar', marUnit, 0, 0);
  s.placedTowers = [marTower];

  const enemy = makeTestEnemy('e1', 0.5, 0.5, 500);
  enemy.pathProgress = 0.5;
  s.enemies = [enemy];

  // Wet + Electric (Zunzal) synergy
  applyWetState(enemy, marUnit.instanceId, 4.0);
  const zunzalDef = CHARACTER_ROSTER.find((c) => c.id === 'zunzal')!;
  let electricBonus = 0;
  resolveWetElementalReaction(s, enemy, zunzalDef, 40, 'u-zunzal', (_en, bonus) => {
    electricBonus = bonus;
  });
  assert.ok(electricBonus >= 8, 'Wet + Electric must trigger bonus shock damage');
  assert.strictEqual(enemy.stunType, 'stun');
  assert.strictEqual(enemy.wetTimer, 0, 'Electric reaction consumes Wet state');

  // Wet + Ice (Conchelo) synergy
  applyWetState(enemy, marUnit.instanceId, 4.0);
  const concheloDef = CHARACTER_ROSTER.find((c) => c.id === 'conchelo')!;
  resolveWetElementalReaction(s, enemy, concheloDef, 25, 'u-conchelo', () => {});
  assert.strictEqual(enemy.stunType, 'freeze', 'Wet + Ice must freeze enemy');

  // Base Onda de Maré pushes back and applies slow + Wet
  const progressBeforeWave = enemy.pathProgress;
  applyBatchFourSpecialPower(
    s,
    marTower,
    marUnit,
    MARULHINHO_DEF,
    enemy,
    MARULHINHO_DEF.baseDamage,
    MARULHINHO_DEF.range,
    {},
    () => {},
  );
  assert.ok(enemy.pathProgress < progressBeforeWave, 'Onda de Maré must push enemy back');
  assert.ok((enemy.wetTimer ?? 0) >= 5.0, 'Onda de Maré applies Estado Molhado');

  // Evolved Redemoinho de Baixamar replaces instant pushback with whirlpool pulling hazard
  chooseUnitPowerEvolutionAction(s, 'u-mar', 'redemoinho_baixamar');
  const evolvedMar = s.ownedUnits.find((u) => u.instanceId === 'u-mar')!;
  const progressBeforeWhirlpool = enemy.pathProgress;

  applyBatchFourSpecialPower(
    s,
    marTower,
    evolvedMar,
    MARULHINHO_DEF,
    enemy,
    MARULHINHO_DEF.baseDamage,
    MARULHINHO_DEF.range,
    {},
    () => {},
  );

  assert.strictEqual(enemy.pathProgress, progressBeforeWhirlpool, 'Redemoinho replaces instant pushback');
  assert.strictEqual(s.hazardZones.length, 1);
  assert.strictEqual(s.hazardZones[0].kind, 'whirlpool');

  // Stepping enemies inside whirlpool pulls them toward center
  const eFar = makeTestEnemy('e-far', enemy.x + 1.4, enemy.z, 300);
  s.enemies.push(eFar);
  const distBefore = Math.hypot(eFar.x - s.hazardZones[0].x, eFar.z - s.hazardZones[0].z);
  stepEnemiesAndParticles(s, 0.25, {});
  const distAfter = Math.hypot(eFar.x - s.hazardZones[0].x, eFar.z - s.hazardZones[0].z);
  assert.ok(distAfter < distBefore, 'Whirlpool hazard must pull nearby enemies toward center');
});

test('Alquimista: 6 deterministic mixtures vs evolved Catalisador de Bancada', () => {
  const s = createInitialSimState('kenney-valley');
  const alchUnit: OwnedUnit = {
    instanceId: 'u-alch',
    characterId: 'alquimista',
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  };
  const allyUnit: OwnedUnit = {
    instanceId: 'u-ally2',
    characterId: 'cipoalho',
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  };
  s.ownedUnits = [alchUnit, allyUnit];
  const alchTower = makePlacedTower('tw-alch', alchUnit, 0, 0);
  const allyTower = makePlacedTower('tw-ally2', allyUnit, 1.2, 0);
  allyTower.hp = 100;
  s.placedTowers = [alchTower, allyTower];

  assert.strictEqual(ALCHEMY_MIXTURE_NAMES.length, 6);
  const expectedKinds = ['poison', 'fire', 'acid', 'smoke', 'slow_gel'];

  for (let i = 0; i < 6; i++) {
    s.hazardZones = [];
    const enemy = makeTestEnemy(`e-mix-${i}`, 1, 0, 400);
    s.enemies = [enemy];
    applyBatchFourSpecialPower(
      s,
      alchTower,
      alchUnit,
      ALQUIMISTA_DEF,
      enemy,
      ALQUIMISTA_DEF.baseDamage,
      ALQUIMISTA_DEF.range,
      {},
      () => {},
    );
    assert.strictEqual(alchTower.alchemyMixIndex, i);
    if (i < 5) {
      assert.strictEqual(s.hazardZones[0].kind, expectedKinds[i], `Mix ${i} should create ${expectedKinds[i]}`);
    } else {
      assert.ok((allyTower.speedBuffTimer ?? 0) > 0, 'Mix 5 (Benefício) speeds up allies');
      assert.ok(allyTower.hp > 100, 'Mix 5 (Benefício) heals damaged allies');
    }
  }

  // Evolved Catalisador de Bancada replaces the 6-mixture cycle
  chooseUnitPowerEvolutionAction(s, 'u-alch', 'catalisador_bancada');
  const evolvedAlch = s.ownedUnits.find((u) => u.instanceId === 'u-alch')!;
  const allyEnergyBefore = allyTower.energy;
  s.hazardZones = [];
  const enemyCat = makeTestEnemy('e-cat', 1, 0, 400);
  s.enemies = [enemyCat];

  applyBatchFourSpecialPower(
    s,
    alchTower,
    evolvedAlch,
    ALQUIMISTA_DEF,
    enemyCat,
    ALQUIMISTA_DEF.baseDamage,
    ALQUIMISTA_DEF.range,
    {},
    () => {},
  );

  assert.ok((allyTower.catalystBuffTimer ?? 0) > 0, 'Catalisador buffs ally speed');
  assert.strictEqual(allyTower.energy, allyEnergyBefore + 1, 'Catalisador grants +1 energy to nearby ally');
  assert.ok((enemyCat.armorStripTimer ?? 0) > 0, 'Catalisador strips armor');
  assert.strictEqual(s.hazardZones[0].kind, 'acid');
});

test('Penumbrim: Target Mark (+30% dmg), Camuflagem & Crit vs evolved Fio de Prisma', () => {
  const s = createInitialSimState('kenney-valley');
  const penUnit: OwnedUnit = {
    instanceId: 'u-pen',
    characterId: 'penumbrim',
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  };
  s.ownedUnits = [penUnit];
  const penTower = makePlacedTower('tw-pen', penUnit, 0, 0);
  s.placedTowers = [penTower];

  const e1 = makeTestEnemy('e-p1', 1, 0, 500);
  const e2 = makeTestEnemy('e-p2', 2.0, 0, 500);
  const e3 = makeTestEnemy('e-p3', 2.4, 0.5, 500);
  s.enemies = [e1, e2, e3];

  const unmarkedDmg = computeDamageAgainstEnemy(40, PENUMBRIM_DEF, e1, false);
  applyTargetMarkState(e1, penUnit.instanceId);
  const markedDmg = computeDamageAgainstEnemy(40, PENUMBRIM_DEF, e1, false);
  assert.ok(markedDmg > unmarkedDmg, 'Target Mark must increase incoming damage');

  let hitCount = 0;
  applyBatchFourSpecialPower(
    s,
    penTower,
    penUnit,
    PENUMBRIM_DEF,
    e1,
    PENUMBRIM_DEF.baseDamage,
    PENUMBRIM_DEF.range,
    {},
    () => {
      hitCount += 1;
    },
  );
  assert.ok((penTower.camouflageTimer ?? 0) > 0, 'Base shadow_strike activates Camouflage');
  assert.strictEqual(tryTriggerCamouflageEvade(s, penUnit.instanceId), true, 'Camouflage evades enemy hit');
  assert.strictEqual(hitCount, 1, 'Base shadow_strike strikes primary target critically');

  // Evolved Fio de Prisma replaces smoke camouflage with chained prism slashes across 3 enemies
  penTower.camouflageTimer = 0;
  chooseUnitPowerEvolutionAction(s, 'u-pen', 'fio_de_prisma');
  const evolvedPen = s.ownedUnits.find((u) => u.instanceId === 'u-pen')!;
  let chainHits = 0;
  e1.targetMarkTimer = 0;
  e2.targetMarkTimer = 0;
  e3.targetMarkTimer = 0;

  applyBatchFourSpecialPower(
    s,
    penTower,
    evolvedPen,
    PENUMBRIM_DEF,
    e1,
    PENUMBRIM_DEF.baseDamage,
    PENUMBRIM_DEF.range,
    {},
    () => {
      chainHits += 1;
    },
  );

  assert.strictEqual(penTower.camouflageTimer, 0, 'Fio de Prisma replaces camouflage ambush');
  assert.strictEqual(chainHits, 3, 'Fio de Prisma chains primary + 2 nearby targets');
  assert.ok((e2.targetMarkTimer ?? 0) > 0 && (e3.targetMarkTimer ?? 0) > 0, 'Fio de Prisma marks chained enemies');
});

test('Persistence omits evolvedPowerId as power evolutions are run-temporary', () => {
  const mem = new Map<string, string>();
  const storage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
  };

  const ok = persistProgressSave(
    {
      maxUnlockedIndex: 2,
      selectedStageId: 'kenney-valley',
      savedCollection: {
        ownedUnits: [
          {
            instanceId: 'u-mel',
            characterId: 'melirio',
            starLevel: 2,
            xp: 10,
            xpToNext: 220,
            evolvedPowerId: 'escudo_cera_protetora',
          },
          {
            instanceId: 'u-mar',
            characterId: 'marulhinho',
            starLevel: 1,
            xp: 0,
            xpToNext: 100,
            evolvedPowerId: 'invalid_id_should_strip',
          },
        ],
        teamUnitIds: ['u-mel', 'u-mar'],
      },
    },
    storage,
  );
  assert.strictEqual(ok, true);

  const reloaded = migrateRawSaveData(mem.get('monstrinhos_td_save_v1') ?? null, null);
  const mel = reloaded.savedCollection?.ownedUnits.find((u) => u.instanceId === 'u-mel');
  const mar = reloaded.savedCollection?.ownedUnits.find((u) => u.instanceId === 'u-mar');
  assert.strictEqual(mel?.evolvedPowerId, undefined, 'evolvedPowerId is run-temporary and omitted from persistent saves');
  assert.strictEqual(mar?.evolvedPowerId, undefined, 'Invalid/evolved evolution IDs are omitted');

  // Legacy V1 save compatibility
  const v1Migrated = migrateRawSaveData(
    JSON.stringify({ schemaVersion: 1, maxUnlockedIndex: 3, updatedAt: 1000 }),
    null,
  );
  assert.strictEqual(v1Migrated.schemaVersion, CURRENT_SAVE_SCHEMA_VERSION);
  assert.strictEqual(v1Migrated.maxUnlockedIndex, 3);
});
