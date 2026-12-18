import {
  getEffectiveSlowForEnemy,
  tryApplyRootToEnemy,
} from './combatRules';
import { samplePathPosition } from './placementRules';
import { getOrInitGuardianHealth } from './guardianCombatRules';
import {
  MARULHINHO_WET_DURATION_SPECIAL,
  WAX_SHIELD_DURATION_SECONDS,
  WAX_SHIELD_GAIN_RATIO,
  WAX_SHIELD_MAX_RATIO,
  WHIRLPOOL_DPS,
  WHIRLPOOL_DURATION,
  WHIRLPOOL_PULL_STRENGTH,
  WHIRLPOOL_RADIUS,
  WHIRLPOOL_SLOW,
} from './batchFourPowerConstants';
import { pushPowerVfx } from '../simulation/powerVfx';
import type { SimState } from '../simulation/types';
import type {
  CharacterDef,
  EnemyInstance,
  PlacedTower,
  SpecialPowerConfig,
  StageId,
} from '../../types/game';

export function applyWetState(
  enemy: EnemyInstance,
  sourceUnitId: string | undefined,
  duration: number,
): void {
  enemy.wetTimer = Math.max(enemy.wetTimer ?? 0, duration);
  if (sourceUnitId) {
    enemy.wetSourceUnitId = sourceUnitId;
  }
}

function grantWaxShieldToTower(
  s: SimState,
  tower: PlacedTower,
  originX: number,
  originY: number,
  originZ: number,
): void {
  const unit = s.ownedUnits.find((u) => u.instanceId === tower.unitInstanceId);
  const rec = getOrInitGuardianHealth(
    s,
    tower.unitInstanceId,
    tower.characterId,
    unit?.starLevel ?? 1,
  );
  if (rec.incapacitated || rec.hp <= 0) return;

  const waxGain = Math.max(18, Math.round(rec.maxHp * WAX_SHIELD_GAIN_RATIO));
  const waxCap = Math.max(
    rec.maxShield ?? 0,
    Math.round(rec.maxHp * WAX_SHIELD_MAX_RATIO),
  );
  rec.maxShield = waxCap;
  rec.shield = Math.min(waxCap, (rec.shield ?? 0) + waxGain);
  tower.waxShieldTimer = WAX_SHIELD_DURATION_SECONDS;
  tower.shield = rec.shield;
  tower.maxShield = rec.maxShield;

  pushPowerVfx(s, {
    kind: 'wax_shield',
    x: originX,
    y: originY + 0.5,
    z: originZ,
    targetX: tower.x,
    targetY: tower.y + 0.5,
    targetZ: tower.z,
    radius: 0.85,
    intensity: 1,
    color: '#F5D033',
    duration: 0.85,
  });
}

export function applyMelirioSpecialPower(
  s: SimState,
  sourceTower: PlacedTower | undefined,
  sourceDef: CharacterDef,
  power: SpecialPowerConfig,
  target: EnemyInstance,
  effectiveRange: number,
  isEvolved: boolean,
): boolean {
  if (isEvolved) {
    // Evolução: Escudo de Cera Protetora (substitui Sinergia Floral & Coleta de Néctar)
    if (sourceTower) {
      grantWaxShieldToTower(
        s,
        sourceTower,
        sourceTower.x,
        sourceTower.y,
        sourceTower.z,
      );
      for (const ally of s.placedTowers) {
        if (ally.slotId === sourceTower.slotId || ally.incapacitated || ally.hp <= 0) {
          continue;
        }
        const dist = Math.hypot(ally.x - sourceTower.x, ally.z - sourceTower.z);
        if (dist <= effectiveRange) {
          grantWaxShieldToTower(
            s,
            ally,
            sourceTower.x,
            sourceTower.y,
            sourceTower.z,
          );
        }
      }
    }
    target.effectivenessNotice = {
      text: 'ESCUDO DE CERA!',
      timer: 1.35,
      color: '#F5D033',
    };
    return true;
  }

  // Base: Sinergia Floral + Coleta de Néctar
  const radius = power.hazardRadius ?? 1.75;
  const duration = power.hazardDuration ?? 4.0;
  const slow = power.hazardSlow ?? 0.35;
  const rootDuration = power.rootDuration ?? 2.2;
  const rootedEnemyIds: string[] = [];

  for (const en of s.enemies) {
    if (en.fainting || en.hp <= 0) continue;
    const dist = Math.hypot(en.x - target.x, en.z - target.z);
    if (dist <= radius) {
      rootedEnemyIds.push(en.id);
      const rootResult = tryApplyRootToEnemy(en, rootDuration);
      if (rootResult.applied) {
        en.effectivenessNotice = {
          text:
            en.kind === 'desatador'
              ? 'DESATADO (-40% RAIZ)'
              : 'SINERGIA FLORAL!',
          timer: 1.25,
          color: en.kind === 'desatador' ? '#c084fc' : '#facc15',
        };
      }
    }
  }

  s.hazardZones.push({
    id: `hz-${s.nextUid++}`,
    x: target.x,
    y: 0.02,
    z: target.z,
    radius,
    duration,
    age: 0,
    dps: 12,
    slowFactor: slow,
    kind: 'floral',
    color: '#F5D033',
    sourceCharacterId: sourceDef.id,
    sourceUnitInstanceId: sourceTower?.unitInstanceId,
    rootDuration,
    rootedEnemyIds,
  });

  const bonusGold = power.bonusGold ?? 12;
  s.gold += bonusGold;

  pushPowerVfx(s, {
    kind: 'swarm_harvest',
    x: target.x,
    y: target.y + 0.05,
    z: target.z,
    originX: sourceTower?.x ?? target.x,
    originY: (sourceTower?.y ?? target.y) + 0.55,
    originZ: sourceTower?.z ?? target.z,
    radius,
    intensity: 1,
    color: '#E6A820',
    duration: 0.9,
  });
  if (sourceTower) {
    pushPowerVfx(s, {
      kind: 'nectar_collect',
      x: sourceTower.x,
      y: sourceTower.y + 0.85,
      z: sourceTower.z,
      radius: 0.9,
      intensity: bonusGold,
      color: '#F5D033',
      duration: 0.95,
    });
  }
  return true;
}

export function applyMarulhinhoSpecialPower(
  s: SimState,
  sourceTower: PlacedTower | undefined,
  sourceDef: CharacterDef,
  power: SpecialPowerConfig,
  target: EnemyInstance,
  isEvolved: boolean,
): boolean {
  const stageId: StageId = s.stageId;

  if (isEvolved) {
    // Evolução: Redemoinho de Baixamar (substitui Onda de Maré)
    s.hazardZones.push({
      id: `hz-${s.nextUid++}`,
      x: target.x,
      y: 0.02,
      z: target.z,
      radius: WHIRLPOOL_RADIUS,
      duration: WHIRLPOOL_DURATION,
      age: 0,
      dps: WHIRLPOOL_DPS,
      slowFactor: WHIRLPOOL_SLOW,
      kind: 'whirlpool',
      color: '#2ABDB4',
      sourceCharacterId: sourceDef.id,
      sourceUnitInstanceId: sourceTower?.unitInstanceId,
      pullStrength: WHIRLPOOL_PULL_STRENGTH,
    });
    applyWetState(
      target,
      sourceTower?.unitInstanceId,
      MARULHINHO_WET_DURATION_SPECIAL,
    );
    target.effectivenessNotice = {
      text: 'REDEMOINHO!',
      timer: 1.3,
      color: '#7EE2D8',
    };
    pushPowerVfx(s, {
      kind: 'whirlpool',
      x: target.x,
      y: target.y + 0.06,
      z: target.z,
      originX: sourceTower?.x ?? target.x,
      originY: (sourceTower?.y ?? target.y) + 0.5,
      originZ: sourceTower?.z ?? target.z,
      radius: WHIRLPOOL_RADIUS,
      intensity: 1,
      color: '#2ABDB4',
      duration: 0.95,
    });
    return true;
  }

  // Base: Onda de Maré (empurra + lentidão + Estado Molhado)
  const pushProgress = Math.min(
    0.12,
    Math.max(0.03, (power.pushBackDistance ?? 1.6) * 0.04),
  );
  const slowDur = power.duration ?? 3.5;
  const slowRaw = power.slowFactor ?? 0.45;
  const waveRadius = power.splashRadius ?? 1.85;
  const impactX = target.x;
  const impactZ = target.z;

  const applyWavePush = (en: EnemyInstance, fraction: number) => {
    en.pathProgress = Math.max(0, en.pathProgress - pushProgress * fraction);
    const pos = samplePathPosition(en.pathProgress, stageId);
    en.x = pos.x;
    en.y = pos.y;
    en.z = pos.z;
    en.yaw = pos.yaw;
    en.slowTimer = Math.max(en.slowTimer, slowDur);
    en.slowFactor = Math.max(en.slowFactor, getEffectiveSlowForEnemy(en, slowRaw));
    applyWetState(
      en,
      sourceTower?.unitInstanceId,
      MARULHINHO_WET_DURATION_SPECIAL,
    );
  };

  applyWavePush(target, 1.0);
  target.effectivenessNotice = {
    text: 'ONDA DE MARÉ!',
    timer: 1.3,
    color: '#7EE2D8',
  };

  for (const other of s.enemies) {
    if (other.id === target.id || other.fainting || other.hp <= 0) continue;
    const dist = Math.hypot(other.x - impactX, other.z - impactZ);
    if (dist <= waveRadius) {
      applyWavePush(other, 0.7);
    }
  }

  pushPowerVfx(s, {
    kind: 'tide_wave',
    x: sourceTower?.x ?? impactX,
    y: (sourceTower?.y ?? target.y) + 0.45,
    z: sourceTower?.z ?? impactZ,
    targetX: impactX,
    targetY: target.y + 0.15,
    targetZ: impactZ,
    radius: waveRadius,
    intensity: 1,
    color: '#2ABDB4',
    duration: 0.78,
  });
  return true;
}
