import type {
  KenneyCellKind,
  KenneyGridCell,
  KenneyMapLayout,
  KenneyRotDeg,
  MapObstacle,
} from '../../types/game';

export const KENNEY_TILE_SIZE = 1.35;
export const KENNEY_GRASS_TOP_Y = Number((0.2 * KENNEY_TILE_SIZE).toFixed(4));
export const KENNEY_PATH_FLOOR_Y = Number((0.1 * KENNEY_TILE_SIZE).toFixed(4));
export const KENNEY_GRID_COLS = 9;
export const KENNEY_GRID_ROWS = 9;

interface RawCellSpec {
  kind: KenneyCellKind;
  model: string;
  rot: KenneyRotDeg;
  propModel?: string;
}

const G: RawCellSpec = { kind: 'build', model: 'tile', rot: 0 };
const cell = (
  kind: KenneyCellKind,
  model: string,
  rot: KenneyRotDeg = 0,
  propModel?: string,
): RawCellSpec => ({ kind, model, rot, propModel });

const RAW_GRID: RawCellSpec[][] = [
  // Row 0 (North, -Z)
  [
    cell('blocked', 'tile-tree-double', 0),
    cell('blocked', 'tile-tree', 90),
    cell('blocked', 'tile-rock', 0),
    G,
    cell('blocked', 'tile-tree', 180),
    cell('water', 'tile-river-straight', 0),
    cell('blocked', 'tile-tree-double', 90),
    cell('blocked', 'tile-rock', 270),
    cell('blocked', 'tile-tree-double', 180),
  ],
  // Row 1 (Spawn -> East -> Bridge -> Corner South)
  [
    cell('blocked', 'tile-tree', 0),
    cell('start', 'tile-spawn-end-round', 90, 'spawn-round'),
    cell('path', 'tile-straight', 90),
    cell('path', 'tile-straight', 90),
    cell('path', 'tile-straight', 90),
    cell('path', 'tile-river-bridge', 0),
    cell('path', 'tile-corner-round', 270),
    G,
    cell('blocked', 'tile-tree', 270),
  ],
  // Row 2
  [
    cell('blocked', 'tile-rock', 90),
    G,
    G,
    G,
    G,
    cell('water', 'tile-river-straight', 0),
    cell('path', 'tile-straight', 0),
    G,
    cell('blocked', 'tile-crystal', 0),
  ],
  // Row 3
  [
    G,
    G,
    G,
    G,
    G,
    cell('water', 'tile-river-straight', 0),
    cell('path', 'tile-straight', 0),
    G,
    G,
  ],
  // Row 4 (Center Bridge West)
  [
    cell('blocked', 'tile-tree', 90),
    G,
    cell('path', 'tile-corner-round', 0),
    cell('path', 'tile-straight', 90),
    cell('path', 'tile-straight', 90),
    cell('path', 'tile-river-bridge', 0),
    cell('path', 'tile-corner-round', 180),
    G,
    cell('blocked', 'tile-rock', 180),
  ],
  // Row 5
  [
    G,
    G,
    cell('path', 'tile-straight', 0),
    G,
    G,
    cell('water', 'tile-river-straight', 0),
    G,
    G,
    cell('blocked', 'tile-tree', 180),
  ],
  // Row 6 (River bends East)
  [
    cell('blocked', 'tile-rock', 0),
    G,
    cell('path', 'tile-straight', 0),
    G,
    G,
    cell('water', 'tile-river-corner', 90),
    cell('water', 'tile-river-straight', 90),
    cell('water', 'tile-river-straight', 90),
    cell('water', 'tile-river-straight', 90),
  ],
  // Row 7 (Bottom straight -> End Base)
  [
    cell('blocked', 'tile-tree', 270),
    G,
    cell('path', 'tile-corner-round', 90),
    cell('path', 'tile-straight', 90),
    cell('path', 'tile-straight', 90),
    cell('path', 'tile-straight', 90),
    cell('path', 'tile-straight', 90),
    cell('end', 'tile-end-round', 270),
    cell('blocked', 'tile-rock', 270),
  ],
  // Row 8 (South, +Z — low foreground, zero camera occlusion)
  [
    cell('blocked', 'tile-rock', 180),
    G,
    G,
    G,
    G,
    G,
    G,
    G,
    cell('blocked', 'tile-rock', 90),
  ],
];

const CELLS: KenneyGridCell[] = [];
for (let row = 0; row < KENNEY_GRID_ROWS; row++) {
  for (let col = 0; col < KENNEY_GRID_COLS; col++) {
    const spec = RAW_GRID[row][col];
    CELLS.push({
      col,
      row,
      kind: spec.kind,
      model: spec.model,
      rotYDeg: spec.rot,
      propModel: spec.propModel,
    });
  }
}

export const KENNEY_VALLEY_LAYOUT: KenneyMapLayout = {
  cols: KENNEY_GRID_COLS,
  rows: KENNEY_GRID_ROWS,
  tileSize: KENNEY_TILE_SIZE,
  grassTopY: KENNEY_GRASS_TOP_Y,
  pathFloorY: KENNEY_PATH_FLOOR_Y,
  startCell: { col: 1, row: 1 },
  endCell: { col: 7, row: 7 },
  cells: CELLS,
};

export function gridCellToWorld(
  col: number,
  row: number,
  layout: KenneyMapLayout = KENNEY_VALLEY_LAYOUT,
): [number, number] {
  const halfCols = (layout.cols - 1) / 2;
  const halfRows = (layout.rows - 1) / 2;
  const x = Number(((col - halfCols) * layout.tileSize).toFixed(4));
  const z = Number(((row - halfRows) * layout.tileSize).toFixed(4));
  return [x, z];
}

export function worldToGridCell(
  x: number,
  z: number,
  layout: KenneyMapLayout = KENNEY_VALLEY_LAYOUT,
): { col: number; row: number } | null {
  const halfCols = (layout.cols - 1) / 2;
  const halfRows = (layout.rows - 1) / 2;
  const col = Math.round(x / layout.tileSize + halfCols);
  const row = Math.round(z / layout.tileSize + halfRows);
  if (col < 0 || col >= layout.cols || row < 0 || row >= layout.rows) {
    return null;
  }
  return { col, row };
}

export function getGridCellAt(
  col: number,
  row: number,
  layout: KenneyMapLayout = KENNEY_VALLEY_LAYOUT,
): KenneyGridCell | null {
  if (col < 0 || col >= layout.cols || row < 0 || row >= layout.rows) {
    return null;
  }
  return layout.cells[row * layout.cols + col] ?? null;
}

function isTraversableKind(kind: KenneyCellKind): boolean {
  return kind === 'start' || kind === 'path' || kind === 'end';
}

export function deriveGridWaypoints(
  layout: KenneyMapLayout = KENNEY_VALLEY_LAYOUT,
): [number, number, number][] {
  const visited = new Set<string>();
  const pathCells: { col: number; row: number }[] = [];
  let current: { col: number; row: number } | null = { ...layout.startCell };
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (current !== null) {
    const cur: { col: number; row: number } = current;
    const key = `${cur.col},${cur.row}`;
    if (visited.has(key)) break;
    visited.add(key);
    pathCells.push(cur);

    if (cur.col === layout.endCell.col && cur.row === layout.endCell.row) {
      break;
    }

    let nextCell: { col: number; row: number } | null = null;
    for (const [dc, dr] of dirs) {
      const nc: number = cur.col + dc;
      const nr: number = cur.row + dr;
      const nKey = `${nc},${nr}`;
      if (visited.has(nKey)) continue;
      const cellInfo = getGridCellAt(nc, nr, layout);
      if (cellInfo && isTraversableKind(cellInfo.kind)) {
        nextCell = { col: nc, row: nr };
        break;
      }
    }
    current = nextCell;
  }

  if (pathCells.length < 2) return [];

  // Compress collinear grid steps into turn waypoints while preserving start and end
  const cornerCells: { col: number; row: number }[] = [pathCells[0]];
  for (let i = 1; i < pathCells.length - 1; i++) {
    const prev = pathCells[i - 1];
    const curr = pathCells[i];
    const next = pathCells[i + 1];
    const d1x = curr.col - prev.col;
    const d1z = curr.row - prev.row;
    const d2x = next.col - curr.col;
    const d2z = next.row - curr.row;
    if (d1x !== d2x || d1z !== d2z) {
      cornerCells.push(curr);
    }
  }
  cornerCells.push(pathCells[pathCells.length - 1]);

  return cornerCells.map((c) => {
    const [wx, wz] = gridCellToWorld(c.col, c.row, layout);
    return [wx, layout.pathFloorY, wz];
  });
}

export function deriveGridObstacles(
  layout: KenneyMapLayout = KENNEY_VALLEY_LAYOUT,
): MapObstacle[] {
  const half = layout.tileSize * 0.5;
  const obstacles: MapObstacle[] = [];
  for (const c of layout.cells) {
    if (c.kind !== 'water' && c.kind !== 'blocked' && c.kind !== 'end') {
      continue;
    }
    const [x, z] = gridCellToWorld(c.col, c.row, layout);
    obstacles.push({
      id: `cell-${c.col}-${c.row}`,
      x,
      z,
      radius: half,
      halfW: half,
      halfD: half,
      kind:
        c.kind === 'water'
          ? 'pond'
          : c.kind === 'end'
            ? 'base'
            : c.model.includes('tree')
              ? 'tree'
              : c.model.includes('crystal')
                ? 'crystal'
                : 'rock',
    });
  }
  return obstacles;
}

export const KENNEY_VALLEY_BOUNDS = {
  minX: Number((-(KENNEY_GRID_COLS * KENNEY_TILE_SIZE) / 2).toFixed(4)),
  maxX: Number(((KENNEY_GRID_COLS * KENNEY_TILE_SIZE) / 2).toFixed(4)),
  minZ: Number((-(KENNEY_GRID_ROWS * KENNEY_TILE_SIZE) / 2).toFixed(4)),
  maxZ: Number(((KENNEY_GRID_ROWS * KENNEY_TILE_SIZE) / 2).toFixed(4)),
};
