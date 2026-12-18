import {
  DUPLICATE_CAPTURE_GOLD,
  DUPLICATE_CAPTURE_XP,
  LUNALITO_GRAVITY_CALL,
} from '../constants';
import { EVOLVED_LUNALITO_CONFIG } from '../data/powerEvolutionsConfig';
import {
  applyUnitXp,
  canRecruitSpeciesCopy,
  getCharacterDef,
  getEffectiveActivatableKind,
  getOrInitGuardianHealth,
  isUnitXpUpgradeReady,
  samplePathPosition,
  syncPlacedTowerHealth,
} from '../rules';
import type { SimState, SimStepCallbacks } from '../simulation';
import { pushParticleBurst } from '../simulation/particles';
import { pushPowerVfx } from '../simulation/powerVfx';
import type { MentorMessage, OwnedUnit } from '../../types/game';

export interface ActivateGravityCallResult {
  activated: boolean;
  affectedCount: number;
  reason?: string;
}

export function activateGravityCallAction(
  s: SimState,
  slotId: string,
  callbacks: SimStepCallbacks = {},
): ActivateGravityCallResult {
  const tower = s.placedTowers.find((t) => t.slotId === slotId);
  if (!tower) {
    return {
      activated: false,
      affectedCount: 0,
      reason: 'Guardião não encontrado.',
    };
  }
  if (tower.incapacitated || tower.hp <= 0) {
    return {
      activated: false,
      affectedCount: 0,
      reason: 'Guardião incapacitado não pode ativar o especial.',
    };
  }

  const def = getCharacterDef(tower.characterId);
  const unit = s.ownedUnits.find((u) => u.instanceId === tower.unitInstanceId);
  const activatableKind = getEffectiveActivatableKind(unit, def);
  const power = def.specialPower;
  if (
    activatableKind !== 'gravity_call' &&
    activatableKind !== 'lunar_anchor'
  ) {
    return {
      activated: false,
      affectedCount: 0,
      reason: 'Este guardião não possui habilidade ativável.',
    };
  }

  const currentCooldown = tower.specialCooldown ?? 0;
  if (currentCooldown > 0) {
    return {
      activated: false,
      affectedCount: 0,
      reason: `Recarregando (${currentCooldown.toFixed(1)}s).`,
    };
  }

  if (tower.energy < def.maxEnergy) {
    return {
      activated: false,
      affectedCount: 0,
      reason: `Energia insuficiente (${Math.floor(tower.energy)}/${def.maxEnergy}).`,
    };
  }

  if (activatableKind === 'lunar_anchor') {
    const castRange = EVOLVED_LUNALITO_CONFIG.castRange;
    let anchorEnemy = s.enemies
      .filter(
        (e) =>
          !e.fainting &&
          e.hp > 0 &&
          Math.hypot(e.x - tower.x, e.z - tower.z) <= castRange,
      )
      .sort((a, b) => b.pathProgress - a.pathProgress)[0];

    let anchorX = tower.x;
    let anchorY = tower.y;
    let anchorZ = tower.z;
    if (anchorEnemy) {
      anchorX = anchorEnemy.x;
      anchorY = anchorEnemy.y;
      anchorZ = anchorEnemy.z;
    } else {
      let bestDistSq = Infinity;
      const samples = 24;
      for (let i = 0; i <= samples; i++) {
        const pt = samplePathPosition(i / samples, s.stageId);
        const dSq = (pt.x - tower.x) ** 2 + (pt.z - tower.z) ** 2;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          anchorX = pt.x;
          anchorY = pt.y;
          anchorZ = pt.z;
        }
      }
    }

    const cooldownSeconds = EVOLVED_LUNALITO_CONFIG.cooldownSeconds;
    tower.energy = 0;
    tower.specialCooldown = cooldownSeconds;
    tower.facingYaw = Math.atan2(anchorX - tower.x, anchorZ - tower.z);
    if (tower.evolveAnimTimer <= 0) {
      tower.animState = 'Attack_Special';
      tower.animNonce += 1;
    }

    const rec = s.unitHealthByInstanceId[tower.unitInstanceId];
    if (rec) {
      rec.specialCooldown = cooldownSeconds;
    }

    s.hazardZones.push({
      id: `hz-${s.nextUid++}`,
      x: anchorX,
      y: 0.02,
      z: anchorZ,
      radius: EVOLVED_LUNALITO_CONFIG.zoneRadius,
      duration: EVOLVED_LUNALITO_CONFIG.zoneDuration,
      age: 0,
      dps: EVOLVED_LUNALITO_CONFIG.zoneDps,
      slowFactor: EVOLVED_LUNALITO_CONFIG.zoneSlow,
      kind: 'lunar_anchor',
      color: '#B9A5E8',
      sourceCharacterId: def.id,
      sourceUnitInstanceId: tower.unitInstanceId,
    });

    let affectedCount = 0;
    for (const enemy of s.enemies) {
      if (enemy.fainting || enemy.hp <= 0) continue;
      if (
        Math.hypot(enemy.x - anchorX, enemy.z - anchorZ) <=
        EVOLVED_LUNALITO_CONFIG.zoneRadius
      ) {
        enemy.effectivenessNotice = {
          text: 'ÂNCORA LUNAR!',
          timer: 1.25,
          color: '#B9A5E8',
        };
        affectedCount += 1;
      }
    }

    pushParticleBurst(s, {
      idPrefix: 'pt-lunar-anchor',
      x: anchorX,
      y: anchorY + 0.35,
      z: anchorZ,
      color: '#B9A5E8',
      duration: 0.75,
      scale: 1.65,
      kind: 'special',
    });
    pushPowerVfx(s, {
      kind: 'ancora_lunar',
      x: tower.x,
      y: tower.y + 0.45,
      z: tower.z,
      targetX: anchorX,
      targetY: anchorY + 0.05,
      targetZ: anchorZ,
      radius: EVOLVED_LUNALITO_CONFIG.zoneRadius,
      intensity: affectedCount > 0 ? 1 : 0.85,
      color: '#B9A5E8',
      duration: 0.95,
    });

    const soundElement = def.elementLabel ?? def.faction;
    callbacks.onSpecial?.(soundElement, def.id);
    callbacks.onGravityCall?.(def.id, tower.unitInstanceId);

    return { activated: true, affectedCount };
  }

  if (!power) {
    return {
      activated: false,
      affectedCount: 0,
      reason: 'Este guardião não possui habilidade ativável.',
    };
  }

  const tauntRadius = power.tauntRadius ?? LUNALITO_GRAVITY_CALL.tauntRadius ?? 2.75;
  const tauntDuration =
    power.tauntDuration ?? LUNALITO_GRAVITY_CALL.tauntDuration ?? 4.5;
  const cooldownSeconds =
    power.cooldownSeconds ?? LUNALITO_GRAVITY_CALL.cooldownSeconds ?? 10;

  tower.energy = 0;
  tower.specialCooldown = cooldownSeconds;
  tower.tauntTimer = tauntDuration;
  if (tower.evolveAnimTimer <= 0) {
    tower.animState = 'Attack_Special';
    tower.animNonce += 1;
  }

  const rec = s.unitHealthByInstanceId[tower.unitInstanceId];
  if (rec) {
    rec.specialCooldown = cooldownSeconds;
    rec.tauntTimer = tauntDuration;
  }

  let affectedCount = 0;
  for (const enemy of s.enemies) {
    if (enemy.fainting || enemy.hp <= 0) continue;
    const dist = Math.hypot(enemy.x - tower.x, enemy.z - tower.z);
    if (dist <= tauntRadius) {
      enemy.tauntedByUnitId = tower.unitInstanceId;
      enemy.tauntTimer = tauntDuration;
      enemy.effectivenessNotice = {
        text: 'ATRAÍDO!',
        timer: 1.25,
        color: '#93c5fd',
      };
      affectedCount += 1;
      pushParticleBurst(s, {
        idPrefix: 'pt-taunt-en',
        x: enemy.x,
        y: enemy.y + 0.45,
        z: enemy.z,
        color: '#93c5fd',
        duration: 0.4,
        scale: 0.95,
        kind: 'special',
      });
    }
  }

  pushParticleBurst(s, {
    idPrefix: 'pt-gravity',
    x: tower.x,
    y: tower.y + 0.45,
    z: tower.z,
    color: '#93c5fd',
    duration: 0.75,
    scale: 1.75,
    kind: 'special',
  });
  pushPowerVfx(s, {
    kind: 'gravity_call',
    x: tower.x,
    y: tower.y + 0.36,
    z: tower.z,
    radius: tauntRadius,
    intensity: affectedCount > 0 ? 1 : 0.75,
    color: '#93c5fd',
    duration: 0.85,
  });

  const soundElement = def.elementLabel ?? def.faction;
  callbacks.onSpecial?.(soundElement, def.id);
  callbacks.onGravityCall?.(def.id, tower.unitInstanceId);

  return { activated: true, affectedCount };
}

export interface RecruitAllyCopyResult {
  recruited: boolean;
  unit?: OwnedUnit;
  message: string;
}

export function recruitAllyCopyAction(
  s: SimState,
  characterId: string,
): RecruitAllyCopyResult {
  const def = getCharacterDef(characterId);
  if (def.isCapturableArchetype) {
    return {
      recruited: false,
      message: `${def.name} só pode ser obtido capturando em combate (<= 25% HP).`,
    };
  }

  const check = canRecruitSpeciesCopy(s.ownedUnits, def.id);
  if (!check.allowed) {
    return {
      recruited: false,
      message: check.reason ?? `Limite de cópias de ${def.name} atingido.`,
    };
  }

  const newUnit: OwnedUnit = {
    instanceId: `unit-copy-${s.nextUid++}`,
    characterId: def.id,
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  };
  s.ownedUnits = [...s.ownedUnits, newUnit];

  return {
    recruited: true,
    unit: newUnit,
    message: `Nova cópia de ${def.name} (${check.currentCount + 1}/${check.maxCount}) adicionada ao Banco.`,
  };
}

export interface ResolveCaptureChoiceResult {
  resolved: boolean;
  mode?: 'recruit' | 'strengthen';
  recruitedUnitId?: string;
  strengthenedUnitId?: string;
  evolved?: boolean;
  upgradeReady?: boolean;
  sfx: 'capture_success' | 'error' | 'none';
  mentor?: Omit<MentorMessage, 'id'>;
}

export function resolveCaptureChoiceAction(
  s: SimState,
  token: string,
  mode: 'recruit' | 'strengthen',
  targetInstanceId?: string,
): ResolveCaptureChoiceResult {
  const choice = s.pendingCaptureChoice;
  if (!choice || choice.token !== token) {
    return { resolved: false, sfx: 'none' };
  }

  const recDef = getCharacterDef(choice.characterId);

  if (mode === 'recruit') {
    const eligibility = canRecruitSpeciesCopy(s.ownedUnits, choice.characterId);
    if (!eligibility.allowed) {
      choice.canRecruitCopy = false;
      choice.recruitBlockReason = eligibility.reason;
      return {
        resolved: false,
        sfx: 'error',
        mentor: {
          title: `Limite de ${recDef.name}`,
          text:
            eligibility.reason ??
            'Você já atingiu o limite de cópias desta espécie. Escolha fortalecer uma cópia existente.',
          expression: 'alert',
        },
      };
    }

    s.pendingCaptureChoice = null;
    const recruitId = `unit-cap-${s.nextUid++}`;
    const recruited: OwnedUnit = {
      instanceId: recruitId,
      characterId: choice.characterId,
      starLevel: 1,
      xp: 0,
      xpToNext: 100,
      capturedFromWave: choice.waveNumber,
    };
    s.ownedUnits = [...s.ownedUnits, recruited];

    return {
      resolved: true,
      mode: 'recruit',
      recruitedUnitId: recruitId,
      sfx: 'capture_success',
      mentor: {
        title: `Nova cópia de ${recDef.name}!`,
        text: `Agora você tem ${eligibility.currentCount + 1}/${eligibility.maxCount} cópias de ${recDef.name} com evolução independente.`,
        expression: 'excited',
      },
    };
  }

  const preferredId =
    targetInstanceId && choice.existingUnitIds.includes(targetInstanceId)
      ? targetInstanceId
      : choice.existingUnitIds[0];

  let existingIdx = s.ownedUnits.findIndex((u) => u.instanceId === preferredId);
  if (existingIdx < 0) {
    existingIdx = s.ownedUnits.findIndex(
      (u) => u.characterId === choice.characterId,
    );
  }
  if (existingIdx < 0) {
    s.pendingCaptureChoice = null;
    return { resolved: false, sfx: 'none' };
  }

  s.pendingCaptureChoice = null;
  const { updated, unlockedUpgrade } = applyUnitXp(
    s.ownedUnits[existingIdx],
    DUPLICATE_CAPTURE_XP,
  );
  s.ownedUnits = s.ownedUnits.map((u, i) => (i === existingIdx ? updated : u));
  s.gold += DUPLICATE_CAPTURE_GOLD;
  const upgradeReady = isUnitXpUpgradeReady(updated);

  if (s.placedTowers.some((t) => t.unitInstanceId === updated.instanceId)) {
    const placedExisting = s.placedTowers.find(
      (t) => t.unitInstanceId === updated.instanceId,
    );
    if (placedExisting) {
      syncPlacedTowerHealth(s, placedExisting, updated.starLevel);
    }
  } else if (s.unitHealthByInstanceId[updated.instanceId]) {
    getOrInitGuardianHealth(
      s,
      updated.instanceId,
      updated.characterId,
      updated.starLevel,
    );
  }

  return {
    resolved: true,
    mode: 'strengthen',
    strengthenedUnitId: updated.instanceId,
    evolved: false,
    upgradeReady,
    sfx: 'capture_success',
    mentor: {
      title: unlockedUpgrade
        ? `${recDef.name} pronto para evoluir!`
        : `${recDef.name} Fortalecido!`,
      text: unlockedUpgrade
        ? `A cópia selecionada recebeu +${DUPLICATE_CAPTURE_XP} XP (+${DUPLICATE_CAPTURE_GOLD} Ouro) e já pode evoluir para ${updated.starLevel + 1}★!`
        : `A cópia selecionada recebeu +${DUPLICATE_CAPTURE_XP} XP e +${DUPLICATE_CAPTURE_GOLD} Ouro.`,
      expression: 'excited',
    },
  };
}
