import { samplePathPosition } from './placementRules';
import {
  FOCUS_STACK_BONUS,
  FOCUS_STACK_MAX,
  tryApplyRootToEnemy,
} from './combatRules';
import type {
  CharacterDef,
  EnemyInstance,
  OwnedUnit,
  PlacedTower,
  StageId,
} from '../../types/game';
import { applyBatchFourSpecialPower } from './batchFourPowerRules';
import { applyEvolvedSpecialPowerOnHit } from './evolvedPowerRules';
import { castRastroDeBrasa, isLamparimV2Active } from './lamparimV2Rules';
import { pushParticleBurst } from '../simulation/particles';
import { pushPowerVfx } from '../simulation/powerVfx';
import type { SimState, SimStepCallbacks } from '../simulation/types';

const DEFAULT_REDE_RADIUS = 1.6;
const DEFAULT_REDE_DURATION = 4.5;
const DEFAULT_REDE_DPS = 18;
const DEFAULT_REDE_SLOW = 0.45;
const DEFAULT_REDE_ROOT_DURATION = 1.35;

const DEFAULT_MARK_DURATION = 5.0;
const DEFAULT_SPARK_RADIUS = 1.85;
const DEFAULT_SPARK_DAMAGE_RATIO = 0.65;

const DEFAULT_KNOCKBACK_AMOUNT = 0.06;
const DEFAULT_KNOCKBACK_RADIUS = 1.25;
const DEFAULT_KNOCKBACK_NEIGHBOR_MULT = 0.65;

const DEFAULT_VENTO_SPEED_BUFF = 0.35;
const DEFAULT_VENTO_DURATION = 4.5;

const DEFAULT_VEU_RADIUS = 1.75;
const DEFAULT_VEU_DURATION = 4.5;
const DEFAULT_VEU_DPS = 10;
const DEFAULT_VEU_SLOW = 0.35;
const DEFAULT_VEU_AMP = 0.28;
const VEU_TICK_REFRESH = 0.25;

export function computeFocusDamageMultiplier(stacks: number): number {
  return (
    1 + Math.min(FOCUS_STACK_MAX, Math.max(0, stacks)) * FOCUS_STACK_BONUS
  );
}

export function applySpecialPowerOnHit(
  s: SimState,
  sourceTower: PlacedTower | undefined,
  sourceDef: CharacterDef,
  target: EnemyInstance,
  baseDamage: number,
  callbacks: SimStepCallbacks,
  applyHitToEnemy: (en: EnemyInstance, dmgScale?: number) => void,
  sourceUnit?: OwnedUnit,
  effectiveRange?: number,
): void {
  if (
    applyBatchFourSpecialPower(
      s,
      sourceTower,
      sourceUnit,
      sourceDef,
      target,
      baseDamage,
      effectiveRange ?? sourceDef.range,
      callbacks,
      applyHitToEnemy,
    )
  ) {
    return;
  }

  if (
    applyEvolvedSpecialPowerOnHit(
      s,
      sourceTower,
      sourceUnit,
      sourceDef,
      target,
      effectiveRange ?? sourceDef.range,
      callbacks,
      applyHitToEnemy,
      baseDamage,
    )
  ) {
    return;
  }

  const power = sourceDef.specialPower;
  if (!power) return;

  const stageId: StageId = s.stageId;

  switch (power.kind) {
    case 'rede_viva': {
      const radius = power.hazardRadius ?? DEFAULT_REDE_RADIUS;
      const duration = power.hazardDuration ?? DEFAULT_REDE_DURATION;
      const dps = power.hazardDps ?? DEFAULT_REDE_DPS;
      const slow = power.hazardSlow ?? DEFAULT_REDE_SLOW;
      const rootDuration = power.stunDuration ?? DEFAULT_REDE_ROOT_DURATION;
      const rootedEnemyIds: string[] = [];

      // Enraíza uma única vez cada inimigo elegível que já esteja dentro da área inicial
      for (const en of s.enemies) {
        if (en.fainting || en.hp <= 0) continue;
        const dist = Math.hypot(en.x - target.x, en.z - target.z);
        if (dist <= radius) {
          rootedEnemyIds.push(en.id);
          const rootResult = tryApplyRootToEnemy(en, rootDuration);
          if (rootResult.applied) {
            if (en.kind === 'desatador') {
              en.ccEscapeFlashTimer = 0.65;
              pushPowerVfx(s, {
                kind: 'desatador_break',
                x: en.x,
                y: en.y + 0.38,
                z: en.z,
                radius: 0.72,
                intensity: 1,
                color: '#a855f7',
                duration: 0.55,
              });
            }
            en.effectivenessNotice = {
              text: en.kind === 'desatador' ? 'DESATADO (-40% RAIZ)' : 'ENRAIZADO!',
              timer: 1.2,
              color: en.kind === 'desatador' ? '#c084fc' : '#4ade80',
            };
          }
        }
      }

      s.hazardZones.push({
        id: `hz-${s.nextUid++}`,
        x: target.x,
        y: 0.02,
        z: target.z,
        radius,
        duration,
        age: 0,
        dps,
        slowFactor: slow,
        kind: 'spore',
        color: sourceDef.projectileColor,
        sourceCharacterId: sourceDef.id,
        sourceUnitInstanceId: sourceTower?.unitInstanceId,
        rootDuration,
        rootedEnemyIds,
      });
      pushPowerVfx(s, {
        kind: 'rede_viva',
        x: target.x,
        y: target.y,
        z: target.z,
        originX: sourceTower?.x ?? target.x,
        originY: sourceTower?.y ?? target.y,
        originZ: sourceTower?.z ?? target.z,
        radius,
        intensity: 1,
        color: '#22c55e',
        duration: 0.85,
      });
      break;
    }

    case 'po_vagaluz': {
      if (isLamparimV2Active(s.activeForms)) {
        castRastroDeBrasa(s, sourceTower, target, baseDamage);
        break;
      }
      const markDuration = power.markDuration ?? DEFAULT_MARK_DURATION;
      const sparkRadius = power.sparkRadius ?? DEFAULT_SPARK_RADIUS;
      const sparkDamage = Math.max(
        4,
        Math.round(baseDamage * (power.sparkDamageRatio ?? DEFAULT_SPARK_DAMAGE_RATIO)),
      );
      target.fireflyMarkTimer = Math.max(target.fireflyMarkTimer ?? 0, markDuration);
      target.fireflyMarkDamage = Math.max(target.fireflyMarkDamage ?? 0, sparkDamage);
      target.fireflyMarkRadius = sparkRadius;
      if (sourceTower) {
        target.fireflySourceUnitId = sourceTower.unitInstanceId;
      }
      target.effectivenessNotice = {
        text: 'PÓ DE VAGA-LUZ!',
        timer: 1.2,
        color: '#fb923c',
      };
      pushPowerVfx(s, {
        kind: 'po_vagaluz',
        x: sourceTower?.x ?? target.x,
        y: (sourceTower?.y ?? target.y) + 0.48,
        z: sourceTower?.z ?? target.z,
        targetX: target.x,
        targetY: target.y + 0.45 * target.scale,
        targetZ: target.z,
        radius: sparkRadius,
        intensity: 1,
        color: '#fb923c',
        duration: 0.7,
      });
      break;
    }

    case 'knockback': {
      const kb = power.knockbackAmount ?? DEFAULT_KNOCKBACK_AMOUNT;
      const impactX = target.x;
      const impactY = target.y;
      const impactZ = target.z;
      target.pathProgress = Math.max(0, target.pathProgress - kb);
      const newPos = samplePathPosition(target.pathProgress, stageId);
      target.x = newPos.x;
      target.y = newPos.y;
      target.z = newPos.z;
      target.yaw = newPos.yaw;
      target.effectivenessNotice = {
        text: 'BADALADA!',
        timer: 1.2,
        color: '#38bdf8',
      };

      for (const other of s.enemies) {
        if (other.id === target.id || other.fainting) continue;
        const dist = Math.hypot(other.x - impactX, other.z - impactZ);
        if (dist <= DEFAULT_KNOCKBACK_RADIUS) {
          other.pathProgress = Math.max(
            0,
            other.pathProgress - kb * DEFAULT_KNOCKBACK_NEIGHBOR_MULT,
          );
          const oPos = samplePathPosition(other.pathProgress, stageId);
          other.x = oPos.x;
          other.y = oPos.y;
          other.z = oPos.z;
          other.yaw = oPos.yaw;
        }
      }

      pushPowerVfx(s, {
        kind: 'knockback',
        x: sourceTower?.x ?? impactX,
        y: (sourceTower?.y ?? impactY) + 0.52,
        z: sourceTower?.z ?? impactZ,
        targetX: impactX,
        targetY: impactY,
        targetZ: impactZ,
        radius: DEFAULT_KNOCKBACK_RADIUS,
        intensity: 1,
        color: '#38bdf8',
        duration: 0.68,
      });
      break;
    }

    case 'rasante': {
      const dist = sourceTower
        ? Math.hypot(target.x - sourceTower.x, target.z - sourceTower.z)
        : sourceDef.range * 0.6;
      const ratio = Math.max(
        0.35,
        Math.min(1.35, dist / Math.max(0.5, sourceDef.range)),
      );
      target.effectivenessNotice = {
        text: 'RASANTE!',
        timer: 1.15,
        color: '#facc15',
      };
      pushPowerVfx(s, {
        kind: 'rasante',
        x: sourceTower?.x ?? target.x,
        y: (sourceTower?.y ?? target.y) + 0.55,
        z: sourceTower?.z ?? target.z,
        targetX: target.x,
        targetY: target.y + 0.45 * target.scale,
        targetZ: target.z,
        radius: 0.65,
        intensity: ratio,
        color: '#facc15',
        duration: 0.52,
      });
      break;
    }

    case 'armor_strip': {
      const dur = power.armorStripDuration ?? 4.0;
      target.armorStripTimer = Math.max(target.armorStripTimer ?? 0, dur);
      target.effectivenessNotice = {
        text: 'ARMADURA QUEBRADA!',
        timer: 1.4,
        color: '#4ade80',
      };
      pushPowerVfx(s, {
        kind: 'armor_strip',
        x: sourceTower?.x ?? target.x,
        y: (sourceTower?.y ?? target.y) + 0.44,
        z: sourceTower?.z ?? target.z,
        targetX: target.x,
        targetY: target.y + 0.48 * target.scale,
        targetZ: target.z,
        radius: 0.95,
        intensity: 1,
        color: '#4ade80',
        duration: 0.72,
      });
      break;
    }

    case 'focus_cleave': {
      if (sourceTower) {
        if (target.focusSourceId === sourceTower.unitInstanceId) {
          target.focusStacks = Math.min(
            FOCUS_STACK_MAX,
            (target.focusStacks ?? 0) + 1,
          );
        } else {
          target.focusSourceId = sourceTower.unitInstanceId;
          target.focusStacks = 1;
        }
      }
      const stacks = target.focusStacks ?? 1;
      target.effectivenessNotice = {
        text: `FOCO (${stacks}★)!`,
        timer: 1.1,
        color: '#94a3b8',
      };
      break;
    }

    case 'vento_favor': {
      const speedAmount = power.speedBuffAmount ?? DEFAULT_VENTO_SPEED_BUFF;
      const buffDur = power.speedBuffDuration ?? DEFAULT_VENTO_DURATION;
      if (sourceTower) {
        const supportRange = sourceDef.range;
        for (const tower of s.placedTowers) {
          if (tower.slotId === sourceTower.slotId || tower.incapacitated) continue;
          const dist = Math.hypot(tower.x - sourceTower.x, tower.z - sourceTower.z);
          if (dist <= supportRange) {
            // Não acumulável: mantém apenas o maior valor/duração ativos
            tower.speedBuffAmount = Math.max(tower.speedBuffAmount ?? 0, speedAmount);
            tower.speedBuffTimer = Math.max(tower.speedBuffTimer ?? 0, buffDur);
            pushParticleBurst(s, {
              idPrefix: 'pt-wind',
              x: tower.x,
              y: tower.y + 0.6,
              z: tower.z,
              color: sourceDef.projectileColor,
              duration: 0.55,
              scale: 1.2,
              kind: 'special',
            });
            pushPowerVfx(s, {
              kind: 'vento_favor',
              x: sourceTower.x,
              y: sourceTower.y + 0.52,
              z: sourceTower.z,
              targetX: tower.x,
              targetY: tower.y + 0.52,
              targetZ: tower.z,
              radius: 0.75,
              intensity: 1,
              color: '#34d399',
              duration: 0.78,
            });
          }
        }
      }
      target.effectivenessNotice = {
        text: 'VENTO A FAVOR!',
        timer: 1.25,
        color: '#34d399',
      };
      break;
    }

    case 'veu': {
      const radius = power.hazardRadius ?? DEFAULT_VEU_RADIUS;
      const duration = power.hazardDuration ?? DEFAULT_VEU_DURATION;
      const dps = power.hazardDps ?? DEFAULT_VEU_DPS;
      const slow = power.hazardSlow ?? DEFAULT_VEU_SLOW;
      const amp = power.incomingDamageAmp ?? DEFAULT_VEU_AMP;

      for (const en of s.enemies) {
        if (en.fainting || en.hp <= 0) continue;
        const dist = Math.hypot(en.x - target.x, en.z - target.z);
        if (dist <= radius) {
          en.veilDamageAmp = Math.max(en.veilDamageAmp ?? 0, amp);
          en.veilDamageAmpTimer = Math.max(en.veilDamageAmpTimer ?? 0, VEU_TICK_REFRESH);
        }
      }

      s.hazardZones.push({
        id: `hz-${s.nextUid++}`,
        x: target.x,
        y: 0.02,
        z: target.z,
        radius,
        duration,
        age: 0,
        dps,
        slowFactor: slow,
        kind: 'resonance',
        color: sourceDef.projectileColor,
        sourceCharacterId: sourceDef.id,
        sourceUnitInstanceId: sourceTower?.unitInstanceId,
        incomingDamageAmp: amp,
      });
      pushPowerVfx(s, {
        kind: 'veu',
        x: sourceTower?.x ?? target.x,
        y: (sourceTower?.y ?? target.y) + 0.48,
        z: sourceTower?.z ?? target.z,
        targetX: target.x,
        targetY: target.y,
        targetZ: target.z,
        radius,
        intensity: 1,
        color: '#60a5fa',
        duration: 0.72,
      });
      target.effectivenessNotice = {
        text: 'VÉU DE NEBLINA!',
        timer: 1.25,
        color: '#60a5fa',
      };
      break;
    }

    case 'flecha_travessia': {
      const ox = sourceTower?.x ?? target.x;
      const oz = sourceTower?.z ?? target.z;
      const dx = target.x - ox;
      const dz = target.z - oz;
      const distToTarget = Math.hypot(dx, dz);
      const ux = distToTarget > 0.001 ? dx / distToTarget : 0;
      const uz = distToTarget > 0.001 ? dz / distToTarget : 1;
      const pierceLength = Math.max(
        power.pierceLength ?? 4.4,
        distToTarget + 2.0,
      );
      const halfWidth = power.pierceHalfWidth ?? 0.68;
      const pierceRatio = power.pierceDamageRatio ?? 0.92;

      let piercedCount = 0;
      for (const en of s.enemies) {
        if (en.id === target.id || en.fainting || en.hp <= 0) continue;
        const rx = en.x - ox;
        const rz = en.z - oz;
        const along = rx * ux + rz * uz;
        const perp = Math.abs(rx * -uz + rz * ux);
        if (along >= 0.15 && along <= pierceLength && perp <= halfWidth) {
          piercedCount += 1;
          applyHitToEnemy(en, pierceRatio);
          if (!en.effectivenessNotice) {
            en.effectivenessNotice = {
              text: 'ATRAVESSADO!',
              timer: 1.05,
              color: '#fde047',
            };
          }
          pushParticleBurst(s, {
            idPrefix: 'pt-pierce',
            x: en.x,
            y: en.y + 0.48 * en.scale,
            z: en.z,
            color: '#B9A5E8',
            duration: 0.42,
            scale: 1.15,
            kind: 'special',
          });
        }
      }

      target.effectivenessNotice = {
        text: 'FLECHA DE TRAVESSIA!',
        timer: 1.25,
        color: '#E8A317',
      };

      const startY = (sourceTower?.y ?? target.y) + 0.5;
      const targetY = target.y + 0.46 * target.scale;
      pushPowerVfx(s, {
        kind: 'flecha_travessia',
        x: ox,
        y: startY,
        z: oz,
        originX: target.x,
        originY: targetY,
        originZ: target.z,
        targetX: ox + ux * pierceLength,
        targetY,
        targetZ: oz + uz * pierceLength,
        radius: halfWidth,
        intensity: piercedCount,
        color: '#E8A317',
        duration: 0.72,
      });
      break;
    }

    case 'execution': {
      const threshold = power.executionThreshold ?? 0.4;
      if (target.hp / target.maxHp <= threshold) {
        applyHitToEnemy(target, 2.0);
        target.effectivenessNotice = {
          text: 'BOTE FINAL!',
          timer: 1.3,
          color: '#a855f7',
        };
      }
      break;
    }

    case 'telekinetic_stasis': {
      const dur = power.stunDuration ?? 2.0;
      target.stunTimer = Math.max(target.stunTimer ?? 0, dur);
      target.stunType = 'stun';
      target.effectivenessNotice = {
        text: 'NOTA SUSPENSA!',
        timer: 1.3,
        color: '#818cf8',
      };
      break;
    }

    case 'stun': {
      const dur = power.stunDuration ?? 2.0;
      target.stunTimer = Math.max(target.stunTimer ?? 0, dur);
      target.stunType = 'stun';
      if (power.armorStripDuration) {
        target.armorStripTimer = Math.max(
          target.armorStripTimer ?? 0,
          power.armorStripDuration,
        );
      }
      const isCofrelo = sourceDef.id === 'cofrelo';
      target.effectivenessNotice = {
        text: isCofrelo ? 'GIRO DO MEALHEIRO!' : 'DESABAR!',
        timer: 1.3,
        color: isCofrelo ? '#e8a317' : '#94a3b8',
      };
      break;
    }
  }
}
