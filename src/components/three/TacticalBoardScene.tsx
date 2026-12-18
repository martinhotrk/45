import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, type ThreeEvent } from '@react-three/fiber';
import { STAGES } from '../../game/constants';
import {
  computeEffectiveUnitStats,
  getCharacterDef,
  resolveBoardCellInteraction,
  type BoardCellInteraction,
  type BoardCursorMode,
} from '../../game/rules';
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
} from '../../types/game';
import type { RescueSelectionState } from '../../game/useGameController';
import { SceneEnvironment } from './SceneEnvironment';
import {
  BoardCellFeedback,
  type CellConfirmPulseSpec,
  type CellHighlightSpec,
} from './board/BoardCellFeedback';
import { BoardCursorOverlay } from './board/BoardCursorOverlay';
import { GradientRangeCircle, SimulationDriver } from './board/BoardEffects';
import { BuildableSpotsOverlay } from './board/BuildableSpotsOverlay';
import { CameraRig, type CameraFocusRequest } from './board/CameraRig';
import { KenneyMapBoard } from './board/KenneyMapBoard';
import { TowersAndEnemiesLayer } from './board/TowersAndEnemiesLayer';

export interface TacticalBoardSceneProps {
  stageId: StageId;
  isSoftwareGl: boolean;
  isTitleMode: boolean;
  isPaused: boolean;
  speedMultiplier: 1 | 2;
  lives: number;
  maxLives: number;
  captureCharges: number;
  recruitMode: boolean;
  selectedSlotId: string | null;
  selectedTeamUnitId: string | null;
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
  cameraPresetNonce: number;
  focusRequest?: CameraFocusRequest | null;
  rescueSelection?: RescueSelectionState | null;
  eligibleRescueTargetIds?: string[];
  onSelectTower: (slotId: string) => void;
  onPlaceTowerAt: (x: number, z: number) => void;
  onExecuteRescueTo?: (x: number, z: number) => void;
  onClearSelection: () => void;
  onCaptureEnemy: (enemyId: string) => void;
  onStepSimulation: (dt: number) => void;
  onUpdateSpawnPoint: (
    slotId: string,
    worldPos: [number, number, number],
  ) => void;
}

interface HoverCellState extends BoardCellInteraction {
  pointX: number;
  pointZ: number;
}

const TOUCH_FEEDBACK_MS = 520;

export const TacticalBoardScene: React.FC<TacticalBoardSceneProps> = ({
  stageId,
  isSoftwareGl,
  isTitleMode,
  isPaused,
  speedMultiplier,
  lives,
  maxLives,
  captureCharges,
  recruitMode,
  selectedSlotId,
  selectedTeamUnitId,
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
  cameraPresetNonce,
  focusRequest,
  rescueSelection,
  eligibleRescueTargetIds,
  onSelectTower,
  onPlaceTowerAt,
  onExecuteRescueTo,
  onClearSelection,
  onCaptureEnemy,
  onStepSimulation,
  onUpdateSpawnPoint,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const pulseNonceRef = useRef(0);
  const touchTimerRef = useRef<number | null>(null);
  const suppressBoardTapRef = useRef(false);

  const [hoverInteraction, setHoverInteraction] = useState<HoverCellState | null>(null);
  const [touchHighlight, setTouchHighlight] = useState<CellHighlightSpec | null>(null);
  const [confirmPulse, setConfirmPulse] = useState<CellConfirmPulseSpec | null>(null);
  const [cursorVisible, setCursorVisible] = useState(false);

  const unitToPlace = useMemo(() => {
    if (!selectedTeamUnitId) return null;
    const alreadyPlaced = placedTowers.some(
      (t) => t.unitInstanceId === selectedTeamUnitId,
    );
    if (alreadyPlaced) return null;
    const unit = ownedUnits.find((u) => u.instanceId === selectedTeamUnitId);
    if (!unit) return null;
    return { unit, def: getCharacterDef(unit.characterId) };
  }, [selectedTeamUnitId, placedTowers, ownedUnits]);

  const previewStats = useMemo(() => {
    if (!unitToPlace) return null;
    return computeEffectiveUnitStats(
      unitToPlace.def,
      unitToPlace.unit.starLevel,
      synergies,
      0,
    );
  }, [unitToPlace, synergies]);

  const isRescueDestStep = Boolean(!isTitleMode && rescueSelection?.targetSlotId);
  const isPlacementMode = Boolean(!isTitleMode && (unitToPlace || isRescueDestStep));

  const [isNarrowTouch, setIsNarrowTouch] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth <= 640 ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia?.('(pointer: coarse)').matches === true
    );
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateTouchFlag = () => {
      setIsNarrowTouch(
        window.innerWidth <= 640 ||
          navigator.maxTouchPoints > 0 ||
          window.matchMedia?.('(pointer: coarse)').matches === true,
      );
    };
    window.addEventListener('resize', updateTouchFlag, { passive: true });
    return () => {
      window.removeEventListener('resize', updateTouchFlag);
      if (touchTimerRef.current !== null) {
        window.clearTimeout(touchTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setHoverInteraction(null);
    setTouchHighlight(null);
  }, [stageId]);

  const triggerConfirmPulse = (cell: BoardCellInteraction) => {
    pulseNonceRef.current += 1;
    setConfirmPulse({
      nonce: pulseNonceRef.current,
      cellX: cell.cellX,
      cellZ: cell.cellZ,
      surfaceY: cell.surfaceY,
      tileSize: cell.tileSize,
      valid: cell.valid,
    });
  };

  const triggerTouchCellHighlight = (cell: BoardCellInteraction) => {
    setTouchHighlight({
      cellX: cell.cellX,
      cellZ: cell.cellZ,
      surfaceY: cell.surfaceY,
      tileSize: cell.tileSize,
      valid: cell.valid,
    });
    if (touchTimerRef.current !== null) {
      window.clearTimeout(touchTimerRef.current);
    }
    touchTimerRef.current = window.setTimeout(() => {
      setTouchHighlight(null);
      touchTimerRef.current = null;
    }, TOUCH_FEEDBACK_MS);
  };

  const handleGroundPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (isTitleMode || !isPlacementMode || e.pointerType !== 'mouse') {
      if (hoverInteraction) setHoverInteraction(null);
      return;
    }
    e.stopPropagation();
    const x = Number(e.point.x.toFixed(2));
    const z = Number(e.point.z.toFixed(2));
    const interaction = resolveBoardCellInteraction({
      x,
      z,
      stageId,
      placedTowers,
      isPlacementMode: true,
      ignoreSlotId: isRescueDestStep ? (rescueSelection?.targetSlotId ?? undefined) : undefined,
    });
    if (!interaction) {
      if (hoverInteraction) setHoverInteraction(null);
      return;
    }
    setHoverInteraction({ ...interaction, pointX: x, pointZ: z });
  };

  const handleGroundPointerLeave = () => {
    if (hoverInteraction) setHoverInteraction(null);
  };

  const handleGroundClick = (e: ThreeEvent<MouseEvent>) => {
    if (isTitleMode) return;
    if (suppressBoardTapRef.current || e.button !== 0) return;
    const tapDeltaLimit = isNarrowTouch ? 12 : 6;
    if (e.delta > tapDeltaLimit) return;
    e.stopPropagation();

    const x = Number(e.point.x.toFixed(2));
    const z = Number(e.point.z.toFixed(2));
    const interaction = resolveBoardCellInteraction({
      x,
      z,
      stageId,
      placedTowers,
      isPlacementMode,
      ignoreSlotId: isRescueDestStep ? (rescueSelection?.targetSlotId ?? undefined) : undefined,
    });

    if (isRescueDestStep) {
      onExecuteRescueTo?.(x, z);
      if (interaction) {
        triggerConfirmPulse(interaction);
        if (isNarrowTouch) triggerTouchCellHighlight(interaction);
      }
      setHoverInteraction(null);
    } else if (unitToPlace) {
      onPlaceTowerAt(x, z);
      if (interaction) {
        triggerConfirmPulse(interaction);
        if (isNarrowTouch) triggerTouchCellHighlight(interaction);
      }
      setHoverInteraction(null);
    } else if (selectedSlotId) {
      onClearSelection();
    } else if (isNarrowTouch && interaction) {
      triggerTouchCellHighlight(interaction);
    }
  };

  const spotY = STAGES[stageId].gridLayout.grassTopY + 0.012;
  const livesRatio = lives / Math.max(1, maxLives);

  const customCursorEnabled = !isTitleMode && !isPaused && !isNarrowTouch;
  const cursorMode: BoardCursorMode =
    !isPlacementMode || !hoverInteraction ? 'normal' : hoverInteraction.cursorState;

  const activeGroundCell: CellHighlightSpec | null = touchHighlight
    ? touchHighlight
    : isPlacementMode && hoverInteraction
      ? {
          cellX: hoverInteraction.cellX,
          cellZ: hoverInteraction.cellZ,
          surfaceY: hoverInteraction.surfaceY,
          tileSize: hoverInteraction.tileSize,
          valid: hoverInteraction.valid,
        }
      : null;

  return (
    <div
      ref={viewportRef}
      className={`relative w-full h-full select-none touch-none${
        customCursorEnabled && cursorVisible ? ' board-custom-cursor-active' : ''
      }`}
      data-testid="tactical-3d-viewport"
    >
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : isNarrowTouch ? [1, 1.5] : [1, 2]}
        frameloop={isSoftwareGl ? 'demand' : 'always'}
        camera={{ position: [0, 12.6, 11.4], fov: 44, near: 0.1, far: 120 }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        }}
        style={{ touchAction: 'none' }}
      >
        <SceneEnvironment
          isSoftwareGl={isSoftwareGl}
          isAnimating={!isPaused}
          isLowPerfShadow={isNarrowTouch}
          variant="meadow"
          biome={STAGES[stageId].biome}
        />

        <CameraRig
          stageId={stageId}
          isTitleMode={isTitleMode}
          cameraPresetNonce={cameraPresetNonce}
          isSoftwareGl={isSoftwareGl}
          focusRequest={focusRequest}
          suppressBoardTapRef={suppressBoardTapRef}
        />

        <SimulationDriver
          active={!isTitleMode && !isPaused}
          speedMultiplier={speedMultiplier}
          onStepSimulation={onStepSimulation}
        />

        <KenneyMapBoard
          stageId={stageId}
          isSoftwareGl={isSoftwareGl}
          livesRatio={livesRatio}
          onGroundPointerMove={handleGroundPointerMove}
          onGroundPointerLeave={handleGroundPointerLeave}
          onGroundClick={handleGroundClick}
        />

        <BuildableSpotsOverlay
          visible={!isTitleMode && (Boolean(unitToPlace) || isRescueDestStep)}
          stageId={stageId}
          spotY={spotY}
          placedTowers={placedTowers}
          ignoreSlotId={
            isRescueDestStep
              ? (rescueSelection?.targetSlotId ?? undefined)
              : undefined
          }
          color={isRescueDestStep ? '#2DD4BF' : '#4ade80'}
        />

        <BoardCellFeedback
          activeCell={activeGroundCell}
          confirmPulse={confirmPulse}
        />

        {!isTitleMode && unitToPlace && previewStats && hoverInteraction && (
          <group
            position={[
              hoverInteraction.pointX,
              spotY + 0.01,
              hoverInteraction.pointZ,
            ]}
          >
            <GradientRangeCircle
              radius={previewStats.range}
              color={hoverInteraction.valid ? '#E8A317' : '#7A728A'}
              opacityScale={hoverInteraction.valid ? 0.92 : 0.45}
            />
          </group>
        )}

        <TowersAndEnemiesLayer
          stageId={stageId}
          isSoftwareGl={isSoftwareGl}
          isNarrowTouch={isNarrowTouch}
          captureCharges={captureCharges}
          recruitMode={recruitMode}
          selectedSlotId={selectedSlotId}
          placedTowers={placedTowers}
          ownedUnits={ownedUnits}
          synergies={synergies}
          enemies={enemies}
          projectiles={projectiles}
          enemyProjectiles={enemyProjectiles}
          particles={particles}
          powerVfx={powerVfx}
          hazardZones={hazardZones}
          guardianLanterns={guardianLanterns}
          pactarioContractActive={pactarioContractActive}
          customGlbs={customGlbs}
          activeForms={activeForms}
          rescueSelection={rescueSelection}
          eligibleRescueTargetIds={eligibleRescueTargetIds}
          suppressBoardTapRef={suppressBoardTapRef}
          onSelectTower={onSelectTower}
          onCaptureEnemy={onCaptureEnemy}
          onUpdateSpawnPoint={onUpdateSpawnPoint}
        />
      </Canvas>

      <BoardCursorOverlay
        viewportRef={viewportRef}
        enabled={customCursorEnabled}
        mode={cursorMode}
        onVisibilityChange={setCursorVisible}
      />
    </div>
  );
};

export default TacticalBoardScene;
