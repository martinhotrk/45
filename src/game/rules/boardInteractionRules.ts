import {
  STAGES,
  getGridCellAt,
  gridCellToWorld,
  worldToGridCell,
} from '../constants';
import type { KenneyCellKind, PlacedTower, StageId } from '../../types/game';
import { isValidTowerPlacement } from './placementRules';

export type BoardCursorMode = 'normal' | 'valid' | 'blocked';

export interface BoardCellInteraction {
  col: number;
  row: number;
  cellX: number;
  cellZ: number;
  surfaceY: number;
  tileSize: number;
  tileKind: KenneyCellKind;
  valid: boolean;
  cursorState: BoardCursorMode;
}

export function resolveBoardCellInteraction(params: {
  x: number;
  z: number;
  stageId: StageId;
  placedTowers: Pick<PlacedTower, 'slotId' | 'x' | 'z'>[];
  isPlacementMode: boolean;
  ignoreSlotId?: string;
}): BoardCellInteraction | null {
  const { x, z, stageId, placedTowers, isPlacementMode, ignoreSlotId } = params;
  const stage = STAGES[stageId];
  if (!stage) return null;

  const layout = stage.gridLayout;
  const coord = worldToGridCell(x, z, layout);
  if (!coord) return null;

  const cell = getGridCellAt(coord.col, coord.row, layout);
  if (!cell) return null;

  const [cellX, cellZ] = gridCellToWorld(coord.col, coord.row, layout);
  const isLowSurface =
    cell.kind === 'path' ||
    cell.kind === 'start' ||
    cell.kind === 'end' ||
    cell.kind === 'water';
  const surfaceY = (isLowSurface ? layout.pathFloorY : layout.grassTopY) + 0.018;

  if (!isPlacementMode) {
    return {
      col: coord.col,
      row: coord.row,
      cellX,
      cellZ,
      surfaceY,
      tileSize: layout.tileSize,
      tileKind: cell.kind,
      valid: cell.kind === 'build',
      cursorState: 'normal',
    };
  }

  const check = isValidTowerPlacement(
    x,
    z,
    placedTowers,
    stageId,
    ignoreSlotId,
  );
  return {
    col: coord.col,
    row: coord.row,
    cellX,
    cellZ,
    surfaceY,
    tileSize: layout.tileSize,
    tileKind: cell.kind,
    valid: check.valid,
    cursorState: check.valid ? 'valid' : 'blocked',
  };
}
