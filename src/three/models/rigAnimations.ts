import * as THREE from 'three';
import type { UnitAnimState } from '../../types/game';
import type { ProceduralRigParts } from './modelUtils';
import { CREATURE_MOTION_PROFILES, type CreatureMotionProfile } from './rigProfiles';
import {
  applyBatchFourBasicAttack,
  applyBatchFourSpecialAttack,
} from './batchFourRigMotions';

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

function dampedOsc(t: number, freq: number, decay: number): number {
  return Math.sin(t * freq) * Math.exp(-decay * t);
}

/**
 * Converte onda senoidal em curva suavizada (nunca senoide pura seca).
 */
function smoothWave(phase: number): number {
  const s = Math.sin(phase);
  const u = (s + 1) * 0.5;
  return easeInOutCubic(u) * 2 - 1;
}

function setSquashVolume(target: THREE.Object3D, sy: number): void {
  const clampedY = Math.max(0.35, sy);
  const sxz = 1 / Math.sqrt(clampedY);
  const base = target.userData?.restScale as THREE.Vector3 | undefined;
  if (base) {
    target.scale.set(base.x * sxz, base.y * clampedY, base.z * sxz);
  } else {
    target.scale.set(sxz, clampedY, sxz);
  }
}

function restorePart(obj: THREE.Object3D | undefined): void {
  if (!obj) return;
  const rp = obj.userData?.restPos as THREE.Vector3 | undefined;
  const rr = obj.userData?.restRot as THREE.Euler | undefined;
  const rs = obj.userData?.restScale as THREE.Vector3 | undefined;
  if (rp) obj.position.copy(rp);
  if (rr) obj.rotation.copy(rr);
  if (rs) obj.scale.copy(rs);
}

function restoreRigRestPose(rig: ProceduralRigParts): void {
  restorePart(rig.body);
  restorePart(rig.head);
  restorePart(rig.bulbOrBack);
  restorePart(rig.weaponArm);
  restorePart(rig.armL);
  restorePart(rig.armR);
  restorePart(rig.earL);
  restorePart(rig.earR);
  restorePart(rig.eyeL);
  restorePart(rig.eyeR);
  restorePart(rig.mouth);
  restorePart(rig.accessory);
  for (const leg of rig.legs) restorePart(leg);
  for (const seg of rig.tailSegments) restorePart(seg);

  if (rig.archetype === 'forest_archer' && rig.accessory) {
    rig.accessory.visible = false;
  }
  if (rig.eyeL) rig.eyeL.visible = true;
  if (rig.eyeR) rig.eyeR.visible = true;
  for (const xMark of rig.faintMarks) {
    xMark.visible = false;
  }
  if (rig.fxRing) {
    rig.fxRing.visible = false;
    rig.fxRing.position.set(0, 0.06, 0);
    rig.fxRing.scale.set(1, 1, 1);
  }
}

function setDrawnFaceExpression(
  rig: ProceduralRigParts,
  expr: 'normal' | 'blink' | 'attack' | 'faint',
): void {
  if (!rig.faceMesh || !rig.faceMaterials) return;
  const mat = rig.faceMaterials[expr];
  rig.faceMesh.userData.baseMaterial = mat;
  if (rig.faceMesh.material !== mat) {
    rig.faceMesh.material = mat;
  }
}

function applyEyeBlinkAndExpression(
  rig: ProceduralRigParts,
  profile: CreatureMotionProfile,
  state: UnitAnimState,
  localTime: number,
  progress: number,
): void {
  if (state === 'Faint') {
    if (rig.eyeL) rig.eyeL.visible = false;
    if (rig.eyeR) rig.eyeR.visible = false;
    for (const m of rig.faintMarks) {
      m.visible = true;
    }
    setDrawnFaceExpression(rig, 'faint');
    return;
  }

  let blinkScaleY = 1;
  let expr: 'normal' | 'blink' | 'attack' | 'faint' = 'normal';

  if (state === 'Idle' || state === 'Walk') {
    const cycle = (localTime % profile.blinkInterval) / profile.blinkInterval;
    if (cycle > 0.92) {
      const blinkP = (cycle - 0.92) / 0.08;
      blinkScaleY = 1 - Math.sin(blinkP * Math.PI) * 0.9;
      expr = 'blink';
    }
  } else if (state === 'Attack_Basic') {
    const strikeWin = Math.sin(progress * Math.PI);
    blinkScaleY = 1 - strikeWin * 0.28;
    expr = 'attack';
  } else if (state === 'Attack_Special' || state === 'Evolve_Up') {
    const pop = 1 + Math.sin(progress * Math.PI) * 0.24;
    if (rig.eyeL) rig.eyeL.scale.multiplyScalar(pop);
    if (rig.eyeR) rig.eyeR.scale.multiplyScalar(pop);
    if (rig.mouth) {
      rig.mouth.scale.y *= 1 + Math.sin(progress * Math.PI) * 1.1;
    }
    setDrawnFaceExpression(rig, 'attack');
    return;
  }

  if (rig.eyeL) rig.eyeL.scale.y *= blinkScaleY;
  if (rig.eyeR) rig.eyeR.scale.y *= blinkScaleY;
  setDrawnFaceExpression(rig, expr);
}

function applyOverlapFollow(
  rig: ProceduralRigParts,
  localTime: number,
  freq: number,
  amp: number,
): void {
  if (rig.earL) {
    rig.earL.rotation.z += smoothWave(localTime * freq - 0.45) * amp;
    rig.earL.rotation.x += smoothWave(localTime * freq * 0.7 - 0.3) * amp * 0.25;
  }
  if (rig.earR) {
    rig.earR.rotation.z -= smoothWave(localTime * freq - 0.72) * amp * 0.94;
    rig.earR.rotation.x += smoothWave(localTime * freq * 0.7 - 0.65) * amp * 0.25;
  }
  rig.tailSegments.forEach((seg: THREE.Object3D, idx: number) => {
    const lag = (idx + 1) * 0.55;
    seg.rotation.y += smoothWave(localTime * freq - lag) * amp * (1.2 + idx * 0.25);
    seg.rotation.x += smoothWave(localTime * freq * 0.8 - lag) * amp * 0.35;
  });
}

function applyIdleMotion(
  rig: ProceduralRigParts,
  profile: CreatureMotionProfile,
  localTime: number,
): void {
  const breath = smoothWave(localTime * profile.idleBreathSpeed);
  const weightShift = smoothWave(localTime * profile.idleBreathSpeed * 0.52);
  const sy = 1 + breath * profile.idleSquash;
  setSquashVolume(rig.body, sy);
  rig.body.position.y += Math.max(0, breath) * 0.015;
  rig.body.rotation.z += weightShift * 0.026;

  if (rig.head) {
    // Olhada periódica para os lados em curva suave com leve inclinação curiosa
    const glance = smoothWave(localTime * 0.85) * smoothWave(localTime * 0.42);
    rig.head.rotation.y += glance * profile.headGlanceAmp;
    rig.head.rotation.z += glance * 0.045;
    rig.head.rotation.x += breath * 0.045;
  }
  if (rig.bulbOrBack) {
    if (rig.archetype === 'prism_sentinel') {
      rig.bulbOrBack.rotation.y += localTime * 1.1;
      rig.bulbOrBack.position.y += breath * 0.03;
    } else if (rig.archetype === 'lunar_golem') {
      rig.bulbOrBack.rotation.y += localTime * 0.72;
      rig.bulbOrBack.position.y += breath * 0.018;
    } else if (rig.archetype === 'enemy_quebra_selo') {
      rig.bulbOrBack.position.y += Math.sin(localTime * 2.8) * 0.025;
      rig.bulbOrBack.rotation.y += Math.sin(localTime * 1.4) * 0.08;
    } else if (rig.archetype === 'enemy_berranteiro') {
      rig.bulbOrBack.scale.setScalar(1 + Math.max(0, breath) * 0.035);
    } else {
      rig.bulbOrBack.rotation.x += breath * 0.035;
    }
  }
  if (rig.armL) {
    rig.armL.rotation.x += breath * 0.095;
    rig.armL.rotation.z -= breath * 0.04;
  }
  if (rig.armR) {
    rig.armR.rotation.x -= breath * 0.085;
    rig.armR.rotation.z += breath * 0.04;
  }
  if (
    rig.accessory &&
    rig.archetype !== 'enemy_escudeco' &&
    rig.archetype !== 'enemy_quebra_selo' &&
    rig.archetype !== 'enemy_rastreiro' &&
    rig.archetype !== 'forest_archer'
  ) {
    rig.accessory.rotation.z += smoothWave(localTime * 2.2) * 0.14;
  }

  applyOverlapFollow(rig, localTime, profile.idleBreathSpeed * 1.15, profile.idleSwayAmp);
}

function applyWalkMotion(
  rig: ProceduralRigParts,
  profile: CreatureMotionProfile,
  localTime: number,
  speedScale: number,
): void {
  const f = profile.walkFreq * Math.max(0.75, speedScale);
  const phase = localTime * f;
  const stride = smoothWave(phase);
  const stepLift = Math.pow(Math.abs(Math.sin(phase)), 0.75);

  if (profile.walkGait === 'wisp') {
    // Flutuação ondulada em figura-8 com balanço suave e cauda em cadeia
    rig.body.position.y += 0.05 + smoothWave(phase * 0.8) * profile.walkBounce;
    rig.body.position.x += smoothWave(phase * 0.4) * 0.045;
    rig.body.rotation.x += profile.walkLean * (0.7 + stride * 0.3);
    rig.body.rotation.z += smoothWave(phase * 0.4) * 0.12;
    if (rig.bulbOrBack) rig.bulbOrBack.rotation.y += localTime * 2.4;
    if (rig.accessory) rig.accessory.rotation.z += stride * 0.25;
  } else if (profile.walkGait === 'scout') {
    // Corrida rápida e nervosa de passos curtos e inclinação agressiva
    rig.body.position.y += stepLift * profile.walkBounce;
    rig.body.rotation.x += profile.walkLean;
    rig.body.rotation.z += stride * 0.08;
    setSquashVolume(rig.body, 1 + (stepLift - 0.5) * 0.14);
    if (rig.head) {
      rig.head.rotation.x -= profile.walkLean * 0.55;
      rig.head.rotation.y += smoothWave(phase * 1.5) * 0.12;
    }
  } else if (profile.walkGait === 'armored') {
    // Passos pesados com micro-tremor no próprio modelo a cada pisada
    const impact = Math.max(0, -Math.cos(phase * 2));
    const microThud = impact > 0.85 ? dampedOsc((impact - 0.85) * 3, 28, 3) * 0.02 : 0;
    rig.body.position.y += stepLift * profile.walkBounce + microThud;
    rig.body.rotation.z += stride * 0.09;
    rig.body.rotation.x += profile.walkLean;
    setSquashVolume(rig.body, 1 - impact * 0.08);
  } else if (profile.walkGait === 'boss') {
    // Passos lentos e largos com torção de tronco e pose imponente
    const impact = Math.max(0, -Math.cos(phase * 2));
    rig.body.position.y += stepLift * profile.walkBounce;
    rig.body.rotation.y += stride * 0.14;
    rig.body.rotation.z += stride * 0.06;
    rig.body.rotation.x += profile.walkLean;
    setSquashVolume(rig.body, 1 - impact * 0.06);
    if (rig.armL) rig.armL.rotation.x -= stride * 0.48;
    if (rig.armR) rig.armR.rotation.x += stride * 0.48;
  } else {
    rig.body.position.y += stepLift * profile.walkBounce;
    rig.body.rotation.z += stride * 0.07;
    rig.body.rotation.x += profile.walkLean;
    setSquashVolume(rig.body, 1 + (stepLift - 0.5) * 0.08);
  }

  if (rig.legs.length === 4) {
    rig.legs[0].rotation.x += stride * 0.55;
    rig.legs[1].rotation.x -= stride * 0.55;
    rig.legs[2].rotation.x -= stride * 0.55;
    rig.legs[3].rotation.x += stride * 0.55;
  } else {
    rig.legs.forEach((leg: THREE.Object3D, i: number) => {
      const sign = i % 2 === 0 ? 1 : -1;
      leg.rotation.x += stride * 0.5 * sign;
    });
  }

  if (rig.archetype === 'enemy_quebra_selo' && rig.bulbOrBack) {
    rig.bulbOrBack.position.y += Math.sin(localTime * 3.4) * 0.03;
  }

  applyOverlapFollow(rig, localTime, f * 0.9, 0.22);
}

function applyBasicAttack(
  rig: ProceduralRigParts,
  profile: CreatureMotionProfile,
  progress: number,
): void {
  if (applyBatchFourBasicAttack(rig, profile.basicAttack, progress, setSquashVolume)) {
    return;
  }

  // Fases: 0..0.28 antecipação (recuo) | 0.28..0.58 golpe (SpawnPoint) | 0.58..1 recuperação
  const ant = progress < 0.28 ? easeInOutCubic(progress / 0.28) : 0;
  const strike =
    progress >= 0.28 && progress < 0.62
      ? easeOutBack((progress - 0.28) / 0.34)
      : progress >= 0.62
        ? 1 - easeOutQuad((progress - 0.62) / 0.38)
        : 0;

  if (profile.basicAttack === 'aoe_arc') {
    if (rig.archetype === 'ember_lantern' && (rig.formLevel ?? 1) >= 2) {
      const spin = -ant * 0.25 + strike * 0.42;
      rig.body.rotation.y += spin;
      rig.body.position.y += strike * 0.06;
      setSquashVolume(rig.body, 1 - ant * 0.1 + strike * 0.12);
      if (rig.armL) rig.armL.rotation.x -= -ant * 0.5 + strike * 0.95;
      if (rig.armR) {
        rig.armR.rotation.x -= ant * 0.28 + strike * 0.42;
        rig.armR.rotation.z -= strike * 0.18;
      }
      return;
    }
    const spin = -ant * 0.35 + strike * 0.65;
    rig.body.rotation.y += spin;
    rig.body.position.y += strike * 0.08 - ant * 0.04;
    setSquashVolume(rig.body, 1 - ant * 0.14 + strike * 0.16);
    if (rig.armL) rig.armL.rotation.x -= -ant * 0.7 + strike * 1.1;
    if (rig.armR) rig.armR.rotation.x -= -ant * 0.7 + strike * 1.1;
  } else if (profile.basicAttack === 'sniper_recoil') {
    const recoil = -ant * 0.08 + strike * 0.16;
    rig.body.position.z -= recoil;
    rig.body.rotation.x -= strike * 0.16 - ant * 0.08;
    setSquashVolume(rig.body, 1 - ant * 0.08 + strike * 0.12);
    if (rig.head) rig.head.rotation.x += ant * 0.12 - strike * 0.18;
    if (rig.weaponArm) rig.weaponArm.rotation.x -= strike * 0.65;
  } else if (profile.basicAttack === 'heavy_charge') {
    const lunge = -ant * 0.12 + strike * 0.24;
    rig.body.position.z += lunge;
    rig.body.rotation.x += -ant * 0.18 + strike * 0.34;
    setSquashVolume(rig.body, 1 - ant * 0.16 + strike * 0.14);
    if (rig.armL) rig.armL.rotation.x += ant * 0.85 - strike * 1.25;
    if (rig.armR) rig.armR.rotation.x += ant * 0.85 - strike * 1.25;
  } else if (profile.basicAttack === 'elastic_whip') {
    // Braço direito estica elástico para frente e recolhe com mola
    const twist = -ant * 0.34 + strike * 0.42;
    rig.body.rotation.y += twist;
    setSquashVolume(rig.body, 1 - ant * 0.1 + strike * 0.14);
    if (rig.weaponArm) {
      rig.weaponArm.rotation.x -= ant * 0.45 - strike * 1.15;
      rig.weaponArm.scale.set(1, 1 + strike * 0.38, 1 + strike * 0.85);
    }
    if (rig.armL) {
      rig.armL.rotation.x += strike * 0.45;
    }
  } else if (profile.basicAttack === 'bow_shot') {
    // 6 estágios da folha oficial: Espera -> Alcance -> Encaixe -> Mira -> Disparo -> Recuperação
    let aimBlend = 0;
    let drawPull = 0;
    let reachBlend = 0;
    let releaseRecoil = 0;
    let showNockedArrow = false;

    if (progress < 0.18) {
      reachBlend = easeInOutCubic(progress / 0.18);
      aimBlend = reachBlend * 0.35;
    } else if (progress < 0.38) {
      const k = easeInOutCubic((progress - 0.18) / 0.2);
      reachBlend = 1 - k;
      aimBlend = 0.35 + k * 0.65;
      drawPull = k * 0.22;
      showNockedArrow = k > 0.25;
    } else if (progress < 0.66) {
      const k = easeOutQuad((progress - 0.38) / 0.28);
      aimBlend = 1;
      drawPull = 0.22 + k * 0.78;
      showNockedArrow = true;
    } else if (progress < 0.8) {
      const k = easeOutQuad((progress - 0.66) / 0.14);
      aimBlend = 1 - k * 0.18;
      drawPull = (1 - k) * 0.15;
      releaseRecoil = Math.sin(k * Math.PI);
      showNockedArrow = false;
    } else {
      const k = easeInOutCubic((progress - 0.8) / 0.2);
      aimBlend = 0.82 * (1 - k);
      releaseRecoil = (1 - k) * 0.12;
      showNockedArrow = false;
    }

    rig.body.rotation.y -= aimBlend * 0.48 - reachBlend * 0.14;
    rig.body.position.z -= releaseRecoil * 0.04;
    setSquashVolume(rig.body, 1 - drawPull * 0.06 + releaseRecoil * 0.08);
    if (rig.head) {
      rig.head.rotation.y += aimBlend * 0.44;
      rig.head.rotation.x += drawPull * 0.06 - releaseRecoil * 0.08;
    }
    if (rig.armL) {
      rig.armL.rotation.x -= aimBlend * 1.24 + releaseRecoil * 0.12;
      rig.armL.rotation.y += aimBlend * 0.18;
      rig.armL.rotation.z -= aimBlend * 0.12;
    }
    if (rig.bulbOrBack) {
      rig.bulbOrBack.rotation.x += aimBlend * 0.92;
      rig.bulbOrBack.rotation.y += aimBlend * 0.32;
      rig.bulbOrBack.rotation.z -= aimBlend * 0.24;
    }
    if (rig.armR) {
      rig.armR.rotation.x -= reachBlend * 2.25 + aimBlend * (1.18 + drawPull * 0.24);
      rig.armR.rotation.z += reachBlend * 0.22 + aimBlend * (0.42 - drawPull * 0.52);
      rig.armR.position.z -= drawPull * 0.035 + releaseRecoil * 0.05;
    }
    if (rig.accessory) {
      rig.accessory.visible = showNockedArrow;
      if (showNockedArrow) {
        rig.accessory.position.z = 0.04 - drawPull * 0.11;
      }
    }
  } else {
    // support_embrace: abraço/sopro suave sem recuar
    const swell = Math.sin(progress * Math.PI);
    setSquashVolume(rig.body, 1 + swell * 0.12);
    rig.body.position.y += swell * 0.05;
    if (rig.armL) rig.armL.rotation.y += swell * 0.55;
    if (rig.armR) rig.armR.rotation.y -= swell * 0.55;
    if (rig.head) rig.head.rotation.x -= swell * 0.12;
  }
}

function applySpecialAttack(
  rig: ProceduralRigParts,
  profile: CreatureMotionProfile,
  progress: number,
): void {
  const wave = Math.sin(progress * Math.PI);
  const pop = easeOutBack(Math.min(1, progress * 1.4));

  if (rig.fxRing) {
    rig.fxRing.visible = true;
    const ringScale = 0.6 + easeOutQuad(progress) * 1.55;
    rig.fxRing.scale.set(ringScale, 1, ringScale);
  }

  if (applyBatchFourSpecialAttack(rig, profile.specialAttack, progress, setSquashVolume)) {
    return;
  }

  switch (profile.specialAttack) {
    case 'rede_viva': {
      if (rig.archetype === 'flora_crest' && (rig.formLevel ?? 1) >= 2) {
        // Cipoalho V2 (Cipó-Elo / Casulo de Raízes):
        // 1. Concentra luz nas mãos -> 2. Lança o cipó / anel à frente -> 3. Recupera
        const gather =
          progress < 0.34
            ? easeInOutCubic(progress / 0.34)
            : progress < 0.5
              ? 1 - (progress - 0.34) / 0.16
              : 0;
        const cast =
          progress >= 0.3 && progress < 0.72
            ? easeOutBack((progress - 0.3) / 0.42)
            : progress >= 0.72
              ? 1 - easeOutQuad((progress - 0.72) / 0.28)
              : 0;
        rig.body.position.y += gather * 0.03 + cast * 0.04;
        rig.body.position.z += cast * 0.08 - gather * 0.04;
        rig.body.rotation.x += cast * 0.14 - gather * 0.08;
        setSquashVolume(rig.body, 1 - gather * 0.12 + cast * 0.1);
        if (rig.head) {
          rig.head.rotation.x += gather * 0.1 - cast * 0.08;
        }
        if (rig.armL) {
          rig.armL.rotation.x -= gather * 0.85 - cast * 0.32;
          rig.armL.rotation.y += gather * 0.46;
        }
        if (rig.armR) {
          rig.armR.rotation.x -= gather * 0.85 + cast * 1.15;
          rig.armR.rotation.y -= gather * 0.46;
          rig.armR.rotation.z -= cast * 0.22;
        }
        if (rig.fxRing) {
          rig.fxRing.position.y = 0.22 + gather * 0.24;
          const rScale = 0.45 + gather * 0.4 + cast * 0.85;
          rig.fxRing.scale.set(rScale, 1, rScale);
        }
        break;
      }
      // Bate patas/mãos no chão; zona aparece em onda
      const slam = progress < 0.35 ? easeOutQuad(progress / 0.35) : 1 - progress;
      rig.body.position.y += progress < 0.3 ? Math.sin((progress / 0.3) * Math.PI) * 0.16 : -0.04 * slam;
      setSquashVolume(rig.body, progress > 0.3 ? 1 - slam * 0.28 : 1.15);
      if (rig.armL) rig.armL.rotation.x -= wave * 0.9;
      if (rig.armR) rig.armR.rotation.x -= wave * 0.9;
      break;
    }
    case 'po_vagaluz': {
      if (rig.archetype === 'ember_lantern' && (rig.formLevel ?? 1) >= 2) {
        // Lamparim V2 (Rastro de Brasa & Lanterna Guardiã):
        // 1. Lanterna brilha / concentra chama -> 2. Balança cajado & solta à frente -> 3. Recupera
        const gather =
          progress < 0.3
            ? easeInOutCubic(progress / 0.3)
            : progress < 0.45
              ? 1 - (progress - 0.3) / 0.15
              : 0;
        const swing =
          progress >= 0.24 && progress < 0.72
            ? Math.sin(((progress - 0.24) / 0.48) * Math.PI)
            : 0;
        rig.body.position.y += gather * 0.04 + swing * 0.09;
        rig.body.rotation.y += gather * 0.16 - swing * 0.42;
        rig.body.rotation.x += swing * 0.12 - gather * 0.06;
        setSquashVolume(rig.body, 1 - gather * 0.1 + swing * 0.12);
        if (rig.armR) {
          rig.armR.rotation.x -= gather * 0.35 + swing * 0.85;
          rig.armR.rotation.z -= gather * 0.16 - swing * 0.32;
        }
        if (rig.armL) {
          rig.armL.rotation.x -= gather * 0.78 + swing * 0.92;
          rig.armL.rotation.y += gather * 0.35;
        }
        if (rig.bulbOrBack) {
          const glowBoost = 1 + gather * 0.45 + swing * 0.25;
          rig.bulbOrBack.scale.setScalar(glowBoost);
          rig.bulbOrBack.rotation.z += swing * 0.28;
        }
        if (rig.fxRing) {
          rig.fxRing.position.y = 0.14 + progress * 0.42;
        }
        break;
      }
      // Ergue a lanterna e projeta brasas douradas à frente sem girar descontroladamente
      const cast = progress < 0.4 ? easeOutQuad(progress / 0.4) : 1 - easeOutQuad((progress - 0.4) / 0.6);
      rig.body.position.y += wave * 0.14;
      rig.body.rotation.x -= cast * 0.16;
      if (rig.weaponArm) rig.weaponArm.rotation.x -= cast * 0.95;
      if (rig.armL) rig.armL.rotation.x -= cast * 0.72;
      if (rig.fxRing) rig.fxRing.position.y = 0.12 + progress * 0.52;
      if (rig.bulbOrBack) rig.bulbOrBack.scale.setScalar(1 + wave * 0.45);
      break;
    }
    case 'knockback': {
      // Inspira largo e solta onda circular sonora
      const inhale = progress < 0.4 ? easeInOutCubic(progress / 0.4) : 0;
      const blast = progress >= 0.4 ? easeOutBack((progress - 0.4) / 0.6) : 0;
      setSquashVolume(rig.body, 1 - inhale * 0.2 + blast * 0.22);
      if (rig.weaponArm) rig.weaponArm.rotation.x -= blast * 1.1;
      break;
    }
    case 'rasante': {
      // Carrega aura elétrica, dobra as asas e mergulha veloz para frente antes de retornar
      const charge = progress < 0.25 ? easeOutQuad(progress / 0.25) : 0;
      const dash =
        progress >= 0.25 && progress < 0.64
          ? Math.sin(((progress - 0.25) / 0.39) * Math.PI)
          : 0;
      rig.body.position.z += dash * 0.42 - charge * 0.08;
      rig.body.position.y += charge * 0.12 + dash * 0.18;
      rig.body.rotation.x += dash * 0.32 - charge * 0.12;
      setSquashVolume(rig.body, 1 - charge * 0.12 + dash * 0.1);
      if (rig.armL) {
        rig.armL.rotation.y += dash * 0.85;
        rig.armL.rotation.z -= charge * 0.35 - dash * 0.3;
      }
      if (rig.armR) {
        rig.armR.rotation.y -= dash * 0.85;
        rig.armR.rotation.z += charge * 0.35 - dash * 0.3;
      }
      break;
    }
    case 'armor_strip': {
      // 4 batidas rápidas + 1 batida final mais forte
      if (progress < 0.72) {
        const beat = Math.sin(progress * Math.PI * 8);
        if (rig.armL) rig.armL.rotation.x += Math.max(0, beat) * 0.9;
        if (rig.armR) rig.armR.rotation.x += Math.max(0, -beat) * 0.9;
        rig.body.rotation.z += beat * 0.08;
      } else {
        const fin = Math.sin(((progress - 0.72) / 0.28) * Math.PI);
        if (rig.armL) rig.armL.rotation.x -= fin * 1.35;
        if (rig.armR) rig.armR.rotation.x -= fin * 1.35;
        setSquashVolume(rig.body, 1 - fin * 0.24);
      }
      break;
    }
    case 'focus_cleave': {
      // Concentra escudos orbitais, brilha crescendo e libera feixe
      if (rig.bulbOrBack) {
        rig.bulbOrBack.rotation.y += progress * Math.PI * 5;
        const tighten = progress < 0.6 ? 1 - progress * 0.35 : 1.25;
        rig.bulbOrBack.scale.setScalar(tighten);
      }
      rig.body.position.y += wave * 0.14;
      setSquashVolume(rig.body, 1 + (progress > 0.6 ? 0.2 : -0.1 * progress));
      break;
    }
    case 'vento_favor': {
      // Pirueta soltando brisa por cima do time
      rig.body.rotation.y += easeInOutCubic(progress) * Math.PI * 2;
      rig.body.position.y += wave * 0.14;
      if (rig.armL) rig.armL.rotation.z -= wave * 0.45;
      if (rig.fxRing) rig.fxRing.position.y = 0.25 + wave * 0.3;
      break;
    }
    case 'veu': {
      // Ergue os braços e a névoa se espalha em disco
      rig.body.position.y += wave * 0.12;
      if (rig.armL) rig.armL.rotation.z += wave * 0.9;
      if (rig.armR) rig.armR.rotation.z -= wave * 0.9;
      if (rig.bulbOrBack) rig.bulbOrBack.rotation.y += progress * Math.PI * 2;
      break;
    }
    case 'gravity_call': {
      // Finque defensivo e pulso gravitacional com fragmentos orbitando rápido
      const brace = progress < 0.35 ? easeOutQuad(progress / 0.35) : 1 - (progress - 0.35) / 0.65;
      setSquashVolume(rig.body, 1 - brace * 0.16);
      rig.body.position.y += wave * 0.06;
      if (rig.armL) {
        rig.armL.rotation.x -= brace * 0.65;
        rig.armL.rotation.z += brace * 0.32;
      }
      if (rig.armR) {
        rig.armR.rotation.x -= brace * 0.65;
        rig.armR.rotation.z -= brace * 0.32;
      }
      if (rig.bulbOrBack) {
        rig.bulbOrBack.rotation.y += progress * Math.PI * 3.2;
        rig.bulbOrBack.scale.setScalar(1 + wave * 0.25);
      }
      break;
    }
    case 'rescue_lasso': {
      // Arremessa o laço elástico com o braço direito e puxa para trás com firmeza
      const cast = progress < 0.45 ? easeOutBack(progress / 0.45) : 1 - easeOutQuad((progress - 0.45) / 0.55);
      rig.body.rotation.x -= cast * 0.18;
      rig.body.rotation.y += (progress < 0.45 ? -1 : 1) * wave * 0.35;
      setSquashVolume(rig.body, 1 + cast * 0.12);
      if (rig.weaponArm) {
        rig.weaponArm.rotation.x -= 1.05 * cast;
        rig.weaponArm.scale.set(1, 1 + cast * 0.45, 1 + cast * 1.15);
      }
      if (rig.armL) {
        rig.armL.rotation.z += cast * 0.55;
      }
      break;
    }
    case 'flecha_travessia': {
      // 5 estágios da folha especial: Carga -> Brilho na Ponta -> Disparo Reto -> Travessia -> Fim
      let stance = 0;
      let chargeCurl = 0;
      let drawPull = 0;
      let releaseSnap = 0;
      let showNockedArrow = false;

      if (progress < 0.26) {
        const k = easeInOutCubic(progress / 0.26);
        stance = k * 0.65;
        chargeCurl = Math.sin(k * Math.PI * 0.85);
        showNockedArrow = false;
      } else if (progress < 0.62) {
        const k = easeOutQuad((progress - 0.26) / 0.36);
        stance = 0.65 + k * 0.35;
        drawPull = 0.35 + k * 0.65;
        showNockedArrow = true;
      } else if (progress < 0.82) {
        const k = easeOutQuad((progress - 0.62) / 0.2);
        stance = 1 - k * 0.2;
        drawPull = (1 - k) * 0.12;
        releaseSnap = Math.sin(k * Math.PI);
        showNockedArrow = false;
      } else {
        const k = easeInOutCubic((progress - 0.82) / 0.18);
        stance = 0.8 * (1 - k);
        showNockedArrow = false;
      }

      rig.body.rotation.y -= stance * 0.56 - chargeCurl * 0.16;
      rig.body.position.y -= stance * 0.035;
      rig.body.position.z -= releaseSnap * 0.08;
      setSquashVolume(rig.body, 1 - chargeCurl * 0.1 - drawPull * 0.06 + releaseSnap * 0.14);
      if (rig.head) {
        rig.head.rotation.y += stance * 0.5;
        rig.head.rotation.x += chargeCurl * 0.1 - releaseSnap * 0.12;
      }
      if (rig.legs.length >= 2) {
        rig.legs[0].rotation.z -= stance * 0.16;
        rig.legs[1].rotation.z += stance * 0.16;
      }
      if (rig.armL) {
        rig.armL.rotation.x -= stance * 1.28 + releaseSnap * 0.16;
        rig.armL.rotation.y += stance * 0.22;
        rig.armL.rotation.z -= stance * 0.12;
      }
      if (rig.bulbOrBack) {
        rig.bulbOrBack.rotation.x += stance * 0.94;
        rig.bulbOrBack.rotation.y += stance * 0.38;
        rig.bulbOrBack.rotation.z -= stance * 0.24;
      }
      if (rig.armR) {
        rig.armR.rotation.x -= chargeCurl * 1.2 + stance * (1.2 + drawPull * 0.28);
        rig.armR.rotation.z += chargeCurl * 0.55 + stance * (0.38 - drawPull * 0.56);
        rig.armR.position.z -= drawPull * 0.045 + releaseSnap * 0.08;
      }
      if (rig.accessory) {
        rig.accessory.visible = showNockedArrow;
        if (showNockedArrow) {
          rig.accessory.position.z = 0.04 - drawPull * 0.12;
          const tipGleam = 1 + Math.sin(progress * Math.PI) * 0.18;
          rig.accessory.scale.set(tipGleam, tipGleam, 1.08);
        }
      }
      if (rig.fxRing) {
        const chargeTight =
          progress < 0.26
            ? 1.15 - easeOutQuad(progress / 0.26) * 0.45
            : progress < 0.62
              ? 0.72 + Math.sin(((progress - 0.26) / 0.36) * Math.PI) * 0.28
              : 0.95 + easeOutQuad((progress - 0.62) / 0.38) * 1.35;
        rig.fxRing.scale.set(chargeTight, 1, chargeTight);
        rig.fxRing.position.y = 0.14 + Math.sin(progress * Math.PI) * 0.28;
      }
      break;
    }
    case 'execution': {
      // Agacha e dá bote veloz à frente
      const crouch = progress < 0.35 ? easeOutQuad(progress / 0.35) : 0;
      const lunge = progress >= 0.35 ? Math.sin(((progress - 0.35) / 0.65) * Math.PI) : 0;
      setSquashVolume(rig.body, 1 - crouch * 0.25 + lunge * 0.2);
      rig.body.position.z += lunge * 0.28 - crouch * 0.08;
      break;
    }
    case 'telekinetic_stasis': {
      rig.body.position.y += wave * 0.24;
      if (rig.head) rig.head.rotation.x -= wave * 0.3;
      if (rig.bulbOrBack) rig.bulbOrBack.rotation.y += progress * Math.PI * 4;
      break;
    }
    case 'stun': {
      const smash = progress < 0.4 ? easeOutQuad(progress / 0.4) : 1 - (progress - 0.4) / 0.6;
      rig.body.position.y += progress < 0.45 ? smash * 0.24 : 0;
      setSquashVolume(rig.body, progress >= 0.45 ? 1 - smash * 0.26 : 1.12);
      break;
    }
    case 'boss_slam': {
      // Rugido imponente seguido de pancada dupla no chão
      const roar = progress < 0.45 ? easeOutQuad(progress / 0.45) : 0;
      const slam = progress >= 0.45 ? Math.sin(((progress - 0.45) / 0.55) * Math.PI) : 0;
      if (rig.head) rig.head.rotation.x -= roar * 0.45 - slam * 0.35;
      if (rig.armL) rig.armL.rotation.x += roar * 0.9 - slam * 1.4;
      if (rig.armR) rig.armR.rotation.x += roar * 0.9 - slam * 1.4;
      setSquashVolume(rig.body, 1 + pop * 0.08 - slam * 0.24);
      break;
    }
  }
}

function applyEvolveMotion(rig: ProceduralRigParts, progress: number): void {
  const lift = Math.sin(progress * Math.PI);
  rig.body.position.y += lift * 0.38;
  rig.body.rotation.y += easeInOutCubic(progress) * Math.PI * 2;
  const popScale = 1 + easeOutBack(lift) * 0.26;
  rig.body.scale.multiplyScalar(popScale);

  if (rig.fxRing) {
    rig.fxRing.visible = true;
    const s = 0.7 + easeOutQuad(progress) * 1.8;
    rig.fxRing.scale.set(s, 1, s);
    rig.fxRing.position.y = 0.1 + progress * 0.55;
  }
}

function applyHitRecoil(rig: ProceduralRigParts, hitRecoil: number): void {
  const r = clamp01(hitRecoil);
  if (r <= 0.001) return;
  const flinch = Math.sin(r * Math.PI) * 0.65 + r * 0.35;
  const side = Math.sin(rig.unitSeed * 7.3) >= 0 ? 1 : -1;
  rig.body.rotation.x -= flinch * 0.16;
  rig.body.rotation.z += side * flinch * 0.09;
  rig.body.scale.multiplyScalar(1 - flinch * 0.04);
  if (rig.head) {
    rig.head.rotation.x -= flinch * 0.14;
  }
  if (rig.earL) rig.earL.rotation.z -= flinch * 0.18;
  if (rig.earR) rig.earR.rotation.z += flinch * 0.18;
}

function applyFaintMotion(rig: ProceduralRigParts, progress: number): void {
  // Achata e tomba tonto de lado/para trás mantendo pés/corpo acima do piso (sem enterrar)
  const fall = clamp01(progress);
  const bend = easeOutQuad(fall);
  rig.body.rotation.x -= bend * 0.24;
  rig.body.rotation.z += Math.sin(fall * Math.PI * 0.85) * 0.32;
  rig.body.rotation.y += fall * 0.42;
  rig.body.position.y += 0.03 + bend * 0.015;
  rig.body.scale.set(
    1 + bend * 0.2,
    Math.max(0.46, 1 - bend * 0.45),
    1 + bend * 0.2,
  );
  if (rig.armL) rig.armL.rotation.z -= bend * 0.55;
  if (rig.armR) rig.armR.rotation.z += bend * 0.55;
  if (rig.fxRing) {
    rig.fxRing.visible = false;
  }
}

export function applyProceduralAnimation(
  rig: ProceduralRigParts,
  state: UnitAnimState,
  time: number,
  pulse: number,
  attackSpeed = 1,
  starLevel: 1 | 2 | 3 = 1,
  hitRecoil = 0,
): void {
  const profile = CREATURE_MOTION_PROFILES[rig.archetype];
  const localTime = time + rig.unitSeed;
  const progress = clamp01(1 - pulse);

  restoreRigRestPose(rig);

  if (rig.starCrown) {
    rig.starCrown.visible = starLevel >= 2;
    if (starLevel >= 2) {
      const crownScale = starLevel === 3 ? 1.15 : 0.85;
      rig.starCrown.scale.setScalar(crownScale);
      rig.starCrown.rotation.y = localTime * (starLevel === 3 ? 1.8 : 0.9);
      rig.starCrown.position.y = 0.94 + Math.sin(localTime * 2.5) * 0.025;
    }
  }

  if (state === 'Idle') {
    applyIdleMotion(rig, profile, localTime);
  } else if (state === 'Walk') {
    applyWalkMotion(rig, profile, localTime, attackSpeed);
  } else if (state === 'Attack_Basic') {
    applyBasicAttack(rig, profile, progress);
  } else if (state === 'Attack_Special') {
    applySpecialAttack(rig, profile, progress);
  } else if (state === 'Evolve_Up') {
    applyEvolveMotion(rig, progress);
  } else if (state === 'Faint') {
    applyFaintMotion(rig, progress);
  }

  if (state !== 'Faint' && hitRecoil > 0) {
    applyHitRecoil(rig, hitRecoil);
  }

  applyEyeBlinkAndExpression(rig, profile, state, localTime, progress);
}
