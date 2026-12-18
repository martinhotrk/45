import React, { useEffect, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CHARACTER_ROSTER } from '../../game/data/characters';
import { getProceduralTriangleCount } from '../../three/proceduralModels';
import type { ModelArchetype, UnitAnimState } from '../../types/game';
import { SceneEnvironment } from './SceneEnvironment';
import { UnitModel3D } from './UnitModel3D';

export type VisualAuditTab =
  | 'silhouettes'
  | 'toon'
  | 'batch0'
  | 'batch1'
  | 'batch2'
  | 'batch3'
  | 'batch4'
  | 'batch5';

export interface AuditCreatureEntry {
  id: string;
  name: string;
  archetype: ModelArchetype;
  primaryColor: string;
  accentColor: string;
  triangleCount: number;
}

export const AUDIT_ANIM_STATES: readonly {
  state: UnitAnimState;
  label: string;
  forcedProgress: number;
}[] = [
  { state: 'Idle', label: 'Idle', forcedProgress: 0.25 },
  { state: 'Walk', label: 'Walk', forcedProgress: 0.35 },
  { state: 'Attack_Basic', label: 'Attack_Basic', forcedProgress: 0.44 },
  { state: 'Attack_Special', label: 'Attack_Special', forcedProgress: 0.52 },
  { state: 'Evolve_Up', label: 'Evolve_Up', forcedProgress: 0.48 },
  { state: 'Faint', label: 'Faint', forcedProgress: 0.55 },
];

export function getAuditCreatures(): AuditCreatureEntry[] {
  const base = CHARACTER_ROSTER.map((c) => ({
    id: c.id,
    name: c.name,
    archetype: c.archetype,
    primaryColor: c.primaryColor,
    accentColor: c.accentColor,
    triangleCount: getProceduralTriangleCount(
      c.archetype,
      c.primaryColor,
      c.accentColor,
    ),
  }));
  base.push({
    id: 'bordao',
    name: 'Bordão (Chefe)',
    archetype: 'enemy_boss',
    primaryColor: '#16a34a',
    accentColor: '#14532d',
    triangleCount: getProceduralTriangleCount(
      'enemy_boss',
      '#16a34a',
      '#14532d',
    ),
  });
  base.push({
    id: 'sussurio',
    name: 'Sussúrio (Inimigo)',
    archetype: 'enemy_healer',
    primaryColor: '#10b981',
    accentColor: '#065f46',
    triangleCount: getProceduralTriangleCount(
      'enemy_healer',
      '#10b981',
      '#065f46',
    ),
  });
  base.push({
    id: 'cascalho',
    name: 'Cascalho (Inimigo)',
    archetype: 'enemy_splitter',
    primaryColor: '#b45309',
    accentColor: '#78350f',
    triangleCount: getProceduralTriangleCount(
      'enemy_splitter',
      '#b45309',
      '#78350f',
    ),
  });
  base.push({
    id: 'cascalho-frag',
    name: 'Estilhaço (Frag.)',
    archetype: 'enemy_fragment',
    primaryColor: '#d97706',
    accentColor: '#92400e',
    triangleCount: getProceduralTriangleCount(
      'enemy_fragment',
      '#d97706',
      '#92400e',
    ),
  });
  const newEnemies: Array<{
    id: string;
    name: string;
    archetype: ModelArchetype;
    primaryColor: string;
    accentColor: string;
  }> = [
    {
      id: 'berranteiro',
      name: 'Berranteiro (Inimigo)',
      archetype: 'enemy_berranteiro',
      primaryColor: '#4a3272',
      accentColor: '#6b4428',
    },
    {
      id: 'escudeco',
      name: 'Escudeco (Inimigo)',
      archetype: 'enemy_escudeco',
      primaryColor: '#7a8694',
      accentColor: '#55606e',
    },
    {
      id: 'desatador',
      name: 'Desatador (Inimigo)',
      archetype: 'enemy_desatador',
      primaryColor: '#6b7d72',
      accentColor: '#9f95c4',
    },
    {
      id: 'quebra_selo',
      name: 'Quebra-selo (Inimigo)',
      archetype: 'enemy_quebra_selo',
      primaryColor: '#5e498a',
      accentColor: '#362859',
    },
    {
      id: 'rastreiro',
      name: 'Rastreiro (Inimigo)',
      archetype: 'enemy_rastreiro',
      primaryColor: '#3c2c66',
      accentColor: '#467354',
    },
  ];
  for (const ne of newEnemies) {
    base.push({
      ...ne,
      triangleCount: getProceduralTriangleCount(
        ne.archetype,
        ne.primaryColor,
        ne.accentColor,
      ),
    });
  }
  return base;
}

const CameraController: React.FC<{ tab: VisualAuditTab }> = ({ tab }) => {
  const { camera, size, invalidate } = useThree();

  useEffect(() => {
    const ortho = camera as THREE.OrthographicCamera;
    if (tab === 'silhouettes') {
      ortho.position.set(0, 14, 0);
      ortho.up.set(0, 0, -1);
      ortho.lookAt(0, 0, 0);
      ortho.zoom = Math.min(size.width / 13.6, size.height / 9.8);
    } else if (tab === 'toon') {
      ortho.position.set(0, 5.2, 13.5);
      ortho.up.set(0, 1, 0);
      ortho.lookAt(0, 0.1, 0);
      ortho.zoom = Math.min(size.width / 13.6, size.height / 9.6);
    } else {
      ortho.position.set(0, 4.2, 14.0);
      ortho.up.set(0, 1, 0);
      ortho.lookAt(0, 0.15, 0);
      ortho.zoom = Math.min(size.width / 12.8, size.height / 8.8);
    }
    ortho.near = 0.1;
    ortho.far = 45;
    ortho.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, size.height, tab, invalidate]);

  return null;
};

interface VisualAuditStageProps {
  tab: VisualAuditTab;
  isSoftwareGl: boolean;
}

export const VisualAuditStage: React.FC<VisualAuditStageProps> = ({
  tab,
  isSoftwareGl,
}) => {
  const creatures = useMemo(() => getAuditCreatures(), []);

  const batchCreatures = useMemo(() => {
    if (tab === 'batch0') return creatures.slice(0, 4);
    if (tab === 'batch1') return creatures.slice(4, 8);
    if (tab === 'batch2') return creatures.slice(8, 12);
    if (tab === 'batch3') return creatures.slice(12, 16);
    if (tab === 'batch4') return creatures.slice(16, 20);
    if (tab === 'batch5') return creatures.slice(20, 24);
    return [];
  }, [creatures, tab]);

  const isSilhouettes = tab === 'silhouettes';
  const isGridOverview = tab === 'silhouettes' || tab === 'toon';

  return (
    <div
      className="relative w-full h-full bg-[#FAF2E3] rounded-xl overflow-hidden border-[2px] border-[#232038]"
      data-testid={`visual-audit-canvas-${tab}`}
    >
      <Canvas
        orthographic
        shadows={false}
        dpr={isSoftwareGl ? 1 : [1, 1.5]}
        frameloop="demand"
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#FAF2E3']} />
        <SceneEnvironment
          isSoftwareGl={isSoftwareGl}
          isAnimating={false}
          variant="meadow"
        />
        <color attach="background" args={['#FAF2E3']} />
        <fog attach="fog" args={['#FAF2E3', 60, 120]} />
        <CameraController tab={tab} />

        {isGridOverview &&
          creatures.map((c, idx) => {
            const cols = 6;
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const totalRows = Math.ceil(creatures.length / cols);
            const x = (col - (cols - 1) / 2) * 2.15;
            const y = isSilhouettes ? 0 : ((totalRows - 1) / 2 - row) * 1.95;
            const z = isSilhouettes ? (row - (totalRows - 1) / 2) * 2.05 : 0;

            return (
              <group key={c.id} position={[x, y, z]}>
                {!isSilhouettes && (
                  <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <circleGeometry args={[0.72, 20]} />
                    <meshBasicMaterial color="#E6D8B8" />
                  </mesh>
                )}
                <group rotation={[0, isSilhouettes ? 0 : 0.45, 0]}>
                  <UnitModel3D
                    archetype={c.archetype}
                    primaryColor={c.primaryColor}
                    accentColor={c.accentColor}
                    animState="Idle"
                    forcedProgress={0.22}
                    unitSeed={0}
                    silhouetteMode={isSilhouettes}
                    scale={isSilhouettes ? 0.65 : 0.82}
                  />
                </group>
              </group>
            );
          })}

        {!isGridOverview &&
          batchCreatures.map((c, r) =>
            AUDIT_ANIM_STATES.map((st, col) => {
              const x = (col - 2.5) * 2.0;
              const y = (1.5 - r) * 2.02;
              return (
                <group key={`${c.id}-${st.state}`} position={[x, y, 0]}>
                  <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <circleGeometry args={[0.64, 18]} />
                    <meshBasicMaterial color="#E6D8B8" />
                  </mesh>
                  <group rotation={[0, 0.46, 0]}>
                    <UnitModel3D
                      archetype={c.archetype}
                      primaryColor={c.primaryColor}
                      accentColor={c.accentColor}
                      animState={st.state}
                      forcedProgress={st.forcedProgress}
                      unitSeed={0}
                      scale={0.84}
                    />
                  </group>
                </group>
              );
            }),
          )}
      </Canvas>
    </div>
  );
};
