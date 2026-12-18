import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHARACTER_ROSTER,
  GAME_TITLE,
  INITIAL_GOLD,
  KENNEY_TILE_SIZE,
  KENNEY_VALLEY_LAYOUT,
  PROMOTE_TIER2_COST,
  PROMOTE_TIER3_COST,
  STAGE_ORDER,
  STAGES,
  deriveGridWaypoints,
  gridCellToWorld,
  worldToGridCell,
} from './constants';
import {
  captureEnemyAction,
  evolveUnitByXpAction,
  placeTowerAtAction,
  promoteUnitAction,
  sendToTeamFromStudioAction,
  setTargetingAction,
} from './actions/matchActions';
import { createInitialSimState } from './simulation/initState';
import { stepEnemiesAndParticles } from './simulation/stepEnemies';
import {
  applyUnitXp,
  canCaptureEnemy,
  computeActiveSynergies,
  computeDamageAgainstEnemy,
  computeEffectiveUnitStats,
  computeSupportAuraForSlot,
  createEnemyForWave,
  getAttackEffectiveness,
  getCharacterDef,
  getEnemyLeakLives,
  isEnemyInRange,
  isValidTowerPlacement,
  samplePathPosition,
  selectTargetEnemy,
} from './rules';
import type { OwnedUnit, PlacedTower } from '../types/game';

function makeTower(
  slotId: string,
  characterId: string,
  x: number,
  z: number,
  unitInstanceId = 'u1',
): PlacedTower {
  return {
    slotId,
    x,
    y: 0.27,
    z,
    unitInstanceId,
    characterId,
    cooldown: 0,
    energy: 0,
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

test('synergy bonus activates at 2 and 3 distinct faction units', () => {
  const towersTwoWild: PlacedTower[] = [
    makeTower('tw-1', 'cipoalho', -3.2, -3.1, 'u1'),
    makeTower('tw-2', 'zunzal', 0.2, -3.1, 'u2'),
  ];
  const syn = computeActiveSynergies(towersTwoWild);
  const wild = syn.find((s) => s.faction === 'Fera');
  assert.ok(wild);
  assert.equal(wild.count, 2);
  assert.equal(wild.tier, 2);
  assert.equal(wild.attackSpeedMult, 1.15);

  const towersThreeMech: PlacedTower[] = [
    makeTower('tw-1', 'conchelo', -3.2, -3.1, 'u1'),
    makeTower('tw-2', 'quartzico', 0.2, -3.1, 'u2'),
    makeTower('tw-3', 'lajota-cap', 1.4, -0.2, 'u3'),
  ];
  const syn3 = computeActiveSynergies(towersThreeMech);
  const mech = syn3.find((s) => s.faction === 'Aço');
  assert.ok(mech);
  assert.equal(mech.tier, 3);
  assert.equal(mech.rangeBonus, 0.6);
});

test('every Altaluz creature has a unique id, roster has 20 species, and strictly unique base range', () => {
  assert.equal(CHARACTER_ROSTER.length, 20);
  const ids = new Set(CHARACTER_ROSTER.map((c) => c.id));
  assert.equal(ids.size, CHARACTER_ROSTER.length);

  const ranges = CHARACTER_ROSTER.map((c) => c.range);
  const uniqueRanges = new Set(ranges);
  assert.equal(uniqueRanges.size, CHARACTER_ROSTER.length);

  const cipo1 = computeEffectiveUnitStats(getCharacterDef('cipoalho'), 1, []);
  const cipo3 = computeEffectiveUnitStats(getCharacterDef('cipoalho'), 3, []);
  const bumbatu1 = computeEffectiveUnitStats(getCharacterDef('bumbatu'), 1, []);
  const quartz1 = computeEffectiveUnitStats(getCharacterDef('quartzico'), 1, []);
  assert.ok(cipo3.range > cipo1.range);
  assert.ok(quartz1.range > bumbatu1.range);
});

test('Kenney Valley is preserved as Stage 1 inside the 50-stage campaign with connected path and valid kit GLBs', () => {
  assert.ok(STAGE_ORDER.length >= 50);
  assert.equal(STAGE_ORDER[0], 'kenney-valley');
  assert.equal(KENNEY_VALLEY_LAYOUT.cells.length, 81);

  const waypoints = deriveGridWaypoints(KENNEY_VALLEY_LAYOUT);
  assert.equal(waypoints.length, 6);
  const [sx, sz] = gridCellToWorld(1, 1);
  const [ex, ez] = gridCellToWorld(7, 7);
  assert.equal(waypoints[0][0], sx);
  assert.equal(waypoints[0][2], sz);
  assert.equal(waypoints[waypoints.length - 1][0], ex);
  assert.equal(waypoints[waypoints.length - 1][2], ez);

  // Sample path continuously to ensure every point stays on start/path/end tiles
  for (let step = 0; step <= 50; step++) {
    const pos = samplePathPosition(step / 50, 'kenney-valley');
    const coord = worldToGridCell(pos.x, pos.z);
    assert.ok(coord, `Expected valid cell at step ${step}`);
    const cell = KENNEY_VALLEY_LAYOUT.cells.find(
      (c) => c.col === coord.col && c.row === coord.row,
    );
    assert.ok(cell);
    assert.ok(
      cell.kind === 'path' || cell.kind === 'start' || cell.kind === 'end',
      `Unexpected cell kind ${cell.kind} along path at (${coord.col},${coord.row})`,
    );
  }

  // Verify every referenced Kenney GLB & colormap exists and legacy public/maps is deleted
  const rootDir = process.cwd();
  assert.equal(fs.existsSync(path.join(rootDir, 'public/maps')), false);
  assert.equal(
    fs.existsSync(path.join(rootDir, 'public/kit/glb/Textures/colormap.png')),
    true,
  );
  const referencedModels = new Set<string>();
  for (const cell of KENNEY_VALLEY_LAYOUT.cells) {
    referencedModels.add(cell.model);
    if (cell.propModel) referencedModels.add(cell.propModel);
  }
  for (const model of referencedModels) {
    assert.equal(
      fs.existsSync(path.join(rootDir, `public/kit/glb/${model}.glb`)),
      true,
      `Missing GLB asset: public/kit/glb/${model}.glb`,
    );
  }
  assert.ok(STAGES['kenney-valley'].waves.length >= 4);
});

test('Kenney Valley placement validates every build tile, blocks path/bridges/river/props, bounds, and tower spacing', () => {
  const buildCells = KENNEY_VALLEY_LAYOUT.cells.filter((c) => c.kind === 'build');
  assert.ok(buildCells.length >= 25);
  for (const cell of buildCells) {
    const [wx, wz] = gridCellToWorld(cell.col, cell.row);
    assert.deepEqual(
      isValidTowerPlacement(wx, wz, [], 'kenney-valley'),
      { valid: true },
      `Build tile (${cell.col},${cell.row}) at (${wx},${wz}) should be valid`,
    );
  }

  // Path & bridge cells reject placement with 'path'
  const [bridgeX, bridgeZ] = gridCellToWorld(5, 1);
  assert.deepEqual(isValidTowerPlacement(bridgeX, bridgeZ, [], 'kenney-valley'), {
    valid: false,
    reason: 'path',
  });
  const [startX, startZ] = gridCellToWorld(1, 1);
  assert.deepEqual(isValidTowerPlacement(startX, startZ, [], 'kenney-valley'), {
    valid: false,
    reason: 'path',
  });

  // Water & blocked prop cells reject placement with 'obstacle'
  const [riverX, riverZ] = gridCellToWorld(5, 2);
  assert.deepEqual(isValidTowerPlacement(riverX, riverZ, [], 'kenney-valley'), {
    valid: false,
    reason: 'obstacle',
  });
  const [treeX, treeZ] = gridCellToWorld(0, 0);
  assert.deepEqual(isValidTowerPlacement(treeX, treeZ, [], 'kenney-valley'), {
    valid: false,
    reason: 'obstacle',
  });

  // Outside map bounds
  assert.deepEqual(isValidTowerPlacement(7.2, 0, [], 'kenney-valley'), {
    valid: false,
    reason: 'bounds',
  });

  // Tower spacing allows neighboring build tiles (tileSize=1.35) but blocks same/close overlap
  const [bx, bz] = gridCellToWorld(1, 2);
  const placed = [makeTower('tw-1', 'cipoalho', bx, bz)];
  assert.deepEqual(isValidTowerPlacement(bx + 0.3, bz, placed, 'kenney-valley'), {
    valid: false,
    reason: 'tower',
  });
  const [nx, nz] = gridCellToWorld(2, 2);
  assert.ok(KENNEY_TILE_SIZE > 1.0);
  assert.deepEqual(isValidTowerPlacement(nx, nz, placed, 'kenney-valley'), {
    valid: true,
  });
});

test('support aura uses star-scaled effective range matching visual range circle', () => {
  const nevoarDef = getCharacterDef('nevoar');
  const rangeStar2 = computeEffectiveUnitStats(nevoarDef, 2, []).range;
  const towers: PlacedTower[] = [
    makeTower('tw-1', 'cipoalho', -(rangeStar2 - 0.1), 0, 'u1'),
    makeTower('tw-2', 'nevoar', 0, 0, 'u2'),
    makeTower('tw-3', 'zunzal', rangeStar2 + 0.15, 0, 'u3'),
  ];
  const units: OwnedUnit[] = [
    { instanceId: 'u1', characterId: 'cipoalho', starLevel: 1, xp: 0, xpToNext: 100 },
    { instanceId: 'u2', characterId: 'nevoar', starLevel: 2, xp: 0, xpToNext: 240 },
    { instanceId: 'u3', characterId: 'zunzal', starLevel: 1, xp: 0, xpToNext: 100 },
  ];
  assert.ok(computeSupportAuraForSlot('tw-1', towers, units) > 0.19);
  assert.equal(computeSupportAuraForSlot('tw-3', towers, units), 0);
});

test('isEnemyInRange and effectiveness checks match combat geometry and types', () => {
  assert.equal(isEnemyInRange(0, 0, 2.5, 0, 2.5), true);
  assert.equal(isEnemyInRange(0, 0, 2.52, 0, 2.5), false);

  const armored = { armor: 0.36, kind: 'armored' as const };
  const wisp = { armor: 0.1, kind: 'wisp' as const };
  assert.equal(
    getAttackEffectiveness(getCharacterDef('quartzico'), armored),
    'super',
  );
  assert.equal(
    getAttackEffectiveness(getCharacterDef('zunzal'), armored),
    'resist',
  );
  assert.equal(
    getAttackEffectiveness(getCharacterDef('zunzal'), wisp),
    'super',
  );
});

test('targeting priorities pick first, last, strong, and close correctly', () => {
  const e1 = createEnemyForWave('scout', 1, 'e1');
  e1.pathProgress = 0.2;
  e1.x = 0.5;
  e1.z = 0;
  e1.hp = 50;

  const e2 = createEnemyForWave('armored', 1, 'e2');
  e2.pathProgress = 0.5;
  e2.x = 2.0;
  e2.z = 0;
  e2.hp = 180;

  const e3 = createEnemyForWave('scout', 1, 'e3');
  e3.pathProgress = 0.8;
  e3.x = 1.5;
  e3.z = 0;
  e3.hp = 30;

  const list = [e1, e2, e3];
  assert.equal(selectTargetEnemy(list, 0, 0, 5, 'first')?.id, 'e3');
  assert.equal(selectTargetEnemy(list, 0, 0, 5, 'last')?.id, 'e1');
  assert.equal(selectTargetEnemy(list, 0, 0, 5, 'strong')?.id, 'e2');
  assert.equal(selectTargetEnemy(list, 0, 0, 5, 'close')?.id, 'e1');
});

test('XP unlocks optional star upgrades without auto-evolving until player confirms', () => {
  const sim = createInitialSimState('kenney-valley');
  const unit: OwnedUnit = {
    instanceId: sim.ownedUnits[0].instanceId,
    characterId: sim.ownedUnits[0].characterId,
    starLevel: 1,
    xp: 40,
    xpToNext: 100,
  };
  sim.ownedUnits[0] = unit;

  const first = applyUnitXp(unit, 70);
  assert.equal(first.evolved, false);
  assert.equal(first.unlockedUpgrade, true);
  assert.equal(first.updated.starLevel, 1);
  assert.equal(first.updated.xp, 110);
  sim.ownedUnits[0] = first.updated;

  const evo1 = evolveUnitByXpAction(sim, unit.instanceId, true);
  assert.equal(evo1.evolved, true);
  assert.equal(sim.ownedUnits[0].starLevel, 2);
  assert.equal(sim.ownedUnits[0].xp, 10);

  const second = applyUnitXp(sim.ownedUnits[0], 250);
  assert.equal(second.evolved, false);
  assert.equal(second.unlockedUpgrade, true);
  assert.equal(second.updated.starLevel, 2);
  sim.ownedUnits[0] = second.updated;

  const evo2 = evolveUnitByXpAction(sim, unit.instanceId, true);
  assert.equal(evo2.evolved, true);
  assert.equal(sim.ownedUnits[0].starLevel, 3);
  assert.equal(sim.ownedUnits[0].xp, 0);
});

test('tank hunter deals bonus damage against armored enemies', () => {
  const tankHunter = getCharacterDef('quartzico');
  const archer = getCharacterDef('zunzal');
  const armored = { armor: 0.4, kind: 'armored' as const };

  const thDmg = computeDamageAgainstEnemy(30, tankHunter, armored, false);
  const arDmg = computeDamageAgainstEnemy(30, archer, armored, false);
  assert.ok(thDmg > arDmg);
});

test('capture eligibility requires <= 25% HP, non-boss, and available charges', () => {
  assert.equal(
    canCaptureEnemy(
      { hp: 20, maxHp: 100, fainting: false, kind: 'scout' },
      1,
    ),
    true,
  );
  assert.equal(
    canCaptureEnemy(
      { hp: 35, maxHp: 100, fainting: false, kind: 'scout' },
      1,
    ),
    false,
  );
  assert.equal(
    canCaptureEnemy(
      { hp: 20, maxHp: 100, fainting: false, kind: 'boss' },
      2,
    ),
    false,
  );
  assert.equal(
    canCaptureEnemy(
      { hp: 20, maxHp: 100, fainting: false, kind: 'scout' },
      0,
    ),
    false,
  );
});

test('effective stats scale with star level and path sampling stays bounded', () => {
  const def = getCharacterDef('cipoalho');
  const stats1 = computeEffectiveUnitStats(def, 1, []);
  const stats3 = computeEffectiveUnitStats(def, 3, []);
  assert.ok(stats3.damage > stats1.damage * 2);

  const start = samplePathPosition(0);
  const end = samplePathPosition(1);
  assert.notEqual(start.x, end.x);
});

test('Bibitopia TD economy matches specification: initial gold, unit costs, kill rewards, promotions and wave completion', () => {
  assert.equal(GAME_TITLE, 'Bibitopia TD');
  assert.equal(INITIAL_GOLD, 175);
  assert.equal(PROMOTE_TIER2_COST, 75);
  assert.equal(PROMOTE_TIER3_COST, 140);

  const expectedCosts: Record<string, number> = {
    cipoalho: 95,
    lamparim: 95,
    conchelo: 90,
    zunzal: 95,
    bumbatu: 110,
    quartzico: 120,
    birutim: 100,
    nevoar: 120,
    cofrelo: 80,
    lunalito: 125,
    'tiquim-cap': 70,
    'assovio-cap': 90,
    'lajota-cap': 115,
  };
  for (const [id, cost] of Object.entries(expectedCosts)) {
    assert.equal(getCharacterDef(id).cost, cost, `Unexpected cost for ${id}`);
  }

  assert.equal(createEnemyForWave('scout', 1, 's').rewardGold, 7);
  assert.equal(createEnemyForWave('wisp', 1, 'w').rewardGold, 9);
  assert.equal(createEnemyForWave('armored', 1, 'a').rewardGold, 12);
  assert.equal(createEnemyForWave('boss', 1, 'b').rewardGold, 40);

  const sim = createInitialSimState('kenney-valley');
  sim.waveActive = true;
  sim.waveIndex = 0;
  sim.spawnQueue = [];
  sim.enemies = [];
  const goldBeforeWave1 = sim.gold;
  stepEnemiesAndParticles(sim, 0.016, {});
  assert.equal(sim.gold - goldBeforeWave1, 12);

  sim.waveActive = true;
  sim.waveIndex = 7;
  sim.spawnQueue = [];
  sim.enemies = [];
  const goldBeforeWave8 = sim.gold;
  stepEnemiesAndParticles(sim, 0.016, {});
  assert.equal(sim.gold - goldBeforeWave8, 26);

  sim.gold = 300;
  const firstUnitId = sim.ownedUnits[0].instanceId;
  assert.equal(promoteUnitAction(sim, firstUnitId, true).promoted, true);
  assert.equal(sim.gold, 225);
  assert.equal(promoteUnitAction(sim, firstUnitId, true).promoted, true);
  assert.equal(sim.gold, 85);
});

test('leak penalties scale on final part of stage for Lajota and Bordão while Tiquim and Assovio stay at 1', () => {
  assert.equal(getEnemyLeakLives('scout', 0, 8), 1);
  assert.equal(getEnemyLeakLives('wisp', 0, 8), 1);
  assert.equal(getEnemyLeakLives('armored', 0, 8), 2);
  assert.equal(getEnemyLeakLives('boss', 0, 8), 4);

  assert.equal(getEnemyLeakLives('scout', 7, 8), 1);
  assert.equal(getEnemyLeakLives('wisp', 7, 8), 1);
  assert.equal(getEnemyLeakLives('armored', 7, 8), 3);
  assert.equal(getEnemyLeakLives('boss', 7, 8), 5);

  const sim = createInitialSimState('kenney-valley');
  const totalWaves = STAGES[sim.stageId].waves.length;
  sim.waveIndex = totalWaves - 1;
  const lajota = createEnemyForWave('armored', totalWaves, 'laj-final', sim.stageId);
  lajota.pathProgress = 0.999;
  sim.enemies = [lajota];
  const livesBefore = sim.lives;
  stepEnemiesAndParticles(sim, 0.2, {});
  assert.equal(sim.lives, livesBefore - 3);
});

test('capturable enemies cannot be granted for free from Studio and direct targeting selects mode', () => {
  const sim = createInitialSimState('kenney-valley');
  const team = sim.ownedUnits.slice(0, 6).map((u) => u.instanceId);

  for (const capId of ['tiquim-cap', 'assovio-cap', 'lajota-cap']) {
    const blocked = sendToTeamFromStudioAction(sim, team, capId);
    assert.equal(blocked.ok, false);
    assert.equal(blocked.addedOwnedUnit, false);
    assert.equal(
      sim.ownedUnits.some((u) => u.characterId === capId),
      false,
    );
  }

  const target = createEnemyForWave('scout', 1, 'cap-1', sim.stageId);
  target.hp = Math.floor(target.maxHp * 0.2);
  sim.enemies = [target];
  const capRes = captureEnemyAction(sim, target.id, true);
  assert.equal(capRes.captured, true);

  const allowed = sendToTeamFromStudioAction(sim, team, 'tiquim-cap');
  assert.equal(allowed.ok, true);

  const buildCell = STAGES[sim.stageId].gridLayout.cells.find((c) => c.kind === 'build');
  assert.ok(buildCell);
  const [bx, bz] = gridCellToWorld(buildCell.col, buildCell.row, STAGES[sim.stageId].gridLayout);
  const placed = placeTowerAtAction(sim, team[0], team, bx, bz, true);
  assert.equal(placed.placed, true);
  assert.ok(placed.towerId);
  assert.equal(setTargetingAction(sim, placed.towerId, 'close'), true);
  assert.equal(
    sim.placedTowers.find((t) => t.slotId === placed.towerId)?.targeting,
    'close',
  );
});
