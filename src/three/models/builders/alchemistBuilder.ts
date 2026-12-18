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

export function buildAlchemist({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncapacitated = primaryColor === '#64748b';
  const pal: CreaturePalette = {
    base: isIncapacitated ? primaryColor : '#434C63',
    shadow: isIncapacitated ? '#475569' : '#2A3040',
    highlight: isIncapacitated ? '#cbd5e1' : '#F5EDE0',
    glow: isIncapacitated ? '#94a3b8' : accentColor || '#22C55E',
    outline: '#161922',
  };

  const coatMat = toonMat(pal.base, undefined, 0.5, true);
  const cowlMat = toonMat(pal.shadow, undefined, 0.5, true);
  const apronMat = toonMat(isIncapacitated ? '#64748b' : '#D4A76A', undefined, 0.45, true);
  const gloveLeatherMat = toonMat(isIncapacitated ? '#64748b' : '#B9834E', undefined, 0.48, true);
  const skinMat = toonMat(pal.highlight, undefined, 0.5, true);
  const leatherMat = toonMat(isIncapacitated ? '#475569' : '#5A3825', undefined, 0.5, true);
  const brassMat = toonMat(isIncapacitated ? '#64748b' : '#C59A45', undefined, 0.45, true);
  const corkMat = toonMat(isIncapacitated ? '#64748b' : '#B47E4C', undefined, 0.5, true);
  const potionTealMat = new THREE.MeshBasicMaterial({ color: '#14B8A6' });
  const potionGreenMat = new THREE.MeshBasicMaterial({ color: '#22C55E' });
  const potionCyanMat = new THREE.MeshBasicMaterial({ color: '#06B6D4' });
  const potionAmberMat = new THREE.MeshBasicMaterial({ color: '#D97706' });

  // Botas de couro e pernas
  const bootGeo = makeSculptedLathe(
    'alchemist_boot_v1',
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
      createToonPart(legGeo, cowlMat, {
        position: [0, -0.05, 0],
        outlineColor: pal.outline,
      }),
      createToonPart(bootGeo, leatherMat, {
        position: [0, -0.22, 0.015],
        outlineColor: pal.outline,
      }),
    );
    legs.push(legPivot);
    body.add(legPivot);
  }

  // Casaco plúmbeo, capuz caído e avental de pergaminho
  const torsoGroup = new THREE.Group();
  torsoGroup.name = 'alchemist_torso';

  const coatGeo = makeSculptedLathe(
    'alchemist_coat_v1',
    [
      [0.01, 0.0],
      [0.18, 0.02],
      [0.165, 0.16],
      [0.15, 0.28],
      [0.08, 0.35],
      [0.01, 0.36],
    ],
    (x, y, z) => [x * 1.05, y, z * 0.92],
    8,
  );
  torsoGroup.add(
    createToonPart(coatGeo, coatMat, {
      position: [0, 0.24, 0],
      outlineColor: pal.outline,
    }),
  );

  // Capuz caído nas costas / gola plúmbea
  torsoGroup.add(
    createToonPart(makeBlob(0.15, 0.07, 0.11, 7, 5), cowlMat, {
      position: [0, 0.54, -0.06],
      rotation: [0.35, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  // Avental frontal de pergaminho
  torsoGroup.add(
    createToonPart(new THREE.BoxGeometry(0.19, 0.25, 0.03), apronMat, {
      position: [0, 0.32, 0.105],
      outlineColor: pal.outline,
    }),
  );

  // Tiras cruzadas de couro na frente e laço atado nas costas
  const strapGeo = new THREE.BoxGeometry(0.026, 0.28, 0.02);
  torsoGroup.add(
    createToonPart(strapGeo, leatherMat, {
      position: [0, 0.35, 0.12],
      rotation: [0, 0, 0.45],
      outlineColor: pal.outline,
    }),
    createToonPart(strapGeo, leatherMat, {
      position: [0, 0.35, 0.12],
      rotation: [0, 0, -0.45],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.BoxGeometry(0.024, 0.24, 0.018), leatherMat, {
      position: [0, 0.42, -0.135],
      rotation: [0, 0, 0.6],
      outlineColor: pal.outline,
    }),
  );

  // Cinto com fivela quadrada de bronze na frente e nó nas costas
  const beltGeo = makeCapsule(0.16, 0.035, 4, 8);
  torsoGroup.add(
    createToonPart(beltGeo, leatherMat, {
      position: [0, 0.36, 0],
      scale: [1.03, 1, 0.95],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.BoxGeometry(0.044, 0.042, 0.022), brassMat, {
      position: [0, 0.36, 0.15],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.BoxGeometry(0.022, 0.022, 0.026), leatherMat, {
      position: [0, 0.36, 0.155],
      outline: false,
    }),
  );

  // Nó/laço traseiro do avental no cinto (-Z)
  for (const sx of [-1, 1]) {
    torsoGroup.add(
      createToonPart(new THREE.BoxGeometry(0.018, 0.065, 0.016), leatherMat, {
        position: [sx * 0.016, 0.325, -0.152],
        rotation: [0.15, 0, sx * -0.45],
        outlineColor: pal.outline,
      }),
    );
  }

  // 4 frascos de poção com rolhas de cortiça na cintura
  const flaskGeo = new THREE.SphereGeometry(0.027, 6, 6);
  const flaskNeckGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.02, 6);
  const corkGeo = new THREE.CylinderGeometry(0.01, 0.008, 0.014, 6);
  const potionMats = [potionAmberMat, potionTealMat, potionGreenMat, potionCyanMat];
  const potionAngles = [-1.42, -0.68, 0.68, 1.42];

  for (let i = 0; i < 4; i++) {
    const ang = potionAngles[i];
    const flaskGroup = new THREE.Group();
    const bulb = new THREE.Mesh(flaskGeo, potionMats[i]);
    const neck = new THREE.Mesh(flaskNeckGeo, brassMat);
    neck.position.y = 0.026;
    const cork = new THREE.Mesh(corkGeo, corkMat);
    cork.position.y = 0.04;
    flaskGroup.add(bulb, neck, cork);
    flaskGroup.position.set(Math.sin(ang) * 0.172, 0.34, Math.cos(ang) * 0.145);
    torsoGroup.add(flaskGroup);
  }

  body.add(torsoGroup);

  // Cabeça, quepe plúmbeo com tira de couro e óculos de proteção
  const headGroup = new THREE.Group();
  headGroup.name = 'alchemist_head';
  headGroup.position.set(0, 0.62, 0);

  const headGeo = makeSculptedHead(
    'alchemist_head_v1',
    0.185,
    0.175,
    0.18,
    { cheekFullness: 0.16, crownLift: 0.08, jawTaper: 0.06 },
    10,
    7,
  );
  headGroup.add(createToonPart(headGeo, skinMat, { outlineColor: pal.outline }));

  const capGroup = new THREE.Group();
  capGroup.name = 'alchemist_cap';
  capGroup.position.set(0, 0.12, 0);

  capGroup.add(
    createToonPart(new THREE.CylinderGeometry(0.188, 0.212, 0.085, 10), coatMat, {
      position: [0, 0.032, 0],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.CylinderGeometry(0.202, 0.208, 0.022, 10), leatherMat, {
      position: [0, -0.002, 0],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.BoxGeometry(0.16, 0.015, 0.08), coatMat, {
      position: [0, -0.012, 0.155],
      rotation: [0.2, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  // Óculos de proteção (goggles)
  const goggleRimGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.026, 8);
  const goggleLensGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.03, 8);
  for (const sx of [-1, 1]) {
    capGroup.add(
      createToonPart(goggleRimGeo, brassMat, {
        position: [sx * 0.062, 0.042, 0.165],
        rotation: [Math.PI / 2, 0, 0],
        outlineColor: pal.outline,
      }),
    );
    const lens = new THREE.Mesh(goggleLensGeo, potionTealMat);
    lens.position.set(sx * 0.062, 0.042, 0.169);
    lens.rotation.x = Math.PI / 2;
    capGroup.add(lens);
  }

  headGroup.add(capGroup);

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'alchemist',
    rx: 0.155,
    ry: 0.16,
    rz: 0.155,
    phiSpan: 1.45,
    thetaStart: Math.PI * 0.32,
    thetaLength: Math.PI * 0.42,
    offsetY: -0.02,
    offsetZ: 0.012,
    pad: 1.05,
  });

  body.add(headGroup);

  // Braços com punhos de luva longa abertos em couro
  const sleeveGeo = makeCapsule(0.045, 0.12, 3, 6);
  const cuffGeo = new THREE.CylinderGeometry(0.056, 0.044, 0.075, 8);

  // Braço Direito (+X)
  const armR = new THREE.Group();
  armR.name = 'arm_R';
  armR.position.set(0.19, 0.52, 0.02);
  armR.add(
    createToonPart(sleeveGeo, coatMat, {
      position: [0.025, -0.048, 0],
      rotation: [0, 0, -0.2],
      outlineColor: pal.outline,
    }),
    createToonPart(cuffGeo, gloveLeatherMat, {
      position: [0.05, -0.115, 0.015],
      rotation: [0, 0, -0.2],
      outlineColor: pal.outline,
    }),
    createToonPart(makeBlob(0.044, 0.044, 0.044, 4, 3), gloveLeatherMat, {
      position: [0.06, -0.16, 0.03],
      outlineColor: pal.outline,
    }),
  );

  // Braço Esquerdo (-X): Segurando o frasco arremessável conforme folha oficial
  const armL = new THREE.Group();
  armL.name = 'arm_L';
  armL.position.set(-0.19, 0.52, 0.02);
  armL.add(
    createToonPart(sleeveGeo, coatMat, {
      position: [-0.025, -0.048, 0],
      rotation: [0, 0, 0.2],
      outlineColor: pal.outline,
    }),
    createToonPart(cuffGeo, gloveLeatherMat, {
      position: [-0.05, -0.115, 0.015],
      rotation: [0, 0, 0.2],
      outlineColor: pal.outline,
    }),
    createToonPart(makeBlob(0.044, 0.044, 0.044, 4, 3), gloveLeatherMat, {
      position: [-0.06, -0.16, 0.03],
      outlineColor: pal.outline,
    }),
  );

  const heldFlask = new THREE.Group();
  heldFlask.name = 'alchemist_held_flask';
  const heldBulb = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), potionAmberMat);
  const heldNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.026, 6), brassMat);
  heldNeck.position.y = 0.034;
  const heldCork = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.011, 0.016, 6), corkMat);
  heldCork.position.y = 0.052;
  heldFlask.add(heldBulb, heldNeck, heldCork);
  heldFlask.position.set(-0.088, -0.135, 0.085);
  armL.add(heldFlask);

  body.add(armR, armL);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);

  spawnPoint.position.set(-0.08, 0.5, 0.35);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: torsoGroup,
    accessory: heldFlask,
    weaponArm: armL,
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
