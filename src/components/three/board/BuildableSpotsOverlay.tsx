import React, { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { STAGES, gridCellToWorld } from '../../../game/constants';
import { isValidTowerPlacement } from '../../../game/rules';
import type { PlacedTower, StageId } from '../../../types/game';

interface BuildableSpotsOverlayProps {
  visible: boolean;
  stageId: StageId;
  spotY: number;
  placedTowers: PlacedTower[];
  ignoreSlotId?: string;
  color?: string;
}

const MAX_SPOT_INSTANCES = 128;
const _spotDummy = new THREE.Object3D();

export const BuildableSpotsOverlay: React.FC<BuildableSpotsOverlayProps> = ({
  visible,
  stageId,
  spotY,
  placedTowers,
  ignoreSlotId,
  color = '#E8A317',
}) => {
  const { invalidate } = useThree();
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const ringGeo = useMemo(() => {
    const geo = new THREE.RingGeometry(0.38, 0.46, 32);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  const ringMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#E8A317',
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [],
  );

  useEffect(() => {
    ringMat.color.set(color);
    invalidate();
  }, [ringMat, color, invalidate]);

  useEffect(() => {
    return () => {
      ringGeo.dispose();
      ringMat.dispose();
    };
  }, [ringGeo, ringMat]);

  const validSpots = useMemo(() => {
    if (!visible) return [];
    const layout = STAGES[stageId].gridLayout;
    const spots: [number, number][] = [];

    for (const cell of layout.cells) {
      if (cell.kind !== 'build') continue;
      if (spots.length >= MAX_SPOT_INSTANCES) break;
      const [x, z] = gridCellToWorld(cell.col, cell.row, layout);
      if (isValidTowerPlacement(x, z, placedTowers, stageId, ignoreSlotId).valid) {
        spots.push([x, z]);
      }
    }
    return spots;
  }, [visible, stageId, placedTowers, ignoreSlotId]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    mesh.count = validSpots.length;
    for (let i = 0; i < validSpots.length; i++) {
      const [x, z] = validSpots[i];
      _spotDummy.position.set(x, spotY, z);
      _spotDummy.rotation.set(0, 0, 0);
      _spotDummy.scale.set(1, 1, 1);
      _spotDummy.updateMatrix();
      mesh.setMatrixAt(i, _spotDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [validSpots, spotY, invalidate]);

  return (
    <instancedMesh
      ref={meshRef}
      visible={visible}
      args={[ringGeo, ringMat, MAX_SPOT_INSTANCES]}
      raycast={() => null}
      renderOrder={3}
      frustumCulled={false}
    />
  );
};
