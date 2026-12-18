import * as THREE from 'three';
import type { ModelArchetype } from '../../types/game';
import { getFaceMaterialSet, type FaceMaterialSet } from './faceArt';

export interface CreaturePalette {
  base: string;
  shadow: string;
  highlight: string;
  glow: string;
  outline: string;
}

export interface HeadSculptOptions {
  cheekFullness?: number;
  snoutPull?: number;
  jawTaper?: number;
  browRidge?: number;
  crownLift?: number;
}

export interface ModelBuildContext {
  body: THREE.Group;
  spawnPoint: THREE.Object3D & { set: (x: number, y: number, z: number) => void };
  legs: THREE.Object3D[];
  primaryColor: string;
  accentColor: string;
  formLevel?: number;
}

export interface ModelBuildOutput {
  mesh?: THREE.Group;
  head?: THREE.Object3D;
  bulbOrBack?: THREE.Object3D;
  weaponArm?: THREE.Object3D;
  armL?: THREE.Object3D;
  armR?: THREE.Object3D;
  earL?: THREE.Object3D;
  earR?: THREE.Object3D;
  eyeL?: THREE.Object3D;
  eyeR?: THREE.Object3D;
  mouth?: THREE.Object3D;
  accessory?: THREE.Object3D;
  legs?: THREE.Object3D[];
  tailSegments?: THREE.Object3D[];
  faintMarks?: THREE.Object3D[];
  faceMesh?: THREE.Mesh;
  faceMaterials?: FaceMaterialSet;
  fxRing?: THREE.Mesh;
  starCrown?: THREE.Group;
  formLevel?: number;
}

export interface ProceduralRigParts {
  root: THREE.Group;
  body: THREE.Group;
  mesh: THREE.Group;
  archetype: ModelArchetype;
  unitSeed: number;
  head?: THREE.Object3D;
  bulbOrBack?: THREE.Object3D;
  weaponArm?: THREE.Object3D;
  armL?: THREE.Object3D;
  armR?: THREE.Object3D;
  earL?: THREE.Object3D;
  earR?: THREE.Object3D;
  eyeL?: THREE.Object3D;
  eyeR?: THREE.Object3D;
  mouth?: THREE.Object3D;
  accessory?: THREE.Object3D;
  legs: THREE.Object3D[];
  tailSegments: THREE.Object3D[];
  faintMarks: THREE.Object3D[];
  faceMesh?: THREE.Mesh;
  faceMaterials?: FaceMaterialSet;
  fxRing?: THREE.Mesh;
  spawnPoint: THREE.Object3D;
  starCrown?: THREE.Group;
  formLevel?: number;
}

const geometryCache = new Map<string, THREE.BufferGeometry>();
const flatGeometryCache = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
const outlineMatCache = new Map<string, THREE.MeshBasicMaterial>();
let sharedGradientMap: THREE.DataTexture | null = null;

function getFlatShadedGeometry(source: THREE.BufferGeometry): THREE.BufferGeometry {
  const cached = flatGeometryCache.get(source);
  if (cached) return cached;
  const flat = source.index ? source.toNonIndexed() : source.clone();
  flat.computeVertexNormals();
  flat.computeBoundingBox();
  flat.computeBoundingSphere();
  flat.userData.sharedCached = true;
  flatGeometryCache.set(source, flat);
  return flat;
}

export function getGradientMap(): THREE.DataTexture {
  if (sharedGradientMap) return sharedGradientMap;
  const bands = new Uint8Array([88, 148, 212, 255]);
  const tex = new THREE.DataTexture(bands, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  tex.userData.sharedCached = true;
  sharedGradientMap = tex;
  return tex;
}

export function sanitizeGeometry(geom: THREE.BufferGeometry): THREE.BufferGeometry {
  const pos = geom.attributes.position;
  if (pos) {
    let fixed = false;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
        pos.setXYZ(
          i,
          Number.isFinite(x) ? x : 0,
          Number.isFinite(y) ? y : 0,
          Number.isFinite(z) ? z : 0,
        );
        fixed = true;
      }
    }
    if (fixed) {
      pos.needsUpdate = true;
    }
  }
  geom.computeVertexNormals();
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}

export function getCachedGeometry(
  key: string,
  factory: () => THREE.BufferGeometry,
): THREE.BufferGeometry {
  const existing = geometryCache.get(key);
  if (existing) return existing;
  const created = sanitizeGeometry(factory());
  created.userData.sharedCached = true;
  geometryCache.set(key, created);
  return created;
}

function getOutlineMaterial(colorHex: string): THREE.MeshBasicMaterial {
  const key = colorHex.toLowerCase();
  const existing = outlineMatCache.get(key);
  if (existing) return existing;
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colorHex),
    side: THREE.BackSide,
  });
  mat.userData.sharedCached = true;
  outlineMatCache.set(key, mat);
  return mat;
}

export function toonMat(
  colorHex: string,
  emissiveHex?: string,
  emissiveIntensity = 0.5,
  flatShading = false,
): THREE.MeshToonMaterial {
  const mat = new THREE.MeshToonMaterial({
    color: new THREE.Color(colorHex),
    emissive: emissiveHex ? new THREE.Color(emissiveHex) : new THREE.Color(0x000000),
    emissiveIntensity: emissiveHex ? emissiveIntensity : 0,
    gradientMap: getGradientMap(),
  });
  if (flatShading) {
    mat.userData.flatShading = true;
  }
  return mat;
}

export function createToonPart(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  options?: {
    position?: [number, number, number];
    rotation?: [number, number, number];
    scale?: [number, number, number];
    outlineColor?: string;
    name?: string;
    outline?: boolean;
  },
): THREE.Mesh {
  const renderGeometry = material.userData?.flatShading
    ? getFlatShadedGeometry(geometry)
    : geometry;
  const mesh = new THREE.Mesh(renderGeometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.baseMaterial = material;

  if (options?.name) {
    mesh.name = options.name;
  }
  if (options?.position) {
    mesh.position.set(...options.position);
  }
  if (options?.rotation) {
    mesh.rotation.set(...options.rotation);
  }
  if (options?.scale) {
    mesh.scale.set(...options.scale);
  }

  if (options?.outline !== false) {
    const outline = new THREE.Mesh(
      geometry,
      getOutlineMaterial(options?.outlineColor ?? '#181426'),
    );
    outline.scale.setScalar(1.055);
    outline.castShadow = false;
    outline.receiveShadow = false;
    outline.userData.isToonOutline = true;
    mesh.add(outline);
  }

  return mesh;
}

export function setOutlinesVisible(root: THREE.Object3D, visible: boolean): void {
  root.traverse((obj) => {
    if (obj.userData?.isToonOutline) {
      obj.visible = visible;
    }
  });
}

export function enableShadows(
  root: THREE.Object3D,
  cast = true,
  receive = true,
): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && !obj.userData?.isToonOutline) {
      obj.castShadow = cast;
      obj.receiveShadow = receive;
    }
  });
}

export function createStarCrown(level = 3): THREE.Group {
  const crown = new THREE.Group();
  crown.name = 'StarCrown';
  const count = Math.max(1, Math.min(3, level));
  const starGeo = getCachedGeometry('star_crown_gem', () => {
    const g = new THREE.OctahedronGeometry(0.055, 0);
    g.scale(1, 1.25, 0.55);
    return g;
  });
  const starMat = new THREE.MeshToonMaterial({
    color: new THREE.Color('#facc15'),
    emissive: new THREE.Color('#ca8a04'),
    emissiveIntensity: 0.45,
    gradientMap: getGradientMap(),
  });

  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    const gem = new THREE.Mesh(starGeo, starMat);
    gem.position.set(Math.cos(ang) * 0.14, 0, Math.sin(ang) * 0.14);
    gem.rotation.y = -ang;
    crown.add(gem);
  }
  crown.position.set(0, 0.94, 0);
  crown.visible = false;
  return crown;
}

export function sculptHeadPoint(
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  opts: HeadSculptOptions = {},
): [number, number, number] {
  const safeRx = rx || 0.18;
  const safeRy = ry || 0.18;
  const safeRz = rz || 0.18;
  const nx = x / safeRx;
  const ny = y / safeRy;
  const nz = z / safeRz;

  const cheek = opts.cheekFullness ?? 0;
  const snout = opts.snoutPull ?? 0;
  const jaw = opts.jawTaper ?? 0;
  const brow = opts.browRidge ?? 0;
  const crown = opts.crownLift ?? 0;

  let mx = x;
  let my = y;
  let mz = z;

  if (ny < 0.05 && ny > -0.7 && nz > -0.2) {
    const cheekWeight = Math.exp(-Math.pow((ny + 0.18) / 0.36, 2));
    mx *= 1 + cheek * cheekWeight;
  }
  if (nz > 0) {
    const frontMask = Math.pow(Math.max(0, nz), 1.35);
    const snoutMask = frontMask * Math.exp(-Math.pow((ny + 0.15) / 0.48, 2));
    mz += rz * snout * snoutMask;
    if (ny > 0.15 && ny < 0.65) {
      const browMask = frontMask * Math.exp(-Math.pow((ny - 0.36) / 0.2, 2));
      mz += rz * brow * browMask;
    }
  }
  if (ny < -0.15) {
    const jawMask = Math.min(1, (-ny - 0.15) / 0.85);
    mx *= 1 - jaw * 0.45 * jawMask;
    mz *= 1 - jaw * 0.25 * jawMask;
  }
  if (ny > 0.25) {
    const crownMask = Math.pow((ny - 0.25) / 0.75, 1.3);
    my += ry * crown * crownMask;
  }

  return [
    Number.isFinite(mx) ? mx : 0,
    Number.isFinite(my) ? my : 0,
    Number.isFinite(mz) ? mz : 0,
  ];
}

export function makeSculptedHead(
  cacheKey: string,
  rx = 0.19,
  ry = rx,
  rz = rx,
  opts: HeadSculptOptions = {},
  wSegs = 12,
  hSegs = 10,
): THREE.BufferGeometry {
  const safeRx = Number.isFinite(rx) && rx > 0 ? rx : 0.18;
  const safeRy = Number.isFinite(ry) && ry > 0 ? ry : safeRx;
  const safeRz = Number.isFinite(rz) && rz > 0 ? rz : safeRx;
  const safeWSegs = Math.min(10, Math.max(6, Math.round(wSegs)));
  const safeHSegs = Math.min(8, Math.max(5, Math.round(hSegs)));
  const key = `head:${cacheKey}:${safeRx.toFixed(3)}:${safeRy.toFixed(3)}:${safeRz.toFixed(3)}:${JSON.stringify(opts)}:${safeWSegs}:${safeHSegs}`;

  return getCachedGeometry(key, () => {
    const geom = new THREE.SphereGeometry(1, safeWSegs, safeHSegs);
    geom.scale(safeRx, safeRy, safeRz);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const [nx, ny, nz] = sculptHeadPoint(
        pos.getX(i),
        pos.getY(i),
        pos.getZ(i),
        safeRx,
        safeRy,
        safeRz,
        opts,
      );
      pos.setXYZ(i, nx, ny, nz);
    }
    pos.needsUpdate = true;
    return geom;
  });
}

export function makeBlob(
  rx = 0.15,
  ry = rx,
  rz = rx,
  wSegs = 9,
  hSegs = 7,
): THREE.BufferGeometry {
  const srx = Number.isFinite(rx) && rx > 0 ? rx : 0.12;
  const sry = Number.isFinite(ry) && ry > 0 ? ry : srx;
  const srz = Number.isFinite(rz) && rz > 0 ? rz : srx;
  const sw = Math.min(9, Math.max(5, Math.round(wSegs)));
  const sh = Math.min(7, Math.max(4, Math.round(hSegs)));
  const key = `blob:${srx.toFixed(3)}:${sry.toFixed(3)}:${srz.toFixed(3)}:${sw}:${sh}`;
  return getCachedGeometry(key, () => {
    const geom = new THREE.SphereGeometry(1, sw, sh);
    geom.scale(srx, sry, srz);
    return geom;
  });
}

export function makeLatheBody(
  cacheKey: string,
  points: [number, number][],
  segments = 10,
): THREE.BufferGeometry {
  const segs = Math.min(10, Math.max(5, Math.round(segments)));
  const key = `lathe:${cacheKey}:${segs}:${points.length}`;
  return getCachedGeometry(key, () => {
    const vecPoints = points.map(
      ([r, y]) =>
        new THREE.Vector2(
          Number.isFinite(r) ? Math.max(0.001, r) : 0.01,
          Number.isFinite(y) ? y : 0,
        ),
    );
    return new THREE.LatheGeometry(vecPoints, segs);
  });
}

export function makeSculptedLathe(
  cacheKey: string,
  points: [number, number][],
  deformFn?: (x: number, y: number, z: number) => [number, number, number],
  segments = 10,
): THREE.BufferGeometry {
  const segs = Math.min(10, Math.max(5, Math.round(segments)));
  const key = `slathe:${cacheKey}:${segs}:${points.length}`;
  return getCachedGeometry(key, () => {
    const vecPoints = points.map(
      ([r, y]) =>
        new THREE.Vector2(
          Number.isFinite(r) ? Math.max(0.001, r) : 0.01,
          Number.isFinite(y) ? y : 0,
        ),
    );
    const geom = new THREE.LatheGeometry(vecPoints, segs);
    if (deformFn) {
      const pos = geom.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const [nx, ny, nz] = deformFn(pos.getX(i), pos.getY(i), pos.getZ(i));
        pos.setXYZ(
          i,
          Number.isFinite(nx) ? nx : 0,
          Number.isFinite(ny) ? ny : 0,
          Number.isFinite(nz) ? nz : 0,
        );
      }
      pos.needsUpdate = true;
    }
    return geom;
  });
}

export function makeCapsule(
  radius = 0.08,
  length = 0.24,
  capSegs = 4,
  radialSegs = 8,
): THREE.BufferGeometry {
  const r = Number.isFinite(radius) && radius > 0 ? radius : 0.08;
  const l = Number.isFinite(length) && length > 0 ? length : 0.2;
  const key = `capsule:${r.toFixed(4)}:${l.toFixed(4)}:${capSegs}:${radialSegs}`;
  return getCachedGeometry(key, () => {
    return new THREE.CapsuleGeometry(r, l, Math.max(1, capSegs), Math.max(4, radialSegs));
  });
}

export function makeExtrudedShape(
  cacheKey: string,
  shape: THREE.Shape,
  depth = 0.03,
  bevelThickness = 0.01,
  bevelSegs = 2,
): THREE.BufferGeometry {
  const key = `extrude:${cacheKey}:${depth.toFixed(3)}:${bevelThickness.toFixed(3)}:${bevelSegs}`;
  return getCachedGeometry(key, () => {
    const geom = new THREE.ExtrudeGeometry(shape, {
      steps: 1,
      depth,
      bevelEnabled: bevelThickness > 0,
      bevelThickness,
      bevelSize: bevelThickness,
      bevelSegments: Math.max(1, bevelSegs),
    });
    geom.center();
    return geom;
  });
}

export function createDrawnFaceRig(
  headGroup: THREE.Group,
  opts: {
    archetype: ModelArchetype;
    rx: number;
    ry: number;
    rz: number;
    sculptOpts?: HeadSculptOptions;
    phiSpan?: number;
    thetaStart?: number;
    thetaLength?: number;
    offsetY?: number;
    offsetZ?: number;
    pad?: number;
  },
): {
  faceMesh: THREE.Mesh;
  faceMaterials: FaceMaterialSet;
  eyeL: THREE.Object3D;
  eyeR: THREE.Object3D;
  faintMarks: THREE.Object3D[];
} {
  const {
    archetype,
    rx,
    ry,
    rz,
    sculptOpts = {},
    phiSpan = 1.54,
    thetaStart = Math.PI * 0.26,
    thetaLength = Math.PI * 0.52,
    offsetY = -0.005,
    offsetZ = 0.008,
    pad = 1.045,
  } = opts;

  const faceKey = `face:${rx.toFixed(3)}:${ry.toFixed(3)}:${rz.toFixed(3)}:${phiSpan.toFixed(2)}:${thetaStart.toFixed(2)}:${thetaLength.toFixed(2)}:${pad.toFixed(3)}:${JSON.stringify(sculptOpts)}`;

  const patchGeo = getCachedGeometry(faceKey, () => {
    const segU = 10;
    const segV = 8;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      const theta = thetaStart + v * thetaLength;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const phi = (u - 0.5) * phiSpan;
        const rawX = sinT * Math.sin(phi) * rx;
        const rawY = cosT * ry;
        const rawZ = sinT * Math.cos(phi) * rz;
        const [sx, sy, sz] = sculptHeadPoint(
          rawX,
          rawY,
          rawZ,
          rx,
          ry,
          rz,
          sculptOpts,
        );
        positions.push(sx * pad, sy * pad + offsetY, sz * pad + offsetZ);
        uvs.push(u, 1 - v);
      }
    }

    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * (segU + 1) + iu;
        const b = a + 1;
        const c = (iv + 1) * (segU + 1) + iu;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    return g;
  });

  const faceMaterials = getFaceMaterialSet(archetype, getGradientMap());
  const faceMesh = new THREE.Mesh(patchGeo, faceMaterials.normal);
  faceMesh.name = 'DrawnFacePatch';
  faceMesh.castShadow = false;
  faceMesh.receiveShadow = false;
  faceMesh.renderOrder = 2;
  faceMesh.userData.baseMaterial = faceMaterials.normal;
  headGroup.add(faceMesh);

  const eyeL = new THREE.Object3D();
  eyeL.name = 'eye_L';
  eyeL.position.set(rx * 0.36, ry * 0.14, rz * 0.96);

  const eyeR = new THREE.Object3D();
  eyeR.name = 'eye_R';
  eyeR.position.set(-rx * 0.36, ry * 0.14, rz * 0.96);
  headGroup.add(eyeL, eyeR);

  const faintMarks: THREE.Object3D[] = [];
  const swirlGeo = getCachedGeometry('faint_swirl_ring', () => {
    return new THREE.TorusGeometry(0.036, 0.008, 5, 10);
  });
  const swirlMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
  const swirl = new THREE.Mesh(swirlGeo, swirlMat);
  swirl.rotation.x = Math.PI / 2;
  swirl.position.set(0, ry + 0.12, 0);
  swirl.visible = false;
  headGroup.add(swirl);
  faintMarks.push(swirl);

  return { faceMesh, faceMaterials, eyeL, eyeR, faintMarks };
}

export function createFxRing(colorHex: string): THREE.Mesh {
  const geom = getCachedGeometry('fx_ring_shared', () => {
    const g = new THREE.RingGeometry(0.36, 0.45, 20);
    g.rotateX(-Math.PI / 2);
    return g;
  });
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colorHex),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.name = 'fxRing';
  mesh.position.set(0, 0.06, 0);
  mesh.visible = false;
  mesh.userData.baseMaterial = mat;
  return mesh;
}

export function makeTubeGeometry(
  cacheKey: string,
  points: [number, number, number][],
  radius = 0.025,
  tubularSegments = 10,
  radialSegments = 6,
): THREE.BufferGeometry {
  const r = Number.isFinite(radius) && radius > 0 ? radius : 0.02;
  const tSegs = Math.max(3, Math.round(tubularSegments));
  const rSegs = Math.max(4, Math.round(radialSegments));
  const key = `tubegeo:${cacheKey}:${r.toFixed(4)}:${tSegs}:${rSegs}:${points.length}`;
  return getCachedGeometry(key, () => {
    const vecs = points.map(
      ([x, y, z]) =>
        new THREE.Vector3(
          Number.isFinite(x) ? x : 0,
          Number.isFinite(y) ? y : 0,
          Number.isFinite(z) ? z : 0,
        ),
    );
    if (vecs.length < 2) {
      return new THREE.SphereGeometry(r, 6, 5);
    }
    const curve = new THREE.CatmullRomCurve3(vecs);
    return new THREE.TubeGeometry(curve, tSegs, r, rSegs, false);
  });
}

export function buildTailChain(
  parentGroup: THREE.Group,
  cacheKey: string,
  count: number,
  startPos: [number, number, number],
  stepOffset: [number, number, number],
  baseRadius: number,
  mat: THREE.Material,
  outlineColor: string,
  tipMat?: THREE.Material,
): THREE.Object3D[] {
  const segments: THREE.Object3D[] = [];
  let currentParent: THREE.Object3D = parentGroup;
  const safeCount = Math.max(1, count);

  for (let i = 0; i < safeCount; i++) {
    const t = i / Math.max(1, safeCount - 1);
    const isLast = i === safeCount - 1;
    const pivot = new THREE.Group();
    pivot.name = `${cacheKey}_${i + 1}`;
    if (i === 0) {
      pivot.position.set(...startPos);
    } else {
      pivot.position.set(...stepOffset);
    }
    const r = Math.max(0.018, baseRadius * (1 - t * 0.4));
    const segGeo = makeBlob(r * 0.95, r * 0.95, r * 1.35, 7, 5);
    const segMesh = createToonPart(segGeo, isLast && tipMat ? tipMat : mat, {
      outlineColor,
    });
    pivot.add(segMesh);
    currentParent.add(pivot);
    segments.push(pivot);
    currentParent = pivot;
  }

  return segments;
}

export function countModelTriangles(root: THREE.Object3D): number {
  let tris = 0;
  root.traverse((child) => {
    if (child instanceof THREE.Mesh && child.geometry) {
      const geom = child.geometry;
      if (geom.index) {
        tris += geom.index.count / 3;
      } else if (geom.attributes.position) {
        tris += geom.attributes.position.count / 3;
      }
    }
  });
  return Math.round(tris);
}
