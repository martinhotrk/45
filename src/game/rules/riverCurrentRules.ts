import type { StageId } from '../../types/game';

export interface BridgeCurrentZone {
  readonly stageId: StageId;
  readonly col: number;
  readonly row: number;
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly speedBonus: number;
}

export const PALM_COVE_STAGE_ID: StageId = 'k-palm-cove';

export const BRIDGE_CURRENT_ZONE: BridgeCurrentZone = {
  stageId: PALM_COVE_STAGE_ID,
  col: 3,
  row: 6,
  x: -1.35,
  z: 2.7,
  radius: 0.675,
  speedBonus: 0.12,
};

export function getBridgeCurrentZoneForStage(
  stageId: StageId,
): BridgeCurrentZone | null {
  return stageId === BRIDGE_CURRENT_ZONE.stageId ? BRIDGE_CURRENT_ZONE : null;
}

export function isInsideBridgeCurrentZone(
  stageId: StageId,
  x: number,
  z: number,
): boolean {
  const zone = getBridgeCurrentZoneForStage(stageId);
  if (!zone) return false;
  return Math.hypot(x - zone.x, z - zone.z) <= zone.radius;
}

export function getRiverCurrentSpeedMultiplier(
  stageId: StageId,
  x: number,
  z: number,
): number {
  const zone = getBridgeCurrentZoneForStage(stageId);
  if (!zone) return 1;
  return Math.hypot(x - zone.x, z - zone.z) <= zone.radius
    ? 1 + zone.speedBonus
    : 1;
}
