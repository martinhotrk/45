import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { disposeObject3D } from './disposeObject3D';

const KIT_V1_BASE = '/kit/glb';
const KIT_V2_BASE = '/kit/v2';
const KIT_KENNEY_BASE = '/kit/kenney';
const KIT_BRAZIL_BASE = '/kit/brazil';
const IDENTITY_MATRIX = new THREE.Matrix4();

const rawGeometryCache = new Map<string, Promise<THREE.BufferGeometry>>();

interface MaterialSlot {
  material: THREE.MeshStandardMaterial | null;
  texture: THREE.Texture | null;
  ready: Promise<THREE.MeshStandardMaterial> | null;
  refCount: number;
  loadId: number;
}

const materialSlots = new Map<string, MaterialSlot>();

interface ParsedModelSpec {
  cacheKey: string;
  namespace: string;
  modelUrl: string;
  textureUrl: string;
  normalizeProp: boolean;
  bakeVertexColors: boolean;
}

export function parseKitModelSpec(modelSpec: string): ParsedModelSpec {
  if (modelSpec.startsWith('v2:')) {
    const name = modelSpec.slice(3);
    return {
      cacheKey: modelSpec,
      namespace: 'v2',
      modelUrl: `${KIT_V2_BASE}/${name}.gltf`,
      textureUrl: `${KIT_V2_BASE}/forest_texture.png`,
      normalizeProp: true,
      bakeVertexColors: false,
    };
  }
  if (modelSpec.startsWith('kenney/')) {
    const colonIdx = modelSpec.indexOf(':');
    const pack = colonIdx >= 0 ? modelSpec.slice(7, colonIdx) : 'graveyard';
    const name = colonIdx >= 0 ? modelSpec.slice(colonIdx + 1) : modelSpec;
    return {
      cacheKey: modelSpec,
      namespace: `kenney/${pack}`,
      modelUrl: `${KIT_KENNEY_BASE}/${pack}/${name}.glb`,
      textureUrl: `${KIT_KENNEY_BASE}/${pack}/Textures/colormap.png`,
      normalizeProp: true,
      bakeVertexColors: false,
    };
  }
  if (modelSpec.startsWith('brazil/')) {
    const colonIdx = modelSpec.indexOf(':');
    const pack = colonIdx >= 0 ? modelSpec.slice(7, colonIdx) : 'vegetacao';
    const name = colonIdx >= 0 ? modelSpec.slice(colonIdx + 1) : modelSpec;
    return {
      cacheKey: modelSpec,
      namespace: `brazil/${pack}`,
      modelUrl: `${KIT_BRAZIL_BASE}/${pack}/${name}.glb`,
      textureUrl: '',
      normalizeProp: true,
      bakeVertexColors: true,
    };
  }
  return {
    cacheKey: modelSpec,
    namespace: 'v1',
    modelUrl: `${KIT_V1_BASE}/${modelSpec}.glb`,
    textureUrl: `${KIT_V1_BASE}/Textures/colormap.png`,
    normalizeProp: false,
    bakeVertexColors: false,
  };
}

function normalizePropGeometry(geo: THREE.BufferGeometry): void {
  geo.computeBoundingBox();
  const box = geo.boundingBox;
  if (!box) return;
  const cx = (box.min.x + box.max.x) * 0.5;
  const cz = (box.min.z + box.max.z) * 0.5;
  const minY = box.min.y;
  geo.translate(-cx, -minY, -cz);

  const size = new THREE.Vector3();
  box.getSize(size);
  const footprint = Math.max(size.x, size.z, 0.01);
  const height = Math.max(size.y, 0.01);
  const scale = Math.min(0.76 / footprint, 1.38 / height);
  geo.scale(scale, scale, scale);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
}

function applyFlatMaterialVertexColors(
  geo: THREE.BufferGeometry,
  material: THREE.Material | THREE.Material[] | undefined,
): void {
  const posAttr = geo.getAttribute('position');
  if (!posAttr) return;
  const primaryMat = Array.isArray(material) ? material[0] : material;
  const matColor =
    primaryMat && 'color' in primaryMat && primaryMat.color instanceof THREE.Color
      ? primaryMat.color
      : new THREE.Color('#88b878');

  if (geo.getAttribute('color')) return;

  const count = posAttr.count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const offset = i * 3;
    colors[offset] = matColor.r;
    colors[offset + 1] = matColor.g;
    colors[offset + 2] = matColor.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function extractMergedGeometry(
  scene: THREE.Group,
  bakeVertexColors = false,
): THREE.BufferGeometry {
  scene.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];

  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const cloned = mesh.geometry.clone();
    if (!mesh.matrixWorld.equals(IDENTITY_MATRIX)) {
      cloned.applyMatrix4(mesh.matrixWorld);
    }
    if (!cloned.attributes.normal) {
      cloned.computeVertexNormals();
    }
    const nonIndexed = cloned.index ? cloned.toNonIndexed() : cloned;
    if (nonIndexed !== cloned) {
      cloned.dispose();
    }
    if (bakeVertexColors) {
      if (nonIndexed.getAttribute('uv')) {
        nonIndexed.deleteAttribute('uv');
      }
      applyFlatMaterialVertexColors(nonIndexed, mesh.material);
    }
    parts.push(nonIndexed);
  });

  if (parts.length === 0) {
    return new THREE.BoxGeometry(1, 0.2, 1);
  }
  if (parts.length === 1) {
    return parts[0];
  }

  const merged = mergeGeometries(parts, false);
  for (const part of parts) {
    part.dispose();
  }
  return merged ?? new THREE.BoxGeometry(1, 0.2, 1);
}

export const BLANK_PNG_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

export function resolveGeometryOnlyAssetUrl(url: string): string {
  if (/\.(png|jpe?g|webp)(\?.*)?$/i.test(url)) {
    return BLANK_PNG_DATA_URI;
  }
  return url;
}

const geometryOnlyLoadingManager = new THREE.LoadingManager();
geometryOnlyLoadingManager.setURLModifier(resolveGeometryOnlyAssetUrl);

async function loadRawModelGeometry(modelSpec: string): Promise<THREE.BufferGeometry> {
  const parsed = parseKitModelSpec(modelSpec);
  const cached = rawGeometryCache.get(parsed.cacheKey);
  if (cached) return cached;

  const loader = new GLTFLoader(geometryOnlyLoadingManager);
  const promise = loader
    .loadAsync(parsed.modelUrl)
    .then((gltf) => {
      const geo = extractMergedGeometry(gltf.scene, parsed.bakeVertexColors);
      if (parsed.normalizeProp) {
        normalizePropGeometry(geo);
      }
      disposeObject3D(gltf.scene, {
        disposeGeometries: true,
        disposeTextures: true,
      });
      return geo;
    })
    .catch((err) => {
      console.warn(`Failed to load model geometry for ${modelSpec} from ${parsed.modelUrl}, using fallback box:`, err);
      const fallbackGeo = new THREE.BoxGeometry(1, 0.2, 1);
      if (parsed.normalizeProp) {
        normalizePropGeometry(fallbackGeo);
      }
      return fallbackGeo;
    });

  rawGeometryCache.set(parsed.cacheKey, promise);
  return promise;
}

function acquireNamespaceMaterial(
  namespace: string,
  textureUrl: string,
): Promise<THREE.MeshStandardMaterial> {
  let slot = materialSlots.get(namespace);
  if (!slot) {
    slot = { material: null, texture: null, ready: null, refCount: 0, loadId: 0 };
    materialSlots.set(namespace, slot);
  }
  slot.refCount += 1;
  if (slot.ready) {
    return slot.ready;
  }

  const targetSlot = slot;
  targetSlot.loadId = (targetSlot.loadId || 0) + 1;
  const currentLoadId = targetSlot.loadId;

  if (!textureUrl) {
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.0,
      envMapIntensity: 0.32,
      side: THREE.DoubleSide,
    });
    targetSlot.material = mat;
    targetSlot.ready = Promise.resolve(mat);
    return targetSlot.ready;
  }

  const mat = new THREE.MeshStandardMaterial({
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.32,
  });
  targetSlot.material = mat;

  const textureLoader = new THREE.TextureLoader();
  targetSlot.ready = new Promise<THREE.MeshStandardMaterial>((resolve) => {
    let resolved = false;
    const finish = () => {
      if (resolved || currentLoadId !== targetSlot.loadId) return;
      resolved = true;
      mat.needsUpdate = true;
      resolve(mat);
    };

    const tex = textureLoader.load(
      textureUrl,
      (loadedTex) => {
        if (currentLoadId !== targetSlot.loadId) return;
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.flipY = false;
        loadedTex.generateMipmaps = true;
        loadedTex.magFilter = THREE.LinearFilter;
        loadedTex.minFilter = THREE.LinearMipmapLinearFilter;
        loadedTex.needsUpdate = true;
        mat.map = loadedTex;
        targetSlot.texture = loadedTex;
        finish();
      },
      undefined,
      (err) => {
        if (currentLoadId !== targetSlot.loadId) return;
        console.warn(
          `[kenneyKitLoader] Failed to load texture for ${namespace} from ${textureUrl}, using fallback material color:`,
          err,
        );
        mat.color.set('#88b878');
        finish();
      },
    );

    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
    tex.generateMipmaps = true;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    mat.map = tex;
    targetSlot.texture = tex;

    // In case texture is already loaded synchronously from memory
    const img = tex.image as HTMLImageElement | undefined;
    if (img && img.complete && img.naturalWidth > 0) {
      tex.needsUpdate = true;
      finish();
    }
  });

  return targetSlot.ready;
}

export function releaseKenneyMaterial(namespace = 'v1'): void {
  const slot = materialSlots.get(namespace);
  if (!slot) return;
  slot.refCount = Math.max(0, slot.refCount - 1);
  if (slot.refCount === 0) {
    slot.material?.dispose();
    slot.texture?.dispose();
    slot.material = null;
    slot.texture = null;
    slot.ready = null;
    materialSlots.delete(namespace);
  }
}

export interface KenneyKitBatchEntry {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
}

export interface KenneyKitBatch {
  entries: Record<string, KenneyKitBatchEntry>;
  dispose: () => void;
}

export async function loadKenneyKitBatch(
  modelNames: string[],
): Promise<KenneyKitBatch> {
  const uniqueNames = Array.from(new Set(modelNames.filter(Boolean)));
  const namespacesToAcquire = new Map<string, string>();
  for (const name of uniqueNames) {
    const parsed = parseKitModelSpec(name);
    if (!namespacesToAcquire.has(parsed.namespace)) {
      namespacesToAcquire.set(parsed.namespace, parsed.textureUrl);
    }
  }

  const acquiredNamespaces = Array.from(namespacesToAcquire.keys());
  const materialPromises = acquiredNamespaces.map(async (ns) => {
    const mat = await acquireNamespaceMaterial(ns, namespacesToAcquire.get(ns)!);
    return [ns, mat] as const;
  });

  try {
    const [loadedMaterials, loadedGeos] = await Promise.all([
      Promise.all(materialPromises),
      Promise.all(
        uniqueNames.map(async (name) => {
          const base = await loadRawModelGeometry(name);
          return [name, base.clone()] as const;
        }),
      ),
    ]);

    const matMap = new Map<string, THREE.MeshStandardMaterial>(loadedMaterials);
    const entries: Record<string, KenneyKitBatchEntry> = {};
    for (const [name, geo] of loadedGeos) {
      const parsed = parseKitModelSpec(name);
      const mat = matMap.get(parsed.namespace);
      if (mat) {
        entries[name] = { geometry: geo, material: mat };
      } else {
        geo.dispose();
      }
    }

    let disposed = false;
    return {
      entries,
      dispose: () => {
        if (disposed) return;
        disposed = true;
        for (const entry of Object.values(entries)) {
          entry.geometry.dispose();
        }
        for (const ns of acquiredNamespaces) {
          releaseKenneyMaterial(ns);
        }
      },
    };
  } catch (err) {
    for (const ns of acquiredNamespaces) {
      releaseKenneyMaterial(ns);
    }
    throw err;
  }
}
