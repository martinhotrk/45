import * as THREE from 'three';

const TEXTURE_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'aoMap',
  'alphaMap',
  'bumpMap',
  'lightMap',
] as const;

function disposeMaterial(
  mat: THREE.Material,
  disposeTextures: boolean,
): void {
  if (disposeTextures) {
    const rec = mat as unknown as Record<string, unknown>;
    for (const slot of TEXTURE_SLOTS) {
      const value = rec[slot];
      if (value instanceof THREE.Texture) {
        value.dispose();
      }
    }
  }
  mat.dispose();
}

export function disposeObject3D(
  root: THREE.Object3D | null | undefined,
  options: { disposeTextures?: boolean; disposeGeometries?: boolean } = {},
): void {
  if (!root) return;
  const { disposeTextures = true, disposeGeometries = true } = options;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (disposeGeometries && !mesh.geometry?.userData?.sharedCached) {
      mesh.geometry?.dispose();
    }
    if (Array.isArray(mesh.material)) {
      for (const m of mesh.material) {
        if (m && !m.userData?.sharedCached) {
          disposeMaterial(m, disposeTextures);
        }
      }
    } else if (mesh.material && !mesh.material.userData?.sharedCached) {
      disposeMaterial(mesh.material, disposeTextures);
    }
  });
}
