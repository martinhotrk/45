import * as THREE from 'three';
import { makeSculptedLeaf, makeSculptedWing, makeTaperedTube } from '../anatomyParts';
import {
  createDrawnFaceRig,
  createFxRing,
  createToonPart,
  makeBlob,
  makeExtrudedShape,
  makeLatheBody,
  makeSculptedHead,
  makeSculptedLathe,
  toonMat,
  type CreaturePalette,
  type ModelBuildContext,
  type ModelBuildOutput,
} from '../modelUtils';

function buildPalette(
  primary: string,
  accent: string,
  highlight: string,
  glow: string,
): CreaturePalette {
  return {
    base: primary,
    shadow: accent,
    highlight,
    glow,
    outline: '#181426',
  };
}

function makeInvertedTriangleShape(halfW: number, height: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-halfW, height * 0.55);
  s.lineTo(halfW, height * 0.55);
  s.lineTo(0, -height * 0.55);
  s.closePath();
  return s;
}

/** 4. Zunzal (`volt_glider`): fiel à folha de 4 vistas com rosto marfim, tronco mostarda + triângulo, asas horizontais âmbar com borda grafite e antenas curvadas para trás */
export function buildVoltGlider({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncap = primaryColor.toLowerCase() === '#64748b';
  const pal = buildPalette(
    isIncap ? primaryColor : '#D9AE26',
    isIncap ? accentColor : '#C67F12',
    isIncap ? '#cbd5e1' : '#F2EFD0',
    isIncap ? '#334155' : '#161822',
  );

  const mustardMat = toonMat(pal.base, undefined, 0, true);
  const ochreMat = toonMat(pal.shadow, undefined, 0, true);
  const ivoryMat = toonMat(pal.highlight, undefined, 0, true);
  const graphiteMat = toonMat(pal.glow, undefined, 0, true);

  // Pernas digitígradas âmbar ocre apoiadas no chão em Y = 0 (curva vista na lateral)
  const buildGliderLeg = (x: number, sign: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(x, 0, 0);

    // Pé espalmado em Y = 0
    const footGeo = makeSculptedLathe(
      'zunzal_foot_sheet_v1',
      [
        [0.008, 0.0],
        [0.055, 0.008],
        [0.046, 0.026],
        [0.01, 0.032],
      ],
      (px, py, pz) => [px * 1.15, py, pz * 1.35 + 0.022],
      7,
    );
    legGroup.add(
      createToonPart(footGeo, ochreMat, {
        rotation: [0, sign * 0.16, 0],
        outlineColor: pal.outline,
      }),
    );

    // Perna dobrada para trás na canela e voltando à coxa (centrada para contorno uniforme)
    const shinGeo = makeTaperedTube(
      `zunzal_leg_sheet_${sign > 0 ? 'L' : 'R'}`,
      [
        [-sign * 0.005, -0.068, 0.013],
        [sign * 0.007, -0.012, -0.021],
        [0, 0.068, 0.009],
      ],
      {
        radiusStart: 0.03,
        radiusEnd: 0.044,
        tubularSegs: 6,
        radialSegs: 6,
        outwardNormals: true,
      },
    );
    legGroup.add(
      createToonPart(shinGeo, ochreMat, {
        position: [sign * 0.006, 0.088, -0.005],
        outlineColor: pal.outline,
      }),
    );
    body.add(legGroup);
    return legGroup;
  };
  const legL = buildGliderLeg(0.088, 1);
  const legR = buildGliderLeg(-0.088, -1);
  legs.push(legL, legR);

  // Tronco mostarda vivo em vaso estreito com costas e peito limpos
  const torsoGeo = makeSculptedLathe(
    'zunzal_torso_sheet_v1',
    [
      [0.01, 0.0],
      [0.108, 0.025],
      [0.098, 0.12],
      [0.155, 0.26],
      [0.145, 0.315],
      [0.085, 0.34],
      [0.01, 0.345],
    ],
    (x, y, z) => [x * 1.04, y, z * 0.74],
    10,
  );
  body.add(
    createToonPart(torsoGeo, mustardMat, {
      name: 'Torso',
      position: [0, 0.14, 0],
      outlineColor: pal.outline,
    }),
  );

  // Triângulo invertido marfim claro no peito
  const emblemGeo = makeExtrudedShape(
    'zunzal_chest_tri_v1',
    makeInvertedTriangleShape(0.056, 0.105),
    0.016,
    0.002,
    1,
  );
  body.add(
    createToonPart(emblemGeo, ivoryMat, {
      position: [0, 0.305, 0.102],
      rotation: [-0.14, 0, 0],
      outline: false,
    }),
  );

  // Cabeça marfim claro facetada + orelhas laterais âmbar + crista central mostarda + antenas grafite curvadas para trás
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.635, 0.01);

  const headSculpt = {
    cheekFullness: 0.14,
    snoutPull: 0.05,
    jawTaper: 0.14,
    browRidge: 0.06,
    crownLift: 0.04,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('zunzal_sheet', 0.185, 0.172, 0.178, headSculpt, 10, 7),
      ivoryMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'volt_glider',
    rx: 0.185,
    ry: 0.172,
    rz: 0.178,
    sculptOpts: headSculpt,
    offsetY: -0.008,
    offsetZ: 0.009,
    pad: 1.055,
  });

  // Orelhas laterais pequenas em âmbar ocre na linha dos olhos
  const sideEarGeo = makeSculptedLeaf('zunzal_side_ear_v1', {
    length: 0.1,
    width: 0.058,
    thickness: 0.024,
    arch: 0.004,
    widthSegs: 4,
    lengthSegs: 4,
  });
  for (const sx of [-1, 1]) {
    headGroup.add(
      createToonPart(sideEarGeo, ochreMat, {
        position: [sx * 0.162, 0.025, 0],
        rotation: [0, 0, -sx * 1.42],
        outlineColor: pal.outline,
      }),
    );
  }

  // Crista triangular central amarela/mostarda no topo da cabeça
  const crestGeo = makeSculptedLeaf('zunzal_crest_sheet_v1', {
    length: 0.125,
    width: 0.062,
    thickness: 0.028,
    arch: 0.01,
    widthSegs: 4,
    lengthSegs: 4,
  });
  const topCrest = createToonPart(crestGeo, mustardMat, {
    name: 'CrestGroup',
    position: [0, 0.155, -0.015],
    rotation: [-0.22, 0, 0],
    outlineColor: pal.outline,
  });
  headGroup.add(topCrest);

  // Duas antenas preto grafite curvadas para cima, fora e para trás
  const antGeo = makeTaperedTube(
    'zunzal_ant_sheet_v2',
    [
      [0, 0, 0],
      [0.055, 0.115, -0.028],
      [0.095, 0.215, -0.115],
    ],
    {
      radiusStart: 0.022,
      radiusEnd: 0.01,
      tubularSegs: 7,
      radialSegs: 5,
      outwardNormals: true,
    },
  );
  const earL = createToonPart(antGeo, graphiteMat, {
    name: 'ear_L',
    position: [0.068, 0.145, 0.005],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(antGeo, graphiteMat, {
    name: 'ear_R',
    position: [-0.068, 0.145, 0.005],
    scale: [-1, 1, 1],
    outlineColor: pal.outline,
  });
  headGroup.add(earL, earR);
  body.add(headGroup);

  // Asas planadoras retas horizontais em âmbar ocre com borda frontal superior preto grafite
  const wingGeo = makeSculptedWing('zunzal_wing_sheet_v2', {
    span: 0.34,
    chord: 0.088,
    thickness: 0.034,
    sweep: 0.01,
    camber: 0.005,
    dihedral: 0.006,
  });
  const wingTrimGeo = makeTaperedTube(
    'zunzal_wing_trim_v2',
    [
      [-0.168, 0.0, 0.006],
      [0, 0.004, 0.0],
      [0.168, -0.006, -0.008],
    ],
    {
      radiusStart: 0.011,
      radiusEnd: 0.008,
      tubularSegs: 6,
      radialSegs: 5,
      outwardNormals: true,
    },
  );
  const buildWingArm = (x: number, sideName: 'arm_L' | 'arm_R', sign: number) => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.432, 0);
    arm.add(
      createToonPart(wingGeo, ochreMat, {
        scale: [sign, 1, 1],
        outlineColor: pal.outline,
      }),
    );
    arm.add(
      createToonPart(wingTrimGeo, graphiteMat, {
        position: [sign * 0.168, 0.014, 0.028],
        scale: [sign, 1, 1],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };
  const armL = buildWingArm(0.132, 'arm_L', 1);
  const armR = buildWingArm(-0.132, 'arm_R', -1);

  const fxRing = createFxRing(isIncap ? '#94a3b8' : '#facc15');
  body.add(fxRing);
  spawnPoint.position.set(0, 0.44, 0.34);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: topCrest,
    weaponArm: armL,
    armL,
    armR,
    earL,
    earR,
    tailSegments: [],
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
  };
}

/** 5. Bumbatu (`vine_drummer`): fiel à folha de 4 vistas com rosto menta facetado, cocar de 5 lâminas, alças e ombros marinho escuro e tambor inclinado */
export function buildVineDrummer({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncap = primaryColor.toLowerCase() === '#64748b';
  const pal = buildPalette(
    isIncap ? primaryColor : '#0E6833',
    isIncap ? accentColor : '#18223D',
    isIncap ? '#cbd5e1' : '#8CE2AE',
    isIncap ? '#94a3b8' : '#F2EAD2',
  );

  const forestMat = toonMat(pal.base, undefined, 0, true);
  const navyMat = toonMat(pal.shadow, undefined, 0, true);
  const mintMat = toonMat(pal.highlight, undefined, 0, true);
  const drumHeadMat = toonMat(pal.glow, undefined, 0, true);
  const woodMat = toonMat(isIncap ? '#475569' : '#703014', undefined, 0, true);

  // Pernas curtas e firmes verde floresta em Y = 0
  const legGeo = makeSculptedLathe(
    'drummer_leg_sheet_v1',
    [
      [0.01, 0.0],
      [0.088, 0.008],
      [0.078, 0.05],
      [0.072, 0.11],
      [0.086, 0.165],
      [0.01, 0.175],
    ],
    (x, y, z) => [x, y, z * 1.15 + (y < 0.045 ? 0.018 : 0)],
    8,
  );
  const legL = createToonPart(legGeo, forestMat, {
    position: [0.11, 0, 0],
    rotation: [0, 0.1, 0],
    outlineColor: pal.outline,
  });
  const legR = createToonPart(legGeo, forestMat, {
    position: [-0.11, 0, 0],
    rotation: [0, -0.1, 0],
    outlineColor: pal.outline,
  });
  body.add(legL, legR);
  legs.push(legL, legR);

  // Tronco robusto verde floresta
  const torsoGeo = makeSculptedLathe(
    'drummer_torso_sheet_v1',
    [
      [0.01, 0.0],
      [0.195, 0.02],
      [0.215, 0.11],
      [0.21, 0.22],
      [0.175, 0.31],
      [0.125, 0.345],
      [0.01, 0.35],
    ],
    (x, y, z) => [x * 1.04, y, z * 0.88 - (y < 0.14 ? 0.012 : 0)],
    10,
  );
  body.add(
    createToonPart(torsoGeo, forestMat, {
      position: [0, 0.14, 0],
      outlineColor: pal.outline,
    }),
  );

  // Cinta horizontal marrom madeira ao redor de toda a cintura
  const beltGeo = makeSculptedLathe(
    'drummer_belt_sheet_v1',
    [
      [0.195, -0.025],
      [0.22, -0.02],
      [0.22, 0.02],
      [0.195, 0.025],
    ],
    (x, y, z) => [x * 1.04, y, z * 0.9],
    10,
  );
  body.add(
    createToonPart(beltGeo, woodMat, {
      position: [0, 0.275, 0],
      outlineColor: pal.outline,
    }),
  );

  // Alças verticais marinho escuro nos ombros (frente e costas até a cinta, centradas para contorno uniforme)
  for (const sx of [-1, 1]) {
    const strapGeo = makeTaperedTube(
      `drummer_strap_sheet_${sx > 0 ? 'L' : 'R'}`,
      [
        [0, -0.098, 0.168],
        [sx * 0.008, 0.072, 0.095],
        [sx * 0.006, 0.1, -0.015],
        [-sx * 0.005, 0.012, -0.145],
        [-sx * 0.008, -0.102, -0.172],
      ],
      {
        radiusStart: 0.02,
        radiusEnd: 0.02,
        tubularSegs: 9,
        radialSegs: 5,
        outwardNormals: true,
      },
    );
    body.add(
      createToonPart(strapGeo, navyMat, {
        position: [sx * 0.114, 0.378, -0.006],
        outlineColor: pal.outline,
      }),
    );
  }

  // Tambor inclinado à frente na cintura com tampo creme pele
  const drumGroup = new THREE.Group();
  drumGroup.name = 'CrestGroup';
  drumGroup.position.set(0, 0.23, 0.215);
  drumGroup.rotation.x = 0.34;
  const drumShellGeo = makeSculptedLathe(
    'drummer_drum_sheet_v1',
    [
      [0.01, -0.082],
      [0.122, -0.072],
      [0.165, 0.0],
      [0.178, 0.068],
      [0.182, 0.088],
      [0.155, 0.09],
      [0.01, 0.09],
    ],
    (x, y, z) => [x * 1.06, y, z * 0.96],
    10,
  );
  drumGroup.add(createToonPart(drumShellGeo, woodMat, { outlineColor: pal.outline }));
  const headLidGeo = makeLatheBody(
    'drummer_drumhead_sheet_v1',
    [
      [0.01, 0.0],
      [0.158, 0.004],
      [0.152, 0.018],
      [0.01, 0.022],
    ],
    10,
  );
  drumGroup.add(
    createToonPart(headLidGeo, drumHeadMat, {
      position: [0, 0.084, 0],
      scale: [1.05, 1, 0.95],
      outline: false,
    }),
  );
  body.add(drumGroup);

  // Cabeça grande menta claro facetada + penacho em leque de 5 lâminas
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.64, 0.01);

  const headSculpt = {
    cheekFullness: 0.16,
    snoutPull: 0.06,
    jawTaper: 0.12,
    browRidge: 0.05,
    crownLift: 0.05,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('bumbatu_sheet', 0.215, 0.185, 0.192, headSculpt, 10, 7),
      mintMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'vine_drummer',
    rx: 0.215,
    ry: 0.185,
    rz: 0.192,
    sculptOpts: headSculpt,
    offsetY: 0.004,
    offsetZ: 0.009,
    pad: 1.055,
  });

  const plumeGeo = makeSculptedLeaf('bumbatu_plume_sheet_v1', {
    length: 0.245,
    width: 0.072,
    thickness: 0.018,
    arch: 0.015,
    widthSegs: 4,
    lengthSegs: 4,
  });
  [-0.55, -0.27, 0, 0.27, 0.55].forEach((ang, idx) => {
    headGroup.add(
      createToonPart(plumeGeo, idx % 2 === 0 ? forestMat : mintMat, {
        position: [Math.sin(ang) * 0.055, 0.162, -0.015],
        rotation: [-0.14, 0, -ang * 1.08],
        scale: [0.92, idx === 2 ? 1.06 : 0.94, 1],
        outlineColor: pal.outline,
      }),
    );
  });
  body.add(headGroup);

  // Braços com ombreiras/mangas marinho escuro, antebraço verde floresta e mãos esféricas menta claro
  const buildDrumArm = (
    x: number,
    sideName: 'arm_L' | 'arm_R',
    sign: number,
  ) => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.445, 0);

    const shoulderSleeveGeo = makeTaperedTube(
      `bumbatu_sleeve_sheet_${sign > 0 ? 'L' : 'R'}`,
      [
        [0, 0, 0],
        [sign * 0.052, -0.058, 0.005],
        [sign * 0.088, -0.102, 0.01],
      ],
      {
        radiusStart: 0.066,
        radiusEnd: 0.058,
        tubularSegs: 5,
        radialSegs: 7,
        outwardNormals: true,
      },
    );
    arm.add(createToonPart(shoulderSleeveGeo, navyMat, { outlineColor: pal.outline }));

    const forearmGeo = makeTaperedTube(
      `bumbatu_forearm_sheet_${sign > 0 ? 'L' : 'R'}`,
      [
        [sign * 0.082, -0.095, 0.01],
        [sign * 0.112, -0.145, 0.018],
      ],
      {
        radiusStart: 0.046,
        radiusEnd: 0.04,
        tubularSegs: 4,
        radialSegs: 6,
        outwardNormals: true,
      },
    );
    arm.add(createToonPart(forearmGeo, forestMat, { outlineColor: pal.outline }));

    arm.add(
      createToonPart(makeBlob(0.05, 0.05, 0.05, 7, 6), mintMat, {
        position: [sign * 0.125, -0.172, 0.02],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };
  const armL = buildDrumArm(0.18, 'arm_L', 1);
  const armR = buildDrumArm(-0.18, 'arm_R', -1);

  const fxRing = createFxRing(isIncap ? '#94a3b8' : '#4ade80');
  body.add(fxRing);
  spawnPoint.position.set(0, 0.38, 0.36);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: drumGroup,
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
