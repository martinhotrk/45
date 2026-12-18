import * as THREE from 'three';
import {
  createToonPart,
  getCachedGeometry,
  makeBlob,
} from './modelUtils';

export interface TaperedTubeOptions {
  radiusStart: number;
  radiusEnd: number;
  midBoost?: number;
  tubularSegs?: number;
  radialSegs?: number;
  outwardNormals?: boolean;
}

export interface SculptedLeafOptions {
  length: number;
  width: number;
  thickness: number;
  arch?: number;
  twist?: number;
  cup?: number;
  widthSegs?: number;
  lengthSegs?: number;
}

export interface SculptedWingOptions {
  span: number;
  chord: number;
  thickness: number;
  sweep?: number;
  camber?: number;
  dihedral?: number;
}

export function makeTaperedTube(
  cacheKey: string,
  points: [number, number, number][],
  options: TaperedTubeOptions,
): THREE.BufferGeometry {
  const {
    radiusStart,
    radiusEnd,
    midBoost = 0,
    tubularSegs = 8,
    radialSegs = 6,
    outwardNormals = false,
  } = options;
  const rStart = Number.isFinite(radiusStart) && radiusStart > 0 ? radiusStart : 0.02;
  const rEnd = Number.isFinite(radiusEnd) && radiusEnd > 0 ? radiusEnd : 0.015;
  const tSegs = Math.max(2, Math.round(tubularSegs));
  const rSegs = Math.max(4, Math.round(radialSegs));

  const key = `tube:${cacheKey}:${points.map((p) => p.map((n) => n.toFixed(3)).join(',')).join('|')}:${rStart.toFixed(3)}:${rEnd.toFixed(3)}:${midBoost.toFixed(3)}:${tSegs}:${rSegs}:${outwardNormals ? 'out' : 'leg'}`;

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
      return new THREE.SphereGeometry(rStart, 6, 5);
    }

    const curve = new THREE.CatmullRomCurve3(vecs);
    const frames = curve.computeFrenetFrames(tSegs, false);

    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= tSegs; i++) {
      const t = i / tSegs;
      const center = curve.getPointAt(t);
      const normal = frames.normals[i];
      const binormal = frames.binormals[i];
      const radius = Math.max(
        0.003,
        rStart + (rEnd - rStart) * t + Math.sin(t * Math.PI) * midBoost,
      );

      for (let j = 0; j <= rSegs; j++) {
        const theta = (j / rSegs) * Math.PI * 2;
        const cos = Math.cos(theta);
        const sin = Math.sin(theta);

        const vx = center.x + radius * (cos * normal.x + sin * binormal.x);
        const vy = center.y + radius * (cos * normal.y + sin * binormal.y);
        const vz = center.z + radius * (cos * normal.z + sin * binormal.z);

        positions.push(
          Number.isFinite(vx) ? vx : 0,
          Number.isFinite(vy) ? vy : 0,
          Number.isFinite(vz) ? vz : 0,
        );
        uvs.push(j / rSegs, t);
      }
    }

    const rowStride = rSegs + 1;
    for (let i = 0; i < tSegs; i++) {
      for (let j = 0; j < rSegs; j++) {
        const a = i * rowStride + j;
        const b = (i + 1) * rowStride + j;
        const c = (i + 1) * rowStride + (j + 1);
        const d = i * rowStride + (j + 1);
        if (outwardNormals) {
          indices.push(a, d, b, d, c, b);
        } else {
          indices.push(a, b, d, b, c, d);
        }
      }
    }

    // Start and end caps
    const startCenterIdx = positions.length / 3;
    const p0 = curve.getPointAt(0);
    positions.push(p0.x, p0.y, p0.z);
    uvs.push(0.5, 0);
    for (let j = 0; j < rSegs; j++) {
      if (outwardNormals) {
        indices.push(startCenterIdx, j, j + 1);
      } else {
        indices.push(startCenterIdx, j + 1, j);
      }
    }

    const endCenterIdx = positions.length / 3;
    const p1 = curve.getPointAt(1);
    positions.push(p1.x, p1.y, p1.z);
    uvs.push(0.5, 1);
    const lastRingOffset = tSegs * rowStride;
    for (let j = 0; j < rSegs; j++) {
      if (outwardNormals) {
        indices.push(endCenterIdx, lastRingOffset + j + 1, lastRingOffset + j);
      } else {
        indices.push(endCenterIdx, lastRingOffset + j, lastRingOffset + j + 1);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    return geom;
  });
}

export function makeSculptedLeaf(
  cacheKey: string,
  options: SculptedLeafOptions,
): THREE.BufferGeometry {
  const {
    length,
    width,
    thickness,
    arch = 0.03,
    twist = 0,
    cup = 0.012,
    widthSegs = 5,
    lengthSegs = 5,
  } = options;

  const sLen = Number.isFinite(length) && length > 0 ? length : 0.2;
  const sWid = Number.isFinite(width) && width > 0 ? width : 0.1;
  const sThk = Number.isFinite(thickness) && thickness > 0 ? thickness : 0.02;
  const segU = Math.min(3, Math.max(2, Math.round(widthSegs)));
  const segV = Math.min(4, Math.max(2, Math.round(lengthSegs)));

  const key = `leaf:${cacheKey}:${sLen.toFixed(3)}:${sWid.toFixed(3)}:${sThk.toFixed(3)}:${arch.toFixed(3)}:${twist.toFixed(3)}:${cup.toFixed(3)}:${segU}:${segV}`;

  return getCachedGeometry(key, () => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const addSurface = (side: 1 | -1) => {
      const baseIdx = positions.length / 3;
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV;
        // Organic leaf width envelope: narrow stem at v=0, belly around v=0.38, tapered tip at v=1
        const silhouette = Math.sin(Math.pow(v, 0.72) * Math.PI) * (0.2 + 0.8 * Math.sin(v * Math.PI));
        const halfW = sWid * 0.5 * Math.max(0.04, silhouette);
        const y = v * sLen;
        const archZ = -arch * v * v;
        const twistAng = twist * v * 8;
        const cosTw = Math.cos(twistAng);
        const sinTw = Math.sin(twistAng);

        for (let iu = 0; iu <= segU; iu++) {
          const u = (iu / segU) * 2 - 1; // -1..1 across blade
          const crossEnv = Math.sqrt(Math.max(0, 1 - u * u));
          const localX = u * halfW;
          const localZ = side * (sThk * 0.5) * crossEnv * (1 - v * 0.45) + cup * (1 - u * u) * Math.sin(v * Math.PI);

          const rx = localX * cosTw - localZ * sinTw;
          const rz = localX * sinTw + localZ * cosTw + archZ;

          positions.push(rx, y, rz);
          uvs.push((u + 1) * 0.5, v);
        }
      }

      const stride = segU + 1;
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = baseIdx + iv * stride + iu;
          const b = a + 1;
          const c = baseIdx + (iv + 1) * stride + iu;
          const d = c + 1;
          if (side === 1) {
            indices.push(a, b, c, b, d, c);
          } else {
            indices.push(a, c, b, b, c, d);
          }
        }
      }
    };

    addSurface(1);
    addSurface(-1);

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    return geom;
  });
}

export function makeSculptedWing(
  cacheKey: string,
  options: SculptedWingOptions,
): THREE.BufferGeometry {
  const {
    span,
    chord,
    thickness,
    sweep = 0.14,
    camber = 0.03,
    dihedral = 0.04,
  } = options;

  const sSpan = Number.isFinite(span) && span > 0 ? span : 0.4;
  const sChord = Number.isFinite(chord) && chord > 0 ? chord : 0.14;
  const sThk = Number.isFinite(thickness) && thickness > 0 ? thickness : 0.02;

  const key = `wing:${cacheKey}:${sSpan.toFixed(3)}:${sChord.toFixed(3)}:${sThk.toFixed(3)}:${sweep.toFixed(3)}:${camber.toFixed(3)}:${dihedral.toFixed(3)}`;

  return getCachedGeometry(key, () => {
    const segSpan = 6;
    const segChord = 4;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const addSurface = (side: 1 | -1) => {
      const baseIdx = positions.length / 3;
      for (let is = 0; is <= segSpan; is++) {
        const u = is / segSpan; // 0 shoulder .. 1 wingtip
        const taper = 1 - Math.pow(u, 1.35) * 0.72;
        const x = u * sSpan;
        const centerY = dihedral * Math.sin(u * Math.PI * 0.75);
        const centerZ = -sweep * Math.pow(u, 1.3);

        for (let ic = 0; ic <= segChord; ic++) {
          const v = ic / segChord; // 0 leading edge .. 1 trailing edge
          const notch = v > 0.65 ? Math.sin(u * Math.PI * 3) * 0.014 : 0;
          const z = centerZ + (0.45 - v) * sChord * taper - notch;
          const airfoilEnv = Math.sin(v * Math.PI);
          const y =
            centerY +
            camber * airfoilEnv * (1 - u * 0.4) +
            side * sThk * 0.5 * airfoilEnv * (1 - u * 0.5);

          positions.push(x, y, z);
          uvs.push(u, v);
        }
      }

      const stride = segChord + 1;
      for (let is = 0; is < segSpan; is++) {
        for (let ic = 0; ic < segChord; ic++) {
          const a = baseIdx + is * stride + ic;
          const b = a + 1;
          const c = baseIdx + (is + 1) * stride + ic;
          const d = c + 1;
          if (side === 1) {
            indices.push(a, c, b, b, c, d);
          } else {
            indices.push(a, b, c, b, d, c);
          }
        }
      }
    };

    addSurface(1);
    addSurface(-1);

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    return geom;
  });
}

export function makeSculptedMitten(
  cacheKey: string,
  rx = 0.045,
  ry = rx * 1.8,
  rz = rx * 0.9,
  sideSign = 1,
): THREE.BufferGeometry {
  const srx = Number.isFinite(rx) && rx > 0 ? rx : 0.045;
  const sry = Number.isFinite(ry) && ry > 0 ? ry : srx * 1.8;
  const srz = Number.isFinite(rz) && rz > 0 ? rz : srx * 0.9;
  const sign = sideSign >= 0 ? 1 : -1;

  const key = `mitten:${cacheKey}:${srx.toFixed(3)}:${sry.toFixed(3)}:${srz.toFixed(3)}:${sign}`;
  return getCachedGeometry(key, () => {
    const geom = new THREE.SphereGeometry(1, 8, 6);
    geom.scale(srx, sry * 0.5, srz);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const thumbPinch = py < 0 && px * sign > 0 ? 1.24 : 1;
      pos.setXYZ(i, px * thumbPinch, py, pz);
    }
    pos.needsUpdate = true;
    return geom;
  });
}

export function buildOrganicTailChain(
  cacheKey: string,
  parentGroup: THREE.Group,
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
    pivot.name = `${cacheKey}_tail_${i + 1}`;
    if (i === 0) {
      pivot.position.set(...startPos);
    } else {
      pivot.position.set(...stepOffset);
    }

    const r = Math.max(0.018, baseRadius * (1 - t * 0.42));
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
