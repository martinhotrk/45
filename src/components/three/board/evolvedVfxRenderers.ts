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

export function renderEvolvedPowerVfx(
  pool: PowerVfxPool,
  cur: VfxPoolCursors,
  v: PowerVfxInstance,
  t: number,
): boolean {
  const p = clamp01(v.age / Math.max(0.05, v.duration));
  const fade = p < 0.16 ? p / 0.16 : 1 - (p - 0.16) / 0.84;
  const tx = v.targetX ?? v.x;
  const ty = v.targetY ?? v.y;
  const tz = v.targetZ ?? v.z;

  switch (v.kind) {
    case 'semente_marcadora': {
      // 1. Preparação: esporos limão-ouro na mão de Cipoalho
      if (p < 0.35) {
        const prepFade = (1 - p / 0.35) * fade;
        placeMote(pool, cur, v.x, v.y + 0.14, v.z, 1.15 * prepFade, '#fde047', prepFade, t * 8);
      }
      // 2. Execução: semente voa em arco até o alvo único
      const flight = clamp01(p / 0.55);
      drawBezierArc(pool, cur, v.x, v.y, v.z, tx, ty, tz, 0.42, 0.14, 0.024 * fade, '#84cc16', fade * 0.85);
      placeMote(
        pool,
        cur,
        THREE.MathUtils.lerp(v.x, tx, flight),
        THREE.MathUtils.lerp(v.y, ty, flight) + Math.sin(flight * Math.PI) * 0.42,
        THREE.MathUtils.lerp(v.z, tz, flight),
        1.25 * fade,
        '#fde047',
        fade,
        t * 10,
      );
      // 3. Resultado: broto verde + esporos dourados no alvo
      if (p >= 0.42) {
        const res = clamp01((p - 0.42) / 0.58);
        const sproutFade = fade * (1 - res * 0.25);
        placeGroundRing(pool, cur, tx, 0.038, tz, 0.42 + res * 0.36, '#84cc16', sproutFade * 0.85);
        for (let k = 0; k < 3; k++) {
          const ang = (k / 3) * Math.PI * 2 + 0.4;
          const slot = pool.cones[cur.cIdx++];
          if (slot) {
            slot.mesh.position.set(tx + Math.cos(ang) * 0.16, ty + 0.18, tz + Math.sin(ang) * 0.16);
            slot.mesh.rotation.set(Math.sin(ang) * 0.5, -ang, -Math.cos(ang) * 0.5);
            slot.mesh.scale.set(0.85, 0.95 * sproutFade, 0.85);
            slot.material.color.set(k === 0 ? '#84cc16' : '#4ade80');
            slot.material.opacity = sproutFade * 0.92;
            slot.mesh.visible = true;
          }
        }
        placeMote(pool, cur, tx, ty + 0.34, tz, 1.0 * sproutFade, '#fde047', sproutFade, t * 7);
      }
      return true;
    }

    case 'farol_brasa': {
      const dx = tx - v.x;
      const dz = tz - v.z;
      const yaw = Math.atan2(dx, dz);
      const coneRange = v.radius ?? 2.95;
      // 1. Preparação: faíscas na lanterna
      for (let k = 0; k < 3; k++) {
        const ang = t * 5 + (k / 3) * Math.PI * 2;
        placeMote(
          pool,
          cur,
          v.x + Math.cos(ang) * 0.22,
          v.y + 0.05 + k * 0.06,
          v.z + Math.sin(ang) * 0.22,
          0.75 * fade,
          k === 0 ? '#fef08a' : '#f97316',
          fade,
          t * 9,
        );
      }
      // 2. Execução: facho cônico âmbar-dourado projetado à frente
      const beamLen = coneRange * (0.45 + clamp01(p * 1.8) * 0.55);
      const spreadAngles = [-0.42, -0.18, 0, 0.18, 0.42];
      for (let b = 0; b < spreadAngles.length; b++) {
        const a = yaw + spreadAngles[b];
        const ex = v.x + Math.sin(a) * beamLen;
        const ez = v.z + Math.cos(a) * beamLen;
        const col = b === 2 ? '#fef08a' : b === 1 || b === 3 ? '#fbbf24' : '#f97316';
        placeSegment(pool, cur, v.x, v.y, v.z, ex, ty, ez, (b === 2 ? 0.055 : 0.036) * fade, col, fade * 0.86);
      }
      // 3. Resultado: brasas na ponta do facho
      placeGroundRing(pool, cur, tx, 0.038, tz, 0.65 + p * 0.55, '#fbbf24', fade * 0.72);
      return true;
    }

    case 'escotilha_blindada': {
      const yaw = Math.atan2(tx - v.x, tz - v.z);
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      // 1. Preparação + 2. Cúpula de aço prata com aro dourado erguida à frente
      placeMote(pool, cur, v.x, v.y + 0.48, v.z, 0.9 * fade, '#E8A317', fade, t * 10);
      placeTorus(pool, cur, v.x + fx * 0.46, v.y, v.z + fz * 0.46, 0.48, 0.9, 0, yaw, 0, '#E8A317', fade * 0.92);
      placeTorus(pool, cur, v.x + fx * 0.42, v.y, v.z + fz * 0.42, 0.36, 1.15, 0, yaw, 0, '#cbd5e1', fade * 0.84);
      placeGroundRing(pool, cur, v.x, 0.034, v.z, 0.62 + p * 0.25, '#E8A317', fade * 0.75);
      return true;
    }

    case 'escotilha_deflect': {
      placeTorus(pool, cur, v.x, v.y + 0.05, v.z, 0.46 + p * 0.22, 0.85, Math.PI / 2, t * 3, 0, '#E8A317', fade * 0.95);
      for (let s = 0; s < 4; s++) {
        const ang = (s / 4) * Math.PI * 2 + p * 1.6;
        placeMote(
          pool,
          cur,
          v.x + Math.cos(ang) * (0.3 + p * 0.65),
          v.y + 0.24 + Math.sin(p * Math.PI) * 0.35,
          v.z + Math.sin(ang) * (0.3 + p * 0.65),
          0.95 * fade,
          s % 2 === 0 ? '#fef08a' : '#94a3b8',
          fade,
          t * 12,
        );
      }
      return true;
    }

    case 'casco_ressonante': {
      const rad = v.radius ?? 1.85;
      // 1. Espiral dorsal ciano + 2. Cúpula e anéis concêntricos sônicos
      placeMote(pool, cur, v.x, v.y + 0.3, v.z, 1.1 * fade, '#67e8f9', fade, t * 8);
      placeGroundRing(pool, cur, v.x, 0.036, v.z, rad * (0.25 + p * 0.75), '#38bdf8', fade * 0.85);
      placeGroundRing(pool, cur, v.x, 0.042, v.z, rad * (0.12 + p * 0.55), '#67e8f9', fade * 0.76);
      placeTorus(pool, cur, v.x, v.y + 0.06, v.z, 0.42 + p * 0.36, 0.8, Math.PI / 2, -t * 3.5, 0, '#67e8f9', fade * 0.85);
      return true;
    }

    case 'casco_deflect': {
      placeTorus(pool, cur, v.x, v.y + 0.05, v.z, 0.48 + p * 0.25, 0.8, Math.PI / 2, -t * 4, 0, '#67e8f9', fade * 0.92);
      for (let s = 0; s < 4; s++) {
        const ang = (s / 4) * Math.PI * 2 + p * 2.2;
        placeMote(
          pool,
          cur,
          v.x + Math.cos(ang) * (0.28 + p * 0.6),
          v.y + 0.25 + Math.sin(p * Math.PI) * 0.32,
          v.z + Math.sin(ang) * (0.28 + p * 0.6),
          0.85 * fade,
          s % 2 === 0 ? '#a5f3fc' : '#38bdf8',
          fade,
          t * 10,
        );
      }
      return true;
    }

    case 'baqueta_sismica': {
      const rad = v.radius ?? 2.35;
      // 1. Preparação: faíscas das baquetas erguidas
      if (p < 0.28) {
        const upFade = (1 - p / 0.28) * fade;
        placeMote(pool, cur, v.x - 0.18, v.y + 0.82, v.z, 0.9 * upFade, '#fde047', upFade, t * 10);
        placeMote(pool, cur, v.x + 0.18, v.y + 0.82, v.z, 0.9 * upFade, '#E8A317', upFade, -t * 10);
      }
      // 2. Execução: ondas sísmicas douradas em anéis concêntricos amplos
      placeGroundRing(pool, cur, v.x, 0.036, v.z, rad * (0.22 + p * 0.82), '#E8A317', fade * 0.92);
      placeGroundRing(pool, cur, v.x, 0.042, v.z, rad * (0.12 + p * 0.64), '#f59e0b', fade * 0.85);
      placeGroundRing(pool, cur, v.x, 0.048, v.z, rad * (0.08 + p * 0.42), '#fef08a', fade * 0.78);
      for (let d = 0; d < 4; d++) {
        const ang = (d / 4) * Math.PI * 2 + p * 0.8;
        placeMote(
          pool,
          cur,
          v.x + Math.cos(ang) * (0.35 + p * rad * 0.55),
          v.y + 0.16 + Math.sin(p * Math.PI) * 0.35,
          v.z + Math.sin(ang) * (0.35 + p * rad * 0.55),
          0.75 * fade,
          '#fbbf24',
          fade,
        );
      }
      return true;
    }

    case 'brisa_desvio': {
      // 1. Preparação: notas e espiral esmeralda + 2. Fita de vento varrendo ao aliado
      drawBezierArc(pool, cur, v.x, v.y, v.z, tx, ty, tz, 0.52, 0.28 * Math.sin(p * Math.PI), 0.03 * fade, '#34d399', fade * 0.92, 4);
      drawBezierArc(pool, cur, v.x, v.y - 0.08, v.z, tx, ty - 0.05, tz, 0.36, -0.22 * Math.sin(p * Math.PI), 0.02 * fade, '#a7f3d0', fade * 0.85, 4);
      placeGroundRing(pool, cur, tx, 0.038, tz, 0.45 + p * 0.35, '#34d399', fade * 0.82);
      placeMote(pool, cur, v.x, v.y + 0.35, v.z, 0.85 * fade, '#a7f3d0', fade, t * 7);
      return true;
    }

    case 'brisa_deflect': {
      placeTorus(pool, cur, v.x, v.y + 0.04, v.z, 0.46 + p * 0.25, 0.75, Math.PI / 2 + 0.25, t * 5, 0, '#34d399', fade * 0.92);
      placeMote(pool, cur, v.x + Math.cos(p * 6) * 0.42, v.y + 0.28, v.z + Math.sin(p * 6) * 0.42, 0.9 * fade, '#a7f3d0', fade, t * 12);
      return true;
    }

    case 'nuvem_orvalho': {
      // 1. Preparação: faíscas ciano claro + 2. Corrente de névoa envolve o aliado
      placeMote(pool, cur, v.x, v.y + 0.35, v.z, 0.9 * fade, '#e0f2fe', fade, t * 5);
      drawBezierArc(pool, cur, v.x, v.y, v.z, tx, ty, tz, 0.32, 0.14 * Math.cos(p * Math.PI), 0.045 * fade, '#bae6fd', fade * 0.72);
      const mist = pool.mists[cur.sIdx++];
      if (mist) {
        mist.mesh.position.set(tx, ty - 0.08, tz);
        mist.mesh.rotation.y = t * 1.6;
        mist.mesh.scale.set(0.88 + p * 0.24, 0.9, 0.88 + p * 0.24);
        mist.material.color.set('#bae6fd');
        mist.material.opacity = fade * 0.44;
        mist.mesh.visible = true;
      }
      placeGroundRing(pool, cur, tx, 0.036, tz, 0.56 + p * 0.26, '#93c5fd', fade * 0.78);
      return true;
    }

    case 'nuvem_deflect': {
      const mist = pool.mists[cur.sIdx++];
      if (mist) {
        mist.mesh.position.set(v.x, v.y - 0.06, v.z);
        mist.mesh.rotation.y = t * 2.5;
        mist.mesh.scale.set(0.95 + p * 0.3, 0.92, 0.95 + p * 0.3);
        mist.material.color.set('#e0f2fe');
        mist.material.opacity = fade * 0.46;
        mist.mesh.visible = true;
      }
      placeMote(pool, cur, v.x, v.y + 0.3, v.z, 1.0 * fade, '#bae6fd', fade, t * 9);
      return true;
    }

    case 'giro_eletrico': {
      const yaw = Math.atan2(tx - v.x, tz - v.z);
      const midX = (v.x + tx) * 0.5;
      const midY = Math.max(v.y, ty) + 0.28;
      const midZ = (v.z + tz) * 0.5;
      // 1. Preparação: faíscas estáticas + 2. Loop elétrico vertical dourado
      placeTorus(pool, cur, midX, midY, midZ, 0.48 + p * 0.28, 0.82, 0, yaw + Math.PI / 2, 0, '#facc15', fade * 0.95);
      placeTorus(pool, cur, midX, midY, midZ, 0.34 + p * 0.2, 0.65, 0, yaw + Math.PI / 2, 0, '#fef08a', fade * 0.88);
      // 3. Resultado: arcos elétricos para alvos próximos
      for (let a = 0; a < 3; a++) {
        const ang = yaw + (a - 1) * 0.85 + p * 1.4;
        placeSegment(
          pool,
          cur,
          tx,
          ty,
          tz,
          tx + Math.cos(ang) * 0.95,
          ty - 0.1 + (a % 2) * 0.25,
          tz + Math.sin(ang) * 0.95,
          0.028 * fade,
          '#fef08a',
          fade * 0.92,
        );
      }
      return true;
    }

    case 'flecha_sinalizadora': {
      const flight = clamp01(p / 0.42);
      // 1+2. Arco alto da flecha sinalizadora lavanda-ouro
      if (p < 0.55) {
        drawBezierArc(pool, cur, v.x, v.y, v.z, tx, ty + 0.2, tz, 0.92, 0, 0.026 * fade, '#B9A5E8', fade * 0.9);
      }
      const curX = THREE.MathUtils.lerp(v.x, tx, flight);
      const curY = THREE.MathUtils.lerp(v.y, ty + 0.22, flight) + Math.sin(flight * Math.PI) * 0.92;
      const curZ = THREE.MathUtils.lerp(v.z, tz, flight);
      placeMote(pool, cur, curX, curY, curZ, 1.15 * fade, '#E8A317', fade, t * 12);
      // 3. Flecha fincada na trilha + anéis pulsantes lavanda & ouro
      if (p >= 0.36) {
        const rad = v.radius ?? 1.95;
        const pulse = (p - 0.36) / 0.64;
        placeSegment(pool, cur, tx, ty + 0.04, tz, tx - 0.14, ty + 0.64, tz - 0.1, 0.032, '#E8A317', fade * 0.95);
        placeGroundRing(pool, cur, tx, 0.038, tz, rad * (0.25 + pulse * 0.75), '#B9A5E8', fade * 0.88);
        placeGroundRing(pool, cur, tx, 0.044, tz, rad * (0.15 + pulse * 0.52), '#E8A317', fade * 0.82);
      }
      return true;
    }

    case 'ancora_lunar': {
      const rad = v.radius ?? 1.9;
      // 1. Preparação: estrelas lavanda sobre Lunálito
      if (p < 0.3) {
        const prep = (1 - p / 0.3) * fade;
        placeMote(pool, cur, v.x, v.y + 0.65, v.z, 1.1 * prep, '#c4b5fd', prep, t * 8);
      }
      // 2. Pilares gêmeos lavanda na trilha + arco de energia + 3. feixes gravitacionais descendentes
      const pillarOffset = Math.min(0.92, rad * 0.5);
      const px1 = tx - pillarOffset;
      const px2 = tx + pillarOffset;
      const dropH = 0.88 * clamp01(p * 1.8);
      placeSegment(pool, cur, px1, ty, tz, px1, ty + dropH, tz, 0.085, '#B9A5E8', fade * 0.94);
      placeSegment(pool, cur, px2, ty, tz, px2, ty + dropH, tz, 0.085, '#B9A5E8', fade * 0.94);
      drawBezierArc(pool, cur, px1, ty + dropH * 0.88, tz, px2, ty + dropH * 0.88, tz, 0.34, 0, 0.032 * fade, '#e9d5ff', fade * 0.92);
      placeGroundRing(pool, cur, tx, 0.038, tz, rad * (0.3 + p * 0.7), '#B9A5E8', fade * 0.85);
      placeGroundRing(pool, cur, tx, 0.044, tz, rad * 0.55, '#c4b5fd', fade * 0.72);
      return true;
    }

    case 'fita_impulso': {
      const flight = clamp01(p / 0.65);
      // 1. Preparação: tiras duplas teal + coral tensionadas em Dobrim
      drawBezierArc(pool, cur, v.x, v.y, v.z, tx, ty, tz, 0.32, 0.16, 0.026 * fade, '#2DD4BF', fade * 0.92);
      drawBezierArc(pool, cur, v.x, v.y - 0.04, v.z, tx, ty - 0.04, tz, 0.24, -0.16, 0.024 * fade, '#FB7185', fade * 0.92);
      // 2. Núcleo de impulso coral-ouro voando ao aliado
      const cx = THREE.MathUtils.lerp(v.x, tx, flight);
      const cy = THREE.MathUtils.lerp(v.y, ty, flight) + Math.sin(flight * Math.PI) * 0.3;
      const cz = THREE.MathUtils.lerp(v.z, tz, flight);
      placeMote(pool, cur, cx, cy, cz, 1.3 * fade, '#E8A317', fade, t * 14);
      // 3. Resultado: anel de impulso no aliado
      if (p >= 0.45) {
        placeGroundRing(pool, cur, tx, 0.04, tz, 0.5 + (p - 0.45) * 0.9, '#FB7185', fade * 0.9);
      }
      return true;
    }

    case 'selo_anulacao': {
      const sealProgress = clamp01(p / 0.5);
      const sx = THREE.MathUtils.lerp(v.x, tx, sealProgress);
      const sy = THREE.MathUtils.lerp(v.y + 0.15, ty + 0.12, sealProgress) + Math.sin(sealProgress * Math.PI) * 0.22;
      const sz = THREE.MathUtils.lerp(v.z, tz, sealProgress);
      // 1+2. Selo de cera púrpura + aro dourado projetado contra o alvo
      placeTorus(pool, cur, sx, sy, sz, 0.32, 0.85, Math.PI / 2, t * 4, 0, '#5B3A92', fade * 0.96);
      placeTorus(pool, cur, sx, sy, sz, 0.38, 0.65, Math.PI / 2, -t * 4, 0, '#E8A317', fade * 0.9);
      // 3. Resultado: estilhaços dourados e fitas púrpuras na quebra de proteção
      if (p >= 0.4) {
        const burst = (p - 0.4) / 0.6;
        placeGroundRing(pool, cur, tx, 0.04, tz, 0.45 + burst * 0.72, '#a855f7', fade * 0.88);
        for (let k = 0; k < 4; k++) {
          const ang = (k / 4) * Math.PI * 2 + p * 1.8;
          placeMote(
            pool,
            cur,
            tx + Math.cos(ang) * (0.2 + burst * 0.58),
            ty + 0.25 + Math.sin(burst * Math.PI) * 0.32,
            tz + Math.sin(ang) * (0.2 + burst * 0.58),
            0.9 * fade,
            k % 2 === 0 ? '#E8A317' : '#a855f7',
            fade,
            t * 10 + k,
          );
        }
      }
      return true;
    }

    case 'cipo_elo': {
      const ox = v.originX ?? tx;
      const oy = v.originY ?? ty;
      const oz = v.originZ ?? tz;
      // 1. Concentra luz nas mãos
      if (p < 0.34) {
        const gather = clamp01(1 - p / 0.34) * fade;
        placeMote(pool, cur, v.x, v.y + 0.08, v.z, 1.35 * gather, '#fde047', gather, t * 10);
        placeGroundRing(pool, cur, v.x, 0.04, v.z, 0.32 + p * 0.55, '#fef08a', gather * 0.85);
      }
      // 2. Lança o cipó até o primeiro inimigo
      if (p >= 0.16 && p < 0.65) {
        const shoot = clamp01((p - 0.16) / 0.32);
        const cx = THREE.MathUtils.lerp(v.x, ox, shoot);
        const cy = THREE.MathUtils.lerp(v.y, oy, shoot) + Math.sin(shoot * Math.PI) * 0.16;
        const cz = THREE.MathUtils.lerp(v.z, oz, shoot);
        drawBezierArc(pool, cur, v.x, v.y, v.z, cx, cy, cz, 0.16, 0.08, 0.032 * fade, '#4ade80', fade * 0.94, 4);
        placeMote(pool, cur, cx, cy, cz, 1.05 * fade, '#fde047', fade, t * 12);
      }
      // 3. Prende e salta em arco alto até o segundo inimigo
      if (p >= 0.38) {
        const hop = clamp01((p - 0.38) / 0.34);
        const hx = THREE.MathUtils.lerp(ox, tx, hop);
        const hy = THREE.MathUtils.lerp(oy, ty, hop) + Math.sin(hop * Math.PI) * 0.72;
        const hz = THREE.MathUtils.lerp(oz, tz, hop);
        drawBezierArc(pool, cur, ox, oy, oz, hx, hy, hz, 0.55 * hop, 0.12, 0.034 * fade, '#22c55e', fade * 0.96, 5);
        placeTorus(pool, cur, ox, oy - 0.12, oz, 0.32, 0.75, Math.PI / 2, t * 2, 0, '#4ade80', fade * 0.85);
        if (hop > 0.65) {
          placeTorus(pool, cur, tx, ty - 0.12, tz, 0.32, 0.75, Math.PI / 2, -t * 2, 0, '#4ade80', fade * 0.85);
        }
      }
      // 4. Elo e brilho central
      if (p >= 0.62) {
        const mx = (ox + tx) * 0.5;
        const my = (oy + ty) * 0.5 + 0.06;
        const mz = (oz + tz) * 0.5;
        placeMote(pool, cur, mx, my, mz, 1.45 * fade, '#fef08a', fade, t * 14);
      }
      return true;
    }

    case 'casulo_de_raizes': {
      // Estoura nos vizinhos (intensity >= 2) vs conjuração do casulo (intensity < 2)
      if (v.intensity >= 2) {
        const rad = v.radius ?? 2.15;
        placeGroundRing(pool, cur, v.x, 0.042, v.z, rad * (0.28 + p * 0.78), '#4ade80', fade * 0.95);
        placeGroundRing(pool, cur, v.x, 0.048, v.z, rad * (0.15 + p * 0.62), '#facc15', fade * 0.88);
        placeMote(pool, cur, v.x, v.y + 0.25, v.z, 1.75 * fade, '#fef08a', fade, t * 15);
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2 + p * 0.6;
          const dist = 0.24 + p * rad * 0.85;
          const lx = v.x + Math.cos(ang) * dist;
          const ly = v.y + 0.14 + Math.sin(p * Math.PI) * 0.42;
          const lz = v.z + Math.sin(ang) * dist;
          const slot = pool.cones[cur.cIdx++];
          if (slot) {
            slot.mesh.position.set(lx, ly, lz);
            slot.mesh.rotation.set(Math.sin(ang) * 0.7, -ang, -Math.cos(ang) * 0.7);
            slot.mesh.scale.set(0.9 * fade, 1.05 * fade, 0.9 * fade);
            slot.material.color.set(k % 2 === 0 ? '#22c55e' : '#84cc16');
            slot.material.opacity = fade * 0.94;
            slot.mesh.visible = true;
          }
          placeMote(pool, cur, lx, ly + 0.08, lz, 0.85 * fade, '#fde047', fade, t * 10 + k);
        }
        return true;
      }

      // 1. Concentra luz nas mãos
      if (p < 0.34) {
        const gather = clamp01(1 - p / 0.34) * fade;
        placeMote(pool, cur, v.x, v.y + 0.08, v.z, 1.3 * gather, '#fde047', gather, t * 9);
      }
      // 2. Anel de cipó surge ao redor do alvo mais forte
      if (p >= 0.16) {
        const ringP = clamp01((p - 0.16) / 0.42);
        drawBezierArc(pool, cur, v.x, v.y, v.z, tx, ty - 0.2, tz, 0.22, 0.1, 0.026 * fade, '#4ade80', fade * 0.88);
        placeGroundRing(pool, cur, tx, 0.04, tz, 0.35 + ringP * 0.55, '#4ade80', fade * 0.92);
        placeTorus(pool, cur, tx, 0.12, tz, 0.48 * (0.6 + ringP * 0.4), 0.75, Math.PI / 2, t * 3, 0, '#22c55e', fade * 0.9);
      }
      // 3. Fecha o casulo subindo do chão
      if (p >= 0.48) {
        const closeP = clamp01((p - 0.48) / 0.52);
        placeTorus(pool, cur, tx, ty - 0.18 + closeP * 0.28, tz, 0.38, 0.9, Math.PI / 2 + 0.22, -t * 2.5, 0.18, '#15803d', fade * 0.94);
        placeTorus(pool, cur, tx, ty - 0.05 + closeP * 0.36, tz, 0.34, 0.85, Math.PI / 2 - 0.24, t * 2.8, -0.15, '#78350f', fade * 0.88);
        placeMote(pool, cur, tx, ty + 0.12, tz, (0.8 + closeP * 0.55) * fade, '#fde047', fade, t * 11);
      }
      return true;
    }

    case 'rastro_de_brasa': {
      // 1. Lanterna brilha (preparação no cajado)
      if (p < 0.36) {
        const glow = clamp01(1 - p / 0.36) * fade;
        placeMote(pool, cur, v.x, v.y + 0.12, v.z, 1.35 * glow, '#fef08a', glow, t * 10);
        placeGroundRing(pool, cur, v.x, 0.04, v.z, 0.34 + p * 0.45, '#f97316', glow * 0.85);
      }
      // 2. Balança o cajado em arco flamejante em direção à trilha
      if (p >= 0.12 && p < 0.68) {
        const sweep = clamp01((p - 0.12) / 0.38);
        const sx = THREE.MathUtils.lerp(v.x, tx, sweep);
        const sy = THREE.MathUtils.lerp(v.y, ty, sweep) + Math.sin(sweep * Math.PI) * 0.34;
        const sz = THREE.MathUtils.lerp(v.z, tz, sweep);
        drawBezierArc(pool, cur, v.x, v.y, v.z, sx, sy, sz, 0.28, 0.16, 0.038 * fade, '#f97316', fade * 0.94, 4);
        placeMote(pool, cur, sx, sy, sz, 1.2 * fade, '#fde047', fade, t * 12);
      }
      // 3. Brasas se espalham pela trilha
      if (p >= 0.28) {
        const spreadP = clamp01((p - 0.28) / 0.72);
        const rad = v.radius ?? 1.05;
        placeGroundRing(pool, cur, tx, 0.038, tz, rad * (0.35 + spreadP * 0.65), '#f97316', fade * 0.88);
        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2 + 0.45;
          const d = 0.24 + spreadP * rad * 0.72;
          placeMote(
            pool,
            cur,
            tx + Math.cos(ang) * d,
            ty + 0.08 + Math.sin(spreadP * Math.PI) * 0.26,
            tz + Math.sin(ang) * d,
            0.82 * fade,
            k % 2 === 0 ? '#fbbf24' : '#f97316',
            fade,
            t * 9 + k,
          );
        }
      }
      return true;
    }

    case 'lanterna_guardia': {
      // 5. Desfaz em luzes (expiração)
      if (v.intensity >= 3) {
        const rad = v.radius ?? 0.85;
        placeGroundRing(pool, cur, v.x, 0.04, v.z, 0.28 + p * rad, '#fef08a', fade * 0.85);
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2 + p * 1.8;
          placeMote(
            pool,
            cur,
            v.x + Math.cos(ang) * (0.14 + p * 0.55),
            v.y + p * 0.85 + (k % 2) * 0.14,
            v.z + Math.sin(ang) * (0.14 + p * 0.55),
            (0.95 - p * 0.25) * fade,
            k % 2 === 0 ? '#fef08a' : '#fbbf24',
            fade,
            t * 10 + k,
          );
        }
        return true;
      }

      // 4. Lanterna paira e dispara faíscas (1x/s)
      if (v.intensity === 2) {
        placeMote(pool, cur, v.x, v.y, v.z, 1.05 * fade, '#fef08a', fade, t * 12);
        placeSegment(pool, cur, v.x, v.y, v.z, tx, ty, tz, 0.038 * fade, '#fbbf24', fade * 0.96);
        placeSegment(pool, cur, v.x, v.y, v.z, tx, ty, tz, 0.02 * fade, '#fef08a', fade);
        for (let k = 0; k < 4; k++) {
          const ang = (k / 4) * Math.PI * 2 + t * 4;
          placeMote(
            pool,
            cur,
            tx + Math.cos(ang) * (0.12 + p * 0.36),
            ty + Math.sin(ang * 0.7) * 0.14,
            tz + Math.sin(ang) * (0.12 + p * 0.36),
            0.9 * fade,
            k % 2 === 0 ? '#fde047' : '#f97316',
            fade,
            t * 14,
          );
        }
        return true;
      }

      // 1. Concentra chama na mão -> 2. Solta lanterninha em arco até a trilha
      if (p < 0.35) {
        const gather = clamp01(1 - p / 0.35) * fade;
        placeMote(pool, cur, v.x, v.y + 0.08, v.z, 1.35 * gather, '#fef08a', gather, t * 11);
      }
      const flight = clamp01(p / 0.72);
      const lx = THREE.MathUtils.lerp(v.x, tx, flight);
      const ly = THREE.MathUtils.lerp(v.y, ty, flight) + Math.sin(flight * Math.PI) * 0.58;
      const lz = THREE.MathUtils.lerp(v.z, tz, flight);
      drawBezierArc(pool, cur, v.x, v.y, v.z, tx, ty, tz, 0.58, 0.08, 0.026 * fade, '#fbbf24', fade * 0.85, 4);
      placeMote(pool, cur, lx, ly, lz, 1.35 * fade, '#C9361F', fade, t * 10);
      placeMote(pool, cur, lx, ly, lz, 0.9 * fade, '#fef08a', fade, t * 14);
      if (p >= 0.55) {
        placeGroundRing(pool, cur, tx, 0.036, tz, 0.35 + (p - 0.55) * 0.65, '#fbbf24', fade * 0.8);
      }
      return true;
    }

    default:
      return false;
  }
}
