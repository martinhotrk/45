import type {
  CharacterDef,
  SpecialPowerConfig,
  UnitCategory,
} from '../../types/game';
import { POTIRA_POWER_EVOLUTION } from './powerEvolutionsConfig';

export const POTIRA_ID = 'potira';
export const POTIRA_NAME = 'Potira';
export const POTIRA_SUBTITLE = 'Arqueiro da Mata';
export const POTIRA_CATEGORY: UnitCategory = 'Heróis';
export const POTIRA_ROLE = 'Arqueiro perfurante';
export const POTIRA_ELEMENT = 'Flecha';
export const POTIRA_CLASS = 'Atirador' as const;
export const POTIRA_FACTION = 'Fera' as const;
export const POTIRA_ARCHETYPE = 'forest_archer' as const;

// Balanceamento provisório coerente com o storyboard (~2,2s de recarga) e os Atiradores atuais
export const POTIRA_COST = 105;
export const POTIRA_BASE_DAMAGE = 56;
export const POTIRA_ATTACK_SPEED = 0.46; // ~2,17s por disparo (~2,2s recarga)
export const POTIRA_RANGE = 3.36; // Único no elenco
export const POTIRA_RANGE_PER_STAR = 0.18;
export const POTIRA_MAX_ENERGY = 3;

export const POTIRA_BASIC_ATTACK_NAME = 'Disparo Preciso';
export const POTIRA_SPECIAL_ATTACK_NAME = 'Flecha de Travessia';
export const POTIRA_SPECIAL_DESCRIPTION =
  'Dispara uma flecha luminosa em linha reta que atravessa todos os inimigos alinhados além do alvo.';

export const POTIRA_PRIMARY_COLOR = '#2F6B43';
export const POTIRA_ACCENT_COLOR = '#E8A317';
export const POTIRA_PROJECTILE_COLOR = '#E8A317';
export const POTIRA_LAVENDER_COLOR = '#B9A5E8';

export const POTIRA_TRAVERSAL_POWER: SpecialPowerConfig = {
  kind: 'flecha_travessia',
  pierceLength: 4.4,
  pierceHalfWidth: 0.68,
  pierceDamageRatio: 0.92,
};

export const POTIRA_DEF: CharacterDef = {
  id: POTIRA_ID,
  name: POTIRA_NAME,
  subtitle: POTIRA_SUBTITLE,
  unitCategory: POTIRA_CATEGORY,
  roleLabel: POTIRA_ROLE,
  elementLabel: POTIRA_ELEMENT,
  unitClass: POTIRA_CLASS,
  faction: POTIRA_FACTION,
  archetype: POTIRA_ARCHETYPE,
  cost: POTIRA_COST,
  baseDamage: POTIRA_BASE_DAMAGE,
  attackSpeed: POTIRA_ATTACK_SPEED,
  range: POTIRA_RANGE,
  rangePerStar: POTIRA_RANGE_PER_STAR,
  maxEnergy: POTIRA_MAX_ENERGY,
  basicAttackName: POTIRA_BASIC_ATTACK_NAME,
  specialAttackName: POTIRA_SPECIAL_ATTACK_NAME,
  specialDescription: POTIRA_SPECIAL_DESCRIPTION,
  specialPower: POTIRA_TRAVERSAL_POWER,
  powerEvolution: POTIRA_POWER_EVOLUTION,
  primaryColor: POTIRA_PRIMARY_COLOR,
  accentColor: POTIRA_ACCENT_COLOR,
  projectileColor: POTIRA_PROJECTILE_COLOR,
};
