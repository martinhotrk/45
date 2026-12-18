import {
  DOBRIM_RESCUE_LASSO,
  ENEMY_ATTACK_PROFILES,
  STAGES,
} from '../constants';
import { EVOLVED_DOBRIM_CONFIG } from '../data/powerEvolutionsConfig';
import {
  getCharacterDef,
  getEffectiveActivatableKind,
  getEffectiveMaxEnergy,
  isValidTowerPlacement,
} from '../rules';
import type { SimState, SimStepCallbacks } from '../simulation';
import { pushParticleBurst } from '../simulation/particles';
import { pushPowerVfx } from '../simulation/powerVfx';
import type { PlacedTower } from '../../types/game';

export interface RescueAllyResult {
  rescued: boolean;
  reason?: string;
  targetSlotId?: string;
  targetUnitInstanceId?: string;
}

const MIN_RESCUE_DISPLACEMENT = 0.25;

export function getHeroRescueRange(characterId: string): number {
  const def = getCharacterDef(characterId);
  return (
    def.specialPower?.rescueRange ??
    DOBRIM_RESCUE_LASSO.rescueRange ??
    2.95
  );
}

export function getEligibleRescueTargets(
  s: SimState,
  casterSlotId: string,
): PlacedTower[] {
  const caster = s.placedTowers.find((t) => t.slotId === casterSlotId);
  if (!caster || caster.incapacitated || caster.hp <= 0) return [];
  const casterUnit = s.ownedUnits.find(
    (u) => u.instanceId === caster.unitInstanceId,
  );
  const def = getCharacterDef(caster.characterId);
  if (getEffectiveActivatableKind(casterUnit, def) !== 'rescue_lasso') {
    return [];
  }

  const rescueRange = getHeroRescueRange(caster.characterId);
  return s.placedTowers.filter((t) => {
    if (t.slotId === caster.slotId) return false;
    if (t.incapacitated || t.hp <= 0) return false;
    const rec = s.unitHealthByInstanceId[t.unitInstanceId];
    if (rec && (rec.incapacitated || rec.hp <= 0)) return false;
    const dist = Math.hypot(t.x - caster.x, t.z - caster.z);
    return dist <= rescueRange;
  });
}

export function getEligibleImpulseTargets(
  s: SimState,
  casterSlotId: string,
): PlacedTower[] {
  const caster = s.placedTowers.find((t) => t.slotId === casterSlotId);
  if (!caster || caster.incapacitated || caster.hp <= 0) return [];
  const casterUnit = s.ownedUnits.find(
    (u) => u.instanceId === caster.unitInstanceId,
  );
  const def = getCharacterDef(caster.characterId);
  if (getEffectiveActivatableKind(casterUnit, def) !== 'impulse_ribbon') {
    return [];
  }

  return s.placedTowers.filter((t) => {
    if (t.slotId === caster.slotId) return false;
    if (t.incapacitated || t.hp <= 0) return false;
    const rec = s.unitHealthByInstanceId[t.unitInstanceId];
    if (rec && (rec.incapacitated || rec.hp <= 0)) return false;
    const dist = Math.hypot(t.x - caster.x, t.z - caster.z);
    return dist <= EVOLVED_DOBRIM_CONFIG.castRange;
  });
}

export function rescueAllyAction(
  s: SimState,
  casterSlotId: string,
  targetSlotId: string,
  destX: number,
  destZ: number,
  spawnPoints: Record<string, [number, number, number]> = {},
  callbacks: SimStepCallbacks = {},
): RescueAllyResult {
  const caster = s.placedTowers.find((t) => t.slotId === casterSlotId);
  if (!caster) {
    return { rescued: false, reason: 'Herói não encontrado em campo.' };
  }
  if (caster.incapacitated || caster.hp <= 0) {
    return {
      rescued: false,
      reason: 'Herói incapacitado não pode ativar o Laço de Resgate.',
    };
  }

  const casterUnit = s.ownedUnits.find(
    (u) => u.instanceId === caster.unitInstanceId,
  );
  const def = getCharacterDef(caster.characterId);
  const power = def.specialPower;
  if (
    !power ||
    getEffectiveActivatableKind(casterUnit, def) !== 'rescue_lasso'
  ) {
    return {
      rescued: false,
      reason: 'Este guardião não possui Laço de Resgate ativo.',
    };
  }

  const currentCooldown = caster.specialCooldown ?? 0;
  if (currentCooldown > 0) {
    return {
      rescued: false,
      reason: `Laço de Resgate em recarga (${currentCooldown.toFixed(1)}s).`,
    };
  }

  if (caster.energy < def.maxEnergy) {
    return {
      rescued: false,
      reason: `Energia insuficiente (${Math.floor(caster.energy)}/${def.maxEnergy}).`,
    };
  }

  const target = s.placedTowers.find((t) => t.slotId === targetSlotId);
  if (!target) {
    return {
      rescued: false,
      reason: 'Aliado alvo não está mais em campo.',
    };
  }
  if (target.slotId === caster.slotId) {
    return {
      rescued: false,
      reason: 'O Laço de Resgate precisa selecionar outro aliado próximo.',
    };
  }
  const targetRec = s.unitHealthByInstanceId[target.unitInstanceId];
  if (
    target.incapacitated ||
    target.hp <= 0 ||
    (targetRec && (targetRec.incapacitated || targetRec.hp <= 0))
  ) {
    return {
      rescued: false,
      reason: 'Não é possível resgatar um aliado incapacitado.',
    };
  }

  const rescueRange = getHeroRescueRange(caster.characterId);
  const distToTarget = Math.hypot(target.x - caster.x, target.z - caster.z);
  if (distToTarget > rescueRange) {
    return {
      rescued: false,
      reason: 'Aliado fora do alcance do Laço de Resgate.',
    };
  }

  if (!Number.isFinite(destX) || !Number.isFinite(destZ)) {
    return {
      rescued: false,
      reason: 'Destino inválido para reposicionamento.',
    };
  }

  if (Math.hypot(destX - target.x, destZ - target.z) < MIN_RESCUE_DISPLACEMENT) {
    return {
      rescued: false,
      reason: 'Escolha outro tile livre diferente da posição atual do aliado.',
    };
  }

  const placementCheck = isValidTowerPlacement(
    destX,
    destZ,
    s.placedTowers,
    s.stageId,
    target.slotId,
  );
  if (!placementCheck.valid) {
    return {
      rescued: false,
      reason:
        placementCheck.reason === 'path'
          ? 'Não é possível reposicionar sobre a trilha.'
          : placementCheck.reason === 'tower'
            ? 'Destino muito próximo de outro guardião.'
            : 'Escolha um tile de grama livre e válido.',
    };
  }

  const originX = target.x;
  const originY = target.y;
  const originZ = target.z;
  const destY = STAGES[s.stageId].gridLayout.grassTopY;

  target.x = destX;
  target.y = destY;
  target.z = destZ;
  delete spawnPoints[target.slotId];

  // Se o movimento concluiu antes do impacto, cancela projéteis/ataques diretos travados no aliado resgatado.
  // Ataques em área do chefe continuam vinculados à zona marcada e atingem se o destino ficar dentro do raio.
  s.enemyProjectiles = s.enemyProjectiles.filter(
    (proj) => proj.targetUnitInstanceId !== target.unitInstanceId,
  );
  for (const enemy of s.enemies) {
    if (enemy.fainting || enemy.hp <= 0) continue;
    const profile = ENEMY_ATTACK_PROFILES[enemy.kind];
    if (profile.attackMode === 'boss_aoe') continue;
    if (
      (enemy.attackPhase === 'windup' || enemy.attackPhase === 'commit') &&
      (enemy.attackTargetSlotId === target.slotId ||
        enemy.attackTargetUnitId === target.unitInstanceId)
    ) {
      enemy.attackPhase = 'moving';
      enemy.attackTargetSlotId = null;
      enemy.attackTargetUnitId = null;
      enemy.attackTimer = 0;
    }
  }

  const cooldownSeconds =
    power.cooldownSeconds ?? DOBRIM_RESCUE_LASSO.cooldownSeconds ?? 11;
  caster.energy = 0;
  caster.specialCooldown = cooldownSeconds;
  caster.facingYaw = Math.atan2(destX - caster.x, destZ - caster.z);
  if (caster.evolveAnimTimer <= 0) {
    caster.animState = 'Attack_Special';
    caster.animNonce += 1;
  }

  const casterRec = s.unitHealthByInstanceId[caster.unitInstanceId];
  if (casterRec) {
    casterRec.specialCooldown = cooldownSeconds;
  }

  pushParticleBurst(s, {
    idPrefix: 'pt-rescue-src',
    x: originX,
    y: originY + 0.45,
    z: originZ,
    color: '#2DD4BF',
    duration: 0.5,
    scale: 1.25,
    kind: 'special',
  });
  pushParticleBurst(s, {
    idPrefix: 'pt-rescue-dst',
    x: destX,
    y: destY + 0.45,
    z: destZ,
    color: '#FB7185',
    duration: 0.55,
    scale: 1.35,
    kind: 'special',
  });
  pushPowerVfx(s, {
    kind: 'rescue_lasso',
    x: caster.x,
    y: caster.y + 0.46,
    z: caster.z,
    originX,
    originY,
    originZ,
    targetX: destX,
    targetY: destY,
    targetZ: destZ,
    targetSlotId: target.slotId,
    radius: rescueRange,
    intensity: 1,
    color: '#2DD4BF',
    duration: 0.58,
  });

  const soundElement = def.elementLabel ?? def.faction;
  callbacks.onSpecial?.(soundElement, def.id);

  return {
    rescued: true,
    targetSlotId: target.slotId,
    targetUnitInstanceId: target.unitInstanceId,
  };
}

export interface ActivateImpulseRibbonResult {
  activated: boolean;
  reason?: string;
  targetSlotId?: string;
  targetUnitInstanceId?: string;
}

export function activateImpulseRibbonAction(
  s: SimState,
  casterSlotId: string,
  targetSlotId: string,
  callbacks: SimStepCallbacks = {},
): ActivateImpulseRibbonResult {
  const caster = s.placedTowers.find((t) => t.slotId === casterSlotId);
  if (!caster) {
    return { activated: false, reason: 'Herói não encontrado em campo.' };
  }
  if (caster.incapacitated || caster.hp <= 0) {
    return {
      activated: false,
      reason: 'Herói incapacitado não pode ativar Fita de Impulso.',
    };
  }

  const casterUnit = s.ownedUnits.find(
    (u) => u.instanceId === caster.unitInstanceId,
  );
  const def = getCharacterDef(caster.characterId);
  if (getEffectiveActivatableKind(casterUnit, def) !== 'impulse_ribbon') {
    return {
      activated: false,
      reason: 'Fita de Impulso não está ativa para este guardião.',
    };
  }

  const currentCooldown = caster.specialCooldown ?? 0;
  if (currentCooldown > 0) {
    return {
      activated: false,
      reason: `Fita de Impulso em recarga (${currentCooldown.toFixed(1)}s).`,
    };
  }

  const maxEnergy = getEffectiveMaxEnergy(casterUnit, def);
  if (caster.energy < maxEnergy) {
    return {
      activated: false,
      reason: `Energia insuficiente (${Math.floor(caster.energy)}/${maxEnergy}).`,
    };
  }

  const target = s.placedTowers.find((t) => t.slotId === targetSlotId);
  if (!target || target.slotId === caster.slotId) {
    return {
      activated: false,
      reason: 'Escolha outro aliado próximo em campo.',
    };
  }
  const targetRec = s.unitHealthByInstanceId[target.unitInstanceId];
  if (
    target.incapacitated ||
    target.hp <= 0 ||
    (targetRec && (targetRec.incapacitated || targetRec.hp <= 0))
  ) {
    return {
      activated: false,
      reason: 'Não é possível impulsionar um aliado incapacitado.',
    };
  }

  const distToTarget = Math.hypot(target.x - caster.x, target.z - caster.z);
  if (distToTarget > EVOLVED_DOBRIM_CONFIG.castRange) {
    return {
      activated: false,
      reason: 'Aliado fora do alcance da Fita de Impulso.',
    };
  }

  target.impulseBuffTimer = Math.max(
    target.impulseBuffTimer ?? 0,
    EVOLVED_DOBRIM_CONFIG.buffDuration,
  );
  target.impulseBuffAmount = Math.max(
    target.impulseBuffAmount ?? 0,
    EVOLVED_DOBRIM_CONFIG.speedBuffAmount,
  );
  if ((target.specialCooldown ?? 0) > 0) {
    target.specialCooldown = Math.max(
      0,
      (target.specialCooldown ?? 0) - EVOLVED_DOBRIM_CONFIG.cooldownReductionSeconds,
    );
    if (targetRec) {
      targetRec.specialCooldown = target.specialCooldown;
    }
  }

  const targetUnit = s.ownedUnits.find(
    (u) => u.instanceId === target.unitInstanceId,
  );
  const targetDef = getCharacterDef(target.characterId);
  const targetMaxEnergy = getEffectiveMaxEnergy(targetUnit, targetDef);
  if (targetMaxEnergy > 0) {
    target.energy = Math.min(
      targetMaxEnergy,
      target.energy + EVOLVED_DOBRIM_CONFIG.energyBonus,
    );
  }

  const cooldownSeconds = EVOLVED_DOBRIM_CONFIG.cooldownSeconds;
  caster.energy = 0;
  caster.specialCooldown = cooldownSeconds;
  caster.facingYaw = Math.atan2(target.x - caster.x, target.z - caster.z);
  if (caster.evolveAnimTimer <= 0) {
    caster.animState = 'Attack_Special';
    caster.animNonce += 1;
  }

  const casterRec = s.unitHealthByInstanceId[caster.unitInstanceId];
  if (casterRec) {
    casterRec.specialCooldown = cooldownSeconds;
  }

  pushParticleBurst(s, {
    idPrefix: 'pt-impulse-hit',
    x: target.x,
    y: target.y + 0.55,
    z: target.z,
    color: '#FB7185',
    duration: 0.55,
    scale: 1.3,
    kind: 'special',
  });
  pushPowerVfx(s, {
    kind: 'fita_impulso',
    x: caster.x,
    y: caster.y + 0.5,
    z: caster.z,
    targetX: target.x,
    targetY: target.y + 0.5,
    targetZ: target.z,
    targetSlotId: target.slotId,
    radius: EVOLVED_DOBRIM_CONFIG.castRange,
    intensity: 1,
    color: '#FB7185',
    duration: 0.85,
  });

  const soundElement = def.elementLabel ?? def.faction;
  callbacks.onSpecial?.(soundElement, def.id);

  return {
    activated: true,
    targetSlotId: target.slotId,
    targetUnitInstanceId: target.unitInstanceId,
  };
}
