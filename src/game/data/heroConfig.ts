import type {
  PassiveTraitConfig,
  SpecialPowerConfig,
  UnitCategory,
} from '../../types/game';

export const MAX_SPECIAL_TEAM_SLOTS = 3;

export const SPECIAL_UNIT_CATEGORIES: readonly UnitCategory[] = [
  'Elementares',
  'Heróis',
];

export const DOBRIM_COST = 115;
export const DOBRIM_BASE_DAMAGE = 20;
export const DOBRIM_ATTACK_SPEED = 1.18;
export const DOBRIM_RANGE = 2.65;
export const DOBRIM_RANGE_PER_STAR = 0.14;
export const DOBRIM_MAX_ENERGY = 3;

export const DOBRIM_PASSIVE_TRAIT: PassiveTraitConfig = {
  kind: 'reflexo_elastico',
  name: 'Reflexo Elástico',
  description:
    'Quando um aliado próximo vai sofrer um ataque direto, concede uma esquiva curta e evita aquele golpe (recarga 9s). Não cura, não cria escudo e não cancela área.',
  passiveRange: 2.55,
  cooldownSeconds: 9,
};

export const DOBRIM_RESCUE_LASSO: SpecialPowerConfig = {
  kind: 'rescue_lasso',
  rescueRange: 2.95,
  cooldownSeconds: 11,
};
