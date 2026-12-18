import * as THREE from 'three';
import type { ModelArchetype } from '../../types/game';

export type FaceExpression = 'normal' | 'blink' | 'attack' | 'faint';

export interface FaceMaterialSet {
  normal: THREE.MeshToonMaterial;
  blink: THREE.MeshToonMaterial;
  attack: THREE.MeshToonMaterial;
  faint: THREE.MeshToonMaterial;
}

interface FaceStyleSpec {
  eyeShape: 'almond' | 'round_bright' | 'sharp' | 'cyclops' | 'gentle' | 'fierce' | 'eerie';
  irisTop: string;
  irisBottom: string;
  sclera: string;
  browColor: string;
  browTilt: number;
  eyelashes: boolean;
  cheekStyle:
    | 'blush'
    | 'blush_clean'
    | 'cheek_ticks'
    | 'freckles'
    | 'stripes'
    | 'zigzags'
    | 'tribal'
    | 'drops'
    | 'none';
  cheekColor: string;
  noseStyle: 'dot' | 'snout' | 'beak' | 'tiny_beak' | 'slate' | 'none';
  mouthStyle: 'smile' | 'frown' | 'smirk' | 'fang_grin' | 'w_mouth' | 'scowl_fangs' | 'none';
  mouthColor: string;
  visorFrame?: string;
}

const FACE_SPECS: Record<ModelArchetype, FaceStyleSpec> = {
  flora_crest: {
    eyeShape: 'round_bright',
    irisTop: '#15803d',
    irisBottom: '#86efac',
    sclera: '#fffdf7',
    browColor: '#14532d',
    browTilt: 0.14,
    eyelashes: true,
    cheekStyle: 'freckles',
    cheekColor: '#15803d',
    noseStyle: 'none',
    mouthStyle: 'smile',
    mouthColor: '#14532d',
  },
  ember_lantern: {
    eyeShape: 'round_bright',
    irisTop: '#7c2d12',
    irisBottom: '#eab308',
    sclera: '#fffdf7',
    browColor: '#1e293b',
    browTilt: 0.1,
    eyelashes: false,
    cheekStyle: 'blush',
    cheekColor: '#fb7185',
    noseStyle: 'none',
    mouthStyle: 'w_mouth',
    mouthColor: '#1e293b',
  },
  shell_chime: {
    eyeShape: 'gentle',
    irisTop: '#075985',
    irisBottom: '#38bdf8',
    sclera: '#fffdf7',
    browColor: '#0c4a6e',
    browTilt: 0.08,
    eyelashes: true,
    cheekStyle: 'stripes',
    cheekColor: '#0369a1',
    noseStyle: 'none',
    mouthStyle: 'smile',
    mouthColor: '#0c4a6e',
  },
  volt_glider: {
    eyeShape: 'round_bright',
    irisTop: '#1d4ed8',
    irisBottom: '#38bdf8',
    sclera: '#fffdf7',
    browColor: '#181426',
    browTilt: -0.26,
    eyelashes: false,
    cheekStyle: 'none',
    cheekColor: '#f97316',
    noseStyle: 'tiny_beak',
    mouthStyle: 'frown',
    mouthColor: '#181426',
  },
  vine_drummer: {
    eyeShape: 'round_bright',
    irisTop: '#78350f',
    irisBottom: '#eab308',
    sclera: '#fffdf7',
    browColor: '#181426',
    browTilt: 0.08,
    eyelashes: false,
    cheekStyle: 'cheek_ticks',
    cheekColor: '#fef3c7',
    noseStyle: 'dot',
    mouthStyle: 'smile',
    mouthColor: '#181426',
  },
  prism_sentinel: {
    eyeShape: 'cyclops',
    irisTop: '#1d4ed8',
    irisBottom: '#67e8f9',
    sclera: '#f8fafc',
    browColor: '#1e293b',
    browTilt: 0,
    eyelashes: false,
    cheekStyle: 'none',
    cheekColor: '#38bdf8',
    noseStyle: 'none',
    mouthStyle: 'none',
    mouthColor: '#0f172a',
    visorFrame: '#0f172a',
  },
  gale_harpist: {
    eyeShape: 'gentle',
    irisTop: '#065f46',
    irisBottom: '#10b981',
    sclera: '#fffdf7',
    browColor: '#064e3b',
    browTilt: 0.12,
    eyelashes: true,
    cheekStyle: 'blush_clean',
    cheekColor: '#f472b6',
    noseStyle: 'none',
    mouthStyle: 'smile',
    mouthColor: '#064e3b',
  },
  mist_guardian: {
    eyeShape: 'round_bright',
    irisTop: '#163f9e',
    irisBottom: '#7bb5f5',
    sclera: '#f8fafc',
    browColor: '#132854',
    browTilt: 0.14,
    eyelashes: true,
    cheekStyle: 'drops',
    cheekColor: '#489ce8',
    noseStyle: 'none',
    mouthStyle: 'w_mouth',
    mouthColor: '#132854',
  },
  lunar_golem: {
    eyeShape: 'round_bright',
    irisTop: '#312e81',
    irisBottom: '#818cf8',
    sclera: '#f8fafc',
    browColor: '#1a2236',
    browTilt: -0.22,
    eyelashes: false,
    cheekStyle: 'none',
    cheekColor: '#8682db',
    noseStyle: 'dot',
    mouthStyle: 'none',
    mouthColor: '#1a2236',
  },
  elastic_hero: {
    eyeShape: 'round_bright',
    irisTop: '#0b7a67',
    irisBottom: '#2dd4bf',
    sclera: '#fffdf7',
    browColor: '#0d3b3e',
    browTilt: 0.12,
    eyelashes: false,
    cheekStyle: 'blush_clean',
    cheekColor: '#f07588',
    noseStyle: 'dot',
    mouthStyle: 'smile',
    mouthColor: '#0d3b3e',
  },
  pact_scribe: {
    eyeShape: 'round_bright',
    irisTop: '#925e12',
    irisBottom: '#e8b923',
    sclera: '#fffdf7',
    browColor: '#221b46',
    browTilt: 0.1,
    eyelashes: false,
    cheekStyle: 'none',
    cheekColor: '#8b5cf6',
    noseStyle: 'none',
    mouthStyle: 'smile',
    mouthColor: '#221b46',
  },
  forest_archer: {
    eyeShape: 'round_bright',
    irisTop: '#30204E',
    irisBottom: '#5B3A92',
    sclera: '#fffdf7',
    browColor: '#30204E',
    browTilt: -0.08,
    eyelashes: false,
    cheekStyle: 'none',
    cheekColor: '#C48B5C',
    noseStyle: 'dot',
    mouthStyle: 'smile',
    mouthColor: '#2a1a12',
  },
  treasure_shell: {
    eyeShape: 'round_bright',
    irisTop: '#5c3a0e',
    irisBottom: '#d99b26',
    sclera: '#fffdf7',
    browColor: '#1a2438',
    browTilt: 0.12,
    eyelashes: false,
    cheekStyle: 'none',
    cheekColor: '#e8a317',
    noseStyle: 'none',
    mouthStyle: 'smile',
    mouthColor: '#1a2438',
  },
  enemy_scout: {
    eyeShape: 'sharp',
    irisTop: '#b45309',
    irisBottom: '#fde047',
    sclera: '#fef9c3',
    browColor: '#2e1065',
    browTilt: -0.22,
    eyelashes: false,
    cheekStyle: 'stripes',
    cheekColor: '#4c1d95',
    noseStyle: 'dot',
    mouthStyle: 'fang_grin',
    mouthColor: '#2e1065',
  },
  enemy_wisp: {
    eyeShape: 'eerie',
    irisTop: '#d97706',
    irisBottom: '#fde047',
    sclera: '#f59e0b',
    browColor: '#1e1b4b',
    browTilt: -0.18,
    eyelashes: false,
    cheekStyle: 'none',
    cheekColor: '#a5b4fc',
    noseStyle: 'none',
    mouthStyle: 'w_mouth',
    mouthColor: '#1e1b4b',
    visorFrame: '#1e1b4b',
  },
  enemy_armored: {
    eyeShape: 'round_bright',
    irisTop: '#0284c7',
    irisBottom: '#7dd3fc',
    sclera: '#f8fafc',
    browColor: '#1e293b',
    browTilt: -0.24,
    eyelashes: false,
    cheekStyle: 'none',
    cheekColor: '#64748b',
    noseStyle: 'slate',
    mouthStyle: 'scowl_fangs',
    mouthColor: '#1e293b',
    visorFrame: '#64748b',
  },
  enemy_boss: {
    eyeShape: 'fierce',
    irisTop: '#7f1d1d',
    irisBottom: '#f97316',
    sclera: '#fef2f2',
    browColor: '#14532d',
    browTilt: -0.34,
    eyelashes: false,
    cheekStyle: 'tribal',
    cheekColor: '#facc15',
    noseStyle: 'snout',
    mouthStyle: 'scowl_fangs',
    mouthColor: '#450a0a',
  },
  enemy_healer: {
    eyeShape: 'gentle',
    irisTop: '#065f46',
    irisBottom: '#34d399',
    sclera: '#ecfdf5',
    browColor: '#064e3b',
    browTilt: 0.1,
    eyelashes: true,
    cheekStyle: 'drops',
    cheekColor: '#6ee7b7',
    noseStyle: 'none',
    mouthStyle: 'smile',
    mouthColor: '#065f46',
  },
  enemy_splitter: {
    eyeShape: 'fierce',
    irisTop: '#92400e',
    irisBottom: '#fbbf24',
    sclera: '#fefce8',
    browColor: '#451a03',
    browTilt: -0.26,
    eyelashes: false,
    cheekStyle: 'tribal',
    cheekColor: '#f59e0b',
    noseStyle: 'slate',
    mouthStyle: 'scowl_fangs',
    mouthColor: '#451a03',
  },
  enemy_fragment: {
    eyeShape: 'sharp',
    irisTop: '#b45309',
    irisBottom: '#fde047',
    sclera: '#fefce8',
    browColor: '#451a03',
    browTilt: -0.24,
    eyelashes: false,
    cheekStyle: 'zigzags',
    cheekColor: '#fb923c',
    noseStyle: 'snout',
    mouthStyle: 'fang_grin',
    mouthColor: '#78350f',
  },
  enemy_berranteiro: {
    eyeShape: 'fierce',
    irisTop: '#92400e',
    irisBottom: '#fbbf24',
    sclera: '#fef2f2',
    browColor: '#181426',
    browTilt: -0.28,
    eyelashes: false,
    cheekStyle: 'none',
    cheekColor: '#d9a441',
    noseStyle: 'none',
    mouthStyle: 'none',
    mouthColor: '#181426',
  },
  enemy_escudeco: {
    eyeShape: 'fierce',
    irisTop: '#334155',
    irisBottom: '#0f172a',
    sclera: '#f8fafc',
    browColor: '#374151',
    browTilt: -0.26,
    eyelashes: false,
    cheekStyle: 'none',
    cheekColor: '#7a8694',
    noseStyle: 'dot',
    mouthStyle: 'scowl_fangs',
    mouthColor: '#292524',
  },
  enemy_desatador: {
    eyeShape: 'round_bright',
    irisTop: '#5b21b6',
    irisBottom: '#c4b5fd',
    sclera: '#f8fafc',
    browColor: '#3b4d43',
    browTilt: 0.08,
    eyelashes: false,
    cheekStyle: 'cheek_ticks',
    cheekColor: '#4b5563',
    noseStyle: 'dot',
    mouthStyle: 'fang_grin',
    mouthColor: '#2a1f3d',
  },
  enemy_quebra_selo: {
    eyeShape: 'round_bright',
    irisTop: '#4c1d95',
    irisBottom: '#a78bfa',
    sclera: '#f1f5f9',
    browColor: '#334155',
    browTilt: -0.14,
    eyelashes: false,
    cheekStyle: 'none',
    cheekColor: '#b6bccb',
    noseStyle: 'dot',
    mouthStyle: 'scowl_fangs',
    mouthColor: '#1e1b4b',
  },
  enemy_rastreiro: {
    eyeShape: 'sharp',
    irisTop: '#b45309',
    irisBottom: '#fde047',
    sclera: '#fef9c3',
    browColor: '#1e3a2f',
    browTilt: -0.22,
    eyelashes: false,
    cheekStyle: 'none',
    cheekColor: '#467354',
    noseStyle: 'none',
    mouthStyle: 'none',
    mouthColor: '#1e3a2f',
    visorFrame: '#467354',
  },
  beekeeper: {
    eyeShape: 'round_bright',
    irisTop: '#78350f',
    irisBottom: '#f59e0b',
    sclera: '#fffdf7',
    browColor: '#78350f',
    browTilt: 0.1,
    eyelashes: false,
    cheekStyle: 'freckles',
    cheekColor: '#d97706',
    noseStyle: 'dot',
    mouthStyle: 'smile',
    mouthColor: '#78350f',
  },
  tide_master: {
    eyeShape: 'round_bright',
    irisTop: '#0369a1',
    irisBottom: '#38bdf8',
    sclera: '#f0f9ff',
    browColor: '#0c4a6e',
    browTilt: 0.08,
    eyelashes: false,
    cheekStyle: 'drops',
    cheekColor: '#38bdf8',
    noseStyle: 'dot',
    mouthStyle: 'smile',
    mouthColor: '#0c4a6e',
  },
  alchemist: {
    eyeShape: 'round_bright',
    irisTop: '#78350f',
    irisBottom: '#d97706',
    sclera: '#fffdf7',
    browColor: '#5A3825',
    browTilt: 0.1,
    eyelashes: false,
    cheekStyle: 'none',
    cheekColor: '#d97706',
    noseStyle: 'dot',
    mouthStyle: 'smile',
    mouthColor: '#5A3825',
  },
  shadow_vigilante: {
    eyeShape: 'sharp',
    irisTop: '#4338ca',
    irisBottom: '#818cf8',
    sclera: '#e0e7ff',
    browColor: '#1e1b4b',
    browTilt: -0.15,
    eyelashes: false,
    cheekStyle: 'none',
    cheekColor: '#6366f1',
    noseStyle: 'none',
    mouthStyle: 'smirk',
    mouthColor: '#1e1b4b',
  },
};

const faceMatCache = new Map<string, FaceMaterialSet>();

function drawStarSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
): void {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 1.15, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  sideSign: number,
  spec: FaceStyleSpec,
  expr: FaceExpression,
): void {
  if (expr === 'faint') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = rx * 0.56;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.65, -ry * 0.52);
    ctx.lineTo(rx * 0.65, ry * 0.52);
    ctx.moveTo(rx * 0.65, -ry * 0.52);
    ctx.lineTo(-rx * 0.65, ry * 0.52);
    ctx.stroke();

    ctx.strokeStyle = '#181426';
    ctx.lineWidth = rx * 0.34;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.65, -ry * 0.52);
    ctx.lineTo(rx * 0.65, ry * 0.52);
    ctx.moveTo(rx * 0.65, -ry * 0.52);
    ctx.lineTo(-rx * 0.65, ry * 0.52);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (expr === 'blink') {
    ctx.save();
    ctx.translate(cx, cy + ry * 0.1);
    ctx.strokeStyle = '#181426';
    ctx.lineWidth = Math.max(5, rx * 0.25);
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (spec.eyeShape === 'fierce' || spec.eyeShape === 'sharp') {
      ctx.moveTo(-rx * 0.82, -ry * 0.16 * sideSign);
      ctx.quadraticCurveTo(0, ry * 0.28, rx * 0.82, -ry * 0.08 * sideSign);
    } else {
      ctx.moveTo(-rx * 0.85, ry * 0.12);
      ctx.quadraticCurveTo(0, -ry * 0.52, rx * 0.85, ry * 0.12);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  const eyeScaleY = expr === 'attack' ? 0.86 : 1.0;
  const erx = rx;
  const ery = ry * eyeScaleY;

  ctx.save();
  ctx.translate(cx, cy);
  const tilt =
    spec.eyeShape === 'sharp' || spec.eyeShape === 'eerie'
      ? sideSign * -0.18
      : spec.eyeShape === 'fierce'
        ? sideSign * -0.12
        : 0;
  ctx.rotate(tilt);

  // Outer eye shape clip
  ctx.beginPath();
  if (spec.eyeShape === 'sharp' || spec.eyeShape === 'fierce') {
    ctx.moveTo(-erx, -ery * 0.15);
    ctx.quadraticCurveTo(0, -ery * 1.05, erx, -ery * 0.28);
    ctx.quadraticCurveTo(erx * 0.85, ery * 0.92, 0, ery * 0.96);
    ctx.quadraticCurveTo(-erx * 0.88, ery * 0.92, -erx, -ery * 0.15);
  } else {
    ctx.ellipse(0, 0, erx, ery, 0, 0, Math.PI * 2);
  }
  ctx.closePath();
  ctx.fillStyle = spec.sclera;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Upper eyelid ambient shadow
  ctx.fillStyle = 'rgba(24, 20, 38, 0.14)';
  ctx.fillRect(-erx * 1.2, -ery * 1.1, erx * 2.4, ery * 0.45);

  // Iris gradient
  const irisX = sideSign * -erx * 0.06;
  const irisY = ery * 0.04;
  const irisR = Math.min(erx, ery) * (spec.eyeShape === 'cyclops' ? 0.72 : 0.76);
  const grad = ctx.createLinearGradient(0, irisY - irisR, 0, irisY + irisR);
  grad.addColorStop(0, spec.irisTop);
  grad.addColorStop(1, spec.irisBottom);

  ctx.beginPath();
  ctx.ellipse(irisX, irisY, irisR * 0.94, irisR * 1.04, 0, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = Math.max(2.5, erx * 0.1);
  ctx.strokeStyle = '#181426';
  ctx.stroke();

  // Pupil (slit for fierce/sharp, round otherwise)
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  if (spec.eyeShape === 'sharp' || spec.eyeShape === 'eerie') {
    ctx.ellipse(irisX, irisY, irisR * 0.26, irisR * 0.64, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(irisX, irisY, irisR * 0.44, irisR * 0.48, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  // Luminous lower iris crescent
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.ellipse(irisX, irisY + irisR * 0.56, irisR * 0.48, irisR * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dual anime catchlights
  drawStarSparkle(ctx, irisX - irisR * 0.36, irisY - irisR * 0.36, irisR * 0.28);
  drawStarSparkle(ctx, irisX + irisR * 0.3, irisY + irisR * 0.3, irisR * 0.13);

  ctx.restore();

  // Crisp upper & lower eye outline
  ctx.strokeStyle = '#181426';
  ctx.lineWidth = Math.max(4, erx * 0.16);
  ctx.stroke();

  // Thick upper lash line
  ctx.lineWidth = Math.max(5.5, erx * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, erx * 0.96, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();

  if (spec.eyelashes) {
    const lashDir = sideSign;
    ctx.lineWidth = Math.max(3.5, erx * 0.14);
    ctx.beginPath();
    ctx.moveTo(lashDir * erx * 0.78, -ery * 0.48);
    ctx.lineTo(lashDir * erx * 1.16, -ery * 0.72);
    ctx.moveTo(lashDir * erx * 0.88, -ery * 0.18);
    ctx.lineTo(lashDir * erx * 1.18, -ery * 0.32);
    ctx.stroke();
  }

  ctx.restore();
}

function drawEyebrow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  width: number,
  sideSign: number,
  spec: FaceStyleSpec,
  expr: FaceExpression,
): void {
  const extraTilt = expr === 'attack' ? -0.24 : expr === 'faint' ? 0.22 : 0;
  const tilt = (spec.browTilt + extraTilt) * sideSign;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.strokeStyle = spec.browColor;
  ctx.lineWidth = spec.eyeShape === 'fierce' ? 11 : 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-width * 0.58, 3);
  ctx.quadraticCurveTo(0, -10, width * 0.58, 3);
  ctx.stroke();
  ctx.restore();
}

function drawCheeks(
  ctx: CanvasRenderingContext2D,
  spec: FaceStyleSpec,
): void {
  if (spec.cheekStyle === 'none') return;
  const positions = [50, 206];

  for (let i = 0; i < positions.length; i++) {
    const x = positions[i];
    const dir = i === 0 ? -1 : 1;
    const y = 146;
    ctx.save();
    if (spec.cheekStyle === 'blush' || spec.cheekStyle === 'blush_clean') {
      ctx.fillStyle = spec.cheekColor;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(x, y, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      if (spec.cheekStyle === 'blush') {
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x - 7, y + 4);
        ctx.lineTo(x - 2, y - 4);
        ctx.moveTo(x + 2, y + 4);
        ctx.lineTo(x + 7, y - 4);
        ctx.stroke();
      }
    } else if (spec.cheekStyle === 'cheek_ticks') {
      ctx.strokeStyle = spec.cheekColor;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 6, y + 3);
      ctx.lineTo(x - 2, y - 4);
      ctx.moveTo(x + 3, y + 3);
      ctx.lineTo(x + 7, y - 4);
      ctx.stroke();
    } else if (spec.cheekStyle === 'freckles') {
      ctx.fillStyle = spec.cheekColor;
      for (const [dx, dy] of [[-9, -3], [0, 4], [9, -3]]) {
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (spec.cheekStyle === 'stripes') {
      ctx.strokeStyle = spec.cheekColor;
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - dir * 7, y - 6);
      ctx.lineTo(x + dir * 13, y - 10);
      ctx.moveTo(x - dir * 6, y + 6);
      ctx.lineTo(x + dir * 14, y + 3);
      ctx.stroke();
    } else if (spec.cheekStyle === 'zigzags') {
      ctx.strokeStyle = spec.cheekColor;
      ctx.lineWidth = 5.5;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - dir * 14, y - 8);
      ctx.lineTo(x, y);
      ctx.lineTo(x - dir * 7, y + 7);
      ctx.lineTo(x + dir * 12, y + 12);
      ctx.stroke();
    } else if (spec.cheekStyle === 'tribal') {
      ctx.fillStyle = spec.cheekColor;
      ctx.strokeStyle = '#181426';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x - dir * 14, y - 9);
      ctx.lineTo(x + dir * 14, y - 2);
      ctx.lineTo(x + dir * 9, y + 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (spec.cheekStyle === 'drops') {
      ctx.fillStyle = spec.cheekColor;
      ctx.strokeStyle = '#181426';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x, y - 12);
      ctx.quadraticCurveTo(x + 10, y + 2, x, y + 11);
      ctx.quadraticCurveTo(x - 10, y + 2, x, y - 12);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawNoseAndMouth(
  ctx: CanvasRenderingContext2D,
  spec: FaceStyleSpec,
  expr: FaceExpression,
): void {
  // Nose / Snout
  ctx.save();
  if (spec.noseStyle === 'dot') {
    ctx.fillStyle = '#181426';
    ctx.beginPath();
    ctx.ellipse(128, 144, 4.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.noseStyle === 'snout') {
    ctx.fillStyle = '#181426';
    ctx.beginPath();
    ctx.moveTo(120, 138);
    ctx.quadraticCurveTo(128, 134, 136, 138);
    ctx.quadraticCurveTo(132, 149, 128, 150);
    ctx.quadraticCurveTo(124, 149, 120, 138);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(126, 140, 3, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.noseStyle === 'beak') {
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#181426';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(118, 138);
    ctx.lineTo(138, 138);
    ctx.lineTo(128, 156);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.noseStyle === 'tiny_beak') {
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#181426';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(122, 137);
    ctx.lineTo(134, 137);
    ctx.lineTo(128, 147);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.noseStyle === 'slate') {
    ctx.strokeStyle = '#181426';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(122, 138);
    ctx.lineTo(128, 147);
    ctx.lineTo(134, 138);
    ctx.stroke();
  }
  ctx.restore();

  if (spec.mouthStyle === 'none') return;

  ctx.save();
  ctx.translate(128, 174);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (expr === 'faint') {
    ctx.strokeStyle = '#181426';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-28, 0);
    ctx.quadraticCurveTo(-14, -12, 0, 0);
    ctx.quadraticCurveTo(14, 12, 28, 0);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (expr === 'attack') {
    // Energetic open shout mouth with tongue + white tooth highlight
    ctx.fillStyle = '#881337';
    ctx.strokeStyle = '#181426';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-28, -5);
    ctx.quadraticCurveTo(0, -12, 28, -5);
    ctx.quadraticCurveTo(24, 24, 0, 24);
    ctx.quadraticCurveTo(-24, 24, -28, -5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(0, 14, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (spec.mouthStyle === 'fang_grin' || spec.mouthStyle === 'scowl_fangs') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-18, -5);
      ctx.lineTo(-12, 8);
      ctx.lineTo(-6, -5);
      ctx.moveTo(6, -5);
      ctx.lineTo(12, 8);
      ctx.lineTo(18, -5);
      ctx.fill();
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.strokeStyle = spec.mouthColor;
  ctx.lineWidth = 6.5;
  if (spec.mouthStyle === 'smile') {
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.quadraticCurveTo(0, 15, 22, -4);
    ctx.stroke();
  } else if (spec.mouthStyle === 'frown') {
    ctx.beginPath();
    ctx.moveTo(-16, 4);
    ctx.quadraticCurveTo(0, -8, 16, 4);
    ctx.stroke();
  } else if (spec.mouthStyle === 'w_mouth') {
    ctx.beginPath();
    ctx.moveTo(-22, -3);
    ctx.quadraticCurveTo(-11, 12, 0, 0);
    ctx.quadraticCurveTo(11, 12, 22, -3);
    ctx.stroke();
  } else if (spec.mouthStyle === 'smirk') {
    ctx.beginPath();
    ctx.moveTo(-22, 3);
    ctx.quadraticCurveTo(4, 13, 26, -7);
    ctx.stroke();
  } else if (spec.mouthStyle === 'fang_grin') {
    ctx.strokeStyle = spec.mouthColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.quadraticCurveTo(0, 10, 22, -4);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#181426';
    ctx.lineWidth = 2.5;
    for (const fx of [-12, 12]) {
      ctx.beginPath();
      ctx.moveTo(fx - 5, 0);
      ctx.lineTo(fx, 11);
      ctx.lineTo(fx + 5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (spec.mouthStyle === 'scowl_fangs') {
    ctx.strokeStyle = '#181426';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-22, 4);
    ctx.quadraticCurveTo(0, 2, 22, 4);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#181426';
    ctx.lineWidth = 2.5;
    for (const fx of [-13, 13]) {
      ctx.beginPath();
      ctx.moveTo(fx - 4.5, 4);
      ctx.lineTo(fx, -9);
      ctx.lineTo(fx + 4.5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function createFaceCanvasTexture(
  archetype: ModelArchetype,
  expr: FaceExpression,
): THREE.Texture | null {
  if (typeof document === 'undefined') {
    return null;
  }

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const spec = FACE_SPECS[archetype];

  if (ctx) {
    ctx.clearRect(0, 0, size, size);

    if (spec.visorFrame) {
      ctx.save();
      if (spec.eyeShape === 'cyclops') {
        ctx.fillStyle = spec.visorFrame;
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.roundRect(20, 56, 216, 132, 46);
        ctx.fill();
        ctx.stroke();
      } else if (archetype === 'enemy_armored') {
        ctx.fillStyle = spec.visorFrame;
        ctx.strokeStyle = '#181426';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.roundRect(22, 36, 212, 166, 76);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.strokeStyle = spec.visorFrame;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.roundRect(24, 58, 208, 100, 48);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (spec.eyeShape === 'cyclops') {
      drawEye(ctx, 128, 124, 58, 50, 1, spec, expr);
      drawEyebrow(ctx, 128, 66, 94, 1, spec, expr);
    } else {
      drawEye(ctx, 78, 108, 33, 36, -1, spec, expr);
      drawEye(ctx, 178, 108, 33, 36, 1, spec, expr);
      drawEyebrow(ctx, 78, 58, 52, -1, spec, expr);
      drawEyebrow(ctx, 178, 58, 52, 1, spec, expr);
      drawCheeks(ctx, spec);
      drawNoseAndMouth(ctx, spec, expr);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  tex.userData.sharedCached = true;
  return tex;
}

export function getFaceMaterialSet(
  archetype: ModelArchetype,
  gradientMap: THREE.DataTexture,
): FaceMaterialSet {
  const existing = faceMatCache.get(archetype);
  if (existing) return existing;

  const makeMat = (expr: FaceExpression): THREE.MeshToonMaterial => {
    const tex = createFaceCanvasTexture(archetype, expr);
    const mat = new THREE.MeshToonMaterial({
      color: '#ffffff',
      ...(tex ? { map: tex, transparent: true, alphaTest: 0.38 } : {}),
      gradientMap,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    mat.userData.sharedCached = true;
    return mat;
  };

  const set: FaceMaterialSet = {
    normal: makeMat('normal'),
    blink: makeMat('blink'),
    attack: makeMat('attack'),
    faint: makeMat('faint'),
  };
  faceMatCache.set(archetype, set);
  return set;
}
