import {
  LAMPARIM_CHARACTER_ID,
  LAMPARIM_V2_BASE_POWER,
  LAMPARIM_V2_LANTERN_CONFIG,
  LAMPARIM_V2_MIN_FORM_LEVEL,
} from '../data/lamparimV2Config';
import { isEnemyKindCapturable } from './combatRules';
import { onEnemyDamagedByNonRecursiveSource } from './cipoalhoV2Rules';
import { samplePathPosition } from './placementRules';
import { pushPowerVfx } from '../simulation/powerVfx';
import type { SimState, SimStepCallbacks } from '../simulation/types';
import type {
  CharacterDef,
  EnemyInstance,
  GuardianLanternInstance,
  OwnedUnit,
  PlacedTower,
} from '../../types/game';

const TRAIL_PROGRESS_OFFSETS = [-0.025, 0, 0.025] as const;

export function isLamparimV2Active(
  activeForms?: Record<string, number>,
): boolean {
  return (activeForms?.[LAMPARIM_CHARACTER_ID] ?? 1) >= LAMPARIM_V2_MIN_FORM_LEVEL;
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

export function castRastroDeBrasa(
  s: SimState,
  sourceTower: PlacedTower | undefined,
  target: EnemyInstance,
  baseDamage: number,
): void {
  const dps = Math.max(0.1, baseDamage * LAMPARIM_V2_BASE_POWER.dpsRatio);
  const centerProgress = Math.max(0, Math.min(0.99, target.pathProgress));

  for (const offset of TRAIL_PROGRESS_OFFSETS) {
    const sampleP = Math.max(0, Math.min(0.99, centerProgress + offset));
    const pos = samplePathPosition(sampleP, s.stageId);
    s.hazardZones.push({
      id: `hz-${s.nextUid++}`,
      x: pos.x,
      y: pos.y + 0.02,
      z: pos.z,
      radius: LAMPARIM_V2_BASE_POWER.zoneRadius,
      duration: LAMPARIM_V2_BASE_POWER.durationSeconds,
      age: 0,
      dps,
      slowFactor: 0,
      kind: 'ember_trail',
      color: LAMPARIM_V2_BASE_POWER.color,
      sourceCharacterId: LAMPARIM_CHARACTER_ID,
      sourceUnitInstanceId: sourceTower?.unitInstanceId,
    });
  }

  target.effectivenessNotice = {
    text: 'RASTRO DE BRASA!',
    timer: 1.2,
    color: '#fb923c',
  };

  pushPowerVfx(s, {
    kind: 'rastro_de_brasa',
    x: sourceTower?.x ?? target.x,
    y: (sourceTower?.y ?? target.y) + 0.48,
    z: sourceTower?.z ?? target.z,
    targetX: target.x,
    targetY: target.y + 0.06,
    targetZ: target.z,
    radius: LAMPARIM_V2_BASE_POWER.zoneRadius,
    intensity: 1,
    color: LAMPARIM_V2_BASE_POWER.color,
    duration: 0.92,
  });
}

export function castLanternaGuardia(
  s: SimState,
  sourceTower: PlacedTower | undefined,
  sourceUnit: OwnedUnit | undefined,
  _sourceDef: CharacterDef,
  target: EnemyInstance,
  baseDamage: number,
  effectiveRange: number,
): void {
  const unitId =
    sourceTower?.unitInstanceId ?? sourceUnit?.instanceId ?? LAMPARIM_CHARACTER_ID;

  // Só uma lanterna guardiã ativa por vez por Lamparim
  s.guardianLanterns = s.guardianLanterns.filter(
    (l) => l.sourceUnitInstanceId !== unitId,
  );

  const shotDamage = Math.max(
    1,
    Math.round(baseDamage * LAMPARIM_V2_LANTERN_CONFIG.damageRatio),
  );
  const lanternRange = Math.max(
    LAMPARIM_V2_LANTERN_CONFIG.minRange,
    effectiveRange * LAMPARIM_V2_LANTERN_CONFIG.rangeScale,
  );

  const lantern: GuardianLanternInstance = {
    id: `gl-${s.nextUid++}`,
    sourceUnitInstanceId: unitId,
    sourceCharacterId: LAMPARIM_CHARACTER_ID,
    x: target.x,
    y: target.y,
    z: target.z,
    duration: LAMPARIM_V2_LANTERN_CONFIG.durationSeconds,
    maxDuration: LAMPARIM_V2_LANTERN_CONFIG.durationSeconds,
    attackInterval: LAMPARIM_V2_LANTERN_CONFIG.attackIntervalSeconds,
    attackTimer: LAMPARIM_V2_LANTERN_CONFIG.initialAttackDelaySeconds,
    range: lanternRange,
    damage: shotDamage,
    color: LAMPARIM_V2_LANTERN_CONFIG.color,
  };
  s.guardianLanterns.push(lantern);

  target.effectivenessNotice = {
    text: 'LANTERNA GUARDIÃ!',
    timer: 1.25,
    color: '#fbbf24',
  };

  pushPowerVfx(s, {
    kind: 'lanterna_guardia',
    x: sourceTower?.x ?? target.x,
    y: (sourceTower?.y ?? target.y) + 0.48,
    z: sourceTower?.z ?? target.z,
    targetX: target.x,
    targetY: target.y + 0.46,
    targetZ: target.z,
    radius: 0.9,
    intensity: 1,
    color: LAMPARIM_V2_LANTERN_CONFIG.color,
    duration: 0.72,
  });
}

function selectLanternTarget(
  s: SimState,
  lantern: GuardianLanternInstance,
): EnemyInstance | undefined {
  let best: EnemyInstance | undefined;
  let bestDist = Infinity;
  for (const en of s.enemies) {
    if (en.fainting || en.hp <= 0) continue;
    const dist = Math.hypot(en.x - lantern.x, en.z - lantern.z);
    if (dist > lantern.range) continue;
    if (!best || dist < bestDist - 0.05 || (Math.abs(dist - bestDist) <= 0.05 && en.pathProgress > best.pathProgress)) {
      best = en;
      bestDist = dist;
    }
  }
  return best;
}

export function stepGuardianLanterns(
  s: SimState,
  dt: number,
  callbacks: SimStepCallbacks,
  onEnemyKilled: (killed: EnemyInstance) => void,
): void {
  if (s.guardianLanterns.length === 0) return;
  const surviving: GuardianLanternInstance[] = [];

  for (const lantern of s.guardianLanterns) {
    lantern.duration -= dt;
    if (lantern.duration <= 0) {
      pushPowerVfx(s, {
        kind: 'lanterna_guardia',
        x: lantern.x,
        y: lantern.y + 0.45,
        z: lantern.z,
        radius: 0.85,
        intensity: 3,
        color: '#fef08a',
        duration: 0.65,
      });
      continue;
    }

    if (lantern.lastShotAge !== undefined) {
      lantern.lastShotAge += dt;
    }

    lantern.attackTimer -= dt;
    if (lantern.attackTimer <= 0) {
      const target = selectLanternTarget(s, lantern);
      if (target) {
        lantern.attackTimer += lantern.attackInterval;
        const effectiveArmor = (target.armorStripTimer ?? 0) > 0 ? 0 : target.armor;
        const veilAmp = (target.veilDamageAmpTimer ?? 0) > 0 ? (target.veilDamageAmp ?? 0) : 0;
        const markAmp = (target.targetMarkTimer ?? 0) > 0 ? (target.targetMarkBonus ?? 0) : 0;
        const dealt = Math.max(
          1,
          Math.round(lantern.damage * (1 - effectiveArmor) * (1 + veilAmp + markAmp)),
        );

        recordDamageSourceIfMissing(target, lantern.sourceUnitInstanceId);
        target.hp = Math.max(0, target.hp - dealt);
        target.hitFlashTimer = Math.max(target.hitFlashTimer ?? 0, 0.09);

        lantern.lastShotAge = 0;
        lantern.lastTargetX = target.x;
        lantern.lastTargetY = target.y + 0.45 * target.scale;
        lantern.lastTargetZ = target.z;

        pushPowerVfx(s, {
          kind: 'lanterna_guardia',
          x: lantern.x,
          y: lantern.y + 0.46,
          z: lantern.z,
          targetX: target.x,
          targetY: target.y + 0.45 * target.scale,
          targetZ: target.z,
          radius: 0.65,
          intensity: 2,
          color: '#fbbf24',
          duration: 0.38,
        });

        onEnemyDamagedByNonRecursiveSource(
          s,
          target,
          dealt,
          callbacks,
          onEnemyKilled,
          { allowRelay: true, allowCocoonAccumulate: true },
        );

        if (
          target.hp > 0 &&
          target.hp / target.maxHp <= 0.25 &&
          isEnemyKindCapturable(target.kind) &&
          s.captureCharges > 0
        ) {
          callbacks.onLowHpCapturePrompt?.(target);
        }

        if (target.hp <= 0 && !target.fainting) {
          onEnemyKilled(target);
        }
      } else {
        lantern.attackTimer = 0;
      }
    }

    surviving.push(lantern);
  }

  s.guardianLanterns = surviving;
}
