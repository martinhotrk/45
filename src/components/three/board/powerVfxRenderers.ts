import * as THREE from 'three';
import type { PowerVfxInstance } from '../../../types/game';
import {
  clamp01,
  drawBezierArc,
  placeGroundRing,
  placeMote,
  placeSegment,
  placeTorus,
  type PowerVfxPool,
  type VfxPoolCursors,
} from './powerVfxPool';
import { renderBatchFourPowerVfx } from './batchFourVfxRenderers';
import { renderEvolvedPowerVfx } from './evolvedVfxRenderers';

export function renderTransientPowerVfx(
  pool: PowerVfxPool,
  cur: VfxPoolCursors,
  v: PowerVfxInstance,
  t: number,
): void {
  const p = clamp01(v.age / Math.max(0.05, v.duration));
  const fade = p < 0.16 ? p / 0.16 : 1 - (p - 0.16) / 0.84;

  if (renderBatchFourPowerVfx(pool, cur, v, t)) {
    return;
  }
  if (renderEvolvedPowerVfx(pool, cur, v, t)) {
    return;
  }

  switch (v.kind) {
    case 'rede_viva': {
      const rad = v.radius ?? 1.45;
      placeGroundRing(
        pool,
        cur,
        v.x,
        0.035,
        v.z,
        rad * (0.45 + p * 0.55),
        '#22c55e',
        fade * 0.72,
      );
      const rootCount = 6;
      for (let k = 0; k < rootCount; k++) {
        const ang = (k / rootCount) * Math.PI * 2 + p * 0.25;
        const ringR = rad * (0.42 + (k % 2) * 0.3);
        const sprout = p < 0.35 ? p / 0.35 : 1 - Math.max(0, p - 0.65) / 0.35;
        const slot = pool.cones[cur.cIdx++];
        if (slot && sprout > 0.04) {
          slot.mesh.position.set(
            v.x + Math.cos(ang) * ringR,
            0.22 * sprout,
            v.z + Math.sin(ang) * ringR,
          );
          slot.mesh.rotation.set(
            Math.sin(ang) * 0.38,
            -ang,
            -Math.cos(ang) * 0.38,
          );
          slot.mesh.scale.set(0.95, sprout * 1.15, 0.95);
          slot.material.color.set(k % 2 === 0 ? '#78350f' : '#15803d');
          slot.material.opacity = fade * 0.92;
          slot.mesh.visible = true;
        }
      }
      break;
    }
    case 'po_vagaluz': {
      const tx = v.targetX ?? v.x;
      const ty = v.targetY ?? v.y;
      const tz = v.targetZ ?? v.z;
      drawBezierArc(
        pool,
        cur,
        v.x,
        v.y + 0.36,
        v.z,
        tx,
        ty + 0.42,
        tz,
        0.38,
        Math.sin(p * Math.PI * 2) * 0.18,
        0.028 * fade,
        '#f59e0b',
        fade * 0.9,
      );
      placeMote(
        pool,
        cur,
        THREE.MathUtils.lerp(v.x, tx, p),
        THREE.MathUtils.lerp(v.y + 0.36, ty + 0.44, p) + Math.sin(p * Math.PI) * 0.36,
        THREE.MathUtils.lerp(v.z, tz, p),
        1.15 * fade,
        '#fde047',
        fade,
        t * 6,
      );
      break;
    }
    case 'firefly_sparks': {
      const tx = v.targetX ?? v.x;
      const ty = v.targetY ?? v.y;
      const tz = v.targetZ ?? v.z;
      const tip = clamp01(p * 1.45);
      placeSegment(
        pool,
        cur,
        v.x,
        v.y + 0.42,
        v.z,
        THREE.MathUtils.lerp(v.x, tx, tip),
        THREE.MathUtils.lerp(v.y + 0.42, ty + 0.42, tip),
        THREE.MathUtils.lerp(v.z, tz, tip),
        0.032 * fade,
        '#fbbf24',
        fade * 0.95,
      );
      placeMote(
        pool,
        cur,
        tx,
        ty + 0.44,
        tz,
        1.35 * fade,
        '#fef08a',
        fade,
        t * 9,
      );
      break;
    }
    case 'knockback': {
      const ix = v.targetX ?? v.x;
      const iy = v.targetY ?? v.y;
      const iz = v.targetZ ?? v.z;
      const rad = v.radius ?? 1.4;
      const travel = clamp01(p * 2.1);
      const cx = THREE.MathUtils.lerp(v.x, ix, travel);
      const cz = THREE.MathUtils.lerp(v.z, iz, travel);
      const yaw = Math.atan2(ix - v.x, iz - v.z);
      placeTorus(
        pool,
        cur,
        cx,
        v.y + 0.34,
        cz,
        0.22 + travel * 0.2,
        0.7,
        0,
        yaw,
        0,
        '#38bdf8',
        (1 - travel * 0.45) * fade * 0.85,
      );
      placeGroundRing(
        pool,
        cur,
        ix,
        0.036,
        iz,
        rad * (0.28 + p * 0.78),
        '#67e8f9',
        fade * 0.8,
      );
      placeGroundRing(
        pool,
        cur,
        ix,
        0.042,
        iz,
        rad * (0.14 + p * 0.56),
        '#cffafe',
        fade * 0.65,
      );
      for (let d = 0; d < 3; d++) {
        const ang = (d / 3) * Math.PI * 2 + p * 1.4;
        placeMote(
          pool,
          cur,
          ix + Math.cos(ang) * (0.25 + p * 0.65),
          iy + 0.25 + Math.sin(p * Math.PI) * 0.38,
          iz + Math.sin(ang) * (0.25 + p * 0.65),
          0.7 * fade,
          '#67e8f9',
          fade,
        );
      }
      break;
    }
    case 'rasante': {
      const tx = v.targetX ?? v.x;
      const ty = v.targetY ?? v.y;
      const tz = v.targetZ ?? v.z;
      const intensity = v.intensity ?? 0.75;
      const thick = 0.024 + intensity * 0.03;
      const dx = tx - v.x;
      const dz = tz - v.z;
      const dLen = Math.hypot(dx, dz) || 1;
      const px = -dz / dLen;
      const pz = dx / dLen;
      const jit = 0.08 + intensity * 0.09;
      const p1x = THREE.MathUtils.lerp(v.x, tx, 0.33) + px * jit;
      const p1z = THREE.MathUtils.lerp(v.z, tz, 0.33) + pz * jit;
      const p2x = THREE.MathUtils.lerp(v.x, tx, 0.67) - px * jit;
      const p2z = THREE.MathUtils.lerp(v.z, tz, 0.67) - pz * jit;
      const sy = v.y + 0.42;
      const ey = ty + 0.42;
      placeSegment(pool, cur, v.x, sy, v.z, p1x, (sy + ey) * 0.5, p1z, thick, '#facc15', fade);
      placeSegment(pool, cur, p1x, (sy + ey) * 0.5, p1z, p2x, (sy + ey) * 0.5, p2z, thick, '#fef08a', fade);
      placeSegment(pool, cur, p2x, (sy + ey) * 0.5, p2z, tx, ey, tz, thick, '#facc15', fade);
      placeMote(pool, cur, tx, ey, tz, (0.95 + intensity * 0.85) * fade, '#fef08a', fade, t * 14);
      placeGroundRing(pool, cur, v.x, 0.032, v.z, 0.42, '#facc15', fade * 0.6);
      break;
    }
    case 'armor_strip': {
      const tx = v.targetX ?? v.x;
      const ty = v.targetY ?? v.y;
      const tz = v.targetZ ?? v.z;
      placeGroundRing(pool, cur, v.x, 0.038, v.z, 0.35 + p * 1.35, '#4ade80', fade * 0.85);
      placeTorus(
        pool,
        cur,
        THREE.MathUtils.lerp(v.x, tx, clamp01(p * 1.4)),
        v.y + 0.44,
        THREE.MathUtils.lerp(v.z, tz, clamp01(p * 1.4)),
        0.24 + p * 0.34,
        0.65,
        0,
        Math.atan2(tx - v.x, tz - v.z),
        0,
        '#4ade80',
        fade * 0.85,
      );
      for (let s = 0; s < 4; s++) {
        const ang = (s / 4) * Math.PI * 2 + 0.5;
        placeMote(
          pool,
          cur,
          tx + Math.cos(ang) * (0.18 + p * 0.55),
          ty + 0.38 + Math.sin(p * Math.PI) * 0.45,
          tz + Math.sin(ang) * (0.18 + p * 0.55),
          0.85 * fade,
          s % 2 === 0 ? '#facc15' : '#94a3b8',
          fade,
          t * 8 + s,
        );
      }
      break;
    }
    case 'vento_favor': {
      const tx = v.targetX ?? v.x;
      const ty = v.targetY ?? v.y;
      const tz = v.targetZ ?? v.z;
      drawBezierArc(
        pool,
        cur,
        v.x,
        v.y + 0.44,
        v.z,
        tx,
        ty + 0.44,
        tz,
        0.46,
        0.24 * Math.sin(p * Math.PI),
        0.025 * fade,
        '#34d399',
        fade * 0.85,
      );
      placeMote(
        pool,
        cur,
        THREE.MathUtils.lerp(v.x, tx, p),
        THREE.MathUtils.lerp(v.y + 0.5, ty + 0.55, p) + Math.sin(p * Math.PI) * 0.35,
        THREE.MathUtils.lerp(v.z, tz, p),
        0.9 * fade,
        '#a7f3d0',
        fade,
        t * 5,
      );
      break;
    }
    case 'rescue_lasso': {
      const ox = v.originX ?? v.x;
      const oy = v.originY ?? v.y;
      const oz = v.originZ ?? v.z;
      const tx = v.targetX ?? v.x;
      const ty = v.targetY ?? v.y;
      const tz = v.targetZ ?? v.z;
      const glide = clamp01(p / 0.76);
      const eased = 1 - Math.pow(1 - glide, 3);
      const allyX = THREE.MathUtils.lerp(ox, tx, eased);
      const allyY = THREE.MathUtils.lerp(oy, ty, eased) + Math.sin(glide * Math.PI) * 0.22;
      const allyZ = THREE.MathUtils.lerp(oz, tz, eased);

      placeGroundRing(pool, cur, tx, 0.036, tz, 0.52, '#2DD4BF', fade * 0.88);
      if (glide < 0.92) {
        placeGroundRing(pool, cur, ox, 0.032, oz, 0.44, '#94a3b8', (1 - glide) * 0.65);
      }

      const recoil = p > 0.76 ? (p - 0.76) / 0.24 : 0;
      const endX = THREE.MathUtils.lerp(allyX, v.x, recoil);
      const endY = THREE.MathUtils.lerp(allyY + 0.38, v.y + 0.42, recoil);
      const endZ = THREE.MathUtils.lerp(allyZ, v.z, recoil);
      drawBezierArc(pool, cur, v.x, v.y + 0.42, v.z, endX, endY, endZ, 0.18, 0.14, 0.024, '#2DD4BF', fade * 0.95);
      drawBezierArc(pool, cur, v.x, v.y + 0.4, v.z, endX, endY - 0.03, endZ, 0.14, -0.14, 0.022, '#FB7185', fade * 0.92);
      if (recoil < 0.5) {
        placeTorus(pool, cur, allyX, allyY + 0.36, allyZ, 0.34, 0.75, Math.PI / 2, 0, 0, '#2DD4BF', fade * 0.85);
      }
      break;
    }
    case 'gravity_call': {
      const rad = v.radius ?? 2.75;
      placeGroundRing(pool, cur, v.x, 0.038, v.z, rad * (0.22 + p * 0.82), '#93C5FD', fade * 0.85);
      placeTorus(pool, cur, v.x, v.y + 0.1, v.z, 0.3 + p * 0.45, 0.65, Math.PI / 2, 0, 0, '#c4b5fd', fade * 0.75);
      break;
    }
    case 'veu': {
      const tx = v.targetX ?? v.x;
      const ty = v.targetY ?? v.y;
      const tz = v.targetZ ?? v.z;
      const rad = v.radius ?? 1.45;
      placeGroundRing(pool, cur, tx, 0.034, tz, rad * (0.35 + p * 0.7), '#60a5fa', fade * 0.78);
      drawBezierArc(
        pool,
        cur,
        v.x,
        v.y + 0.44,
        v.z,
        tx,
        ty + 0.2,
        tz,
        0.32,
        Math.cos(p * Math.PI * 2) * 0.18,
        0.024 * fade,
        '#93c5fd',
        fade * 0.78,
      );
      break;
    }
    case 'berranteiro_pulse': {
      const rad = v.radius ?? 1.8;
      placeGroundRing(
        pool,
        cur,
        v.x,
        0.036,
        v.z,
        rad * (0.28 + p * 0.74),
        '#f59e0b',
        fade * 0.88,
      );
      placeGroundRing(
        pool,
        cur,
        v.x,
        0.042,
        v.z,
        rad * (0.14 + p * 0.62),
        '#c084fc',
        fade * 0.78,
      );
      placeTorus(
        pool,
        cur,
        v.x,
        v.y + 0.46,
        v.z,
        0.3 + p * rad * 0.68,
        0.55,
        Math.PI / 2,
        t * 2,
        0,
        '#fbbf24',
        fade * 0.72,
      );
      for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2 + p * 0.9;
        placeMote(
          pool,
          cur,
          v.x + Math.cos(ang) * (0.25 + p * rad * 0.55),
          v.y + 0.44 + Math.sin(p * Math.PI) * 0.24,
          v.z + Math.sin(ang) * (0.25 + p * rad * 0.55),
          0.72 * fade,
          k % 2 === 0 ? '#fde047' : '#d8b4fe',
          fade,
          t * 6 + k,
        );
      }
      break;
    }
    case 'quebra_selo_pulse': {
      const rad = v.radius ?? 1.8;
      placeGroundRing(
        pool,
        cur,
        v.x,
        0.038,
        v.z,
        rad * (0.24 + p * 0.78),
        '#a855f7',
        fade * 0.86,
      );
      placeGroundRing(
        pool,
        cur,
        v.x,
        0.044,
        v.z,
        rad * (0.16 + p * 0.64),
        '#fbbf24',
        fade * 0.78,
      );
      placeTorus(
        pool,
        cur,
        v.x,
        v.y + 0.44,
        v.z,
        0.28 + p * rad * 0.62,
        0.65,
        Math.PI / 2,
        -t * 3,
        0,
        '#e8a828',
        fade * 0.75,
      );
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2 - p * 1.1;
        placeMote(
          pool,
          cur,
          v.x + Math.cos(ang) * (0.2 + p * 0.95),
          v.y + 0.48 + Math.sin(p * Math.PI) * 0.42,
          v.z + Math.sin(ang) * (0.2 + p * 0.95),
          0.8 * fade,
          k % 2 === 0 ? '#fde047' : '#c084fc',
          fade,
          t * 9 + k,
        );
      }
      break;
    }
    case 'escudeco_block': {
      const bx = v.targetX ?? v.x;
      const by = v.targetY ?? v.y;
      const bz = v.targetZ ?? v.z;
      placeGroundRing(pool, cur, v.x, 0.035, v.z, 0.44 + p * 0.35, '#fbbf24', fade * 0.8);
      placeMote(pool, cur, bx, by + 0.44, bz, 1.15 * fade, '#fef08a', fade, t * 12);
      for (let s = 0; s < 3; s++) {
        const ang = (s / 3) * Math.PI * 2 + p * 1.8;
        placeMote(
          pool,
          cur,
          bx + Math.cos(ang) * (0.16 + p * 0.28),
          by + 0.42 + Math.sin(p * Math.PI) * 0.22,
          bz + Math.sin(ang) * (0.16 + p * 0.28),
          0.62 * fade,
          '#f59e0b',
          fade,
          t * 8,
        );
      }
      break;
    }
    case 'escudeco_shatter': {
      placeGroundRing(pool, cur, v.x, 0.036, v.z, 0.36 + p * 0.65, '#f59e0b', fade * 0.82);
      for (let s = 0; s < 6; s++) {
        const ang = (s / 6) * Math.PI * 2 + 0.3;
        const spread = 0.22 + p * 0.65;
        placeMote(
          pool,
          cur,
          v.x + Math.cos(ang) * spread,
          v.y + 0.52 * (1 - p * 0.72) + Math.sin(p * Math.PI) * 0.26,
          v.z + Math.sin(ang) * spread,
          0.85 * fade,
          s % 2 === 0 ? '#facc15' : '#94a3b8',
          fade,
          t * 10 + s,
        );
      }
      break;
    }
    case 'flecha_travessia': {
      const ix = v.originX ?? v.targetX ?? v.x;
      const iy = v.originY ?? v.y;
      const iz = v.originZ ?? v.targetZ ?? v.z;
      const ex = v.targetX ?? ix;
      const ey = v.targetY ?? iy;
      const ez = v.targetZ ?? iz;
      const shootT = clamp01(p * 2.5);
      const curX = THREE.MathUtils.lerp(v.x, ex, shootT);
      const curY = THREE.MathUtils.lerp(v.y, ey, shootT);
      const curZ = THREE.MathUtils.lerp(v.z, ez, shootT);

      // Carga e brilho na ponta junto ao arco
      placeGroundRing(pool, cur, v.x, 0.036, v.z, 0.36 + p * 0.42, '#E8A317', fade * 0.8);
      for (let c = 0; c < 3; c++) {
        const ang = (c / 3) * Math.PI * 2 + p * 2.2;
        placeMote(
          pool,
          cur,
          v.x + Math.cos(ang) * (0.28 * (1 - p * 0.5)),
          v.y + 0.1 + Math.sin(p * Math.PI) * 0.25,
          v.z + Math.sin(ang) * (0.28 * (1 - p * 0.5)),
          0.75 * fade,
          c % 2 === 0 ? '#fde047' : '#B9A5E8',
          fade,
          t * 10 + c,
        );
      }

      // Disparo reto dourado + halo lavanda da Travessia
      placeSegment(pool, cur, v.x, v.y, v.z, curX, curY, curZ, 0.045 * fade, '#fde047', fade);
      placeSegment(pool, cur, v.x, v.y, v.z, curX, curY, curZ, 0.095 * fade, '#B9A5E8', fade * 0.55);
      placeMote(pool, cur, curX, curY, curZ, 1.35 * fade, '#fef08a', fade, t * 16);

      // Impactos & marcas no trajeto reto
      if (p > 0.14) {
        const hitFade = clamp01(1 - (p - 0.14) / 0.86);
        placeGroundRing(pool, cur, ix, 0.036, iz, 0.42 + p * 0.48, '#B9A5E8', hitFade * 0.82);
        placeMote(pool, cur, ix, iy, iz, 1.1 * hitFade, '#fde047', hitFade, t * 12);
        if ((v.intensity ?? 0) > 0) {
          const midX = (ix + ex) * 0.5;
          const midY = (iy + ey) * 0.5;
          const midZ = (iz + ez) * 0.5;
          placeMote(pool, cur, midX, midY, midZ, 0.9 * hitFade, '#d8b4fe', hitFade, t * 11);
        }
      }
      break;
    }
    case 'desatador_break': {
      placeGroundRing(pool, cur, v.x, 0.034, v.z, 0.34 + p * 0.52, '#c084fc', fade * 0.75);
      for (let s = 0; s < 4; s++) {
        const ang = (s / 4) * Math.PI * 2 + p * 1.2;
        const rOut = 0.22 + p * 0.42;
        placeSegment(
          pool,
          cur,
          v.x + Math.cos(ang) * 0.16,
          v.y + 0.28,
          v.z + Math.sin(ang) * 0.16,
          v.x + Math.cos(ang) * rOut,
          v.y + 0.16 + Math.sin(p * Math.PI) * 0.22,
          v.z + Math.sin(ang) * rOut,
          0.022 * fade,
          s % 2 === 0 ? '#d8b4fe' : '#86efac',
          fade * 0.85,
        );
      }
      break;
    }
  }
}
