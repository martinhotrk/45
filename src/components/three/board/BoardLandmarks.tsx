import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { gridCellToWorld } from '../../../game/constants';
import type { BiomeType, KenneyMapLayout } from '../../../types/game';

const _waterDummy = new THREE.Object3D();

export const WaterFlowOverlay: React.FC<{
  layout: KenneyMapLayout;
}> = ({ layout }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const waterItems = useMemo(() => {
    const list: Array<{ x: number; z: number; rotY: number }> = [];
    for (const cell of layout.cells) {
      if (cell.kind !== 'water' || cell.model.includes('corner')) continue;
      const [wx, wz] = gridCellToWorld(cell.col, cell.row, layout);
      list.push({
        x: wx,
        z: wz,
        rotY: THREE.MathUtils.degToRad(cell.rotYDeg),
      });
    }
    return list;
  }, [layout]);

  const planeGeo = useMemo(
    () => new THREE.PlaneGeometry(layout.tileSize * 0.42, layout.tileSize * 0.94),
    [layout.tileSize],
  );

  const flowMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color('#7dd3fc') },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec4 worldPos = vec4(position, 1.0);
            #ifdef USE_INSTANCING
              worldPos = instanceMatrix * worldPos;
            #endif
            gl_Position = projectionMatrix * modelViewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            float edgeFade = smoothstep(0.0, 0.25, vUv.x) * (1.0 - smoothstep(0.75, 1.0, vUv.x));
            float streamA = smoothstep(0.55, 0.95, sin((vUv.y - uTime * 0.55) * 12.566 + vUv.x * 3.14));
            float streamB = smoothstep(0.65, 0.98, sin((vUv.y - uTime * 0.38 + 0.35) * 18.849 - vUv.x * 4.2));
            float alpha = (0.08 + streamA * 0.16 + streamB * 0.12) * edgeFade;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
      }),
    [],
  );

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || waterItems.length === 0) return;
    mesh.count = waterItems.length;
    const y = layout.pathFloorY + 0.008;
    for (let i = 0; i < waterItems.length; i++) {
      const item = waterItems[i];
      _waterDummy.position.set(item.x, y, item.z);
      _waterDummy.rotation.set(-Math.PI / 2, item.rotY, 0, 'YXZ');
      _waterDummy.scale.set(1, 1, 1);
      _waterDummy.updateMatrix();
      mesh.setMatrixAt(i, _waterDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [waterItems, layout.pathFloorY]);

  useEffect(() => {
    return () => {
      planeGeo.dispose();
      flowMaterial.dispose();
    };
  }, [planeGeo, flowMaterial]);

  useFrame((state) => {
    flowMaterial.uniforms.uTime.value = state.clock.elapsedTime;
  });

  if (waterItems.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[planeGeo, flowMaterial, waterItems.length]}
      renderOrder={2}
      raycast={() => null}
      dispose={null}
    />
  );
};

export const EntranceTunnelPortal: React.FC<{
  position: [number, number, number];
  yaw: number;
  biome: BiomeType;
}> = ({ position, yaw, biome }) => {
  const pillarColor =
    biome === 'snow'
      ? '#64748b'
      : biome === 'castle' || biome === 'graveyard'
        ? '#3f3f46'
        : biome === 'coast' || biome === 'arid'
          ? '#785a3c'
          : '#57534e';
  const capColor = biome === 'snow' ? '#e2e8f0' : '#E8A317';

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {/* Recessed dark portal threshold */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, -0.04]} renderOrder={2} raycast={() => null}>
        <circleGeometry args={[0.31, 24]} />
        <meshBasicMaterial color="#201336" transparent opacity={0.82} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={3} raycast={() => null}>
        <ringGeometry args={[0.3, 0.45, 28]} />
        <meshBasicMaterial color="#B9A5E8" transparent opacity={0.88} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {/* Rear flanking pillars (positioned behind startWp so path ahead stays unobstructed) */}
      {([-0.42, 0.42] as const).map((px, idx) => (
        <group key={idx} position={[px, 0, -0.18]}>
          <mesh position={[0, 0.19, 0]} raycast={() => null}>
            <boxGeometry args={[0.13, 0.38, 0.15]} />
            <meshStandardMaterial color={pillarColor} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.41, 0]} raycast={() => null}>
            <boxGeometry args={[0.16, 0.06, 0.18]} />
            <meshStandardMaterial color={capColor} roughness={0.55} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.04, -0.18]} renderOrder={3} raycast={() => null}>
        <torusGeometry args={[0.42, 0.05, 10, 24, Math.PI]} />
        <meshStandardMaterial
          color="#B9A5E8"
          emissive="#5B3A92"
          emissiveIntensity={1.0}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
};
