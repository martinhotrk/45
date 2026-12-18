import {
  ALCHEMY_MIXTURE_COLORS,
  ALCHEMY_MIXTURE_NAMES,
  CATALYST_BENCH_BUFF_AMOUNT,
  CATALYST_BENCH_DURATION,
  MARULHINHO_WET_DURATION_BASIC,
  MARULHINHO_WET_DURATION_SPECIAL,
  PRISM_WIRE_CHAIN_RADIUS,
  PRISM_WIRE_MAX_LINKS,
  TARGET_MARK_BONUS,
  TARGET_MARK_DURATION,
  WAX_SHIELD_DURATION_SECONDS,
  WAX_SHIELD_GAIN_RATIO,
  WAX_SHIELD_MAX_RATIO,
  WHIRLPOOL_DPS,
  WHIRLPOOL_DURATION,
  WHIRLPOOL_PULL_STRENGTH,
  WHIRLPOOL_RADIUS,
  WHIRLPOOL_SLOW,
} from './batchFourPowerConstants';
import {
  applyMarulhinhoSpecialPower,
  applyMelirioSpecialPower,
  applyWetState as applyWetStateBase,
} from './batchFourSpecialNaturals';
import { applyAlquimistaSpecialPower } from './batchFourSpecialAlchemy';
import {
  applyPenumbrimSpecialPower,
  applyTargetMarkState,
} from './batchFourSpecialShadow';
import {
  CIPOALHO_CHARACTER_ID,
  CIPOALHO_V2_BASE_POWER,
} from '../data/cipoalhoV2Config';
import {
  LAMPARIM_CHARACTER_ID,
  LAMPARIM_V2_BASE_POWER,
} from '../data/lamparimV2Config';
import {
  getEffectivePowerEvolution,
  isCipoalhoV2Active,
} from './cipoalhoV2Rules';
import { isLamparimV2Active } from './lamparimV2Rules';
import { pushPowerVfx } from '../simulation/powerVfx';
import type { SimState, SimStepCallbacks } from '../simulation/types';
import type {
  CharacterDef,
  EnemyInstance,
  OwnedUnit,
  PlacedTower,
} from '../../types/game';

export {
  ALCHEMY_MIXTURE_COLORS,
  ALCHEMY_MIXTURE_NAMES,
  CATALYST_BENCH_BUFF_AMOUNT,
  CATALYST_BENCH_DURATION,
  MARULHINHO_WET_DURATION_BASIC,
  MARULHINHO_WET_DURATION_SPECIAL,
  PRISM_WIRE_CHAIN_RADIUS,
  PRISM_WIRE_MAX_LINKS,
  TARGET_MARK_BONUS,
  TARGET_MARK_DURATION,
  WAX_SHIELD_DURATION_SECONDS,
  WAX_SHIELD_GAIN_RATIO,
  WAX_SHIELD_MAX_RATIO,
  WHIRLPOOL_DPS,
  WHIRLPOOL_DURATION,
  WHIRLPOOL_PULL_STRENGTH,
  WHIRLPOOL_RADIUS,
  WHIRLPOOL_SLOW,
  applyTargetMarkState,
};

export function applyWetState(
  enemy: EnemyInstance,
  sourceUnitId: string | undefined,
  duration = MARULHINHO_WET_DURATION_BASIC,
): void {
  applyWetStateBase(enemy, sourceUnitId, duration);
}

export function isPowerEvolutionActive(
  unit: Pick<OwnedUnit, 'evolvedPowerId'> | undefined,
  def: CharacterDef,
  activeForms?: Record<string, number>,
): boolean {
  const effectiveEvo = getEffectivePowerEvolution(def, activeForms);
  if (!unit?.evolvedPowerId || !effectiveEvo) return false;
  return unit.evolvedPowerId === effectiveEvo.id;
}

export function getEffectiveSpecialPowerInfo(
  unit: Pick<OwnedUnit, 'evolvedPowerId'> | undefined,
  def: CharacterDef,
  activeForms?: Record<string, number>,
): {
  isEvolved: boolean;
  specialAttackName: string;
  specialDescription: string;
  evolutionName?: string;
  replacesPowerName?: string;
} {
  const effectiveEvo = getEffectivePowerEvolution(def, activeForms);
  if (isPowerEvolutionActive(unit, def, activeForms) && effectiveEvo) {
    return {
      isEvolved: true,
      specialAttackName: effectiveEvo.specialAttackName,
      specialDescription: effectiveEvo.specialDescription,
      evolutionName: effectiveEvo.name,
      replacesPowerName: effectiveEvo.replacesPowerName,
    };
  }
  if (def.id === CIPOALHO_CHARACTER_ID && isCipoalhoV2Active(activeForms)) {
    return {
      isEvolved: false,
      specialAttackName: CIPOALHO_V2_BASE_POWER.name,
      specialDescription: CIPOALHO_V2_BASE_POWER.description,
    };
  }
  if (def.id === LAMPARIM_CHARACTER_ID && isLamparimV2Active(activeForms)) {
    return {
      isEvolved: false,
      specialAttackName: LAMPARIM_V2_BASE_POWER.name,
      specialDescription: LAMPARIM_V2_BASE_POWER.description,
    };
  }
  return {
    isEvolved: false,
    specialAttackName: def.specialAttackName,
    specialDescription: def.specialDescription,
  };
}

export function resolveWetElementalReaction(
  s: SimState,
  enemy: EnemyInstance,
  sourceDef: CharacterDef,
  rawHitDamage: number,
  sourceUnitId: string | undefined,
  applyBonusDamage: (en: EnemyInstance, bonusDamage: number) => void,
): void {
  if ((enemy.wetTimer ?? 0) <= 0 || enemy.fainting || enemy.hp <= 0) return;

  const isElectric = sourceDef.elementLabel === 'Elétrico';
  const isIceOrChill =
    sourceDef.id === 'conchelo' || sourceDef.id === 'nevoar';

  if (isElectric) {
    enemy.wetTimer = 0;
    const shockDmg = Math.max(8, Math.round(rawHitDamage * 0.45));
    applyBonusDamage(enemy, shockDmg);
    enemy.stunTimer = Math.max(enemy.stunTimer ?? 0, 0.65);
    enemy.stunType = 'stun';
    enemy.effectivenessNotice = {
      text: 'CHOQUE MOLHADO!',
      timer: 1.25,
      color: '#facc15',
    };
    pushPowerVfx(s, {
      kind: 'wet_shock',
      x: enemy.x,
      y: enemy.y + 0.5 * enemy.scale,
      z: enemy.z,
      radius: 1.05,
      intensity: 1,
      color: '#fde047',
      duration: 0.62,
    });
    return;
  }

  if (isIceOrChill && sourceUnitId !== enemy.wetSourceUnitId) {
    enemy.wetTimer = 0;
    enemy.stunTimer = Math.max(enemy.stunTimer ?? 0, 1.35);
    enemy.stunType = 'freeze';
    enemy.effectivenessNotice = {
      text: 'CONGELADO!',
      timer: 1.35,
      color: '#bae6fd',
    };
    pushPowerVfx(s, {
      kind: 'wet_freeze',
      x: enemy.x,
      y: enemy.y + 0.48 * enemy.scale,
      z: enemy.z,
      radius: 0.95,
      intensity: 1,
      color: '#7dd3fc',
      duration: 0.72,
    });
  }
}

export function applyBatchFourSpecialPower(
  s: SimState,
  sourceTower: PlacedTower | undefined,
  sourceUnit: OwnedUnit | undefined,
  sourceDef: CharacterDef,
  target: EnemyInstance,
  _baseDamage: number,
  effectiveRange: number,
  _callbacks: SimStepCallbacks,
  applyHitToEnemy: (en: EnemyInstance, dmgScale?: number) => void,
): boolean {
  const power = sourceDef.specialPower;
  if (!power) return false;

  const isEvolved = isPowerEvolutionActive(sourceUnit, sourceDef);

  switch (power.kind) {
    case 'swarm_harvest':
      return applyMelirioSpecialPower(
        s,
        sourceTower,
        sourceDef,
        power,
        target,
        effectiveRange,
        isEvolved,
      );
    case 'tide_wave':
      return applyMarulhinhoSpecialPower(
        s,
        sourceTower,
        sourceDef,
        power,
        target,
        isEvolved,
      );
    case 'alchemy_splash':
      return applyAlquimistaSpecialPower(
        s,
        sourceTower,
        sourceDef,
        power,
        target,
        effectiveRange,
        isEvolved,
        applyHitToEnemy,
      );
    case 'shadow_strike':
      return applyPenumbrimSpecialPower(
        s,
        sourceTower,
        power,
        target,
        isEvolved,
        applyHitToEnemy,
      );
    default:
      return false;
  }
}
