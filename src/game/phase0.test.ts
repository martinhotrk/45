import test from 'node:test';
import assert from 'node:assert/strict';
import { placeTowerAtAction, startWaveAction } from './actions/matchActions';
import { resetSimForStage } from './actions/matchLifecycle';
import {
  INITIAL_GOLD,
  INITIAL_LIVES,
  STAGE_ORDER,
  STAGES,
  gridCellToWorld,
} from './constants';
import { paginateMentorText } from './mentorPagination';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  LEGACY_UNLOCK_KEY,
  SAVE_STORAGE_KEY,
  loadProgressSave,
  persistProgressSave,
  type StorageLike,
} from './persistence';
import { isValidTowerPlacement } from './rules';
import { stepSimulation } from './simulation';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike & {
  dump: Record<string, string>;
} {
  const dump: Record<string, string> = { ...initial };
  return {
    dump,
    getItem(key: string) {
      return Object.prototype.hasOwnProperty.call(dump, key) ? dump[key] : null;
    },
    setItem(key: string, value: string) {
      dump[key] = value;
    },
  };
}

test('persistence migrates legacy unlock index, clamps bounds, and handles corrupted/blocked storage', () => {
  // 1. Unavailable storage returns safe defaults
  const noStorage = loadProgressSave(null);
  assert.equal(noStorage.schemaVersion, CURRENT_SAVE_SCHEMA_VERSION);
  assert.equal(noStorage.maxUnlockedIndex, 0);
  assert.equal(persistProgressSave({ maxUnlockedIndex: 3 }, null), false);

  // 2. Migrates legacy key and clamps above max stage index
  const legacyStorage = createMemoryStorage({
    [LEGACY_UNLOCK_KEY]: '999',
  });
  const migrated = loadProgressSave(legacyStorage);
  assert.equal(migrated.schemaVersion, CURRENT_SAVE_SCHEMA_VERSION);
  assert.equal(migrated.maxUnlockedIndex, STAGE_ORDER.length - 1);
  assert.ok(legacyStorage.dump[SAVE_STORAGE_KEY]);

  // 3. Corrupted JSON falls back cleanly without throwing
  const corruptStorage = createMemoryStorage({
    [SAVE_STORAGE_KEY]: '{invalid-json',
  });
  const corruptLoaded = loadProgressSave(corruptStorage);
  assert.equal(corruptLoaded.maxUnlockedIndex, 0);

  // 4. Migrates schema v1 save seamlessly to v2 preserving unlocked progress
  const v1Storage = createMemoryStorage({
    [SAVE_STORAGE_KEY]: JSON.stringify({
      schemaVersion: 1,
      maxUnlockedIndex: 7,
      selectedStageId: STAGE_ORDER[5],
      updatedAt: 12345,
    }),
  });
  const v1Migrated = loadProgressSave(v1Storage);
  assert.equal(v1Migrated.schemaVersion, CURRENT_SAVE_SCHEMA_VERSION);
  assert.equal(v1Migrated.maxUnlockedIndex, 7);
  assert.equal(v1Migrated.selectedStageId, STAGE_ORDER[5]);

  // 5. Throwing storage never crashes app startup or victory persistence
  const brokenStorage: StorageLike = {
    getItem() {
      throw new Error('SecurityError');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
  };
  assert.equal(loadProgressSave(brokenStorage).maxUnlockedIndex, 0);
  assert.equal(persistProgressSave({ maxUnlockedIndex: 2 }, brokenStorage), false);
});

test('mentorPagination preserves every word cleanly across multiple pages', () => {
  assert.deepEqual(paginateMentorText('   '), []);
  assert.deepEqual(paginateMentorText('Escolha um guardião!', 80), [
    'Escolha um guardião!',
  ]);

  const longMessage =
    'Atenção comandante! A próxima onda traz Lajotas de Aço que resistem a disparos leves. Posicione um guardião Combate ou Fogo perto da curva central para romper a armadura antes da saída.';
  const pages = paginateMentorText(longMessage, 90);
  assert.ok(pages.length >= 2);
  for (const page of pages) {
    assert.ok(page.length <= 90);
  }
  assert.equal(pages.join(' '), longMessage);
});

test('20 consecutive matches run and reset cleanly without leaking simulation entities', () => {
  const noOp = () => {};

  for (let match = 0; match < 20; match++) {
    const stageId = STAGE_ORDER[match % STAGE_ORDER.length];
    const layout = STAGES[stageId].gridLayout;
    const validCell = layout.cells.find((c) => {
      if (c.kind !== 'build') return false;
      const [wx, wz] = gridCellToWorld(c.col, c.row, layout);
      return isValidTowerPlacement(wx, wz, [], stageId).valid;
    });
    assert.ok(validCell);
    const [buildX, buildZ] = gridCellToWorld(validCell.col, validCell.row, layout);
    const { sim, teamUnitIds } = resetSimForStage(stageId);

    assert.equal(sim.enemies.length, 0);
    assert.equal(sim.projectiles.length, 0);
    assert.equal(sim.particles.length, 0);
    assert.equal(sim.placedTowers.length, 0);
    assert.equal(sim.gold, INITIAL_GOLD);
    assert.equal(sim.lives, INITIAL_LIVES);

    const placed = placeTowerAtAction(
      sim,
      teamUnitIds[0] ?? null,
      teamUnitIds,
      buildX,
      buildZ,
      false,
    );
    assert.equal(placed.placed, true);

    const waveRes = startWaveAction(sim, new Set<number>());
    assert.equal(waveRes.started, true);

    for (let tick = 0; tick < 240; tick++) {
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

    assert.ok(sim.enemies.length > 0 || sim.waveIndex > 0 || sim.gold > 0);
  }
});
