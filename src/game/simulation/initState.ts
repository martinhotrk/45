import {
  CHARACTER_ROSTER,
  INITIAL_CAPTURE_CHARGES,
  INITIAL_GOLD,
  INITIAL_LIVES,
  STAGES,
  STARTER_CHARACTER_IDS,
} from '../constants';
import type { OwnedUnit, StageId } from '../../types/game';
import type { SimState, SpawnQueueItem } from './types';

export function createInitialOwnedUnits(): OwnedUnit[] {
  return CHARACTER_ROSTER.filter((c) => !c.isCapturableArchetype).map(
    (def, idx) => ({
      instanceId: `unit-${idx + 1}`,
      characterId: def.id,
      starLevel: 1,
      xp: 0,
      xpToNext: 100,
    }),
  );
}

export function createInitialTeamIds(units: OwnedUnit[]): string[] {
  return STARTER_CHARACTER_IDS.map(
    (charId) => units.find((u) => u.characterId === charId)?.instanceId ?? '',
  ).filter(Boolean);
}

export function createInitialSimState(
  stageId: StageId = 'kenney-valley',
  ownedUnits: OwnedUnit[] = createInitialOwnedUnits(),
  activeForms: Record<string, number> = { cipoalho: 1, lamparim: 1 },
): SimState {
  return {
    stageId,
    placedTowers: [],
    ownedUnits,
    activeForms: { ...activeForms },
    unitHealthByInstanceId: {},
    enemies: [],
    projectiles: [],
    enemyProjectiles: [],
    particles: [],
    powerVfx: [],
    hazardZones: [],
    guardianLanterns: [],
    spawnQueue: [],
    spawnTimer: 0,
    waveActive: false,
    waveIndex: 0,
    gold: INITIAL_GOLD,
    lives: INITIAL_LIVES,
    leakedCount: 0,
    captureCharges: INITIAL_CAPTURE_CHARGES,
    capturedCount: 0,
    pendingCaptureChoice: null,
    availableContractOffer: null,
    activeContract: null,
    lastContractResult: null,
    victoryHandled: false,
    nextUid: 100,
  };
}

export function buildWaveSpawnQueue(
  stageId: StageId,
  waveIndex: number,
): SpawnQueueItem[] {
  const stageWaves = STAGES[stageId].waves;
  const waveDef = stageWaves[waveIndex];
  if (!waveDef) return [];
  const queue: SpawnQueueItem[] = [];
  for (const group of waveDef.groups) {
    for (let i = 0; i < group.count; i++) {
      queue.push({ kind: group.kind, delay: i === 0 ? 0.35 : group.interval });
    }
  }
  return queue;
}
