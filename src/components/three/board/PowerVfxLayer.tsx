import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type {
  EnemyInstance,
  PlacedTower,
  PowerVfxInstance,
} from '../../../types/game';
import {
  createPowerVfxPool,
  disposePowerVfxPool,
  drawBezierArc,
  hideUnusedSlots,
  placeMote,
  placeTorus,
  type VfxPoolCursors,
} from './powerVfxPool';
import { renderTransientPowerVfx } from './powerVfxRenderers';

interface PowerVfxLayerProps {
  powerVfx: PowerVfxInstance[];
  placedTowers: PlacedTower[];
  enemies: EnemyInstance[];
  isSoftwareGl: boolean;
  isNarrowTouch: boolean;
}

export const PowerVfxLayer: React.FC<PowerVfxLayerProps> = ({
  powerVfx,
  placedTowers,
  enemies,
  isSoftwareGl,
  isNarrowTouch,
}) => {
  const { invalidate } = useThree();
  const dataRef = useRef({ powerVfx, placedTowers, enemies });
  dataRef.current = { powerVfx, placedTowers, enemies };

  const towerByUnitIdRef = useRef(new Map<string, PlacedTower>());
  const cursorsRef = useRef<VfxPoolCursors>({
    rIdx: 0,
    tIdx: 0,
    bIdx: 0,
    cIdx: 0,
    mIdx: 0,
    sIdx: 0,
  });

  const pool = useMemo(() => createPowerVfxPool(), []);

  useEffect(() => {
    return () => {
      disposePowerVfxPool(pool);
    };
  }, [pool]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const {
      powerVfx: activeVfx,
      placedTowers: towers,
      enemies: unitList,
    } = dataRef.current;

    const cur = cursorsRef.current;
    cur.rIdx = 0;
    cur.tIdx = 0;
    cur.bIdx = 0;
    cur.cIdx = 0;
    cur.mIdx = 0;
    cur.sIdx = 0;

    const towerMap = towerByUnitIdRef.current;
    towerMap.clear();
    for (let i = 0; i < towers.length; i++) {
      towerMap.set(towers[i].unitInstanceId, towers[i]);
    }

    const maxTransient = isSoftwareGl ? 10 : isNarrowTouch ? 18 : 28;
    const startVfx = Math.max(0, activeVfx.length - maxTransient);
    for (let i = startVfx; i < activeVfx.length; i++) {
      renderTransientPowerVfx(pool, cur, activeVfx[i], t);
    }

    let hasActiveStatus = false;
    for (let i = 0; i < unitList.length; i++) {
      const en = unitList[i];
      if (en.fainting) continue;
      const sc = en.scale;

      if (en.stunType === 'root' && (en.stunTimer ?? 0) > 0 && (en.cocoonTimer ?? 0) <= 0) {
        hasActiveStatus = true;
        const pulse = Math.min(1, (en.stunTimer ?? 0) / 0.25);
        placeTorus(pool, cur, en.x, en.y + 0.16 * sc, en.z, 0.34 * sc, 0.9, Math.PI / 2 + 0.12, t * 0.4, 0, '#78350f', 0.92 * pulse);
        placeTorus(pool, cur, en.x, en.y + 0.32 * sc, en.z, 0.32 * sc, 0.85, Math.PI / 2 - 0.14, -t * 0.3, 0.1, '#15803d', 0.92 * pulse);
        placeTorus(pool, cur, en.x, en.y + 0.46 * sc, en.z, 0.28 * sc, 0.8, Math.PI / 2 + 0.08, t * 0.5, -0.08, '#4ade80', 0.85 * pulse);
      }

      if ((en.vineLinkTimer ?? 0) > 0 && en.vineLinkPartnerId) {
        hasActiveStatus = true;
        const linkRemain = en.vineLinkTimer ?? 0;
        const linkAlpha = linkRemain < 0.45 ? Math.max(0.15, linkRemain / 0.45) : 0.95;
        placeTorus(pool, cur, en.x, en.y + 0.26 * sc, en.z, 0.33 * sc, 0.85, Math.PI / 2 + 0.15, t * 1.4, 0, '#16a34a', linkAlpha);
        placeTorus(pool, cur, en.x, en.y + 0.42 * sc, en.z, 0.3 * sc, 0.78, Math.PI / 2 - 0.16, -t * 1.2, 0.08, '#4ade80', linkAlpha);

        if (en.id < en.vineLinkPartnerId) {
          const partner = unitList.find((u) => u.id === en.vineLinkPartnerId && !u.fainting);
          if (partner) {
            const ay = en.y + 0.42 * sc;
            const by = partner.y + 0.42 * partner.scale;
            const sway = Math.sin(t * 4.5 + i) * 0.08;
            drawBezierArc(pool, cur, en.x, ay, en.z, partner.x, by, partner.z, 0.16, sway, 0.03 * linkAlpha, '#22c55e', linkAlpha, 4);
            drawBezierArc(pool, cur, en.x, ay + 0.04, en.z, partner.x, by + 0.04, partner.z, 0.12, -sway, 0.016 * linkAlpha, '#fde047', linkAlpha * 0.85, 4);
            const mx = (en.x + partner.x) * 0.5;
            const my = (ay + by) * 0.5 + 0.12;
            const mz = (en.z + partner.z) * 0.5;
            placeMote(pool, cur, mx, my, mz, (0.95 + Math.sin(t * 10) * 0.22) * linkAlpha, '#fef08a', linkAlpha, t * 8);
            if (linkRemain < 0.45) {
              const shatterP = 1 - linkRemain / 0.45;
              for (let k = 0; k < 4; k++) {
                const ang = (k / 4) * Math.PI * 2 + t * 2;
                const slot = pool.cones[cur.cIdx++];
                if (slot) {
                  slot.mesh.position.set(
                    mx + Math.cos(ang) * (0.18 + shatterP * 0.55),
                    my + 0.12 - shatterP * 0.25,
                    mz + Math.sin(ang) * (0.18 + shatterP * 0.55),
                  );
                  slot.mesh.rotation.set(ang, t * 4, ang * 0.5);
                  slot.mesh.scale.set(0.65, 0.72, 0.65);
                  slot.material.color.set('#4ade80');
                  slot.material.opacity = linkAlpha * 0.9;
                  slot.mesh.visible = true;
                }
              }
            }
          }
        }
      }

      if ((en.cocoonTimer ?? 0) > 0) {
        hasActiveStatus = true;
        const chargeRatio = Math.min(
          1,
          (en.cocoonAccumulatedDamage ?? 0) / Math.max(1, en.cocoonMaxBurstDamage ?? 40),
        );
        const pulse = 0.88 + Math.sin(t * 9) * 0.12;
        placeTorus(pool, cur, en.x, en.y + 0.16 * sc, en.z, 0.42 * sc, 1.0, Math.PI / 2 + 0.14, t * 0.6, 0, '#14532d', 0.96);
        placeTorus(pool, cur, en.x, en.y + 0.34 * sc, en.z, 0.4 * sc, 0.95, Math.PI / 2 - 0.18, -t * 0.5, 0.12, '#15803d', 0.96);
        placeTorus(pool, cur, en.x, en.y + 0.52 * sc, en.z, 0.36 * sc, 0.92, Math.PI / 2 + 0.16, t * 0.7, -0.1, '#4ade80', 0.92);
        placeTorus(pool, cur, en.x, en.y + 0.68 * sc, en.z, 0.28 * sc, 0.88, Math.PI / 2 - 0.12, -t * 0.8, 0.08, '#78350f', 0.9);
        placeMote(
          pool,
          cur,
          en.x,
          en.y + 0.46 * sc,
          en.z,
          (0.85 + chargeRatio * 0.95) * pulse,
          chargeRatio > 0.35 ? '#fef08a' : '#fde047',
          0.75 + chargeRatio * 0.25,
          t * 10,
        );
      }

      if ((en.fireflyMarkTimer ?? 0) > 0) {
        hasActiveStatus = true;
        placeMote(pool, cur, en.x, en.y + 0.88 * sc, en.z, 0.85, '#fde047', 0.92, t * 4);
        for (let k = 0; k < 2; k++) {
          const ang = t * 3.4 + k * Math.PI;
          placeMote(
            pool,
            cur,
            en.x + Math.cos(ang) * 0.36 * sc,
            en.y + 0.55 * sc + Math.sin(t * 5 + k) * 0.08,
            en.z + Math.sin(ang) * 0.36 * sc,
            0.55,
            '#f59e0b',
            0.88,
            ang,
          );
        }
      }

      if ((en.armorStripTimer ?? 0) > 0) {
        hasActiveStatus = true;
        const blink = 0.65 + 0.25 * Math.sin(t * 7);
        placeTorus(pool, cur, en.x, en.y + 0.48 * sc, en.z, 0.39 * sc, 0.65, Math.PI / 2, t * 1.8, 0.18, '#f8fafc', blink);
        placeMote(pool, cur, en.x + Math.cos(t * 4) * 0.36 * sc, en.y + 0.65 * sc, en.z + Math.sin(t * 4) * 0.36 * sc, 0.55, '#fde047', 0.85, t * 6);
      }

      if (en.tauntedByUnitId && (en.tauntTimer ?? 0) > 0) {
        hasActiveStatus = true;
        const caster = towerMap.get(en.tauntedByUnitId);
        if (caster && !caster.incapacitated) {
          drawBezierArc(
            pool,
            cur,
            caster.x,
            caster.y + 0.39,
            caster.z,
            en.x,
            en.y + 0.78 * sc,
            en.z,
            0.22,
            Math.sin(t * 4.5 + i) * 0.16,
            0.02,
            '#93C5FD',
            0.82,
          );
        }
        placeTorus(pool, cur, en.x, en.y + 1.02 * sc, en.z, 0.2 * sc, 0.55, Math.PI / 2, t * 2.5, 0, '#93C5FD', 0.8);
      }

      if ((en.veilDamageAmpTimer ?? 0) > 0) {
        hasActiveStatus = true;
        const slot = pool.mists[cur.sIdx++];
        if (slot) {
          slot.mesh.position.set(en.x, en.y + 0.35 * sc, en.z);
          slot.mesh.rotation.y = t * 1.4 + i;
          slot.mesh.scale.set(0.85 * sc, sc, 0.85 * sc);
          slot.material.color.set('#38bdf8');
          slot.material.opacity = 0.28;
          slot.mesh.visible = true;
        }
        placeMote(
          pool,
          cur,
          en.x + Math.cos(t * 2.6 + i) * 0.3 * sc,
          en.y + 0.25 + ((t * 0.7 + i * 0.23) % 0.55),
          en.z + Math.sin(t * 2.6 + i) * 0.3 * sc,
          0.45,
          '#bae6fd',
          0.75,
        );
      }
      if (
        en.kind === 'desatador' &&
        ((en.ccEscapeFlashTimer ?? 0) > 0 ||
          en.slowTimer > 0 ||
          (en.stunType === 'root' && (en.stunTimer ?? 0) > 0))
      ) {
        hasActiveStatus = true;
        const flare = (en.ccEscapeFlashTimer ?? 0) > 0 ? 0.92 : 0.62;
        placeTorus(
          pool,
          cur,
          en.x,
          en.y + 0.28 * sc,
          en.z,
          0.36 * sc,
          0.55,
          Math.PI / 2,
          t * 3.2,
          0,
          '#c084fc',
          flare,
        );
      }

      if ((en.wetTimer ?? 0) > 0) {
        hasActiveStatus = true;
        placeTorus(
          pool,
          cur,
          en.x,
          en.y + 0.18 * sc,
          en.z,
          0.35 * sc,
          0.52,
          Math.PI / 2,
          t * 2.2,
          0,
          '#7EE2D8',
          0.72,
        );
        for (let d = 0; d < 2; d++) {
          const ang = t * 3.6 + d * Math.PI + i;
          placeMote(
            pool,
            cur,
            en.x + Math.cos(ang) * 0.3 * sc,
            en.y + 0.44 * sc + Math.sin(t * 5 + d) * 0.08,
            en.z + Math.sin(ang) * 0.3 * sc,
            0.52,
            '#38bdf8',
            0.84,
            ang,
          );
        }
      }

      if ((en.targetMarkTimer ?? 0) > 0) {
        hasActiveStatus = true;
        placeTorus(
          pool,
          cur,
          en.x,
          en.y + 0.96 * sc,
          en.z,
          0.24 * sc,
          0.65,
          Math.PI / 2,
          t * 3.2,
          0,
          '#E8A317',
          0.88,
        );
        placeMote(
          pool,
          cur,
          en.x,
          en.y + 1.02 * sc,
          en.z,
          0.72,
          '#C7E8FA',
          0.9,
          t * 5,
        );
      }
    }

    for (let i = 0; i < towers.length; i++) {
      const tw = towers[i];
      if (tw.incapacitated) continue;

      if ((tw.speedBuffTimer ?? 0) > 0) {
        hasActiveStatus = true;
        placeTorus(
          pool,
          cur,
          tw.x,
          tw.y + 0.32,
          tw.z,
          0.48,
          0.6,
          Math.PI / 2 + Math.sin(t * 4 + i) * 0.22,
          t * 3.8 + i,
          Math.cos(t * 4 + i) * 0.18,
          '#34d399',
          0.72,
        );
        placeTorus(
          pool,
          cur,
          tw.x,
          tw.y + 0.56,
          tw.z,
          0.38,
          0.55,
          Math.PI / 2 - Math.cos(t * 3.5 + i) * 0.24,
          -t * 3.2 + i,
          0,
          '#a7f3d0',
          0.65,
        );
      }

      if ((tw.cadenceDebuffTimer ?? 0) > 0) {
        hasActiveStatus = true;
        placeTorus(
          pool,
          cur,
          tw.x,
          tw.y + 0.68,
          tw.z,
          0.34,
          0.48,
          Math.PI / 2 + Math.sin(t * 2.4 + i) * 0.14,
          -t * 2.2 + i,
          0,
          '#c084fc',
          0.58,
        );
        placeMote(
          pool,
          cur,
          tw.x + Math.cos(-t * 2.5 + i) * 0.3,
          tw.y + 0.72,
          tw.z + Math.sin(-t * 2.5 + i) * 0.3,
          0.52,
          '#f59e0b',
          0.75,
          t * 4,
        );
      }

      if ((tw.auraInterferenceTimer ?? 0) > 0) {
        hasActiveStatus = true;
        const flicker = 0.38 + 0.14 * Math.sin(t * 9 + i);
        placeTorus(
          pool,
          cur,
          tw.x,
          tw.y + 0.1,
          tw.z,
          0.56,
          0.5,
          Math.PI / 2,
          t * 1.4,
          0,
          '#a855f7',
          flicker,
        );
      }

      if ((tw.camouflageTimer ?? 0) > 0) {
        hasActiveStatus = true;
        const slot = pool.mists[cur.sIdx++];
        if (slot) {
          slot.mesh.position.set(tw.x, tw.y + 0.34, tw.z);
          slot.mesh.rotation.y = t * 1.8 + i;
          slot.mesh.scale.set(0.78, 0.95, 0.78);
          slot.material.color.set('#6366f1');
          slot.material.opacity = 0.3;
          slot.mesh.visible = true;
        }
        placeTorus(
          pool,
          cur,
          tw.x,
          tw.y + 0.12,
          tw.z,
          0.48,
          0.5,
          Math.PI / 2,
          -t * 2.4,
          0,
          '#818cf8',
          0.68,
        );
      }

      if ((tw.catalystBuffTimer ?? 0) > 0) {
        hasActiveStatus = true;
        placeTorus(
          pool,
          cur,
          tw.x,
          tw.y + 0.42,
          tw.z,
          0.46,
          0.6,
          Math.PI / 2 + Math.sin(t * 3 + i) * 0.18,
          t * 3.4,
          0,
          '#2ABDB4',
          0.78,
        );
        placeMote(
          pool,
          cur,
          tw.x + Math.cos(t * 3.8 + i) * 0.34,
          tw.y + 0.62 + Math.sin(t * 5) * 0.08,
          tw.z + Math.sin(t * 3.8 + i) * 0.34,
          0.56,
          '#fbbf24',
          0.85,
          t * 6,
        );
      }

      if ((tw.breezeDeflectTimer ?? 0) > 0 && (tw.breezeBlocksRemaining ?? 0) > 0) {
        hasActiveStatus = true;
        placeTorus(
          pool,
          cur,
          tw.x,
          tw.y + 0.48,
          tw.z,
          0.52,
          0.65,
          Math.PI / 2 + Math.sin(t * 4.5 + i) * 0.25,
          t * 4.2,
          0,
          '#34d399',
          0.76,
        );
      }

      if ((tw.dewMistTimer ?? 0) > 0 && (tw.dewBlocksRemaining ?? 0) > 0) {
        hasActiveStatus = true;
        const slot = pool.mists[cur.sIdx++];
        if (slot) {
          slot.mesh.position.set(tw.x, tw.y + 0.34, tw.z);
          slot.mesh.rotation.y = t * 1.4 + i;
          slot.mesh.scale.set(0.84, 0.92, 0.84);
          slot.material.color.set('#bae6fd');
          slot.material.opacity = 0.3;
          slot.mesh.visible = true;
        }
      }

      if ((tw.impulseBuffTimer ?? 0) > 0) {
        hasActiveStatus = true;
        placeTorus(
          pool,
          cur,
          tw.x,
          tw.y + 0.36,
          tw.z,
          0.5,
          0.58,
          Math.PI / 2,
          t * 4.5 + i,
          0,
          '#FB7185',
          0.76,
        );
        placeMote(
          pool,
          cur,
          tw.x + Math.cos(-t * 4 + i) * 0.35,
          tw.y + 0.65 + Math.sin(t * 6) * 0.08,
          tw.z + Math.sin(-t * 4 + i) * 0.35,
          0.58,
          '#2DD4BF',
          0.86,
          t * 8,
        );
      }
    }

    hideUnusedSlots(pool, cur);

    if (isSoftwareGl && (activeVfx.length > 0 || hasActiveStatus)) {
      invalidate();
    }
  });

  return <primitive object={pool.root} />;
};
