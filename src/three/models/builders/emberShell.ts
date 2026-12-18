import * as THREE from 'three';
import { makeSculptedLeaf, makeTaperedTube } from '../anatomyParts';
import { buildEmberLanternV2 } from './emberLanternV2';
import {
  createDrawnFaceRig,
  createFxRing,
  createToonPart,
  makeBlob,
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

/** 2. Lamparim (`ember_lantern`): fiel à folha de 4 vistas com chapéu noite ondulado, rosto ardósia facetado, manto laranja e lanterna frontal */
export function buildEmberLantern(ctx: ModelBuildContext): ModelBuildOutput {
  if ((ctx.formLevel ?? 1) >= 2) {
    return buildEmberLanternV2(ctx);
  }
  const {
    body,
    spawnPoint,
    legs,
    primaryColor,
    accentColor,
  } = ctx;
  const isIncap = primaryColor.toLowerCase() === '#64748b';
  const pal = buildPalette(
    isIncap ? primaryColor : '#D45D18',
    isIncap ? accentColor : '#1E243D',
    isIncap ? '#cbd5e1' : '#7B8C8A',
    isIncap ? '#94a3b8' : '#F3DE7A',
  );

  const robeMat = toonMat(pal.base, undefined, 0, true);
  const nightMat = toonMat(pal.shadow, undefined, 0, true);
  const faceMat = toonMat(pal.highlight, undefined, 0, true);
  const flameMat = toonMat(pal.glow, isIncap ? undefined : '#f59e0b', isIncap ? 0 : 0.45, true);
  const lanternFrameMat = toonMat(isIncap ? '#475569' : '#C9361F', undefined, 0, true);
  const bootMat = toonMat(isIncap ? '#334155' : '#461E19', undefined, 0, true);

  // Botas pequenas marrom escuro em Y = 0
  const bootGeo = makeSculptedLathe(
    'lantern_boot_sheet_v1',
    [
      [0.008, 0.0],
      [0.064, 0.008],
      [0.06, 0.042],
      [0.046, 0.062],
      [0.008, 0.068],
    ],
    (x, y, z) => [x * 0.9, y, z * 1.25 + 0.018],
    8,
  );
  const footL = createToonPart(bootGeo, bootMat, {
    position: [0.088, 0, 0.015],
    rotation: [0, 0.14, 0],
    outlineColor: pal.outline,
  });
  const footR = createToonPart(bootGeo, bootMat, {
    position: [-0.088, 0, 0.015],
    rotation: [0, -0.14, 0],
    outlineColor: pal.outline,
  });
  body.add(footL, footR);
  legs.push(footL, footR);

  // Túnica em sino laranja queimado limpa
  const robeGeo = makeSculptedLathe(
    'lantern_robe_sheet_v1',
    [
      [0.01, 0.0],
      [0.23, 0.015],
      [0.2, 0.14],
      [0.155, 0.28],
      [0.14, 0.39],
      [0.105, 0.425],
      [0.01, 0.43],
    ],
    (x, y, z) => [x * 1.03, y, z * 0.94],
    10,
  );
  body.add(
    createToonPart(robeGeo, robeMat, {
      position: [0, 0.052, 0],
      outlineColor: pal.outline,
    }),
  );

  // Faixa horizontal da cintura em noite escura
  const sashGeo = makeSculptedLathe(
    'lantern_sash_sheet_v1',
    [
      [0.148, -0.022],
      [0.162, -0.018],
      [0.162, 0.018],
      [0.148, 0.022],
    ],
    (x, y, z) => [x * 1.04, y, z * 0.96],
    10,
  );
  body.add(
    createToonPart(sashGeo, nightMat, {
      position: [0, 0.34, 0],
      outlineColor: pal.outline,
    }),
  );

  // Lanterna frontal suspensa: moldura vermelho brasa e chama em gota amarelo chama
  const lanternGroup = new THREE.Group();
  lanternGroup.name = 'CrestGroup';
  lanternGroup.position.set(0, 0.27, 0.152);

  const flameCoreGeo = makeSculptedLeaf('lantern_flame_drop_v2', {
    length: 0.17,
    width: 0.112,
    thickness: 0.068,
    arch: 0.005,
    widthSegs: 5,
    lengthSegs: 5,
  });
  lanternGroup.add(
    createToonPart(flameCoreGeo, flameMat, {
      position: [0, -0.072, 0.022],
      outlineColor: pal.outline,
    }),
  );

  // Tampa superior e base da lanterna
  const capGeo = makeLatheBody(
    'lantern_cap_sheet_v1',
    [
      [0.008, -0.018],
      [0.068, -0.012],
      [0.044, 0.024],
      [0.024, 0.048],
      [0.008, 0.06],
    ],
    8,
  );
  lanternGroup.add(
    createToonPart(capGeo, lanternFrameMat, {
      position: [0, 0.095, 0.012],
      outlineColor: pal.outline,
    }),
  );
  const cupGeo = makeLatheBody(
    'lantern_cup_sheet_v1',
    [
      [0.008, -0.025],
      [0.042, -0.012],
      [0.064, 0.012],
      [0.008, 0.018],
    ],
    8,
  );
  lanternGroup.add(
    createToonPart(cupGeo, lanternFrameMat, {
      position: [0, -0.088, 0.012],
      outlineColor: pal.outline,
    }),
  );

  // Hastes laterais curvas em vermelho brasa emoldurando a chama
  const ribGeo = makeTaperedTube(
    'lantern_rib_sheet_v2',
    [
      [0.018, -0.085, 0.01],
      [0.085, -0.01, 0.024],
      [0.052, 0.085, 0.012],
    ],
    {
      radiusStart: 0.016,
      radiusEnd: 0.014,
      tubularSegs: 6,
      radialSegs: 5,
      outwardNormals: true,
    },
  );
  for (const sx of [-1, 1]) {
    lanternGroup.add(
      createToonPart(ribGeo, lanternFrameMat, {
        scale: [sx, 1, 1],
        outlineColor: pal.outline,
      }),
    );
  }
  body.add(lanternGroup);

  // Mangas compridas noite escura + mãos redondas amarelo chama
  const makeLanternArm = (
    x: number,
    sideName: 'arm_L' | 'arm_R',
    sign: number,
  ) => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.43, 0);

    const sleeveGeo = makeTaperedTube(
      `lantern_sleeve_sheet_${sign > 0 ? 'L' : 'R'}`,
      [
        [0, 0, 0],
        [sign * 0.055, -0.065, 0.005],
        [sign * 0.098, -0.125, 0.01],
      ],
      {
        radiusStart: 0.044,
        radiusEnd: 0.052,
        tubularSegs: 5,
        radialSegs: 7,
        outwardNormals: true,
      },
    );
    arm.add(createToonPart(sleeveGeo, nightMat, { outlineColor: pal.outline }));
    arm.add(
      createToonPart(makeBlob(0.044, 0.044, 0.044, 7, 6), flameMat, {
        position: [sign * 0.11, -0.145, 0.01],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };
  const armL = makeLanternArm(0.135, 'arm_L', 1);
  const armR = makeLanternArm(-0.135, 'arm_R', -1);

  // Cabeça cinza ardósia facetada + chapéu largo noite escura + ponta em gota de chama
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.615, 0.01);

  const headSculpt = {
    cheekFullness: 0.14,
    snoutPull: 0.06,
    jawTaper: 0.12,
    browRidge: 0.05,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('lantern_sheet', 0.19, 0.168, 0.18, headSculpt, 10, 7),
      faceMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'ember_lantern',
    rx: 0.19,
    ry: 0.168,
    rz: 0.18,
    sculptOpts: headSculpt,
    offsetY: -0.012,
    offsetZ: 0.009,
    pad: 1.055,
  });

  // Chapéu largo com copa alta e aba ondulada deixando todo o rosto livre
  const hatGeo = makeSculptedLathe(
    'lantern_hat_sheet_v2',
    [
      [0.01, 0.215],
      [0.072, 0.175],
      [0.145, 0.105],
      [0.255, 0.045],
      [0.378, 0.028],
      [0.365, -0.006],
      [0.175, -0.012],
      [0.01, -0.008],
    ],
    (x, y, z) => {
      const ang = Math.atan2(z, x);
      const r = Math.hypot(x, z);
      const brimRipple =
        r > 0.16 ? 0.028 * Math.cos(ang * 2) - 0.01 * Math.cos(ang * 4) : 0;
      return [x * 1.05, y + brimRipple, z * 0.84];
    },
    12,
  );
  headGroup.add(
    createToonPart(hatGeo, nightMat, {
      position: [0, 0.108, -0.012],
      outlineColor: pal.outline,
    }),
  );

  const finialGeo = makeSculptedLeaf('lantern_finial_sheet_v1', {
    length: 0.135,
    width: 0.064,
    thickness: 0.048,
    arch: 0.008,
    widthSegs: 5,
    lengthSegs: 5,
  });
  headGroup.add(
    createToonPart(finialGeo, flameMat, {
      position: [0, 0.308, -0.012],
      outlineColor: pal.outline,
    }),
  );
  body.add(headGroup);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.34, 0.34);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: lanternGroup,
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

/** 3. Conchelo (`shell_chime`): fiel à folha de 4 vistas com concha espiralada nas costas, barbatana dorsal azul média, túnica ciana e mãos redondas */
export function buildShellChime({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncap = primaryColor.toLowerCase() === '#64748b';
  const pal = buildPalette(
    isIncap ? primaryColor : '#23CBE8',
    isIncap ? accentColor : '#1A264D',
    isIncap ? '#cbd5e1' : '#DFF2F9',
    isIncap ? '#94a3b8' : '#1F75BA',
  );

  const cyanMat = toonMat(pal.base, undefined, 0, true);
  const navyMat = toonMat(pal.shadow, undefined, 0, true);
  const iceMat = toonMat(pal.highlight, undefined, 0, true);
  const midBlueMat = toonMat(pal.glow, undefined, 0, true);

  // Pés em barbatana espalmada azul médio em Y = 0
  const flipperGeo = makeSculptedLathe(
    'conchelo_foot_sheet_v1',
    [
      [0.008, 0.0],
      [0.07, 0.008],
      [0.056, 0.036],
      [0.044, 0.072],
      [0.008, 0.078],
    ],
    (x, y, z) => [x * 0.85, y, y < 0.035 ? z * 1.45 + 0.025 : z],
    8,
  );
  const finL = createToonPart(flipperGeo, midBlueMat, {
    position: [0.095, 0, 0.01],
    rotation: [0, 0.32, 0],
    outlineColor: pal.outline,
  });
  const finR = createToonPart(flipperGeo, midBlueMat, {
    position: [-0.095, 0, 0.01],
    rotation: [0, -0.32, 0],
    outlineColor: pal.outline,
  });
  body.add(finL, finR);
  legs.push(finL, finR);

  // Túnica em A ciano vivo limpa
  const torsoGeo = makeSculptedLathe(
    'shell_torso_sheet_v1',
    [
      [0.01, 0.0],
      [0.21, 0.015],
      [0.185, 0.14],
      [0.145, 0.28],
      [0.125, 0.39],
      [0.095, 0.42],
      [0.01, 0.425],
    ],
    (x, y, z) => [x * 1.0, y, z * 0.9],
    10,
  );
  body.add(
    createToonPart(torsoGeo, cyanMat, {
      position: [0, 0.072, 0],
      outlineColor: pal.outline,
    }),
  );

  // Concha dorsal espiralada marinho escuro centrada nas costas
  const backShellGroup = new THREE.Group();
  backShellGroup.name = 'CrestGroup';
  backShellGroup.position.set(0, 0.475, -0.148);

  // Núcleo achatado/facetado da concha para garantir volume sólido entre voltas
  backShellGroup.add(
    createToonPart(makeBlob(0.195, 0.205, 0.1, 9, 7), navyMat, {
      outlineColor: pal.outline,
    }),
  );

  // Espiral saliente em alto relevo visível na vista traseira e lateral
  const spiralPoints: [number, number, number][] = [];
  const totalPts = 16;
  for (let i = 0; i < totalPts; i++) {
    const t = i / (totalPts - 1);
    const angle = -Math.PI * 0.65 + t * Math.PI * 2.6;
    const rad = 0.18 * (1 - t * 0.72);
    spiralPoints.push([
      Math.cos(angle) * rad,
      Math.sin(angle) * rad,
      -0.036 - t * 0.048,
    ]);
  }
  const spiralGeo = makeTaperedTube('conchelo_spiral_sheet_v2', spiralPoints, {
    radiusStart: 0.062,
    radiusEnd: 0.022,
    tubularSegs: 15,
    radialSegs: 6,
    outwardNormals: true,
  });
  backShellGroup.add(
    createToonPart(spiralGeo, navyMat, { outlineColor: pal.outline }),
  );
  body.add(backShellGroup);

  // Braços com mangas marinho escuro e mãos redondas ciano vivo (simétricos e limpos)
  const makeShellArm = (
    x: number,
    sideName: 'arm_L' | 'arm_R' | 'weaponArm',
    sign: number,
  ) => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.435, 0);

    const sleeveGeo = makeTaperedTube(
      `conchelo_sleeve_sheet_${sign > 0 ? 'L' : 'R'}`,
      [
        [0, 0, 0],
        [sign * 0.055, -0.075, 0.01],
        [sign * 0.088, -0.145, 0.022],
      ],
      {
        radiusStart: 0.036,
        radiusEnd: 0.03,
        tubularSegs: 5,
        radialSegs: 6,
        outwardNormals: true,
      },
    );
    arm.add(createToonPart(sleeveGeo, navyMat, { outlineColor: pal.outline }));
    arm.add(
      createToonPart(makeBlob(0.048, 0.048, 0.048, 7, 6), cyanMat, {
        position: [sign * 0.095, -0.168, 0.028],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };
  const armL = makeShellArm(0.118, 'arm_L', 1);
  const armR = makeShellArm(-0.118, 'arm_R', -1);

  // Cabeça gelo claro facetada + orelhas-barbatana cianas + barbatana dorsal azul média no topo
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.63, 0.015);

  const headSculpt = {
    cheekFullness: 0.14,
    snoutPull: 0.06,
    jawTaper: 0.14,
    browRidge: 0.05,
    crownLift: 0.06,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('conchelo_sheet', 0.195, 0.18, 0.19, headSculpt, 10, 7),
      iceMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'shell_chime',
    rx: 0.195,
    ry: 0.18,
    rz: 0.19,
    sculptOpts: headSculpt,
    offsetY: -0.01,
    offsetZ: 0.009,
    pad: 1.055,
  });

  const earFinGeo = makeSculptedLeaf('conchelo_earfin_sheet_v1', {
    length: 0.175,
    width: 0.072,
    thickness: 0.018,
    arch: 0.01,
    widthSegs: 4,
    lengthSegs: 4,
  });
  const earL = createToonPart(earFinGeo, cyanMat, {
    name: 'ear_L',
    position: [0.165, 0.015, 0],
    rotation: [0, 0, -1.06],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(earFinGeo, cyanMat, {
    name: 'ear_R',
    position: [-0.165, 0.015, 0],
    rotation: [0, 0, 1.06],
    scale: [-1, 1, 1],
    outlineColor: pal.outline,
  });

  // Barbatana dorsal fina e alta no topo da cabeça com leve inclinação para trás
  const dorsalFinGeo = makeSculptedLeaf('conchelo_dorsal_sheet_v1', {
    length: 0.245,
    width: 0.078,
    thickness: 0.022,
    arch: 0.042,
    widthSegs: 4,
    lengthSegs: 5,
  });
  const topDorsalFin = createToonPart(dorsalFinGeo, midBlueMat, {
    position: [0, 0.155, -0.005],
    rotation: [0, Math.PI / 2, 0],
    outlineColor: pal.outline,
  });
  headGroup.add(earL, earR, topDorsalFin);
  body.add(headGroup);

  const fxRing = createFxRing(pal.base);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.42, 0.34);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: backShellGroup,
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
