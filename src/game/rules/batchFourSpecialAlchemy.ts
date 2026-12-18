import { getEffectiveSlowForEnemy } from './combatRules';
import { getEffectiveMaxEnergy } from './evolvedPowerRules';
import { getOrInitGuardianHealth } from './guardianCombatRules';
import { getCharacterDef } from './progressionRules';
import {
  ALCHEMY_MIXTURE_COLORS,
  ALCHEMY_MIXTURE_NAMES,
  CATALYST_BENCH_BUFF_AMOUNT,
  CATALYST_BENCH_DURATION,
} from './batchFourPowerConstants';
import { pushParticleBurst } from '../simulation/particles';
import { pushPowerVfx } from '../simulation/powerVfx';
import type { SimState } from '../simulation/types';
import type {
  CharacterDef,
  EnemyInstance,
  PlacedTower,
  SpecialPowerConfig,
} from '../../types/game';

export function applyAlquimistaSpecialPower(
  s: SimState,
  sourceTower: PlacedTower | undefined,
  sourceDef: CharacterDef,
  power: SpecialPowerConfig,
  target: EnemyInstance,
  effectiveRange: number,
  isEvolved: boolean,
  applyHitToEnemy: (en: EnemyInstance, dmgScale?: number) => void,
): boolean {
  const splashRadius = power.splashRadius ?? 1.8;

  if (isEvolved) {
    // Evolução: Catalisador de Bancada (substitui o ciclo das 6 misturas)
    if (sourceTower) {
      const buffAlly = (ally: PlacedTower) => {
        ally.catalystBuffAmount = Math.max(
          ally.catalystBuffAmount ?? 0,
          CATALYST_BENCH_BUFF_AMOUNT,
        );
        ally.catalystBuffTimer = Math.max(
          ally.catalystBuffTimer ?? 0,
          CATALYST_BENCH_DURATION,
        );
        const allyDef = getCharacterDef(ally.characterId);
        const allyUnit = s.ownedUnits.find(
          (u) => u.instanceId === ally.unitInstanceId,
        );
        const allyMaxEnergy = getEffectiveMaxEnergy(allyUnit, allyDef);
        if (allyMaxEnergy > 0 && ally.slotId !== sourceTower.slotId) {
          ally.energy = Math.min(allyMaxEnergy, ally.energy + 1);
        }
      };

      buffAlly(sourceTower);
      for (const ally of s.placedTowers) {
        if (ally.slotId === sourceTower.slotId || ally.incapacitated || ally.hp <= 0) {
          continue;
        }
        const dist = Math.hypot(ally.x - sourceTower.x, ally.z - sourceTower.z);
        if (dist <= effectiveRange) {
          buffAlly(ally);
        }
      }
      pushPowerVfx(s, {
        kind: 'catalyst_bench',
        x: sourceTower.x,
        y: sourceTower.y + 0.4,
        z: sourceTower.z,
        targetX: target.x,
        targetY: target.y + 0.2,
        targetZ: target.z,
        radius: effectiveRange,
        intensity: 1,
        color: '#22C55E',
        duration: 0.9,
      });
    }

    const catRadius = splashRadius * 1.2;
    for (const en of s.enemies) {
      if (en.fainting || en.hp <= 0) continue;
      const dist = Math.hypot(en.x - target.x, en.z - target.z);
      if (dist <= catRadius) {
        en.armorStripTimer = Math.max(en.armorStripTimer ?? 0, 4.5);
        if (en.id !== target.id) {
          applyHitToEnemy(en, 0.55);
        }
      }
    }
    s.hazardZones.push({
      id: `hz-${s.nextUid++}`,
      x: target.x,
      y: 0.02,
      z: target.z,
      radius: catRadius,
      duration: 3.8,
      age: 0,
      dps: 16,
      slowFactor: 0.25,
      kind: 'acid',
      color: '#84cc16',
      sourceCharacterId: sourceDef.id,
      sourceUnitInstanceId: sourceTower?.unitInstanceId,
    });
    target.effectivenessNotice = {
      text: 'CATALISADOR!',
      timer: 1.3,
      color: '#22C55E',
    };
    return true;
  }

  // Base: 6 Misturas Alquímicas cíclicas
  const nextMix = ((sourceTower?.alchemyMixIndex ?? -1) + 1) % 6;
  if (sourceTower) {
    sourceTower.alchemyMixIndex = nextMix;
  }
  const mixName = ALCHEMY_MIXTURE_NAMES[nextMix];
  const mixColor = ALCHEMY_MIXTURE_COLORS[nextMix];
  const dur = power.duration ?? 4.2;

  const enemiesInSplash = s.enemies.filter(
    (en) =>
      !en.fainting &&
      en.hp > 0 &&
      Math.hypot(en.x - target.x, en.z - target.z) <= splashRadius,
  );

  if (nextMix === 0) {
    // Veneno
    for (const en of enemiesInSplash) {
      en.poisonTimer = Math.max(en.poisonTimer, dur);
      en.poisonDps = Math.max(en.poisonDps, power.poisonDps ?? 16);
    }
    s.hazardZones.push({
      id: `hz-${s.nextUid++}`,
      x: target.x,
      y: 0.02,
      z: target.z,
      radius: splashRadius * 0.9,
      duration: 4.0,
      age: 0,
      dps: 14,
      slowFactor: 0.15,
      kind: 'poison',
      color: mixColor,
      sourceCharacterId: sourceDef.id,
      sourceUnitInstanceId: sourceTower?.unitInstanceId,
    });
  } else if (nextMix === 1) {
    // Fogo
    for (const en of enemiesInSplash) {
      applyHitToEnemy(en, 0.55);
    }
    s.hazardZones.push({
      id: `hz-${s.nextUid++}`,
      x: target.x,
      y: 0.02,
      z: target.z,
      radius: splashRadius * 0.9,
      duration: 3.8,
      age: 0,
      dps: 24,
      slowFactor: 0,
      kind: 'fire',
      color: mixColor,
      sourceCharacterId: sourceDef.id,
      sourceUnitInstanceId: sourceTower?.unitInstanceId,
    });
  } else if (nextMix === 2) {
    // Ácido
    for (const en of enemiesInSplash) {
      en.armorStripTimer = Math.max(en.armorStripTimer ?? 0, dur);
    }
    s.hazardZones.push({
      id: `hz-${s.nextUid++}`,
      x: target.x,
      y: 0.02,
      z: target.z,
      radius: splashRadius * 0.9,
      duration: 4.0,
      age: 0,
      dps: 12,
      slowFactor: 0.2,
      kind: 'acid',
      color: mixColor,
      sourceCharacterId: sourceDef.id,
      sourceUnitInstanceId: sourceTower?.unitInstanceId,
    });
  } else if (nextMix === 3) {
    // Fumaça
    for (const en of enemiesInSplash) {
      en.slowTimer = Math.max(en.slowTimer, 3.0);
      en.slowFactor = Math.max(en.slowFactor, getEffectiveSlowForEnemy(en, 0.42));
    }
    s.hazardZones.push({
      id: `hz-${s.nextUid++}`,
      x: target.x,
      y: 0.02,
      z: target.z,
      radius: splashRadius * 1.05,
      duration: 4.2,
      age: 0,
      dps: 5,
      slowFactor: 0.45,
      kind: 'smoke',
      color: mixColor,
      sourceCharacterId: sourceDef.id,
      sourceUnitInstanceId: sourceTower?.unitInstanceId,
    });
  } else if (nextMix === 4) {
    // Lentidão
    for (const en of enemiesInSplash) {
      en.slowTimer = Math.max(en.slowTimer, dur);
      en.slowFactor = Math.max(en.slowFactor, getEffectiveSlowForEnemy(en, 0.6));
    }
    s.hazardZones.push({
      id: `hz-${s.nextUid++}`,
      x: target.x,
      y: 0.02,
      z: target.z,
      radius: splashRadius * 0.95,
      duration: 4.2,
      age: 0,
      dps: 6,
      slowFactor: 0.55,
      kind: 'slow_gel',
      color: mixColor,
      sourceCharacterId: sourceDef.id,
      sourceUnitInstanceId: sourceTower?.unitInstanceId,
    });
  } else if (sourceTower) {
    // 5: Benefício para Aliados (acelera + cura)
    const speedAmount = power.speedBuffAmount ?? 0.3;
    const speedDur = power.speedBuffDuration ?? 4.5;
    for (const ally of s.placedTowers) {
      if (ally.incapacitated || ally.hp <= 0) continue;
      const dist = Math.hypot(ally.x - sourceTower.x, ally.z - sourceTower.z);
      if (dist <= effectiveRange) {
        ally.speedBuffAmount = Math.max(ally.speedBuffAmount ?? 0, speedAmount);
        ally.speedBuffTimer = Math.max(ally.speedBuffTimer ?? 0, speedDur);
        const allyUnit = s.ownedUnits.find(
          (u) => u.instanceId === ally.unitInstanceId,
        );
        const rec = getOrInitGuardianHealth(
          s,
          ally.unitInstanceId,
          ally.characterId,
          allyUnit?.starLevel ?? 1,
        );
        const healAmount = Math.max(8, Math.round(rec.maxHp * 0.18));
        rec.hp = Math.min(rec.maxHp, rec.hp + healAmount);
        ally.hp = rec.hp;
        pushParticleBurst(s, {
          idPrefix: 'pt-alch-heal',
          x: ally.x,
          y: ally.y + 0.55,
          z: ally.z,
          color: '#fbbf24',
          duration: 0.55,
          scale: 1.15,
          kind: 'heal',
        });
      }
    }
  }

  target.effectivenessNotice = {
    text: `FRASCO: ${mixName.toUpperCase()}!`,
    timer: 1.25,
    color: mixColor,
  };
  pushPowerVfx(s, {
    kind: 'alchemy_splash',
    x: target.x,
    y: target.y + 0.15,
    z: target.z,
    originX: sourceTower?.x ?? target.x,
    originY: (sourceTower?.y ?? target.y) + 0.55,
    originZ: sourceTower?.z ?? target.z,
    radius: splashRadius,
    intensity: nextMix,
    color: mixColor,
    duration: 0.82,
  });
  return true;
}
