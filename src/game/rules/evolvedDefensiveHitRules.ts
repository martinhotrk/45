import {
  EVOLVED_BIRUTIM_CONFIG,
  EVOLVED_COFRELO_CONFIG,
  EVOLVED_CONCHELO_CONFIG,
  EVOLVED_NEVOAR_CONFIG,
} from '../data/powerEvolutionsConfig';
import { getEffectiveSlowForEnemy } from './combatRules';
import { getOrInitGuardianHealth } from './guardianCombatRules';
import { pushPowerVfx } from '../simulation/powerVfx';
import type { SimState } from '../simulation/types';
import type {
  CharacterDef,
  EnemyInstance,
  OwnedUnit,
  PlacedTower,
} from '../../types/game';

export function applyEvolvedDefensiveSpecialOnHit(
  s: SimState,
  sourceTower: PlacedTower | undefined,
  sourceUnit: OwnedUnit | undefined,
  sourceDef: CharacterDef,
  target: EnemyInstance,
  effectiveRange: number,
  applyHitToEnemy: (en: EnemyInstance, dmgScale?: number) => void,
): boolean {
  switch (sourceDef.id) {
    case 'cofrelo': {
      if (sourceTower && !sourceTower.incapacitated && sourceTower.hp > 0) {
        const rec = getOrInitGuardianHealth(
          s,
          sourceTower.unitInstanceId,
          sourceTower.characterId,
          sourceUnit?.starLevel ?? 1,
        );
        const gain = Math.max(
          16,
          Math.round(rec.maxHp * EVOLVED_COFRELO_CONFIG.shieldGainRatio),
        );
        const cap = Math.max(
          rec.maxShield ?? 0,
          Math.round(rec.maxHp * EVOLVED_COFRELO_CONFIG.maxShieldRatio),
        );
        rec.maxShield = cap;
        rec.shield = Math.min(cap, (rec.shield ?? 0) + gain);
        sourceTower.shield = rec.shield;
        sourceTower.maxShield = rec.maxShield;
        sourceTower.hatchShieldTimer = EVOLVED_COFRELO_CONFIG.shieldDuration;
        sourceTower.hatchBlocksRemaining = EVOLVED_COFRELO_CONFIG.blockCharges;

        pushPowerVfx(s, {
          kind: 'escotilha_blindada',
          x: sourceTower.x,
          y: sourceTower.y + 0.48,
          z: sourceTower.z,
          targetX: target.x,
          targetY: target.y + 0.4,
          targetZ: target.z,
          targetSlotId: sourceTower.slotId,
          radius: 0.95,
          intensity: 1,
          color: '#cbd5e1',
          duration: 0.95,
        });
      }
      target.effectivenessNotice = {
        text: 'ESCOTILHA BLINDADA!',
        timer: 1.15,
        color: '#E8A317',
      };
      return true;
    }

    case 'conchelo': {
      const ox = sourceTower?.x ?? target.x;
      const oy = (sourceTower?.y ?? target.y) + 0.45;
      const oz = sourceTower?.z ?? target.z;
      if (sourceTower && !sourceTower.incapacitated && sourceTower.hp > 0) {
        sourceTower.sonicShellTimer = EVOLVED_CONCHELO_CONFIG.shellDuration;
        sourceTower.sonicBlocksRemaining =
          EVOLVED_CONCHELO_CONFIG.rangedDeflectCharges;
      }

      for (const en of s.enemies) {
        if (en.fainting || en.hp <= 0) continue;
        const dist = Math.hypot(en.x - ox, en.z - oz);
        if (dist <= EVOLVED_CONCHELO_CONFIG.pulseRadius || en.id === target.id) {
          if (en.id !== target.id) {
            applyHitToEnemy(en, EVOLVED_CONCHELO_CONFIG.pulseDamageScale);
          }
          const effectiveSlow = getEffectiveSlowForEnemy(
            en,
            EVOLVED_CONCHELO_CONFIG.pulseSlowFactor,
          );
          en.slowTimer = Math.max(
            en.slowTimer,
            EVOLVED_CONCHELO_CONFIG.pulseSlowDuration,
          );
          en.slowFactor = Math.max(en.slowFactor, effectiveSlow);
        }
      }

      target.effectivenessNotice = {
        text: 'CASCO RESSONANTE!',
        timer: 1.25,
        color: '#67e8f9',
      };
      pushPowerVfx(s, {
        kind: 'casco_ressonante',
        x: ox,
        y: oy,
        z: oz,
        targetX: target.x,
        targetY: target.y + 0.4,
        targetZ: target.z,
        targetSlotId: sourceTower?.slotId,
        radius: EVOLVED_CONCHELO_CONFIG.pulseRadius,
        intensity: 1,
        color: '#38bdf8',
        duration: 0.92,
      });
      return true;
    }

    case 'birutim': {
      if (sourceTower && !sourceTower.incapacitated && sourceTower.hp > 0) {
        sourceTower.breezeDeflectTimer = EVOLVED_BIRUTIM_CONFIG.breezeDuration;
        sourceTower.breezeBlocksRemaining =
          EVOLVED_BIRUTIM_CONFIG.deflectCharges;

        let nearestAlly: PlacedTower | null = null;
        let bestScore = Infinity;
        for (const ally of s.placedTowers) {
          if (
            ally.slotId === sourceTower.slotId ||
            ally.incapacitated ||
            ally.hp <= 0
          ) {
            continue;
          }
          const dist = Math.hypot(ally.x - sourceTower.x, ally.z - sourceTower.z);
          if (dist <= effectiveRange) {
            const penalty = (ally.breezeBlocksRemaining ?? 0) > 0 ? 10 : 0;
            if (dist + penalty < bestScore) {
              bestScore = dist + penalty;
              nearestAlly = ally;
            }
          }
        }

        if (nearestAlly) {
          nearestAlly.breezeDeflectTimer = EVOLVED_BIRUTIM_CONFIG.breezeDuration;
          nearestAlly.breezeBlocksRemaining =
            EVOLVED_BIRUTIM_CONFIG.deflectCharges;
        }

        const recipient = nearestAlly ?? sourceTower;
        pushPowerVfx(s, {
          kind: 'brisa_desvio',
          x: sourceTower.x,
          y: sourceTower.y + 0.52,
          z: sourceTower.z,
          targetX: recipient.x,
          targetY: recipient.y + 0.52,
          targetZ: recipient.z,
          targetSlotId: recipient.slotId,
          radius: 0.85,
          intensity: 1,
          color: '#34d399',
          duration: 0.9,
        });
      }
      target.effectivenessNotice = {
        text: 'BRISA DE DESVIO!',
        timer: 1.2,
        color: '#34d399',
      };
      return true;
    }

    case 'nevoar': {
      if (sourceTower && !sourceTower.incapacitated && sourceTower.hp > 0) {
        let nearestAlly: PlacedTower | null = null;
        let bestDist = Infinity;
        for (const ally of s.placedTowers) {
          if (
            ally.slotId === sourceTower.slotId ||
            ally.incapacitated ||
            ally.hp <= 0
          ) {
            continue;
          }
          const dist = Math.hypot(ally.x - sourceTower.x, ally.z - sourceTower.z);
          if (dist <= effectiveRange && dist < bestDist) {
            bestDist = dist;
            nearestAlly = ally;
          }
        }
        const recipient = nearestAlly ?? sourceTower;
        recipient.dewMistTimer = EVOLVED_NEVOAR_CONFIG.mistDuration;
        recipient.dewBlocksRemaining = EVOLVED_NEVOAR_CONFIG.deflectCharges;

        pushPowerVfx(s, {
          kind: 'nuvem_orvalho',
          x: sourceTower.x,
          y: sourceTower.y + 0.52,
          z: sourceTower.z,
          targetX: recipient.x,
          targetY: recipient.y + 0.45,
          targetZ: recipient.z,
          targetSlotId: recipient.slotId,
          radius: 0.92,
          intensity: 1,
          color: '#bae6fd',
          duration: 0.95,
        });
      }
      target.effectivenessNotice = {
        text: 'NUVEM DE ORVALHO!',
        timer: 1.2,
        color: '#93c5fd',
      };
      return true;
    }

    default:
      return false;
  }
}
