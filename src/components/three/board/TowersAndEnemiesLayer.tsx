import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  FieldAlertIcon,
  FieldArmorBreakIcon,
  FieldCaptureSealIcon,
  FieldFocusLensIcon,
  FieldHealCrossIcon,
  FieldStunIcon,
  FieldTauntEyeIcon,
} from '../../ui/icons/FieldNotebookIcons';
import { CLASS_META, FACTION_META } from '../../../game/constants';
import {
  BERRANTEIRO_ABILITY_CONFIG,
  ESCUDECO_SHIELD_CONFIG,
  QUEBRA_SELO_ABILITY_CONFIG,
} from '../../../game/data/enemyCombatConfig';
import { EVOLVED_DOBRIM_CONFIG } from '../../../game/data/powerEvolutionsConfig';
import {
  ALCHEMY_MIXTURE_COLORS,
  canCaptureEnemy,
  computeEffectiveUnitStats,
  computeSupportAuraForSlot,
  getCharacterDef,
  getEffectiveActivatableKind,
} from '../../../game/rules';
import { createContactShadowTexture } from '../../../three/proceduralTextures';
import type {
  ActiveSynergy,
  EnemyInstance,
  EnemyProjectileInstance,
  GlbCustomAsset,
  GuardianLanternInstance,
  HazardZoneInstance,
  OwnedUnit,
  ParticleBurst,
  PlacedTower,
  PowerVfxInstance,
  ProjectileInstance,
  StageId,
} from '../../../types/game';
import type { RescueSelectionState } from '../../../game/useGameController';
import { UnitModel3D } from '../UnitModel3D';
import { GradientRangeCircle } from './BoardEffects';
import { GuardianLanternMesh } from './GuardianLanternMesh';
import { ParticleBurstsLayer } from './ParticleBurstsLayer';
import { PowerVfxLayer } from './PowerVfxLayer';
import { TowerFieldOverlays } from './TowerFieldOverlays';

interface TowersAndEnemiesLayerProps {
  stageId: StageId;
  isSoftwareGl: boolean;
  isNarrowTouch: boolean;
  captureCharges: number;
  recruitMode: boolean;
  selectedSlotId: string | null;
  placedTowers: PlacedTower[];
  ownedUnits: OwnedUnit[];
  synergies: ActiveSynergy[];
  enemies: EnemyInstance[];
  projectiles: ProjectileInstance[];
  enemyProjectiles?: EnemyProjectileInstance[];
  particles: ParticleBurst[];
  powerVfx?: PowerVfxInstance[];
  hazardZones?: HazardZoneInstance[];
  guardianLanterns?: GuardianLanternInstance[];
  pactarioContractActive?: boolean;
  customGlbs: Record<string, GlbCustomAsset>;
  activeForms?: Record<string, number>;
  rescueSelection?: RescueSelectionState | null;
  eligibleRescueTargetIds?: string[];
  suppressBoardTapRef?: React.MutableRefObject<boolean>;
  onSelectTower: (slotId: string) => void;
  onCaptureEnemy: (enemyId: string) => void;
  onUpdateSpawnPoint: (
    slotId: string,
    worldPos: [number, number, number],
  ) => void;
}

const RescuableTowerGroup: React.FC<{
  tower: PlacedTower;
  activeLasso?: PowerVfxInstance;
  onClick: React.ComponentProps<'group'>['onClick'];
  children: React.ReactNode;
}> = ({ tower, activeLasso, onClick, children }) => {
  const groupRef = useRef<THREE.Group>(null);
  const glideStateRef = useRef<{
    vfxId: string;
    startClock: number;
    originX: number;
    originY: number;
    originZ: number;
  } | null>(null);

  useFrame((state) => {
    const g = groupRef.current;
    if (!g) return;
    if (!activeLasso || activeLasso.originX === undefined || activeLasso.originZ === undefined) {
      glideStateRef.current = null;
      g.position.set(tower.x, tower.y, tower.z);
      return;
    }
    if (!glideStateRef.current || glideStateRef.current.vfxId !== activeLasso.id) {
      glideStateRef.current = {
        vfxId: activeLasso.id,
        startClock: state.clock.elapsedTime - activeLasso.age,
        originX: activeLasso.originX,
        originY: activeLasso.originY ?? tower.y,
        originZ: activeLasso.originZ,
      };
    }
    const elapsed = Math.max(0, state.clock.elapsedTime - glideStateRef.current.startClock);
    const glide = Math.min(1, elapsed / 0.44);
    const eased = 1 - Math.pow(1 - glide, 3);
    g.position.set(
      THREE.MathUtils.lerp(glideStateRef.current.originX, tower.x, eased),
      THREE.MathUtils.lerp(glideStateRef.current.originY, tower.y, eased) +
        Math.sin(glide * Math.PI) * 0.22,
      THREE.MathUtils.lerp(glideStateRef.current.originZ, tower.z, eased),
    );
  });

  return (
    <group
      ref={groupRef}
      position={[tower.x, tower.y, tower.z]}
      onClick={onClick}
    >
      {children}
    </group>
  );
};

export const TowersAndEnemiesLayer: React.FC<TowersAndEnemiesLayerProps> = ({
  stageId,
  isSoftwareGl,
  isNarrowTouch,
  captureCharges,
  recruitMode,
  selectedSlotId,
  placedTowers,
  ownedUnits,
  synergies,
  enemies,
  projectiles,
  enemyProjectiles,
  particles,
  powerVfx,
  hazardZones,
  guardianLanterns,
  pactarioContractActive,
  customGlbs,
  activeForms,
  rescueSelection,
  eligibleRescueTargetIds,
  suppressBoardTapRef,
  onSelectTower,
  onCaptureEnemy,
  onUpdateSpawnPoint,
}) => {
  const shadowTex = useMemo(() => createContactShadowTexture(), []);
  const sharedProjGeo = useMemo(() => new THREE.SphereGeometry(0.1, 8, 8), []);
  const sharedArrowShaftGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.016, 0.016, 0.46, 5);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const sharedArrowHeadGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.048, 0.14, 5);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const sharedArrowFletchGeo = useMemo(
    () => new THREE.BoxGeometry(0.085, 0.014, 0.11),
    [],
  );
  const sharedHealBeamGeo = useMemo(
    () => new THREE.CylinderGeometry(0.032, 0.032, 1, 6),
    [],
  );
  const sharedRootSpikeGeo = useMemo(() => new THREE.ConeGeometry(0.065, 0.36, 5), []);
  const sharedVeilDomeGeo = useMemo(
    () => new THREE.CylinderGeometry(0.92, 1.0, 0.28, 24, 1, true),
    [],
  );
  const sharedFlaskGeo = useMemo(() => new THREE.SphereGeometry(0.085, 7, 7), []);
  const sharedFlaskNeckGeo = useMemo(
    () => new THREE.CylinderGeometry(0.025, 0.028, 0.06, 6),
    [],
  );
  const sharedDartGeo = useMemo(() => {
    const g = new THREE.OctahedronGeometry(0.095, 0);
    g.scale(0.58, 0.48, 1.9);
    return g;
  }, []);
  const sharedPetalGeo = useMemo(() => new THREE.CircleGeometry(0.085, 6), []);

  const healingLinks = useMemo(() => {
    const byId = new Map<string, EnemyInstance>();
    for (const en of enemies) {
      byId.set(en.id, en);
    }
    const links: Array<{
      id: string;
      midX: number;
      midY: number;
      midZ: number;
      dist: number;
      quat: [number, number, number, number];
      targetX: number;
      targetZ: number;
      targetScale: number;
    }> = [];
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const q = new THREE.Quaternion();
    for (const en of enemies) {
      if (
        en.fainting ||
        en.kind !== 'healer' ||
        en.healPhase !== 'windup' ||
        !en.healTargetEnemyId
      ) {
        continue;
      }
      const target = byId.get(en.healTargetEnemyId);
      if (!target || target.fainting) continue;
      const sx = en.x;
      const sy = 0.65 * en.scale;
      const sz = en.z;
      const tx = target.x;
      const ty = 0.45 * target.scale;
      const tz = target.z;
      dir.set(tx - sx, ty - sy, tz - sz);
      const dist = dir.length();
      if (dist <= 0.05) continue;
      dir.divideScalar(dist);
      q.setFromUnitVectors(up, dir);
      links.push({
        id: `heal-link-${en.id}-${target.id}`,
        midX: (sx + tx) * 0.5,
        midY: (sy + ty) * 0.5,
        midZ: (sz + tz) * 0.5,
        dist,
        quat: [q.x, q.y, q.z, q.w],
        targetX: tx,
        targetZ: tz,
        targetScale: target.scale,
      });
    }
    return links;
  }, [enemies]);

  const rastreiroLinks = useMemo(() => {
    const towerBySlot = new Map<string, PlacedTower>();
    for (const tw of placedTowers) {
      towerBySlot.set(tw.slotId, tw);
    }
    const links: Array<{
      id: string;
      midX: number;
      midY: number;
      midZ: number;
      dist: number;
      quat: [number, number, number, number];
      targetX: number;
      targetY: number;
      targetZ: number;
    }> = [];
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const q = new THREE.Quaternion();
    for (const en of enemies) {
      if (
        en.fainting ||
        en.kind !== 'rastreiro' ||
        en.attackPhase !== 'windup' ||
        !en.attackTargetSlotId
      ) {
        continue;
      }
      const target = towerBySlot.get(en.attackTargetSlotId);
      if (!target || target.incapacitated || target.hp <= 0) continue;
      const sx = en.x;
      const sy = 0.88 * en.scale;
      const sz = en.z;
      const tx = target.x;
      const ty = target.y + 0.45;
      const tz = target.z;
      dir.set(tx - sx, ty - sy, tz - sz);
      const dist = dir.length();
      if (dist <= 0.05) continue;
      dir.divideScalar(dist);
      q.setFromUnitVectors(up, dir);
      links.push({
        id: `rastreiro-aim-${en.id}-${target.slotId}`,
        midX: (sx + tx) * 0.5,
        midY: (sy + ty) * 0.5,
        midZ: (sz + tz) * 0.5,
        dist,
        quat: [q.x, q.y, q.z, q.w],
        targetX: tx,
        targetY: target.y,
        targetZ: tz,
      });
    }
    return links;
  }, [enemies, placedTowers]);

  useEffect(() => {
    return () => {
      shadowTex.dispose();
      sharedProjGeo.dispose();
      sharedArrowShaftGeo.dispose();
      sharedArrowHeadGeo.dispose();
      sharedArrowFletchGeo.dispose();
      sharedHealBeamGeo.dispose();
      sharedRootSpikeGeo.dispose();
      sharedVeilDomeGeo.dispose();
      sharedFlaskGeo.dispose();
      sharedFlaskNeckGeo.dispose();
      sharedDartGeo.dispose();
      sharedPetalGeo.dispose();
    };
  }, [
    shadowTex,
    sharedProjGeo,
    sharedArrowShaftGeo,
    sharedArrowHeadGeo,
    sharedArrowFletchGeo,
    sharedHealBeamGeo,
    sharedRootSpikeGeo,
    sharedVeilDomeGeo,
    sharedFlaskGeo,
    sharedFlaskNeckGeo,
    sharedDartGeo,
    sharedPetalGeo,
  ]);

  return (
    <>
      {/* Placed Guardian Towers */}
      {placedTowers.map((tower) => {
        const unit = ownedUnits.find(
          (u) => u.instanceId === tower.unitInstanceId,
        );
        const def = getCharacterDef(tower.characterId);
        if (!unit) return null;

        const isSelected = selectedSlotId === tower.slotId;
        const isRescueCaster = rescueSelection?.casterSlotId === tower.slotId;
        const isRescueTarget = rescueSelection?.targetSlotId === tower.slotId;
        const isRescueCandidate = Boolean(
          rescueSelection &&
            !rescueSelection.targetSlotId &&
            eligibleRescueTargetIds?.includes(tower.slotId),
        );
        const auraBonus = computeSupportAuraForSlot(
          tower.slotId,
          placedTowers,
          ownedUnits,
        );
        const activatableKind = getEffectiveActivatableKind(unit, def);
        const speedBuff =
          ((tower.speedBuffTimer ?? 0) > 0 ? (tower.speedBuffAmount ?? 0) : 0) +
          ((tower.catalystBuffTimer ?? 0) > 0 ? (tower.catalystBuffAmount ?? 0) : 0) +
          ((tower.impulseBuffTimer ?? 0) > 0 ? (tower.impulseBuffAmount ?? 0) : 0);
        const cadenceDebuff =
          (tower.cadenceDebuffTimer ?? 0) > 0
            ? (tower.cadenceDebuffAmount ?? 0)
            : 0;
        const effectiveStats = computeEffectiveUnitStats(
          def,
          unit.starLevel,
          synergies,
          auraBonus,
          speedBuff,
          cadenceDebuff,
        );

        const ringColor = tower.incapacitated
          ? '#64748b'
          : isRescueTarget
            ? '#E8A317'
            : isRescueCandidate
              ? '#2DD4BF'
              : isRescueCaster || isSelected
                ? '#38bdf8'
                : FACTION_META[def.faction].color;

        const baseOverlayY = 0.008;
        const activeLasso = powerVfx?.find(
          (v) => v.kind === 'rescue_lasso' && v.targetSlotId === tower.slotId,
        );

        return (
          <RescuableTowerGroup
            key={tower.slotId}
            tower={tower}
            activeLasso={activeLasso}
            onClick={(e) => {
              if (suppressBoardTapRef?.current || e.button !== 0) return;
              if (e.delta > 12) return;
              e.stopPropagation();
              onSelectTower(tower.slotId);
            }}
          >
            {/* Minimalist Translucent Glowing Base Ring */}
            <mesh
              position={[0, baseOverlayY, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              renderOrder={3}
            >
              <ringGeometry
                args={[
                  0.41,
                  isRescueCandidate || isRescueTarget ? 0.5 : 0.45,
                  32,
                ]}
              />
              <meshBasicMaterial
                color={ringColor}
                transparent
                opacity={
                  tower.incapacitated
                    ? 0.35
                    : isRescueCandidate || isRescueTarget
                      ? 0.95
                      : isSelected
                        ? 0.9
                        : 0.56
                }
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>

            {/* Soft Contact Shadow */}
            <mesh
              position={[0, baseOverlayY + 0.004, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              renderOrder={3}
            >
              <planeGeometry args={[1.05, 1.05]} />
              <meshBasicMaterial
                map={shadowTex}
                transparent
                depthWrite={false}
                opacity={0.44}
              />
            </mesh>

            {/* Thin Soft-Gradient Range Circle when Selected */}
            {isSelected && (
              <group position={[0, baseOverlayY + 0.008, 0]}>
                <GradientRangeCircle
                  radius={
                    isRescueCaster && !rescueSelection?.targetSlotId
                      ? activatableKind === 'impulse_ribbon'
                        ? EVOLVED_DOBRIM_CONFIG.castRange
                        : (def.specialPower?.rescueRange ?? effectiveStats.range)
                      : effectiveStats.range
                  }
                  color={
                    isRescueCaster && !rescueSelection?.targetSlotId
                      ? activatableKind === 'impulse_ribbon'
                        ? '#FB7185'
                        : '#2DD4BF'
                      : CLASS_META[def.unitClass].color
                  }
                  opacityScale={0.95}
                />
              </group>
            )}

            {/* Clickable Hitbox Volume */}
            <mesh position={[0, 0.52, 0]}>
              <cylinderGeometry args={[0.52, 0.52, 1.05, 12]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>

            <group rotation={[0, tower.facingYaw, 0]}>
              <UnitModel3D
                archetype={def.archetype}
                primaryColor={tower.incapacitated ? '#64748b' : def.primaryColor}
                accentColor={tower.incapacitated ? '#334155' : def.accentColor}
                animState={tower.incapacitated ? 'Faint' : tower.animState}
                animNonce={tower.animNonce}
                attackSpeed={effectiveStats.attackSpeed}
                customGlb={customGlbs[def.id]}
                starLevel={unit.starLevel}
                formLevel={activeForms?.[def.id] ?? 1}
                hitFlash={Boolean(tower.hitFlashTimer && tower.hitFlashTimer > 0)}
                onSpawnPointUpdate={(pos) =>
                  onUpdateSpawnPoint(tower.slotId, pos)
                }
              />
            </group>

            <TowerFieldOverlays
              tower={tower}
              unit={unit}
              def={def}
              activeForms={activeForms}
              pactarioContractActive={pactarioContractActive}
            />
          </RescuableTowerGroup>
        );
      })}

      {/* Active Enemies on Path */}
      {enemies.map((enemy) => {
        const hpRatio = Math.max(0, enemy.hp / enemy.maxHp);
        const capturable = canCaptureEnemy(enemy, captureCharges);

        return (
          <group
            key={enemy.id}
            position={[enemy.x, enemy.y, enemy.z]}
            onClick={(e) => {
              if (suppressBoardTapRef?.current || e.button !== 0 || e.delta > 12) return;
              if (capturable || recruitMode) {
                e.stopPropagation();
                onCaptureEnemy(enemy.id);
              }
            }}
          >
            <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.95 * enemy.scale, 0.95 * enemy.scale]} />
              <meshBasicMaterial
                map={shadowTex}
                transparent
                depthWrite={false}
                opacity={0.45}
              />
            </mesh>

            {capturable && (
              <>
                <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.52, 0.66, 20]} />
                  <meshStandardMaterial
                    color="#facc15"
                    emissive="#eab308"
                    emissiveIntensity={1.4}
                  />
                </mesh>
                <mesh position={[0, 0.55 * enemy.scale, 0]}>
                  <cylinderGeometry args={[0.62, 0.62, 1.25 * enemy.scale, 10]} />
                  <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                </mesh>
              </>
            )}

            {!enemy.fainting &&
              enemy.kind === 'healer' &&
              enemy.healPhase === 'windup' && (
                <mesh position={[0, 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
                  <ringGeometry args={[0.48 * enemy.scale, 0.62 * enemy.scale, 24]} />
                  <meshBasicMaterial
                    color="#34d399"
                    transparent
                    opacity={0.85}
                    depthWrite={false}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              )}

            {!enemy.fainting &&
              enemy.kind === 'berranteiro' &&
              enemy.abilityPhase === 'windup' && (
                <group position={[0, 0.026, 0]}>
                  <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
                    <ringGeometry
                      args={[
                        BERRANTEIRO_ABILITY_CONFIG.radius * 0.9,
                        BERRANTEIRO_ABILITY_CONFIG.radius,
                        36,
                      ]}
                    />
                    <meshBasicMaterial
                      color="#f59e0b"
                      transparent
                      opacity={0.84}
                      depthWrite={false}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                  <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
                    <circleGeometry
                      args={[BERRANTEIRO_ABILITY_CONFIG.radius * 0.9, 32]}
                    />
                    <meshBasicMaterial
                      color="#fbbf24"
                      transparent
                      opacity={0.18}
                      depthWrite={false}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              )}

            {!enemy.fainting &&
              enemy.kind === 'quebra_selo' &&
              enemy.abilityPhase === 'windup' && (
                <group position={[0, 0.027, 0]}>
                  <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
                    <ringGeometry
                      args={[
                        QUEBRA_SELO_ABILITY_CONFIG.radius * 0.9,
                        QUEBRA_SELO_ABILITY_CONFIG.radius,
                        36,
                      ]}
                    />
                    <meshBasicMaterial
                      color="#a855f7"
                      transparent
                      opacity={0.86}
                      depthWrite={false}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                  <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
                    <circleGeometry
                      args={[QUEBRA_SELO_ABILITY_CONFIG.radius * 0.9, 32]}
                    />
                    <meshBasicMaterial
                      color="#c084fc"
                      transparent
                      opacity={0.18}
                      depthWrite={false}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              )}

            {!enemy.fainting &&
              enemy.kind === 'escudeco' &&
              (enemy.shieldHp ?? 0) > 0 &&
              (enemy.shieldFlashTimer ?? 0) > 0 && (
                <group rotation={[0, enemy.yaw, 0]}>
                  <mesh
                    position={[0, 0.04, 0]}
                    rotation={[-Math.PI / 2, 0, 0]}
                    renderOrder={4}
                  >
                    <ringGeometry
                      args={[
                        0.56 * enemy.scale,
                        0.74 * enemy.scale,
                        18,
                        1,
                        -Math.PI / 2 -
                          (ESCUDECO_SHIELD_CONFIG.frontalConeDegrees *
                            Math.PI) /
                            360,
                        (ESCUDECO_SHIELD_CONFIG.frontalConeDegrees * Math.PI) /
                          180,
                      ]}
                    />
                    <meshBasicMaterial
                      color="#fbbf24"
                      transparent
                      opacity={0.88}
                      depthWrite={false}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              )}

            <group rotation={[0, enemy.yaw, 0]}>
              <UnitModel3D
                archetype={enemy.archetype}
                primaryColor={
                  enemy.stunTimer && enemy.stunTimer > 0
                    ? enemy.stunType === 'freeze'
                      ? '#38bdf8'
                      : enemy.stunType === 'root'
                        ? enemy.primaryColor
                        : '#eab308'
                    : enemy.slowTimer > 0
                      ? '#22d3ee'
                      : enemy.poisonTimer > 0
                        ? '#4ade80'
                        : enemy.primaryColor
                }
                accentColor={enemy.accentColor}
                animState={
                  enemy.fainting
                    ? 'Faint'
                    : enemy.attackPhase === 'commit'
                      ? enemy.kind === 'boss'
                        ? 'Attack_Special'
                        : 'Attack_Basic'
                      : enemy.attackPhase === 'windup' ||
                          enemy.abilityPhase === 'windup' ||
                          (enemy.stunTimer && enemy.stunTimer > 0)
                        ? 'Idle'
                        : 'Walk'
                }
                customGlb={customGlbs[enemy.characterDefId]}
                scale={enemy.scale}
                hitFlash={enemy.hitFlashTimer > 0}
                showOutlines={enemies.length <= 28}
                shieldReserveRatio={
                  enemy.kind === 'escudeco' && (enemy.shieldMaxHp ?? 0) > 0
                    ? Math.max(0, (enemy.shieldHp ?? 0) / enemy.shieldMaxHp!)
                    : undefined
                }
                abilityTelegraph={
                  enemy.kind === 'escudeco'
                    ? (enemy.shieldFlashTimer ?? 0) > 0
                    : enemy.kind === 'rastreiro'
                      ? enemy.attackPhase === 'windup'
                      : enemy.abilityPhase === 'windup'
                }
              />
            </group>

            {!enemy.fainting && (
              <Html
                position={[0, 1.35 * enemy.scale, 0]}
                center
                distanceFactor={10}
                zIndexRange={[1, 5]}
                style={{ pointerEvents: capturable ? 'auto' : 'none' }}
              >
                <div className="flex flex-col items-center gap-0.5 select-none pointer-events-none">
                  {enemy.kind === 'boss' && enemy.attackPhase === 'windup' && (
                    <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold shadow mb-1">
                      <FieldAlertIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>Abalo!</span>
                    </div>
                  )}

                  {(() => {
                    const activeStateIcons: Array<{ key: string; icon: React.ReactNode }> = [];
                    if (enemy.stunTimer && enemy.stunTimer > 0) {
                      activeStateIcons.push({
                        key: 'stun',
                        icon: <FieldStunIcon className="w-3.5 h-3.5 text-amber-300" />,
                      });
                    } else if (enemy.kind === 'healer' && enemy.healPhase === 'windup') {
                      activeStateIcons.push({
                        key: 'heal',
                        icon: <FieldHealCrossIcon className="w-3.5 h-3.5 text-emerald-400" />,
                      });
                    }
                    if (enemy.armorStripTimer && enemy.armorStripTimer > 0) {
                      activeStateIcons.push({
                        key: 'armor',
                        icon: <FieldArmorBreakIcon className="w-3.5 h-3.5 text-rose-400" />,
                      });
                    }
                    if (enemy.tauntedByUnitId && (enemy.tauntTimer ?? 0) > 0) {
                      activeStateIcons.push({
                        key: 'taunt',
                        icon: <FieldTauntEyeIcon className="w-3.5 h-3.5 text-sky-300" />,
                      });
                    }
                    if (enemy.focusStacks && enemy.focusStacks > 1) {
                      activeStateIcons.push({
                        key: 'focus',
                        icon: <FieldFocusLensIcon className="w-3.5 h-3.5 text-red-400" />,
                      });
                    }
                    const visibleIcons = activeStateIcons.slice(0, 2);
                    if (visibleIcons.length === 0) return null;
                    return (
                      <div className="flex items-center gap-1 mb-1">
                        {visibleIcons.map((st) => (
                          <span
                            key={st.key}
                            className="w-5 h-5 rounded-full bg-[#232038]/95 border border-[#5B3A92] flex items-center justify-center shadow"
                          >
                            {st.icon}
                          </span>
                        ))}
                      </div>
                    );
                  })()}

                  {capturable && (
                    <button
                      type="button"
                      onClick={() => onCaptureEnemy(enemy.id)}
                      aria-label="Capturar criatura"
                      className="pointer-events-auto min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-amber-500 text-slate-950 shadow-md border-2 border-[#232038] mb-1 cursor-pointer animate-pulse"
                    >
                      <FieldCaptureSealIcon className="w-5 h-5" />
                    </button>
                  )}

                  {/* Escudeco Frontal Shield Reserve Bar */}
                  {enemy.kind === 'escudeco' &&
                    (enemy.shieldMaxHp ?? 0) > 0 &&
                    (enemy.shieldHp ?? 0) > 0 && (
                      <div className="w-12 h-1 rounded-full bg-slate-950/95 border border-amber-300/60 overflow-hidden mb-0.5">
                        <div
                          className="h-full bg-amber-400 transition-all duration-150"
                          style={{
                            width: `${Math.round(
                              (Math.max(0, enemy.shieldHp ?? 0) /
                                Math.max(1, enemy.shieldMaxHp ?? 1)) *
                                100,
                            )}%`,
                          }}
                        />
                      </div>
                    )}

                  {/* Classic Ink-Bordered HP Bar (~4px thickness: h-1) */}
                  <div className="flex items-center gap-1 bg-[#232038] px-1.5 py-0.5 rounded-full border-2 border-[#232038] shadow-md">
                    <span className="font-display text-xs text-amber-300 font-bold leading-none select-none">
                      HP
                    </span>
                    <div className="w-12 h-1 rounded-full bg-slate-950/90 border border-white/20 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-150 ${
                          hpRatio > 0.5
                            ? 'bg-[#72A24A]'
                            : hpRatio >= 0.2
                              ? 'bg-[#F5C518]'
                              : 'bg-[#C81E4A]'
                        }`}
                        style={{ width: `${Math.round(hpRatio * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </Html>
            )}
          </group>
        );
      })}

      {/* Floating Guardian Lanterns (Lamparim V2 Lanterna Guardiã) */}
      {guardianLanterns?.map((gl) => (
        <GuardianLanternMesh key={gl.id} lantern={gl} />
      ))}

      {/* Active Hazard Zones on Path (Rede Viva roots, Véu mist, Floral, Whirlpool, Alchemy, Rastro de Brasa) */}
      {hazardZones?.map((hz) => {
        const isEmberTrail = hz.kind === 'ember_trail';
        const remainingRatio = Math.max(
          0,
          Math.min(1, hz.duration / (isEmberTrail ? 3.0 : 0.75)),
        );
        const emberCooling = isEmberTrail && remainingRatio <= 0.25;
        const isRootZone = hz.kind === 'spore';
        const isFloralZone = hz.kind === 'floral';
        const isWhirlpoolZone = hz.kind === 'whirlpool';
        const isSmokeZone = hz.kind === 'smoke';
        const isVeilZone = hz.kind === 'resonance';
        const isLunarAnchor = hz.kind === 'lunar_anchor';
        const isFlareBeacon = hz.kind === 'flare_beacon';
        const ringColor = isEmberTrail
          ? emberCooling
            ? '#3f3f46'
            : '#f97316'
          : isVeilZone
            ? '#93c5fd'
            : isFloralZone
              ? '#4ade80'
              : isWhirlpoolZone
                ? '#7EE2D8'
                : isLunarAnchor || isFlareBeacon
                  ? '#B9A5E8'
                  : hz.color;
        const fillColor = isEmberTrail
          ? emberCooling
            ? '#27272a'
            : '#fbbf24'
          : isVeilZone
            ? '#bfdbfe'
            : hz.color;
        return (
          <group key={hz.id} position={[hz.x, 0.018, hz.z]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
              <ringGeometry args={[hz.radius * 0.76, hz.radius, 32]} />
              <meshBasicMaterial
                color={ringColor}
                transparent
                opacity={
                  (isEmberTrail ? (emberCooling ? 0.45 : 0.74) : isVeilZone ? 0.62 : 0.64) *
                  (isEmberTrail ? Math.min(1, remainingRatio * 2.2) : remainingRatio)
                }
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
              <circleGeometry args={[hz.radius * 0.76, 24]} />
              <meshBasicMaterial
                color={fillColor}
                transparent
                opacity={
                  (isEmberTrail ? (emberCooling ? 0.34 : 0.32) : isVeilZone ? 0.28 : 0.24) *
                  (isEmberTrail ? Math.min(1, remainingRatio * 2.2) : remainingRatio)
                }
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
            {isEmberTrail &&
              [0, 1, 2, 3].map((idx) => {
                const ang = (idx / 4) * Math.PI * 2 + 0.4;
                const dist = hz.radius * 0.52;
                const emberFade = Math.min(1, remainingRatio * 2.5);
                return (
                  <mesh
                    key={idx}
                    geometry={sharedRootSpikeGeo}
                    position={[
                      Math.cos(ang) * dist,
                      0.11 * emberFade,
                      Math.sin(ang) * dist,
                    ]}
                    scale={[0.85, (emberCooling ? 0.32 : 0.72) * emberFade, 0.85]}
                  >
                    <meshBasicMaterial
                      color={emberCooling ? '#52525b' : idx % 2 === 0 ? '#f97316' : '#fbbf24'}
                      transparent
                      opacity={0.86 * emberFade}
                    />
                  </mesh>
                );
              })}
            {isLunarAnchor && (
              <group>
                {[-0.55, 0.55].map((side, idx) => (
                  <mesh
                    key={idx}
                    geometry={sharedRootSpikeGeo}
                    position={[side * Math.min(1, hz.radius * 0.65), 0.36 * remainingRatio, 0]}
                    scale={[1.55, 2.2 * remainingRatio, 1.55]}
                  >
                    <meshBasicMaterial
                      color="#B9A5E8"
                      transparent
                      opacity={0.9 * remainingRatio}
                    />
                  </mesh>
                ))}
                <mesh
                  geometry={sharedHealBeamGeo}
                  position={[0, 0.62 * remainingRatio, 0]}
                  rotation={[0, 0, Math.PI / 2]}
                  scale={[1.1, Math.min(1.4, hz.radius * 0.78), 1.1]}
                >
                  <meshBasicMaterial
                    color="#e9d5ff"
                    transparent
                    opacity={0.78 * remainingRatio}
                    depthWrite={false}
                  />
                </mesh>
              </group>
            )}
            {isFlareBeacon && (
              <group>
                <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
                  <ringGeometry args={[hz.radius * 0.38, hz.radius * 0.52, 28]} />
                  <meshBasicMaterial
                    color="#E8A317"
                    transparent
                    opacity={0.78 * remainingRatio}
                    depthWrite={false}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                <mesh
                  geometry={sharedArrowShaftGeo}
                  position={[-0.08, 0.26, -0.04]}
                  rotation={[1.15, 0.4, 0]}
                  scale={[1.4, 1.4, 1.4]}
                >
                  <meshBasicMaterial
                    color="#E8A317"
                    transparent
                    opacity={0.94 * remainingRatio}
                  />
                </mesh>
              </group>
            )}
            {isWhirlpoolZone && (
              <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, hz.age * 4.5]} renderOrder={3}>
                <ringGeometry args={[hz.radius * 0.28, hz.radius * 0.48, 6]} />
                <meshBasicMaterial
                  color="#cffafe"
                  transparent
                  opacity={0.72 * remainingRatio}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}
            {isFloralZone &&
              [0, 1, 2, 3, 4, 5].map((idx) => {
                const ang = (idx / 6) * Math.PI * 2 + 0.25;
                const dist = hz.radius * 0.68;
                return (
                  <mesh
                    key={idx}
                    geometry={sharedPetalGeo}
                    position={[Math.cos(ang) * dist, 0.03, Math.sin(ang) * dist]}
                    rotation={[-Math.PI / 2, 0, ang]}
                  >
                    <meshBasicMaterial
                      color={idx % 2 === 0 ? '#ec4899' : '#F5D033'}
                      transparent
                      opacity={0.9 * remainingRatio}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                );
              })}
            {isRootZone &&
              [0, 1, 2, 3, 4, 5].map((idx) => {
                const ang = (idx / 6) * Math.PI * 2 + 0.3;
                const dist = hz.radius * 0.74;
                return (
                  <mesh
                    key={idx}
                    geometry={sharedRootSpikeGeo}
                    position={[Math.cos(ang) * dist, 0.14 * remainingRatio, Math.sin(ang) * dist]}
                    rotation={[Math.sin(ang) * 0.35, -ang, -Math.cos(ang) * 0.35]}
                    scale={[1, remainingRatio, 1]}
                  >
                    <meshBasicMaterial
                      color={idx % 2 === 0 ? '#78350f' : '#15803d'}
                      transparent
                      opacity={0.88 * remainingRatio}
                    />
                  </mesh>
                );
              })}
            {(isVeilZone || isSmokeZone) && (
              <mesh
                geometry={sharedVeilDomeGeo}
                position={[0, 0.13 * remainingRatio, 0]}
                scale={[hz.radius, remainingRatio, hz.radius]}
                renderOrder={3}
              >
                <meshBasicMaterial
                  color={isSmokeZone ? '#64748b' : '#60a5fa'}
                  transparent
                  opacity={(isSmokeZone ? 0.28 : 0.22) * remainingRatio}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Boss AoE Telegraph Danger Circles */}
      {enemies
        .filter(
          (en) =>
            !en.fainting &&
            en.kind === 'boss' &&
            en.attackPhase === 'windup' &&
            en.attackAoeX !== undefined &&
            en.attackAoeZ !== undefined,
        )
        .map((boss) => {
          const radius = boss.attackAoeRadius ?? 1.75;
          return (
            <group
              key={`telegraph-${boss.id}`}
              position={[boss.attackAoeX!, 0.028, boss.attackAoeZ!]}
            >
              <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
                <ringGeometry args={[radius * 0.84, radius, 36]} />
                <meshBasicMaterial
                  color="#ef4444"
                  transparent
                  opacity={0.85}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
                <circleGeometry args={[radius * 0.84, 32]} />
                <meshBasicMaterial
                  color="#ef4444"
                  transparent
                  opacity={0.28}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          );
        })}

      {/* Sussurio Healing Windup Beams & Target Halos */}
      {healingLinks.map((link) => (
        <group key={link.id}>
          <mesh
            geometry={sharedHealBeamGeo}
            position={[link.midX, link.midY, link.midZ]}
            quaternion={link.quat}
            scale={[1, link.dist, 1]}
          >
            <meshBasicMaterial
              color="#34d399"
              transparent
              opacity={0.78}
              depthWrite={false}
            />
          </mesh>
          <mesh
            position={[link.targetX, 0.03, link.targetZ]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={3}
          >
            <ringGeometry args={[0.42 * link.targetScale, 0.56 * link.targetScale, 20]} />
            <meshBasicMaterial
              color="#6ee7b7"
              transparent
              opacity={0.82}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}

      {/* Rastreiro Long-Range Aiming Sightlines & Reticles */}
      {rastreiroLinks.map((link) => (
        <group key={link.id}>
          <mesh
            geometry={sharedHealBeamGeo}
            position={[link.midX, link.midY, link.midZ]}
            quaternion={link.quat}
            scale={[0.45, link.dist, 0.45]}
          >
            <meshBasicMaterial
              color="#fde047"
              transparent
              opacity={0.72}
              depthWrite={false}
            />
          </mesh>
          <mesh
            position={[link.targetX, link.targetY + 0.032, link.targetZ]}
            rotation={[-Math.PI / 2, 0, Math.PI / 4]}
            renderOrder={4}
          >
            <ringGeometry args={[0.46, 0.58, 4]} />
            <meshBasicMaterial
              color="#facc15"
              transparent
              opacity={0.92}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}

      {/* Active Projectiles (Guardians) */}
      {projectiles.map((proj) => {
        const isBolt = proj.kind === 'bolt';
        const targetEnemy = enemies.find((e) => e.id === proj.targetEnemyId);
        const tx = targetEnemy ? targetEnemy.x : proj.x;
        const tz = targetEnemy ? targetEnemy.z : proj.z;
        const yaw = Math.atan2(tx - proj.x, tz - proj.z);
        if (proj.kind === 'arrow') {
          const arrowScale = proj.isSpecial ? 1.28 : 1.0;
          return (
            <group
              key={proj.id}
              position={[proj.x, proj.y, proj.z]}
              rotation={[0, yaw, 0]}
              scale={arrowScale}
            >
              <mesh geometry={sharedArrowShaftGeo}>
                <meshBasicMaterial
                  color={proj.isSpecial ? '#fde047' : '#8A4F28'}
                />
              </mesh>
              <mesh geometry={sharedArrowHeadGeo} position={[0, 0, 0.28]}>
                <meshBasicMaterial
                  color={proj.isSpecial ? '#fef08a' : '#E8A317'}
                />
              </mesh>
              <mesh geometry={sharedArrowFletchGeo} position={[0, 0, -0.21]}>
                <meshBasicMaterial
                  color={proj.isSpecial ? '#B9A5E8' : '#F3E9D2'}
                />
              </mesh>
              {proj.isSpecial && (
                <mesh
                  geometry={sharedArrowFletchGeo}
                  position={[0, 0, -0.08]}
                  scale={[1.15, 2.2, 4.2]}
                >
                  <meshBasicMaterial
                    color="#B9A5E8"
                    transparent
                    opacity={0.45}
                    depthWrite={false}
                  />
                </mesh>
              )}
            </group>
          );
        }
        if (proj.kind === 'bee_swarm') {
          return (
            <group key={proj.id} position={[proj.x, proj.y, proj.z]} rotation={[0, yaw, 0]}>
              <mesh geometry={sharedProjGeo} scale={0.62}>
                <meshBasicMaterial color="#F5D033" />
              </mesh>
              <mesh geometry={sharedProjGeo} position={[0.09, 0.05, -0.06]} scale={0.44}>
                <meshBasicMaterial color="#E6A820" />
              </mesh>
              <mesh geometry={sharedProjGeo} position={[-0.09, -0.04, -0.06]} scale={0.44}>
                <meshBasicMaterial color="#5C3317" />
              </mesh>
            </group>
          );
        }
        if (proj.kind === 'water_jet') {
          return (
            <group key={proj.id} position={[proj.x, proj.y, proj.z]} rotation={[0, yaw, 0]}>
              <mesh geometry={sharedProjGeo} scale={[0.58, 0.58, 2.75]}>
                <meshBasicMaterial color={proj.isSpecial ? '#2ABDB4' : '#7EE2D8'} />
              </mesh>
              <mesh geometry={sharedProjGeo} scale={[0.32, 0.32, 2.15]}>
                <meshBasicMaterial color="#E0F2FE" />
              </mesh>
            </group>
          );
        }
        if (proj.kind === 'flask') {
          const flaskColor =
            proj.alchemyMixIndex !== undefined
              ? (ALCHEMY_MIXTURE_COLORS[proj.alchemyMixIndex] ?? proj.color)
              : proj.color;
          const tumbleAngle =
            Math.hypot(proj.x - proj.fromX, proj.z - proj.fromZ) * 4.5;
          return (
            <group
              key={proj.id}
              position={[proj.x, proj.y, proj.z]}
              rotation={[tumbleAngle, yaw, tumbleAngle * 0.5]}
              scale={proj.isSpecial ? 1.25 : 1}
            >
              <mesh geometry={sharedFlaskGeo}>
                <meshBasicMaterial color={flaskColor} />
              </mesh>
              <mesh geometry={sharedFlaskNeckGeo} position={[0, 0.085, 0]}>
                <meshBasicMaterial color="#D4A76A" />
              </mesh>
            </group>
          );
        }
        if (proj.kind === 'dart') {
          return (
            <group
              key={proj.id}
              position={[proj.x, proj.y, proj.z]}
              rotation={[0, yaw, 0]}
              scale={proj.isSpecial ? 1.35 : 1}
            >
              <mesh geometry={sharedDartGeo}>
                <meshBasicMaterial color={proj.isSpecial ? '#E8A317' : '#C7E8FA'} />
              </mesh>
              <mesh geometry={sharedProjGeo} position={[0, 0, -0.14]} scale={[0.32, 0.32, 1.3]}>
                <meshBasicMaterial
                  color={proj.isSpecial ? '#a855f7' : '#6366f1'}
                  transparent
                  opacity={0.7}
                />
              </mesh>
            </group>
          );
        }
        return (
          <mesh
            key={proj.id}
            geometry={sharedProjGeo}
            position={[proj.x, proj.y, proj.z]}
            rotation={[0, yaw, 0]}
            scale={isBolt ? [0.75, 0.75, 2.3] : proj.isSpecial ? 1.55 : 1}
          >
            <meshBasicMaterial color={proj.color} />
          </mesh>
        );
      })}

      {/* Active Enemy Projectiles (Assovio & Rastreiro ranged strikes) */}
      {enemyProjectiles?.map((eproj) => {
        const isRastreiro = eproj.sourceEnemyKind === 'rastreiro';
        const yaw = Math.atan2(eproj.targetX - eproj.x, eproj.targetZ - eproj.z);
        return (
          <mesh
            key={eproj.id}
            geometry={sharedProjGeo}
            position={[eproj.x, eproj.y, eproj.z]}
            rotation={[0, yaw, 0]}
            scale={isRastreiro ? [0.75, 0.75, 2.25] : 1.15}
          >
            <meshBasicMaterial color={eproj.color} />
          </mesh>
        );
      })}

      {/* Power VFX & Status Effects */}
      <PowerVfxLayer
        powerVfx={powerVfx ?? []}
        placedTowers={placedTowers}
        enemies={enemies}
        isSoftwareGl={isSoftwareGl}
        isNarrowTouch={isNarrowTouch}
      />

      {/* Impact / Elemental / Evolve / Capture / Faint Particles */}
      <ParticleBurstsLayer
        particles={particles}
        isSoftwareGl={isSoftwareGl}
        isNarrowTouch={isNarrowTouch}
      />
    </>
  );
};
