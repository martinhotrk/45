import * as THREE from 'three';
if (typeof self === 'undefined') {
  (globalThis as unknown as { self: unknown }).self = globalThis;
}
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import type { AnimationClipName, GlbCustomAsset } from '../types/game';
import { getCreatureScaleMultiplier } from '../game/creatureScaleMap';

export { generateSampleCreatureGlb } from './sampleCreatureGlb';

const EXPECTED_CLIPS: AnimationClipName[] = [
  'Idle',
  'Walk',
  'Run',
  'Attack_Basic',
  'Attack_Special',
  'Evolve_Up',
  'Faint',
];

export interface ParsedGlbResult {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
  spawnPointLocal: [number, number, number];
  hasSpawnPoint: boolean;
  normalizedScale: number;
  detectedClips: GlbCustomAsset['detectedClips'];
}

const parsedCache = new Map<string, ParsedGlbResult>();

export function normalizeGlbScene(
  rawScene: THREE.Group,
  characterId?: string,
): {
  wrapper: THREE.Group;
  spawnPoint: THREE.Object3D;
  hasSpawnPoint: boolean;
  normalizedScale: number;
} {
  const needsPlusXToPlusZYaw = Boolean(
    rawScene.getObjectByName('Conchelo_Rig') ||
      rawScene.getObjectByName('Lamparim_Rig') ||
      rawScene.getObjectByName('Zunzal_Rig') ||
      rawScene.getObjectByName('Bumbatu_Rig') ||
      rawScene.getObjectByName('Birutim_Rig'),
  );
  if (needsPlusXToPlusZYaw) {
    rawScene.rotation.y = -Math.PI / 2;
  }

  rawScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rawScene);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const baseTargetHeight = 1.08;
  const scaleMultiplier = getCreatureScaleMultiplier(characterId);
  const targetHeight = baseTargetHeight * scaleMultiplier;
  const scaleFactor = targetHeight / maxDim;

  const wrapper = new THREE.Group();
  wrapper.name = 'NormalizedGlbRoot';

  rawScene.scale.multiplyScalar(scaleFactor);
  rawScene.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(rawScene);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  rawScene.position.x -= scaledCenter.x;
  rawScene.position.z -= scaledCenter.z;
  rawScene.position.y -= scaledBox.min.y;

  rawScene.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.visible = true;
      child.frustumCulled = false;
    }
  });

  wrapper.add(rawScene);
  wrapper.updateMatrixWorld(true);

  let foundSpawn: THREE.Object3D | undefined;
  rawScene.traverse((obj) => {
    if (foundSpawn) return;
    if (obj.name === 'SpawnPoint') {
      foundSpawn = obj;
    }
  });
  if (!foundSpawn) {
    rawScene.traverse((obj) => {
      if (foundSpawn) return;
      if (obj.name.toLowerCase() === 'spawnpoint') {
        foundSpawn = obj;
      }
    });
  }

  let hasSpawnPoint = false;
  let spawnPoint: THREE.Object3D;

  if (foundSpawn) {
    hasSpawnPoint = true;
    spawnPoint = foundSpawn;
  } else {
    const finalBox = new THREE.Box3().setFromObject(wrapper);
    const finalSize = new THREE.Vector3();
    finalBox.getSize(finalSize);
    spawnPoint = new THREE.Object3D();
    spawnPoint.name = 'SpawnPoint_Fallback';
    spawnPoint.position.set(0, finalSize.y * 0.58, finalSize.z * 0.45);
    wrapper.add(spawnPoint);
  }

  return {
    wrapper,
    spawnPoint,
    hasSpawnPoint,
    normalizedScale: Number(scaleFactor.toFixed(3)),
  };
}

function smartCloneScene(root: THREE.Group): THREE.Group {
  let hasSkinned = false;
  root.traverse((obj) => {
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
      hasSkinned = true;
    }
  });
  if (hasSkinned) {
    return cloneSkinned(root) as THREE.Group;
  }
  return root.clone(true);
}

const CLIP_ALIASES: Record<string, AnimationClipName> = {
  idle: 'Idle',
  walk: 'Walk',
  run: 'Run',
  attack_basic: 'Attack_Basic',
  attack: 'Attack_Basic',
  attack_special: 'Attack_Special',
  'attack double': 'Attack_Special',
  attack_double: 'Attack_Special',
  evolve_up: 'Evolve_Up',
  jump: 'Evolve_Up',
  faint: 'Faint',
  death: 'Faint',
  die: 'Faint',
};

export function matchClipRole(name: string): AnimationClipName | null {
  for (const exact of EXPECTED_CLIPS) {
    if (name === exact) return exact;
  }
  const stripped = name.includes('|') ? name.split('|').pop() ?? name : name;
  const lower = stripped.trim().toLowerCase();
  for (const exact of EXPECTED_CLIPS) {
    if (lower === exact.toLowerCase()) return exact;
  }
  return CLIP_ALIASES[lower] ?? null;
}

interface SpecGlossExtension {
  diffuseFactor?: number[];
  diffuseTexture?: { index: number };
  glossinessFactor?: number;
}

async function applySpecularGlossinessFallback(gltf: {
  scene: THREE.Group;
  parser?: {
    associations?: Map<object, { materials?: number }>;
    json?: {
      materials?: {
        extensions?: {
          KHR_materials_pbrSpecularGlossiness?: SpecGlossExtension;
        };
      }[];
    };
    getDependency?: (type: string, index: number) => Promise<THREE.Texture>;
  };
}): Promise<void> {
  const associations = gltf.parser?.associations;
  const rawMaterials = gltf.parser?.json?.materials;
  const getDependency = gltf.parser?.getDependency?.bind(gltf.parser);
  if (!associations || !rawMaterials) return;

  const processed = new Set<THREE.Material>();
  const pending: Promise<void>[] = [];

  gltf.scene.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const mats = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];

    for (const mat of mats) {
      if (
        !mat ||
        processed.has(mat) ||
        !(mat instanceof THREE.MeshStandardMaterial) ||
        mat.map
      ) {
        continue;
      }
      processed.add(mat);

      const assoc: { materials?: number } | undefined = associations.get(mat);
      const matIdx: number | undefined = assoc?.materials;
      if (typeof matIdx !== 'number') continue;

      const specGloss =
        rawMaterials[matIdx]?.extensions?.KHR_materials_pbrSpecularGlossiness;
      if (!specGloss) continue;

      if (Array.isArray(specGloss.diffuseFactor) && specGloss.diffuseFactor.length >= 3) {
        mat.color.setRGB(
          specGloss.diffuseFactor[0],
          specGloss.diffuseFactor[1],
          specGloss.diffuseFactor[2],
          THREE.SRGBColorSpace,
        );
      }
      if (typeof specGloss.glossinessFactor === 'number') {
        mat.roughness = Math.max(0.15, Math.min(1, 1 - specGloss.glossinessFactor));
      }
      mat.metalness = 0.05;

      const texIdx = specGloss.diffuseTexture?.index;
      if (typeof texIdx === 'number' && getDependency) {
        pending.push(
          getDependency('texture', texIdx)
            .then((tex) => {
              if (!tex) return;
              tex.colorSpace = THREE.SRGBColorSpace;
              mat.map = tex;
              mat.needsUpdate = true;
            })
            .catch(() => {
              // Ignora falha de decodificação de textura fora do browser (ex.: testes Node)
            }),
        );
      }
    }
  });

  if (pending.length > 0) {
    await Promise.all(pending);
  }
}

export function resolveStandaloneGlbAssetUrl(
  url: string,
  hasBrowserWindow = typeof window !== 'undefined',
): string {
  const match = url.match(/(?:^|\/)Textures\/(colormap|variation-a)\.png(?:\?.*)?$/i);
  if (match && !url.includes('/kit/')) {
    if (hasBrowserWindow) {
      return `/kit/glb/Textures/${match[1].toLowerCase()}.png`;
    }
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  }
  return url;
}

export async function parseGlbArrayBuffer(
  buffer: ArrayBuffer,
  cacheKey?: string,
  characterId?: string,
): Promise<ParsedGlbResult> {
  if (cacheKey && parsedCache.has(cacheKey)) {
    const cached = parsedCache.get(cacheKey)!;
    const cloned = smartCloneScene(cached.scene);
    return {
      ...cached,
      scene: cloned,
    };
  }

  const glbLoadingManager = new THREE.LoadingManager();
  glbLoadingManager.setURLModifier((url) => resolveStandaloneGlbAssetUrl(url));

  const loader = new GLTFLoader(glbLoadingManager);
  const dracoLoader = new DRACOLoader();
  if (typeof window !== 'undefined') {
    dracoLoader.setDecoderPath('/draco/');
  } else {
    dracoLoader.setDecoderPath(`file://${process.cwd()}/public/draco/`);
  }
  loader.setDRACOLoader(dracoLoader);
  const gltf = await new Promise<{
    scene: THREE.Group;
    animations: THREE.AnimationClip[];
    parser?: unknown;
  }>((resolve, reject) => {
    loader.parse(
      buffer,
      '',
      (res) =>
        resolve({
          scene: res.scene,
          animations: res.animations,
          parser: res.parser,
        }),
      (err) => reject(err),
    );
  });

  await applySpecularGlossinessFallback(
    gltf as Parameters<typeof applySpecularGlossinessFallback>[0],
  );

  const { wrapper, spawnPoint, hasSpawnPoint, normalizedScale } =
    normalizeGlbScene(gltf.scene, characterId);

  wrapper.updateMatrixWorld(true);
  const worldPos = new THREE.Vector3();
  spawnPoint.getWorldPosition(worldPos);

  const detectedClips = gltf.animations.map((clip) => ({
    name: clip.name,
    duration: Number(clip.duration.toFixed(2)),
    mappedRole: matchClipRole(clip.name),
  }));

  const result: ParsedGlbResult = {
    scene: wrapper,
    animations: gltf.animations,
    spawnPointLocal: [
      Number(worldPos.x.toFixed(2)),
      Number(worldPos.y.toFixed(2)),
      Number(worldPos.z.toFixed(2)),
    ],
    hasSpawnPoint,
    normalizedScale,
    detectedClips,
  };

  if (cacheKey) {
    parsedCache.set(cacheKey, {
      ...result,
      scene: smartCloneScene(wrapper),
    });
  }

  return result;
}

export function cloneParsedGlbScene(
  result: ParsedGlbResult,
): { scene: THREE.Group; spawnPoint: THREE.Object3D | null } {
  const scene = smartCloneScene(result.scene);
  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.visible = true;
      obj.frustumCulled = false;
    }
  });
  let spawnPoint: THREE.Object3D | null = null;
  scene.traverse((obj) => {
    if (
      !spawnPoint &&
      (obj.name === 'SpawnPoint' ||
        obj.name === 'SpawnPoint_Fallback' ||
        obj.name.toLowerCase() === 'spawnpoint')
    ) {
      spawnPoint = obj;
    }
  });
  return { scene, spawnPoint };
}
