import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export const GradientRangeCircle: React.FC<{
  radius: number;
  color: string;
  opacityScale?: number;
}> = ({ radius, color, opacityScale = 1 }) => {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uOpacity: { value: opacityScale },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          void main() {
            float r = length(vUv - vec2(0.5)) * 2.0;
            if (r > 1.0) discard;
            float innerFill = 0.025 * (1.0 - smoothstep(0.68, 0.96, r));
            float outerGrad = pow(smoothstep(0.74, 0.985, r), 1.9) * 0.22;
            float thinRim = smoothstep(0.974, 0.99, r) * (1.0 - smoothstep(0.994, 1.0, r)) * 0.85;
            float alpha = (innerFill + outerGrad + thinRim) * uOpacity;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
      }),
    [],
  );

  useEffect(() => {
    material.uniforms.uColor.value.set(color);
    material.uniforms.uOpacity.value = opacityScale;
  }, [color, opacityScale, material]);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      scale={[radius, radius, 1]}
      renderOrder={3}
      material={material}
    >
      <circleGeometry args={[1, 72]} />
    </mesh>
  );
};

export const DefenseShield3D: React.FC<{
  position: [number, number, number];
  color: string;
  scale?: number;
}> = ({ position, color, scale = 1 }) => {
  const shieldRef = useRef<THREE.Group>(null);
  const shieldGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.26);
    s.lineTo(0.22, 0.18);
    s.quadraticCurveTo(0.22, -0.08, 0, -0.28);
    s.quadraticCurveTo(-0.22, -0.08, -0.22, 0.18);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.07,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.018,
      bevelThickness: 0.018,
    });
    geo.center();
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      shieldGeo.dispose();
    };
  }, [shieldGeo]);

  useFrame((state) => {
    if (!shieldRef.current) return;
    const t = state.clock.elapsedTime;
    shieldRef.current.rotation.y = Math.sin(t * 1.1) * 0.45 + t * 0.55;
    shieldRef.current.position.y = position[1] + Math.sin(t * 2.4) * 0.07;
  });

  return (
    <group ref={shieldRef} position={position} scale={scale}>
      <mesh geometry={shieldGeo} castShadow>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.7}
          roughness={0.25}
          metalness={0.35}
        />
      </mesh>
      <mesh position={[0, 0, 0.06]}>
        <boxGeometry args={[0.06, 0.22, 0.025]} />
        <meshStandardMaterial
          color="#f8fafc"
          emissive="#ffffff"
          emissiveIntensity={0.4}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, 0.02, 0.06]}>
        <boxGeometry args={[0.18, 0.055, 0.025]} />
        <meshStandardMaterial
          color="#f8fafc"
          emissive="#ffffff"
          emissiveIntensity={0.4}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
};

interface PathChevronItem {
  baseX: number;
  baseZ: number;
  dirX: number;
  dirZ: number;
  rotY: number;
  phase: number;
}

export const AnimatedPathChevrons: React.FC<{
  waypoints: [number, number, number][];
  y: number;
  color: string;
  spacing?: number;
  size?: number;
}> = ({ waypoints, y, color, spacing = 0.85, size = 1 }) => {
  const chevronGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.14 * size);
    shape.lineTo(0.13 * size, -0.04 * size);
    shape.lineTo(0.08 * size, -0.09 * size);
    shape.lineTo(0, 0.03 * size);
    shape.lineTo(-0.08 * size, -0.09 * size);
    shape.lineTo(-0.13 * size, -0.04 * size);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, [size]);

  useEffect(() => {
    return () => {
      chevronGeo.dispose();
    };
  }, [chevronGeo]);

  const items = useMemo<PathChevronItem[]>(() => {
    const markers: PathChevronItem[] = [];
    let runningIndex = 0;
    for (let i = 0; i < waypoints.length - 1; i++) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      const dx = b[0] - a[0];
      const dz = b[2] - a[2];
      const len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      const dirX = dx / len;
      const dirZ = dz / len;
      const rotY = Math.atan2(dx, dz);
      const count = Math.max(1, Math.floor(len / spacing));
      for (let k = 1; k <= count; k++) {
        const t = k / (count + 1);
        markers.push({
          baseX: a[0] + dx * t,
          baseZ: a[2] + dz * t,
          dirX,
          dirZ,
          rotY,
          phase: runningIndex * 0.45,
        });
        runningIndex += 1;
      }
    }
    return markers;
  }, [waypoints, spacing]);

  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const matRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const mesh = meshRefs.current[i];
      const mat = matRefs.current[i];
      if (!mesh || !mat) continue;
      const wave = (Math.sin(t * 3.4 - item.phase) + 1) * 0.5;
      const drift = ((t * 0.42 + i * 0.12) % 1 - 0.5) * 0.14;
      mesh.position.x = item.baseX + item.dirX * drift;
      mesh.position.z = item.baseZ + item.dirZ * drift;
      mat.opacity = 0.34 + wave * 0.56;
    }
  });

  return (
    <group>
      {items.map((m, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          geometry={chevronGeo}
          position={[m.baseX, y, m.baseZ]}
          rotation={[-Math.PI / 2, 0, m.rotY]}
          renderOrder={3}
        >
          <meshBasicMaterial
            ref={(el) => {
              matRefs.current[idx] = el;
            }}
            color={color}
            transparent
            opacity={0.72}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
};

export const BridgeCurrentZone3D: React.FC<{
  x: number;
  y: number;
  z: number;
  radius: number;
}> = ({ x, y, z, radius }) => {
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const pulseMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const { discGeo, outerRingGeo, pulseRingGeo } = useMemo(() => {
    return {
      discGeo: new THREE.CircleGeometry(radius * 0.94, 28),
      outerRingGeo: new THREE.RingGeometry(radius * 0.86, radius, 28),
      pulseRingGeo: new THREE.RingGeometry(radius * 0.42, radius * 0.56, 24),
    };
  }, [radius]);

  useEffect(() => {
    return () => {
      discGeo.dispose();
      outerRingGeo.dispose();
      pulseRingGeo.dispose();
    };
  }, [discGeo, outerRingGeo, pulseRingGeo]);

  useFrame((state) => {
    const t = (state.clock.elapsedTime * 0.85) % 1;
    if (pulseRingRef.current) {
      const s = 0.72 + t * 0.65;
      pulseRingRef.current.scale.set(s, s, 1);
    }
    if (pulseMatRef.current) {
      pulseMatRef.current.opacity = (1 - t) * 0.42;
    }
  });

  return (
    <group position={[x, y, z]}>
      <mesh
        geometry={discGeo}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={2}
        raycast={() => null}
      >
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.14}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh
        geometry={outerRingGeo}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={2}
        raycast={() => null}
      >
        <meshBasicMaterial
          color="#7dd3fc"
          transparent
          opacity={0.48}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh
        ref={pulseRingRef}
        geometry={pulseRingGeo}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={2}
        raycast={() => null}
      >
        <meshBasicMaterial
          ref={pulseMatRef}
          color="#bae6fd"
          transparent
          opacity={0.35}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

export const SimulationDriver: React.FC<{
  active: boolean;
  speedMultiplier: 1 | 2;
  onStepSimulation: (dt: number) => void;
}> = ({ active, speedMultiplier, onStepSimulation }) => {
  const stepRef = useRef(onStepSimulation);
  stepRef.current = onStepSimulation;

  useFrame((_state, rawDelta) => {
    if (!active) return;
    const clamped = Math.min(rawDelta, 0.05);
    stepRef.current(clamped * speedMultiplier);
  });

  return null;
};
