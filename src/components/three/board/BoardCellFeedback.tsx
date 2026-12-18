import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export interface CellHighlightSpec {
  cellX: number;
  cellZ: number;
  surfaceY: number;
  tileSize: number;
  valid: boolean;
}

export interface CellConfirmPulseSpec {
  nonce: number;
  cellX: number;
  cellZ: number;
  surfaceY: number;
  tileSize: number;
  valid: boolean;
}

function buildSquareFrameGeometry(outerHalf: number, innerHalf: number): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-outerHalf, -outerHalf);
  shape.lineTo(outerHalf, -outerHalf);
  shape.lineTo(outerHalf, outerHalf);
  shape.lineTo(-outerHalf, outerHalf);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-innerHalf, -innerHalf);
  hole.lineTo(-innerHalf, innerHalf);
  hole.lineTo(innerHalf, innerHalf);
  hole.lineTo(innerHalf, -innerHalf);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function buildDashedBorderGeometry(half: number, segmentsPerEdge = 4): THREE.BufferGeometry {
  const points: number[] = [];
  const step = (half * 2) / segmentsPerEdge;
  const dashRatio = 0.56;
  const dashLen = step * dashRatio;
  const offset = (step - dashLen) * 0.5;

  for (let i = 0; i < segmentsPerEdge; i++) {
    const start = -half + i * step + offset;
    const end = start + dashLen;
    // North & South edges (in XZ plane after placing at y=surfaceY)
    points.push(start, 0, -half, end, 0, -half);
    points.push(start, 0, half, end, 0, half);
    // West & East edges
    points.push(-half, 0, start, -half, 0, end);
    points.push(half, 0, start, half, 0, end);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return geo;
}

const CONFIRM_PULSE_DURATION_SEC = 0.36;

export const BoardCellFeedback: React.FC<{
  activeCell: CellHighlightSpec | null;
  confirmPulse: CellConfirmPulseSpec | null;
}> = ({ activeCell, confirmPulse }) => {
  const { invalidate } = useThree();
  const pulseGroupRef = useRef<THREE.Group>(null);
  const pulseOuterMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const pulseCenterMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const pulseStartedAtRef = useRef<number>(-1);
  const lastPulseNonceRef = useRef<number>(-1);

  const tileSize = activeCell?.tileSize ?? confirmPulse?.tileSize ?? 1.35;

  const geometries = useMemo(() => {
    const outerHalf = tileSize * 0.455;
    const innerHalf = tileSize * 0.41;
    const inkOuterHalf = tileSize * 0.47;
    const inkInnerHalf = tileSize * 0.45;
    const fillGeo = new THREE.PlaneGeometry(innerHalf * 2, innerHalf * 2);
    fillGeo.rotateX(-Math.PI / 2);

    const pulseRingGeo = new THREE.RingGeometry(tileSize * 0.24, tileSize * 0.3, 32);
    pulseRingGeo.rotateX(-Math.PI / 2);

    const pulseDotGeo = new THREE.CircleGeometry(tileSize * 0.085, 20);
    pulseDotGeo.rotateX(-Math.PI / 2);

    return {
      goldFrameGeo: buildSquareFrameGeometry(outerHalf, innerHalf),
      inkFrameGeo: buildSquareFrameGeometry(inkOuterHalf, inkInnerHalf),
      dashedGeo: buildDashedBorderGeometry(tileSize * 0.435, 4),
      fillGeo,
      pulseRingGeo,
      pulseDotGeo,
    };
  }, [tileSize]);

  useEffect(() => {
    return () => {
      geometries.goldFrameGeo.dispose();
      geometries.inkFrameGeo.dispose();
      geometries.dashedGeo.dispose();
      geometries.fillGeo.dispose();
      geometries.pulseRingGeo.dispose();
      geometries.pulseDotGeo.dispose();
    };
  }, [geometries]);

  useEffect(() => {
    if (confirmPulse && confirmPulse.nonce !== lastPulseNonceRef.current) {
      lastPulseNonceRef.current = confirmPulse.nonce;
      pulseStartedAtRef.current = performance.now();
      invalidate();
    }
  }, [confirmPulse, invalidate]);

  useFrame(() => {
    if (!confirmPulse || pulseStartedAtRef.current < 0 || !pulseGroupRef.current) {
      return;
    }
    const elapsedSec = (performance.now() - pulseStartedAtRef.current) / 1000;
    if (elapsedSec >= CONFIRM_PULSE_DURATION_SEC) {
      pulseGroupRef.current.visible = false;
      pulseStartedAtRef.current = -1;
      return;
    }

    const t = Math.max(0, Math.min(1, elapsedSec / CONFIRM_PULSE_DURATION_SEC));
    const easeOut = 1 - Math.pow(1 - t, 2);
    const scale = 0.72 + easeOut * 0.56;
    pulseGroupRef.current.visible = true;
    pulseGroupRef.current.scale.set(scale, 1, scale);

    if (pulseOuterMatRef.current) {
      pulseOuterMatRef.current.opacity = (1 - t) * 0.88;
    }
    if (pulseCenterMatRef.current) {
      pulseCenterMatRef.current.opacity = (1 - t) * 0.75;
    }
    invalidate();
  });

  return (
    <group>
      {activeCell && (
        <group position={[activeCell.cellX, activeCell.surfaceY, activeCell.cellZ]}>
          {activeCell.valid ? (
            <>
              <mesh geometry={geometries.fillGeo} renderOrder={4} raycast={() => null}>
                <meshBasicMaterial
                  color="#E8A317"
                  transparent
                  opacity={0.16}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh
                geometry={geometries.inkFrameGeo}
                position={[0, 0.001, 0]}
                renderOrder={4}
                raycast={() => null}
              >
                <meshBasicMaterial
                  color="#30204E"
                  transparent
                  opacity={0.58}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh
                geometry={geometries.goldFrameGeo}
                position={[0, 0.002, 0]}
                renderOrder={4}
                raycast={() => null}
              >
                <meshBasicMaterial
                  color="#E8A317"
                  transparent
                  opacity={0.94}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </>
          ) : (
            <>
              <mesh geometry={geometries.fillGeo} renderOrder={4} raycast={() => null}>
                <meshBasicMaterial
                  color="#30204E"
                  transparent
                  opacity={0.12}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <lineSegments
                geometry={geometries.dashedGeo}
                position={[0, 0.002, 0]}
                renderOrder={4}
                raycast={() => null}
              >
                <lineBasicMaterial color="#F3E9D2" transparent opacity={0.68} depthWrite={false} />
              </lineSegments>
            </>
          )}
        </group>
      )}

      {confirmPulse && (
        <group
          ref={pulseGroupRef}
          position={[confirmPulse.cellX, confirmPulse.surfaceY + 0.004, confirmPulse.cellZ]}
        >
          <mesh geometry={geometries.pulseRingGeo} renderOrder={5} raycast={() => null}>
            <meshBasicMaterial
              ref={pulseOuterMatRef}
              color={confirmPulse.valid ? '#E8A317' : '#C4BECE'}
              transparent
              opacity={0.85}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh
            geometry={geometries.pulseDotGeo}
            position={[0, 0.001, 0]}
            renderOrder={5}
            raycast={() => null}
          >
            <meshBasicMaterial
              ref={pulseCenterMatRef}
              color={confirmPulse.valid ? '#F3E9D2' : '#7A728A'}
              transparent
              opacity={0.75}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};
