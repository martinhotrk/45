import {
  STAGES,
  TOWER_MIN_SPACING,
  getGridCellAt,
  worldToGridCell,
} from '../constants';
import type { PlacedTower, StageId } from '../../types/game';

const OBSTACLE_RECT_MARGIN = 0.08;
const OBSTACLE_CIRCLE_MARGIN = 0.14;

export function distanceToSegment2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq <= 1e-6) {
    return Math.hypot(px - ax, pz - az);
  }
  const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
  const projX = ax + vx * t;
  const projZ = az + vz * t;
  return Math.hypot(px - projX, pz - projZ);
}

export function isValidTowerPlacement(
  x: number,
  z: number,
  placedTowers: Pick<PlacedTower, 'slotId' | 'x' | 'z'>[],
  stageId: StageId = 'kenney-valley',
  ignoreSlotId?: string,
): { valid: boolean; reason?: 'bounds' | 'path' | 'obstacle' | 'tower' } {
  const stage = STAGES[stageId];
  if (
    x < stage.bounds.minX ||
    x > stage.bounds.maxX ||
    z < stage.bounds.minZ ||
    z > stage.bounds.maxZ
  ) {
    return { valid: false, reason: 'bounds' };
  }

  const gridCoord = worldToGridCell(x, z, stage.gridLayout);
  if (!gridCoord) {
    return { valid: false, reason: 'bounds' };
  }
  const cell = getGridCellAt(gridCoord.col, gridCoord.row, stage.gridLayout);
  if (!cell) {
    return { valid: false, reason: 'bounds' };
  }
  if (cell.kind === 'path' || cell.kind === 'start' || cell.kind === 'end') {
    return { valid: false, reason: 'path' };
  }
  if (cell.kind !== 'build') {
    return { valid: false, reason: 'obstacle' };
  }

  for (let i = 0; i < stage.waypoints.length - 1; i++) {
    const a = stage.waypoints[i];
    const b = stage.waypoints[i + 1];
    const dist = distanceToSegment2D(x, z, a[0], a[2], b[0], b[2]);
    if (dist < stage.pathClearance) {
      return { valid: false, reason: 'path' };
    }
  }

  for (const obs of stage.obstacles) {
    if (obs.halfW !== undefined && obs.halfD !== undefined) {
      if (
        Math.abs(x - obs.x) < obs.halfW + OBSTACLE_RECT_MARGIN &&
        Math.abs(z - obs.z) < obs.halfD + OBSTACLE_RECT_MARGIN
      ) {
        return { valid: false, reason: 'obstacle' };
      }
    } else {
      const dist = Math.hypot(x - obs.x, z - obs.z);
      if (dist < obs.radius + OBSTACLE_CIRCLE_MARGIN) {
        return { valid: false, reason: 'obstacle' };
      }
    }
  }

  for (const tower of placedTowers) {
    if (ignoreSlotId && tower.slotId === ignoreSlotId) continue;
    const dist = Math.hypot(x - tower.x, z - tower.z);
    if (dist < TOWER_MIN_SPACING) {
      return { valid: false, reason: 'tower' };
    }
  }

  return { valid: true };
}

export function samplePathPosition(
  progress: number,
  stageOrWaypoints: StageId | [number, number, number][] = 'kenney-valley',
): { x: number; y: number; z: number; yaw: number } {
  const waypoints = Array.isArray(stageOrWaypoints)
    ? stageOrWaypoints
    : STAGES[stageOrWaypoints].waypoints;
  const clamped = Math.max(0, Math.min(1, progress));
  if (waypoints.length === 0) return { x: 0, y: 0, z: 0, yaw: 0 };
  if (waypoints.length === 1) {
    return {
      x: waypoints[0][0],
      y: waypoints[0][1],
      z: waypoints[0][2],
      yaw: 0,
    };
  }

  const segLengths: number[] = [];
  let totalLength = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    segLengths.push(len);
    totalLength += len;
  }

  let targetDist = clamped * totalLength;
  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (targetDist <= segLen || i === segLengths.length - 1) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      const t = segLen > 0 ? Math.min(1, targetDist / segLen) : 0;
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t;
      const z = a[2] + (b[2] - a[2]) * t;
      const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
      return { x, y, z, yaw };
    }
    targetDist -= segLen;
  }

  const last = waypoints[waypoints.length - 1];
  return { x: last[0], y: last[1], z: last[2], yaw: 0 };
}
