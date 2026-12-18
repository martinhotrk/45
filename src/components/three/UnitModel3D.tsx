import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { disposeObject3D } from '../../three/disposeObject3D';
import {
  cloneParsedGlbScene,
  matchClipRole,
  parseGlbArrayBuffer,
} from '../../three/glbManager';
import { setOutlinesVisible } from '../../three/models/modelUtils';
import { applyProceduralAnimation } from '../../three/models/rigAnimations';
import { buildProceduralModel } from '../../three/proceduralModels';
import type {
  GlbCustomAsset,
  ModelArchetype,
  UnitAnimState,
} from '../../types/game';

export interface UnitModel3DProps {
  archetype: ModelArchetype;
  primaryColor: string;
  accentColor: string;
  animState?: UnitAnimState;
  animNonce?: number;
  forcedClipName?: string | null;
  forcedProgress?: number;
  unitSeed?: number;
  attackSpeed?: number;
  customGlb?: GlbCustomAsset;
  starLevel?: 1 | 2 | 3;
  formLevel?: number;
  scale?: number;
  hitFlash?: boolean;
  showOutlines?: boolean;
  showSpawnGizmo?: boolean;
  silhouetteMode?: boolean;
  shieldReserveRatio?: number;
  abilityTelegraph?: boolean;
  onSpawnPointUpdate?: (worldPos: [number, number, number]) => void;
}

const _worldScratch = new THREE.Vector3();
let _sharedSilhouetteMat: THREE.MeshBasicMaterial | null = null;
let _sharedFlashMat: THREE.MeshBasicMaterial | null = null;

function getSilhouetteMat(): THREE.MeshBasicMaterial {
  if (!_sharedSilhouetteMat) {
    _sharedSilhouetteMat = new THREE.MeshBasicMaterial({ color: '#232038' });
    _sharedSilhouetteMat.userData.sharedCached = true;
  }
  return _sharedSilhouetteMat;
}

function getHitFlashMat(): THREE.MeshBasicMaterial {
  if (!_sharedFlashMat) {
    _sharedFlashMat = new THREE.MeshBasicMaterial({ color: '#fff1f2' });
    _sharedFlashMat.userData.sharedCached = true;
  }
  return _sharedFlashMat;
}

function applyMaterialMode(
  root: THREE.Object3D,
  silhouetteMode: boolean,
  hitFlash: boolean,
): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || mesh.userData?.isToonOutline) return;
    if (!mesh.userData.baseMaterial) {
      mesh.userData.baseMaterial = mesh.material;
    }
    if (silhouetteMode) {
      mesh.material = getSilhouetteMat();
    } else if (hitFlash) {
      mesh.material = getHitFlashMat();
    } else if (mesh.userData.baseMaterial) {
      mesh.material = mesh.userData.baseMaterial;
    }
  });
}

function resolvePulseDuration(
  state: UnitAnimState,
  archetype: ModelArchetype,
): number {
  if (state === 'Evolve_Up') return 0.9;
  if (state === 'Attack_Special') {
    return archetype === 'forest_archer' ? 0.78 : 0.65;
  }
  if (state === 'Faint') return 0.55;
  return archetype === 'forest_archer' ? 0.64 : 0.42;
}

export const UnitModel3D: React.FC<UnitModel3DProps> = ({
  archetype,
  primaryColor,
  accentColor,
  animState = 'Idle',
  animNonce = 0,
  forcedClipName = null,
  forcedProgress,
  unitSeed = 0,
  attackSpeed = 1,
  customGlb,
  starLevel = 1,
  formLevel = 1,
  scale = 1,
  hitFlash = false,
  showOutlines = true,
  showSpawnGizmo = false,
  silhouetteMode = false,
  shieldReserveRatio,
  abilityTelegraph = false,
  onSpawnPointUpdate,
}) => {
  const { invalidate } = useThree();
  const rootGroupRef = useRef<THREE.Group>(null);
  const pulseRef = useRef(0);
  const hitRecoilRef = useRef(0);
  const clockRef = useRef(0);
  const lastSpawnSentRef = useRef<[number, number, number] | null>(null);
  const onSpawnPointUpdateRef = useRef(onSpawnPointUpdate);
  onSpawnPointUpdateRef.current = onSpawnPointUpdate;

  const [glbInstance, setGlbInstance] = useState<{
    scene: THREE.Group;
    mixer: THREE.AnimationMixer;
    clips: THREE.AnimationClip[];
    spawnPoint: THREE.Object3D | null;
  } | null>(null);
  const activeActionRef = useRef<THREE.AnimationAction | null>(null);

  const proceduralRig = useMemo(
    () => buildProceduralModel(archetype, primaryColor, accentColor, unitSeed, formLevel),
    [archetype, primaryColor, accentColor, unitSeed, formLevel],
  );

  useEffect(() => {
    return () => {
      disposeObject3D(proceduralRig.root, {
        disposeTextures: false,
        disposeGeometries: true,
      });
    };
  }, [proceduralRig]);

  useEffect(() => {
    if (!customGlb) {
      setGlbInstance(null);
      activeActionRef.current = null;
      return;
    }

    let cancelled = false;
    let localScene: THREE.Group | null = null;
    let localMixer: THREE.AnimationMixer | null = null;

    void parseGlbArrayBuffer(
      customGlb.buffer,
      customGlb.objectUrl,
      customGlb.characterId,
    )
      .then((parsed) => {
        if (cancelled) return;
        const cloned = cloneParsedGlbScene(parsed);
        localScene = cloned.scene;
        localMixer = new THREE.AnimationMixer(cloned.scene);
        setGlbInstance({
          scene: cloned.scene,
          mixer: localMixer,
          clips: parsed.animations,
          spawnPoint: cloned.spawnPoint,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setGlbInstance(null);
        }
      });

    return () => {
      cancelled = true;
      activeActionRef.current = null;
      if (localMixer) {
        localMixer.stopAllAction();
      }
      if (localScene) {
        disposeObject3D(localScene, {
          disposeTextures: false,
          disposeGeometries: false,
        });
      }
    };
  }, [customGlb]);

  // Play matching clip whenever GLB instance or animation state changes
  useEffect(() => {
    if (!glbInstance) return;
    const { mixer, clips } = glbInstance;
    if (clips.length === 0) return;

    const targetRole = animState === 'Walk' ? 'Walk' : animState;
    const clip =
      (forcedClipName
        ? clips.find((c) => c.name === forcedClipName)
        : undefined) ??
      clips.find((c) => matchClipRole(c.name) === targetRole) ??
      (targetRole === 'Walk'
        ? clips.find((c) => matchClipRole(c.name) === 'Run')
        : undefined) ??
      clips.find((c) => matchClipRole(c.name) === 'Idle') ??
      clips[0];

    if (!clip) return;
    const nextAction = mixer.clipAction(clip);
    const isOneShot =
      animState === 'Attack_Basic' ||
      animState === 'Attack_Special' ||
      animState === 'Evolve_Up' ||
      animState === 'Faint';

    nextAction.setLoop(
      isOneShot ? THREE.LoopOnce : THREE.LoopRepeat,
      isOneShot ? 1 : Infinity,
    );
    nextAction.clampWhenFinished = isOneShot;
    nextAction.reset();

    if (activeActionRef.current && activeActionRef.current !== nextAction) {
      activeActionRef.current.fadeOut(0.12);
    }
    nextAction.fadeIn(0.12).play();
    activeActionRef.current = nextAction;
    invalidate();
  }, [glbInstance, animState, animNonce, forcedClipName, invalidate]);

  useEffect(() => {
    pulseRef.current = 1;
    invalidate();
  }, [animNonce, animState, invalidate]);

  useEffect(() => {
    if (hitFlash) {
      hitRecoilRef.current = 1;
      invalidate();
    }
  }, [hitFlash, invalidate]);

  useLayoutEffect(() => {
    const activeRoot = glbInstance ? glbInstance.scene : proceduralRig.root;
    setOutlinesVisible(activeRoot, showOutlines && !silhouetteMode);
    applyMaterialMode(activeRoot, silhouetteMode, hitFlash);

    if (!glbInstance) {
      const staticPulse =
        forcedProgress !== undefined ? 1 - forcedProgress : pulseRef.current;
      applyProceduralAnimation(
        proceduralRig,
        animState,
        0.4,
        staticPulse,
        attackSpeed,
        starLevel,
        hitRecoilRef.current,
      );

      if (
        proceduralRig.archetype === 'enemy_escudeco' &&
        proceduralRig.accessory &&
        shieldReserveRatio !== undefined
      ) {
        if (shieldReserveRatio <= 0) {
          proceduralRig.accessory.visible = false;
        } else {
          proceduralRig.accessory.visible = true;
          const wear = 1 - Math.max(0, Math.min(1, shieldReserveRatio));
          const crackScale = abilityTelegraph ? 1.15 : 0.45 + wear * 0.7;
          proceduralRig.accessory.scale.setScalar(crackScale);
        }
      }
    }
    invalidate();
  }, [
    glbInstance,
    proceduralRig,
    animState,
    forcedProgress,
    attackSpeed,
    starLevel,
    hitFlash,
    showOutlines,
    silhouetteMode,
    shieldReserveRatio,
    abilityTelegraph,
    invalidate,
  ]);

  const notifySpawnPointIfMoved = (spawnObj: THREE.Object3D | null | undefined) => {
    const cb = onSpawnPointUpdateRef.current;
    if (!cb || !spawnObj) return;
    spawnObj.getWorldPosition(_worldScratch);
    const wx = Number(_worldScratch.x.toFixed(3));
    const wy = Number(_worldScratch.y.toFixed(3));
    const wz = Number(_worldScratch.z.toFixed(3));
    const prev = lastSpawnSentRef.current;
    if (
      !prev ||
      Math.abs(prev[0] - wx) > 0.015 ||
      Math.abs(prev[1] - wy) > 0.015 ||
      Math.abs(prev[2] - wz) > 0.015
    ) {
      lastSpawnSentRef.current = [wx, wy, wz];
      cb([wx, wy, wz]);
    }
  };

  useFrame((_, delta) => {
    const safeDelta = Math.min(0.05, delta);
    clockRef.current += safeDelta;

    if (pulseRef.current > 0) {
      pulseRef.current = Math.max(
        0,
        pulseRef.current - safeDelta / resolvePulseDuration(animState, archetype),
      );
    }
    if (hitRecoilRef.current > 0) {
      hitRecoilRef.current = Math.max(0, hitRecoilRef.current - safeDelta * 4.5);
    }

    if (glbInstance) {
      glbInstance.mixer.update(safeDelta);
      notifySpawnPointIfMoved(glbInstance.spawnPoint);
      return;
    }

    const pulse =
      forcedProgress !== undefined ? 1 - forcedProgress : pulseRef.current;
    applyProceduralAnimation(
      proceduralRig,
      animState,
      clockRef.current,
      pulse,
      attackSpeed,
      starLevel,
      hitRecoilRef.current,
    );

    if (
      proceduralRig.archetype === 'enemy_escudeco' &&
      proceduralRig.accessory &&
      shieldReserveRatio !== undefined
    ) {
      if (shieldReserveRatio <= 0) {
        proceduralRig.accessory.visible = false;
      } else {
        proceduralRig.accessory.visible = true;
        const wear = 1 - Math.max(0, Math.min(1, shieldReserveRatio));
        const crackScale = abilityTelegraph
          ? 1.15 + Math.sin(clockRef.current * 24) * 0.08
          : 0.45 + wear * 0.7;
        proceduralRig.accessory.scale.setScalar(crackScale);
      }
    } else if (abilityTelegraph) {
      if (
        proceduralRig.archetype === 'enemy_berranteiro' &&
        proceduralRig.weaponArm
      ) {
        proceduralRig.weaponArm.scale.setScalar(
          1 + Math.sin(clockRef.current * 42) * 0.09,
        );
      } else if (proceduralRig.archetype === 'enemy_quebra_selo') {
        if (proceduralRig.accessory) {
          proceduralRig.accessory.scale.setScalar(
            1.05 + Math.sin(clockRef.current * 28) * 0.16,
          );
        }
        if (proceduralRig.bulbOrBack) {
          proceduralRig.bulbOrBack.rotation.y += safeDelta * 4.2;
        }
      } else if (
        proceduralRig.archetype === 'enemy_rastreiro' &&
        proceduralRig.accessory
      ) {
        proceduralRig.accessory.scale.setScalar(
          1.15 + Math.sin(clockRef.current * 22) * 0.14,
        );
      }
    }

    notifySpawnPointIfMoved(proceduralRig.spawnPoint);
  });

  const starScale = starLevel === 3 ? 1.14 : starLevel === 2 ? 1.07 : 1;
  const activeSpawnLocal = useMemo<[number, number, number]>(() => {
    const sp = glbInstance?.spawnPoint ?? proceduralRig.spawnPoint;
    return [sp.position.x, sp.position.y, sp.position.z];
  }, [glbInstance, proceduralRig]);

  return (
    <group ref={rootGroupRef} scale={scale * starScale}>
      {glbInstance ? (
        <primitive object={glbInstance.scene} />
      ) : (
        <primitive object={proceduralRig.root} />
      )}

      {showSpawnGizmo && (
        <mesh position={activeSpawnLocal}>
          <sphereGeometry args={[0.06, 10, 8]} />
          <meshBasicMaterial color="#22d3ee" />
        </mesh>
      )}
    </group>
  );
};
