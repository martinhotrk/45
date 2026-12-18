export type { SimState, SimStepCallbacks, SpawnQueueItem } from './simulation/types';
export {
  buildWaveSpawnQueue,
  createInitialOwnedUnits,
  createInitialSimState,
  createInitialTeamIds,
} from './simulation/initState';
import { stepTowersAndProjectiles } from './simulation/stepCombat';
import { stepEnemiesAndParticles, stepWaveSpawn } from './simulation/stepEnemies';
import { stepEnemyAttacksAndProjectiles } from './simulation/stepEnemyAttacks';
import { stepEnemyAbilities } from './simulation/stepEnemyAbilities';
import { stepEnemyHealing } from './simulation/stepEnemyHealing';
import type { SimState, SimStepCallbacks } from './simulation/types';

export function stepSimulation(
  s: SimState,
  dt: number,
  callbacks: SimStepCallbacks = {},
): { waveCompleted: boolean; victory: boolean; gameOver: boolean } {
  stepWaveSpawn(s, dt, callbacks);
  stepTowersAndProjectiles(s, dt, callbacks);
  stepEnemyAttacksAndProjectiles(s, dt, callbacks);
  stepEnemyHealing(s, dt);
  stepEnemyAbilities(s, dt);
  return stepEnemiesAndParticles(s, dt, callbacks);
}
