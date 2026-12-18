import { useSyncExternalStore } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getCharacterDef } from '../game/rules';
import type { GlbCustomAsset, ModelArchetype } from '../types/game';
import { disposeObject3D } from './disposeObject3D';
import {
  cloneParsedGlbScene,
  matchClipRole,
  parseGlbArrayBuffer,
} from './glbManager';
import { applyProceduralAnimation } from './models/rigAnimations';
import { buildProceduralModel } from './proceduralModels';

export const SIX_BATCH_CREATURE_IDS: ReadonlySet<string> = new Set([
  'cipoalho',
  'lamparim',
  'conchelo',
  'zunzal',
  'bumbatu',
  'birutim',
]);

export const SECOND_BATCH_CREATURE_IDS: ReadonlySet<string> = new Set([
  'dobrim',
  'pactario',
  'lunalito',
]);

export const THIRD_BATCH_CREATURE_IDS: ReadonlySet<string> = new Set([
  'nevoar',
  'cofrelo',
]);

export const FOURTH_BATCH_CREATURE_IDS: ReadonlySet<string> = new Set([
  'potira',
]);

export const FIFTH_BATCH_CREATURE_IDS: ReadonlySet<string> = new Set([
  'melirio',
  'marulhinho',
  'alquimista',
  'penumbrim',
]);

export const MODEL_THUMBNAIL_CREATURE_IDS: ReadonlySet<string> = new Set([
  ...SIX_BATCH_CREATURE_IDS,
  ...SECOND_BATCH_CREATURE_IDS,
  ...THIRD_BATCH_CREATURE_IDS,
  ...FOURTH_BATCH_CREATURE_IDS,
  ...FIFTH_BATCH_CREATURE_IDS,
]);

export const ENEMY_ORTHO_THUMBNAIL_IDS: ReadonlySet<string> = new Set([
  'tiquim-cap',
  'assovio-cap',
  'lajota-cap',
]);

interface EnemyPreviewSpec {
  archetype: ModelArchetype;
  primaryColor: string;
  accentColor: string;
}

export const ENEMY_PREVIEW_MAP: Readonly<Record<string, EnemyPreviewSpec>> = {
  bordao: { archetype: 'enemy_boss', primaryColor: '#16a34a', accentColor: '#14532d' },
  sussurio: { archetype: 'enemy_healer', primaryColor: '#10b981', accentColor: '#065f46' },
  cascalho: { archetype: 'enemy_splitter', primaryColor: '#d97706', accentColor: '#78350f' },
  'cascalho-frag': { archetype: 'enemy_fragment', primaryColor: '#f59e0b', accentColor: '#92400e' },
  berranteiro: { archetype: 'enemy_berranteiro', primaryColor: '#4a306d', accentColor: '#d9a441' },
  escudeco: { archetype: 'enemy_escudeco', primaryColor: '#55606e', accentColor: '#f5b935' },
  desatador: { archetype: 'enemy_desatador', primaryColor: '#6b7d72', accentColor: '#9f95c4' },
  quebra_selo: { archetype: 'enemy_quebra_selo', primaryColor: '#5c4b82', accentColor: '#f5b935' },
  rastreiro: { archetype: 'enemy_rastreiro', primaryColor: '#3f6e4e', accentColor: '#d9a441' },
};

const THUMB_SIZE = 192;
const THUMB_FOV_DEG = 30;
const THUMB_AZIMUTH_RAD = 0.34;
const THUMB_ELEVATION_RAD = 0.14;
const THUMB_PADDING = 1.12;

export function shouldUse3DModelThumbnail(
  characterId: string | undefined,
  hasCustomGlb: boolean,
): boolean {
  if (!characterId) return false;
  return (
    MODEL_THUMBNAIL_CREATURE_IDS.has(characterId) ||
    ENEMY_ORTHO_THUMBNAIL_IDS.has(characterId) ||
    Boolean(ENEMY_PREVIEW_MAP[characterId]) ||
    hasCustomGlb
  );
}

export function getThumbnailCacheKey(
  characterId: string,
  customGlb?: Pick<GlbCustomAsset, 'fileName' | 'objectUrl'>,
  formLevel = 1,
): string {
  if (customGlb) {
    return `${characterId}:glb:${customGlb.fileName}:${customGlb.objectUrl}`;
  }
  return formLevel > 1
    ? `${characterId}:procedural:v6:f${formLevel}`
    : `${characterId}:procedural:v6`;
}

interface ThumbnailQueueTask {
  cacheKey: string;
  characterId: string;
  formLevel: number;
  forceProcedural: boolean;
}

let activeCustomGlbs: Record<string, GlbCustomAsset> = {};
let activeFormLevels: Record<string, number> = {};
const thumbnailCache = new Map<string, string>();
const inFlightKeys = new Set<string>();
const pendingQueue: ThumbnailQueueTask[] = [];
const pendingQueuedSet = new Set<string>();
let queueScheduled = false;
const listeners = new Set<() => void>();

interface SharedRendererRig {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  envTexture: THREE.Texture | null;
}

let sharedRig: SharedRendererRig | null = null;
let webglUnavailable = false;

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSharedRendererRig(): SharedRendererRig | null {
  if (webglUnavailable || typeof document === 'undefined') {
    return null;
  }
  if (sharedRig) return sharedRig;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = THUMB_SIZE;
    canvas.height = THUMB_SIZE;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(THUMB_SIZE, THUMB_SIZE, false);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    let envTexture: THREE.Texture | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      envTexture = pmrem.fromScene(room, 0.04).texture;
      scene.environment = envTexture;
      room.dispose();
      pmrem.dispose();
    } catch {
      envTexture = null;
    }

    const hemi = new THREE.HemisphereLight('#f0f9ff', '#3b2d54', 0.96);
    const keyLight = new THREE.DirectionalLight('#fff7e0', 1.85);
    keyLight.position.set(5, 8, 7);
    const fillLight = new THREE.DirectionalLight('#bae6fd', 0.65);
    fillLight.position.set(-6, 4, -5);
    scene.add(hemi, keyLight, fillLight);

    const camera = new THREE.PerspectiveCamera(THUMB_FOV_DEG, 1, 0.05, 50);

    sharedRig = { renderer, scene, camera, envTexture };
    return sharedRig;
  } catch {
    webglUnavailable = true;
    return null;
  }
}

function isObjectBranchVisible(obj: THREE.Object3D): boolean {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (!curr.visible) return false;
    curr = curr.parent;
  }
  return true;
}

function computeVisibleBounds(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const tempBox = new THREE.Box3();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    if (!isObjectBranchVisible(mesh)) return;
    if (!mesh.geometry.boundingBox) {
      mesh.geometry.computeBoundingBox();
    }
    if (!mesh.geometry.boundingBox) return;
    tempBox.copy(mesh.geometry.boundingBox);
    tempBox.applyMatrix4(mesh.matrixWorld);
    box.union(tempBox);
  });

  if (box.isEmpty()) {
    box.set(new THREE.Vector3(-0.3, 0, -0.3), new THREE.Vector3(0.3, 0.9, 0.3));
  }
  return box;
}

function frameAndRenderModel(
  rig: SharedRendererRig,
  modelRoot: THREE.Object3D,
): string | null {
  const { renderer, scene, camera } = rig;
  scene.add(modelRoot);

  try {
    const box = computeVisibleBounds(modelRoot);
    const center = box.getCenter(new THREE.Vector3());
    const min = box.min;
    const max = box.max;

    const cosEl = Math.cos(THUMB_ELEVATION_RAD);
    const dir = new THREE.Vector3(
      Math.sin(THUMB_AZIMUTH_RAD) * cosEl,
      Math.sin(THUMB_ELEVATION_RAD),
      Math.cos(THUMB_AZIMUTH_RAD) * cosEl,
    ).normalize();

    const worldUp = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(worldUp, dir).normalize();
    const camUp = new THREE.Vector3().crossVectors(dir, right).normalize();

    let maxX = 0.01;
    let maxY = 0.01;
    let maxZ = 0.01;
    const corner = new THREE.Vector3();

    for (let ix = 0; ix < 2; ix++) {
      for (let iy = 0; iy < 2; iy++) {
        for (let iz = 0; iz < 2; iz++) {
          corner.set(
            ix === 0 ? min.x : max.x,
            iy === 0 ? min.y : max.y,
            iz === 0 ? min.z : max.z,
          );
          corner.sub(center);
          maxX = Math.max(maxX, Math.abs(corner.dot(right)));
          maxY = Math.max(maxY, Math.abs(corner.dot(camUp)));
          maxZ = Math.max(maxZ, Math.abs(corner.dot(dir)));
        }
      }
    }

    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(THUMB_FOV_DEG * 0.5));
    const halfExtent = Math.max(maxX, maxY, 0.22);
    const distance = (halfExtent * THUMB_PADDING) / tanHalfFov + maxZ;

    camera.position.copy(center).addScaledVector(dir, distance);
    camera.lookAt(center);
    camera.updateProjectionMatrix();

    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/png');
  } catch {
    return null;
  } finally {
    scene.remove(modelRoot);
  }
}

async function generateThumbnailTask(task: ThumbnailQueueTask): Promise<void> {
  const { cacheKey, characterId, formLevel, forceProcedural } = task;
  if (thumbnailCache.has(cacheKey) || inFlightKeys.has(cacheKey)) {
    return;
  }

  const rig = getSharedRendererRig();
  if (!rig) return;

  const customGlb = forceProcedural ? undefined : activeCustomGlbs[characterId];
  inFlightKeys.add(cacheKey);
  try {
    let modelRoot: THREE.Object3D | null = null;
    if (customGlb) {
      const parsed = await parseGlbArrayBuffer(
        customGlb.buffer,
        customGlb.objectUrl,
        characterId,
      );
      const cloned = cloneParsedGlbScene(parsed);
      const idleClip = parsed.animations.find(
        (clip) => matchClipRole(clip.name) === 'Idle',
      );
      if (idleClip) {
        const mixer = new THREE.AnimationMixer(cloned.scene);
        const action = mixer.clipAction(idleClip);
        action.play();
        mixer.update(0.15);
        mixer.stopAllAction();
      }
      modelRoot = cloned.scene;
    } else {
      const enemySpec = ENEMY_PREVIEW_MAP[characterId];
      const procRig = enemySpec
        ? buildProceduralModel(
            enemySpec.archetype,
            enemySpec.primaryColor,
            enemySpec.accentColor,
            0,
            1,
          )
        : (() => {
            const def = getCharacterDef(characterId);
            return buildProceduralModel(
              def.archetype,
              def.primaryColor,
              def.accentColor,
              0,
              formLevel,
            );
          })();
      applyProceduralAnimation(procRig, 'Idle', 0.15, 0, 1, 1, 0);
      modelRoot = procRig.root;
    }

    if (!modelRoot) return;
    const dataUrl = frameAndRenderModel(rig, modelRoot);
    disposeObject3D(modelRoot, {
      disposeGeometries: false,
      disposeTextures: false,
    });

    if (dataUrl) {
      thumbnailCache.set(cacheKey, dataUrl);
      notifyListeners();
    }
  } catch {
    // Fallback para SVG inline já tratado pelo componente CreatureImage
  } finally {
    inFlightKeys.delete(cacheKey);
  }
}

function scheduleQueueDrain(): void {
  if (queueScheduled || typeof window === 'undefined') return;
  queueScheduled = true;

  const step = async () => {
    const nextTask = pendingQueue.shift();
    if (!nextTask) {
      queueScheduled = false;
      return;
    }
    pendingQueuedSet.delete(nextTask.cacheKey);
    await generateThumbnailTask(nextTask);

    if (pendingQueue.length > 0) {
      window.setTimeout(() => {
        void step();
      }, 0);
    } else {
      queueScheduled = false;
    }
  };

  window.setTimeout(() => {
    void step();
  }, 0);
}

function enqueueThumbnailTask(
  characterId: string,
  formLevel: number,
  forceProcedural: boolean,
): void {
  if (typeof window === 'undefined' || webglUnavailable) return;
  const customGlb = forceProcedural ? undefined : activeCustomGlbs[characterId];
  if (!shouldUse3DModelThumbnail(characterId, Boolean(customGlb))) return;

  const cacheKey = getThumbnailCacheKey(characterId, customGlb, formLevel);
  if (thumbnailCache.has(cacheKey) || inFlightKeys.has(cacheKey)) return;
  if (pendingQueuedSet.has(cacheKey)) return;

  pendingQueuedSet.add(cacheKey);
  pendingQueue.push({ cacheKey, characterId, formLevel, forceProcedural });
  scheduleQueueDrain();
}

function enqueueThumbnail(characterId: string): void {
  const formLevel = activeFormLevels[characterId] ?? 1;
  enqueueThumbnailTask(characterId, formLevel, false);
}

export function syncCustomGlbsForThumbnails(
  customGlbs: Record<string, GlbCustomAsset>,
): void {
  activeCustomGlbs = customGlbs;
  for (const id of MODEL_THUMBNAIL_CREATURE_IDS) {
    enqueueThumbnail(id);
  }
  for (const id of ENEMY_ORTHO_THUMBNAIL_IDS) {
    enqueueThumbnail(id);
  }
  for (const id of Object.keys(customGlbs)) {
    enqueueThumbnail(id);
  }
  notifyListeners();
}

export function syncActiveFormsForThumbnails(
  activeForms: Record<string, number>,
): void {
  activeFormLevels = activeForms;
  for (const id of Object.keys(activeForms)) {
    enqueueThumbnail(id);
  }
  notifyListeners();
}

function getSnapshotForCharacter(characterId?: string): string | null {
  if (!characterId) return null;
  const customGlb = activeCustomGlbs[characterId];
  const formLevel = activeFormLevels[characterId] ?? 1;
  if (!shouldUse3DModelThumbnail(characterId, Boolean(customGlb))) {
    return null;
  }
  const cacheKey = getThumbnailCacheKey(characterId, customGlb, formLevel);
  const hit = thumbnailCache.get(cacheKey);
  if (hit) return hit;

  enqueueThumbnail(characterId);
  return null;
}

function getSnapshotForForm(
  characterId?: string,
  formLevel = 1,
): string | null {
  if (!characterId) return null;
  if (!shouldUse3DModelThumbnail(characterId, false)) {
    return null;
  }
  const cacheKey = getThumbnailCacheKey(characterId, undefined, formLevel);
  const hit = thumbnailCache.get(cacheKey);
  if (hit) return hit;

  enqueueThumbnailTask(characterId, formLevel, true);
  return null;
}

export function useCreatureThumbnail(characterId?: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => getSnapshotForCharacter(characterId),
    () => null,
  );
}

export function useCreatureFormPreview(
  characterId?: string,
  formLevel = 1,
): string | null {
  return useSyncExternalStore(
    subscribe,
    () => getSnapshotForForm(characterId, formLevel),
    () => null,
  );
}
