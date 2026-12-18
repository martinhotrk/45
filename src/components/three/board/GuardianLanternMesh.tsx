import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GuardianLanternInstance } from '../../../types/game';

interface GuardianLanternMeshProps {
  lantern: GuardianLanternInstance;
}

const HOVER_BASE_Y = 0.52;
const BOB_AMPLITUDE = 0.06;
const BOB_SPEED = 3.2;

export const GuardianLanternMesh: React.FC<GuardianLanternMeshProps> = ({
  lantern,
}) => {
  const floatGroupRef = useRef<THREE.Group>(null);
  const flameRef = useRef<THREE.Mesh>(null);

  const geos = useMemo(() => {
    const cap = new THREE.ConeGeometry(0.115, 0.085, 6);
    const cup = new THREE.ConeGeometry(0.095, 0.06, 6);
    cup.rotateX(Math.PI);
    const flame = new THREE.OctahedronGeometry(0.056, 0);
    flame.scale(0.85, 1.3, 0.85);
    const strut = new THREE.CylinderGeometry(0.01, 0.01, 0.145, 5);
    const ring = new THREE.TorusGeometry(0.032, 0.008, 5, 10);
    const haloRing = new THREE.RingGeometry(0.28, 0.36, 24);
    const haloFill = new THREE.CircleGeometry(0.28, 20);
    return { cap, cup, flame, strut, ring, haloRing, haloFill };
  }, []);

  useEffect(() => {
    return () => {
      geos.cap.dispose();
      geos.cup.dispose();
      geos.flame.dispose();
      geos.strut.dispose();
      geos.ring.dispose();
      geos.haloRing.dispose();
      geos.haloFill.dispose();
    };
  }, [geos]);

  const fadeRatio = Math.max(
    0.2,
    Math.min(1, lantern.duration / Math.max(0.1, Math.min(0.65, lantern.maxDuration))),
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (floatGroupRef.current) {
      floatGroupRef.current.position.y =
        HOVER_BASE_Y + Math.sin(t * BOB_SPEED) * BOB_AMPLITUDE;
      floatGroupRef.current.rotation.y = Math.sin(t * 1.4) * 0.22;
    }
    if (flameRef.current) {
      const pulse = 0.92 + Math.sin(t * 9.5) * 0.14;
      flameRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group position={[lantern.x, lantern.y, lantern.z]}>
      {/* Luz suave dourada projetada no chão da trilha */}
      <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
        <primitive object={geos.haloFill} attach="geometry" />
        <meshBasicMaterial
          color="#fef08a"
          transparent
          opacity={0.28 * fadeRatio}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
        <primitive object={geos.haloRing} attach="geometry" />
        <meshBasicMaterial
          color="#fbbf24"
          transparent
          opacity={0.78 * fadeRatio}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Lanterninha guardiã flutuante */}
      <group ref={floatGroupRef} position={[0, HOVER_BASE_Y, 0]} scale={fadeRatio < 1 ? 0.8 + fadeRatio * 0.2 : 1}>
        <mesh geometry={geos.ring} position={[0, 0.145, 0]}>
          <meshStandardMaterial color="#E8A317" roughness={0.4} metalness={0.35} />
        </mesh>
        <mesh geometry={geos.cap} position={[0, 0.092, 0]}>
          <meshStandardMaterial color="#C9361F" roughness={0.5} />
        </mesh>
        <mesh geometry={geos.cup} position={[0, -0.095, 0]}>
          <meshStandardMaterial color="#C9361F" roughness={0.5} />
        </mesh>
        <mesh ref={flameRef} geometry={geos.flame} position={[0, -0.005, 0]}>
          <meshStandardMaterial
            color="#F3DE7A"
            emissive="#fbbf24"
            emissiveIntensity={1.4}
          />
        </mesh>
        {[0, 1, 2, 3].map((idx) => {
          const ang = (idx / 4) * Math.PI * 2 + Math.PI * 0.25;
          return (
            <mesh
              key={idx}
              geometry={geos.strut}
              position={[Math.cos(ang) * 0.072, 0, Math.sin(ang) * 0.072]}
            >
              <meshStandardMaterial color="#1E243D" roughness={0.6} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
};
