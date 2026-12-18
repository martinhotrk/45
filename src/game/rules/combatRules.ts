import { CAPTURE_HP_THRESHOLD, STAGES } from '../constants';
import {
  BERRANTEIRO_ABILITY_CONFIG,
  CASCALHO_SPLIT_CONFIG,
  DESATADOR_CC_RESIST_CONFIG,
  ENEMY_HP_STAGE_STEP,
  ENEMY_HP_WAVE_STEP,
  ESCUDECO_SHIELD_CONFIG,
  getEnemyAiStageBandConfig,
  QUEBRA_SELO_ABILITY_CONFIG,
  RASTREIRO_TARGET_CONFIG,
  SUSSURIO_HEAL_CONFIG,
} from '../data/enemyCombatConfig';
import type {
  CharacterDef,
  EnemyInstance,
  EnemyKind,
  StageId,
  TargetingMode,
} from '../../types/game';
import { samplePathPosition } from './placementRules';

export const RASANTE_DEFAULT_MAX_BONUS = 0.75;
export const VEIL_INCOMING_AMP_CAP = 0.6;
export const FOCUS_STACK_MAX = 4;
export const FOCUS_STACK_BONUS = 0.35;

export function isEnemyInRange(
  towerX: number,
  towerZ: number,
  enemyX: number,
  enemyZ: number,
  range: number,
): boolean {
  const dx = enemyX - towerX;
  const dz = enemyZ - towerZ;
  return dx * dx + dz * dz <= range * range + 1e-6;
}

export function selectTargetEnemy(
  enemies: EnemyInstance[],
  slotX: number,
  slotZ: number,
  range: number,
  targeting: TargetingMode,
): EnemyInstance | null {
  let chosen: EnemyInstance | null = null;
  let bestScore = -Infinity;

  for (const enemy of enemies) {
    if (enemy.fainting || enemy.hp <= 0) continue;
    if (!isEnemyInRange(slotX, slotZ, enemy.x, enemy.z, range)) continue;
    const dist = Math.hypot(enemy.x - slotX, enemy.z - slotZ);

    let score = 0;
    if (targeting === 'first') {
      score = enemy.pathProgress;
    } else if (targeting === 'last') {
      score = -enemy.pathProgress;
    } else if (targeting === 'strong') {
      score = enemy.hp * 10 + enemy.pathProgress;
    } else {
      score = -dist;
    }

    if (score > bestScore) {
      bestScore = score;
      chosen = enemy;
    }
  }

  return chosen;
}

export function getAttackEffectiveness(
  def: CharacterDef,
  enemy: Pick<EnemyInstance, 'armor' | 'kind'>,
): 'super' | 'resist' | 'normal' {
  const isArmoredOrBoss = enemy.armor >= 0.25 || enemy.kind === 'boss';
  if (isArmoredOrBoss && def.armorShredBonus && def.armorShredBonus >= 0.4) {
    return 'super';
  }
  if (
    enemy.kind === 'wisp' &&
    (def.elementLabel === 'Místico' || def.elementLabel === 'Elétrico')
  ) {
    return 'super';
  }
  if (enemy.kind === 'scout' && def.elementLabel === 'Fogo') {
    return 'super';
  }
  if (isArmoredOrBoss && !def.armorShredBonus) {
    return 'resist';
  }
  return 'normal';
}

export function computeRasanteDistanceMultiplier(
  distance: number,
  maxRange: number,
  maxBonus = RASANTE_DEFAULT_MAX_BONUS,
): number {
  if (maxRange <= 0) return 1;
  const ratio = Math.min(1, Math.max(0, distance / maxRange));
  return 1 + ratio * maxBonus;
}

export function computeDamageAgainstEnemy(
  rawDamage: number,
  def: CharacterDef,
  enemy: Pick<EnemyInstance, 'armor' | 'kind'> & {
    armorStripTimer?: number;
    focusStacks?: number;
    stunTimer?: number;
    stunType?: 'stun' | 'freeze' | 'root';
    veilDamageAmpTimer?: number;
    veilDamageAmp?: number;
    targetMarkTimer?: number;
    targetMarkBonus?: number;
  },
  isSpecial: boolean,
  options?: {
    distanceToTarget?: number;
    effectiveRange?: number;
    allowRasante?: boolean;
  },
): number {
  const isArmorStripped = (enemy.armorStripTimer ?? 0) > 0;
  const baseArmor = isArmorStripped ? 0 : enemy.armor;

  const specialMult = isSpecial ? 1.65 : 1.0;
  const tankBonus =
    def.armorShredBonus && (enemy.armor >= 0.15 || enemy.kind === 'boss')
      ? 1 + def.armorShredBonus
      : 1;
  const effectiveArmor = def.armorShredBonus ? baseArmor * 0.35 : baseArmor;

  const focusMult =
    enemy.focusStacks && enemy.focusStacks > 0
      ? 1 + Math.min(FOCUS_STACK_MAX, enemy.focusStacks) * FOCUS_STACK_BONUS
      : 1.0;

  const rasanteMult =
    isSpecial &&
    options?.allowRasante !== false &&
    def.specialPower?.kind === 'rasante' &&
    options?.distanceToTarget !== undefined &&
    options?.effectiveRange !== undefined
      ? computeRasanteDistanceMultiplier(
          options.distanceToTarget,
          options.effectiveRange,
          def.specialPower.distanceBonusMax ?? RASANTE_DEFAULT_MAX_BONUS,
        )
      : 1.0;

  // Véu: dano sofrido aumentado de todas as fontes (efeito não acumulável)
  const veilMult =
    (enemy.veilDamageAmpTimer ?? 0) > 0 && (enemy.veilDamageAmp ?? 0) > 0
      ? 1 + Math.min(VEIL_INCOMING_AMP_CAP, enemy.veilDamageAmp ?? 0)
      : 1.0;

  // Marcação de Alvo (Penumbrim): amplifica dano sofrido enquanto marcada
  const markMult =
    (enemy.targetMarkTimer ?? 0) > 0 && (enemy.targetMarkBonus ?? 0) > 0
      ? 1 + Math.min(0.45, enemy.targetMarkBonus ?? 0)
      : 1.0;

  const mitigated =
    rawDamage *
    specialMult *
    tankBonus *
    focusMult *
    rasanteMult *
    veilMult *
    markMult *
    (1 - effectiveArmor);

  return Math.max(2, Math.round(mitigated));
}

export function isFrontalHitOnEnemy(
  enemy: Pick<EnemyInstance, 'x' | 'z' | 'yaw' | 'travelYaw'>,
  attackerX: number,
  attackerZ: number,
  coneDegrees = ESCUDECO_SHIELD_CONFIG.frontalConeDegrees,
): boolean {
  const facingYaw = enemy.travelYaw ?? enemy.yaw;
  const dx = attackerX - enemy.x;
  const dz = attackerZ - enemy.z;
  const len = Math.hypot(dx, dz);
  if (len < 1e-5) return true;
  const fwdX = Math.sin(facingYaw);
  const fwdZ = Math.cos(facingYaw);
  const dot = (dx / len) * fwdX + (dz / len) * fwdZ;
  const cosHalfCone = Math.cos(((coneDegrees * 0.5) * Math.PI) / 180);
  return dot >= cosHalfCone;
}

export function resolveEscudecoShieldBlock(
  rawDamage: number,
  enemy: Pick<EnemyInstance, 'kind' | 'x' | 'z' | 'yaw' | 'travelYaw' | 'shieldHp'>,
  attackerX: number,
  attackerZ: number,
  isDirectAttack: boolean,
): {
  rawAfterBlock: number;
  blockedAmount: number;
  wasBlocked: boolean;
  shattered: boolean;
} {
  const available = Math.max(0, enemy.shieldHp ?? 0);
  if (!isDirectAttack || enemy.kind !== 'escudeco' || available <= 0) {
    return {
      rawAfterBlock: rawDamage,
      blockedAmount: 0,
      wasBlocked: false,
      shattered: false,
    };
  }
  if (!isFrontalHitOnEnemy(enemy, attackerX, attackerZ)) {
    return {
      rawAfterBlock: rawDamage,
      blockedAmount: 0,
      wasBlocked: false,
      shattered: false,
    };
  }
  const desiredBlock = Math.max(
    1,
    Math.round(rawDamage * ESCUDECO_SHIELD_CONFIG.frontalDamageBlockRatio),
  );
  const blockedAmount = Math.min(available, desiredBlock);
  const nextShield = Math.max(0, available - blockedAmount);
  enemy.shieldHp = nextShield;
  return {
    rawAfterBlock: Math.max(1, rawDamage - blockedAmount),
    blockedAmount,
    wasBlocked: blockedAmount > 0,
    shattered: available > 0 && nextShield <= 0,
  };
}

export function getEffectiveSlowForEnemy(
  enemy: Pick<EnemyInstance, 'kind'>,
  rawSlow: number,
): number {
  if (rawSlow <= 0) return 0;
  if (enemy.kind === 'desatador') {
    return Number(
      (rawSlow * (1 - DESATADOR_CC_RESIST_CONFIG.slowReductionRatio)).toFixed(4),
    );
  }
  return rawSlow;
}

export const ROOT_POST_IMMUNITY_SECONDS = 3.4;

export function getEffectiveRootDurationForEnemy(
  enemy: Pick<EnemyInstance, 'kind'>,
  rawRootDuration: number,
): number {
  if (rawRootDuration <= 0) return 0;
  if (enemy.kind === 'desatador') {
    return Number(
      (
        rawRootDuration *
        (1 - DESATADOR_CC_RESIST_CONFIG.rootDurationReductionRatio)
      ).toFixed(4),
    );
  }
  return rawRootDuration;
}

export function tryApplyRootToEnemy(
  enemy: EnemyInstance,
  rawRootDuration: number,
  immunityWindowSeconds = ROOT_POST_IMMUNITY_SECONDS,
): { applied: boolean; effectiveDuration: number } {
  if (rawRootDuration <= 0) {
    return { applied: false, effectiveDuration: 0 };
  }
  if (enemy.stunType === 'root' && (enemy.stunTimer ?? 0) > 0) {
    return { applied: false, effectiveDuration: 0 };
  }
  if ((enemy.rootImmunityTimer ?? 0) > 0) {
    return { applied: false, effectiveDuration: 0 };
  }

  const effectiveDuration = getEffectiveRootDurationForEnemy(
    enemy,
    rawRootDuration,
  );
  if (effectiveDuration <= 0) {
    return { applied: false, effectiveDuration: 0 };
  }

  enemy.stunTimer = Math.max(enemy.stunTimer ?? 0, effectiveDuration);
  enemy.stunType = 'root';
  enemy.rootImmunityTimer = Number(
    (effectiveDuration + immunityWindowSeconds).toFixed(4),
  );
  return { applied: true, effectiveDuration };
}

export const CAPTURABLE_ENEMY_KINDS: ReadonlySet<EnemyKind> = new Set([
  'scout',
  'wisp',
  'armored',
]);

export function isEnemyKindCapturable(kind: EnemyKind): boolean {
  return CAPTURABLE_ENEMY_KINDS.has(kind);
}

export function canCaptureEnemy(
  enemy: Pick<EnemyInstance, 'hp' | 'maxHp' | 'fainting' | 'kind' | 'captured'>,
  captureCharges: number,
): boolean {
  if (captureCharges <= 0) return false;
  if (enemy.fainting || enemy.captured) return false;
  if (!isEnemyKindCapturable(enemy.kind)) return false;
  if (enemy.hp <= 0 || enemy.maxHp <= 0) return false;
  return enemy.hp / enemy.maxHp <= CAPTURE_HP_THRESHOLD;
}

export function createEnemyForWave(
  kind: EnemyKind,
  waveNumber: number,
  uid: string,
  stageId: StageId = 'kenney-valley',
): EnemyInstance {
  const stageMapIndex = STAGES[stageId]?.mapIndex ?? 1;
  const aiBand = getEnemyAiStageBandConfig(stageMapIndex);
  const waveScale = 1 + (waveNumber - 1) * ENEMY_HP_WAVE_STEP;
  const stageScale = 1 + Math.max(0, stageMapIndex - 1) * ENEMY_HP_STAGE_STEP;
  const totalScale = waveScale * stageScale;
  const start = samplePathPosition(0, stageId);

  const baseAttackFields = {
    attackPhase: 'moving' as const,
    attackTargetSlotId: null,
    attackTargetUnitId: null,
    attackTimer: 0,
    attackCooldown: 0,
  };

  if (kind === 'scout') {
    const hp = Math.round(72 * totalScale);
    return {
      id: uid,
      kind,
      name: 'Tiquim',
      characterDefId: 'tiquim-cap',
      archetype: 'enemy_scout',
      hp,
      maxHp: hp,
      speed: 0.088,
      armor: 0.04,
      rewardGold: 7,
      rewardXp: 24,
      pathProgress: 0,
      x: start.x,
      y: start.y,
      z: start.z,
      yaw: start.yaw,
      slowTimer: 0,
      slowFactor: 0,
      poisonTimer: 0,
      poisonDps: 0,
      ...baseAttackFields,
      fainting: false,
      faintTimer: 0,
      hitFlashTimer: 0,
      primaryColor: '#a855f7',
      accentColor: '#581c87',
      scale: 0.92,
    };
  }

  if (kind === 'wisp') {
    const hp = Math.round(92 * totalScale);
    return {
      id: uid,
      kind,
      name: 'Assovio',
      characterDefId: 'assovio-cap',
      archetype: 'enemy_wisp',
      hp,
      maxHp: hp,
      speed: 0.074,
      armor: 0.1,
      rewardGold: 9,
      rewardXp: 30,
      pathProgress: 0,
      x: start.x,
      y: start.y,
      z: start.z,
      yaw: start.yaw,
      slowTimer: 0,
      slowFactor: 0,
      poisonTimer: 0,
      poisonDps: 0,
      ...baseAttackFields,
      fainting: false,
      faintTimer: 0,
      hitFlashTimer: 0,
      primaryColor: '#6366f1',
      accentColor: '#312e81',
      scale: 0.96,
    };
  }

  if (kind === 'armored') {
    const hp = Math.round(175 * totalScale);
    return {
      id: uid,
      kind,
      name: 'Lajota',
      characterDefId: 'lajota-cap',
      archetype: 'enemy_armored',
      hp,
      maxHp: hp,
      speed: 0.048,
      armor: 0.36,
      rewardGold: 12,
      rewardXp: 42,
      pathProgress: 0,
      x: start.x,
      y: start.y,
      z: start.z,
      yaw: start.yaw,
      slowTimer: 0,
      slowFactor: 0,
      poisonTimer: 0,
      poisonDps: 0,
      ...baseAttackFields,
      fainting: false,
      faintTimer: 0,
      hitFlashTimer: 0,
      primaryColor: '#94a3b8',
      accentColor: '#475569',
      scale: 1.12,
    };
  }

  if (kind === 'healer') {
    const hp = Math.round(SUSSURIO_HEAL_CONFIG.baseHp * totalScale);
    return {
      id: uid,
      kind,
      name: 'Sussúrio',
      characterDefId: 'sussurio',
      archetype: 'enemy_healer',
      hp,
      maxHp: hp,
      speed: SUSSURIO_HEAL_CONFIG.speed,
      armor: SUSSURIO_HEAL_CONFIG.armor,
      rewardGold: SUSSURIO_HEAL_CONFIG.rewardGold,
      rewardXp: SUSSURIO_HEAL_CONFIG.rewardXp,
      pathProgress: 0,
      x: start.x,
      y: start.y,
      z: start.z,
      yaw: start.yaw,
      slowTimer: 0,
      slowFactor: 0,
      poisonTimer: 0,
      poisonDps: 0,
      ...baseAttackFields,
      healPhase: 'idle',
      healTargetEnemyId: null,
      healTimer: 0,
      healCooldown: Number((0.9 * aiBand.initialDelayMult).toFixed(2)),
      fainting: false,
      faintTimer: 0,
      hitFlashTimer: 0,
      primaryColor: '#10b981',
      accentColor: '#065f46',
      scale: SUSSURIO_HEAL_CONFIG.scale,
    };
  }

  if (kind === 'splitter') {
    const hp = Math.round(CASCALHO_SPLIT_CONFIG.baseHp * totalScale);
    return {
      id: uid,
      kind,
      name: 'Cascalho',
      characterDefId: 'cascalho',
      archetype: 'enemy_splitter',
      hp,
      maxHp: hp,
      speed: CASCALHO_SPLIT_CONFIG.speed,
      armor: CASCALHO_SPLIT_CONFIG.armor,
      rewardGold: CASCALHO_SPLIT_CONFIG.rewardGold,
      rewardXp: CASCALHO_SPLIT_CONFIG.rewardXp,
      pathProgress: 0,
      x: start.x,
      y: start.y,
      z: start.z,
      yaw: start.yaw,
      slowTimer: 0,
      slowFactor: 0,
      poisonTimer: 0,
      poisonDps: 0,
      ...baseAttackFields,
      isFragment: false,
      fainting: false,
      faintTimer: 0,
      hitFlashTimer: 0,
      primaryColor: '#d97706',
      accentColor: '#78350f',
      scale: CASCALHO_SPLIT_CONFIG.scale,
    };
  }

  if (kind === 'splitter_fragment') {
    const hp = Math.max(
      CASCALHO_SPLIT_CONFIG.fragmentMinHp,
      Math.round(
        CASCALHO_SPLIT_CONFIG.baseHp *
          totalScale *
          CASCALHO_SPLIT_CONFIG.fragmentHpRatio,
      ),
    );
    return {
      id: uid,
      kind,
      name: 'Fragmento de Cascalho',
      characterDefId: 'cascalho-frag',
      archetype: 'enemy_fragment',
      hp,
      maxHp: hp,
      speed: CASCALHO_SPLIT_CONFIG.fragmentSpeed,
      armor: CASCALHO_SPLIT_CONFIG.fragmentArmor,
      rewardGold: 0,
      rewardXp: 0,
      pathProgress: 0,
      x: start.x,
      y: start.y,
      z: start.z,
      yaw: start.yaw,
      slowTimer: 0,
      slowFactor: 0,
      poisonTimer: 0,
      poisonDps: 0,
      ...baseAttackFields,
      isFragment: true,
      fainting: false,
      faintTimer: 0,
      hitFlashTimer: 0,
      primaryColor: '#f59e0b',
      accentColor: '#92400e',
      scale: CASCALHO_SPLIT_CONFIG.fragmentScale,
    };
  }

  if (kind === 'berranteiro') {
    const hp = Math.round(BERRANTEIRO_ABILITY_CONFIG.baseHp * totalScale);
    return {
      id: uid,
      kind,
      name: 'Berranteiro',
      characterDefId: 'berranteiro',
      archetype: 'enemy_berranteiro',
      hp,
      maxHp: hp,
      speed: BERRANTEIRO_ABILITY_CONFIG.speed,
      armor: BERRANTEIRO_ABILITY_CONFIG.armor,
      rewardGold: BERRANTEIRO_ABILITY_CONFIG.rewardGold,
      rewardXp: BERRANTEIRO_ABILITY_CONFIG.rewardXp,
      pathProgress: 0,
      x: start.x,
      y: start.y,
      z: start.z,
      yaw: start.yaw,
      travelYaw: start.yaw,
      slowTimer: 0,
      slowFactor: 0,
      poisonTimer: 0,
      poisonDps: 0,
      ...baseAttackFields,
      abilityPhase: 'idle',
      abilityCooldown: Number(
        (
          BERRANTEIRO_ABILITY_CONFIG.initialCooldownSeconds *
          aiBand.initialDelayMult
        ).toFixed(2),
      ),
      abilityWarningTimer: 0,
      fainting: false,
      faintTimer: 0,
      hitFlashTimer: 0,
      primaryColor: '#4a306d',
      accentColor: '#d9a441',
      scale: BERRANTEIRO_ABILITY_CONFIG.scale,
    };
  }

  if (kind === 'escudeco') {
    const hp = Math.round(ESCUDECO_SHIELD_CONFIG.baseHp * totalScale);
    const shieldMaxHp = Math.max(
      1,
      Math.round(hp * ESCUDECO_SHIELD_CONFIG.shieldRatioOfMaxHp),
    );
    return {
      id: uid,
      kind,
      name: 'Escudeco',
      characterDefId: 'escudeco',
      archetype: 'enemy_escudeco',
      hp,
      maxHp: hp,
      shieldHp: shieldMaxHp,
      shieldMaxHp,
      shieldFlashTimer: 0,
      speed: ESCUDECO_SHIELD_CONFIG.speed,
      armor: ESCUDECO_SHIELD_CONFIG.armor,
      rewardGold: ESCUDECO_SHIELD_CONFIG.rewardGold,
      rewardXp: ESCUDECO_SHIELD_CONFIG.rewardXp,
      pathProgress: 0,
      x: start.x,
      y: start.y,
      z: start.z,
      yaw: start.yaw,
      travelYaw: start.yaw,
      slowTimer: 0,
      slowFactor: 0,
      poisonTimer: 0,
      poisonDps: 0,
      ...baseAttackFields,
      fainting: false,
      faintTimer: 0,
      hitFlashTimer: 0,
      primaryColor: '#55606e',
      accentColor: '#f5b935',
      scale: ESCUDECO_SHIELD_CONFIG.scale,
    };
  }

  if (kind === 'desatador') {
    const hp = Math.round(DESATADOR_CC_RESIST_CONFIG.baseHp * totalScale);
    return {
      id: uid,
      kind,
      name: 'Desatador',
      characterDefId: 'desatador',
      archetype: 'enemy_desatador',
      hp,
      maxHp: hp,
      ccEscapeFlashTimer: 0,
      speed: DESATADOR_CC_RESIST_CONFIG.speed,
      armor: DESATADOR_CC_RESIST_CONFIG.armor,
      rewardGold: DESATADOR_CC_RESIST_CONFIG.rewardGold,
      rewardXp: DESATADOR_CC_RESIST_CONFIG.rewardXp,
      pathProgress: 0,
      x: start.x,
      y: start.y,
      z: start.z,
      yaw: start.yaw,
      travelYaw: start.yaw,
      slowTimer: 0,
      slowFactor: 0,
      poisonTimer: 0,
      poisonDps: 0,
      ...baseAttackFields,
      fainting: false,
      faintTimer: 0,
      hitFlashTimer: 0,
      primaryColor: '#6b7d72',
      accentColor: '#9f95c4',
      scale: DESATADOR_CC_RESIST_CONFIG.scale,
    };
  }

  if (kind === 'quebra_selo') {
    const hp = Math.round(QUEBRA_SELO_ABILITY_CONFIG.baseHp * totalScale);
    return {
      id: uid,
      kind,
      name: 'Quebra-selo',
      characterDefId: 'quebra_selo',
      archetype: 'enemy_quebra_selo',
      hp,
      maxHp: hp,
      speed: QUEBRA_SELO_ABILITY_CONFIG.speed,
      armor: QUEBRA_SELO_ABILITY_CONFIG.armor,
      rewardGold: QUEBRA_SELO_ABILITY_CONFIG.rewardGold,
      rewardXp: QUEBRA_SELO_ABILITY_CONFIG.rewardXp,
      pathProgress: 0,
      x: start.x,
      y: start.y,
      z: start.z,
      yaw: start.yaw,
      travelYaw: start.yaw,
      slowTimer: 0,
      slowFactor: 0,
      poisonTimer: 0,
      poisonDps: 0,
      ...baseAttackFields,
      abilityPhase: 'idle',
      abilityCooldown: Number(
        (
          QUEBRA_SELO_ABILITY_CONFIG.initialCooldownSeconds *
          aiBand.initialDelayMult
        ).toFixed(2),
      ),
      abilityWarningTimer: 0,
      fainting: false,
      faintTimer: 0,
      hitFlashTimer: 0,
      primaryColor: '#5c4b82',
      accentColor: '#f5b935',
      scale: QUEBRA_SELO_ABILITY_CONFIG.scale,
    };
  }

  if (kind === 'rastreiro') {
    const hp = Math.round(RASTREIRO_TARGET_CONFIG.baseHp * totalScale);
    return {
      id: uid,
      kind,
      name: 'Rastreiro',
      characterDefId: 'rastreiro',
      archetype: 'enemy_rastreiro',
      hp,
      maxHp: hp,
      speed: RASTREIRO_TARGET_CONFIG.speed,
      armor: RASTREIRO_TARGET_CONFIG.armor,
      rewardGold: RASTREIRO_TARGET_CONFIG.rewardGold,
      rewardXp: RASTREIRO_TARGET_CONFIG.rewardXp,
      pathProgress: 0,
      x: start.x,
      y: start.y,
      z: start.z,
      yaw: start.yaw,
      travelYaw: start.yaw,
      slowTimer: 0,
      slowFactor: 0,
      poisonTimer: 0,
      poisonDps: 0,
      ...baseAttackFields,
      fainting: false,
      faintTimer: 0,
      hitFlashTimer: 0,
      primaryColor: '#3f6e4e',
      accentColor: '#d9a441',
      scale: RASTREIRO_TARGET_CONFIG.scale,
    };
  }

  const hp = Math.round(520 * totalScale);
  return {
    id: uid,
    kind: 'boss',
    name: 'Bordão',
    characterDefId: 'bordao',
    archetype: 'enemy_boss',
    hp,
    maxHp: hp,
    speed: 0.036,
    armor: 0.42,
    rewardGold: 40,
    rewardXp: 110,
    pathProgress: 0,
    x: start.x,
    y: start.y,
    z: start.z,
    yaw: start.yaw,
    travelYaw: start.yaw,
    slowTimer: 0,
    slowFactor: 0,
    poisonTimer: 0,
    poisonDps: 0,
    ...baseAttackFields,
    fainting: false,
    faintTimer: 0,
    hitFlashTimer: 0,
    primaryColor: '#16a34a',
    accentColor: '#14532d',
    scale: 1.38,
  };
}

export function createCascalhoFragments(
  parent: EnemyInstance,
  uid1: string,
  uid2: string,
  stageId: StageId,
): EnemyInstance[] {
  const baseProgress = Math.min(0.94, Math.max(0.02, parent.pathProgress));
  const offsets = [
    Math.max(0.01, baseProgress - CASCALHO_SPLIT_CONFIG.pathOffsetStep),
    Math.min(0.95, baseProgress + CASCALHO_SPLIT_CONFIG.pathOffsetStep),
  ];
  const uids = [uid1, uid2];
  const hp = Math.max(
    CASCALHO_SPLIT_CONFIG.fragmentMinHp,
    Math.round(parent.maxHp * CASCALHO_SPLIT_CONFIG.fragmentHpRatio),
  );

  return offsets.map((prog, idx) => {
    const pos = samplePathPosition(prog, stageId);
    return {
      id: uids[idx],
      kind: 'splitter_fragment',
      name: 'Fragmento de Cascalho',
      characterDefId: 'cascalho-frag',
      archetype: 'enemy_fragment',
      hp,
      maxHp: hp,
      speed: CASCALHO_SPLIT_CONFIG.fragmentSpeed,
      armor: CASCALHO_SPLIT_CONFIG.fragmentArmor,
      rewardGold: 0,
      rewardXp: 0,
      pathProgress: prog,
      x: pos.x,
      y: pos.y,
      z: pos.z,
      yaw: pos.yaw,
      slowTimer: 0,
      slowFactor: 0,
      poisonTimer: 0,
      poisonDps: 0,
      attackPhase: 'moving',
      attackTargetSlotId: null,
      attackTargetUnitId: null,
      attackTimer: 0,
      attackCooldown: 0.35,
      isFragment: true,
      fainting: false,
      faintTimer: 0,
      hitFlashTimer: 0,
      primaryColor: '#f59e0b',
      accentColor: '#92400e',
      scale: CASCALHO_SPLIT_CONFIG.fragmentScale,
    };
  });
}

export function getEnemyLeakLives(
  kind: EnemyKind,
  waveIndex: number,
  totalWaves: number,
): number {
  const isFinalPart =
    totalWaves > 1 && waveIndex >= Math.max(1, Math.floor((totalWaves * 2) / 3));

  if (kind === 'boss') return isFinalPart ? 5 : 4;
  if (kind === 'armored') return isFinalPart ? 3 : 2;
  if (kind === 'splitter' || kind === 'escudeco') return 2;
  return 1;
}
