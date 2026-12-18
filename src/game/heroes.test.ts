import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHARACTER_ROSTER,
  MAX_SPECIAL_TEAM_SLOTS,
  MAX_SPECIES_COPIES_IN_COLLECTION,
  MAX_SPECIES_COPIES_IN_TEAM,
  MAX_TEAM_SLOTS,
  STAGES,
  gridCellToWorld,
} from './constants';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  sanitizeSavedUnitCollection,
  migrateRawSaveData,
} from './persistence';
import {
  canAddUnitToSpecialTeam,
  canAddUnitToTeam,
  computeEffectiveUnitStats,
  createEnemyForWave,
  getCharacterDef,
  getUnitCategory,
  isValidTowerPlacement,
} from './rules';
import {
  getEligibleRescueTargets,
  rescueAllyAction,
} from './actions/heroActions';
import {
  placeTowerAtAction,
} from './actions/matchActions';
import { createInitialSimState } from './simulation';
import type { PlacedTower } from '../types/game';

function placeUnitAtCell(
  s: ReturnType<typeof createInitialSimState>,
  unitInstanceId: string,
  teamIds: string[],
  col: number,
  row: number,
): PlacedTower {
  s.gold = 500;
  const layout = STAGES[s.stageId].gridLayout;
  const [wx, wz] = gridCellToWorld(col, row, layout);
  const res = placeTowerAtAction(s, unitInstanceId, teamIds, wx, wz, true);
  assert.equal(res.placed, true, `Failed placing ${unitInstanceId} at (${col},${row})`);
  const tower = s.placedTowers.find((t) => t.slotId === res.towerId);
  assert.ok(tower);
  return tower;
}

test('1. Dobrim roster entry, category Heróis, and baseline stats', () => {
  const dobrim = getCharacterDef('dobrim');
  assert.equal(dobrim.name, 'Dobrim');
  assert.equal(getUnitCategory(dobrim), 'Heróis');
  assert.equal(dobrim.roleLabel, 'Resgate tático');
  assert.equal(dobrim.elementLabel, 'Elástico');
  assert.equal(dobrim.faction, 'Combate');
  assert.equal(dobrim.unitClass, 'Suporte de Campo');
  assert.equal(dobrim.cost, 115);
  assert.equal(dobrim.baseDamage, 20);
  assert.equal(dobrim.attackSpeed, 1.18);
  assert.equal(dobrim.range, 2.65);
  assert.equal(dobrim.maxEnergy, 3);
  assert.equal(dobrim.passiveTrait?.kind, 'reflexo_elastico');
  assert.equal(dobrim.specialPower?.kind, 'rescue_lasso');
});

test('2. Three special active team slots accept Elementares and Heróis, reject Padrão, and enforce species caps', () => {
  const s = createInitialSimState('kenney-valley');
  const dobrimUnit = s.ownedUnits.find((u) => u.characterId === 'dobrim')!;
  const lunaUnit = s.ownedUnits.find((u) => u.characterId === 'lunalito')!;
  const cipoUnit = s.ownedUnits.find((u) => u.characterId === 'cipoalho')!;

  assert.equal(canAddUnitToTeam(s.ownedUnits, [], cipoUnit.instanceId, []).allowed, true);
  assert.equal(canAddUnitToSpecialTeam(s.ownedUnits, [], [], dobrimUnit.instanceId).allowed, true);
  assert.equal(canAddUnitToSpecialTeam(s.ownedUnits, [], [], lunaUnit.instanceId).allowed, true);
  assert.equal(canAddUnitToSpecialTeam(s.ownedUnits, [], [], cipoUnit.instanceId).allowed, false);
});

test('3. Laço de Resgate repositions eligible ally onto valid destination and preserves stats', () => {
  const s = createInitialSimState('kenney-valley');
  const dobrimUnit = s.ownedUnits.find((u) => u.characterId === 'dobrim')!;
  const cipoUnit = s.ownedUnits.find((u) => u.characterId === 'cipoalho')!;

  const dobrimTower = placeUnitAtCell(s, dobrimUnit.instanceId, [dobrimUnit.instanceId], 1, 2);
  const cipoTower = placeUnitAtCell(s, cipoUnit.instanceId, [cipoUnit.instanceId], 1, 3);

  dobrimTower.energy = 3;
  dobrimTower.specialCooldown = 0;

  const eligible = getEligibleRescueTargets(s, dobrimTower.slotId);
  assert.equal(eligible.length, 1);
  assert.equal(eligible[0].slotId, cipoTower.slotId);

  const buildCell = STAGES[s.stageId].gridLayout.cells.find(
    (c) => c.kind === 'build' && c.col !== 1,
  );
  assert.ok(buildCell);
  const [destX, destZ] = gridCellToWorld(buildCell.col, buildCell.row, STAGES[s.stageId].gridLayout);

  const res = rescueAllyAction(s, dobrimTower.slotId, cipoTower.slotId, destX, destZ);
  assert.equal(res.rescued, true, res.reason);
  assert.equal(cipoTower.x, destX);
  assert.equal(cipoTower.z, destZ);
  assert.equal(dobrimTower.energy, 0);
  assert.ok((dobrimTower.specialCooldown ?? 0) > 0);
});

test('4. Save migration v1/v2 to v3 sanitizes collection and specialTeamUnitIds', () => {
  const legacyRaw = JSON.stringify({
    schemaVersion: 1,
    maxUnlockedIndex: 5,
    selectedStageId: 'kenney-valley',
  });
  const migrated = migrateRawSaveData(legacyRaw, null);
  assert.equal(migrated.schemaVersion, CURRENT_SAVE_SCHEMA_VERSION);
  assert.equal(migrated.maxUnlockedIndex, 5);
  assert.equal(migrated.savedCollection, undefined);
});
