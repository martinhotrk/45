import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { STAGES, gridCellToWorld } from '../../../game/constants';
import { getBridgeCurrentZoneForStage } from '../../../game/rules';
import {
  loadKenneyKitBatch,
  type KenneyKitBatch,
} from '../../../three/kenneyKitLoader';
import type { KenneyGridCell, StageId } from '../../../types/game';
import {
  AnimatedPathChevrons,
  BridgeCurrentZone3D,
  DefenseShield3D,
} from './BoardEffects';

interface KenneyMapBoardProps {
  stageId: StageId;
  isSoftwareGl: boolean;
  livesRatio: number;
  onGroundPointerMove: (e: ThreeEvent<PointerEvent>) => void;
  onGroundPointerLeave: () => void;
  onGroundClick: (e: ThreeEvent<MouseEvent>) => void;
}

interface PlacementItem {
  x: number;
  y: number;
  z: number;
  rotYRad: number;
  scale: number;
}

interface GroupedModelInstances {
  model: string;
  items: PlacementItem[];
}

const _dummy = new THREE.Object3D();

const InstancedModelGroup: React.FC<{
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  items: PlacementItem[];
  castShadow: boolean;
  receiveShadow: boolean;
}> = ({ geometry, material, items, castShadow, receiveShadow }) => {
  const { invalidate } = useThree();
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    mesh.count = items.length;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      _dummy.position.set(item.x, item.y, item.z);
      _dummy.rotation.set(0, item.rotYRad, 0);
      _dummy.scale.set(item.scale, item.scale, item.scale);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [geometry, material, items, invalidate]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, items.length]}
      dispose={null}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      raycast={() => null}
    />
  );
};

export const KenneyMapBoard: React.FC<KenneyMapBoardProps> = ({
  stageId,
  isSoftwareGl,
  livesRatio,
  onGroundPointerMove,
  onGroundPointerLeave,
  onGroundClick,
}) => {
  const { invalidate } = useThree();
  const stage = STAGES[stageId];
  const layout = stage.gridLayout;
  const bridgeCurrentZone = getBridgeCurrentZoneForStage(stageId);
  const [loadedBatchState, setLoadedBatchState] = useState<{
    stageId: StageId;
    batch: KenneyKitBatch;
  } | null>(null);
  const kitBatch =
    loadedBatchState && loadedBatchState.stageId === stageId
      ? loadedBatchState.batch
      : null;

  const isDebugMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('debug') === '1';
  }, []);

  const { modelGroups, uniqueModels } = useMemo(() => {
    const map = new Map<string, PlacementItem[]>();
    const pushItem = (model: string, item: PlacementItem) => {
      const list = map.get(model);
      if (list) {
        list.push(item);
      } else {
        map.set(model, [item]);
      }
    };

    for (const cell of layout.cells) {
      const [wx, wz] = gridCellToWorld(cell.col, cell.row, layout);
      const rotYRad = THREE.MathUtils.degToRad(cell.rotYDeg);
      pushItem(cell.model, {
        x: wx,
        y: 0,
        z: wz,
        rotYRad,
        scale: layout.tileSize,
      });

      if (cell.propModel) {
        const isPathLevel =
          cell.kind === 'start' || cell.kind === 'path' || cell.kind === 'end';
        pushItem(cell.propModel, {
          x: wx,
          y: isPathLevel ? layout.pathFloorY : layout.grassTopY,
          z: wz,
          rotYRad,
          scale: layout.tileSize,
        });
      }
    }

    const groups: GroupedModelInstances[] = Array.from(map.entries()).map(
      ([model, items]) => ({ model, items }),
    );
    return {
      modelGroups: groups,
      uniqueModels: groups.map((g) => g.model),
    };
  }, [layout]);

  useEffect(() => {
    let active = true;
    let loadedBatch: KenneyKitBatch | null = null;
    setLoadedBatchState(null);

    loadKenneyKitBatch(uniqueModels)
      .then((batch) => {
        if (!active) {
          batch.dispose();
          return;
        }
        loadedBatch = batch;
        setLoadedBatchState({ stageId, batch });
        invalidate();
      })
      .catch(() => {});

    return () => {
      active = false;
      if (loadedBatch) {
        loadedBatch.dispose();
        loadedBatch = null;
      }
    };
  }, [stageId, uniqueModels, invalidate]);

  const boardW = layout.cols * layout.tileSize;
  const boardD = layout.rows * layout.tileSize;
  const waypoints = stage.waypoints;
  const startWp = waypoints[0];
  const secondWp = waypoints[1] ?? waypoints[0];
  const endWp = waypoints[waypoints.length - 1];
  const startYaw = Math.atan2(
    secondWp[0] - startWp[0],
    secondWp[2] - startWp[2],
  );
  const beaconColor =
    livesRatio > 0.5 ? '#38bdf8' : livesRatio > 0.25 ? '#facc15' : '#ef4444';

  const plinthColors = useMemo(() => {
    switch (stage.biome) {
      case 'snow':
        return { base: '#334155', rim: '#475569' };
      case 'graveyard':
      case 'castle':
        return { base: '#27272a', rim: '#3f3f46' };
      case 'coast':
      case 'arid':
        return { base: '#5c4632', rim: '#785a3c' };
      default:
        return { base: '#3c2f25', rim: '#584434' };
    }
  }, [stage.biome]);

  const debugCells = useMemo(() => {
    if (!isDebugMode) return [] as { cell: KenneyGridCell; x: number; z: number }[];
    return layout.cells.map((cell) => {
      const [x, z] = gridCellToWorld(cell.col, cell.row, layout);
      return { cell, x, z };
    });
  }, [isDebugMode, layout]);

  return (
    <group>
      {/* Tabletop Diorama Earth Base Plinth */}
      <mesh position={[0, -0.28, 0]} receiveShadow={!isSoftwareGl}>
        <boxGeometry args={[boardW + 0.36, 0.56, boardD + 0.36]} />
        <meshStandardMaterial color={plinthColors.base} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.005, 0]} receiveShadow={!isSoftwareGl}>
        <boxGeometry args={[boardW + 0.2, 0.04, boardD + 0.2]} />
        <meshStandardMaterial color={plinthColors.rim} roughness={0.9} />
      </mesh>

      {/* Raycast Floor Plane aligned to top of grass tiles */}
      <mesh
        position={[0, layout.grassTopY, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerMove={onGroundPointerMove}
        onPointerLeave={onGroundPointerLeave}
        onClick={onGroundClick}
      >
        <planeGeometry args={[boardW, boardD]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Instanced Modular Tiles & Props */}
      {kitBatch &&
        modelGroups.map(({ model, items }) => {
          const entry = kitBatch.entries[model];
          if (!entry) return null;
          return (
            <InstancedModelGroup
              key={`${stageId}-${model}`}
              geometry={entry.geometry}
              material={entry.material}
              items={items}
              castShadow={!isSoftwareGl}
              receiveShadow={!isSoftwareGl}
            />
          );
        })}

      {/* Subtle Waypoint Path Contrast Markers for Route Legibility */}
      {waypoints.map((wp, idx) => (
        <mesh
          key={`wp-marker-${idx}`}
          position={[wp[0], layout.pathFloorY + 0.003, wp[2]]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={1}
        >
          <ringGeometry args={[0.22, 0.32, 16]} />
          <meshBasicMaterial
            color="#1e293b"
            transparent
            opacity={0.28}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Animated Flowing Path Direction Chevrons */}
      <AnimatedPathChevrons
        waypoints={waypoints}
        y={layout.pathFloorY + 0.048}
        color="#fde047"
        spacing={0.92}
        size={0.9}
      />

      {/* Discrete Bridge Current Visual Zone (Stage 44 only) */}
      {bridgeCurrentZone && (
        <BridgeCurrentZone3D
          key={`bridge-current-${stageId}`}
          x={bridgeCurrentZone.x}
          y={layout.pathFloorY + 0.056}
          z={bridgeCurrentZone.z}
          radius={bridgeCurrentZone.radius}
        />
      )}

      {/* Entrance Spawn Portal oriented by startYaw */}
      <group
        position={[startWp[0], layout.grassTopY + 0.012, startWp[2]]}
        rotation={[0, startYaw, 0]}
      >
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
          <ringGeometry args={[0.3, 0.45, 28]} />
          <meshBasicMaterial
            color="#d946ef"
            transparent
            opacity={0.85}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0.04, -0.18]} renderOrder={3}>
          <torusGeometry args={[0.42, 0.05, 10, 24, Math.PI]} />
          <meshStandardMaterial
            color="#c084fc"
            emissive="#9333ea"
            emissiveIntensity={1.1}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* Goal Defense Beacon & 3D Shield */}
      <group position={[endWp[0], layout.pathFloorY + 0.02, endWp[2]]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
          <ringGeometry args={[0.3, 0.46, 28]} />
          <meshBasicMaterial
            color={beaconColor}
            transparent
            opacity={0.88}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <DefenseShield3D
          position={[0, 0.68, 0]}
          color={beaconColor}
          scale={0.98}
        />
      </group>

      {/* Optional Grid Debug Wireframe (?debug=1) */}
      {isDebugMode &&
        debugCells.map(({ cell, x, z }) => {
          const color =
            cell.kind === 'build'
              ? '#4ade80'
              : cell.kind === 'path' || cell.kind === 'start' || cell.kind === 'end'
                ? '#facc15'
                : '#ef4444';
          return (
            <mesh
              key={`dbg-${cell.col}-${cell.row}`}
              position={[x, layout.grassTopY + 0.025, z]}
              rotation={[-Math.PI / 2, 0, 0]}
              raycast={() => null}
            >
              <ringGeometry args={[0.46, 0.52, 4]} />
              <meshBasicMaterial color={color} side={THREE.DoubleSide} />
            </mesh>
          );
        })}
    </group>
  );
};
