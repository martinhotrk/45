import {
  PRISM_WIRE_CHAIN_RADIUS,
  PRISM_WIRE_MAX_LINKS,
  TARGET_MARK_BONUS,
  TARGET_MARK_DURATION,
} from './batchFourPowerConstants';
import { pushPowerVfx } from '../simulation/powerVfx';
import type { SimState } from '../simulation/types';
import type {
  EnemyInstance,
  PlacedTower,
  SpecialPowerConfig,
} from '../../types/game';

export function applyTargetMarkState(
  enemy: EnemyInstance,
  sourceUnitId: string | undefined,
  duration = TARGET_MARK_DURATION,
  bonus = TARGET_MARK_BONUS,
): void {
  enemy.targetMarkTimer = Math.max(enemy.targetMarkTimer ?? 0, duration);
  enemy.targetMarkBonus = Math.max(enemy.targetMarkBonus ?? 0, bonus);
  if (sourceUnitId) {
    enemy.targetMarkSourceUnitId = sourceUnitId;
  }
}

export function applyPenumbrimSpecialPower(
  s: SimState,
  sourceTower: PlacedTower | undefined,
  power: SpecialPowerConfig,
  target: EnemyInstance,
  isEvolved: boolean,
  applyHitToEnemy: (en: EnemyInstance, dmgScale?: number) => void,
): boolean {
  if (isEvolved) {
    // Evolução: Fio de Prisma (substitui emboscada de fumaça por corte prismático encadeado)
    applyTargetMarkState(
      target,
      sourceTower?.unitInstanceId,
      power.markDuration ?? TARGET_MARK_DURATION,
      TARGET_MARK_BONUS,
    );
    applyHitToEnemy(target, 0.7);

    const nearby = s.enemies
      .filter(
        (en) =>
          en.id !== target.id &&
          !en.fainting &&
          en.hp > 0 &&
          Math.hypot(en.x - target.x, en.z - target.z) <= PRISM_WIRE_CHAIN_RADIUS,
      )
      .sort(
        (a, b) =>
          Math.hypot(a.x - target.x, a.z - target.z) -
          Math.hypot(b.x - target.x, b.z - target.z),
      )
      .slice(0, PRISM_WIRE_MAX_LINKS);

    let prevX = target.x;
    let prevY = target.y + 0.48 * target.scale;
    let prevZ = target.z;
    for (const chained of nearby) {
      applyTargetMarkState(
        chained,
        sourceTower?.unitInstanceId,
        power.markDuration ?? TARGET_MARK_DURATION,
        TARGET_MARK_BONUS,
      );
      applyHitToEnemy(chained, 1.05);
      chained.effectivenessNotice = {
        text: 'FIO DE PRISMA!',
        timer: 1.1,
        color: '#C7E8FA',
      };
      pushPowerVfx(s, {
        kind: 'prism_wire',
        x: prevX,
        y: prevY,
        z: prevZ,
        targetX: chained.x,
        targetY: chained.y + 0.48 * chained.scale,
        targetZ: chained.z,
        radius: 0.45,
        intensity: 1,
        color: '#C7E8FA',
        duration: 0.65,
      });
      prevX = chained.x;
      prevY = chained.y + 0.48 * chained.scale;
      prevZ = chained.z;
    }

    pushPowerVfx(s, {
      kind: 'prism_wire',
      x: sourceTower?.x ?? target.x,
      y: (sourceTower?.y ?? target.y) + 0.52,
      z: sourceTower?.z ?? target.z,
      targetX: target.x,
      targetY: target.y + 0.48 * target.scale,
      targetZ: target.z,
      radius: 0.55,
      intensity: 1,
      color: '#E8A317',
      duration: 0.65,
    });
    target.effectivenessNotice = {
      text: 'FIO DE PRISMA!',
      timer: 1.25,
      color: '#C7E8FA',
    };
    return true;
  }

  // Base: Marcação de Alvo + Fumaça e Camuflagem + Golpe Crítico
  applyTargetMarkState(
    target,
    sourceTower?.unitInstanceId,
    power.markDuration ?? TARGET_MARK_DURATION,
    TARGET_MARK_BONUS,
  );
  if (sourceTower) {
    sourceTower.camouflageTimer = Math.max(
      sourceTower.camouflageTimer ?? 0,
      power.smokeDuration ?? 3.5,
    );
    pushPowerVfx(s, {
      kind: 'shadow_camouflage',
      x: sourceTower.x,
      y: sourceTower.y + 0.35,
      z: sourceTower.z,
      radius: 1.15,
      intensity: 1,
      color: '#6366f1',
      duration: 0.9,
    });
  }

  const critScale = Math.max(0.85, (power.criticalMultiplier ?? 2.4) - 1);
  applyHitToEnemy(target, critScale);

  target.effectivenessNotice = {
    text: 'CRÍTICO SOMBRIO!',
    timer: 1.3,
    color: '#C7E8FA',
  };
  pushPowerVfx(s, {
    kind: 'target_mark',
    x: target.x,
    y: target.y + 0.85 * target.scale,
    z: target.z,
    radius: 0.62,
    intensity: 1,
    color: '#E8A317',
    duration: 0.85,
  });
  pushPowerVfx(s, {
    kind: 'shadow_crit',
    x: sourceTower?.x ?? target.x,
    y: (sourceTower?.y ?? target.y) + 0.5,
    z: sourceTower?.z ?? target.z,
    targetX: target.x,
    targetY: target.y + 0.48 * target.scale,
    targetZ: target.z,
    radius: 0.9,
    intensity: 1,
    color: '#a855f7',
    duration: 0.58,
  });
  return true;
}
