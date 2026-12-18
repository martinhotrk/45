import { STAGES } from '../constants';
import {
  BERRANTEIRO_ABILITY_CONFIG,
  getEnemyAiStageBandConfig,
  QUEBRA_SELO_ABILITY_CONFIG,
} from '../data/enemyCombatConfig';
import { isEnemyInRange } from '../rules';
import type { EnemyInstance } from '../../types/game';
import { pushPowerVfx } from './powerVfx';
import type { SimState } from './types';

function clearAbilityWindup(enemy: EnemyInstance): void {
  enemy.abilityPhase = 'idle';
  enemy.abilityWarningTimer = 0;
}

function hasLivingGuardianInRadius(
  s: SimState,
  x: number,
  z: number,
  radius: number,
): boolean {
  for (const tower of s.placedTowers) {
    if (tower.incapacitated || tower.hp <= 0) continue;
    if ((tower.camouflageTimer ?? 0) > 0) continue;
    if (isEnemyInRange(x, z, tower.x, tower.z, radius)) {
      return true;
    }
  }
  return false;
}

function detonateBerranteiroPulse(s: SimState, enemy: EnemyInstance): void {
  const radius = BERRANTEIRO_ABILITY_CONFIG.radius;
  pushPowerVfx(s, {
    kind: 'berranteiro_pulse',
    x: enemy.x,
    y: enemy.y + 0.12,
    z: enemy.z,
    radius,
    intensity: 1,
    color: '#d9a441',
    duration: 0.72,
  });

  for (const tower of s.placedTowers) {
    if (tower.incapacitated || tower.hp <= 0) continue;
    if ((tower.camouflageTimer ?? 0) > 0) continue;
    if (!isEnemyInRange(enemy.x, enemy.z, tower.x, tower.z, radius)) continue;
    // Não acumula nem estende uma redução de cadência já ativa
    if ((tower.cadenceDebuffTimer ?? 0) > 0) continue;

    tower.cadenceDebuffTimer = BERRANTEIRO_ABILITY_CONFIG.debuffDuration;
    tower.cadenceDebuffAmount = BERRANTEIRO_ABILITY_CONFIG.cadenceReduction;
  }
}

function detonateQuebraSeloPulse(s: SimState, enemy: EnemyInstance): void {
  const radius = QUEBRA_SELO_ABILITY_CONFIG.radius;
  pushPowerVfx(s, {
    kind: 'quebra_selo_pulse',
    x: enemy.x,
    y: enemy.y + 0.14,
    z: enemy.z,
    radius,
    intensity: 1,
    color: '#a855f7',
    duration: 0.78,
  });

  for (const tower of s.placedTowers) {
    if (tower.incapacitated || tower.hp <= 0) continue;
    if ((tower.camouflageTimer ?? 0) > 0) continue;
    if (!isEnemyInRange(enemy.x, enemy.z, tower.x, tower.z, radius)) continue;

    tower.auraInterferenceAmount =
      QUEBRA_SELO_ABILITY_CONFIG.auraEffectivenessReduction;
    tower.auraInterferenceTimer = Math.max(
      tower.auraInterferenceTimer ?? 0,
      QUEBRA_SELO_ABILITY_CONFIG.interferenceDuration,
    );
  }
}

export function stepEnemyAbilities(s: SimState, dt: number): void {
  const stageMapIndex = STAGES[s.stageId]?.mapIndex ?? 1;
  const band = getEnemyAiStageBandConfig(stageMapIndex);

  for (const enemy of s.enemies) {
    if (enemy.kind !== 'berranteiro' && enemy.kind !== 'quebra_selo') continue;

    if (
      enemy.fainting ||
      enemy.captured ||
      enemy.hp <= 0 ||
      (enemy.stunTimer ?? 0) > 0
    ) {
      clearAbilityWindup(enemy);
      continue;
    }

    const cfg =
      enemy.kind === 'berranteiro'
        ? BERRANTEIRO_ABILITY_CONFIG
        : QUEBRA_SELO_ABILITY_CONFIG;

    if (enemy.abilityPhase === 'windup') {
      const stillHasTarget = hasLivingGuardianInRadius(
        s,
        enemy.x,
        enemy.z,
        cfg.radius * band.abilityRevalidateTolerance,
      );
      if (!stillHasTarget) {
        clearAbilityWindup(enemy);
        enemy.abilityCooldown = Math.max(
          enemy.abilityCooldown ?? 0,
          band.abilityCancelRecoverySeconds,
        );
        continue;
      }

      enemy.abilityWarningTimer = Math.max(
        0,
        (enemy.abilityWarningTimer ?? 0) - dt,
      );
      if (enemy.abilityWarningTimer <= 0) {
        if (enemy.kind === 'berranteiro') {
          detonateBerranteiroPulse(s, enemy);
        } else {
          detonateQuebraSeloPulse(s, enemy);
        }
        enemy.abilityCooldown = Number(
          (cfg.cooldownSeconds * band.abilityCooldownMult).toFixed(2),
        );
        clearAbilityWindup(enemy);
      }
      continue;
    }

    enemy.abilityCooldown = Math.max(0, (enemy.abilityCooldown ?? 0) - dt);
    if (enemy.abilityCooldown > 0) continue;

    // Aguarda eventual ataque básico em andamento para evitar ações concorrentes
    if (enemy.attackPhase === 'windup' || enemy.attackPhase === 'commit') {
      continue;
    }

    if (hasLivingGuardianInRadius(s, enemy.x, enemy.z, cfg.radius)) {
      enemy.abilityPhase = 'windup';
      enemy.abilityWarningTimer = cfg.windupDuration;
    }
  }
}
