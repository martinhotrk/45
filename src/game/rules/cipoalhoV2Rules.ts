import {
  CIPOALHO_CHARACTER_ID,
  CIPOALHO_V2_BASE_POWER,
  CIPOALHO_V2_COCOON_CONFIG,
  CIPOALHO_V2_EVOLUTION,
  CIPOALHO_V2_EVOLUTION_ID,
  CIPOALHO_V2_MIN_FORM_LEVEL,
} from '../data/cipoalhoV2Config';
import {
  LAMPARIM_CHARACTER_ID,
  LAMPARIM_V2_EVOLUTION,
  LAMPARIM_V2_MIN_FORM_LEVEL,
} from '../data/lamparimV2Config';
import { isEnemyKindCapturable, selectTargetEnemy } from './combatRules';
import { getOrInitGuardianHealth } from './guardianCombatRules';
import { pushParticleBurst } from '../simulation/particles';
import { pushPowerVfx } from '../simulation/powerVfx';
import type { SimState, SimStepCallbacks } from '../simulation/types';
import type {
  CharacterDef,
  EnemyInstance,
  OwnedUnit,
  PlacedTower,
  PowerEvolutionConfig,
} from '../../types/game';

const CAST_ANIM_LOCK_SECONDS = 0.45;
const LINK_EXPIRY_RESET = 0;

export function isCipoalhoV2Active(
  activeForms?: Record<string, number>,
): boolean {
  return (activeForms?.[CIPOALHO_CHARACTER_ID] ?? 1) >= CIPOALHO_V2_MIN_FORM_LEVEL;
}

export function getEffectivePowerEvolution(
  def: CharacterDef,
  activeForms?: Record<string, number>,
): PowerEvolutionConfig | undefined {
  if (def.id === CIPOALHO_CHARACTER_ID && isCipoalhoV2Active(activeForms)) {
    return CIPOALHO_V2_EVOLUTION;
  }
  if (
    def.id === LAMPARIM_CHARACTER_ID &&
    (activeForms?.[LAMPARIM_CHARACTER_ID] ?? 1) >= LAMPARIM_V2_MIN_FORM_LEVEL
  ) {
    return LAMPARIM_V2_EVOLUTION;
  }
  return def.powerEvolution;
}

export function clearVineLink(s: SimState, enemy: EnemyInstance): void {
  const partnerId = enemy.vineLinkPartnerId;
  enemy.vineLinkPartnerId = null;
  enemy.vineLinkTimer = LINK_EXPIRY_RESET;
  enemy.vineLinkSourceUnitId = undefined;

  if (!partnerId) return;
  const partner = s.enemies.find((e) => e.id === partnerId);
  if (partner && partner.vineLinkPartnerId === enemy.id) {
    partner.vineLinkPartnerId = null;
    partner.vineLinkTimer = LINK_EXPIRY_RESET;
    partner.vineLinkSourceUnitId = undefined;
  }
}

function clearCocoonFields(enemy: EnemyInstance): void {
  enemy.cocoonTimer = 0;
  enemy.cocoonAccumulatedDamage = 0;
  enemy.cocoonBurstRatio = 0;
  enemy.cocoonMaxBurstDamage = 0;
  enemy.cocoonSourceUnitId = undefined;
  enemy.cocoonBurstRadius = 0;
}

function recordDamageSourceIfMissing(
  enemy: EnemyInstance,
  unitInstanceId?: string,
): void {
  if (!unitInstanceId) return;
  if (!enemy.damagedByUnitIds) {
    enemy.damagedByUnitIds = [unitInstanceId];
    return;
  }
  if (!enemy.damagedByUnitIds.includes(unitInstanceId)) {
    enemy.damagedByUnitIds.push(unitInstanceId);
  }
}

function setTowerSpecialCooldown(
  s: SimState,
  tower: PlacedTower,
  unit: OwnedUnit,
  cooldownSeconds: number,
): void {
  tower.specialCooldown = cooldownSeconds;
  const rec = getOrInitGuardianHealth(
    s,
    unit.instanceId,
    tower.characterId,
    unit.starLevel,
  );
  rec.specialCooldown = cooldownSeconds;
}

function findSecondLinkTarget(
  s: SimState,
  tower: PlacedTower,
  primary: EnemyInstance,
  effectiveRange: number,
): EnemyInstance | undefined {
  const maxPartnerTowerDist = Math.max(
    effectiveRange * 1.4,
    CIPOALHO_V2_BASE_POWER.partnerSearchRadius,
  );
  const candidates = s.enemies.filter(
    (e) =>
      e.id !== primary.id &&
      !e.fainting &&
      e.hp > 0 &&
      Math.hypot(e.x - tower.x, e.z - tower.z) <= maxPartnerTowerDist,
  );
  if (candidates.length === 0) return undefined;

  candidates.sort((a, b) => {
    const aUnlinked = (a.vineLinkTimer ?? 0) <= 0 ? 0 : 1;
    const bUnlinked = (b.vineLinkTimer ?? 0) <= 0 ? 0 : 1;
    if (aUnlinked !== bUnlinked) return aUnlinked - bUnlinked;

    const aInRange =
      Math.hypot(a.x - tower.x, a.z - tower.z) <= effectiveRange ? 0 : 1;
    const bInRange =
      Math.hypot(b.x - tower.x, b.z - tower.z) <= effectiveRange ? 0 : 1;
    if (aInRange !== bInRange) return aInRange - bInRange;

    const distA = Math.hypot(a.x - primary.x, a.z - primary.z);
    const distB = Math.hypot(b.x - primary.x, b.z - primary.z);
    return distA - distB;
  });
  return candidates[0];
}

function selectStrongestEnemyInRange(
  s: SimState,
  tower: PlacedTower,
  effectiveRange: number,
): EnemyInstance | undefined {
  const inRange = s.enemies.filter(
    (e) =>
      !e.fainting &&
      e.hp > 0 &&
      Math.hypot(e.x - tower.x, e.z - tower.z) <= effectiveRange,
  );
  if (inRange.length === 0) return undefined;

  inRange.sort((a, b) => {
    if (b.hp !== a.hp) return b.hp - a.hp;
    if (b.maxHp !== a.maxHp) return b.maxHp - a.maxHp;
    return b.pathProgress - a.pathProgress;
  });
  return inRange[0];
}

function triggerCastVfxAndAnim(
  tower: PlacedTower,
  target: EnemyInstance,
  def: CharacterDef,
  callbacks: SimStepCallbacks,
): void {
  tower.facingYaw = Math.atan2(target.x - tower.x, target.z - tower.z);
  tower.cooldown = Math.max(tower.cooldown, CAST_ANIM_LOCK_SECONDS);
  if (tower.evolveAnimTimer <= 0) {
    tower.animState = 'Attack_Special';
    tower.animNonce += 1;
  }
  callbacks.onSpecial?.(def.elementLabel ?? def.faction, def.id);
}

export function tryCastCipoalhoV2Power(
  s: SimState,
  tower: PlacedTower,
  unit: OwnedUnit,
  def: CharacterDef,
  effectiveRange: number,
  attackDamage: number,
  callbacks: SimStepCallbacks,
): boolean {
  if (def.id !== CIPOALHO_CHARACTER_ID || !isCipoalhoV2Active(s.activeForms)) {
    return false;
  }
  if ((tower.specialCooldown ?? 0) > 0) {
    return false;
  }

  const hasCocoonEvolution = unit.evolvedPowerId === CIPOALHO_V2_EVOLUTION_ID;

  if (hasCocoonEvolution) {
    const strongest = selectStrongestEnemyInRange(s, tower, effectiveRange);
    if (!strongest) return false;

    const isBoss = strongest.kind === 'boss';
    strongest.cocoonTimer = CIPOALHO_V2_COCOON_CONFIG.durationSeconds;
    strongest.cocoonAccumulatedDamage = 0;
    strongest.cocoonBurstRatio = isBoss
      ? CIPOALHO_V2_COCOON_CONFIG.bossBurstRatio
      : CIPOALHO_V2_COCOON_CONFIG.burstRatio;
    strongest.cocoonMaxBurstDamage =
      CIPOALHO_V2_COCOON_CONFIG.maxAttackMultiplier * attackDamage;
    strongest.cocoonSourceUnitId = unit.instanceId;
    strongest.cocoonBurstRadius = CIPOALHO_V2_COCOON_CONFIG.burstRadius;

    if (!isBoss) {
      strongest.stunType = 'root';
      strongest.stunTimer = Math.max(
        strongest.stunTimer ?? 0,
        CIPOALHO_V2_COCOON_CONFIG.durationSeconds,
      );
      strongest.rootImmunityTimer = Math.max(
        strongest.rootImmunityTimer ?? 0,
        CIPOALHO_V2_COCOON_CONFIG.durationSeconds,
      );
    }

    strongest.effectivenessNotice = {
      text: isBoss ? 'CASULO (15% ESTOURO)' : 'CASULO DE RAÍZES!',
      timer: 1.35,
      color: '#4ade80',
    };

    setTowerSpecialCooldown(
      s,
      tower,
      unit,
      CIPOALHO_V2_COCOON_CONFIG.cooldownSeconds,
    );
    triggerCastVfxAndAnim(tower, strongest, def, callbacks);

    pushPowerVfx(s, {
      kind: 'casulo_de_raizes',
      x: tower.x,
      y: tower.y + 0.52,
      z: tower.z,
      targetX: strongest.x,
      targetY: strongest.y + 0.45 * strongest.scale,
      targetZ: strongest.z,
      targetEnemyId: strongest.id,
      radius: 1.15,
      intensity: 1,
      color: '#22c55e',
      duration: 0.9,
    });
    return true;
  }

  const primary = selectTargetEnemy(
    s.enemies,
    tower.x,
    tower.z,
    effectiveRange,
    tower.targeting,
  );
  if (!primary) return false;

  const partner = findSecondLinkTarget(s, tower, primary, effectiveRange);
  if (!partner) return false;

  clearVineLink(s, primary);
  clearVineLink(s, partner);

  primary.vineLinkPartnerId = partner.id;
  primary.vineLinkTimer = CIPOALHO_V2_BASE_POWER.durationSeconds;
  primary.vineLinkSourceUnitId = unit.instanceId;

  partner.vineLinkPartnerId = primary.id;
  partner.vineLinkTimer = CIPOALHO_V2_BASE_POWER.durationSeconds;
  partner.vineLinkSourceUnitId = unit.instanceId;

  primary.effectivenessNotice = {
    text: 'CIPÓ-ELO!',
    timer: 1.25,
    color: '#4ade80',
  };
  partner.effectivenessNotice = {
    text: 'CIPÓ-ELO!',
    timer: 1.25,
    color: '#4ade80',
  };

  setTowerSpecialCooldown(s, tower, unit, CIPOALHO_V2_BASE_POWER.cooldownSeconds);
  triggerCastVfxAndAnim(tower, primary, def, callbacks);

  pushPowerVfx(s, {
    kind: 'cipo_elo',
    x: tower.x,
    y: tower.y + 0.52,
    z: tower.z,
    originX: primary.x,
    originY: primary.y + 0.45 * primary.scale,
    originZ: primary.z,
    targetX: partner.x,
    targetY: partner.y + 0.45 * partner.scale,
    targetZ: partner.z,
    targetEnemyId: primary.id,
    radius: 0.9,
    intensity: 1,
    color: '#22c55e',
    duration: 0.95,
  });

  return true;
}

export function onEnemyDamagedByNonRecursiveSource(
  s: SimState,
  enemy: EnemyInstance,
  dealtDamage: number,
  callbacks: SimStepCallbacks,
  onEnemyKilled: (killed: EnemyInstance) => void,
  options: { allowRelay?: boolean; allowCocoonAccumulate?: boolean } = {},
): void {
  if (dealtDamage <= 0) return;

  if (options.allowCocoonAccumulate !== false && (enemy.cocoonTimer ?? 0) > 0) {
    enemy.cocoonAccumulatedDamage =
      (enemy.cocoonAccumulatedDamage ?? 0) + dealtDamage;
  }

  if (
    options.allowRelay !== false &&
    (enemy.vineLinkTimer ?? 0) > 0 &&
    enemy.vineLinkPartnerId
  ) {
    const partner = s.enemies.find((e) => e.id === enemy.vineLinkPartnerId);
    if (!partner || partner.fainting || partner.hp <= 0) {
      clearVineLink(s, enemy);
      return;
    }

    const ratio =
      partner.kind === 'boss'
        ? CIPOALHO_V2_BASE_POWER.bossRelayRatio
        : CIPOALHO_V2_BASE_POWER.relayRatio;
    const relayedDamage = dealtDamage * ratio;
    if (relayedDamage <= 0) return;

    recordDamageSourceIfMissing(partner, enemy.vineLinkSourceUnitId);
    partner.hp = Math.max(0, partner.hp - relayedDamage);
    partner.hitFlashTimer = Math.max(partner.hitFlashTimer ?? 0, 0.09);

    if (
      partner.hp > 0 &&
      partner.hp / partner.maxHp <= 0.25 &&
      isEnemyKindCapturable(partner.kind) &&
      s.captureCharges > 0
    ) {
      callbacks.onLowHpCapturePrompt?.(partner);
    }

    if (partner.hp <= 0 && !partner.fainting) {
      onEnemyKilled(partner);
    }
  }
}

export function detonateCocoonBurst(
  s: SimState,
  enemy: EnemyInstance,
  callbacks: SimStepCallbacks,
  onNeighborKilled: (killed: EnemyInstance) => void,
): void {
  if ((enemy.cocoonTimer ?? 0) <= 0) return;

  const accumulated = enemy.cocoonAccumulatedDamage ?? 0;
  const burstRatio = enemy.cocoonBurstRatio ?? CIPOALHO_V2_COCOON_CONFIG.burstRatio;
  const maxBurst = enemy.cocoonMaxBurstDamage ?? 0;
  const radius = enemy.cocoonBurstRadius ?? CIPOALHO_V2_COCOON_CONFIG.burstRadius;
  const sourceUnitId = enemy.cocoonSourceUnitId;
  const rawBurst = Math.round(accumulated * burstRatio);
  const burstDamage = Math.max(0, Math.min(maxBurst, rawBurst));

  // Clear cocoon state before damaging neighbors to prevent any re-entry loop.
  clearCocoonFields(enemy);

  if (burstDamage <= 0) return;

  pushParticleBurst(s, {
    idPrefix: 'pt-casulo-burst',
    x: enemy.x,
    y: enemy.y + 0.45 * enemy.scale,
    z: enemy.z,
    color: '#84cc16',
    duration: 0.55,
    scale: 1.45,
    kind: 'vine',
  });
  pushPowerVfx(s, {
    kind: 'casulo_de_raizes',
    x: enemy.x,
    y: enemy.y + 0.35,
    z: enemy.z,
    radius,
    intensity: 2,
    color: '#facc15',
    duration: 0.72,
  });

  for (const other of s.enemies) {
    if (other.id === enemy.id || other.fainting || other.hp <= 0) continue;
    const dist = Math.hypot(other.x - enemy.x, other.z - enemy.z);
    if (dist <= radius) {
      recordDamageSourceIfMissing(other, sourceUnitId);
      other.hp = Math.max(0, other.hp - burstDamage);
      other.hitFlashTimer = 0.12;
      other.effectivenessNotice = {
        text: `CASULO -${burstDamage}`,
        timer: 1.05,
        color: '#a3e635',
      };

      if (
        other.hp > 0 &&
        other.hp / other.maxHp <= 0.25 &&
        isEnemyKindCapturable(other.kind) &&
        s.captureCharges > 0
      ) {
        callbacks.onLowHpCapturePrompt?.(other);
      }

      if (other.hp <= 0 && !other.fainting) {
        onNeighborKilled(other);
      }
    }
  }
}

export function tickCipoalhoV2EnemyStatuses(
  s: SimState,
  dt: number,
  callbacks: SimStepCallbacks,
  onEnemyKilled: (killed: EnemyInstance) => void,
): void {
  for (const enemy of s.enemies) {
    if (enemy.fainting || enemy.hp <= 0) continue;

    if ((enemy.vineLinkTimer ?? 0) > 0) {
      const nextLink = Math.max(0, (enemy.vineLinkTimer ?? 0) - dt);
      enemy.vineLinkTimer = nextLink;
      const partner = enemy.vineLinkPartnerId
        ? s.enemies.find((e) => e.id === enemy.vineLinkPartnerId)
        : undefined;
      if (nextLink <= 0 || !partner || partner.fainting || partner.hp <= 0) {
        clearVineLink(s, enemy);
      }
    }

    if ((enemy.cocoonTimer ?? 0) > 0) {
      const nextCocoon = Math.max(0, (enemy.cocoonTimer ?? 0) - dt);
      enemy.cocoonTimer = nextCocoon;
      if (nextCocoon <= 0) {
        // Restore short positive marker so detonateCocoonBurst runs once cleanly
        enemy.cocoonTimer = 0.001;
        detonateCocoonBurst(s, enemy, callbacks, onEnemyKilled);
      }
    }
  }
}
