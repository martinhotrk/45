import {
  EVOLVED_BUMBATU_CONFIG,
  EVOLVED_CIPOALHO_CONFIG,
  EVOLVED_LAMPARIM_CONFIG,
  EVOLVED_PACTARIO_CONFIG,
  EVOLVED_POTIRA_CONFIG,
  EVOLVED_ZUNZAL_CONFIG,
} from '../data/powerEvolutionsConfig';
import { applyTargetMarkState } from './batchFourSpecialShadow';
import { castLanternaGuardia, isLamparimV2Active } from './lamparimV2Rules';
import { pushParticleBurst } from '../simulation/particles';
import { pushPowerVfx } from '../simulation/powerVfx';
import type { SimState, SimStepCallbacks } from '../simulation/types';
import type {
  CharacterDef,
  EnemyInstance,
  OwnedUnit,
  PlacedTower,
} from '../../types/game';

export function applyEvolvedOffensiveSpecialOnHit(
  s: SimState,
  sourceTower: PlacedTower | undefined,
  sourceUnit: OwnedUnit | undefined,
  sourceDef: CharacterDef,
  target: EnemyInstance,
  effectiveRange: number,
  _callbacks: SimStepCallbacks,
  applyHitToEnemy: (en: EnemyInstance, dmgScale?: number) => void,
  baseDamage?: number,
): boolean {
  switch (sourceDef.id) {
    case 'cipoalho': {
      applyTargetMarkState(
        target,
        sourceTower?.unitInstanceId,
        EVOLVED_CIPOALHO_CONFIG.markDuration,
        EVOLVED_CIPOALHO_CONFIG.markBonus,
      );
      target.poisonTimer = Math.max(
        target.poisonTimer,
        EVOLVED_CIPOALHO_CONFIG.poisonDuration,
      );
      target.poisonDps = Math.max(
        target.poisonDps,
        EVOLVED_CIPOALHO_CONFIG.poisonDps,
      );
      target.effectivenessNotice = {
        text: 'SEMENTE MARCADORA!',
        timer: 1.25,
        color: '#84cc16',
      };
      pushPowerVfx(s, {
        kind: 'semente_marcadora',
        x: sourceTower?.x ?? target.x,
        y: (sourceTower?.y ?? target.y) + 0.5,
        z: sourceTower?.z ?? target.z,
        targetX: target.x,
        targetY: target.y + 0.45 * target.scale,
        targetZ: target.z,
        targetEnemyId: target.id,
        radius: 0.72,
        intensity: 1,
        color: '#84cc16',
        duration: 0.9,
      });
      return true;
    }

    case 'lamparim': {
      if (isLamparimV2Active(s.activeForms)) {
        castLanternaGuardia(
          s,
          sourceTower,
          sourceUnit,
          sourceDef,
          target,
          baseDamage ?? sourceDef.baseDamage,
          effectiveRange,
        );
        return true;
      }

      const ox = sourceTower?.x ?? target.x;
      const oy = (sourceTower?.y ?? target.y) + 0.48;
      const oz = sourceTower?.z ?? target.z;
      const dx = target.x - ox;
      const dz = target.z - oz;
      const len = Math.hypot(dx, dz);
      const fwdX = len > 0.001 ? dx / len : 0;
      const fwdZ = len > 0.001 ? dz / len : 1;

      for (const en of s.enemies) {
        if (en.fainting || en.hp <= 0) continue;
        const ex = en.x - ox;
        const ez = en.z - oz;
        const dist = Math.hypot(ex, ez);
        if (dist > EVOLVED_LAMPARIM_CONFIG.coneRange) continue;
        const dot =
          dist < 0.05 ? 1 : (ex / dist) * fwdX + (ez / dist) * fwdZ;
        if (dot >= EVOLVED_LAMPARIM_CONFIG.coneCosHalfAngle || en.id === target.id) {
          applyTargetMarkState(
            en,
            sourceTower?.unitInstanceId,
            EVOLVED_LAMPARIM_CONFIG.markDuration,
            EVOLVED_LAMPARIM_CONFIG.markBonus,
          );
          if (en.id !== target.id) {
            applyHitToEnemy(en, EVOLVED_LAMPARIM_CONFIG.coneDamageScale);
          }
        }
      }

      target.effectivenessNotice = {
        text: 'FAROL DE BRASA!',
        timer: 1.25,
        color: '#fbbf24',
      };
      pushPowerVfx(s, {
        kind: 'farol_brasa',
        x: ox,
        y: oy,
        z: oz,
        targetX: ox + fwdX * EVOLVED_LAMPARIM_CONFIG.coneRange,
        targetY: target.y + 0.35,
        targetZ: oz + fwdZ * EVOLVED_LAMPARIM_CONFIG.coneRange,
        radius: EVOLVED_LAMPARIM_CONFIG.coneRange,
        intensity: 1,
        color: '#f97316',
        duration: 0.85,
      });
      return true;
    }

    case 'bumbatu': {
      const ox = sourceTower?.x ?? target.x;
      const oy = (sourceTower?.y ?? target.y) + 0.12;
      const oz = sourceTower?.z ?? target.z;
      for (const en of s.enemies) {
        if (en.fainting || en.hp <= 0) continue;
        const dist = Math.hypot(en.x - ox, en.z - oz);
        if (dist <= EVOLVED_BUMBATU_CONFIG.seismicRadius || en.id === target.id) {
          if (en.id !== target.id) {
            applyHitToEnemy(en, EVOLVED_BUMBATU_CONFIG.seismicDamageScale);
          }
          en.stunTimer = Math.max(
            en.stunTimer ?? 0,
            EVOLVED_BUMBATU_CONFIG.stunDuration,
          );
          en.stunType = 'stun';
        }
      }

      target.effectivenessNotice = {
        text: 'BAQUETA SÍSMICA!',
        timer: 1.25,
        color: '#E8A317',
      };
      pushPowerVfx(s, {
        kind: 'baqueta_sismica',
        x: ox,
        y: oy,
        z: oz,
        radius: EVOLVED_BUMBATU_CONFIG.seismicRadius,
        intensity: 1,
        color: '#E8A317',
        duration: 0.95,
      });
      return true;
    }

    case 'zunzal': {
      const centerX = target.x;
      const centerZ = target.z;
      const extraTargets = s.enemies
        .filter(
          (en) =>
            en.id !== target.id &&
            !en.fainting &&
            en.hp > 0 &&
            Math.hypot(en.x - centerX, en.z - centerZ) <=
              EVOLVED_ZUNZAL_CONFIG.staticRadius,
        )
        .sort(
          (a, b) =>
            Math.hypot(a.x - centerX, a.z - centerZ) -
            Math.hypot(b.x - centerX, b.z - centerZ),
        )
        .slice(0, Math.max(0, EVOLVED_ZUNZAL_CONFIG.maxTargets - 1));

      for (const extra of extraTargets) {
        applyHitToEnemy(extra, EVOLVED_ZUNZAL_CONFIG.arcDamageScale);
      }

      target.effectivenessNotice = {
        text: 'GIRO ELÉTRICO!',
        timer: 1.25,
        color: '#fde047',
      };
      pushPowerVfx(s, {
        kind: 'giro_eletrico',
        x: sourceTower?.x ?? target.x,
        y: (sourceTower?.y ?? target.y) + 0.55,
        z: sourceTower?.z ?? target.z,
        targetX: target.x,
        targetY: target.y + 0.45 * target.scale,
        targetZ: target.z,
        radius: EVOLVED_ZUNZAL_CONFIG.staticRadius,
        intensity: 1 + extraTargets.length,
        color: '#facc15',
        duration: 0.88,
      });
      return true;
    }

    case 'potira': {
      for (const en of s.enemies) {
        if (en.fainting || en.hp <= 0) continue;
        const dist = Math.hypot(en.x - target.x, en.z - target.z);
        if (dist <= EVOLVED_POTIRA_CONFIG.beaconRadius) {
          applyTargetMarkState(
            en,
            sourceTower?.unitInstanceId,
            EVOLVED_POTIRA_CONFIG.markDuration,
            EVOLVED_POTIRA_CONFIG.markBonus,
          );
        }
      }

      s.hazardZones.push({
        id: `hz-${s.nextUid++}`,
        x: target.x,
        y: 0.02,
        z: target.z,
        radius: EVOLVED_POTIRA_CONFIG.beaconRadius,
        duration: EVOLVED_POTIRA_CONFIG.beaconDuration,
        age: 0,
        dps: EVOLVED_POTIRA_CONFIG.beaconDps,
        slowFactor: EVOLVED_POTIRA_CONFIG.beaconSlow,
        kind: 'flare_beacon',
        color: '#B9A5E8',
        sourceCharacterId: sourceDef.id,
        sourceUnitInstanceId: sourceTower?.unitInstanceId,
      });

      target.effectivenessNotice = {
        text: 'SINALIZADOR ATIVO!',
        timer: 1.25,
        color: '#B9A5E8',
      };
      pushPowerVfx(s, {
        kind: 'flecha_sinalizadora',
        x: sourceTower?.x ?? target.x,
        y: (sourceTower?.y ?? target.y) + 0.55,
        z: sourceTower?.z ?? target.z,
        targetX: target.x,
        targetY: target.y + 0.06,
        targetZ: target.z,
        radius: EVOLVED_POTIRA_CONFIG.beaconRadius,
        intensity: 1,
        color: '#B9A5E8',
        duration: 0.92,
      });
      return true;
    }

    case 'pactario': {
      if ((target.shieldHp ?? 0) > 0) {
        target.shieldHp = 0;
        target.shieldFlashTimer = 0.45;
        pushPowerVfx(s, {
          kind: 'escudeco_shatter',
          x: target.x,
          y: target.y + 0.48 * target.scale,
          z: target.z,
          radius: 0.82,
          intensity: 1,
          color: '#f5b935',
          duration: 0.65,
        });
      }

      if (target.abilityPhase === 'windup' || target.abilityPhase === 'commit') {
        target.abilityPhase = 'idle';
        target.abilityWarningTimer = 0;
        target.abilityCooldown = Math.max(
          target.abilityCooldown ?? 0,
          EVOLVED_PACTARIO_CONFIG.interruptedAbilityCooldown,
        );
      }
      if (target.healPhase === 'windup') {
        target.healPhase = 'idle';
        target.healTargetEnemyId = null;
        target.healTimer = 0;
        target.healCooldown = Math.max(
          target.healCooldown ?? 0,
          EVOLVED_PACTARIO_CONFIG.interruptedAbilityCooldown,
        );
      }

      target.armorStripTimer = Math.max(
        target.armorStripTimer ?? 0,
        EVOLVED_PACTARIO_CONFIG.armorStripDuration,
      );
      applyHitToEnemy(target, EVOLVED_PACTARIO_CONFIG.bonusDamageScale);

      target.effectivenessNotice = {
        text: 'SELO DE ANULAÇÃO!',
        timer: 1.3,
        color: '#a855f7',
      };
      pushParticleBurst(s, {
        idPrefix: 'pt-selo-nul',
        x: target.x,
        y: target.y + 0.48 * target.scale,
        z: target.z,
        color: '#a855f7',
        duration: 0.55,
        scale: 1.25,
        kind: 'special',
      });
      pushPowerVfx(s, {
        kind: 'selo_anulacao',
        x: sourceTower?.x ?? target.x,
        y: (sourceTower?.y ?? target.y) + 0.54,
        z: sourceTower?.z ?? target.z,
        targetX: target.x,
        targetY: target.y + 0.48 * target.scale,
        targetZ: target.z,
        targetEnemyId: target.id,
        radius: 0.95,
        intensity: 1,
        color: '#a855f7',
        duration: 0.92,
      });
      return true;
    }

    default:
      return false;
  }
}
