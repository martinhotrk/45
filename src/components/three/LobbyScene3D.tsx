import React, { useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getCharacterDef } from '../../game/rules';
import type { GlbCustomAsset } from '../../types/game';
import { UnitModel3D } from './UnitModel3D';

export interface LobbyScene3DProps {
  isSoftwareGl: boolean;
  showcaseIds: string[];
  customGlbs: Record<string, GlbCustomAsset>;
  activeForms?: Record<string, number>;
}

const GUARDIAN_LAYOUT: ReadonlyArray<{
  desktopPos: [number, number, number];
  mobilePos: [number, number, number];
  yaw: number;
  ringColor: string;
}> = [
  {
    desktopPos: [-2.05, 0.01, 0.08],
    mobilePos: [-1.24, 0.01, -0.45],
    yaw: 0.28,
    ringColor: '#E8A317',
  },
  {
    desktopPos: [-0.12, 0.01, 0.62],
    mobilePos: [-0.45, 0.01, 0.95],
    yaw: 0.06,
    ringColor: '#4ADE80',
  },
  {
    desktopPos: [1.55, 0.01, -0.1],
    mobilePos: [1.08, 0.01, -0.45],
    yaw: -0.32,
    ringColor: '#38BDF8',
  },
  {
    desktopPos: [2.35, 0.01, 1.38],
    mobilePos: [0.95, 0.01, 1.35],
    yaw: -0.48,
    ringColor: '#FACC15',
  },
];

const LobbyLightingAndCamera: React.FC<{ isSoftwareGl: boolean }> = ({
  isSoftwareGl,
}) => {
  const { camera, gl, scene, size, invalidate } = useThree();
  const isPortrait = size.width < 768;

  useEffect(() => {
    gl.setClearColor(0x000000, 0);
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.04;

    const pmrem = new THREE.PMREMGenerator(gl);
    const env = new RoomEnvironment();
    const rt = pmrem.fromScene(env, 0.04);
    scene.environment = rt.texture;
    env.dispose();
    pmrem.dispose();

    return () => {
      rt.dispose();
      scene.environment = null;
    };
  }, [gl, scene]);

  useEffect(() => {
    if (isPortrait) {
      camera.position.set(0, 6.2, 8.6);
      camera.lookAt(0, 0.4, -0.2);
    } else {
      camera.position.set(0, 5.2, 7.6);
      camera.lookAt(0, 0.45, -0.35);
    }
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, invalidate, isPortrait]);

  useEffect(() => {
    if (!isSoftwareGl) return;

    let cancelled = false;
    let timerId = 0;

    const scheduleNext = () => {
      if (cancelled) return;
      const ctx = gl.getContext() as WebGL2RenderingContext;
      const sync =
        typeof ctx.fenceSync === 'function'
          ? ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE, 0)
          : null;
      ctx.flush();

      const poll = () => {
        if (cancelled) {
          if (sync) ctx.deleteSync(sync);
          return;
        }
        if (sync) {
          const status = ctx.getSyncParameter(sync, ctx.SYNC_STATUS);
          if (status === ctx.UNSIGNALED) {
            timerId = window.setTimeout(poll, 8);
            return;
          }
          ctx.deleteSync(sync);
        }
        timerId = window.setTimeout(() => {
          if (!cancelled) {
            invalidate();
            scheduleNext();
          }
        }, 90);
      };

      timerId = window.setTimeout(poll, 10);
    };

    invalidate();
    scheduleNext();

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [gl, invalidate, isSoftwareGl]);

  return (
    <>
      <hemisphereLight args={['#e0f2fe', '#769a68', 0.78]} />
      {/* Luz solar vinda do topo-esquerda alinhada às sombras do cenário oficial */}
      <directionalLight
        position={[-8, 13, 5]}
        intensity={1.72}
        color="#fff7d6"
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0005}
      />
      <directionalLight
        position={[7, 6, -5]}
        intensity={0.55}
        color="#bae6fd"
      />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow={!isSoftwareGl}
      >
        <circleGeometry args={[6.5, 40]} />
        <shadowMaterial transparent opacity={0.22} />
      </mesh>
    </>
  );
};

const AuraRing: React.FC<{
  position: [number, number, number];
  color: string;
}> = ({ position, color }) => (
  <group position={position}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
      <ringGeometry args={[0.48, 0.62, 28]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.82}
        depthWrite={false}
      />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
      <circleGeometry args={[0.64, 28]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.14}
        depthWrite={false}
      />
    </mesh>
  </group>
);

const LobbyGuardiansGroup: React.FC<{
  showcaseIds: string[];
  customGlbs: Record<string, GlbCustomAsset>;
  activeForms?: Record<string, number>;
}> = ({ showcaseIds, customGlbs, activeForms }) => {
  const { size } = useThree();
  const isPortrait = size.width < 768;

  return (
    <group>
      {showcaseIds.slice(0, 4).map((charId, idx) => {
        const layout = GUARDIAN_LAYOUT[idx] ?? GUARDIAN_LAYOUT[0];
        const def = getCharacterDef(charId);
        const pos = isPortrait ? layout.mobilePos : layout.desktopPos;

        return (
          <group key={def.id}>
            <AuraRing
              position={[pos[0], 0.01, pos[2]]}
              color={layout.ringColor}
            />
            <group position={pos} rotation={[0, layout.yaw, 0]}>
              <UnitModel3D
                archetype={def.archetype}
                primaryColor={def.primaryColor}
                accentColor={def.accentColor}
                animState="Idle"
                unitSeed={idx * 17 + 5}
                customGlb={customGlbs[def.id]}
                starLevel={1}
                formLevel={activeForms?.[def.id] ?? 1}
                scale={isPortrait ? 1.06 : 1.14}
                showOutlines
              />
            </group>
          </group>
        );
      })}
    </group>
  );
};

export const LobbyScene3D: React.FC<LobbyScene3DProps> = ({
  isSoftwareGl,
  showcaseIds,
  customGlbs,
  activeForms,
}) => {
  const [contextLost, setContextLost] = useState(false);

  return (
    <div
      className="absolute inset-0 w-full h-full pointer-events-none select-none z-10"
      aria-hidden="true"
    >
      {contextLost ? null : (
        <Canvas
          shadows={!isSoftwareGl}
          dpr={isSoftwareGl ? 1 : [1, 1.5]}
          frameloop={isSoftwareGl ? 'demand' : 'always'}
          camera={{ position: [0, 5.2, 7.6], fov: 38, near: 0.2, far: 60 }}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            alpha: true,
          }}
          style={{ background: 'transparent' }}
          onCreated={({ gl }) => {
            gl.setClearColor(0x000000, 0);
            const canvas = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => setContextLost(false);
            canvas.addEventListener('webglcontextlost', handleLost);
            canvas.addEventListener('webglcontextrestored', handleRestored);
          }}
        >
          <LobbyLightingAndCamera isSoftwareGl={isSoftwareGl} />
          <LobbyGuardiansGroup
            showcaseIds={showcaseIds}
            customGlbs={customGlbs}
            activeForms={activeForms}
          />
        </Canvas>
      )}
    </div>
  );
};

export default LobbyScene3D;
