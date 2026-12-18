import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SelectedTowerInspector } from '../components/ui/hud/SelectedTowerInspector';
import type { OwnedUnit, PlacedTower } from '../types/game';

const SAMPLE_UNIT: OwnedUnit = {
  instanceId: 'unit-cipoalho-1',
  characterId: 'cipoalho',
  starLevel: 1,
  xp: 0,
  xpToNext: 100,
};

const SAMPLE_TOWER: PlacedTower = {
  slotId: 'slot-1',
  x: 0,
  y: 0.27,
  z: 0,
  unitInstanceId: SAMPLE_UNIT.instanceId,
  characterId: 'cipoalho',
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

const NOOP = () => {};

test('SelectedTowerInspector keeps all React hooks before its early null return', () => {
  const sourcePath = path.resolve(
    process.cwd(),
    'src/components/ui/hud/SelectedTowerInspector.tsx',
  );
  const source = fs.readFileSync(sourcePath, 'utf8');
  const earlyReturnIdx = source.indexOf('if (!selectedTower || !selectedTowerDef || !selectedTowerUnit)');
  assert.notEqual(earlyReturnIdx, -1, 'Expected early guard in SelectedTowerInspector');

  const afterEarlyReturn = source.slice(earlyReturnIdx);
  const hookAfterReturnMatch = afterEarlyReturn.match(
    /\b(?:React\.)?(?:useState|useEffect|useRef|useMemo|useCallback|useReducer|useContext|useSyncExternalStore)\s*\(/,
  );
  assert.equal(
    hookAfterReturnMatch,
    null,
    `Found hook after early return in SelectedTowerInspector: ${hookAfterReturnMatch?.[0] ?? ''}`,
  );
});

test('SelectedTowerInspector renders cleanly when unselected, selected, and cleared', () => {
  const baseProps = {
    placedTowers: [SAMPLE_TOWER],
    ownedUnits: [SAMPLE_UNIT],
    synergies: [],
    gold: 100,
    onPromoteTower: NOOP,
    onActivateGravityCall: NOOP,
    onSetTargeting: NOOP,
    onRemoveTower: NOOP,
    onClearSlotSelection: NOOP,
  };

  const unselectedMarkup = renderToStaticMarkup(
    React.createElement(SelectedTowerInspector, {
      ...baseProps,
      selectedSlotId: null,
    }),
  );
  assert.equal(unselectedMarkup, '');

  const selectedMarkup = renderToStaticMarkup(
    React.createElement(SelectedTowerInspector, {
      ...baseProps,
      selectedSlotId: SAMPLE_TOWER.slotId,
    }),
  );
  assert.ok(selectedMarkup.includes('Cipoalho'));
  assert.ok(selectedMarkup.includes('150/150'));

  const missingSlotMarkup = renderToStaticMarkup(
    React.createElement(SelectedTowerInspector, {
      ...baseProps,
      selectedSlotId: 'missing-slot',
    }),
  );
  assert.equal(missingSlotMarkup, '');
});
