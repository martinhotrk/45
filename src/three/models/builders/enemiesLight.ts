import * as THREE from 'three';
import {
  buildOrganicTailChain,
  makeSculptedLeaf,
  makeSculptedMitten,
  makeTaperedTube,
} from '../anatomyParts';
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

/** Inimigo Assovio (`enemy_wisp`): manto azul-violeta pontiagudo sem capuz separado, faixa frontal escura com punhos âmbar, broche ciano e cauda em S */
export function buildEnemyWisp({
  body,
  spawnPoint,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isDefault = primaryColor.toLowerCase() === '#6366f1';
  const cloakHex = isDefault ? '#666CD8' : primaryColor;
  const trimHex = isDefault ? '#1D1D4E' : accentColor;
  const amberHex = isDefault ? '#F59E0B' : '#EAB308';
  const broochHex = isDefault ? '#7DD3FC' : '#99F6E4';
  const pal = buildPalette(cloakHex, trimHex, '#c7d2fe', amberHex);

  const shroudMat = toonMat(cloakHex);
  const bandMat = toonMat(trimHex);
  const handMat = toonMat(amberHex, '#fbbf24', 0.35);
  const broochMat = toonMat(broochHex, '#a5f3fc', 0.45);

  // Manto contínuo do pescoço estreito até barra com pontas triangulares irregulares
  const cloakGeo = makeSculptedLathe(
    'wisp_cloak_v6',
    [
      [0.01, 0.0],
      [0.25, 0.03],
      [0.21, 0.16],
      [0.14, 0.28],
      [0.155, 0.35],
      [0.01, 0.37],
    ],
    (x, y, z) => {
      const ang = Math.atan2(z, x);
      const wave = Math.abs(Math.sin(ang * 3.5 + 0.4));
      const flare = y < 0.12 ? 1 + (1 - wave) * 0.14 : 1;
      const drop = y < 0.1 ? (1 - wave) * 0.065 : 0;
      return [x * flare, Math.max(-0.02, y - drop), z * flare];
    },
    14,
  );
  body.add(
    createToonPart(cloakGeo, shroudMat, {
      name: 'Torso',
      position: [0, 0.25, 0],
      outlineColor: pal.outline,
    }),
  );

  // Broche oval/redondo ciano-menta no peito
  body.add(
    createToonPart(makeBlob(0.068, 0.068, 0.044, 8, 6), broochMat, {
      name: 'ChestBrooch',
      position: [0, 0.48, 0.145],
      outlineColor: pal.outline,
    }),
  );

  // Cabeça arredondada contínua (sem chapéu pontudo separado) + faixa escura com punhos âmbar
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.65, 0.01);

  const headSculpt = {
    cheekFullness: 0.12,
    snoutPull: 0.08,
    jawTaper: 0.18,
    browRidge: 0.06,
    crownLift: 0.14,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('wisp_v6', 0.205, 0.205, 0.2, headSculpt, 12, 9),
      shroudMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'enemy_wisp',
    rx: 0.205,
    ry: 0.205,
    rz: 0.2,
    sculptOpts: headSculpt,
    phiSpan: 1.48,
    thetaStart: Math.PI * 0.26,
    thetaLength: Math.PI * 0.5,
  });

  // Faixa em arco índigo-escuro rente ao topo e laterais da cabeça
  const bandGeo = makeTaperedTube(
    'wisp_headband_v6',
    [
      [-0.215, -0.075, 0.0],
      [-0.215, 0.055, 0.0],
      [-0.145, 0.185, 0.0],
      [0, 0.23, 0.0],
      [0.145, 0.185, 0.0],
      [0.215, 0.055, 0.0],
      [0.215, -0.075, 0.0],
    ],
    {
      radiusStart: 0.036,
      radiusEnd: 0.036,
      midBoost: 0.004,
      tubularSegs: 14,
      radialSegs: 6,
    },
  );
  headGroup.add(
    createToonPart(bandGeo, bandMat, {
      name: 'HeadbandArch',
      outlineColor: pal.outline,
    }),
  );

  const cuffGeo = new THREE.BoxGeometry(0.068, 0.032, 0.068);
  for (const sign of [-1, 1]) {
    headGroup.add(
      createToonPart(cuffGeo, handMat, {
        position: [sign * 0.215, -0.088, 0.0],
        outlineColor: pal.outline,
      }),
    );
  }
  body.add(headGroup);

  // Mangas soltas escuras inclinadas para baixo com mãos âmbar arredondadas
  const buildWispArm = (x: number, sideName: 'arm_L' | 'arm_R', sign: number) => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.45, 0.02);

    const sleeveGeo = makeTaperedTube(
      `wisp_sleeve_v6_${sign > 0 ? 'L' : 'R'}`,
      [
        [0, 0, 0],
        [sign * 0.08, -0.04, 0.02],
        [sign * 0.15, -0.085, 0.04],
      ],
      { radiusStart: 0.036, radiusEnd: 0.05, tubularSegs: 6, radialSegs: 6 },
    );
    arm.add(createToonPart(sleeveGeo, bandMat, { outlineColor: pal.outline }));

    arm.add(
      createToonPart(makeBlob(0.046, 0.046, 0.046, 7, 6), handMat, {
        position: [sign * 0.175, -0.1, 0.048],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };
  const armL = buildWispArm(0.18, 'arm_L', 1);
  const armR = buildWispArm(-0.18, 'arm_R', -1);

  // Cauda contínua cônica em S por baixo do manto tocando próximo a Y=0
  const tailPivot = new THREE.Group();
  tailPivot.name = 'wisp_tail_1';
  tailPivot.position.set(0, 0.28, -0.01);
  const tailGeo = makeTaperedTube(
    'wisp_scurve_tail_v6',
    [
      [0, 0.02, 0.01],
      [0, -0.09, -0.055],
      [0, -0.19, -0.115],
      [0, -0.25, -0.03],
      [0, -0.265, 0.065],
    ],
    {
      radiusStart: 0.105,
      radiusEnd: 0.014,
      tubularSegs: 12,
      radialSegs: 7,
      outwardNormals: true,
    },
  );
  tailPivot.add(createToonPart(tailGeo, shroudMat, { outlineColor: pal.outline }));
  body.add(tailPivot);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.46, 0.34);
  body.add(spawnPoint);

  return {
    mesh: body,
    head: headGroup,
    weaponArm: armL,
    armL,
    armR,
    tailSegments: [tailPivot],
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
  };
}

/** Inimigo Tiquim (`enemy_scout`): quadrúpede compacto azul-índigo, cabeça larga lavanda-roxa e orelhas diagonais sem espinhos nas costas */
export function buildEnemyScout({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isDefault = primaryColor.toLowerCase() === '#a855f7';
  const headHex = isDefault ? '#9D4EDD' : primaryColor;
  const chestHex = isDefault ? '#2E3192' : accentColor;
  const hipHex = isDefault ? '#1E1B4B' : accentColor;
  const legLeftHex = isDefault ? '#7C3AED' : primaryColor;
  const legRightHex = isDefault ? '#3730A3' : accentColor;
  const pal = buildPalette(headHex, chestHex, '#fde047', '#f59e0b');

  const headMat = toonMat(headHex, undefined, 0, true);
  const chestMat = toonMat(chestHex, undefined, 0, true);
  const hipMat = toonMat(hipHex, undefined, 0, true);
  const earMat = toonMat(isDefault ? '#4C1D95' : accentColor, undefined, 0, true);
  const legLeftMat = toonMat(legLeftHex, undefined, 0, true);
  const legRightMat = toonMat(legRightHex, undefined, 0, true);

  // Tronco compacto azul-índigo afunilado para o quadril sem espinhos dorsais
  const torsoGeo = makeSculptedLathe(
    'scout_torso_v6',
    [
      [0.01, -0.22],
      [0.145, -0.17],
      [0.185, -0.02],
      [0.205, 0.14],
      [0.01, 0.21],
    ],
    (x, y, z) => [x * 0.94, y * 0.85, z * 1.1],
    8,
  );
  body.add(
    createToonPart(torsoGeo, chestMat, {
      name: 'Torso',
      position: [0, 0.31, -0.02],
      rotation: [Math.PI / 2 - 0.12, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  // Cabeça felina larga lavanda-roxa facetada
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.48, 0.17);

  const headSculpt = {
    cheekFullness: 0.24,
    snoutPull: 0.16,
    jawTaper: 0.26,
    browRidge: 0.08,
    crownLift: 0.08,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('scout_v6', 0.24, 0.195, 0.21, headSculpt, 10, 7),
      headMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'enemy_scout',
    rx: 0.24,
    ry: 0.195,
    rz: 0.21,
    sculptOpts: headSculpt,
    phiSpan: 1.46,
    thetaStart: Math.PI * 0.26,
    thetaLength: Math.PI * 0.52,
    offsetY: -0.01,
  });

  // Orelhas pontudas diagonais
  const earGeo = makeSculptedLeaf('scout_ear_v6', {
    length: 0.145,
    width: 0.072,
    thickness: 0.022,
    arch: 0.015,
    widthSegs: 4,
    lengthSegs: 4,
  });
  const earL = createToonPart(earGeo, earMat, {
    name: 'ear_L',
    position: [0.16, 0.135, -0.02],
    rotation: [-0.15, 0.18, -0.62],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(earGeo, earMat, {
    name: 'ear_R',
    position: [-0.16, 0.135, -0.02],
    rotation: [-0.15, -0.18, 0.62],
    scale: [-1, 1, 1],
    outlineColor: pal.outline,
  });
  headGroup.add(earL, earR);
  body.add(headGroup);

  // 4 patas apoiadas no solo (Y = 0), pata dianteira esquerda em violeta mais claro
  const legGeo = makeSculptedLathe(
    'scout_leg_v6',
    [
      [0.01, 0.0],
      [0.056, 0.008],
      [0.044, 0.075],
      [0.062, 0.18],
      [0.01, 0.22],
    ],
    (x, y, z) => [x * 0.95, y, z * 1.18 + (y < 0.045 ? 0.022 : 0)],
    7,
  );
  const legSpecs: Array<{ pos: [number, number, number]; mat: THREE.Material }> = [
    { pos: [0.145, 0, 0.12], mat: legLeftMat },
    { pos: [-0.145, 0, 0.12], mat: legRightMat },
    { pos: [0.14, 0, -0.14], mat: hipMat },
    { pos: [-0.14, 0, -0.14], mat: hipMat },
  ];
  legSpecs.forEach(({ pos, mat }, idx) => {
    const leg = createToonPart(legGeo, mat, {
      name: `scout_leg_${idx}`,
      position: pos,
      outlineColor: pal.outline,
    });
    body.add(leg);
    legs.push(leg);
  });

  // Cauda curta e curva apontando ~35° para cima (sem esferas soltas)
  const tailPivot = new THREE.Group();
  tailPivot.name = 'scout_tail_1';
  tailPivot.position.set(0, 0.34, -0.22);
  const tailGeo = makeTaperedTube(
    'scout_tail_tube_v6',
    [
      [0, 0, 0.02],
      [0, 0.045, -0.07],
      [0, 0.125, -0.145],
    ],
    {
      radiusStart: 0.042,
      radiusEnd: 0.014,
      tubularSegs: 6,
      radialSegs: 6,
      outwardNormals: true,
    },
  );
  tailPivot.add(createToonPart(tailGeo, chestMat, { outlineColor: pal.outline }));
  body.add(tailPivot);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.42, 0.36);
  body.add(spawnPoint);

  return {
    mesh: body,
    head: headGroup,
    earL,
    earR,
    tailSegments: [tailPivot],
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
  };
}
