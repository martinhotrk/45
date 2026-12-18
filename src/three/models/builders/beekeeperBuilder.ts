import * as THREE from 'three';
import {
  createDrawnFaceRig,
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

function createMiniBee(
  honeyGoldMat: THREE.Material,
  darkStripeMat: THREE.Material,
  wingMat: THREE.Material,
): THREE.Group {
  const bee = new THREE.Group();
  const bodyGeo = new THREE.SphereGeometry(0.025, 6, 5);
  const bodyMesh = new THREE.Mesh(bodyGeo, honeyGoldMat);
  bodyMesh.scale.set(1.0, 0.9, 1.35);
  bee.add(bodyMesh);

  const stripeGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.012, 6);
  stripeGeo.rotateX(Math.PI / 2);
  const stripe = new THREE.Mesh(stripeGeo, darkStripeMat);
  stripe.position.z = -0.004;
  bee.add(stripe);

  const wingGeo = new THREE.ConeGeometry(0.015, 0.032, 4);
  const wingL = new THREE.Mesh(wingGeo, wingMat);
  wingL.position.set(0.016, 0.022, 0);
  wingL.rotation.z = -0.55;
  bee.add(wingL);

  const wingR = wingL.clone();
  wingR.position.x = -0.016;
  wingR.rotation.z = 0.55;
  bee.add(wingR);
  return bee;
}

export function buildBeekeeper({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncapacitated = primaryColor === '#64748b';
  const pal: CreaturePalette = {
    base: isIncapacitated ? primaryColor : '#FAF3DE',
    shadow: isIncapacitated ? '#475569' : '#E6A820',
    highlight: isIncapacitated ? '#cbd5e1' : '#FFF9E6',
    glow: isIncapacitated ? '#94a3b8' : accentColor || '#F5D033',
    outline: '#181426',
  };

  const creamMat = toonMat(pal.base, undefined, 0.5, true);
  const honeyGoldMat = toonMat(pal.shadow, undefined, 0.45, true);
  const strawMat = toonMat(isIncapacitated ? '#64748b' : '#E5C06A', undefined, 0.5, true);
  const woodBrownMat = toonMat(isIncapacitated ? '#475569' : '#5C3317', undefined, 0.5, true);
  const darkStripeMat = toonMat(isIncapacitated ? '#334155' : '#2D1A0E', undefined, 0.5, true);
  const waxYellowMat = toonMat(pal.glow, undefined, 0.45, true);
  const petalWhiteMat = toonMat('#FFFFFF', undefined, 0.5, true);
  const veilMat = new THREE.MeshLambertMaterial({
    color: '#FAF3DE',
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
  });

  // Botas e pernas (pés alinhados ao chão Y = 0)
  const bootGeo = makeSculptedLathe(
    'melirio_boot_v1',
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
      createToonPart(legGeo, woodBrownMat, {
        position: [0, -0.05, 0],
        outlineColor: pal.outline,
      }),
      createToonPart(bootGeo, woodBrownMat, {
        position: [0, -0.22, 0.015],
        outlineColor: pal.outline,
      }),
    );
    legs.push(legPivot);
    body.add(legPivot);
  }

  // Tronco com túnica creme, gola em V dourada e barra dourada
  const torsoGroup = new THREE.Group();
  torsoGroup.name = 'melirio_torso';

  const tunicGeo = makeSculptedLathe(
    'melirio_tunic_v1',
    [
      [0.01, 0.0],
      [0.17, 0.02],
      [0.155, 0.16],
      [0.14, 0.28],
      [0.08, 0.35],
      [0.01, 0.36],
    ],
    (x, y, z) => [x * 1.05, y, z * 0.9],
    8,
  );
  torsoGroup.add(
    createToonPart(tunicGeo, creamMat, {
      position: [0, 0.24, 0],
      outlineColor: pal.outline,
    }),
  );

  // Barra inferior dourada da túnica
  const hemGeo = new THREE.CylinderGeometry(0.166, 0.175, 0.032, 10);
  torsoGroup.add(
    createToonPart(hemGeo, honeyGoldMat, {
      position: [0, 0.255, 0],
      scale: [1.04, 1, 0.92],
      outlineColor: pal.outline,
    }),
  );

  // Gola em V dourada na frente e pala nas costas
  const collarVGeo = new THREE.BoxGeometry(0.034, 0.14, 0.024);
  for (const sx of [-1, 1]) {
    torsoGroup.add(
      createToonPart(collarVGeo, honeyGoldMat, {
        position: [sx * 0.048, 0.5, 0.12],
        rotation: [0.16, 0, sx * -0.48],
        outlineColor: pal.outline,
      }),
    );
  }
  torsoGroup.add(
    createToonPart(new THREE.CylinderGeometry(0.14, 0.155, 0.055, 8), honeyGoldMat, {
      position: [0, 0.545, -0.02],
      scale: [1.05, 1, 0.85],
      outlineColor: pal.outline,
    }),
  );

  // Cinto de couro com fivela e bolsas frontal/lateral/traseira
  const beltGeo = makeCapsule(0.145, 0.035, 4, 8);
  torsoGroup.add(
    createToonPart(beltGeo, woodBrownMat, {
      position: [0, 0.36, 0],
      scale: [1.03, 1, 0.95],
      outlineColor: pal.outline,
    }),
  );
  torsoGroup.add(
    createToonPart(new THREE.BoxGeometry(0.038, 0.034, 0.02), honeyGoldMat, {
      position: [0, 0.36, 0.14],
      outlineColor: pal.outline,
    }),
  );

  // Bolsa retangular de apicultor no quadril/trás direito (+X)
  const rectPouch = new THREE.Group();
  rectPouch.position.set(0.155, 0.34, -0.045);
  rectPouch.rotation.set(0, -0.35, -0.1);
  rectPouch.add(
    createToonPart(new THREE.BoxGeometry(0.085, 0.085, 0.065), woodBrownMat, {
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.BoxGeometry(0.026, 0.024, 0.015), honeyGoldMat, {
      position: [0, 0.01, -0.035],
      outlineColor: pal.outline,
    }),
  );
  torsoGroup.add(rectPouch);

  // Bolsa colmeia arredondada e com aros na parte esquerda-traseira (-X, -Z)
  const hivePouch = new THREE.Group();
  hivePouch.position.set(-0.145, 0.345, -0.065);
  hivePouch.rotation.set(0.08, 0.4, 0.1);
  hivePouch.add(
    createToonPart(makeBlob(0.058, 0.064, 0.058, 7, 6), strawMat, {
      outlineColor: pal.outline,
    }),
  );
  for (const ry of [-0.028, 0, 0.028]) {
    hivePouch.add(
      createToonPart(new THREE.TorusGeometry(0.052, 0.011, 5, 10), woodBrownMat, {
        position: [0, ry, 0],
        rotation: [Math.PI / 2, 0, 0],
        outlineColor: pal.outline,
      }),
    );
  }
  hivePouch.add(
    createToonPart(new THREE.CylinderGeometry(0.016, 0.016, 0.018, 6), darkStripeMat, {
      position: [0, 0.005, -0.054],
      rotation: [Math.PI / 2, 0, 0],
      outline: false,
    }),
  );
  torsoGroup.add(hivePouch);

  // Ombreiras hexagonais de favo de mel com relevo interno
  const hexGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.03, 6);
  const hexRimGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.036, 6);
  for (const sx of [-1, 1]) {
    const padGroup = new THREE.Group();
    padGroup.position.set(sx * 0.172, 0.525, 0);
    padGroup.rotation.set(0, 0, sx * 0.44);
    padGroup.add(
      createToonPart(hexGeo, honeyGoldMat, { outlineColor: pal.outline }),
      createToonPart(hexRimGeo, waxYellowMat, {
        position: [0, 0.004, 0],
        outlineColor: pal.outline,
      }),
    );
    torsoGroup.add(padGroup);
  }

  // Broche de margarida no peito esquerdo (-X)
  const flowerGroup = new THREE.Group();
  flowerGroup.position.set(-0.068, 0.47, 0.125);
  flowerGroup.rotation.x = Math.PI / 2 - 0.15;
  flowerGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.01, 6), petalWhiteMat));
  flowerGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.013, 5, 5), honeyGoldMat));
  torsoGroup.add(flowerGroup);

  body.add(torsoGroup);

  // Cabeça e chapéu de apicultor
  const headGroup = new THREE.Group();
  headGroup.name = 'melirio_head';
  headGroup.position.set(0, 0.62, 0);

  const headGeo = makeSculptedHead(
    'melirio_head_v1',
    0.185,
    0.168,
    0.175,
    { cheekFullness: 0.15, crownLift: 0.08, jawTaper: 0.05 },
    10,
    7,
  );
  headGroup.add(createToonPart(headGeo, creamMat, { outlineColor: pal.outline }));

  const hatGroup = new THREE.Group();
  hatGroup.name = 'melirio_hat';
  hatGroup.position.set(0, 0.125, 0);

  // Aba larga de palha + faixa mel
  hatGroup.add(
    createToonPart(new THREE.CylinderGeometry(0.28, 0.305, 0.032, 12), strawMat, {
      outlineColor: pal.outline,
    }),
    createToonPart(makeBlob(0.185, 0.115, 0.185, 8, 5), strawMat, {
      position: [0, 0.062, 0],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.CylinderGeometry(0.188, 0.194, 0.024, 10), honeyGoldMat, {
      position: [0, 0.024, 0],
      outlineColor: pal.outline,
    }),
  );

  // Véu translúcido ao redor da aba traseira/lateral e rolinho lateral
  const veilMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.285, 0.145, 12, 1, true, Math.PI * 0.28, Math.PI * 1.44),
    veilMat,
  );
  veilMesh.position.set(0, -0.065, 0);
  hatGroup.add(veilMesh);

  hatGroup.add(
    createToonPart(new THREE.CylinderGeometry(0.024, 0.024, 0.08, 6), creamMat, {
      position: [-0.215, 0.038, 0.03],
      rotation: [0.3, 0.2, 0.85],
      outlineColor: pal.outline,
    }),
  );

  headGroup.add(hatGroup);

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'beekeeper',
    rx: 0.155,
    ry: 0.155,
    rz: 0.15,
    phiSpan: 1.45,
    thetaStart: Math.PI * 0.32,
    thetaLength: Math.PI * 0.42,
    offsetY: -0.02,
    offsetZ: 0.012,
    pad: 1.05,
  });

  body.add(headGroup);

  // Braços com luvas amarelo cera
  const armR = new THREE.Group();
  armR.name = 'arm_R';
  armR.position.set(0.19, 0.52, 0.02);

  const sleeveGeo = makeCapsule(0.045, 0.14, 3, 6);
  armR.add(
    createToonPart(sleeveGeo, creamMat, {
      position: [0.03, -0.06, 0],
      rotation: [0, 0, -0.2],
      outlineColor: pal.outline,
    }),
    createToonPart(makeBlob(0.044, 0.044, 0.044, 4, 3), waxYellowMat, {
      position: [0.06, -0.16, 0.03],
      outlineColor: pal.outline,
    }),
  );

  // Pegador de mel estriado com gota dourada
  const staffGroup = new THREE.Group();
  staffGroup.name = 'melirio_dipper';
  staffGroup.add(
    createToonPart(new THREE.CylinderGeometry(0.013, 0.013, 0.36, 6), woodBrownMat, {
      outlineColor: pal.outline,
    }),
  );
  for (const ry of [0.125, 0.152, 0.179]) {
    staffGroup.add(
      createToonPart(new THREE.TorusGeometry(0.026, 0.01, 5, 8), honeyGoldMat, {
        position: [0, ry, 0],
        rotation: [Math.PI / 2, 0, 0],
        outlineColor: pal.outline,
      }),
    );
  }
  staffGroup.add(
    createToonPart(new THREE.SphereGeometry(0.016, 5, 5), waxYellowMat, {
      position: [0, 0.21, 0],
      scale: [0.9, 1.35, 0.9],
      outline: false,
    }),
  );
  staffGroup.position.set(0.08, -0.12, 0.08);
  staffGroup.rotation.set(0.4, 0, -0.3);
  armR.add(staffGroup);

  // Braço esquerdo com quadro de favo de mel
  const armL = new THREE.Group();
  armL.name = 'arm_L';
  armL.position.set(-0.19, 0.52, 0.02);
  armL.add(
    createToonPart(sleeveGeo, creamMat, {
      position: [-0.03, -0.06, 0],
      rotation: [0, 0, 0.2],
      outlineColor: pal.outline,
    }),
    createToonPart(makeBlob(0.044, 0.044, 0.044, 4, 3), waxYellowMat, {
      position: [-0.06, -0.16, 0.03],
      outlineColor: pal.outline,
    }),
  );

  const frameGroup = new THREE.Group();
  frameGroup.name = 'melirio_comb_frame';
  frameGroup.add(
    createToonPart(new THREE.BoxGeometry(0.18, 0.14, 0.02), woodBrownMat, {
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.BoxGeometry(0.146, 0.108, 0.025), waxYellowMat, {
      outlineColor: pal.outline,
    }),
  );
  for (const hx of [-0.04, 0, 0.04]) {
    frameGroup.add(
      createToonPart(new THREE.CylinderGeometry(0.018, 0.018, 0.028, 6), honeyGoldMat, {
        position: [hx, 0, 0],
        rotation: [Math.PI / 2, 0, 0],
        outline: false,
      }),
    );
  }
  frameGroup.position.set(-0.12, -0.14, 0.09);
  frameGroup.rotation.set(0.2, 0.4, -0.15);
  armL.add(frameGroup);

  body.add(armR, armL);

  // Duas mini abelhas orbitando nos dois lados conforme folha
  const beeR = createMiniBee(honeyGoldMat, darkStripeMat, veilMat);
  beeR.name = 'melirio_mini_bee_R';
  beeR.position.set(0.25, 0.72, 0.11);
  beeR.rotation.y = -0.4;

  const beeL = createMiniBee(honeyGoldMat, darkStripeMat, veilMat);
  beeL.name = 'melirio_mini_bee_L';
  beeL.position.set(-0.24, 0.74, 0.08);
  beeL.rotation.y = 0.5;
  body.add(beeR, beeL);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);

  spawnPoint.position.set(0.08, 0.5, 0.35);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: frameGroup,
    accessory: staffGroup,
    weaponArm: armR,
    armL,
    armR,
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
  };
}
