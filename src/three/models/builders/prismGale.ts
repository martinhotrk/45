import * as THREE from 'three';
import {
  makeSculptedLeaf,
  makeTaperedTube,
} from '../anatomyParts';
import {
  createDrawnFaceRig,
  createFxRing,
  createToonPart,
  makeBlob,
  makeCapsule,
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

function makeKiteShieldShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -0.19);
  s.lineTo(0.085, -0.05);
  s.lineTo(0.075, 0.12);
  s.lineTo(0, 0.21);
  s.lineTo(-0.075, 0.12);
  s.lineTo(-0.085, -0.05);
  s.closePath();
  return s;
}

/** 6. Quartzico (`prism_sentinel`): sentinela mineral facetado com ombreiras rúnicas, coroa de cristais e escudos orbitais */
export function buildPrismSentinel({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#e2e8f0', '#38bdf8');
  const crystalMat = toonMat(pal.base);
  const stoneMat = toonMat(pal.shadow);
  const highlightMat = toonMat(pal.highlight);
  const runeMat = toonMat(pal.glow, pal.glow, 0.55);

  // Pedestal rúnico octogonal escalonado com anel ciano em Y = 0
  const plinthGeo = makeLatheBody(
    'prism_plinth_v3',
    [
      [0.01, 0.0],
      [0.25, 0.008],
      [0.23, 0.045],
      [0.18, 0.06],
      [0.16, 0.095],
      [0.1, 0.125],
      [0.01, 0.135],
    ],
    8,
  );
  const plinth = createToonPart(plinthGeo, stoneMat, {
    outlineColor: pal.outline,
  });
  body.add(plinth);
  legs.push(plinth);

  // Torso lapidado em ampulheta octogonal com cintura metálica rúnica
  const torsoGeo = makeSculptedLathe(
    'prism_torso_v3',
    [
      [0.01, 0.0],
      [0.105, 0.045],
      [0.082, 0.14],
      [0.215, 0.28],
      [0.175, 0.37],
      [0.11, 0.415],
      [0.01, 0.425],
    ],
    (x, y, z) => [x * 1.08, y, z * 0.86],
    8,
  );
  body.add(
    createToonPart(torsoGeo, stoneMat, {
      position: [0, 0.13, 0],
      outlineColor: pal.outline,
    }),
  );

  // Ombreiras minerais facetadas laterais (substituindo silhueta de pino liso)
  const pauldronGeo = makeSculptedLathe(
    'prism_pauldron',
    [
      [0.008, -0.075],
      [0.075, -0.04],
      [0.088, 0.02],
      [0.055, 0.08],
      [0.008, 0.105],
    ],
    (x, y, z) => [x * 0.85, y, z * 1.15],
    6,
  );
  for (const sx of [-1, 1]) {
    body.add(
      createToonPart(pauldronGeo, crystalMat, {
        position: [sx * 0.205, 0.435, 0],
        rotation: [0, 0, -sx * 0.42],
        outlineColor: pal.outline,
      }),
    );
  }

  // Cabeça/elmo cristalino com 3 pontas prismáticas assimétricas + visor ciclope
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.59, 0.01);

  const headSculpt = {
    cheekFullness: 0.1,
    snoutPull: 0.12,
    jawTaper: 0.22,
    browRidge: 0.14,
    crownLift: 0.2,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('quartzico', 0.18, 0.2, 0.18, headSculpt, 12, 9),
      crystalMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'prism_sentinel',
    rx: 0.18,
    ry: 0.2,
    rz: 0.18,
    sculptOpts: headSculpt,
    phiSpan: 1.68,
    thetaStart: Math.PI * 0.25,
    thetaLength: Math.PI * 0.48,
    offsetY: -0.01,
    offsetZ: 0.012,
    pad: 1.075,
  });

  const spireGeo = makeLatheBody(
    'prism_spire',
    [
      [0.006, 0.0],
      [0.062, 0.025],
      [0.046, 0.12],
      [0.004, 0.23],
    ],
    6,
  );
  headGroup.add(
    createToonPart(spireGeo, highlightMat, {
      position: [0, 0.145, -0.025],
      rotation: [-0.22, 0, 0],
      outlineColor: pal.outline,
    }),
  );
  headGroup.add(
    createToonPart(spireGeo, highlightMat, {
      position: [0.095, 0.115, -0.04],
      rotation: [-0.25, 0, -0.45],
      scale: [0.68, 0.72, 0.68],
      outlineColor: pal.outline,
    }),
  );
  headGroup.add(
    createToonPart(spireGeo, highlightMat, {
      position: [-0.095, 0.115, -0.04],
      rotation: [-0.25, 0, 0.45],
      scale: [0.68, 0.64, 0.68],
      outlineColor: pal.outline,
    }),
  );
  body.add(headGroup);

  // Gema rúnica facetada no peito com moldura escura
  const gemGeo = makeLatheBody(
    'prism_chest_gem',
    [
      [0.005, -0.078],
      [0.056, 0.0],
      [0.005, 0.078],
    ],
    6,
  );
  body.add(
    createToonPart(gemGeo, runeMat, {
      position: [0, 0.39, 0.165],
      scale: [1, 1, 0.65],
      outlineColor: pal.outline,
    }),
  );

  // 3 escudos-cometa hexagonais chanfrados com núcleo rúnico orbital
  const plateGroup = new THREE.Group();
  plateGroup.name = 'CrestGroup';
  plateGroup.position.set(0, 0.44, 0);
  const shieldGeo = makeExtrudedShape(
    'prism_kite_shield_v3',
    makeKiteShieldShape(),
    0.032,
    0.012,
    3,
  );
  const stripGeo = makeLatheBody(
    'prism_shield_core',
    [
      [0.004, -0.09],
      [0.024, 0],
      [0.004, 0.09],
    ],
    5,
  );
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const shieldPivot = new THREE.Group();
    shieldPivot.position.set(Math.cos(angle) * 0.31, 0, Math.sin(angle) * 0.31);
    shieldPivot.rotation.set(0, -angle + Math.PI / 2, 0);
    shieldPivot.add(
      createToonPart(shieldGeo, highlightMat, {
        outlineColor: pal.outline,
      }),
    );
    shieldPivot.add(
      createToonPart(stripGeo, runeMat, {
        position: [0, 0, 0.025],
        scale: [1, 1, 0.5],
        outline: false,
      }),
    );
    plateGroup.add(shieldPivot);
  }
  body.add(plateGroup);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.48, 0.36);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: plateGroup,
    weaponArm: headGroup,
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
  };
}

/** 7. Birutim (`gale_harpist`): fiel à folha de 4 vistas com rosto gelo facetado, broto verde musgo único, gola marinho espessa sem fitas, túnica esmeralda até Y = 0 e harpa D marinho com 4 cordas */
export function buildGaleHarpist({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncap = primaryColor.toLowerCase() === '#64748b';
  const pal = buildPalette(
    isIncap ? primaryColor : '#23B56C',
    isIncap ? accentColor : '#19243E',
    isIncap ? '#cbd5e1' : '#E5F2EE',
    isIncap ? '#475569' : '#0B6B3B',
  );

  const tunicMat = toonMat(pal.base, undefined, 0, true);
  const navyMat = toonMat(pal.shadow, undefined, 0, true);
  const iceMat = toonMat(pal.highlight, undefined, 0, true);
  const mossMat = toonMat(pal.glow, undefined, 0, true);

  // Túnica esmeralda longa em linha A apoiada diretamente em Y = 0
  const cloakGeo = makeSculptedLathe(
    'harpist_cloak_sheet_v1',
    [
      [0.01, 0.0],
      [0.238, 0.008],
      [0.212, 0.125],
      [0.145, 0.275],
      [0.135, 0.375],
      [0.1, 0.43],
      [0.01, 0.435],
    ],
    (x, y, z) => [x * 1.04, y, z * 0.92],
    10,
  );
  const skirt = createToonPart(cloakGeo, tunicMat, {
    outlineColor: pal.outline,
  });
  body.add(skirt);
  legs.push(skirt);

  // Gola espessa e aconchegante marinho escuro cobrindo o pescoço sem caudas atrás
  const scarfWrapGeo = makeTaperedTube(
    'birutim_collar_sheet_v2',
    [
      [0.145, 0.012, 0.02],
      [0.096, 0.002, 0.118],
      [0, -0.008, 0.14],
      [-0.096, 0.002, 0.118],
      [-0.145, 0.012, 0.02],
      [-0.124, 0.02, -0.095],
      [0, 0.026, -0.132],
      [0.124, 0.02, -0.095],
      [0.145, 0.012, 0.02],
    ],
    {
      radiusStart: 0.056,
      radiusEnd: 0.056,
      midBoost: 0.004,
      tubularSegs: 12,
      radialSegs: 7,
      outwardNormals: true,
    },
  );
  body.add(
    createToonPart(scarfWrapGeo, navyMat, {
      position: [0, 0.456, 0],
      outlineColor: pal.outline,
    }),
  );

  // Cabeça branco gelo facetada + orelhas élficas longas inclinadas para cima + broto verde musgo único
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.655, 0.01);

  const headSculpt = {
    cheekFullness: 0.14,
    snoutPull: 0.06,
    jawTaper: 0.14,
    browRidge: 0.05,
    crownLift: 0.05,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('birutim_sheet', 0.182, 0.168, 0.176, headSculpt, 10, 7),
      iceMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'gale_harpist',
    rx: 0.182,
    ry: 0.168,
    rz: 0.176,
    sculptOpts: headSculpt,
    offsetY: -0.01,
    offsetZ: 0.009,
    pad: 1.055,
  });

  const elfEarGeo = makeSculptedLeaf('birutim_ear_sheet_v1', {
    length: 0.245,
    width: 0.072,
    thickness: 0.022,
    arch: 0.014,
    widthSegs: 4,
    lengthSegs: 4,
  });
  const earL = createToonPart(elfEarGeo, iceMat, {
    name: 'ear_L',
    position: [0.145, 0.028, -0.015],
    rotation: [-0.08, 0.12, -1.06],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(elfEarGeo, iceMat, {
    name: 'ear_R',
    position: [-0.145, 0.028, -0.015],
    rotation: [-0.08, -0.12, 1.06],
    scale: [-1, 1, 1],
    outlineColor: pal.outline,
  });

  const sproutGeo = makeSculptedLeaf('birutim_sprout_sheet_v1', {
    length: 0.145,
    width: 0.072,
    thickness: 0.022,
    arch: 0.022,
    widthSegs: 4,
    lengthSegs: 4,
  });
  const sprout = createToonPart(sproutGeo, mossMat, {
    position: [0.012, 0.155, -0.015],
    rotation: [-0.34, 0.08, -0.24],
    outlineColor: pal.outline,
  });
  headGroup.add(earL, earR, sprout);
  body.add(headGroup);

  // Braço direito (-X) em manga marinho escuro com mão esférica branco gelo
  const armR = new THREE.Group();
  armR.name = 'arm_R';
  armR.position.set(-0.125, 0.425, 0.008);
  const armRGeo = makeTaperedTube(
    'birutim_armR_sheet',
    [
      [0, 0, 0],
      [-0.048, -0.072, 0.008],
      [-0.082, -0.135, 0.015],
    ],
    {
      radiusStart: 0.036,
      radiusEnd: 0.03,
      tubularSegs: 5,
      radialSegs: 6,
      outwardNormals: true,
    },
  );
  armR.add(createToonPart(armRGeo, navyMat, { outlineColor: pal.outline }));
  armR.add(
    createToonPart(makeBlob(0.044, 0.044, 0.044, 7, 6), iceMat, {
      position: [-0.095, -0.155, 0.018],
      outlineColor: pal.outline,
    }),
  );
  body.add(armR);

  // Braço esquerdo (+X) em manga marinho escuro + mão branco gelo + harpa em D marinho com 4 cordas visíveis por fora
  const harpArm = new THREE.Group();
  harpArm.name = 'arm_L';
  harpArm.position.set(0.125, 0.425, 0.008);
  const armLGeo = makeTaperedTube(
    'birutim_armL_sheet',
    [
      [0, 0, 0],
      [0.048, -0.072, 0.012],
      [0.082, -0.135, 0.022],
    ],
    {
      radiusStart: 0.036,
      radiusEnd: 0.03,
      tubularSegs: 5,
      radialSegs: 6,
      outwardNormals: true,
    },
  );
  harpArm.add(createToonPart(armLGeo, navyMat, { outlineColor: pal.outline }));

  const harpGroup = new THREE.Group();
  harpGroup.position.set(0.05, -0.085, 0.015);
  harpGroup.rotation.y = 0.06;

  const harpBowGeo = makeTaperedTube(
    'birutim_harp_bow_sheet_v2',
    [
      [0.015, -0.165, 0.004],
      [0.14, -0.12, 0.008],
      [0.175, 0.015, 0.008],
      [0.132, 0.148, 0.004],
      [0.01, 0.188, 0],
    ],
    {
      radiusStart: 0.024,
      radiusEnd: 0.02,
      midBoost: 0.006,
      tubularSegs: 9,
      radialSegs: 6,
      outwardNormals: true,
    },
  );
  harpGroup.add(createToonPart(harpBowGeo, navyMat, { outlineColor: pal.outline }));

  const harpPillarGeo = makeTaperedTube(
    'birutim_harp_pillar_sheet_v2',
    [
      [0.015, -0.165, 0.004],
      [0.01, 0.188, 0],
    ],
    {
      radiusStart: 0.016,
      radiusEnd: 0.016,
      tubularSegs: 4,
      radialSegs: 5,
      outwardNormals: true,
    },
  );
  harpGroup.add(createToonPart(harpPillarGeo, navyMat, { outlineColor: pal.outline }));

  const stringGeo = makeCapsule(0.0045, 0.26, 2, 4);
  for (const [sx, sy, lenScale] of [
    [0.042, 0.012, 1.06],
    [0.072, 0.012, 1.02],
    [0.102, 0.008, 0.94],
    [0.132, 0.004, 0.78],
  ]) {
    harpGroup.add(
      createToonPart(stringGeo, iceMat, {
        position: [sx, sy, 0.006],
        scale: [1, lenScale, 1],
        outline: false,
      }),
    );
  }
  harpArm.add(harpGroup);

  harpArm.add(
    createToonPart(makeBlob(0.044, 0.044, 0.044, 7, 6), iceMat, {
      position: [0.095, -0.145, 0.036],
      outlineColor: pal.outline,
    }),
  );
  body.add(harpArm);

  const fxRing = createFxRing(isIncap ? '#94a3b8' : '#23B56C');
  body.add(fxRing);
  spawnPoint.position.set(0.18, 0.44, 0.34);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: sprout,
    weaponArm: harpArm,
    armL: harpArm,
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
