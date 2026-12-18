import { DOBRIM_PASSIVE_TRAIT, STAGES } from '../constants';
import {
  ENEMY_ATTACK_PROFILES,
  ENEMY_ATTACK_STAGE_STEP,
  ENEMY_ATTACK_WAVE_STEP,
  GUARDIAN_CLASS_BASE_HP,
  GUARDIAN_COST_HP_BASELINE,
  GUARDIAN_COST_HP_WEIGHT,
  GUARDIAN_STAR_HP_MULT,
  GUARDIAN_TANK_BONUS_HP,
  LOW_HP_ALERT_RATIO,
  WAVE_RECOVERY_LIVING_RATIO,
  WAVE_REVIVE_INCAPACITATED_RATIO,
} from '../data/enemyCombatConfig';
import { getCharacterDef } from './progressionRules';
import { pushParticleBurst } from '../simulation/particles';
import {
  recordContractIncapacitation,
  syncContractState,
} from '../actions/contractActions';
import { PACTARIO_ID } from '../data/pactarioConfig';
import { pushPowerVfx } from '../simulation/powerVfx';
import type { GuardianHealthRecord, SimState, SimStepCallbacks } from '../simulation/types';
import type { CharacterDef, EnemyKind, PlacedTower, StageId } from '../../types/game';

const DEFAULT_COURACA_TRIGGER_RATIO = 0.2;
const DEFAULT_COURACA_SHIELD_GAIN_RATIO = 0.25;
const DEFAULT_COURACA_MAX_SHIELD_RATIO = 0.4;

function computeExpectedMaxShield(
  def: CharacterDef,
  maxHp: number,
  existingMaxShield = 0,
  hasActiveWaxShield = false,
  hasActiveHatchShield = false,
): number {
  if (def.passiveTrait?.kind === 'couraca_cratera') {
    const maxRatio = def.passiveTrait.maxShieldRatio ?? DEFAULT_COURACA_MAX_SHIELD_RATIO;
    return Math.max(1, Math.round(maxHp * maxRatio));
  }
  if ((hasActiveWaxShield || hasActiveHatchShield) && existingMaxShield > 0) {
    return existingMaxShield;
  }
  return 0;
}

export function computeGuardianMaxHp(
  def: CharacterDef,
  starLevel: 1 | 2 | 3,
): number {
  const classBase = GUARDIAN_CLASS_BASE_HP[def.unitClass];
  const costBonus = Math.max(
    0,
    Math.round((def.cost - GUARDIAN_COST_HP_BASELINE) * GUARDIAN_COST_HP_WEIGHT),
  );
  const tankBonus =
    def.armorShredBonus && def.armorShredBonus >= 0.5 ? GUARDIAN_TANK_BONUS_HP : 0;
  const extraBonus = def.bonusHp ?? 0;
  const starMult = GUARDIAN_STAR_HP_MULT[starLevel];
  return Math.round((classBase + costBonus + tankBonus + extraBonus) * starMult);
}

export function getEnemyAttackDamage(
  kind: EnemyKind,
  waveNumber: number,
  stageId: StageId,
): number {
  const profile = ENEMY_ATTACK_PROFILES[kind];
  const mapIndex = STAGES[stageId]?.mapIndex ?? 1;
  const waveMult = 1 + Math.max(0, waveNumber - 1) * ENEMY_ATTACK_WAVE_STEP;
  const stageMult = 1 + Math.max(0, mapIndex - 1) * ENEMY_ATTACK_STAGE_STEP;
  return Math.max(1, Math.round(profile.damage * waveMult * stageMult));
}

export function clearTauntFromUnit(s: SimState, unitInstanceId: string): void {
  for (const enemy of s.enemies) {
    if (enemy.tauntedByUnitId === unitInstanceId) {
      enemy.tauntedByUnitId = null;
      enemy.tauntTimer = 0;
    }
  }
}

export function getOrInitGuardianHealth(
  s: SimState,
  unitInstanceId: string,
  characterId: string,
  starLevel: 1 | 2 | 3,
): GuardianHealthRecord {
  const existing = s.unitHealthByInstanceId[unitInstanceId];
  const def = getCharacterDef(characterId);
  const expectedMax = computeGuardianMaxHp(def, starLevel);
  const existingTower = s.placedTowers.find(
    (t) => t.unitInstanceId === unitInstanceId,
  );
  const hasWaxShield = (existingTower?.waxShieldTimer ?? 0) > 0;
  const hasHatchShield = (existingTower?.hatchShieldTimer ?? 0) > 0;
  const expectedMaxShield = computeExpectedMaxShield(
    def,
    expectedMax,
    existing?.maxShield ?? 0,
    hasWaxShield,
    hasHatchShield,
  );

  if (!existing) {
    const created: GuardianHealthRecord = {
      hp: expectedMax,
      maxHp: expectedMax,
      incapacitated: false,
      shield: 0,
      maxShield: expectedMaxShield,
      couracaCooldown: 0,
      passiveCooldown: 0,
      specialCooldown: 0,
      tauntTimer: 0,
    };
    s.unitHealthByInstanceId[unitInstanceId] = created;
    return created;
  }

  if (existing.maxHp !== expectedMax || existing.maxShield !== expectedMaxShield) {
    const ratio = existing.maxHp > 0 ? existing.hp / existing.maxHp : 1;
    const nextHp = existing.incapacitated
      ? 0
      : Math.min(expectedMax, Math.max(1, Math.round(ratio * expectedMax)));
    const updated: GuardianHealthRecord = {
      hp: nextHp,
      maxHp: expectedMax,
      incapacitated: existing.incapacitated,
      shield: existing.incapacitated
        ? 0
        : Math.min(expectedMaxShield, Math.max(0, existing.shield ?? 0)),
      maxShield: expectedMaxShield,
      couracaCooldown: existing.couracaCooldown ?? 0,
      passiveCooldown: existing.passiveCooldown ?? 0,
      specialCooldown: existing.specialCooldown ?? 0,
      tauntTimer: existing.incapacitated ? 0 : (existing.tauntTimer ?? 0),
    };
    s.unitHealthByInstanceId[unitInstanceId] = updated;
    return updated;
  }

  return existing;
}

export function syncPlacedTowerHealth(
  s: SimState,
  tower: PlacedTower,
  starLevel: 1 | 2 | 3,
): void {
  const record = getOrInitGuardianHealth(
    s,
    tower.unitInstanceId,
    tower.characterId,
    starLevel,
  );
  tower.hp = record.hp;
  tower.maxHp = record.maxHp;
  tower.incapacitated = record.incapacitated;
  tower.shield = record.shield ?? 0;
  tower.maxShield = record.maxShield ?? 0;
  tower.couracaCooldown = record.couracaCooldown ?? 0;
  tower.passiveCooldown = record.passiveCooldown ?? 0;
  tower.specialCooldown = record.specialCooldown ?? 0;
  tower.tauntTimer = record.tauntTimer ?? 0;
}

export function tryTriggerElasticReflex(
  s: SimState,
  targetUnitInstanceId: string,
  callbacks: SimStepCallbacks = {},
): boolean {
  const targetTower = s.placedTowers.find(
    (t) =>
      t.unitInstanceId === targetUnitInstanceId &&
      !t.incapacitated &&
      t.hp > 0,
  );
  if (!targetTower) return false;

  const targetRec = s.unitHealthByInstanceId[targetUnitInstanceId];
  if (targetRec && (targetRec.incapacitated || targetRec.hp <= 0)) {
    return false;
  }

  let bestCaster: PlacedTower | null = null;
  let bestDist = Infinity;

  for (const candidate of s.placedTowers) {
    if (
      candidate.unitInstanceId === targetUnitInstanceId ||
      candidate.incapacitated ||
      candidate.hp <= 0
    ) {
      continue;
    }
    const def = getCharacterDef(candidate.characterId);
    if (def.passiveTrait?.kind !== 'reflexo_elastico') continue;

    const candidateRec = s.unitHealthByInstanceId[candidate.unitInstanceId];
    if (candidateRec && (candidateRec.incapacitated || candidateRec.hp <= 0)) {
      continue;
    }

    const cooldownLeft =
      candidateRec?.passiveCooldown ?? candidate.passiveCooldown ?? 0;
    if (cooldownLeft > 0) continue;

    const passiveRange =
      def.passiveTrait.passiveRange ?? DOBRIM_PASSIVE_TRAIT.passiveRange ?? 2.55;
    const dist = Math.hypot(
      candidate.x - targetTower.x,
      candidate.z - targetTower.z,
    );
    if (dist <= passiveRange && dist < bestDist) {
      bestDist = dist;
      bestCaster = candidate;
    }
  }

  if (!bestCaster) return false;

  const casterDef = getCharacterDef(bestCaster.characterId);
  const targetDef = getCharacterDef(targetTower.characterId);
  const cooldownSeconds =
    casterDef.passiveTrait?.cooldownSeconds ??
    DOBRIM_PASSIVE_TRAIT.cooldownSeconds;

  const casterUnit = s.ownedUnits.find(
    (u) => u.instanceId === bestCaster.unitInstanceId,
  );
  const casterRec = getOrInitGuardianHealth(
    s,
    bestCaster.unitInstanceId,
    bestCaster.characterId,
    casterUnit?.starLevel ?? 1,
  );
  casterRec.passiveCooldown = cooldownSeconds;
  bestCaster.passiveCooldown = cooldownSeconds;
  bestCaster.facingYaw = Math.atan2(
    targetTower.x - bestCaster.x,
    targetTower.z - bestCaster.z,
  );
  if (bestCaster.evolveAnimTimer <= 0) {
    bestCaster.animState = 'Attack_Basic';
    bestCaster.animNonce += 1;
  }

  targetTower.evadeFlashTimer = 0.55;

  pushParticleBurst(s, {
    idPrefix: 'pt-reflex-evade',
    x: targetTower.x,
    y: targetTower.y + 0.5,
    z: targetTower.z,
    color: '#2DD4BF',
    duration: 0.45,
    scale: 1.25,
    kind: 'special',
  });

  callbacks.onElasticReflex?.(
    casterDef.name,
    targetDef.name,
    bestCaster.unitInstanceId,
    targetTower.unitInstanceId,
  );

  return true;
}

export function tryTriggerEvolutionDeflect(
  s: SimState,
  targetUnitInstanceId: string,
  isRangedProjectile: boolean,
): boolean {
  const tower = s.placedTowers.find(
    (t) =>
      t.unitInstanceId === targetUnitInstanceId &&
      !t.incapacitated &&
      t.hp > 0,
  );
  if (!tower) return false;

  if ((tower.hatchShieldTimer ?? 0) > 0 && (tower.hatchBlocksRemaining ?? 0) > 0) {
    tower.hatchBlocksRemaining = Math.max(0, (tower.hatchBlocksRemaining ?? 0) - 1);
    if (tower.hatchBlocksRemaining === 0) {
      tower.hatchShieldTimer = 0;
    }
    tower.evadeFlashTimer = 0.55;
    pushParticleBurst(s, {
      idPrefix: 'pt-hatch-deflect',
      x: tower.x,
      y: tower.y + 0.5,
      z: tower.z,
      color: '#E8A317',
      duration: 0.45,
      scale: 1.2,
      kind: 'special',
    });
    pushPowerVfx(s, {
      kind: 'escotilha_deflect',
      x: tower.x,
      y: tower.y + 0.5,
      z: tower.z,
      radius: 0.85,
      intensity: 1,
      color: '#cbd5e1',
      duration: 0.58,
    });
    return true;
  }

  if (
    isRangedProjectile &&
    (tower.sonicShellTimer ?? 0) > 0 &&
    (tower.sonicBlocksRemaining ?? 0) > 0
  ) {
    tower.sonicBlocksRemaining = Math.max(0, (tower.sonicBlocksRemaining ?? 0) - 1);
    if (tower.sonicBlocksRemaining === 0) {
      tower.sonicShellTimer = 0;
    }
    tower.evadeFlashTimer = 0.55;
    pushParticleBurst(s, {
      idPrefix: 'pt-sonic-deflect',
      x: tower.x,
      y: tower.y + 0.5,
      z: tower.z,
      color: '#67e8f9',
      duration: 0.45,
      scale: 1.2,
      kind: 'special',
    });
    pushPowerVfx(s, {
      kind: 'casco_deflect',
      x: tower.x,
      y: tower.y + 0.5,
      z: tower.z,
      radius: 0.9,
      intensity: 1,
      color: '#38bdf8',
      duration: 0.6,
    });
    return true;
  }

  if ((tower.breezeDeflectTimer ?? 0) > 0 && (tower.breezeBlocksRemaining ?? 0) > 0) {
    tower.breezeBlocksRemaining = Math.max(0, (tower.breezeBlocksRemaining ?? 0) - 1);
    if (tower.breezeBlocksRemaining === 0) {
      tower.breezeDeflectTimer = 0;
    }
    tower.evadeFlashTimer = 0.55;
    pushParticleBurst(s, {
      idPrefix: 'pt-breeze-deflect',
      x: tower.x,
      y: tower.y + 0.5,
      z: tower.z,
      color: '#34d399',
      duration: 0.45,
      scale: 1.2,
      kind: 'special',
    });
    pushPowerVfx(s, {
      kind: 'brisa_deflect',
      x: tower.x,
      y: tower.y + 0.5,
      z: tower.z,
      radius: 0.85,
      intensity: 1,
      color: '#34d399',
      duration: 0.58,
    });
    return true;
  }

  if ((tower.dewMistTimer ?? 0) > 0 && (tower.dewBlocksRemaining ?? 0) > 0) {
    tower.dewBlocksRemaining = Math.max(0, (tower.dewBlocksRemaining ?? 0) - 1);
    if (tower.dewBlocksRemaining === 0) {
      tower.dewMistTimer = 0;
    }
    tower.evadeFlashTimer = 0.55;
    pushParticleBurst(s, {
      idPrefix: 'pt-dew-deflect',
      x: tower.x,
      y: tower.y + 0.5,
      z: tower.z,
      color: '#bae6fd',
      duration: 0.45,
      scale: 1.2,
      kind: 'special',
    });
    pushPowerVfx(s, {
      kind: 'nuvem_deflect',
      x: tower.x,
      y: tower.y + 0.5,
      z: tower.z,
      radius: 0.9,
      intensity: 1,
      color: '#bae6fd',
      duration: 0.58,
    });
    return true;
  }

  return false;
}

export function tryTriggerCamouflageEvade(
  s: SimState,
  targetUnitInstanceId: string,
): boolean {
  const tower = s.placedTowers.find(
    (t) =>
      t.unitInstanceId === targetUnitInstanceId &&
      !t.incapacitated &&
      t.hp > 0 &&
      (t.camouflageTimer ?? 0) > 0,
  );
  if (!tower) return false;

  tower.evadeFlashTimer = 0.55;
  pushParticleBurst(s, {
    idPrefix: 'pt-camo-evade',
    x: tower.x,
    y: tower.y + 0.5,
    z: tower.z,
    color: '#6366f1',
    duration: 0.45,
    scale: 1.2,
    kind: 'special',
  });
  return true;
}

export function applyDamageToGuardian(
  s: SimState,
  unitInstanceId: string,
  rawDamage: number,
  callbacks: SimStepCallbacks = {},
  options: { isDirectHit?: boolean } = {},
): boolean {
  const unit = s.ownedUnits.find((u) => u.instanceId === unitInstanceId);
  const tower = s.placedTowers.find((t) => t.unitInstanceId === unitInstanceId);
  if (!unit && !tower) return false;

  const characterId = unit?.characterId ?? tower!.characterId;
  const starLevel = unit?.starLevel ?? 1;
  const def = getCharacterDef(characterId);
  const record = getOrInitGuardianHealth(s, unitInstanceId, characterId, starLevel);
  if (record.incapacitated || record.hp <= 0) return false;

  const incomingDamage = Math.max(1, Math.round(rawDamage));
  const currentShield = Math.max(0, record.shield ?? 0);
  const absorbedByShield = Math.min(currentShield, incomingDamage);
  const hpDamage = incomingDamage - absorbedByShield;
  let nextShield = currentShield - absorbedByShield;

  const prevRatio = record.maxHp > 0 ? record.hp / record.maxHp : 0;
  const nextHp = Math.max(0, record.hp - hpDamage);
  const becameIncapacitated = nextHp <= 0;
  let shieldTriggered = false;

  if (becameIncapacitated) {
    nextShield = 0;
    record.tauntTimer = 0;
    clearTauntFromUnit(s, unitInstanceId);
  } else if (
    options.isDirectHit &&
    def.passiveTrait?.kind === 'couraca_cratera' &&
    (record.couracaCooldown ?? 0) <= 0 &&
    incomingDamage >=
      record.maxHp *
        (def.passiveTrait.triggerHitRatio ?? DEFAULT_COURACA_TRIGGER_RATIO)
  ) {
    const maxShield = Math.max(
      1,
      Math.round(
        record.maxHp *
          (def.passiveTrait.maxShieldRatio ?? DEFAULT_COURACA_MAX_SHIELD_RATIO),
      ),
    );
    const shieldGain = Math.max(
      1,
      Math.round(
        record.maxHp *
          (def.passiveTrait.shieldGainRatio ?? DEFAULT_COURACA_SHIELD_GAIN_RATIO),
      ),
    );
    nextShield = Math.min(maxShield, nextShield + shieldGain);
    record.maxShield = maxShield;
    record.couracaCooldown = def.passiveTrait.cooldownSeconds;
    shieldTriggered = true;
  }

  record.hp = nextHp;
  record.shield = nextShield;
  record.incapacitated = becameIncapacitated;

  if (tower) {
    tower.hp = nextHp;
    tower.maxHp = record.maxHp;
    tower.shield = nextShield;
    tower.maxShield = record.maxShield ?? 0;
    tower.couracaCooldown = record.couracaCooldown ?? 0;
    tower.passiveCooldown = record.passiveCooldown ?? 0;
    tower.specialCooldown = record.specialCooldown ?? 0;
    tower.tauntTimer = record.tauntTimer ?? 0;
    tower.incapacitated = becameIncapacitated;
    tower.hitFlashTimer = 0.14;
  }

  if (becameIncapacitated) {
    if (characterId === PACTARIO_ID) {
      syncContractState(s);
    }
    recordContractIncapacitation(s);
  }

  if (tower) {

    if (shieldTriggered) {
      pushParticleBurst(s, {
        idPrefix: 'pt-lunar-shield',
        x: tower.x,
        y: tower.y + 0.5,
        z: tower.z,
        color: '#93C5FD',
        duration: 0.55,
        scale: 1.35,
        kind: 'special',
      });
    }

    if (becameIncapacitated) {
      tower.animState = 'Faint';
      tower.animNonce += 1;
      tower.speedBuffTimer = 0;
      tower.speedBuffAmount = 0;
      tower.cadenceDebuffTimer = 0;
      tower.cadenceDebuffAmount = 0;
      tower.auraInterferenceTimer = 0;
      tower.auraInterferenceAmount = 0;
      tower.hatchShieldTimer = 0;
      tower.hatchBlocksRemaining = 0;
      tower.sonicShellTimer = 0;
      tower.sonicBlocksRemaining = 0;
      tower.breezeDeflectTimer = 0;
      tower.breezeBlocksRemaining = 0;
      tower.dewMistTimer = 0;
      tower.dewBlocksRemaining = 0;
      tower.impulseBuffTimer = 0;
      tower.impulseBuffAmount = 0;
      pushParticleBurst(s, {
        idPrefix: 'pt-g-faint',
        x: tower.x,
        y: tower.y + 0.45,
        z: tower.z,
        color: '#ef4444',
        duration: 0.65,
        scale: 1.35,
        kind: 'faint',
      });
    }
  }

  callbacks.onGuardianDamaged?.(characterId, unitInstanceId);
  if (shieldTriggered) {
    callbacks.onShieldTriggered?.(characterId, unitInstanceId);
  }

  if (becameIncapacitated) {
    callbacks.onFaint?.();
    callbacks.onGuardianIncapacitated?.(characterId, unitInstanceId);
  } else if (
    prevRatio > LOW_HP_ALERT_RATIO &&
    nextHp / record.maxHp <= LOW_HP_ALERT_RATIO
  ) {
    callbacks.onGuardianLowHp?.(characterId, unitInstanceId);
  }

  return true;
}

export function tickGuardianTimers(s: SimState, dt: number): void {
  for (const [instanceId, record] of Object.entries(s.unitHealthByInstanceId)) {
    if ((record.couracaCooldown ?? 0) > 0) {
      record.couracaCooldown = Math.max(0, (record.couracaCooldown ?? 0) - dt);
    }
    if ((record.passiveCooldown ?? 0) > 0) {
      record.passiveCooldown = Math.max(0, (record.passiveCooldown ?? 0) - dt);
    }
    if ((record.specialCooldown ?? 0) > 0) {
      record.specialCooldown = Math.max(0, (record.specialCooldown ?? 0) - dt);
    }
    if ((record.tauntTimer ?? 0) > 0) {
      const nextTaunt = Math.max(0, (record.tauntTimer ?? 0) - dt);
      record.tauntTimer = nextTaunt;
      if (nextTaunt === 0) {
        clearTauntFromUnit(s, instanceId);
      }
    }
  }

  for (const tower of s.placedTowers) {
    const rec = s.unitHealthByInstanceId[tower.unitInstanceId];
    if (rec) {
      tower.couracaCooldown = rec.couracaCooldown ?? 0;
      tower.passiveCooldown = rec.passiveCooldown ?? 0;
      tower.specialCooldown = rec.specialCooldown ?? 0;
      tower.tauntTimer = rec.tauntTimer ?? 0;
    } else {
      tower.couracaCooldown = Math.max(0, (tower.couracaCooldown ?? 0) - dt);
      tower.passiveCooldown = Math.max(0, (tower.passiveCooldown ?? 0) - dt);
      tower.specialCooldown = Math.max(0, (tower.specialCooldown ?? 0) - dt);
      if ((tower.tauntTimer ?? 0) > 0) {
        tower.tauntTimer = Math.max(0, (tower.tauntTimer ?? 0) - dt);
        if (tower.tauntTimer === 0) {
          clearTauntFromUnit(s, tower.unitInstanceId);
        }
      }
    }

    if ((tower.camouflageTimer ?? 0) > 0) {
      tower.camouflageTimer = Math.max(0, (tower.camouflageTimer ?? 0) - dt);
    }
    if ((tower.catalystBuffTimer ?? 0) > 0) {
      tower.catalystBuffTimer = Math.max(0, (tower.catalystBuffTimer ?? 0) - dt);
      if (tower.catalystBuffTimer === 0) {
        tower.catalystBuffAmount = 0;
      }
    }
    if ((tower.waxShieldTimer ?? 0) > 0) {
      tower.waxShieldTimer = Math.max(0, (tower.waxShieldTimer ?? 0) - dt);
    }
    if ((tower.hatchShieldTimer ?? 0) > 0) {
      tower.hatchShieldTimer = Math.max(0, (tower.hatchShieldTimer ?? 0) - dt);
      if (tower.hatchShieldTimer === 0) {
        tower.hatchBlocksRemaining = 0;
      }
    }
    if ((tower.sonicShellTimer ?? 0) > 0) {
      tower.sonicShellTimer = Math.max(0, (tower.sonicShellTimer ?? 0) - dt);
      if (tower.sonicShellTimer === 0) {
        tower.sonicBlocksRemaining = 0;
      }
    }
    if ((tower.breezeDeflectTimer ?? 0) > 0) {
      tower.breezeDeflectTimer = Math.max(0, (tower.breezeDeflectTimer ?? 0) - dt);
      if (tower.breezeDeflectTimer === 0) {
        tower.breezeBlocksRemaining = 0;
      }
    }
    if ((tower.dewMistTimer ?? 0) > 0) {
      tower.dewMistTimer = Math.max(0, (tower.dewMistTimer ?? 0) - dt);
      if (tower.dewMistTimer === 0) {
        tower.dewBlocksRemaining = 0;
      }
    }
    if ((tower.impulseBuffTimer ?? 0) > 0) {
      tower.impulseBuffTimer = Math.max(0, (tower.impulseBuffTimer ?? 0) - dt);
      if (tower.impulseBuffTimer === 0) {
        tower.impulseBuffAmount = 0;
      }
    }

    if ((tower.waxShieldTimer ?? 0) === 0 && (tower.hatchShieldTimer ?? 0) === 0) {
      const towerDef = getCharacterDef(tower.characterId);
      if (towerDef.passiveTrait?.kind !== 'couraca_cratera' && (tower.maxShield ?? 0) > 0) {
        tower.shield = 0;
        tower.maxShield = 0;
        if (rec) {
          rec.shield = 0;
          rec.maxShield = 0;
        }
      }
    }
  }
}

export function recoverGuardiansBetweenWaves(s: SimState): void {
  for (const enemy of s.enemies) {
    enemy.tauntedByUnitId = null;
    enemy.tauntTimer = 0;
  }

  for (const unit of s.ownedUnits) {
    const rec = s.unitHealthByInstanceId[unit.instanceId];
    if (!rec) continue;
    const def = getCharacterDef(unit.characterId);
    const maxHp = computeGuardianMaxHp(def, unit.starLevel);
    rec.maxHp = maxHp;
    rec.maxShield = computeExpectedMaxShield(def, maxHp);
    if (def.passiveTrait?.kind !== 'couraca_cratera') {
      rec.shield = 0;
    }
    rec.tauntTimer = 0;

    if (rec.incapacitated) {
      rec.incapacitated = false;
      rec.shield = 0;
      rec.hp = Math.max(1, Math.round(maxHp * WAVE_REVIVE_INCAPACITATED_RATIO));
    } else if (rec.hp < maxHp) {
      const healAmount = Math.max(1, Math.round(maxHp * WAVE_RECOVERY_LIVING_RATIO));
      rec.hp = Math.min(maxHp, rec.hp + healAmount);
    }
  }

  for (const tower of s.placedTowers) {
    const unit = s.ownedUnits.find((u) => u.instanceId === tower.unitInstanceId);
    const starLevel = unit?.starLevel ?? 1;
    const wasIncapacitated = tower.incapacitated;
    tower.speedBuffTimer = 0;
    tower.speedBuffAmount = 0;
    tower.cadenceDebuffTimer = 0;
    tower.cadenceDebuffAmount = 0;
    tower.auraInterferenceTimer = 0;
    tower.auraInterferenceAmount = 0;
    tower.camouflageTimer = 0;
    tower.waxShieldTimer = 0;
    tower.catalystBuffTimer = 0;
    tower.catalystBuffAmount = 0;
    tower.hatchShieldTimer = 0;
    tower.hatchBlocksRemaining = 0;
    tower.sonicShellTimer = 0;
    tower.sonicBlocksRemaining = 0;
    tower.breezeDeflectTimer = 0;
    tower.breezeBlocksRemaining = 0;
    tower.dewMistTimer = 0;
    tower.dewBlocksRemaining = 0;
    tower.impulseBuffTimer = 0;
    tower.impulseBuffAmount = 0;
    syncPlacedTowerHealth(s, tower, starLevel);
    if (wasIncapacitated && !tower.incapacitated) {
      tower.animState = 'Idle';
      tower.animNonce += 1;
    }
  }
}
