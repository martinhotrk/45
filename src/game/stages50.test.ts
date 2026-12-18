import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { placeTowerAtAction, startWaveAction } from './actions/matchActions';
import { resetSimForStage } from './actions/matchLifecycle';
import {
  INITIAL_GOLD,
  INITIAL_LIVES,
  KENNEY_VALLEY_LAYOUT,
  STAGE_ORDER,
  STAGES,
  deriveGridWaypoints,
  getGridCellAt,
  gridCellToWorld,
  worldToGridCell,
} from './constants';
import { isValidTowerPlacement, samplePathPosition } from './rules';
import { stepSimulation } from './simulation';
import type { KenneyCellKind, KenneyMapLayout } from '../types/game';

function isTraversable(kind: KenneyCellKind): boolean {
  return kind === 'start' || kind === 'path' || kind === 'end';
}

function canonicalDihedralPathSignature(layout: KenneyMapLayout): string {
  const { cols, rows } = layout;
  const cells: [number, number][] = [];
  let cur: { col: number; row: number } | null = { ...layout.startCell };
  const visited = new Set<string>();
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (cur) {
    const currentCell: { col: number; row: number } = cur;
    const key = `${currentCell.col},${currentCell.row}`;
    if (visited.has(key)) break;
    visited.add(key);
    cells.push([currentCell.col, currentCell.row]);
    if (
      currentCell.col === layout.endCell.col &&
      currentCell.row === layout.endCell.row
    ) {
      break;
    }
    let nextCell: { col: number; row: number } | null = null;
    for (const [dc, dr] of dirs) {
      const nc: number = currentCell.col + dc;
      const nr: number = currentCell.row + dr;
      if (visited.has(`${nc},${nr}`)) continue;
      const info = getGridCellAt(nc, nr, layout);
      if (info && isTraversable(info.kind)) {
        nextCell = { col: nc, row: nr };
        break;
      }
    }
    cur = nextCell;
  }

  const transforms: ((c: number, r: number) => [number, number])[] = [
    (c, r) => [c, r],
    (c, r) => [cols - 1 - c, r],
    (c, r) => [c, rows - 1 - r],
    (c, r) => [cols - 1 - c, rows - 1 - r],
    (c, r) => [r, c],
    (c, r) => [rows - 1 - r, c],
    (c, r) => [r, cols - 1 - c],
    (c, r) => [rows - 1 - r, cols - 1 - r],
  ];

  const candidates: string[] = [];
  for (const seq of [cells, [...cells].reverse()]) {
    for (const fn of transforms) {
      const mapped = seq.map(([c, r]) => fn(c, r));
      const minC = Math.min(...mapped.map(([c]) => c));
      const minR = Math.min(...mapped.map(([, r]) => r));
      candidates.push(
        mapped.map(([c, r]) => `${c - minC},${r - minR}`).join(';'),
      );
    }
  }
  candidates.sort();
  return candidates[0];
}

function resolveDiskAssetPaths(modelName: string): string[] {
  if (modelName.startsWith('v2:')) {
    const base = modelName.slice(3);
    return [
      `public/kit/v2/${base}.gltf`,
      `public/kit/v2/${base}.bin`,
      'public/kit/v2/forest_texture.png',
    ];
  }
  if (modelName.startsWith('kenney/')) {
    const rest = modelName.slice('kenney/'.length);
    const slashIdx = rest.indexOf(':');
    const pack = rest.slice(0, slashIdx);
    const name = rest.slice(slashIdx + 1);
    return [
      `public/kit/kenney/${pack}/${name}.glb`,
      `public/kit/kenney/${pack}/Textures/colormap.png`,
    ];
  }
  if (modelName.startsWith('brazil/')) {
    const rest = modelName.slice('brazil/'.length);
    const slashIdx = rest.indexOf(':');
    const pack = rest.slice(0, slashIdx);
    const name = rest.slice(slashIdx + 1);
    return [`public/kit/brazil/${pack}/${name}.glb`];
  }
  return [
    `public/kit/glb/${modelName}.glb`,
    'public/kit/glb/Textures/colormap.png',
  ];
}

test('campaign has at least 50 unique playable stages meeting source quotas (20+ V1, 20+ V2, 10 Kenney mix)', () => {
  assert.ok(STAGE_ORDER.length >= 50, `Expected >= 50 stages, got ${STAGE_ORDER.length}`);

  const uniqueIds = new Set(STAGE_ORDER);
  assert.equal(uniqueIds.size, STAGE_ORDER.length);

  let v1Count = 0;
  let v2Count = 0;
  let mixCount = 0;
  const indices = new Set<number>();

  for (const stageId of STAGE_ORDER) {
    const stage = STAGES[stageId];
    assert.ok(stage, `Missing stage definition for ${stageId}`);
    assert.ok(stage.name.trim().length > 0);
    assert.ok(!indices.has(stage.mapIndex), `Duplicate mapIndex ${stage.mapIndex}`);
    indices.add(stage.mapIndex);

    if (stage.assetSource === 'v1') v1Count += 1;
    else if (stage.assetSource === 'v2') v2Count += 1;
    else if (stage.assetSource === 'kenney-mix') mixCount += 1;
  }

  assert.ok(v1Count >= 20, `Expected >= 20 V1 stages, got ${v1Count}`);
  assert.ok(v2Count >= 20, `Expected >= 20 V2 stages, got ${v2Count}`);
  assert.ok(mixCount >= 10, `Expected >= 10 Kenney-mix stages, got ${mixCount}`);
});

test('Stage 1 (kenney-valley) layout, waypoints, and obstacles remain completely unchanged', () => {
  const stage1 = STAGES['kenney-valley'];
  assert.equal(stage1.mapIndex, 1);
  assert.equal(stage1.actNumber, 1);
  assert.deepEqual(stage1.gridLayout, KENNEY_VALLEY_LAYOUT);
  assert.deepEqual(stage1.waypoints, deriveGridWaypoints(KENNEY_VALLEY_LAYOUT));
});

test('Stage 2 (v1-meadow-serpent) features an engaging 3-bridge serpentine loop across the river', () => {
  const stage2 = STAGES['v1-meadow-serpent'];
  assert.ok(stage2, 'Stage 2 must exist');
  assert.equal(stage2.mapIndex, 2);
  const layout = stage2.gridLayout;

  const traversable = layout.cells.filter(
    (c) => c.kind === 'start' || c.kind === 'path' || c.kind === 'end',
  );
  // Ensure it is not a trivial straight line (which was only 9 cells)
  assert.ok(
    traversable.length >= 25,
    `Expected >= 25 traversable cells for winding serpent path, got ${traversable.length}`,
  );

  // Crosses the river (col 3) multiple times via bridges
  const riverCrossings = layout.cells.filter(
    (c) => c.col === 3 && (c.kind === 'path' || c.kind === 'start' || c.kind === 'end'),
  );
  assert.equal(
    riverCrossings.length,
    3,
    `Expected 3 river crossing bridges in Stage 2, got ${riverCrossings.length}`,
  );

  // Confirms start on outer west border and end nestled on central meadow
  assert.equal(layout.startCell.col, 0);
  assert.equal(layout.startCell.row, 1);
  assert.equal(layout.endCell.col, 5);
  assert.equal(layout.endCell.row, 4);

  // Ample buildable spots for tactical placement along the loop
  const buildable = layout.cells.filter((c) => c.kind === 'build');
  assert.ok(buildable.length >= 25, `Expected >= 25 buildable spots, got ${buildable.length}`);
});

test('all 50 stages have continuous non-branching routes, unique non-mirrored topologies, valid build spots, and existing assets on disk', () => {
  const rootDir = process.cwd();
  const seenSignatures = new Map<string, string>();
  const checkedDiskPaths = new Set<string>();

  for (const stageId of STAGE_ORDER) {
    const stage = STAGES[stageId];
    const layout = stage.gridLayout;
    assert.equal(
      layout.cells.length,
      layout.cols * layout.rows,
      `${stageId}: invalid cell count`,
    );

    const traversable = layout.cells.filter((c) => isTraversable(c.kind));
    const starts = layout.cells.filter((c) => c.kind === 'start');
    const ends = layout.cells.filter((c) => c.kind === 'end');
    assert.equal(starts.length, 1, `${stageId}: must have exactly 1 start`);
    assert.equal(ends.length, 1, `${stageId}: must have exactly 1 end`);

    // Verify orthogonal neighbor degree for continuous non-branching walk
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const c of traversable) {
      let deg = 0;
      for (const [dc, dr] of dirs) {
        const nb = getGridCellAt(c.col + dc, c.row + dr, layout);
        if (nb && isTraversable(nb.kind)) deg += 1;
      }
      if (c.kind === 'start' || c.kind === 'end') {
        assert.equal(deg, 1, `${stageId}: ${c.kind} (${c.col},${c.row}) deg=${deg}`);
      } else {
        assert.equal(deg, 2, `${stageId}: path (${c.col},${c.row}) deg=${deg}`);
      }
    }

    // Verify waypoints connect start -> end cleanly
    assert.ok(stage.waypoints.length >= 2, `${stageId}: waypoints too short`);
    const [sx, sz] = gridCellToWorld(layout.startCell.col, layout.startCell.row, layout);
    const [ex, ez] = gridCellToWorld(layout.endCell.col, layout.endCell.row, layout);
    assert.equal(stage.waypoints[0][0], sx, `${stageId}: waypoint start X`);
    assert.equal(stage.waypoints[0][2], sz, `${stageId}: waypoint start Z`);
    assert.equal(stage.waypoints[stage.waypoints.length - 1][0], ex, `${stageId}: waypoint end X`);
    assert.equal(stage.waypoints[stage.waypoints.length - 1][2], ez, `${stageId}: waypoint end Z`);

    // Verify continuous samplePathPosition stays on traversable tiles
    for (let step = 0; step <= 60; step++) {
      const pos = samplePathPosition(step / 60, stageId);
      const coord = worldToGridCell(pos.x, pos.z, layout);
      assert.ok(coord, `${stageId}: sampled pos out of grid at step ${step}`);
      const cell = getGridCellAt(coord.col, coord.row, layout);
      assert.ok(
        cell && isTraversable(cell.kind),
        `${stageId}: samplePathPosition(${step}/60) landed on ${cell?.kind}`,
      );
    }

    // Verify no duplicate or mirrored/reversed path shapes
    const sig = canonicalDihedralPathSignature(layout);
    const prevOwner = seenSignatures.get(sig);
    assert.equal(
      prevOwner,
      undefined,
      `${stageId} duplicates/mirrors path topology of ${prevOwner}`,
    );
    seenSignatures.set(sig, stageId);

    // Verify buildable cells work and no decorative props sit on build or path tiles (except spawn-round on start)
    let validBuildCount = 0;
    for (const c of layout.cells) {
      if (c.kind === 'build') {
        assert.equal(c.propModel, undefined, `${stageId}: prop on build tile (${c.col},${c.row})`);
        const [wx, wz] = gridCellToWorld(c.col, c.row, layout);
        const placement = isValidTowerPlacement(wx, wz, [], stageId);
        if (placement.valid) validBuildCount += 1;
      } else if (c.kind === 'path' || c.kind === 'end') {
        assert.equal(c.propModel, undefined, `${stageId}: prop on ${c.kind} tile`);
      }

      // Check every asset file exists on disk
      for (const modelRef of c.propModel ? [c.model, c.propModel] : [c.model]) {
        for (const relPath of resolveDiskAssetPaths(modelRef)) {
          if (checkedDiskPaths.has(relPath)) continue;
          checkedDiskPaths.add(relPath);
          assert.equal(
            fs.existsSync(path.join(rootDir, relPath)),
            true,
            `${stageId}: missing disk asset ${relPath}`,
          );
        }
      }
    }
    assert.ok(
      validBuildCount >= 22,
      `${stageId}: expected >= 22 valid buildable tiles, got ${validBuildCount}`,
    );
  }
});

test('all 50 stages instantiate, accept tower placement, run wave combat, and reset cleanly', () => {
  const noOp = () => {};

  for (const stageId of STAGE_ORDER) {
    const stage = STAGES[stageId];
    const { sim, teamUnitIds } = resetSimForStage(stageId);
    assert.equal(sim.stageId, stageId);
    assert.equal(sim.gold, INITIAL_GOLD);
    assert.equal(sim.lives, INITIAL_LIVES);

    // Find first valid build cell on this stage
    const buildCell = stage.gridLayout.cells.find((c) => {
      if (c.kind !== 'build') return false;
      const [wx, wz] = gridCellToWorld(c.col, c.row, stage.gridLayout);
      return isValidTowerPlacement(wx, wz, [], stageId).valid;
    });
    assert.ok(buildCell, `${stageId}: no valid build cell found`);
    const [bx, bz] = gridCellToWorld(buildCell.col, buildCell.row, stage.gridLayout);

    const placeRes = placeTowerAtAction(
      sim,
      teamUnitIds[0] ?? null,
      teamUnitIds,
      bx,
      bz,
      false,
    );
    assert.equal(placeRes.placed, true, `${stageId}: tower placement failed`);

    const waveRes = startWaveAction(sim, new Set<number>());
    assert.equal(waveRes.started, true, `${stageId}: startWaveAction failed`);

    for (let tick = 0; tick < 180; tick++) {
      stepSimulation(sim, 1 / 60, {
        spawnPoints: {},
        onShot: noOp,
        onSpecial: noOp,
        onHit: noOp,
        onFaint: noOp,
        onEvolve: noOp,
        onBossAlert: noOp,
        onDamageBase: noOp,
        onLowHpCapturePrompt: noOp,
        onAutoEvolveMentor: noOp,
        onGameOver: noOp,
        onVictory: noOp,
      });
    }

    assert.ok(
      sim.enemies.length > 0 || sim.gold > INITIAL_GOLD - 100,
      `${stageId}: wave simulation made no progress`,
    );
  }
});
