import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import type {
  CharacterDef,
  GlbCustomAsset,
  UnitAnimState,
} from '../../types/game';
import { SceneEnvironment } from './SceneEnvironment';
import { UnitModel3D } from './UnitModel3D';

const STUDIO_TOUCH_CONTROLS = {
  ONE: THREE.TOUCH.ROTATE,
  TWO: THREE.TOUCH.DOLLY_ROTATE,
};
const STUDIO_TARGET: [number, number, number] = [0, 0.56, 0];

type StudioCameraView = 'front' | 'threeQuarter' | 'side' | 'back';

const CAMERA_VIEW_POSITIONS: Record<StudioCameraView, [number, number, number]> = {
  front: [0, 0.85, 2.95],
  threeQuarter: [2.0, 1.15, 2.25],
  side: [2.95, 0.85, 0],
  back: [0, 0.85, -2.95],
};

const CAMERA_VIEW_LABELS: Array<{ id: StudioCameraView; label: string }> = [
  { id: 'front', label: 'Frente' },
  { id: 'threeQuarter', label: '3/4' },
  { id: 'side', label: 'Lateral' },
  { id: 'back', label: 'Costas' },
];

const StudioCameraRig: React.FC<{
  viewId: StudioCameraView;
  viewNonce: number;
  isSoftwareGl: boolean;
}> = ({ viewId, viewNonce, isSoftwareGl }) => {
  const { camera, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useEffect(() => {
    const pos = CAMERA_VIEW_POSITIONS[viewId];
    camera.position.set(pos[0], pos[1], pos[2]);
    if (controlsRef.current) {
      controlsRef.current.target.set(...STUDIO_TARGET);
      controlsRef.current.update();
    } else {
      camera.lookAt(...STUDIO_TARGET);
    }
    invalidate();
  }, [viewId, viewNonce, camera, invalidate]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping={!isSoftwareGl}
      minDistance={1.5}
      maxDistance={4.8}
      touches={STUDIO_TOUCH_CONTROLS}
      target={STUDIO_TARGET}
    />
  );
};

interface GlbStudioPreviewProps {
  isSoftwareGl: boolean;
  character: CharacterDef;
  customGlb?: GlbCustomAsset;
  useProceduralPreview?: boolean;
  previewAnimState: UnitAnimState;
  forcedClipName: string | null;
  animNonce: number;
  formLevel?: number;
}

export const GlbStudioPreview: React.FC<GlbStudioPreviewProps> = ({
  isSoftwareGl,
  character,
  customGlb,
  useProceduralPreview = false,
  previewAnimState,
  forcedClipName,
  animNonce,
  formLevel = 1,
}) => {
  const [cameraView, setCameraView] = useState<StudioCameraView>('threeQuarter');
  const [viewNonce, setViewNonce] = useState(0);

  return (
    <div
      className="relative w-full h-full rounded-2xl overflow-hidden border border-white/15 bg-[#08101d] touch-none"
      data-testid="glb-studio-canvas"
    >
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 1.5]}
        frameloop={isSoftwareGl ? 'demand' : 'always'}
        camera={{ position: CAMERA_VIEW_POSITIONS.threeQuarter, fov: 38 }}
        gl={{ antialias: !isSoftwareGl, powerPreference: 'high-performance' }}
        style={{ touchAction: 'none' }}
      >
        <SceneEnvironment isSoftwareGl={isSoftwareGl} isAnimating={true} />

        {/* Y = 0 Calibration Turntable */}
        <mesh position={[0, -0.05, 0]} receiveShadow>
          <cylinderGeometry args={[1.25, 1.35, 0.1, 32]} />
          <meshStandardMaterial
            color="#162033"
            roughness={0.4}
            metalness={0.55}
          />
        </mesh>
        <gridHelper args={[3.2, 12, '#38bdf8', '#1e293b']} position={[0, 0.002, 0]} />

        {/* +Z Forward Direction Arrow on Floor */}
        <mesh position={[0, 0.015, 0.95]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.1, 0.24, 6]} />
          <meshStandardMaterial
            color="#34d399"
            emissive="#10b981"
            emissiveIntensity={0.9}
          />
        </mesh>

        <UnitModel3D
          archetype={character.archetype}
          primaryColor={character.primaryColor}
          accentColor={character.accentColor}
          animState={previewAnimState}
          forcedClipName={forcedClipName}
          animNonce={animNonce}
          customGlb={useProceduralPreview ? undefined : customGlb}
          showSpawnGizmo={true}
          scale={1.15}
          formLevel={formLevel}
        />

        <StudioCameraRig
          viewId={cameraView}
          viewNonce={viewNonce}
          isSoftwareGl={isSoftwareGl}
        />
      </Canvas>

      <div
        className="absolute top-2 right-2 z-20 flex items-center gap-1 bg-slate-950/85 p-1 rounded-lg border border-white/15"
        role="group"
        aria-label="Ângulos de câmera do estúdio"
      >
        {CAMERA_VIEW_LABELS.map((v) => {
          const active = cameraView === v.id;
          return (
            <button
              key={v.id}
              type="button"
              data-testid={`studio-view-${v.id}`}
              onClick={() => {
                setCameraView(v.id);
                setViewNonce((n) => n + 1);
              }}
              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer transition-colors ${
                active
                  ? 'bg-[#E8A317] text-[#30204E]'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              {v.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
