import type { EnemyKind, UnitClass } from '../../types/game';

export interface EnemyAttackProfile {
  kind: EnemyKind;
  roleLabel: string;
  attackMode: 'melee' | 'ranged' | 'heavy_melee' | 'boss_aoe' | 'support_only';
  range: number;
  damage: number;
  attackInterval: number;
  windupDuration: number;
  commitDuration: number;
  projectileSpeed?: number;
  aoeRadius?: number;
  countsTowardCommonCap: boolean;
}

export const ENEMY_ATTACK_PROFILES = {
  scout: {
    kind: 'scout',
    roleLabel: 'Investida Ágil',
    attackMode: 'melee',
    range: 1.75,
    damage: 11,
    attackInterval: 1.45,
    windupDuration: 0.35,
    commitDuration: 0.14,
    countsTowardCommonCap: true,
  },
  wisp: {
    kind: 'wisp',
    roleLabel: 'Disparo Etéreo',
    attackMode: 'ranged',
    range: 2.55,
    damage: 14,
    attackInterval: 2.0,
    windupDuration: 0.55,
    commitDuration: 0.14,
    projectileSpeed: 7.5,
    countsTowardCommonCap: true,
  },
  armored: {
    kind: 'armored',
    roleLabel: 'Golpe Maciço',
    attackMode: 'heavy_melee',
    range: 1.85,
    damage: 26,
    attackInterval: 2.55,
    windupDuration: 0.72,
    commitDuration: 0.18,
    countsTowardCommonCap: true,
  },
  boss: {
    kind: 'boss',
    roleLabel: 'Abalo de Área',
    attackMode: 'boss_aoe',
    range: 2.25,
    damage: 38,
    attackInterval: 3.4,
    windupDuration: 1.25,
    commitDuration: 0.22,
    aoeRadius: 1.75,
    countsTowardCommonCap: false,
  },
  healer: {
    kind: 'healer',
    roleLabel: 'Pulso Restaurador',
    attackMode: 'support_only',
    range: 0,
    damage: 0,
    attackInterval: 3.4,
    windupDuration: 0.9,
    commitDuration: 0.1,
    countsTowardCommonCap: false,
  },
  splitter: {
    kind: 'splitter',
    roleLabel: 'Carapaça Rochosa',
    attackMode: 'heavy_melee',
    range: 1.8,
    damage: 18,
    attackInterval: 2.3,
    windupDuration: 0.6,
    commitDuration: 0.16,
    countsTowardCommonCap: true,
  },
  splitter_fragment: {
    kind: 'splitter_fragment',
    roleLabel: 'Estilhaço Veloz',
    attackMode: 'melee',
    range: 1.55,
    damage: 7,
    attackInterval: 1.6,
    windupDuration: 0.35,
    commitDuration: 0.12,
    countsTowardCommonCap: true,
  },
  berranteiro: {
    kind: 'berranteiro',
    roleLabel: 'Pulso de Ruído',
    attackMode: 'support_only',
    range: 1.8,
    damage: 0,
    attackInterval: 8.0,
    windupDuration: 0.85,
    commitDuration: 0.15,
    countsTowardCommonCap: false,
  },
  escudeco: {
    kind: 'escudeco',
    roleLabel: 'Guarda Frontal',
    attackMode: 'heavy_melee',
    range: 1.7,
    damage: 18,
    attackInterval: 2.4,
    windupDuration: 0.65,
    commitDuration: 0.18,
    countsTowardCommonCap: true,
  },
  desatador: {
    kind: 'desatador',
    roleLabel: 'Passo Desatado',
    attackMode: 'melee',
    range: 1.55,
    damage: 9,
    attackInterval: 1.7,
    windupDuration: 0.4,
    commitDuration: 0.12,
    countsTowardCommonCap: true,
  },
  quebra_selo: {
    kind: 'quebra_selo',
    roleLabel: 'Ruptura de Aura',
    attackMode: 'melee',
    range: 1.55,
    damage: 12,
    attackInterval: 2.2,
    windupDuration: 0.6,
    commitDuration: 0.16,
    countsTowardCommonCap: true,
  },
  rastreiro: {
    kind: 'rastreiro',
    roleLabel: 'Mira Distante',
    attackMode: 'ranged',
    range: 2.85,
    damage: 12,
    attackInterval: 2.8,
    windupDuration: 0.9,
    commitDuration: 0.15,
    projectileSpeed: 6.5,
    countsTowardCommonCap: true,
  },
} as const satisfies Record<EnemyKind, EnemyAttackProfile>;

export const SUSSURIO_HEAL_CONFIG = {
  baseHp: 108,
  speed: 0.064,
  armor: 0.08,
  rewardGold: 10,
  rewardXp: 34,
  scale: 0.96,
  range: 2.45,
  cooldownSeconds: 3.4,
  windupDuration: 0.9,
  healRatio: 0.18,
  minHealFlat: 14,
  maxHealFlat: 65,
  targetAntiStackWindowSeconds: 2.8,
  maxStacksPerWindow: 1,
} as const;

export const CASCALHO_SPLIT_CONFIG = {
  baseHp: 148,
  speed: 0.052,
  armor: 0.24,
  rewardGold: 11,
  rewardXp: 36,
  scale: 1.08,
  fragmentCount: 2,
  fragmentHpRatio: 0.34,
  fragmentMinHp: 18,
  fragmentSpeed: 0.082,
  fragmentArmor: 0.12,
  fragmentScale: 0.62,
  pathOffsetStep: 0.018,
} as const;

export const BERRANTEIRO_ABILITY_CONFIG = {
  baseHp: 98,
  speed: 0.06,
  armor: 0.06,
  rewardGold: 11,
  rewardXp: 34,
  scale: 1.02,
  radius: 1.8,
  cooldownSeconds: 8.0,
  initialCooldownSeconds: 1.2,
  windupDuration: 0.85,
  cadenceReduction: 0.2,
  debuffDuration: 1.75,
} as const;

export const ESCUDECO_SHIELD_CONFIG = {
  baseHp: 132,
  speed: 0.052,
  armor: 0.12,
  rewardGold: 12,
  rewardXp: 38,
  scale: 1.08,
  shieldRatioOfMaxHp: 0.3,
  frontalDamageBlockRatio: 0.4,
  frontalConeDegrees: 110,
} as const;

export const DESATADOR_CC_RESIST_CONFIG = {
  baseHp: 92,
  speed: 0.07,
  armor: 0.04,
  rewardGold: 10,
  rewardXp: 32,
  scale: 0.96,
  slowReductionRatio: 0.3,
  rootDurationReductionRatio: 0.4,
} as const;

export const QUEBRA_SELO_ABILITY_CONFIG = {
  baseHp: 110,
  speed: 0.058,
  armor: 0.08,
  rewardGold: 13,
  rewardXp: 40,
  scale: 1.05,
  radius: 1.8,
  cooldownSeconds: 10.0,
  initialCooldownSeconds: 1.4,
  windupDuration: 0.9,
  auraEffectivenessReduction: 0.4,
  interferenceDuration: 2.0,
} as const;

export const RASTREIRO_TARGET_CONFIG = {
  baseHp: 86,
  speed: 0.072,
  armor: 0.04,
  rewardGold: 12,
  rewardXp: 36,
  scale: 0.98,
  projectileColor: '#fde047',
} as const;

export interface EnemyAiStageBandConfig {
  band: 1 | 2 | 3 | 4 | 5;
  initialDelayMult: number;
  abilityCooldownMult: number;
  attackCooldownMult: number;
  healCooldownMult: number;
  abilityRevalidateTolerance: number;
  abilityCancelRecoverySeconds: number;
  attackCancelRecoverySeconds: number;
}

const ENEMY_AI_STAGE_BANDS: Readonly<Record<1 | 2 | 3 | 4 | 5, EnemyAiStageBandConfig>> = {
  1: {
    band: 1,
    initialDelayMult: 1.0,
    abilityCooldownMult: 1.0,
    attackCooldownMult: 1.0,
    healCooldownMult: 1.0,
    abilityRevalidateTolerance: 1.05,
    abilityCancelRecoverySeconds: 0.45,
    attackCancelRecoverySeconds: 0.35,
  },
  2: {
    band: 2,
    initialDelayMult: 0.9,
    abilityCooldownMult: 0.94,
    attackCooldownMult: 0.95,
    healCooldownMult: 0.94,
    abilityRevalidateTolerance: 1.05,
    abilityCancelRecoverySeconds: 0.4,
    attackCancelRecoverySeconds: 0.32,
  },
  3: {
    band: 3,
    initialDelayMult: 0.8,
    abilityCooldownMult: 0.88,
    attackCooldownMult: 0.9,
    healCooldownMult: 0.88,
    abilityRevalidateTolerance: 1.05,
    abilityCancelRecoverySeconds: 0.38,
    attackCancelRecoverySeconds: 0.3,
  },
  4: {
    band: 4,
    initialDelayMult: 0.7,
    abilityCooldownMult: 0.82,
    attackCooldownMult: 0.85,
    healCooldownMult: 0.82,
    abilityRevalidateTolerance: 1.05,
    abilityCancelRecoverySeconds: 0.35,
    attackCancelRecoverySeconds: 0.28,
  },
  5: {
    band: 5,
    initialDelayMult: 0.6,
    abilityCooldownMult: 0.76,
    attackCooldownMult: 0.8,
    healCooldownMult: 0.76,
    abilityRevalidateTolerance: 1.05,
    abilityCancelRecoverySeconds: 0.32,
    attackCancelRecoverySeconds: 0.25,
  },
};

export function getEnemyAiStageBandConfig(
  stageMapIndex: number,
): EnemyAiStageBandConfig {
  if (stageMapIndex <= 10) return ENEMY_AI_STAGE_BANDS[1];
  if (stageMapIndex <= 20) return ENEMY_AI_STAGE_BANDS[2];
  if (stageMapIndex <= 30) return ENEMY_AI_STAGE_BANDS[3];
  if (stageMapIndex <= 40) return ENEMY_AI_STAGE_BANDS[4];
  return ENEMY_AI_STAGE_BANDS[5];
}

export const MAX_COMMON_ATTACKERS_PER_TOWER = 2;
export const ENEMY_PATH_MIN_SEPARATION = 0.022;

export const WAVE_RECOVERY_LIVING_RATIO = 0.35;
export const WAVE_REVIVE_INCAPACITATED_RATIO = 0.55;
export const LOW_HP_ALERT_RATIO = 0.35;

export const RECALL_REFUND_RATIO = 0.45;
export const DUPLICATE_CAPTURE_XP = 65;
export const DUPLICATE_CAPTURE_GOLD = 15;

export const ENEMY_HP_WAVE_STEP = 0.42;
export const ENEMY_HP_STAGE_STEP = 0.04;
export const ENEMY_ATTACK_WAVE_STEP = 0.14;
export const ENEMY_ATTACK_STAGE_STEP = 0.025;

export const GUARDIAN_CLASS_BASE_HP = {
  'Caçador de Pesados': 210,
  'Ataque em Área': 160,
  Atirador: 125,
  'Suporte de Campo': 110,
} as const satisfies Record<UnitClass, number>;

export const GUARDIAN_STAR_HP_MULT = {
  1: 1.0,
  2: 1.25,
  3: 1.55,
} as const satisfies Record<1 | 2 | 3, number>;

export const GUARDIAN_COST_HP_BASELINE = 70;
export const GUARDIAN_COST_HP_WEIGHT = 0.35;
export const GUARDIAN_TANK_BONUS_HP = 25;
