import type { PowerEvolutionConfig } from '../../types/game';

export const LAMPARIM_CHARACTER_ID = 'lamparim';
export const LAMPARIM_V2_MIN_FORM_LEVEL = 2;
export const LAMPARIM_V2_EVOLUTION_ID = 'lanterna_guardia';
export const LAMPARIM_V2_UNLOCK_COST = 400;

export const LAMPARIM_V2_BASE_POWER = {
  name: 'Rastro de Brasa',
  durationSeconds: 3.0,
  dpsRatio: 0.3,
  trailSamples: 3,
  trailSpanProgress: 0.05,
  zoneRadius: 1.05,
  color: '#f97316',
  description:
    'Deixa brasas na trilha por 3s, causando 30% do ataque por segundo. Não acumula.',
} as const;

export const LAMPARIM_V2_LANTERN_CONFIG = {
  name: 'Lanterna Guardiã',
  durationSeconds: 5.0,
  attackIntervalSeconds: 1.0,
  initialAttackDelaySeconds: 0.5,
  damageRatio: 0.4,
  maxActivePerUnit: 1,
  minRange: 2.2,
  rangeScale: 0.95,
  color: '#fbbf24',
} as const;

export const LAMPARIM_V2_EVOLUTION: PowerEvolutionConfig = {
  id: LAMPARIM_V2_EVOLUTION_ID,
  name: LAMPARIM_V2_LANTERN_CONFIG.name,
  replacesPowerName: LAMPARIM_V2_BASE_POWER.name,
  description:
    'Substitui o Rastro de Brasa por uma lanterna guardiã solta na trilha por 5s que ataca 1 vez por segundo com 40% do ataque. Só uma por vez.',
  specialAttackName: LAMPARIM_V2_LANTERN_CONFIG.name,
  specialDescription:
    'Solta uma lanterna guardiã na trilha por 5s que dispara faíscas 1 vez por segundo causando 40% do ataque. Apenas 1 lanterna ativa por vez.',
};
