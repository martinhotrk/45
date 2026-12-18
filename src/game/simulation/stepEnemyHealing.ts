import { STAGES } from '../constants';
import {
  getEnemyAiStageBandConfig,
  SUSSURIO_HEAL_CONFIG,
} from '../data/enemyCombatConfig';
import { isEnemyInRange } from '../rules';
import type { EnemyInstance } from '../../types/game';
import { pushParticleBurst } from './particles';
import type { SimState } from './types';

function clearHealerChannel(enemy: EnemyInstance): void {
  enemy.healPhase = 'idle';
  enemy.healTargetEnemyId = null;
  enemy.healTimer = 0;
}

function isHealTargetEligible(
  healer: EnemyInstance,
  candidate: EnemyInstance,
): boolean {
  if (candidate.id === healer.id) return false;
  if (candidate.fainting || candidate.captured || candidate.hp <= 0) return false;
  if (candidate.kind === 'boss') return false;
  if (candidate.hp >= candidate.maxHp) return false;
  if ((candidate.healStacksInWindow ?? 0) >= SUSSURIO_HEAL_CONFIG.maxStacksPerWindow) {
    return false;
  }
  return isEnemyInRange(
    healer.x,
    healer.z,
    candidate.x,
    candidate.z,
    SUSSURIO_HEAL_CONFIG.range,
  );
}

function selectMostWoundedAlly(
  healer: EnemyInstance,
  enemies: EnemyInstance[],
): EnemyInstance | null {
  let bestTarget: EnemyInstance | null = null;
  let lowestRatio = Infinity;

  for (const candidate of enemies) {
    if (!isHealTargetEligible(healer, candidate)) continue;
    const ratio = candidate.hp / Math.max(1, candidate.maxHp);
    if (ratio < lowestRatio) {
      lowestRatio = ratio;
      bestTarget = candidate;
    }
  }

  return bestTarget;
}

export function stepEnemyHealing(s: SimState, dt: number): void {
  const stageMapIndex = STAGES[s.stageId]?.mapIndex ?? 1;
  const band = getEnemyAiStageBandConfig(stageMapIndex);

  for (const enemy of s.enemies) {
    if ((enemy.healWindowTimer ?? 0) > 0) {
      enemy.healWindowTimer = Math.max(0, (enemy.healWindowTimer ?? 0) - dt);
      if (enemy.healWindowTimer === 0) {
        enemy.healStacksInWindow = 0;
      }
    }
  }

  for (const enemy of s.enemies) {
    if (enemy.kind !== 'healer') continue;

    if (
      enemy.fainting ||
      enemy.captured ||
      enemy.hp <= 0 ||
      (enemy.stunTimer ?? 0) > 0
    ) {
      clearHealerChannel(enemy);
      continue;
    }

    enemy.healCooldown = Math.max(0, (enemy.healCooldown ?? 0) - dt);

    if (enemy.healPhase === 'windup') {
      const target = enemy.healTargetEnemyId
        ? s.enemies.find((e) => e.id === enemy.healTargetEnemyId)
        : undefined;

      const stillValid =
        target &&
        target.id !== enemy.id &&
        !target.fainting &&
        !target.captured &&
        target.hp > 0 &&
        target.hp < target.maxHp &&
        target.kind !== 'boss' &&
        (target.healStacksInWindow ?? 0) < SUSSURIO_HEAL_CONFIG.maxStacksPerWindow &&
        isEnemyInRange(
          enemy.x,
          enemy.z,
          target.x,
          target.z,
          SUSSURIO_HEAL_CONFIG.range * 1.15,
        );

      if (!stillValid || !target) {
        clearHealerChannel(enemy);
        enemy.healCooldown = Math.min(enemy.healCooldown, 0.5);
        continue;
      }

      enemy.healTimer = (enemy.healTimer ?? 0) - dt;
      if (enemy.healTimer <= 0) {
        const healAmount = Math.min(
          SUSSURIO_HEAL_CONFIG.maxHealFlat,
          Math.max(
            SUSSURIO_HEAL_CONFIG.minHealFlat,
            Math.round(target.maxHp * SUSSURIO_HEAL_CONFIG.healRatio),
          ),
        );
        const applied = Math.min(target.maxHp - target.hp, healAmount);
        target.hp = Math.min(target.maxHp, target.hp + healAmount);
        target.healStacksInWindow = (target.healStacksInWindow ?? 0) + 1;
        target.healWindowTimer =
          SUSSURIO_HEAL_CONFIG.targetAntiStackWindowSeconds;

        if (applied > 0) {
          target.effectivenessNotice = {
            text: `+${applied} HP`,
            timer: 0.9,
            color: '#34d399',
          };
          pushParticleBurst(s, {
            idPrefix: 'pt-heal',
            x: target.x,
            y: target.y + 0.55,
            z: target.z,
            color: '#34d399',
            duration: 0.45,
            scale: 1.05,
            kind: 'heal',
          });
        }

        clearHealerChannel(enemy);
        enemy.healCooldown = Number(
          (SUSSURIO_HEAL_CONFIG.cooldownSeconds * band.healCooldownMult).toFixed(
            2,
          ),
        );
      }
      continue;
    }

    if (enemy.healCooldown <= 0) {
      const target = selectMostWoundedAlly(enemy, s.enemies);
      if (target) {
        enemy.healPhase = 'windup';
        enemy.healTargetEnemyId = target.id;
        enemy.healTimer = SUSSURIO_HEAL_CONFIG.windupDuration;
      }
    }
  }
}
