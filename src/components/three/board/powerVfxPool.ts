import * as THREE from 'three';

export const RING_POOL_SIZE = 44;
export const TORUS_POOL_SIZE = 56;
export const BEAM_POOL_SIZE = 56;
export const CONE_POOL_SIZE = 36;
export const MOTE_POOL_SIZE = 80;
export const MIST_POOL_SIZE = 18;

const VEC_UP = new THREE.Vector3(0, 1, 0);
const SCRATCH_A = new THREE.Vector3();
const SCRATCH_B = new THREE.Vector3();
const SCRATCH_MID = new THREE.Vector3();
const SCRATCH_PREV = new THREE.Vector3();
const SCRATCH_NEXT = new THREE.Vector3();
const SCRATCH_DIR = new THREE.Vector3();
const SCRATCH_QUAT = new THREE.Quaternion();

export interface VfxMeshSlot {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
}

export interface PowerVfxPool {
  root: THREE.Group;
  geometries: THREE.BufferGeometry[];
  rings: VfxMeshSlot[];
  toruses: VfxMeshSlot[];
  beams: VfxMeshSlot[];
  cones: VfxMeshSlot[];
  motes: VfxMeshSlot[];
  mists: VfxMeshSlot[];
}

export interface VfxPoolCursors {
  rIdx: number;
  tIdx: number;
  bIdx: number;
  cIdx: number;
  mIdx: number;
  sIdx: number;
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function createMeshPool(
  parent: THREE.Group,
  geometry: THREE.BufferGeometry,
  count: number,
  renderOrder: number,
  additive = false,
): VfxMeshSlot[] {
  const slots: VfxMeshSlot[] = [];
  for (let i = 0; i < count; i++) {
    const material = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.visible = false;
    mesh.renderOrder = renderOrder;
    mesh.frustumCulled = false;
    parent.add(mesh);
    slots.push({ mesh, material });
  }
  return slots;
}

export function createPowerVfxPool(): PowerVfxPool {
  const root = new THREE.Group();
  root.name = 'power-vfx-pool';

  const ringGeo = new THREE.RingGeometry(0.76, 1.0, 24);
  const torusGeo = new THREE.TorusGeometry(1, 0.14, 6, 18);
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  const coneGeo = new THREE.ConeGeometry(0.09, 0.54, 6);
  const moteGeo = new THREE.OctahedronGeometry(0.085, 0);
  const mistGeo = new THREE.CylinderGeometry(0.46, 0.54, 0.62, 12, 1, true);

  return {
    root,
    geometries: [ringGeo, torusGeo, beamGeo, coneGeo, moteGeo, mistGeo],
    rings: createMeshPool(root, ringGeo, RING_POOL_SIZE, 5, true),
    toruses: createMeshPool(root, torusGeo, TORUS_POOL_SIZE, 6, false),
    beams: createMeshPool(root, beamGeo, BEAM_POOL_SIZE, 7, true),
    cones: createMeshPool(root, coneGeo, CONE_POOL_SIZE, 6, false),
    motes: createMeshPool(root, moteGeo, MOTE_POOL_SIZE, 7, true),
    mists: createMeshPool(root, mistGeo, MIST_POOL_SIZE, 4, false),
  };
}

export function disposePowerVfxPool(pool: PowerVfxPool): void {
  for (const list of [
    pool.rings,
    pool.toruses,
    pool.beams,
    pool.cones,
    pool.motes,
    pool.mists,
  ]) {
    for (const s of list) s.material.dispose();
  }
  for (const geo of pool.geometries) geo.dispose();
}

export function hideUnusedSlots(pool: PowerVfxPool, cur: VfxPoolCursors): void {
  for (let i = cur.rIdx; i < pool.rings.length; i++) pool.rings[i].mesh.visible = false;
  for (let i = cur.tIdx; i < pool.toruses.length; i++) pool.toruses[i].mesh.visible = false;
  for (let i = cur.bIdx; i < pool.beams.length; i++) pool.beams[i].mesh.visible = false;
  for (let i = cur.cIdx; i < pool.cones.length; i++) pool.cones[i].mesh.visible = false;
  for (let i = cur.mIdx; i < pool.motes.length; i++) pool.motes[i].mesh.visible = false;
  for (let i = cur.sIdx; i < pool.mists.length; i++) pool.mists[i].mesh.visible = false;
}

export function placeSegment(
  pool: PowerVfxPool,
  cur: VfxPoolCursors,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  radius: number,
  color: string,
  opacity: number,
): void {
  const slot = pool.beams[cur.bIdx++];
  if (!slot || opacity <= 0.015) return;
  SCRATCH_DIR.set(bx - ax, by - ay, bz - az);
  const len = SCRATCH_DIR.length();
  if (len <= 0.015) return;
  SCRATCH_DIR.divideScalar(len);
  SCRATCH_QUAT.setFromUnitVectors(VEC_UP, SCRATCH_DIR);
  slot.mesh.position.set((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
  slot.mesh.quaternion.copy(SCRATCH_QUAT);
  slot.mesh.scale.set(radius, len, radius);
  slot.material.color.set(color);
  slot.material.opacity = opacity;
  slot.mesh.visible = true;
}

export function placeGroundRing(
  pool: PowerVfxPool,
  cur: VfxPoolCursors,
  x: number,
  y: number,
  z: number,
  radius: number,
  color: string,
  opacity: number,
  tiltX = 0,
  tiltZ = 0,
): void {
  const slot = pool.rings[cur.rIdx++];
  if (!slot || opacity <= 0.015 || radius <= 0.01) return;
  slot.mesh.position.set(x, y, z);
  slot.mesh.rotation.set(-Math.PI / 2 + tiltX, 0, tiltZ);
  slot.mesh.scale.set(radius, radius, 1);
  slot.material.color.set(color);
  slot.material.opacity = opacity;
  slot.mesh.visible = true;
}

export function placeTorus(
  pool: PowerVfxPool,
  cur: VfxPoolCursors,
  x: number,
  y: number,
  z: number,
  radius: number,
  tubeScale: number,
  rx: number,
  ry: number,
  rz: number,
  color: string,
  opacity: number,
): void {
  const slot = pool.toruses[cur.tIdx++];
  if (!slot || opacity <= 0.015 || radius <= 0.01) return;
  slot.mesh.position.set(x, y, z);
  slot.mesh.rotation.set(rx, ry, rz);
  slot.mesh.scale.set(radius, radius, radius * tubeScale);
  slot.material.color.set(color);
  slot.material.opacity = opacity;
  slot.mesh.visible = true;
}

export function placeMote(
  pool: PowerVfxPool,
  cur: VfxPoolCursors,
  x: number,
  y: number,
  z: number,
  scale: number,
  color: string,
  opacity: number,
  spinY = 0,
): void {
  const slot = pool.motes[cur.mIdx++];
  if (!slot || opacity <= 0.015 || scale <= 0.005) return;
  slot.mesh.position.set(x, y, z);
  slot.mesh.rotation.set(0, spinY, 0);
  slot.mesh.scale.setScalar(scale);
  slot.material.color.set(color);
  slot.material.opacity = opacity;
  slot.mesh.visible = true;
}

export function drawBezierArc(
  pool: PowerVfxPool,
  cur: VfxPoolCursors,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  liftY: number,
  swaySide: number,
  radius: number,
  color: string,
  opacity: number,
  segments = 3,
): void {
  SCRATCH_A.set(ax, ay, az);
  SCRATCH_B.set(bx, by, bz);
  SCRATCH_DIR.subVectors(SCRATCH_B, SCRATCH_A);
  const len = SCRATCH_DIR.length();
  const perpX = len > 0.01 ? -SCRATCH_DIR.z / len : 0;
  const perpZ = len > 0.01 ? SCRATCH_DIR.x / len : 0;
  SCRATCH_MID.set(
    (ax + bx) * 0.5 + perpX * swaySide,
    Math.max(ay, by) + liftY,
    (az + bz) * 0.5 + perpZ * swaySide,
  );
  SCRATCH_PREV.copy(SCRATCH_A);
  for (let s = 1; s <= segments; s++) {
    const u = s / segments;
    const inv = 1 - u;
    SCRATCH_NEXT.set(
      inv * inv * SCRATCH_A.x + 2 * inv * u * SCRATCH_MID.x + u * u * SCRATCH_B.x,
      inv * inv * SCRATCH_A.y + 2 * inv * u * SCRATCH_MID.y + u * u * SCRATCH_B.y,
      inv * inv * SCRATCH_A.z + 2 * inv * u * SCRATCH_MID.z + u * u * SCRATCH_B.z,
    );
    placeSegment(
      pool,
      cur,
      SCRATCH_PREV.x,
      SCRATCH_PREV.y,
      SCRATCH_PREV.z,
      SCRATCH_NEXT.x,
      SCRATCH_NEXT.y,
      SCRATCH_NEXT.z,
      radius,
      color,
      opacity,
    );
    SCRATCH_PREV.copy(SCRATCH_NEXT);
  }
}
