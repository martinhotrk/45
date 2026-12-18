import type * as THREE from 'three';
import type { ProceduralRigParts } from './modelUtils';

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutBack(x: number): number {
  const t = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInOutCubic(x: number): number {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuad(x: number): number {
  const t = clamp01(x);
  return 1 - (1 - t) * (1 - t);
}

export function applyBatchFourBasicAttack(
  rig: ProceduralRigParts,
  motion: string,
  progress: number,
  setSquashVolume: (target: THREE.Object3D, sy: number) => void,
): boolean {
  const ant = progress < 0.28 ? easeInOutCubic(progress / 0.28) : 0;
  const strike =
    progress >= 0.28 && progress < 0.62
      ? easeOutBack((progress - 0.28) / 0.34)
      : progress >= 0.62
        ? 1 - easeOutQuad((progress - 0.62) / 0.38)
        : 0;

  switch (motion) {
    case 'honey_dipper': {
      rig.body.rotation.y += -ant * 0.28 + strike * 0.36;
      rig.body.position.y += strike * 0.05;
      setSquashVolume(rig.body, 1 - ant * 0.08 + strike * 0.1);
      if (rig.armR) {
        rig.armR.rotation.x -= -ant * 0.85 + strike * 1.25;
        rig.armR.rotation.z -= strike * 0.24;
      }
      if (rig.armL) {
        rig.armL.rotation.x += strike * 0.35;
        rig.armL.rotation.y += strike * 0.2;
      }
      return true;
    }
    case 'water_jet': {
      rig.body.rotation.x += -ant * 0.12 + strike * 0.18;
      rig.body.position.z += strike * 0.08 - ant * 0.05;
      setSquashVolume(rig.body, 1 - ant * 0.08 + strike * 0.1);
      if (rig.armR) {
        rig.armR.rotation.x -= -ant * 0.55 + strike * 1.15;
        rig.armR.rotation.z += strike * 0.16;
      }
      if (rig.armL) {
        rig.armL.rotation.x += strike * 0.4;
        rig.armL.rotation.z += strike * 0.22;
      }
      return true;
    }
    case 'flask_toss': {
      // Folha do Alquimista: braço esquerdo arremessa em arco, braço direito equilibra para cima
      rig.body.rotation.y += ant * 0.24 - strike * 0.38;
      rig.body.rotation.x += -ant * 0.1 + strike * 0.2;
      setSquashVolume(rig.body, 1 - ant * 0.1 + strike * 0.12);
      if (rig.armL) {
        rig.armL.rotation.x -= -ant * 0.95 + strike * 1.38;
        rig.armL.rotation.z += ant * 0.22 - strike * 0.18;
      }
      if (rig.armR) {
        rig.armR.rotation.x -= ant * 0.4 + strike * 0.48;
        rig.armR.rotation.z -= strike * 0.35;
      }
      return true;
    }
    case 'tactical_dart': {
      rig.body.rotation.y += -ant * 0.4 + strike * 0.55;
      rig.body.position.z += strike * 0.11;
      setSquashVolume(rig.body, 1 - ant * 0.1 + strike * 0.12);
      if (rig.armR) {
        rig.armR.rotation.x -= -ant * 0.7 + strike * 1.32;
        rig.armR.rotation.y -= strike * 0.3;
      }
      if (rig.armL) {
        rig.armL.rotation.x += strike * 0.48;
      }
      return true;
    }
    default:
      return false;
  }
}

export function applyBatchFourSpecialAttack(
  rig: ProceduralRigParts,
  motion: string,
  progress: number,
  setSquashVolume: (target: THREE.Object3D, sy: number) => void,
): boolean {
  const wave = Math.sin(progress * Math.PI);

  switch (motion) {
    case 'swarm_harvest': {
      const lift = progress < 0.4 ? easeOutQuad(progress / 0.4) : 1 - easeOutQuad((progress - 0.4) / 0.6);
      rig.body.position.y += wave * 0.13;
      rig.body.rotation.y += Math.sin(progress * Math.PI * 2) * 0.22;
      setSquashVolume(rig.body, 1 + lift * 0.14);
      if (rig.armR) {
        rig.armR.rotation.x -= lift * 1.15;
        rig.armR.rotation.z -= lift * 0.35;
      }
      if (rig.armL) {
        rig.armL.rotation.x -= lift * 0.75;
        rig.armL.rotation.z += lift * 0.4;
      }
      if (rig.accessory) {
        rig.accessory.rotation.z += progress * Math.PI * 2;
      }
      return true;
    }
    case 'tide_wave': {
      const windup = progress < 0.35 ? easeInOutCubic(progress / 0.35) : 0;
      const sweep = progress >= 0.35 ? easeOutBack((progress - 0.35) / 0.65) : 0;
      rig.body.rotation.y += -windup * 0.58 + Math.sin(sweep * Math.PI) * 0.78;
      rig.body.position.y += Math.sin(progress * Math.PI) * 0.12;
      setSquashVolume(rig.body, 1 - windup * 0.14 + Math.sin(sweep * Math.PI) * 0.16);
      if (rig.armR) {
        rig.armR.rotation.x -= windup * 0.5 + Math.sin(sweep * Math.PI) * 1.35;
        rig.armR.rotation.z -= Math.sin(sweep * Math.PI) * 0.55;
      }
      if (rig.armL) {
        rig.armL.rotation.z += wave * 0.55;
      }
      return true;
    }
    case 'alchemy_splash': {
      const shake = progress < 0.38 ? Math.sin(progress * Math.PI * 10) * 0.25 : 0;
      const lob = progress >= 0.38 ? Math.sin(((progress - 0.38) / 0.62) * Math.PI) : 0;
      rig.body.position.y += lob * 0.14;
      rig.body.rotation.z += shake * 0.18;
      rig.body.rotation.x += lob * 0.24;
      setSquashVolume(rig.body, 1 - (progress < 0.38 ? 0.1 : -lob * 0.16));
      if (rig.armL) {
        rig.armL.rotation.x -= lob * 1.45 + Math.abs(shake) * 0.4;
        rig.armL.rotation.z += shake * 0.45;
      }
      if (rig.armR) {
        rig.armR.rotation.x -= lob * 0.75;
        rig.armR.rotation.z -= lob * 0.42;
      }
      return true;
    }
    case 'shadow_strike': {
      const crouch = progress < 0.3 ? easeOutQuad(progress / 0.3) : 0;
      const dash = progress >= 0.3 ? Math.sin(((progress - 0.3) / 0.7) * Math.PI) : 0;
      setSquashVolume(rig.body, 1 - crouch * 0.26 + dash * 0.18);
      rig.body.position.z += dash * 0.3 - crouch * 0.08;
      rig.body.rotation.y += dash * 0.65 - crouch * 0.25;
      if (rig.armR) {
        rig.armR.rotation.x -= dash * 1.35;
        rig.armR.rotation.y -= dash * 0.48;
      }
      if (rig.armL) {
        rig.armL.rotation.x -= crouch * 0.5 + dash * 0.95;
        rig.armL.rotation.z += dash * 0.4;
      }
      return true;
    }
    default:
      return false;
  }
}
