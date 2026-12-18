import React, { useEffect, useLayoutEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { resolveKenneyAssetUrl } from '../../../audio/kenneyUiAudio';
import type { ParticleBurst } from '../../../types/game';

export const KENNEY_PARTICLE_ASSETS = [
  {
    key: 'flare',
    fileName: 'flare_01.png',
    relativePath: 'assets/kenney/particles/flare_01.png',
    purpose: 'Flash nítido de impacto de projétil e faísca',
  },
  {
    key: 'circle',
    fileName: 'circle_05.png',
    relativePath: 'assets/kenney/particles/circle_05.png',
    purpose: 'Onda expansiva de golpe especial, esporos e área',
  },
  {
    key: 'star',
    fileName: 'star_07.png',
    relativePath: 'assets/kenney/particles/star_07.png',
    purpose: 'Brilho de evolução de estrela, posicionamento e vitória',
  },
  {
    key: 'magic',
    fileName: 'magic_04.png',
    relativePath: 'assets/kenney/particles/magic_04.png',
    purpose: 'Pulso mágico de captura e alerta de chefe',
  },
  {
    key: 'smoke',
    fileName: 'smoke_04.png',
    relativePath: 'assets/kenney/particles/smoke_04.png',
    purpose: 'Nuvem suave ao derrotar inimigos',
  },
] as const;

type ParticleTextureKey = (typeof KENNEY_PARTICLE_ASSETS)[number]['key'];

const SPRITE_POOL_SIZE = 40;
const RING_POOL_SIZE = 16;

interface SpriteSlot {
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
}

interface RingSlot {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
}

function getVisualSpecForKind(kind: ParticleBurst['kind']): {
  texKey: ParticleTextureKey;
  additive: boolean;
  hasGroundRing: boolean;
  baseScale: number;
  maxScaleBonus: number;
  maxOpacity: number;
  riseHeight: number;
  spinRate: number;
} {
  switch (kind) {
    case 'evolve':
    case 'victory':
      return {
        texKey: 'star',
        additive: true,
        hasGroundRing: kind === 'evolve',
        baseScale: 0.65,
        maxScaleBonus: 0.55,
        maxOpacity: 0.9,
        riseHeight: 0.72,
        spinRate: 1.5,
      };
    case 'capture':
    case 'boss':
      return {
        texKey: 'magic',
        additive: true,
        hasGroundRing: true,
        baseScale: 0.72,
        maxScaleBonus: 0.65,
        maxOpacity: 0.86,
        riseHeight: 0.55,
        spinRate: 1.1,
      };
    case 'vine':
    case 'special':
      return {
        texKey: 'circle',
        additive: kind === 'special',
        hasGroundRing: true,
        baseScale: 0.62,
        maxScaleBonus: 0.68,
        maxOpacity: 0.76,
        riseHeight: 0.25,
        spinRate: 0.6,
      };
    case 'heal':
      return {
        texKey: 'magic',
        additive: true,
        hasGroundRing: true,
        baseScale: 0.64,
        maxScaleBonus: 0.56,
        maxOpacity: 0.84,
        riseHeight: 0.48,
        spinRate: 0.9,
      };
    case 'split':
      return {
        texKey: 'smoke',
        additive: false,
        hasGroundRing: true,
        baseScale: 0.68,
        maxScaleBonus: 0.68,
        maxOpacity: 0.78,
        riseHeight: 0.34,
        spinRate: 0.8,
      };
    case 'faint':
      return {
        texKey: 'smoke',
        additive: false,
        hasGroundRing: false,
        baseScale: 0.58,
        maxScaleBonus: 0.62,
        maxOpacity: 0.58,
        riseHeight: 0.42,
        spinRate: 0.35,
      };
    case 'hit':
    default:
      return {
        texKey: 'flare',
        additive: true,
        hasGroundRing: false,
        baseScale: 0.56,
        maxScaleBonus: 0.38,
        maxOpacity: 0.82,
        riseHeight: 0.22,
        spinRate: 0.25,
      };
  }
}

export interface ParticleBurstsLayerProps {
  particles: ParticleBurst[];
  isSoftwareGl: boolean;
  isNarrowTouch: boolean;
}

export const ParticleBurstsLayer: React.FC<ParticleBurstsLayerProps> = ({
  particles,
  isSoftwareGl,
  isNarrowTouch,
}) => {
  const { invalidate } = useThree();

  const textures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const map = {} as Record<ParticleTextureKey, THREE.Texture>;
    for (const entry of KENNEY_PARTICLE_ASSETS) {
      const tex = loader.load(
        resolveKenneyAssetUrl(entry.relativePath),
        () => invalidate(),
      );
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      map[entry.key] = tex;
    }
    return map;
  }, [invalidate]);

  const pool = useMemo(() => {
    const root = new THREE.Group();
    root.name = 'kenney-particle-bursts-pool';

    const ringGeo = new THREE.PlaneGeometry(1, 1);
    const sprites: SpriteSlot[] = [];
    for (let i = 0; i < SPRITE_POOL_SIZE; i++) {
      const material = new THREE.SpriteMaterial({
        map: textures.flare,
        color: '#ffffff',
        transparent: true,
        depthWrite: false,
        opacity: 0,
      });
      const sprite = new THREE.Sprite(material);
      sprite.visible = false;
      sprite.renderOrder = 6;
      root.add(sprite);
      sprites.push({ sprite, material });
    }

    const rings: RingSlot[] = [];
    for (let i = 0; i < RING_POOL_SIZE; i++) {
      const material = new THREE.MeshBasicMaterial({
        map: textures.circle,
        color: '#ffffff',
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        opacity: 0,
      });
      const mesh = new THREE.Mesh(ringGeo, material);
      mesh.visible = false;
      mesh.rotation.x = -Math.PI / 2;
      mesh.renderOrder = 4;
      root.add(mesh);
      rings.push({ mesh, material });
    }

    return { root, ringGeo, sprites, rings };
  }, [textures]);

  useEffect(() => {
    return () => {
      for (const tex of Object.values(textures)) {
        tex.dispose();
      }
      for (const slot of pool.sprites) {
        slot.material.dispose();
      }
      for (const ring of pool.rings) {
        ring.material.dispose();
      }
      pool.ringGeo.dispose();
    };
  }, [textures, pool]);

  useLayoutEffect(() => {
    const maxVisible = isSoftwareGl
      ? 16
      : isNarrowTouch
        ? 24
        : SPRITE_POOL_SIZE;
    const startIdx = Math.max(0, particles.length - maxVisible);
    const visibleCount = Math.min(maxVisible, particles.length);

    let ringIdx = 0;

    for (let i = 0; i < SPRITE_POOL_SIZE; i++) {
      const slot = pool.sprites[i];
      if (i >= visibleCount) {
        slot.sprite.visible = false;
        continue;
      }

      const p = particles[startIdx + i];
      const progress = Math.min(1, Math.max(0, p.age / Math.max(0.05, p.duration)));
      const spec = getVisualSpecForKind(p.kind);
      const tex = textures[spec.texKey];
      const targetBlending = spec.additive
        ? THREE.AdditiveBlending
        : THREE.NormalBlending;

      if (slot.material.map !== tex) {
        slot.material.map = tex;
        slot.material.needsUpdate = true;
      }
      if (slot.material.blending !== targetBlending) {
        slot.material.blending = targetBlending;
        slot.material.needsUpdate = true;
      }

      const fade =
        progress < 0.15
          ? progress / 0.15
          : Math.max(0, 1 - (progress - 0.15) / 0.85);
      const size =
        p.scale * (spec.baseScale + progress * spec.maxScaleBonus);

      slot.material.color.set(p.color);
      slot.material.opacity = fade * spec.maxOpacity;
      slot.material.rotation = progress * spec.spinRate;
      slot.sprite.position.set(p.x, p.y + progress * spec.riseHeight, p.z);
      slot.sprite.scale.set(size, size, 1);
      slot.sprite.visible = slot.material.opacity > 0.02;

      if (!isSoftwareGl && spec.hasGroundRing && ringIdx < RING_POOL_SIZE) {
        const ringSlot = pool.rings[ringIdx++];
        const ringSize = p.scale * (0.7 + progress * 1.15);
        ringSlot.material.color.set(p.color);
        ringSlot.material.opacity = (1 - progress) * 0.62;
        ringSlot.mesh.position.set(p.x, 0.06, p.z);
        ringSlot.mesh.scale.set(ringSize, ringSize, 1);
        ringSlot.mesh.visible = ringSlot.material.opacity > 0.02;
      }
    }

    for (let r = ringIdx; r < RING_POOL_SIZE; r++) {
      pool.rings[r].mesh.visible = false;
    }

    if (isSoftwareGl && particles.length > 0) {
      invalidate();
    }
  }, [particles, pool, textures, isSoftwareGl, isNarrowTouch, invalidate]);

  return <primitive object={pool.root} />;
};
