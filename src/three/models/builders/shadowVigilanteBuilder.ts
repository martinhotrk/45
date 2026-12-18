import * as THREE from 'three';
import {
  createFxRing,
  createToonPart,
  makeBlob,
  makeCapsule,
  makeSculptedHead,
  makeSculptedLathe,
  toonMat,
  type CreaturePalette,
  type ModelBuildContext,
  type ModelBuildOutput,
} from '../modelUtils';

export function buildShadowVigilante({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncapacitated = primaryColor === '#64748b';
  const pal: CreaturePalette = {
    base: isIncapacitated ? primaryColor : '#27233D',
    shadow: isIncapacitated ? '#475569' : '#1F1B33',
    highlight: isIncapacitated ? '#cbd5e1' : '#3A3047',
    glow: isIncapacitated ? '#94a3b8' : accentColor || '#C7E8FA',
    outline: '#100D1A',
  };

  const hoodMat = toonMat(pal.base, undefined, 0.5, true);
  const beltShadowMat = toonMat(pal.shadow, undefined, 0.5, true);
  const tunicMat = toonMat(pal.highlight, undefined, 0.5, true);
  const cobaltMat = toonMat(isIncapacitated ? '#475569' : '#2F3C66', undefined, 0.5, true);
  const goldMat = toonMat(isIncapacitated ? '#64748b' : '#C59A45', undefined, 0.45, true);
  const prismDartMat = toonMat(pal.glow, undefined, 0.4, true);
  const darkFeatherMat = toonMat(isIncapacitated ? '#334155' : '#191728', undefined, 0.5, true);
  const maskMat = toonMat(isIncapacitated ? '#475569' : '#32354C', undefined, 0.5, true);
  const visorGlowMat = new THREE.MeshBasicMaterial({ color: '#C7E8FA' });
  const innerFaceShadowMat = new THREE.MeshBasicMaterial({ color: '#161324' });

  // Botas táticas cobalto e pernas
  const bootGeo = makeSculptedLathe(
    'penumbrim_boot_v1',
    [
      [0.01, 0.0],
      [0.075, 0.008],
      [0.07, 0.06],
      [0.052, 0.11],
      [0.01, 0.12],
    ],
    (x, y, z) => [x * 0.92, y, z * 1.25],
    7,
  );
  const legGeo = makeCapsule(0.04, 0.13, 3, 6);

  for (const [idx, sx] of [-1, 1].entries()) {
    const legPivot = new THREE.Group();
    legPivot.name = `leg_${idx + 1}`;
    legPivot.position.set(sx * 0.098, 0.22, 0);

    legPivot.add(
      createToonPart(legGeo, tunicMat, {
        position: [0, -0.05, 0],
        outlineColor: pal.outline,
      }),
      createToonPart(bootGeo, cobaltMat, {
        position: [0, -0.22, 0.015],
        outlineColor: pal.outline,
      }),
    );
    legs.push(legPivot);
    body.add(legPivot);
  }

  // Túnica Plum Escuro com fechos duplos de bronze, bolsas, cilindros e mochila
  const torsoGroup = new THREE.Group();
  torsoGroup.name = 'penumbrim_torso';

  const tunicGeo = makeSculptedLathe(
    'penumbrim_tunic_v1',
    [
      [0.01, 0.0],
      [0.17, 0.02],
      [0.155, 0.16],
      [0.14, 0.28],
      [0.08, 0.35],
      [0.01, 0.36],
    ],
    (x, y, z) => [x * 1.05, y, z * 0.92],
    8,
  );
  torsoGroup.add(
    createToonPart(tunicGeo, tunicMat, {
      position: [0, 0.24, 0],
      outlineColor: pal.outline,
    }),
  );

  // Fechos horizontais de bronze ouro no peito com pinos laterais
  const claspGeo = new THREE.BoxGeometry(0.072, 0.013, 0.012);
  const pinGeo = new THREE.SphereGeometry(0.01, 5, 5);
  for (const [cy, cz] of [
    [0.44, 0.14],
    [0.39, 0.144],
  ] as const) {
    torsoGroup.add(
      createToonPart(claspGeo, goldMat, {
        position: [0, cy, cz],
        outlineColor: pal.outline,
      }),
    );
    for (const sx of [-1, 1]) {
      torsoGroup.add(
        createToonPart(pinGeo, goldMat, {
          position: [sx * 0.032, cy, cz + 0.004],
          outline: false,
        }),
      );
    }
  }

  // Cinto tático + fivela cobalto/bronze + bolsas frontais e cilindros laterais
  const beltGeo = makeCapsule(0.152, 0.035, 4, 8);
  torsoGroup.add(
    createToonPart(beltGeo, beltShadowMat, {
      position: [0, 0.335, 0],
      scale: [1.03, 1, 0.95],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.BoxGeometry(0.036, 0.036, 0.018), cobaltMat, {
      position: [0, 0.335, 0.152],
      outlineColor: pal.outline,
    }),
  );

  const pouchGeo = new THREE.BoxGeometry(0.044, 0.048, 0.032);
  for (const sx of [-1, 1]) {
    torsoGroup.add(
      createToonPart(pouchGeo, beltShadowMat, {
        position: [sx * 0.088, 0.328, 0.125],
        rotation: [0, sx * 0.35, 0],
        outlineColor: pal.outline,
      }),
    );
  }

  // Cilindros de fumaça nos quadris e atrás
  const canisterGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.062, 6);
  for (const sx of [-1, 1]) {
    torsoGroup.add(
      createToonPart(canisterGeo, cobaltMat, {
        position: [sx * 0.156, 0.332, 0.03],
        outlineColor: pal.outline,
      }),
      createToonPart(canisterGeo, cobaltMat, {
        position: [sx * 0.135, 0.332, -0.055],
        outlineColor: pal.outline,
      }),
    );
  }

  // Mochila tática compacta com alças nas costas (-Z)
  const backpackGeo = new THREE.BoxGeometry(0.145, 0.175, 0.078);
  torsoGroup.add(
    createToonPart(backpackGeo, beltShadowMat, {
      position: [0, 0.395, -0.128],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.BoxGeometry(0.152, 0.048, 0.084), hoodMat, {
      position: [0, 0.46, -0.128],
      outlineColor: pal.outline,
    }),
  );
  for (const sx of [-1, 1]) {
    torsoGroup.add(
      createToonPart(new THREE.BoxGeometry(0.018, 0.052, 0.014), goldMat, {
        position: [sx * 0.042, 0.435, -0.172],
        outlineColor: pal.outline,
      }),
    );
  }

  body.add(torsoGroup);

  // Cabeça: gola grossa enrolada + capuz pontiagudo + máscara inferior + visor ciano (sem boca)
  const headGroup = new THREE.Group();
  headGroup.name = 'penumbrim_head';
  headGroup.position.set(0, 0.62, 0);

  const cowlGeo = makeSculptedLathe(
    'penumbrim_cowl_v1',
    [
      [0.08, 0.0],
      [0.215, 0.04],
      [0.228, 0.12],
      [0.185, 0.18],
      [0.09, 0.20],
    ],
    (x, y, z) => [x * 1.08, y, z * 1.04],
    8,
  );
  headGroup.add(
    createToonPart(cowlGeo, hoodMat, {
      position: [0, -0.085, 0],
      outlineColor: pal.outline,
    }),
  );

  const hoodGeo = makeSculptedHead(
    'penumbrim_hood_v1',
    0.205,
    0.215,
    0.205,
    { cheekFullness: 0.15, crownLift: 0.2, jawTaper: 0.12 },
    9,
    7,
  );
  headGroup.add(
    createToonPart(hoodGeo, hoodMat, {
      position: [0, 0.045, -0.012],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.ConeGeometry(0.075, 0.12, 4), hoodMat, {
      position: [0, 0.18, -0.16],
      rotation: [-1.18, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  // Sombra facial interna e máscara inferior
  headGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.122, 8, 7), innerFaceShadowMat));
  headGroup.add(
    createToonPart(new THREE.SphereGeometry(0.126, 8, 6, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.45), maskMat, {
      position: [0, -0.005, 0.01],
      outline: false,
    }),
  );

  // Olhos / visor luminosos ciano pálido ovais
  const visorEyeGeo = new THREE.SphereGeometry(0.027, 6, 6);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(visorEyeGeo, visorGlowMat);
    eye.position.set(sx * 0.052, 0.025, 0.118);
    eye.scale.set(1.22, 0.92, 0.6);
    eye.rotation.z = sx * 0.14;
    headGroup.add(eye);
  }

  body.add(headGroup);

  const sleeveGeo = makeCapsule(0.045, 0.14, 3, 6);

  // Braço Direito (+X): Dardo prismático pálido com anel dourado
  const armR = new THREE.Group();
  armR.name = 'arm_R';
  armR.position.set(0.19, 0.52, 0.02);
  armR.add(
    createToonPart(sleeveGeo, tunicMat, {
      position: [0.03, -0.06, 0],
      rotation: [0, 0, -0.2],
      outlineColor: pal.outline,
    }),
    createToonPart(makeBlob(0.045, 0.045, 0.045, 4, 3), cobaltMat, {
      position: [0.06, -0.16, 0.03],
      outlineColor: pal.outline,
    }),
  );

  const dartGroup = new THREE.Group();
  dartGroup.name = 'penumbrim_dart';
  dartGroup.add(
    createToonPart(new THREE.OctahedronGeometry(0.032, 0), prismDartMat, {
      position: [0, 0.042, 0],
      scale: [0.85, 1.45, 0.65],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.TorusGeometry(0.014, 0.004, 5, 8), goldMat, {
      position: [0, -0.02, 0],
      outlineColor: pal.outline,
    }),
  );
  dartGroup.position.set(0.088, -0.165, 0.075);
  dartGroup.rotation.set(0.45, 0, -0.3);
  armR.add(dartGroup);

  // Braço Esquerdo (-X): Dardo de pena escura com anel dourado conforme folha
  const armL = new THREE.Group();
  armL.name = 'arm_L';
  armL.position.set(-0.19, 0.52, 0.02);
  armL.add(
    createToonPart(sleeveGeo, tunicMat, {
      position: [-0.03, -0.06, 0],
      rotation: [0, 0, 0.2],
      outlineColor: pal.outline,
    }),
    createToonPart(makeBlob(0.045, 0.045, 0.045, 4, 3), cobaltMat, {
      position: [-0.06, -0.16, 0.03],
      outlineColor: pal.outline,
    }),
  );

  const featherDart = new THREE.Group();
  featherDart.name = 'penumbrim_feather_dart';
  featherDart.add(
    createToonPart(new THREE.ConeGeometry(0.022, 0.095, 4), darkFeatherMat, {
      position: [0, -0.042, 0],
      rotation: [Math.PI, 0, 0],
      scale: [1.1, 1, 0.5],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.TorusGeometry(0.014, 0.004, 5, 8), goldMat, {
      position: [0, 0.012, 0],
      outlineColor: pal.outline,
    }),
  );
  featherDart.position.set(-0.086, -0.165, 0.072);
  featherDart.rotation.set(0.45, 0, 0.35);
  armL.add(featherDart);

  body.add(armR, armL);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);

  spawnPoint.position.set(0.08, 0.5, 0.35);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: torsoGroup,
    accessory: dartGroup,
    weaponArm: armR,
    armL,
    armR,
    fxRing,
  };
}
