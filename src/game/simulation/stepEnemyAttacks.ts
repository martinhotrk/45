import { STAGES } from '../constants';
import {
  ENEMY_ATTACK_PROFILES,
  getEnemyAiStageBandConfig,
  MAX_COMMON_ATTACKERS_PER_TOWER,
  RASTREIRO_TARGET_CONFIG,
} from '../data/enemyCombatConfig';
import {
  applyDamageToGuardian,
  getEnemyAttackDamage,
  isEnemyInRange,
  tickGuardianTimers,
  tryTriggerCamouflageEvade,
  tryTriggerElasticReflex,
  tryTriggerEvolutionDeflect,
} from '../rules';
import type {
  EnemyInstance,
  EnemyProjectileInstance,
  PlacedTower,
} from '../../types/game';
import { pushParticleBurst } from './particles';
import type { SimState, SimStepCallbacks } from './types';

function clearEnemyAttackState(enemy: EnemyInstance): void {
  enemy.attackPhase = 'moving';
  enemy.attackTargetSlotId = null;
  enemy.attackTargetUnitId = null;
  enemy.attackTimer = 0;
  enemy.attackAoeX = undefined;
  enemy.attackAoeZ = undefined;
  enemy.attackAoeRadius = undefined;
}

export function countCommonAttackersOnSlot(
  enemies: EnemyInstance[],
  slotId: string,
  excludeEnemyId?: string,
): number {
  let count = 0;
  for (const e of enemies) {
    if (e.id === excludeEnemyId || e.fainting || e.hp <= 0) continue;
    const profile = ENEMY_ATTACK_PROFILES[e.kind];
    if (!profile.countsTowardCommonCap) continue;
    if (
      e.attackTargetSlotId === slotId &&
      (e.attackPhase === 'windup' || e.attackPhase === 'commit')
    ) {
      count += 1;
    }
  }
  return count;
}

function isValidEnemyAttackCandidate(
  enemy: EnemyInstance,
  tower: PlacedTower,
  enemies: EnemyInstance[],
  range: number,
  countsTowardCommonCap: boolean,
): boolean {
  if (tower.incapacitated || tower.hp <= 0) return false;
  if ((tower.camouflageTimer ?? 0) > 0) return false;
  if (!isEnemyInRange(enemy.x, enemy.z, tower.x, tower.z, range)) {
    return false;
  }
  if (
    countsTowardCommonCap &&
    countCommonAttackersOnSlot(enemies, tower.slotId, enemy.id) >=
      MAX_COMMON_ATTACKERS_PER_TOWER
  ) {
    return false;
  }
  return true;
}

function selectAttackTargetForEnemy(
  enemy: EnemyInstance,
  towers: PlacedTower[],
  enemies: EnemyInstance[],
): PlacedTower | null {
  const profile = ENEMY_ATTACK_PROFILES[enemy.kind];

  if (enemy.tauntedByUnitId && (enemy.tauntTimer ?? 0) > 0) {
    const tauntedTower = towers.find(
      (t) => t.unitInstanceId === enemy.tauntedByUnitId,
    );
    if (
      tauntedTower &&
      isValidEnemyAttackCandidate(
        enemy,
        tauntedTower,
        enemies,
        profile.range,
        profile.countsTowardCommonCap,
      )
    ) {
      return tauntedTower;
    }
  }

  const preferFarthest = enemy.kind === 'rastreiro';
  let bestTower: PlacedTower | null = null;
  let bestDistSq = preferFarthest ? -Infinity : Infinity;

  for (const tower of towers) {
    if ((tower.camouflageTimer ?? 0) > 0) continue;
    if (
      !isValidEnemyAttackCandidate(
        enemy,
        tower,
        enemies,
        profile.range,
        profile.countsTowardCommonCap,
      )
    ) {
      continue;
    }
    const dx = tower.x - enemy.x;
    const dz = tower.z - enemy.z;
    const distSq = dx * dx + dz * dz;
    if (preferFarthest ? distSq > bestDistSq : distSq < bestDistSq) {
      bestDistSq = distSq;
      bestTower = tower;
    }
  }

  return bestTower;
}

export function stepEnemyAttacksAndProjectiles(
  s: SimState,
  dt: number,
  callbacks: SimStepCallbacks,
): void {
  tickGuardianTimers(s, dt);

  for (const tower of s.placedTowers) {
    if (tower.hitFlashTimer && tower.hitFlashTimer > 0) {
      tower.hitFlashTimer = Math.max(0, tower.hitFlashTimer - dt);
    }
    if (tower.evadeFlashTimer && tower.evadeFlashTimer > 0) {
      tower.evadeFlashTimer = Math.max(0, tower.evadeFlashTimer - dt);
    }
  }

  // Avança projéteis inimigos (Assovio / wisp): ataque já lançado não é cancelado ao recolher
  const survivingEnemyProjectiles: EnemyProjectileInstance[] = [];
  for (const proj of s.enemyProjectiles) {
    const liveTower = s.placedTowers.find(
      (t) => t.unitInstanceId === proj.targetUnitInstanceId,
    );
    if (liveTower && !liveTower.incapacitated) {
      proj.targetX = liveTower.x;
      proj.targetY = liveTower.y + 0.48;
      proj.targetZ = liveTower.z;
    }

    const dx = proj.targetX - proj.x;
    const dy = proj.targetY - proj.y;
    const dz = proj.targetZ - proj.z;
    const dist = Math.hypot(dx, dy, dz);
    const step = proj.speed * dt;

    if (dist <= step + 0.18) {
      const evaded =
        tryTriggerCamouflageEvade(s, proj.targetUnitInstanceId) ||
        tryTriggerEvolutionDeflect(s, proj.targetUnitInstanceId, true) ||
        tryTriggerElasticReflex(s, proj.targetUnitInstanceId, callbacks);
      if (!evaded) {
        applyDamageToGuardian(
          s,
          proj.targetUnitInstanceId,
          proj.damage,
          callbacks,
          { isDirectHit: true },
        );
        pushParticleBurst(s, {
          idPrefix: 'pt-ep-hit',
          x: proj.targetX,
          y: proj.targetY,
          z: proj.targetZ,
          color: proj.color,
          duration: 0.3,
          scale: 0.85,
          kind: 'hit',
        });
      }
    } else {
      proj.x += (dx / dist) * step;
      proj.y += (dy / dist) * step;
      proj.z += (dz / dist) * step;
      survivingEnemyProjectiles.push(proj);
    }
  }
  s.enemyProjectiles = survivingEnemyProjectiles;

  const waveNumber = s.waveIndex + 1;
  const stageMapIndex = STAGES[s.stageId]?.mapIndex ?? 1;
  const band = getEnemyAiStageBandConfig(stageMapIndex);

  for (const enemy of s.enemies) {
    if (enemy.fainting || enemy.captured || enemy.hp <= 0) {
      enemy.tauntedByUnitId = null;
      enemy.tauntTimer = 0;
      if (enemy.attackPhase && enemy.attackPhase !== 'moving') {
        clearEnemyAttackState(enemy);
      }
      continue;
    }

    if ((enemy.tauntTimer ?? 0) > 0) {
      enemy.tauntTimer = Math.max(0, (enemy.tauntTimer ?? 0) - dt);
      const tauntedLive = enemy.tauntedByUnitId
        ? s.placedTowers.find(
            (t) =>
              t.unitInstanceId === enemy.tauntedByUnitId &&
              !t.incapacitated &&
              t.hp > 0,
          )
        : undefined;
      if (enemy.tauntTimer === 0 || !tauntedLive) {
        enemy.tauntedByUnitId = null;
        enemy.tauntTimer = 0;
      }
    }

    enemy.attackCooldown = Math.max(0, (enemy.attackCooldown ?? 0) - dt);

    const isStunned = (enemy.stunTimer ?? 0) > 0;
    if (isStunned) {
      if (enemy.attackPhase === 'windup') {
        clearEnemyAttackState(enemy);
      }
      continue;
    }

    const profile = ENEMY_ATTACK_PROFILES[enemy.kind];
    if (profile.attackMode === 'support_only') {
      continue;
    }
    const phase = enemy.attackPhase ?? 'moving';

    if (phase === 'windup') {
      if (profile.attackMode === 'boss_aoe') {
        const aoeX = enemy.attackAoeX ?? enemy.x;
        const aoeZ = enemy.attackAoeZ ?? enemy.z;
        const aoeRadius = enemy.attackAoeRadius ?? profile.aoeRadius ?? 1.75;
        const hasValidTargetInZone = s.placedTowers.some(
          (t) =>
            !t.incapacitated &&
            t.hp > 0 &&
            (t.camouflageTimer ?? 0) <= 0 &&
            isEnemyInRange(aoeX, aoeZ, t.x, t.z, aoeRadius),
        );
        if (!hasValidTargetInZone) {
          clearEnemyAttackState(enemy);
          enemy.attackCooldown = band.attackCancelRecoverySeconds;
          continue;
        }
        enemy.attackYaw = Math.atan2(aoeX - enemy.x, aoeZ - enemy.z);
        enemy.attackTimer = (enemy.attackTimer ?? 0) - dt;
        if (enemy.attackTimer <= 0) {
          enemy.attackPhase = 'commit';
          enemy.attackTimer = profile.commitDuration;
        }
        continue;
      }

      const targetTower = s.placedTowers.find(
        (t) => t.slotId === enemy.attackTargetSlotId,
      );
      if (
        !targetTower ||
        targetTower.incapacitated ||
        targetTower.hp <= 0 ||
        (targetTower.camouflageTimer ?? 0) > 0 ||
        !isEnemyInRange(
          enemy.x,
          enemy.z,
          targetTower.x,
          targetTower.z,
          profile.range,
        )
      ) {
        clearEnemyAttackState(enemy);
        enemy.attackCooldown = Math.max(
          enemy.attackCooldown ?? 0,
          band.attackCancelRecoverySeconds,
        );
        continue;
      }

      enemy.attackYaw = Math.atan2(
        targetTower.x - enemy.x,
        targetTower.z - enemy.z,
      );
      enemy.attackTimer = (enemy.attackTimer ?? 0) - dt;
      if (enemy.attackTimer <= 0) {
        enemy.attackPhase = 'commit';
        enemy.attackTimer = profile.commitDuration;
      }
      continue;
    }

    if (phase === 'commit') {
      enemy.attackTimer = (enemy.attackTimer ?? 0) - dt;
      if (enemy.attackTimer <= 0) {
        const dmg = getEnemyAttackDamage(enemy.kind, waveNumber, s.stageId);

        if (profile.attackMode === 'boss_aoe') {
          const aoeX = enemy.attackAoeX ?? enemy.x;
          const aoeZ = enemy.attackAoeZ ?? enemy.z;
          const aoeRadius = enemy.attackAoeRadius ?? profile.aoeRadius ?? 1.75;
          for (const tower of s.placedTowers) {
            if (tower.incapacitated || tower.hp <= 0) continue;
            if ((tower.camouflageTimer ?? 0) > 0) continue;
            if (isEnemyInRange(aoeX, aoeZ, tower.x, tower.z, aoeRadius)) {
              applyDamageToGuardian(s, tower.unitInstanceId, dmg, callbacks, {
                isDirectHit: true,
              });
            }
          }
          pushParticleBurst(s, {
            idPrefix: 'pt-boss-slam',
            x: aoeX,
            y: enemy.y + 0.35,
            z: aoeZ,
            color: '#ef4444',
            duration: 0.55,
            scale: 1.75,
            kind: 'boss',
          });
        } else if (profile.attackMode === 'ranged' && enemy.attackTargetUnitId) {
          const liveTower = s.placedTowers.find(
            (t) => t.unitInstanceId === enemy.attackTargetUnitId,
          );
          const targetX = liveTower?.x ?? enemy.x + Math.sin(enemy.yaw) * 1.4;
          const targetY = (liveTower?.y ?? enemy.y) + 0.48;
          const targetZ = liveTower?.z ?? enemy.z + Math.cos(enemy.yaw) * 1.4;
          s.enemyProjectiles.push({
            id: `eprj-${s.nextUid++}`,
            fromX: enemy.x,
            fromY: enemy.y + 0.55,
            fromZ: enemy.z,
            x: enemy.x,
            y: enemy.y + 0.55,
            z: enemy.z,
            targetUnitInstanceId: enemy.attackTargetUnitId,
            targetX,
            targetY,
            targetZ,
            speed: profile.projectileSpeed ?? 7.5,
            damage: dmg,
            color:
              enemy.kind === 'rastreiro'
                ? RASTREIRO_TARGET_CONFIG.projectileColor
                : '#818cf8',
            sourceEnemyKind: enemy.kind,
          });
        } else if (enemy.attackTargetUnitId) {
          const evaded =
            tryTriggerCamouflageEvade(s, enemy.attackTargetUnitId) ||
            tryTriggerEvolutionDeflect(s, enemy.attackTargetUnitId, false) ||
            tryTriggerElasticReflex(s, enemy.attackTargetUnitId, callbacks);
          if (!evaded) {
            applyDamageToGuardian(
              s,
              enemy.attackTargetUnitId,
              dmg,
              callbacks,
              { isDirectHit: true },
            );
            const hitTower = s.placedTowers.find(
              (t) => t.unitInstanceId === enemy.attackTargetUnitId,
            );
            if (hitTower) {
              pushParticleBurst(s, {
                idPrefix: 'pt-en-hit',
                x: hitTower.x,
                y: hitTower.y + 0.48,
                z: hitTower.z,
                color: enemy.primaryColor,
                duration: 0.32,
                scale: 0.9,
                kind: 'hit',
              });
            }
          }
        }

        clearEnemyAttackState(enemy);
        enemy.attackCooldown = Number(
          (profile.attackInterval * band.attackCooldownMult).toFixed(2),
        );
      }
      continue;
    }

    // phase === 'moving'
    if (enemy.abilityPhase === 'windup') {
      continue;
    }
    if (enemy.attackCooldown <= 0 && s.placedTowers.length > 0) {
      const target = selectAttackTargetForEnemy(enemy, s.placedTowers, s.enemies);
      if (target) {
        enemy.attackPhase = 'windup';
        enemy.attackTargetSlotId = target.slotId;
        enemy.attackTargetUnitId = target.unitInstanceId;
        enemy.attackTimer = profile.windupDuration;
        enemy.attackYaw = Math.atan2(target.x - enemy.x, target.z - enemy.z);
        if (profile.attackMode === 'boss_aoe') {
          enemy.attackAoeX = target.x;
          enemy.attackAoeZ = target.z;
          enemy.attackAoeRadius = profile.aoeRadius ?? 1.75;
          callbacks.onBossTelegraph?.(enemy.name);
        }
      }
    }
  }
}
