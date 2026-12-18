import * as THREE from 'three';
import {
  createDrawnFaceRig,
  createFxRing,
  createToonPart,
  makeBlob,
  makeSculptedHead,
  makeSculptedLathe,
  toonMat,
  type CreaturePalette,
  type ModelBuildContext,
  type ModelBuildOutput,
} from '../modelUtils';

function makeMistDropTipGeo(): THREE.BufferGeometry {
  return makeSculptedLathe(
    'mist_ear_tip_v5',
    [
      [0.002, 0.0],
      [0.022, 0.04],
      [0.044, 0.095],
      [0.046, 0.135],
      [0.01, 0.155],
    ],
    (x, y, z) => [x * 0.92, y, z * 0.78],
    6,
  );
}

/** 8. Nevoar (`mist_guardian`): túnica cônica celeste, base hexagonal royal, gola de nuvens, mangas marinho e aro dorsal */
export function buildMistGuardian({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncapacitated = primaryColor === '#64748b';
  const pal: CreaturePalette = {
    base: isIncapacitated ? primaryColor : '#5D9CE6',
    shadow: isIncapacitated ? '#334155' : accentColor || '#1747B8',
    highlight: isIncapacitated ? '#cbd5e1' : '#DCE9F7',
    glow: isIncapacitated ? '#94a3b8' : '#7DD3FC',
    outline: '#14182B',
  };

  const skyMat = toonMat(pal.base, undefined, 0.5, true);
  const royalMat = toonMat(
    isIncapacitated ? '#475569' : '#1747B8',
    undefined,
    0.5,
    true,
  );
  const darkNavyMat = toonMat(
    isIncapacitated ? '#334155' : '#121830',
    undefined,
    0.5,
    true,
  );
  const mistWhiteMat = toonMat(pal.highlight, undefined, 0.5, true);

  // 1. Base hexagonal chanfrada em Azul Royal assentada em Y = 0
  const hexBaseGeo = makeSculptedLathe(
    'mist_hex_base_v5',
    [
      [0.01, 0.0],
      [0.295, 0.002],
      [0.292, 0.024],
      [0.235, 0.068],
      [0.01, 0.072],
    ],
    undefined,
    6,
  );
  const baseHex = createToonPart(hexBaseGeo, royalMat, {
    rotation: [0, Math.PI / 6, 0],
    outlineColor: pal.outline,
  });
  body.add(baseHex);
  legs.push(baseHex);

  // 2. Túnica / Manto cônico facetado em Azul Celeste (silhueta em sino limpa)
  const robeGeo = makeSculptedLathe(
    'mist_robe_v5',
    [
      [0.01, 0.0],
      [0.238, 0.012],
      [0.215, 0.12],
      [0.158, 0.27],
      [0.118, 0.37],
      [0.01, 0.39],
    ],
    (x, y, z) => [x * 1.02, y, z * 0.96],
    8,
  );
  body.add(
    createToonPart(robeGeo, skyMat, {
      position: [0, 0.058, 0],
      outlineColor: pal.outline,
    }),
  );

  // 3. Gola fofa contínua em Branco Névoa (8 nuvens simétricas ao redor do pescoço)
  const collarPuffGeo = makeBlob(0.092, 0.072, 0.088, 6, 5);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    body.add(
      createToonPart(collarPuffGeo, mistWhiteMat, {
        position: [Math.sin(ang) * 0.142, 0.435, Math.cos(ang) * 0.132],
        rotation: [0, ang, 0],
        scale: [1.04, 0.96, 1.0],
        outlineColor: pal.outline,
      }),
    );
  }

  // 4. Cabeça em gota facetada (Azul Celeste) + pontas laterais de névoa (Branco Névoa)
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.635, 0.015);

  const headSculpt = {
    cheekFullness: 0.2,
    snoutPull: 0.04,
    jawTaper: 0.08,
    browRidge: 0.02,
    crownLift: 0.36,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('nevoar_v5', 0.184, 0.186, 0.178, headSculpt, 8, 7),
      skyMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'mist_guardian',
    rx: 0.184,
    ry: 0.186,
    rz: 0.178,
    sculptOpts: headSculpt,
    phiSpan: 1.46,
    thetaStart: Math.PI * 0.31,
    thetaLength: Math.PI * 0.46,
    offsetY: -0.015,
    offsetZ: 0.01,
    pad: 1.06,
  });

  const earTipGeo = makeMistDropTipGeo();
  const earL = createToonPart(earTipGeo, mistWhiteMat, {
    name: 'ear_L',
    position: [0.165, -0.02, -0.008],
    rotation: [0.06, 0, -2.26],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(earTipGeo, mistWhiteMat, {
    name: 'ear_R',
    position: [-0.165, -0.02, -0.008],
    rotation: [0.06, 0, 2.26],
    scale: [-1, 1, 1],
    outlineColor: pal.outline,
  });
  headGroup.add(earL, earR);
  body.add(headGroup);

  // 5. Aro circular dorsal em Marinho Escuro atrás da cabeça (sem gotas extras)
  const haloGroup = new THREE.Group();
  haloGroup.name = 'CrestGroup';
  haloGroup.position.set(0, 0.645, -0.145);
  const haloRingGeo = new THREE.TorusGeometry(0.242, 0.022, 6, 18);
  haloGroup.add(
    createToonPart(haloRingGeo, darkNavyMat, {
      scale: [0.98, 1.04, 0.68],
      outlineColor: pal.outline,
    }),
  );
  body.add(haloGroup);

  // 6. Mangas cônicas retas abertas em Marinho Escuro + mãozinhas em Azul Celeste
  const sleeveGeo = makeSculptedLathe(
    'mist_cone_sleeve_v5',
    [
      [0.005, -0.22],
      [0.08, -0.22],
      [0.062, -0.1],
      [0.036, 0.0],
      [0.005, 0.005],
    ],
    undefined,
    7,
  );
  const handGeo = makeBlob(0.04, 0.044, 0.038, 6, 5);

  const makeMistArm = (
    x: number,
    sideName: 'arm_L' | 'arm_R',
    sign: number,
  ): THREE.Group => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.415, 0.005);

    arm.add(
      createToonPart(sleeveGeo, darkNavyMat, {
        rotation: [0.05, 0, sign * 0.46],
        outlineColor: pal.outline,
      }),
    );
    arm.add(
      createToonPart(handGeo, skyMat, {
        position: [sign * 0.1, -0.21, 0.015],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };

  const armL = makeMistArm(0.148, 'arm_L', 1);
  const armR = makeMistArm(-0.148, 'arm_R', -1);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);

  spawnPoint.position.set(0, 0.48, 0.36);
  body.add(spawnPoint);

  return {
    head: headGroup,
    accessory: haloGroup,
    weaponArm: armL,
    armL,
    armR,
    earL,
    earR,
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
  };
}
