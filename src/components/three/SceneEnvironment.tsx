import React, { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import type { BiomeType } from '../../types/game';

interface SceneEnvironmentProps {
  isSoftwareGl: boolean;
  isAnimating?: boolean;
  isLowPerfShadow?: boolean;
  variant?: 'meadow' | 'studio';
  biome?: BiomeType;
}

const BIOME_SKY: Record<BiomeType, { bg: string; fog: string; ground: string }> = {
  grassland: { bg: '#5bb4f5', fog: '#7cc8fa', ground: '#166534' },
  snow: { bg: '#7fb8e8', fog: '#c5e2f7', ground: '#64748b' },
  forest: { bg: '#4ba3d9', fog: '#7ec4e8', ground: '#14532d' },
  arid: { bg: '#7ab2d6', fog: '#c8d9e6', ground: '#785a3c' },
  graveyard: { bg: '#334155', fog: '#475569', ground: '#1e293b' },
  coast: { bg: '#38bdf8', fog: '#7dd3fc', ground: '#0369a1' },
  town: { bg: '#5bb4f5', fog: '#8dd0fa', ground: '#15803d' },
  castle: { bg: '#475569', fog: '#64748b', ground: '#334155' },
};

export const SceneEnvironment: React.FC<SceneEnvironmentProps> = ({
  isSoftwareGl,
  isAnimating = true,
  isLowPerfShadow = false,
  variant = 'studio',
  biome = 'grassland',
}) => {
  const { gl, scene, invalidate } = useThree();
  const shadowSize = isLowPerfShadow ? 512 : 1024;

  // Studio RoomEnvironment PMREM + ACESFilmic tone mapping
  useEffect(() => {
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = variant === 'meadow' ? 1.02 : 1.06;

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
  }, [gl, scene, variant]);

  // Software-WebGL paced loop using WebGL2 fenceSync (afterDraw pattern)
  useEffect(() => {
    if (!isSoftwareGl || !isAnimating) return;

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
  }, [gl, invalidate, isSoftwareGl, isAnimating]);

  if (variant === 'meadow') {
    const sky = BIOME_SKY[biome] ?? BIOME_SKY.grassland;
    return (
      <>
        <color attach="background" args={[sky.bg]} />
        <fog attach="fog" args={[sky.fog, 42, 95]} />

        <hemisphereLight args={['#e0f2fe', sky.ground, 0.72]} />
        <directionalLight
          position={[8, 14, 7]}
          intensity={1.72}
          color="#fff7d6"
          castShadow={!isSoftwareGl}
          shadow-mapSize-width={shadowSize}
          shadow-mapSize-height={shadowSize}
          shadow-camera-near={1}
          shadow-camera-far={34}
          shadow-camera-left={-9.5}
          shadow-camera-right={9.5}
          shadow-camera-top={9.5}
          shadow-camera-bottom={-9.5}
          shadow-bias={-0.0005}
        />
        <directionalLight
          position={[-8, 6, -6]}
          intensity={0.55}
          color="#bae6fd"
        />
      </>
    );
  }

  return (
    <>
      <color attach="background" args={['#201336']} />
      <fog attach="fog" args={['#201336', 15, 34]} />

      <hemisphereLight args={['#B9A5E8', '#30204E', 0.85]} />
      <directionalLight
        position={[7, 12, 6]}
        intensity={2.1}
        color="#fff4e0"
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0005}
      />
      <directionalLight
        position={[-7, 6, -6]}
        intensity={0.75}
        color="#B9A5E8"
      />
    </>
  );
};
