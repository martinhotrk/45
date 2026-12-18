import test from 'node:test';
import assert from 'node:assert/strict';
import { startWaveAction } from './actions/matchActions';
import { resetSimForStage } from './actions/matchLifecycle';
import { STAGES, STAGE_ORDER, getGridCellAt, gridCellToWorld } from './constants';
import {
  BRIDGE_CURRENT_ZONE,
  PALM_COVE_STAGE_ID,
  createEnemyForWave,
  getBridgeCurrentZoneForStage,
  getRiverCurrentSpeedMultiplier,
  isInsideBridgeCurrentZone,
  resolveBoardCellInteraction,
  samplePathPosition,
} from './rules';
import { stepSimulation } from './simulation';
import type { EnemyInstance } from '../types/game';

function createProbeEnemy(id: string, pathProgress = 0): EnemyInstance {
  const enemy = createEnemyForWave('scout', 1, id, PALM_COVE_STAGE_ID);
  enemy.speed = 0.1;
  enemy.pathProgress = pathProgress;
  return enemy;
}

const noopCallbacks = {
  spawnPoints: {},
  onShot: () => {},
  onSpecial: () => {},
  onHit: () => {},
  onFaint: () => {},
  onEvolve: () => {},
  onBossAlert: () => {},
  onDamageBase: () => {},
  onLowHpCapturePrompt: () => {},
  onAutoEvolveMentor: () => {},
  onGameOver: () => {},
  onVictory: () => {},
};

test('Correnteza na Ponte exists only on Stage 44 (k-palm-cove) at bridge (col 3, row 6)', () => {
  const stage44 = STAGES[PALM_COVE_STAGE_ID];
  assert.ok(stage44);
  assert.equal(stage44.mapIndex, 44);

  const bridgeCell = getGridCellAt(
    BRIDGE_CURRENT_ZONE.col,
    BRIDGE_CURRENT_ZONE.row,
    stage44.gridLayout,
  );
  assert.ok(bridgeCell);
  assert.equal(bridgeCell.kind, 'path');
  assert.equal(bridgeCell.model, 'tile-river-bridge');

  const [bx, bz] = gridCellToWorld(
    BRIDGE_CURRENT_ZONE.col,
    BRIDGE_CURRENT_ZONE.row,
    stage44.gridLayout,
  );
  assert.ok(Math.abs(bx - BRIDGE_CURRENT_ZONE.x) < 1e-6);
  assert.ok(Math.abs(bz - BRIDGE_CURRENT_ZONE.z) < 1e-6);
  assert.equal(BRIDGE_CURRENT_ZONE.radius, 0.675);
  assert.equal(BRIDGE_CURRENT_ZONE.speedBonus, 0.12);

  for (const stageId of STAGE_ORDER) {
    const zone = getBridgeCurrentZoneForStage(stageId);
    if (stageId === PALM_COVE_STAGE_ID) {
      assert.ok(zone);
    } else {
      assert.equal(zone, null, `${stageId} must not have bridge current zone`);
      assert.equal(
        getRiverCurrentSpeedMultiplier(stageId, bx, bz),
        1,
        `${stageId} must not apply bridge current multiplier`,
      );
    }
  }
});

test('Correnteza grants +12% speed only inside bridge zone and returns to normal on exit', () => {
  const { x, z, radius } = BRIDGE_CURRENT_ZONE;
  assert.equal(isInsideBridgeCurrentZone(PALM_COVE_STAGE_ID, x, z), true);
  assert.ok(
    Math.abs(getRiverCurrentSpeedMultiplier(PALM_COVE_STAGE_ID, x, z) - 1.12) <
      1e-9,
  );

  // Just outside the radius returns to 1.0x
  assert.equal(
    isInsideBridgeCurrentZone(PALM_COVE_STAGE_ID, x + radius + 0.05, z),
    false,
  );
  assert.equal(
    getRiverCurrentSpeedMultiplier(PALM_COVE_STAGE_ID, x + radius + 0.05, z),
    1,
  );

  // Simulation check: compare delta pathProgress inside vs outside bridge zone
  const insideRes = resetSimForStage(PALM_COVE_STAGE_ID);
  const outsideRes = resetSimForStage(PALM_COVE_STAGE_ID);
  const enInside = createProbeEnemy('en-in', 0.5);
  enInside.x = x;
  enInside.z = z;
  const enOutside = createProbeEnemy('en-out', 0.5);
  enOutside.x = x + 3;
  enOutside.z = z;

  insideRes.sim.enemies.push(enInside);
  outsideRes.sim.enemies.push(enOutside);

  stepSimulation(insideRes.sim, 0.1, noopCallbacks);
  stepSimulation(outsideRes.sim, 0.1, noopCallbacks);

  const dInside = enInside.pathProgress - 0.5;
  const dOutside = enOutside.pathProgress - 0.5;
  assert.ok(Math.abs(dOutside - 0.01) < 1e-9);
  assert.ok(Math.abs(dInside - 0.0112) < 1e-9);
  assert.ok(Math.abs(dInside / dOutside - 1.12) < 1e-6);

  // Exiting the zone restores normal 1.0x speed on the next tick
  const prevProgress = enInside.pathProgress;
  // Place enemy outside zone by simulating from far outside coordinates next step:
  // note samplePathPosition updates x/z after movement, so set x/z outside on a probe enemy at progress 0.1
  const leavingRes = resetSimForStage(PALM_COVE_STAGE_ID);
  const startPos = samplePathPosition(0.05, PALM_COVE_STAGE_ID);
  const enLeaving = createProbeEnemy('en-leave', 0.05);
  enLeaving.x = startPos.x;
  enLeaving.z = startPos.z;
  leavingRes.sim.enemies.push(enLeaving);
  stepSimulation(leavingRes.sim, 0.1, noopCallbacks);
  assert.ok(Math.abs(enLeaving.pathProgress - 0.05 - 0.01) < 1e-9);
  assert.ok(prevProgress > 0.5);
});

test('Correnteza preserves stun and slow and enemies never get stuck on Stage 44', () => {
  const { x, z } = BRIDGE_CURRENT_ZONE;

  // Stun overrides movement to 0 even inside current zone
  const stunSim = resetSimForStage(PALM_COVE_STAGE_ID).sim;
  const enStun = createProbeEnemy('en-stun', 0.5);
  enStun.x = x;
  enStun.z = z;
  enStun.stunTimer = 1.0;
  stunSim.enemies.push(enStun);
  stepSimulation(stunSim, 0.1, noopCallbacks);
  assert.equal(enStun.pathProgress, 0.5);

  // Slow stacks cleanly with current (1 - 0.4) * 1.12 = 0.672
  const slowSim = resetSimForStage(PALM_COVE_STAGE_ID).sim;
  const enSlow = createProbeEnemy('en-slow', 0.5);
  enSlow.x = x;
  enSlow.z = z;
  enSlow.slowTimer = 1.0;
  enSlow.slowFactor = 0.4;
  slowSim.enemies.push(enSlow);
  stepSimulation(slowSim, 0.1, noopCallbacks);
  assert.ok(Math.abs(enSlow.pathProgress - 0.5 - 0.1 * 0.1 * 0.6 * 1.12) < 1e-9);

  // Full path traversal check across Stage 44 without getting stuck
  const walkSim = resetSimForStage(PALM_COVE_STAGE_ID).sim;
  const startRes = startWaveAction(walkSim, new Set<number>());
  assert.equal(startRes.started, true);
  let steps = 0;
  let reachedLeak = false;
  while (steps < 3000) {
    const prevLives = walkSim.lives;
    stepSimulation(walkSim, 1 / 60, noopCallbacks);
    steps += 1;
    if (walkSim.lives < prevLives) {
      reachedLeak = true;
      break;
    }
  }
  assert.equal(reachedLeak, true, 'Enemies must traverse Stage 44 route cleanly');
});

test('Stage switching 44 -> 45 -> 44 preserves Stage 44 bridge current isolation and clean state', () => {
  const s44First = resetSimForStage('k-palm-cove').sim;
  assert.equal(s44First.stageId, 'k-palm-cove');
  assert.ok(getBridgeCurrentZoneForStage(s44First.stageId));

  const s45 = resetSimForStage('k-corsair-bay').sim;
  assert.equal(s45.stageId, 'k-corsair-bay');
  assert.equal(getBridgeCurrentZoneForStage(s45.stageId), null);
  assert.equal(
    getRiverCurrentSpeedMultiplier(
      s45.stageId,
      BRIDGE_CURRENT_ZONE.x,
      BRIDGE_CURRENT_ZONE.z,
    ),
    1,
  );

  const s44Again = resetSimForStage('k-palm-cove').sim;
  assert.equal(s44Again.stageId, 'k-palm-cove');
  assert.ok(
    Math.abs(
      getRiverCurrentSpeedMultiplier(
        s44Again.stageId,
        BRIDGE_CURRENT_ZONE.x,
        BRIDGE_CURRENT_ZONE.z,
      ) - 1.12,
    ) < 1e-9,
  );
});

test('Stage 44 decoration prop coordinates are strictly blocked cells and carry the exact 5 Brazilian props exclusively', () => {
  const stage44 = STAGES[PALM_COVE_STAGE_ID];
  const expectedProps: ReadonlyArray<[number, number, string]> = [
    [0, 0, 'brazil/vegetacao:buriti'],
    [8, 0, 'brazil/vegetacao:buriti'],
    [4, 0, 'brazil/vegetacao:ipe_amarelo'],
    [7, 0, 'brazil/vegetacao:pedras'],
    [0, 8, 'brazil/vegetacao:pedras'],
  ];
  for (const [col, row, expectedProp] of expectedProps) {
    const cell = getGridCellAt(col, row, stage44.gridLayout);
    assert.ok(cell, `Cell (${col}, ${row}) must exist in Stage 44`);
    assert.equal(
      cell.kind,
      'blocked',
      `Cell (${col}, ${row}) must be blocked decoration cell, got ${cell.kind}`,
    );
    assert.equal(
      cell.propModel,
      expectedProp,
      `Cell (${col}, ${row}) must hold ${expectedProp}, got ${cell.propModel}`,
    );
  }

  for (const stageId of STAGE_ORDER) {
    const st = STAGES[stageId];
    const brazilCells = st.gridLayout.cells.filter((c) =>
      c.propModel?.startsWith('brazil/'),
    );
    if (stageId === PALM_COVE_STAGE_ID) {
      assert.equal(brazilCells.length, 5);
    } else {
      assert.equal(
        brazilCells.length,
        0,
        `${stageId} must not inherit Brazilian props`,
      );
    }
  }
});

test('resolveBoardCellInteraction aligns cell coordinates and maps navigation, valid, and blocked cursor states from game rules', () => {
  const stage44 = STAGES[PALM_COVE_STAGE_ID];
  const buildCell = stage44.gridLayout.cells.find((c) => c.kind === 'build');
  const blockedCell = getGridCellAt(0, 0, stage44.gridLayout);
  const pathCell = getGridCellAt(
    BRIDGE_CURRENT_ZONE.col,
    BRIDGE_CURRENT_ZONE.row,
    stage44.gridLayout,
  );
  assert.ok(buildCell && blockedCell && pathCell);

  const [bx, bz] = gridCellToWorld(buildCell.col, buildCell.row, stage44.gridLayout);
  const [rx, rz] = gridCellToWorld(blockedCell.col, blockedCell.row, stage44.gridLayout);
  const [px, pz] = gridCellToWorld(pathCell.col, pathCell.row, stage44.gridLayout);

  const navRes = resolveBoardCellInteraction({
    x: bx + 0.12,
    z: bz - 0.08,
    stageId: PALM_COVE_STAGE_ID,
    placedTowers: [],
    isPlacementMode: false,
  });
  assert.ok(navRes);
  assert.equal(navRes.cursorState, 'normal');
  assert.equal(navRes.cellX, bx);
  assert.equal(navRes.cellZ, bz);

  const validRes = resolveBoardCellInteraction({
    x: bx + 0.05,
    z: bz - 0.05,
    stageId: PALM_COVE_STAGE_ID,
    placedTowers: [],
    isPlacementMode: true,
  });
  assert.ok(validRes);
  assert.equal(validRes.valid, true);
  assert.equal(validRes.cursorState, 'valid');

  const blockedRes = resolveBoardCellInteraction({
    x: rx,
    z: rz,
    stageId: PALM_COVE_STAGE_ID,
    placedTowers: [],
    isPlacementMode: true,
  });
  assert.ok(blockedRes);
  assert.equal(blockedRes.valid, false);
  assert.equal(blockedRes.cursorState, 'blocked');

  const pathRes = resolveBoardCellInteraction({
    x: px,
    z: pz,
    stageId: PALM_COVE_STAGE_ID,
    placedTowers: [],
    isPlacementMode: true,
  });
  assert.ok(pathRes);
  assert.equal(pathRes.valid, false);
  assert.equal(pathRes.cursorState, 'blocked');
  assert.ok(pathRes.surfaceY < validRes.surfaceY);
});


