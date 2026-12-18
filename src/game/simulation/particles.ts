import type { ParticleBurst } from '../../types/game';
import type { SimState } from './types';

export const MAX_ACTIVE_PARTICLES = 48;

const PRIORITY_KINDS: ReadonlySet<ParticleBurst['kind']> = new Set([
  'evolve',
  'capture',
  'boss',
  'victory',
]);

export function pushParticleBurst(
  s: SimState,
  burst: Omit<ParticleBurst, 'id' | 'age'> & { idPrefix?: string },
): void {
  const { idPrefix = 'pt', ...rest } = burst;
  if (s.particles.length >= MAX_ACTIVE_PARTICLES) {
    const dropIdx = s.particles.findIndex((p) => !PRIORITY_KINDS.has(p.kind));
    if (dropIdx >= 0) {
      s.particles.splice(dropIdx, 1);
    } else if (!PRIORITY_KINDS.has(rest.kind)) {
      return;
    } else {
      s.particles.shift();
    }
  }

  s.particles.push({
    ...rest,
    id: `${idPrefix}-${s.nextUid++}`,
    age: 0,
  });
}
