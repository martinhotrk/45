import {
  EVOLVED_PACTARIO_CONFIG,
  EVOLVED_POWER_IDS,
} from '../data/powerEvolutionsConfig';
import { PACTARIO_ID } from '../data/pactarioConfig';
import { CIPOALHO_CHARACTER_ID } from '../data/cipoalhoV2Config';
import { isCipoalhoV2Active } from './cipoalhoV2Rules';
import { isPowerEvolutionActive } from './batchFourPowerRules';
import { applyEvolvedDefensiveSpecialOnHit } from './evolvedDefensiveHitRules';
import { applyEvolvedOffensiveSpecialOnHit } from './evolvedOffensiveHitRules';
import type { SimState, SimStepCallbacks } from '../simulation/types';
import type {
  CharacterDef,
  EnemyInstance,
  OwnedUnit,
  PlacedTower,
} from '../../types/game';

export type EffectiveActivatableKind =
  | 'gravity_call'
  | 'lunar_anchor'
  | 'rescue_lasso'
  | 'impulse_ribbon'
  | null;

export function getEffectiveMaxEnergy(
  unit: Pick<OwnedUnit, 'evolvedPowerId'> | undefined,
  def: CharacterDef,
  activeForms?: Record<string, number>,
): number {
  if (def.id === CIPOALHO_CHARACTER_ID && isCipoalhoV2Active(activeForms)) {
    return 0;
  }
  if (
    def.id === PACTARIO_ID &&
    unit?.evolvedPowerId === EVOLVED_POWER_IDS.PACTARIO
  ) {
    return EVOLVED_PACTARIO_CONFIG.maxEnergy;
  }
  return def.maxEnergy;
}

export function getEffectiveActivatableKind(
  unit: Pick<OwnedUnit, 'evolvedPowerId'> | undefined,
  def: CharacterDef,
): EffectiveActivatableKind {
  if (def.id === 'lunalito') {
    return isPowerEvolutionActive(unit, def) ? 'lunar_anchor' : 'gravity_call';
  }
  if (def.id === 'dobrim') {
    return isPowerEvolutionActive(unit, def)
      ? 'impulse_ribbon'
      : 'rescue_lasso';
  }
  return null;
}

export function isPactarioContractEnabled(
  unit: Pick<OwnedUnit, 'evolvedPowerId'> | undefined,
  def?: CharacterDef,
): boolean {
  if (def && def.id !== PACTARIO_ID) return false;
  return unit?.evolvedPowerId !== EVOLVED_POWER_IDS.PACTARIO;
}

export function applyEvolvedSpecialPowerOnHit(
  s: SimState,
  sourceTower: PlacedTower | undefined,
  sourceUnit: OwnedUnit | undefined,
  sourceDef: CharacterDef,
  target: EnemyInstance,
  effectiveRange: number,
  callbacks: SimStepCallbacks,
  applyHitToEnemy: (en: EnemyInstance, dmgScale?: number) => void,
  baseDamage?: number,
): boolean {
  if (!isPowerEvolutionActive(sourceUnit, sourceDef, s.activeForms)) {
    return false;
  }

  if (
    applyEvolvedDefensiveSpecialOnHit(
      s,
      sourceTower,
      sourceUnit,
      sourceDef,
      target,
      effectiveRange,
      applyHitToEnemy,
    )
  ) {
    return true;
  }

  return applyEvolvedOffensiveSpecialOnHit(
    s,
    sourceTower,
    sourceUnit,
    sourceDef,
    target,
    effectiveRange,
    callbacks,
    applyHitToEnemy,
    baseDamage,
  );
}
