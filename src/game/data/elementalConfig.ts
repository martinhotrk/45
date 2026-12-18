import { SPECIAL_UNIT_CATEGORIES } from './heroConfig';
import type { PassiveTraitConfig, SpecialPowerConfig, UnitCategory } from '../../types/game';

export const UNIT_CATEGORY_META: Record<
  UnitCategory,
  { label: string; color: string; borderColor: string; shortDesc: string }
> = {
  Padrão: {
    label: 'Guardiões',
    color: '#5B3A92',
    borderColor: '#30204E',
    shortDesc: 'Guardiões clássicos de Bibitopia e aliados recrutados em campo.',
  },
  Elementares: {
    label: 'Elementares',
    color: '#4F46E5',
    borderColor: '#93C5FD',
    shortDesc:
      'Criaturas elementares especiais com traços reativos próprios e habilidades táticas.',
  },
  Heróis: {
    label: 'Heróis',
    color: '#0F766E',
    borderColor: '#5EEAD4',
    shortDesc:
      'Heróis humanoides originais de Bibitopia com poderes táticos de apoio e resgate.',
  },
};

export function isSpecialUnitCategory(category: UnitCategory): boolean {
  return SPECIAL_UNIT_CATEGORIES.includes(category);
}

export const MAX_SPECIES_COPIES_IN_TEAM = 2;
export const MAX_SPECIES_COPIES_IN_COLLECTION = 2;

export const LUNALITO_TANK_BONUS_HP = 70;
export const LUNALITO_PASSIVE_TRAIT: PassiveTraitConfig = {
  kind: 'couraca_cratera',
  name: 'Couraça de Cratera',
  description:
    'Golpes fortes ativam uma barreira lunar que absorve parte do próximo dano.',
  triggerHitRatio: 0.2,
  shieldGainRatio: 0.25,
  maxShieldRatio: 0.4,
  cooldownSeconds: 8,
};

export const LUNALITO_GRAVITY_CALL: SpecialPowerConfig = {
  kind: 'gravity_call',
  tauntRadius: 2.75,
  tauntDuration: 4.5,
  cooldownSeconds: 10,
};
