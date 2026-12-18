import type { ActNumber, StageDef, StageId } from '../../types/game';
import {
  KENNEY_TILE_SIZE,
  KENNEY_VALLEY_BOUNDS,
  KENNEY_VALLEY_LAYOUT,
  deriveGridObstacles,
  deriveGridWaypoints,
} from './kenneyMap';
import { STAGES_CAP1_EXTRA } from './stagesCap1';
import { STAGES_CAP2 } from './stagesCap2';
import { STAGES_CAP3 } from './stagesCap3';
import { STAGES_CAP4 } from './stagesCap4';
import { STAGES_CAP5 } from './stagesCap5';
import { WAVES } from './waves';
import { WAVES_CAP1 } from './wavesCap1';

export interface ChapterMeta {
  actNumber: ActNumber;
  title: string;
  subtitle: string;
  sourceLabel: string;
}

export const CHAPTER_META: ChapterMeta[] = [
  {
    actNumber: 1,
    title: 'Cap. 1 · Vale Clássico',
    subtitle: 'Campinas e rios modulares',
    sourceLabel: 'MapaV1',
  },
  {
    actNumber: 2,
    title: 'Cap. 2 · Cumes Nevados',
    subtitle: 'Desfiladeiros e pontes geladas',
    sourceLabel: 'MapaV1',
  },
  {
    actNumber: 3,
    title: 'Cap. 3 · Bosques Ancestrais',
    subtitle: 'Claras florestas naturais',
    sourceLabel: 'MapaV2',
  },
  {
    actNumber: 4,
    title: 'Cap. 4 · Ermos Rochosos',
    subtitle: 'Cânions secos e ruínas de pedra',
    sourceLabel: 'MapaV2',
  },
  {
    actNumber: 5,
    title: 'Cap. 5 · Terras Lendárias',
    subtitle: 'Necrópole, enseada pirata, vila e cidadela',
    sourceLabel: 'Kenney CC0 + V1/V2',
  },
];

function collectValleyAssets(): string[] {
  const set = new Set<string>();
  for (const cell of KENNEY_VALLEY_LAYOUT.cells) {
    set.add(cell.model);
    if (cell.propModel) set.add(cell.propModel);
  }
  return Array.from(set);
}

const KENNEY_VALLEY_STAGE: StageDef = {
  id: 'kenney-valley',
  actNumber: 1,
  mapIndex: 1,
  name: 'Vale da Campina',
  shortName: 'Vale',
  subtitle: 'Kit Modular Kenney · 4 Ondas',
  biome: 'grassland',
  assetSource: 'v1',
  usedAssets: collectValleyAssets(),
  bounds: KENNEY_VALLEY_BOUNDS,
  pathClearance: Number((KENNEY_TILE_SIZE * 0.56).toFixed(3)),
  waypoints: deriveGridWaypoints(KENNEY_VALLEY_LAYOUT),
  obstacles: deriveGridObstacles(KENNEY_VALLEY_LAYOUT),
  waves: WAVES_CAP1[1],
  gridLayout: KENNEY_VALLEY_LAYOUT,
};

const ALL_STAGE_LIST: StageDef[] = [
  KENNEY_VALLEY_STAGE,
  ...STAGES_CAP1_EXTRA,
  ...STAGES_CAP2,
  ...STAGES_CAP3,
  ...STAGES_CAP4,
  ...STAGES_CAP5,
].sort((a, b) => a.mapIndex - b.mapIndex);

export const STAGE_ORDER: StageId[] = ALL_STAGE_LIST.map((s) => s.id);

export const STAGES_PART_1: Record<StageId, StageDef> = Object.fromEntries(
  ALL_STAGE_LIST.map((stage) => [stage.id, stage]),
);
