import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SelectedTowerInspector } from '../components/ui/hud/SelectedTowerInspector';
import { CampModal } from '../components/ui/lobby/CampModal';
import { StageSelectorModal } from '../components/ui/StageSelectorModal';
import { STAGES, STAGE_ORDER } from './constants';
import { shouldUse3DModelThumbnail, ENEMY_PREVIEW_MAP } from '../three/creatureThumbnailRenderer';
import type { OwnedUnit, PlacedTower } from '../types/game';

const NOOP = () => {};

const SAMPLE_UNIT: OwnedUnit = {
  instanceId: 'unit-cipoalho-1',
  characterId: 'cipoalho',
  starLevel: 1,
  xp: 0,
  xpToNext: 100,
};

const CAPTURED_UNIT: OwnedUnit = {
  instanceId: 'unit-tiquim-1',
  characterId: 'tiquim-cap',
  starLevel: 1,
  xp: 20,
  xpToNext: 100,
  capturedFromWave: 2,
};

const SAMPLE_TOWER: PlacedTower = {
  slotId: 'slot-1',
  x: 0,
  y: 0.27,
  z: 0,
  unitInstanceId: SAMPLE_UNIT.instanceId,
  characterId: 'cipoalho',
  cooldown: 0,
  energy: 1,
  hp: 150,
  maxHp: 150,
  incapacitated: false,
  animState: 'Idle',
  animNonce: 0,
  facingYaw: 0,
  evolveAnimTimer: 0,
  targeting: 'first',
};

test('CampModal keeps all hooks before early null return and renders closed/open with 3-star preview and formatted creature names', () => {
  const sourcePath = path.resolve(
    process.cwd(),
    'src/components/ui/lobby/CampModal.tsx',
  );
  const source = fs.readFileSync(sourcePath, 'utf8');
  const earlyReturnIdx = source.indexOf('if (!open) return null;');
  assert.notEqual(earlyReturnIdx, -1, 'Expected early guard in CampModal');

  const afterEarlyReturn = source.slice(earlyReturnIdx);
  const hookAfterReturnMatch = afterEarlyReturn.match(
    /\b(?:React\.)?(?:useState|useEffect|useRef|useMemo|useCallback|useReducer|useContext|useSyncExternalStore|useCreatureFormPreview)\s*\(/,
  );
  assert.equal(
    hookAfterReturnMatch,
    null,
    `Found hook after early return in CampModal: ${hookAfterReturnMatch?.[0] ?? ''}`,
  );

  const closedHtml = renderToStaticMarkup(
    React.createElement(CampModal, {
      open: false,
      centelhas: 500,
      unlockedForms: { cipoalho: [1], lamparim: [1] },
      activeForms: { cipoalho: 1, lamparim: 1 },
      ownedUnits: [SAMPLE_UNIT, CAPTURED_UNIT],
      onUnlockForm: NOOP,
      onSelectForm: NOOP,
      onClose: NOOP,
    }),
  );
  assert.equal(closedHtml, '');

  const openHtml = renderToStaticMarkup(
    React.createElement(CampModal, {
      open: true,
      centelhas: 500,
      unlockedForms: { cipoalho: [1], lamparim: [1] },
      activeForms: { cipoalho: 1, lamparim: 1 },
      ownedUnits: [SAMPLE_UNIT, CAPTURED_UNIT],
      onUnlockForm: NOOP,
      onSelectForm: NOOP,
      onClose: NOOP,
    }),
  );
  assert.ok(openHtml.includes('Acampamento e Evolução de Poderes'));
  assert.ok(openHtml.includes('alt="Forma 3★"'));
  assert.ok(openHtml.includes('Tiquim'));
  assert.equal(openHtml.includes('tiquim-cap'), false);
});

test('SelectedTowerInspector separates Especial block from VIDA container and omits ₽ currency symbol', () => {
  const html = renderToStaticMarkup(
    React.createElement(SelectedTowerInspector, {
      selectedSlotId: SAMPLE_TOWER.slotId,
      placedTowers: [SAMPLE_TOWER],
      ownedUnits: [SAMPLE_UNIT],
      synergies: [],
      gold: 100,
      onPromoteTower: NOOP,
      onActivateGravityCall: NOOP,
      onSetTargeting: NOOP,
      onRemoveTower: NOOP,
      onClearSlotSelection: NOOP,
    }),
  );

  const vidaIdx = html.indexOf('VIDA');
  const especialIdx = html.indexOf('Especial:');
  assert.notEqual(vidaIdx, -1);
  assert.notEqual(especialIdx, -1);
  assert.ok(especialIdx > vidaIdx);
  const between = html.slice(vidaIdx, especialIdx);
  assert.ok(
    between.includes('</div></div>'),
    'Especial section must sit outside the VIDA progress card container',
  );
  assert.equal(html.includes('₽'), false);
});

test('StageSelectorModal renders full stage names alongside Fase numbers without ₽', () => {
  const html = renderToStaticMarkup(
    React.createElement(StageSelectorModal, {
      open: true,
      currentStageId: 'kenney-valley',
      maxUnlockedIndex: 0,
      onSelectStage: NOOP,
      onClose: NOOP,
    }),
  );

  assert.ok(html.includes('Fase 01'));
  assert.ok(html.includes(STAGES['kenney-valley'].name));
  assert.ok(html.includes(STAGES['v1-meadow-serpent'].name));
  assert.equal(html.includes('₽'), false);
});

test('Source files contain no legacy ₽ currency glyph outside test comments', () => {
  const filesToCheck = [
    'src/components/ui/TitleScreen.tsx',
    'src/components/ui/RosterView.tsx',
    'src/components/ui/RosterUnitCard.tsx',
    'src/components/ui/RosterTeamSidebar.tsx',
    'src/components/ui/hud/TopStatusBar.tsx',
    'src/components/ui/hud/TeamDock.tsx',
    'src/components/ui/hud/ContractHudPanel.tsx',
    'src/components/ui/hud/SelectedTowerInspector.tsx',
    'src/components/ui/hud/CaptureChoiceModal.tsx',
    'src/components/ui/lobby/CaptureEvolutionModal.tsx',
    'src/game/data/cofreloConfig.ts',
    'src/game/actions/elementalActions.ts',
    'src/game/actions/contractActions.ts',
  ];

  for (const relPath of filesToCheck) {
    const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
    assert.equal(
      content.includes('₽'),
      false,
      `Expected no ₽ glyph in ${relPath}`,
    );
  }
});

test('3D thumbnail renderer supports all non-capturable enemy IDs via ENEMY_PREVIEW_MAP', () => {
  const expectedEnemyIds = [
    'bordao',
    'sussurio',
    'cascalho',
    'cascalho-frag',
    'berranteiro',
    'escudeco',
    'desatador',
    'quebra_selo',
    'rastreiro',
  ];
  for (const id of expectedEnemyIds) {
    assert.ok(ENEMY_PREVIEW_MAP[id], `Missing ENEMY_PREVIEW_MAP entry for ${id}`);
    assert.equal(shouldUse3DModelThumbnail(id, false), true);
  }
});

test('Chapter 2 snow stages use alpine propOverrides on blocked snow-tile cells while keeping >= 24 build slots', () => {
  for (let mapIdx = 11; mapIdx <= 20; mapIdx++) {
    const stageId = STAGE_ORDER[mapIdx - 1];
    const stage = STAGES[stageId];
    const layout = stage.gridLayout;
    const buildCells = layout.cells.filter((c) => c.kind === 'build');
    assert.ok(
      buildCells.length >= 24,
      `Stage ${mapIdx} (${stageId}) expected >= 24 build cells, got ${buildCells.length}`,
    );

    const alpineProps = layout.cells.filter(
      (c) =>
        c.propModel?.startsWith('snow-detail-') ||
        c.propModel?.startsWith('v2:'),
    );
    assert.ok(
      alpineProps.length >= 5,
      `Stage ${mapIdx} (${stageId}) expected >= 5 alpine propOverrides, got ${alpineProps.length}`,
    );
    for (const cell of alpineProps) {
      assert.equal(cell.kind, 'blocked');
      assert.equal(cell.model, 'snow-tile');
    }
  }
});
