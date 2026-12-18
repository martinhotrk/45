import type { CharacterDef, PassiveTraitConfig, SpecialPowerConfig } from '../../types/game';
import { COFRELO_POWER_EVOLUTION } from './powerEvolutionsConfig';

export const COFRELO_ID = 'cofrelo';
export const COFRELO_NAME = 'Cofrelo';
export const COFRELO_SUBTITLE = 'Sentinela do Mealheiro';
export const COFRELO_ELEMENT = 'Aço';
export const COFRELO_CLASS = 'Suporte de Campo' as const;
export const COFRELO_FACTION = 'Aço' as const;
export const COFRELO_ARCHETYPE = 'treasure_shell';

export const COFRELO_COST = 80;
export const COFRELO_BASE_DAMAGE = 11;
export const COFRELO_ATTACK_SPEED = 1.15;
export const COFRELO_RANGE = 2.38;
export const COFRELO_RANGE_PER_STAR = 0.11;
export const COFRELO_MAX_ENERGY = 3;

export const COFRELO_BASIC_ATTACK_NAME = 'Tostão Cortante';
export const COFRELO_SPECIAL_ATTACK_NAME = 'Giro do Mealheiro';
export const COFRELO_SPECIAL_DESCRIPTION =
  'Libera um repique ressonante que atordoa o alvo por 1s e causa dano leve aos inimigos adjacentes.';

export const COFRELO_PRIMARY_COLOR = '#94a3b8';
export const COFRELO_ACCENT_COLOR = '#e8a317';
export const COFRELO_PROJECTILE_COLOR = '#fde047';

export const COFRELO_ECONOMY_CONFIG = {
  interestRate: 0.06,
  minGoldForInterest: 25,
  maxInterestByStar: {
    1: 8,
    2: 12,
    3: 16,
  } as const,
  captureBonusGold: 4,
} as const;

export const COFRELO_PASSIVE_TRAIT: PassiveTraitConfig = {
  kind: 'fundo_reserva',
  name: 'Fundo de Reserva',
  description:
    'Se estiver ativo e lúcido ao final da onda, rende 6% do ouro poupado (máx. 8/12/16 Ouro por estrela). Concede +4 Ouro ao capturar criaturas.',
  passiveRange: COFRELO_RANGE,
  cooldownSeconds: 0,
};

export const COFRELO_SPECIAL_POWER: SpecialPowerConfig = {
  kind: 'stun',
  stunDuration: 1.0,
  stunType: 'stun',
};

export function computeCofreloDividend(
  currentGold: number,
  starLevel: 1 | 2 | 3 = 1,
): number {
  if (currentGold < COFRELO_ECONOMY_CONFIG.minGoldForInterest) {
    return 0;
  }
  const rawInterest = Math.round(
    currentGold * COFRELO_ECONOMY_CONFIG.interestRate,
  );
  const maxCap = COFRELO_ECONOMY_CONFIG.maxInterestByStar[starLevel] ?? 8;
  return Math.max(0, Math.min(maxCap, rawInterest));
}

export const COFRELO_DEF: CharacterDef = {
  id: COFRELO_ID,
  name: COFRELO_NAME,
  subtitle: COFRELO_SUBTITLE,
  elementLabel: COFRELO_ELEMENT,
  unitClass: COFRELO_CLASS,
  faction: COFRELO_FACTION,
  archetype: COFRELO_ARCHETYPE,
  cost: COFRELO_COST,
  baseDamage: COFRELO_BASE_DAMAGE,
  attackSpeed: COFRELO_ATTACK_SPEED,
  range: COFRELO_RANGE,
  rangePerStar: COFRELO_RANGE_PER_STAR,
  maxEnergy: COFRELO_MAX_ENERGY,
  basicAttackName: COFRELO_BASIC_ATTACK_NAME,
  specialAttackName: COFRELO_SPECIAL_ATTACK_NAME,
  specialDescription: COFRELO_SPECIAL_DESCRIPTION,
  specialPower: COFRELO_SPECIAL_POWER,
  powerEvolution: COFRELO_POWER_EVOLUTION,
  passiveTrait: COFRELO_PASSIVE_TRAIT,
  primaryColor: COFRELO_PRIMARY_COLOR,
  accentColor: COFRELO_ACCENT_COLOR,
  projectileColor: COFRELO_PROJECTILE_COLOR,
  splashRadius: 1.1,
  supportAuraBuff: 0.12,
};
