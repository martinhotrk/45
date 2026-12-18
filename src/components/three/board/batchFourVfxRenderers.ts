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

export function renderBatchFourPowerVfx(
  pool: PowerVfxPool,
  cur: VfxPoolCursors,
  v: PowerVfxInstance,
  t: number,
): boolean {
  const p = clamp01(v.age / Math.max(0.05, v.duration));
  const fade = p < 0.16 ? p / 0.16 : 1 - (p - 0.16) / 0.84;

  switch (v.kind) {
    case 'swarm_harvest': {
      const rad = v.radius ?? 1.75;
      placeGroundRing(pool, cur, v.x, 0.036, v.z, rad * (0.4 + p * 0.6), '#4ade80', fade * 0.8);
      placeGroundRing(pool, cur, v.x, 0.042, v.z, rad * (0.25 + p * 0.5), '#F5D033', fade * 0.72);
      for (let b = 0; b < 5; b++) {
        const ang = (b / 5) * Math.PI * 2 + p * 4.5;
        const r = rad * (0.3 + 0.35 * Math.sin(p * Math.PI));
        placeMote(
          pool,
          cur,
          v.x + Math.cos(ang) * r,
          v.y + 0.35 + Math.sin(p * Math.PI * 2 + b) * 0.25,
          v.z + Math.sin(ang) * r,
          0.78 * fade,
          b % 2 === 0 ? '#F5D033' : '#ec4899',
          fade,
          t * 8 + b,
        );
      }
      return true;
    }
    case 'nectar_collect': {
      const lift = p * 0.65;
      placeGroundRing(pool, cur, v.x, 0.04, v.z, 0.48 + p * 0.42, '#F5D033', fade * 0.85);
      for (let d = 0; d < 3; d++) {
        const ang = (d / 3) * Math.PI * 2 + t * 3;
        placeMote(
          pool,
          cur,
          v.x + Math.cos(ang) * 0.24,
          v.y + lift + d * 0.08,
          v.z + Math.sin(ang) * 0.24,
          0.95 * fade,
          '#fde047',
          fade,
          t * 7,
        );
      }
      return true;
    }
    case 'wax_shield': {
      const tx = v.targetX ?? v.x;
      const ty = v.targetY ?? v.y;
      const tz = v.targetZ ?? v.z;
      // 1. Preparação: favo de cera dourada em Melírio
      if (p < 0.32) {
        placeMote(pool, cur, v.x, v.y + 0.15, v.z, 1.0 * (1 - p / 0.32), '#F5D033', fade, t * 8);
      }
      // 2. Fita de cera dourada + abelhas até o aliado
      drawBezierArc(
        pool,
        cur,
        v.x,
        v.y,
        v.z,
        tx,
        ty,
        tz,
        0.38,
        0.16 * Math.sin(p * Math.PI),
        0.028 * fade,
        '#F5D033',
        fade * 0.9,
      );
      const beeT = clamp01(p * 1.45);
      placeMote(
        pool,
        cur,
        THREE.MathUtils.lerp(v.x, tx, beeT),
        THREE.MathUtils.lerp(v.y, ty, beeT) + Math.sin(beeT * Math.PI) * 0.38,
        THREE.MathUtils.lerp(v.z, tz, beeT),
        0.78 * fade,
        '#E6A820',
        fade,
        t * 12,
      );
      // 3. Cúpula hexagonal âmbar-dourada no aliado
      placeGroundRing(pool, cur, tx, 0.036, tz, 0.5 + p * 0.28, '#F5D033', fade * 0.85);
      placeTorus(pool, cur, tx, ty, tz, 0.46, 0.72, Math.PI / 2, t * 2.4, 0, '#E6A820', fade * 0.86);
      placeTorus(pool, cur, tx, ty + 0.18, tz, 0.34, 0.6, Math.PI / 2, -t * 2.0, 0, '#fef08a', fade * 0.72);
      return true;
    }
    case 'tide_wave': {
      const tx = v.targetX ?? v.x;
      const ty = v.targetY ?? v.y;
      const tz = v.targetZ ?? v.z;
      const rad = v.radius ?? 1.85;
      const prog = clamp01(p * 1.4);
      const wx = THREE.MathUtils.lerp(v.x, tx, prog);
      const wz = THREE.MathUtils.lerp(v.z, tz, prog);
      const yaw = Math.atan2(tx - v.x, tz - v.z);
      placeTorus(pool, cur, wx, v.y * 0.7 + ty * 0.3, wz, 0.32 + prog * 0.45, 0.85, 0, yaw, 0, '#2ABDB4', fade * 0.9);
      placeGroundRing(pool, cur, tx, 0.038, tz, rad * (0.25 + p * 0.8), '#7EE2D8', fade * 0.86);
      placeGroundRing(pool, cur, tx, 0.044, tz, rad * (0.14 + p * 0.56), '#cffafe', fade * 0.7);
      for (let w = 0; w < 4; w++) {
        const ang = (w / 4) * Math.PI * 2 + p * 2.0;
        placeMote(
          pool,
          cur,
          tx + Math.cos(ang) * (0.25 + p * rad * 0.55),
          ty + 0.28 + Math.sin(p * Math.PI) * 0.36,
          tz + Math.sin(ang) * (0.25 + p * rad * 0.55),
          0.78 * fade,
          '#7EE2D8',
          fade,
        );
      }
      return true;
    }
    case 'wet_shock': {
      placeGroundRing(pool, cur, v.x, 0.042, v.z, (v.radius ?? 1.0) * (0.35 + p * 0.7), '#facc15', fade * 0.92);
      for (let z = 0; z < 4; z++) {
        const ang = (z / 4) * Math.PI * 2 + 0.4;
        placeSegment(
          pool,
          cur,
          v.x,
          v.y + 0.25,
          v.z,
          v.x + Math.cos(ang) * (0.45 + p * 0.35),
          v.y + 0.08 + (z % 2) * 0.28,
          v.z + Math.sin(ang) * (0.45 + p * 0.35),
          0.028 * fade,
          '#fef08a',
          fade,
        );
      }
      return true;
    }
    case 'wet_freeze': {
      placeGroundRing(pool, cur, v.x, 0.04, v.z, (v.radius ?? 0.95) * (0.4 + p * 0.55), '#bae6fd', fade * 0.9);
      for (let c = 0; c < 4; c++) {
        const ang = (c / 4) * Math.PI * 2 + 0.25;
        const slot = pool.cones[cur.cIdx++];
        if (slot) {
          slot.mesh.position.set(v.x + Math.cos(ang) * 0.24, v.y - 0.15, v.z + Math.sin(ang) * 0.24);
          slot.mesh.rotation.set(Math.sin(ang) * 0.25, ang, -Math.cos(ang) * 0.25);
          slot.mesh.scale.set(0.9, 1.35 * fade, 0.9);
          slot.material.color.set('#7dd3fc');
          slot.material.opacity = fade * 0.85;
          slot.mesh.visible = true;
        }
      }
      return true;
    }
    case 'whirlpool': {
      const rad = v.radius ?? 2.0;
      const ox = v.originX ?? v.x;
      const oy = v.originY ?? v.y + 0.35;
      const oz = v.originZ ?? v.z;
      // 1+2. Fitas de água até o vórtice + anéis turquesa giratórios
      drawBezierArc(pool, cur, ox, oy, oz, v.x, v.y + 0.12, v.z, 0.34, 0.18, 0.024 * fade, '#7EE2D8', fade * 0.82);
      placeGroundRing(pool, cur, v.x, 0.036, v.z, rad * (0.95 - p * 0.32), '#2ABDB4', fade * 0.88);
      placeGroundRing(pool, cur, v.x, 0.042, v.z, rad * (0.62 - p * 0.26), '#7EE2D8', fade * 0.82);
      placeTorus(pool, cur, v.x, 0.22, v.z, rad * 0.42, 0.72, Math.PI / 2, t * 5.6, 0, '#67e8f9', fade * 0.88);
      for (let w = 0; w < 3; w++) {
        const ang = t * 5.2 + (w / 3) * Math.PI * 2;
        const rSpiral = rad * (0.58 - p * 0.3);
        placeMote(pool, cur, v.x + Math.cos(ang) * rSpiral, 0.24, v.z + Math.sin(ang) * rSpiral, 0.72 * fade, '#cffafe', fade, ang);
      }
      return true;
    }
    case 'alchemy_splash': {
      const ox = v.originX ?? v.x;
      const oy = v.originY ?? v.y + 0.4;
      const oz = v.originZ ?? v.z;
      const rad = v.radius ?? 1.8;
      drawBezierArc(pool, cur, ox, oy, oz, v.x, v.y + 0.1, v.z, 0.48, 0.15, 0.025 * fade, v.color, fade * 0.85);
      placeGroundRing(pool, cur, v.x, 0.038, v.z, rad * (0.28 + p * 0.75), v.color, fade * 0.88);
      for (let d = 0; d < 4; d++) {
        const ang = (d / 4) * Math.PI * 2 + p * 1.6;
        placeMote(
          pool,
          cur,
          v.x + Math.cos(ang) * (0.2 + p * rad * 0.5),
          v.y + 0.18 + Math.sin(p * Math.PI) * 0.38,
          v.z + Math.sin(ang) * (0.2 + p * rad * 0.5),
          0.85 * fade,
          v.color,
          fade,
          t * 7 + d,
        );
      }
      return true;
    }
    case 'catalyst_bench': {
      const tx = v.targetX ?? v.x;
      const tz = v.targetZ ?? v.z;
      // 1+2. Vapor catalítico turquesa (#2ABDB4) & ouro (#fbbf24) conforme folha do Alquimista
      placeGroundRing(pool, cur, v.x, 0.038, v.z, (v.radius ?? 2.4) * (0.28 + p * 0.66), '#2ABDB4', fade * 0.84);
      placeTorus(pool, cur, v.x, v.y + 0.24, v.z, 0.56, 0.78, Math.PI / 2, t * 4.4, 0, '#fbbf24', fade * 0.9);
      placeTorus(pool, cur, v.x, v.y + 0.42, v.z, 0.42, 0.65, Math.PI / 2, -t * 3.8, 0, '#2ABDB4', fade * 0.82);
      for (let vIdx = 0; vIdx < 4; vIdx++) {
        const ang = t * 4.2 + (vIdx / 4) * Math.PI * 2;
        placeMote(
          pool,
          cur,
          v.x + Math.cos(ang) * (0.35 + p * 0.55),
          v.y + 0.35 + p * 0.45,
          v.z + Math.sin(ang) * (0.35 + p * 0.55),
          0.85 * fade,
          vIdx % 2 === 0 ? '#2ABDB4' : '#fbbf24',
          fade,
          t * 8,
        );
      }
      placeGroundRing(pool, cur, tx, 0.04, tz, 0.45 + p * 1.15, '#2ABDB4', fade * 0.78);
      return true;
    }
    case 'target_mark': {
      placeGroundRing(pool, cur, v.x, 0.044, v.z, 0.58 * (1.2 - p * 0.35), '#E8A317', fade * 0.9);
      placeTorus(pool, cur, v.x, v.y, v.z, 0.32, 0.72, Math.PI / 2, t * 4.5, 0, '#E8A317', fade * 0.95);
      placeMote(pool, cur, v.x, v.y + 0.12, v.z, 0.95 * fade, '#C7E8FA', fade, t * 8);
      return true;
    }
    case 'shadow_camouflage': {
      const slot = pool.mists[cur.sIdx++];
      if (slot) {
        slot.mesh.position.set(v.x, v.y, v.z);
        slot.mesh.rotation.y = t * 2.2;
        const sc = (v.radius ?? 1.15) * (0.7 + p * 0.5);
        slot.mesh.scale.set(sc, 1.05, sc);
        slot.material.color.set('#6366f1');
        slot.material.opacity = fade * 0.42;
        slot.mesh.visible = true;
      }
      placeGroundRing(pool, cur, v.x, 0.036, v.z, (v.radius ?? 1.15) * (0.35 + p * 0.65), '#818cf8', fade * 0.82);
      return true;
    }
    case 'shadow_crit': {
      const tx = v.targetX ?? v.x;
      const ty = v.targetY ?? v.y;
      const tz = v.targetZ ?? v.z;
      placeSegment(pool, cur, v.x, v.y, v.z, tx, ty, tz, 0.045 * fade, '#a855f7', fade * 0.92);
      placeSegment(pool, cur, tx - 0.38, ty + 0.34, tz - 0.15, tx + 0.38, ty - 0.24, tz + 0.15, 0.034 * fade, '#C7E8FA', fade);
      placeMote(pool, cur, tx, ty, tz, 1.4 * fade, '#E8A317', fade, t * 14);
      return true;
    }
    case 'prism_wire': {
      const tx = v.targetX ?? v.x;
      const ty = v.targetY ?? v.y;
      const tz = v.targetZ ?? v.z;
      // 1+2. Estacas facetadas + fio prismático ciano/lavanda esticado
      placeSegment(pool, cur, v.x, v.y, v.z, tx, ty, tz, 0.038 * fade, v.color || '#C7E8FA', fade * 0.96);
      placeSegment(pool, cur, v.x, v.y + 0.04, v.z, tx, ty + 0.04, tz, 0.022 * fade, '#B9A5E8', fade * 0.85);
      // 3. Corte em X ciano-lavanda + estilhaços prismáticos no alvo
      placeSegment(pool, cur, tx - 0.34, ty + 0.28, tz - 0.14, tx + 0.34, ty - 0.2, tz + 0.14, 0.026 * fade, '#C7E8FA', fade * 0.92);
      placeSegment(pool, cur, tx - 0.34, ty - 0.2, tz + 0.14, tx + 0.34, ty + 0.28, tz - 0.14, 0.026 * fade, '#B9A5E8', fade * 0.92);
      placeMote(pool, cur, tx, ty, tz, 1.05 * fade, '#E8A317', fade, t * 12);
      return true;
    }
    default:
      return false;
  }
}
