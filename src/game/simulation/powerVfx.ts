import type { PowerVfxInstance } from '../../types/game';
import type { SimState } from './types';

export const MAX_ACTIVE_POWER_VFX = 28;

export function pushPowerVfx(
  s: SimState,
  event: Omit<PowerVfxInstance, 'id' | 'age'>,
): void {
  if (!s.powerVfx) {
    s.powerVfx = [];
  }
  if (s.powerVfx.length >= MAX_ACTIVE_POWER_VFX) {
    s.powerVfx.shift();
  }
  s.powerVfx.push({
    ...event,
    id: `pvfx-${s.nextUid++}`,
    age: 0,
  });
}

export function stepPowerVfx(s: SimState, dt: number): void {
  if (!s.powerVfx || s.powerVfx.length === 0) return;
  const surviving: PowerVfxInstance[] = [];
  for (const fx of s.powerVfx) {
    const nextAge = fx.age + dt;
    if (nextAge < fx.duration) {
      surviving.push({
        ...fx,
        age: nextAge,
      });
    }
  }
  s.powerVfx = surviving;
}
