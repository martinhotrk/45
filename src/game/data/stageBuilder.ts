import type {
  ActNumber,
  BiomeType,
  KenneyCellKind,
  KenneyGridCell,
  KenneyMapLayout,
  KenneyRotDeg,
  StageAssetSource,
  StageDef,
  StageId,
  WaveDef,
} from '../../types/game';
import {
  KENNEY_GRASS_TOP_Y,
  KENNEY_PATH_FLOOR_Y,
  KENNEY_TILE_SIZE,
  deriveGridObstacles,
  deriveGridWaypoints,
} from './kenneyMap';
import { makeWavesForStage } from './waves';

export type StageTileTheme =
  | 'v1-grass'
  | 'v1-snow'
  | 'v2-forest'
  | 'v2-arid'
  | 'kenney-graveyard'
  | 'kenney-pirate'
  | 'kenney-town'
  | 'kenney-castle';

export interface BlockedPropOverride {
  col: number;
  row: number;
  propModel: string;
}

export interface StageBlueprint {
  id: StageId;
  actNumber: ActNumber;
  mapIndex: number;
  name: string;
  shortName: string;
  subtitle: string;
  biome: BiomeType;
  assetSource: StageAssetSource;
  theme: StageTileTheme;
  rows: string[];
  waves?: WaveDef[];
  propOverrides?: BlockedPropOverride[];
}

interface DirFlags {
  n: boolean;
  s: boolean;
  e: boolean;
  w: boolean;
}

const ROT_STEPS: KenneyRotDeg[] = [0, 90, 180, 270];

function isRoadChar(ch: string | undefined): boolean {
  return ch === 'S' || ch === '#' || ch === 'B' || ch === 'E';
}

function isWaterChar(ch: string | undefined): boolean {
  return ch === '~' || ch === 'B';
}

function getCharAt(rows: string[], col: number, row: number): string | undefined {
  if (row < 0 || row >= rows.length) return undefined;
  const line = rows[row];
  if (!line || col < 0 || col >= line.length) return undefined;
  return line[col];
}

function getNeighborFlags(
  rows: string[],
  col: number,
  row: number,
  matcher: (ch: string | undefined) => boolean,
): DirFlags {
  return {
    n: matcher(getCharAt(rows, col, row - 1)),
    s: matcher(getCharAt(rows, col, row + 1)),
    e: matcher(getCharAt(rows, col + 1, row)),
    w: matcher(getCharAt(rows, col - 1, row)),
  };
}

function singleDirRotation(d: DirFlags): KenneyRotDeg {
  if (d.s) return 0;
  if (d.e) return 90;
  if (d.n) return 180;
  if (d.w) return 270;
  return 0;
}

function resolveConnector(
  d: DirFlags,
  straightModel: string,
  cornerModel: string,
): { model: string; rot: KenneyRotDeg } {
  if (d.e && d.s) return { model: cornerModel, rot: 0 };
  if (d.n && d.e) return { model: cornerModel, rot: 90 };
  if (d.n && d.w) return { model: cornerModel, rot: 180 };
  if (d.w && d.s) return { model: cornerModel, rot: 270 };
  if (d.e || d.w) return { model: straightModel, rot: 90 };
  return { model: straightModel, rot: 0 };
}

function pickVariant(variants: string[], col: number, row: number): string {
  return variants[(col * 7 + row * 13) % variants.length];
}

function resolveBlockedCell(
  ch: string,
  theme: StageTileTheme,
  col: number,
  row: number,
): { model: string; rot: KenneyRotDeg; propModel?: string } {
  const rot = ROT_STEPS[(col * 3 + row * 5) % 4];
  const baseTile = theme === 'v1-snow' ? 'snow-tile' : 'tile';

  if (theme === 'v1-grass') {
    switch (ch) {
      case 'T':
        return { model: 'tile-tree', rot };
      case 'D':
        return { model: 'tile-tree-double', rot };
      case 'Q':
        return { model: 'tile-tree-quad', rot };
      case 'R':
        return { model: 'tile-rock', rot };
      case 'C':
        return { model: 'tile-crystal', rot };
      case 'H':
        return { model: 'tile-hill', rot };
      case 'W':
        return { model: 'tile', rot: 0, propModel: 'wood-structure' };
      default:
        return { model: 'tile-tree', rot };
    }
  }

  if (theme === 'v1-snow') {
    switch (ch) {
      case 'T':
        return { model: 'snow-tile-tree', rot };
      case 'D':
        return { model: 'snow-tile-tree-double', rot };
      case 'Q':
        return { model: 'snow-tile-tree-quad', rot };
      case 'R':
        return { model: 'snow-tile-rock', rot };
      case 'C':
        return { model: 'snow-tile-crystal', rot };
      case 'H':
        return { model: 'snow-tile-hill', rot };
      case 'W':
        return { model: 'snow-tile', rot: 0, propModel: 'snow-wood-structure' };
      default:
        return { model: 'snow-tile-tree', rot };
    }
  }

  if (theme === 'v2-forest') {
    switch (ch) {
      case 'T':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['v2:Tree_1_A_Color1', 'v2:Tree_1_B_Color1', 'v2:Tree_2_A_Color1'],
            col,
            row,
          ),
        };
      case 'D':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['v2:Tree_2_C_Color1', 'v2:Tree_3_A_Color1', 'v2:Tree_4_A_Color1'],
            col,
            row,
          ),
        };
      case 'U':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['v2:Bush_2_A_Color1', 'v2:Bush_3_A_Color1', 'v2:Bush_4_A_Color1'],
            col,
            row,
          ),
        };
      case 'R':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['v2:Rock_1_E_Color1', 'v2:Rock_2_D_Color1', 'v2:Rock_3_A_Color1'],
            col,
            row,
          ),
        };
      case 'G':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['v2:Bush_1_A_Color1', 'v2:Grass_1_A_Color1', 'v2:Grass_2_A_Color1'],
            col,
            row,
          ),
        };
      default:
        return { model: baseTile, rot: 0, propModel: 'v2:Tree_1_A_Color1' };
    }
  }

  if (theme === 'v2-arid') {
    switch (ch) {
      case 'T':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['v2:Tree_Bare_1_A_Color1', 'v2:Tree_Bare_2_A_Color1'],
            col,
            row,
          ),
        };
      case 'D':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['v2:Tree_Bare_1_C_Color1', 'v2:Tree_Bare_2_C_Color1'],
            col,
            row,
          ),
        };
      case 'R':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['v2:Rock_3_A_Color1', 'v2:Rock_3_G_Color1'],
            col,
            row,
          ),
        };
      case 'K':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['v2:Rock_1_A_Color1', 'v2:Rock_2_A_Color1', 'v2:Rock_2_D_Color1'],
            col,
            row,
          ),
        };
      case 'U':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['v2:Bush_3_A_Color1', 'v2:Bush_4_A_Color1'],
            col,
            row,
          ),
        };
      default:
        return { model: baseTile, rot: 0, propModel: 'v2:Rock_3_A_Color1' };
    }
  }

  if (theme === 'kenney-graveyard') {
    switch (ch) {
      case 'C':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['kenney/graveyard:crypt-small', 'kenney/graveyard:crypt-a'],
            col,
            row,
          ),
        };
      case 'G':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            [
              'kenney/graveyard:gravestone-cross',
              'kenney/graveyard:gravestone-round',
              'kenney/graveyard:gravestone-decorative',
            ],
            col,
            row,
          ),
        };
      case 'T':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['kenney/graveyard:pine-crooked', 'v2:Tree_Bare_1_A_Color1'],
            col,
            row,
          ),
        };
      case 'L':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['kenney/graveyard:lightpost-single', 'kenney/graveyard:pumpkin-carved'],
            col,
            row,
          ),
        };
      case 'F':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['kenney/graveyard:iron-fence', 'kenney/graveyard:urn-round'],
            col,
            row,
          ),
        };
      case 'R':
        return { model: baseTile, rot: 0, propModel: 'kenney/graveyard:rocks-tall' };
      default:
        return { model: baseTile, rot: 0, propModel: 'kenney/graveyard:gravestone-cross' };
    }
  }

  if (theme === 'kenney-pirate') {
    switch (ch) {
      case 'T':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['kenney/pirate:palm-straight', 'kenney/pirate:palm-bend'],
            col,
            row,
          ),
        };
      case 'R':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['kenney/pirate:rocks-sand-a', 'kenney/pirate:rocks-sand-b'],
            col,
            row,
          ),
        };
      case 'K':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['kenney/pirate:barrel', 'kenney/pirate:chest', 'kenney/pirate:crate'],
            col,
            row,
          ),
        };
      case 'M':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['kenney/pirate:cannon', 'kenney/pirate:tower-watch'],
            col,
            row,
          ),
        };
      case 'P':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['kenney/pirate:boat-row-small', 'v2:Bush_2_A_Color1'],
            col,
            row,
          ),
        };
      default:
        return { model: baseTile, rot: 0, propModel: 'kenney/pirate:palm-straight' };
    }
  }

  if (theme === 'kenney-town') {
    switch (ch) {
      case 'T':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['kenney/fantasy-town:tree-high-round', 'v2:Tree_1_A_Color1'],
            col,
            row,
          ),
        };
      case 'M':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['kenney/fantasy-town:stall-red', 'kenney/fantasy-town:stall-green'],
            col,
            row,
          ),
        };
      case 'H':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['kenney/fantasy-town:fountain-round-detail', 'kenney/fantasy-town:watermill'],
            col,
            row,
          ),
        };
      case 'L':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['kenney/fantasy-town:cart', 'kenney/fantasy-town:lantern'],
            col,
            row,
          ),
        };
      case 'F':
        return {
          model: baseTile,
          rot: 0,
          propModel: pickVariant(
            ['kenney/fantasy-town:hedge', 'kenney/fantasy-town:fence', 'v2:Bush_3_A_Color1'],
            col,
            row,
          ),
        };
      case 'R':
        return { model: baseTile, rot: 0, propModel: 'kenney/fantasy-town:rock-large' };
      default:
        return { model: baseTile, rot: 0, propModel: 'kenney/fantasy-town:tree-high-round' };
    }
  }

  // kenney-castle
  switch (ch) {
    case 'W':
      return {
        model: baseTile,
        rot: 0,
        propModel: pickVariant(
          ['kenney/castle:tower-square', 'kenney/castle:tower-slant-roof'],
          col,
          row,
        ),
      };
    case 'F':
      return {
        model: baseTile,
        rot: 0,
        propModel: pickVariant(
          ['kenney/castle:flag-banner-long', 'kenney/castle:flag-wide', 'kenney/castle:gate'],
          col,
          row,
        ),
      };
    case 'M':
      return {
        model: baseTile,
        rot: 0,
        propModel: pickVariant(
          ['kenney/castle:siege-catapult', 'kenney/castle:siege-ballista', 'kenney/castle:wall-pillar'],
          col,
          row,
        ),
      };
    case 'T':
      return {
        model: baseTile,
        rot: 0,
        propModel: pickVariant(
          ['kenney/castle:tree-large', 'v2:Tree_4_A_Color1'],
          col,
          row,
        ),
      };
    case 'R':
      return {
        model: baseTile,
        rot: 0,
        propModel: pickVariant(
          ['kenney/castle:rocks-large', 'v2:Rock_3_G_Color1'],
          col,
          row,
        ),
      };
    default:
      return { model: baseTile, rot: 0, propModel: 'kenney/castle:tower-square' };
  }
}

export function buildStageFromBlueprint(bp: StageBlueprint): StageDef {
  const rows = bp.rows;
  const numRows = rows.length;
  const numCols = rows[0]?.length ?? 9;
  const isSnow = bp.theme === 'v1-snow';

  const baseBuildModel = isSnow ? 'snow-tile' : 'tile';
  const straightModel = isSnow ? 'snow-tile-straight' : 'tile-straight';
  const cornerModel = isSnow ? 'snow-tile-corner-round' : 'tile-corner-round';
  const bridgeModel = isSnow ? 'snow-tile-river-bridge' : 'tile-river-bridge';
  const riverStraightModel = isSnow ? 'snow-tile-river-straight' : 'tile-river-straight';
  const riverCornerModel = isSnow ? 'snow-tile-river-corner' : 'tile-river-corner';
  const spawnTileModel = isSnow ? 'snow-tile-spawn-end-round' : 'tile-spawn-end-round';
  const endTileModel = isSnow ? 'snow-tile-end-round' : 'tile-end-round';

  const cells: KenneyGridCell[] = [];
  let startCell = { col: 0, row: 0 };
  let endCell = { col: numCols - 1, row: numRows - 1 };
  const usedModelSet = new Set<string>();

  const propOverrideMap = new Map<string, string>();
  if (bp.propOverrides) {
    for (const entry of bp.propOverrides) {
      propOverrideMap.set(`${entry.col},${entry.row}`, entry.propModel);
    }
  }

  for (let r = 0; r < numRows; r++) {
    for (let c = 0; c < numCols; c++) {
      const ch = getCharAt(rows, c, r) ?? '.';
      let kind: KenneyCellKind = 'build';
      let model = baseBuildModel;
      let rotYDeg: KenneyRotDeg = 0;
      let propModel: string | undefined;

      if (ch === 'S') {
        kind = 'start';
        startCell = { col: c, row: r };
        model = spawnTileModel;
        rotYDeg = singleDirRotation(getNeighborFlags(rows, c, r, isRoadChar));
        propModel = 'spawn-round';
      } else if (ch === 'E') {
        kind = 'end';
        endCell = { col: c, row: r };
        model = endTileModel;
        rotYDeg = singleDirRotation(getNeighborFlags(rows, c, r, isRoadChar));
      } else if (ch === 'B') {
        kind = 'path';
        model = bridgeModel;
        const rd = getNeighborFlags(rows, c, r, isRoadChar);
        rotYDeg = rd.e || rd.w ? 0 : 90;
      } else if (ch === '#') {
        kind = 'path';
        const res = resolveConnector(
          getNeighborFlags(rows, c, r, isRoadChar),
          straightModel,
          cornerModel,
        );
        model = res.model;
        rotYDeg = res.rot;
      } else if (ch === '~') {
        kind = 'water';
        const res = resolveConnector(
          getNeighborFlags(rows, c, r, isWaterChar),
          riverStraightModel,
          riverCornerModel,
        );
        model = res.model;
        rotYDeg = res.rot;
      } else if (ch === '.') {
        kind = 'build';
        model = baseBuildModel;
        rotYDeg = 0;
      } else {
        kind = 'blocked';
        const overrideProp = propOverrideMap.get(`${c},${r}`);
        if (overrideProp !== undefined) {
          model = baseBuildModel;
          rotYDeg = 0;
          propModel = overrideProp;
        } else {
          const blocked = resolveBlockedCell(ch, bp.theme, c, r);
          model = blocked.model;
          rotYDeg = blocked.rot;
          propModel = blocked.propModel;
        }
      }

      usedModelSet.add(model);
      if (propModel) usedModelSet.add(propModel);

      cells.push({
        col: c,
        row: r,
        kind,
        model,
        rotYDeg,
        ...(propModel ? { propModel } : {}),
      });
    }
  }

  const layout: KenneyMapLayout = {
    cols: numCols,
    rows: numRows,
    tileSize: KENNEY_TILE_SIZE,
    grassTopY: KENNEY_GRASS_TOP_Y,
    pathFloorY: KENNEY_PATH_FLOOR_Y,
    startCell,
    endCell,
    cells,
  };

  const bounds = {
    minX: Number((-(numCols * KENNEY_TILE_SIZE) / 2).toFixed(4)),
    maxX: Number(((numCols * KENNEY_TILE_SIZE) / 2).toFixed(4)),
    minZ: Number((-(numRows * KENNEY_TILE_SIZE) / 2).toFixed(4)),
    maxZ: Number(((numRows * KENNEY_TILE_SIZE) / 2).toFixed(4)),
  };

  return {
    id: bp.id,
    actNumber: bp.actNumber,
    mapIndex: bp.mapIndex,
    name: bp.name,
    shortName: bp.shortName,
    subtitle: bp.subtitle,
    biome: bp.biome,
    assetSource: bp.assetSource,
    usedAssets: Array.from(usedModelSet).sort(),
    bounds,
    pathClearance: Number((KENNEY_TILE_SIZE * 0.56).toFixed(3)),
    waypoints: deriveGridWaypoints(layout),
    obstacles: deriveGridObstacles(layout),
    waves: bp.waves ?? makeWavesForStage(bp.mapIndex),
    gridLayout: layout,
  };
}

export interface StagePathBlueprint {
  id: StageId;
  actNumber: ActNumber;
  mapIndex: number;
  name: string;
  shortName: string;
  subtitle: string;
  biome: BiomeType;
  assetSource: StageAssetSource;
  theme: StageTileTheme;
  cols: number;
  rows: number;
  waypoints: [number, number][];
  riverCols?: number[];
  propPalette: string[];
  waves?: WaveDef[];
  propOverrides?: BlockedPropOverride[];
}

export function buildStageFromPath(spec: StagePathBlueprint): StageDef {
  const { cols, rows, waypoints, riverCols = [], propPalette } = spec;
  const grid: string[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => '.'),
  );

  // 1. Lay river columns first
  for (const rc of riverCols) {
    if (rc >= 0 && rc < cols) {
      for (let r = 0; r < rows; r++) {
        grid[r][rc] = '~';
      }
    }
  }

  // 2. Lay continuous road & bridges
  const roadCells: [number, number][] = [waypoints[0]];
  for (let i = 1; i < waypoints.length; i++) {
    const [x0, y0] = waypoints[i - 1];
    const [x1, y1] = waypoints[i];
    const dx = x1 === x0 ? 0 : x1 > x0 ? 1 : -1;
    const dy = y1 === y0 ? 0 : y1 > y0 ? 1 : -1;
    let cx = x0;
    let cy = y0;
    while (cx !== x1 || cy !== y1) {
      cx += dx;
      cy += dy;
      roadCells.push([cx, cy]);
    }
  }

  for (let i = 0; i < roadCells.length; i++) {
    const [c, r] = roadCells[i];
    if (i === 0) {
      grid[r][c] = 'S';
    } else if (i === roadCells.length - 1) {
      grid[r][c] = 'E';
    } else if (grid[r][c] === '~') {
      grid[r][c] = 'B';
    } else {
      grid[r][c] = '#';
    }
  }

  // 3. Deterministically decorate outer perimeter and a few tactical islands without starving build slots
  const countBuild = () => {
    let n = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] === '.') n += 1;
      }
    }
    return n;
  };

  let buildLeft = countBuild();
  const pickProp = (c: number, r: number) =>
    propPalette[(spec.mapIndex * 5 + c * 7 + r * 11) % propPalette.length];

  // Outer perimeter framing (keep bottom row clear except corners to prevent camera occlusion)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== '.' || buildLeft <= 24) continue;
      const isCorner = (r === 0 || r === rows - 1) && (c === 0 || c === cols - 1);
      const isTopEdge = r === 0;
      const isSideEdge = (c === 0 || c === cols - 1) && r < rows - 1;
      const hash = (spec.mapIndex * 31 + c * 17 + r * 23) % 10;
      if (isCorner || (isTopEdge && hash < 6) || (isSideEdge && hash < 5)) {
        grid[r][c] = pickProp(c, r);
        buildLeft -= 1;
      }
    }
  }

  // Subtle interior landmark props (max 4, never on bottom row or cramped cells)
  let interiorAdded = 0;
  for (let r = 1; r < rows - 2 && interiorAdded < 4 && buildLeft > 24; r++) {
    for (let c = 1; c < cols - 1 && interiorAdded < 4 && buildLeft > 24; c++) {
      if (grid[r][c] !== '.') continue;
      const hash = (spec.mapIndex * 19 + c * 29 + r * 37) % 17;
      if (hash !== 0) continue;
      // Ensure at least 3 orthogonally adjacent open build cells so towers still have plenty of spots
      let openNeighbors = 0;
      if (grid[r - 1][c] === '.') openNeighbors += 1;
      if (grid[r + 1][c] === '.') openNeighbors += 1;
      if (grid[r][c - 1] === '.') openNeighbors += 1;
      if (grid[r][c + 1] === '.') openNeighbors += 1;
      if (openNeighbors >= 2) {
        grid[r][c] = pickProp(c, r);
        buildLeft -= 1;
        interiorAdded += 1;
      }
    }
  }

  return buildStageFromBlueprint({
    id: spec.id,
    actNumber: spec.actNumber,
    mapIndex: spec.mapIndex,
    name: spec.name,
    shortName: spec.shortName,
    subtitle: spec.subtitle,
    biome: spec.biome,
    assetSource: spec.assetSource,
    theme: spec.theme,
    rows: grid.map((row) => row.join('')),
    waves: spec.waves,
    propOverrides: spec.propOverrides,
  });
}
