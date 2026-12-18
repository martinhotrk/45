import * as THREE from 'three';
import { makeSculptedLeaf, makeTaperedTube } from '../anatomyParts';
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

function buildV2Palette(
  primary: string,
  accent: string,
): {
  pal: CreaturePalette;
  flameRed: string;
  wood: string;
  boot: string;
  isIncap: boolean;
} {
  const isIncap = primary.toLowerCase() === '#64748b';
  return {
    pal: {
      base: isIncap ? primary : '#D45D18',
      shadow: isIncap ? accent : '#1E243D',
      highlight: isIncap ? '#cbd5e1' : '#7B8C8A',
      glow: isIncap ? '#94a3b8' : '#F3DE7A',
      outline: '#181426',
    },
    flameRed: isIncap ? '#475569' : '#C9361F',
    wood: isIncap ? '#475569' : '#5C3A21',
    boot: isIncap ? '#334155' : '#461E19',
    isIncap,
  };
}

/** Lamparim Skin V2 (`formLevel >= 2`): fiel às 4 vistas ortográficas (chapéu ondulado + chama, ombreiras 2 camadas, túnica c/ pala frontal em V e onda de brasa, cajado gancho com lanterna) */
export function buildEmberLanternV2({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const { pal, flameRed, wood, boot, isIncap } = buildV2Palette(
    primaryColor,
    accentColor,
  );

  const robeMat = toonMat(pal.base, undefined, 0, true);
  const nightMat = toonMat(pal.shadow, undefined, 0, true);
  const faceMat = toonMat(pal.highlight, undefined, 0, true);
  const flameMat = toonMat(
    pal.glow,
    isIncap ? undefined : '#f59e0b',
    isIncap ? 0 : 0.42,
    true,
  );
  const flameRedMat = toonMat(flameRed, undefined, 0, true);
  const woodMat = toonMat(wood, undefined, 0, true);
  const bootMat = toonMat(boot, undefined, 0, true);

  // 1. Botas arredondadas marrom escuro em Y = 0
  const bootGeo = makeSculptedLathe(
    'lantern_v2_boot',
    [
      [0.01, 0.0],
      [0.068, 0.008],
      [0.062, 0.046],
      [0.046, 0.072],
      [0.01, 0.078],
    ],
    (x, y, z) => [x * 0.92, y, z * 1.28 + 0.02],
    8,
  );
  const bootL = createToonPart(bootGeo, bootMat, {
    name: 'Boot_L',
    position: [0.092, 0, 0.018],
    rotation: [0, 0.14, 0],
    outlineColor: pal.outline,
  });
  const bootR = createToonPart(bootGeo, bootMat, {
    name: 'Boot_R',
    position: [-0.092, 0, 0.018],
    rotation: [0, -0.14, 0],
    outlineColor: pal.outline,
  });
  body.add(bootL, bootR);
  legs.push(bootL, bootR);

  // 2. Túnica e manto em sino laranja queimado (volume traseiro mais amplo para capa)
  const robeGeo = makeSculptedLathe(
    'lantern_v2_robe',
    [
      [0.01, 0.0],
      [0.245, 0.018],
      [0.215, 0.13],
      [0.165, 0.25],
      [0.145, 0.345],
      [0.112, 0.385],
      [0.01, 0.39],
    ],
    (x, y, z) => [x * 1.04, y, z < 0 ? z * 1.14 : z * 0.92],
    14,
  );
  const robeMesh = createToonPart(robeGeo, robeMat, {
    name: 'RobeBodyV2',
    position: [0, 0.06, 0],
    outlineColor: pal.outline,
  });
  body.add(robeMesh);

  // 3. Gola dobrada e faixa da cintura noite escura (sem lanterna no peito)
  const collarGeo = makeSculptedLathe(
    'lantern_v2_collar',
    [
      [0.105, -0.016],
      [0.138, -0.008],
      [0.134, 0.018],
      [0.098, 0.022],
    ],
    (x, y, z) => [x * 1.02, y, z * 0.96],
    12,
  );
  body.add(
    createToonPart(collarGeo, nightMat, {
      name: 'CollarV2',
      position: [0, 0.44, 0],
      outlineColor: pal.outline,
    }),
  );

  const sashGeo = makeSculptedLathe(
    'lantern_v2_sash',
    [
      [0.148, -0.024],
      [0.166, -0.016],
      [0.166, 0.018],
      [0.148, 0.024],
    ],
    (x, y, z) => [x * 1.04, y, z < 0 ? z * 1.08 : z * 0.94],
    14,
  );
  body.add(
    createToonPart(sashGeo, nightMat, {
      name: 'WaistSashV2',
      position: [0, 0.34, 0],
      outlineColor: pal.outline,
    }),
  );

  // 4. Pala frontal apontada em V com borda vermelho brasa + barra em onda de chama nos flancos e costas
  const robeTrimGroup = new THREE.Group();
  robeTrimGroup.name = 'RobeSplitTrimV2';

  const frontTabShape = new THREE.Shape();
  frontTabShape.moveTo(0, -0.255);
  frontTabShape.lineTo(0.088, -0.155);
  frontTabShape.lineTo(0.056, 0.01);
  frontTabShape.lineTo(-0.056, 0.01);
  frontTabShape.lineTo(-0.088, -0.155);
  frontTabShape.closePath();

  const frontTabGeo = new THREE.ExtrudeGeometry(frontTabShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelSize: 0.005,
    bevelThickness: 0.005,
    bevelSegments: 2,
  });
  robeTrimGroup.add(
    createToonPart(frontTabGeo, flameRedMat, {
      position: [0, 0.33, 0.148],
      rotation: [-0.28, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  const innerTabShape = new THREE.Shape();
  innerTabShape.moveTo(0, -0.228);
  innerTabShape.lineTo(0.064, -0.152);
  innerTabShape.lineTo(0.038, 0.006);
  innerTabShape.lineTo(-0.038, 0.006);
  innerTabShape.lineTo(-0.064, -0.152);
  innerTabShape.closePath();

  const innerTabGeo = new THREE.ExtrudeGeometry(innerTabShape, {
    depth: 0.016,
    bevelEnabled: false,
  });
  robeTrimGroup.add(
    createToonPart(innerTabGeo, robeMat, {
      position: [0, 0.33, 0.162],
      rotation: [-0.28, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  // Barra inferior vermelha contornando o manto com línguas de brasa (laterais, frente e costas)
  const hemBandGeo = makeSculptedLathe(
    'lantern_v2_hem_band',
    [
      [0.236, 0.0],
      [0.256, 0.012],
      [0.242, 0.056],
      [0.214, 0.072],
    ],
    (x, y, z) => {
      const ang = Math.atan2(x, z);
      const isFrontCenter = Math.abs(ang) < 0.36;
      const wave =
        0.022 * Math.pow(Math.abs(Math.sin(ang * 3)), 1.6) +
        (Math.abs(ang) > 2.65 ? 0.048 * Math.cos((Math.abs(ang) - Math.PI) * 3.2) : 0);
      const scaleR = isFrontCenter ? 0.9 : 1.03;
      return [x * scaleR, y + (y > 0.03 ? wave : 0), z < 0 ? z * 1.15 : z * 0.94];
    },
    20,
  );
  robeTrimGroup.add(
    createToonPart(hemBandGeo, flameRedMat, {
      position: [0, 0.06, 0],
      outlineColor: pal.outline,
    }),
  );

  // Língua de chama vermelha central destacada na barra traseira e nas abas laterais
  const flameCrestGeo = makeSculptedLeaf('lantern_v2_hem_flame', {
    length: 0.105,
    width: 0.062,
    thickness: 0.026,
    arch: 0.008,
    widthSegs: 4,
    lengthSegs: 4,
  });
  robeTrimGroup.add(
    createToonPart(flameCrestGeo, flameRedMat, {
      position: [0, 0.115, -0.245],
      rotation: [0.22, 0, 0],
      outlineColor: pal.outline,
    }),
  );
  for (const sx of [-1, 1]) {
    robeTrimGroup.add(
      createToonPart(flameCrestGeo, flameRedMat, {
        position: [sx * 0.165, 0.112, 0.142],
        rotation: [-0.2, sx * 0.15, -sx * 0.32],
        scale: [0.85, 0.9, 0.85],
        outlineColor: pal.outline,
      }),
    );
  }
  body.add(robeTrimGroup);

  // 5. Ombreiras em duas camadas sobrepostas (#1E243D)
  const buildPauldron = (name: 'Pauldron_L' | 'Pauldron_R', sign: number) => {
    const pGroup = new THREE.Group();
    pGroup.name = name;
    pGroup.position.set(sign * 0.145, 0.425, -0.005);
    pGroup.rotation.z = -sign * 0.34;

    const lowerPlate = makeBlob(0.088, 0.042, 0.095, 7, 5);
    const upperPlate = makeBlob(0.072, 0.036, 0.08, 7, 5);
    pGroup.add(
      createToonPart(lowerPlate, nightMat, {
        position: [sign * 0.032, -0.014, 0],
        rotation: [0, 0, -sign * 0.14],
        outlineColor: pal.outline,
      }),
      createToonPart(upperPlate, nightMat, {
        position: [sign * 0.01, 0.018, 0],
        rotation: [0, 0, -sign * 0.06],
        outlineColor: pal.outline,
      }),
    );
    body.add(pGroup);
    return pGroup;
  };
  buildPauldron('Pauldron_L', 1);
  buildPauldron('Pauldron_R', -1);

  // 6. Braços com manga laranja queimado, punho noite escura e mão redonda amarelo chama
  const makeArmV2 = (name: 'arm_L' | 'arm_R', sign: number) => {
    const arm = new THREE.Group();
    arm.name = name;
    arm.position.set(sign * 0.145, 0.405, 0.01);

    const sleeveGeo = makeTaperedTube(
      `lantern_v2_sleeve_${sign > 0 ? 'L' : 'R'}`,
      [
        [0, 0, 0],
        [sign * 0.055, -0.06, 0.012],
        [sign * 0.095, -0.115, 0.025],
      ],
      {
        radiusStart: 0.042,
        radiusEnd: 0.048,
        tubularSegs: 5,
        radialSegs: 7,
        outwardNormals: true,
      },
    );
    arm.add(createToonPart(sleeveGeo, robeMat, { outlineColor: pal.outline }));

    const cuffGeo = makeLatheBody(
      `lantern_v2_cuff_${sign > 0 ? 'L' : 'R'}`,
      [
        [0.032, -0.018],
        [0.052, -0.014],
        [0.048, 0.016],
        [0.032, 0.02],
      ],
      8,
    );
    arm.add(
      createToonPart(cuffGeo, nightMat, {
        position: [sign * 0.096, -0.118, 0.026],
        rotation: [0.18, 0, sign * 0.56],
        outlineColor: pal.outline,
      }),
    );

    arm.add(
      createToonPart(makeBlob(0.042, 0.042, 0.042, 7, 6), flameMat, {
        position: [sign * 0.112, -0.145, 0.032],
        outlineColor: pal.outline,
      }),
    );

    body.add(arm);
    return arm;
  };
  const armL = makeArmV2('arm_L', 1);
  const armR = makeArmV2('arm_R', -1);

  // 7. Cajado em gancho de pastor apoiado no chão (Y = 0) na mão direita (-X) + Lanterna suspensa
  const staffGroup = new THREE.Group();
  staffGroup.name = 'StaffCrookV2';
  const staffGeo = makeTaperedTube(
    'lantern_v2_crook_staff',
    [
      [-0.115, -0.405, 0.038],
      [-0.116, -0.145, 0.036],
      [-0.125, 0.28, 0.034],
      [-0.135, 0.495, 0.034],
      [-0.175, 0.575, 0.034],
      [-0.238, 0.565, 0.034],
      [-0.268, 0.485, 0.034],
      [-0.258, 0.435, 0.034],
    ],
    {
      radiusStart: 0.017,
      radiusEnd: 0.019,
      tubularSegs: 16,
      radialSegs: 7,
      outwardNormals: true,
    },
  );
  staffGroup.add(createToonPart(staffGeo, woodMat, { outlineColor: pal.outline }));
  armR.add(staffGroup);

  const staffLantern = new THREE.Group();
  staffLantern.name = 'StaffLanternV2';
  staffLantern.position.set(-0.258, 0.345, 0.034);

  const hookRingGeo = new THREE.TorusGeometry(0.018, 0.005, 5, 10);
  staffLantern.add(
    createToonPart(hookRingGeo, flameRedMat, {
      position: [0, 0.088, 0],
      outlineColor: pal.outline,
    }),
  );

  const capGeo = makeLatheBody(
    'lantern_v2_hanging_cap',
    [
      [0.006, -0.012],
      [0.058, -0.008],
      [0.034, 0.022],
      [0.012, 0.044],
      [0.004, 0.054],
    ],
    8,
  );
  staffLantern.add(
    createToonPart(capGeo, flameRedMat, {
      position: [0, 0.048, 0],
      outlineColor: pal.outline,
    }),
  );

  const cupGeo = makeLatheBody(
    'lantern_v2_hanging_cup',
    [
      [0.006, -0.024],
      [0.032, -0.012],
      [0.052, 0.008],
      [0.006, 0.014],
    ],
    8,
  );
  staffLantern.add(
    createToonPart(cupGeo, flameRedMat, {
      position: [0, -0.068, 0],
      outlineColor: pal.outline,
    }),
  );

  const flameCoreGeo = makeSculptedLeaf('lantern_v2_hanging_flame', {
    length: 0.095,
    width: 0.054,
    thickness: 0.04,
    arch: 0.004,
    widthSegs: 4,
    lengthSegs: 4,
  });
  staffLantern.add(
    createToonPart(flameCoreGeo, flameMat, {
      position: [0, -0.046, 0],
      outlineColor: pal.outline,
    }),
  );

  const strutGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.108, 5);
  const strutAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  for (const ang of strutAngles) {
    staffLantern.add(
      createToonPart(strutGeo, flameRedMat, {
        position: [Math.cos(ang) * 0.042, -0.008, Math.sin(ang) * 0.042],
        outlineColor: pal.outline,
      }),
    );
  }
  armR.add(staffLantern);

  // 8. Cabeça cinza ardósia facetada + rosto desenhado + chapéu largo noite escura + chama gota no topo
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.615, 0.01);

  const headSculpt = {
    cheekFullness: 0.16,
    snoutPull: 0.06,
    jawTaper: 0.1,
    browRidge: 0.06,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('lantern_v2_head', 0.194, 0.168, 0.18, headSculpt, 8, 6),
      faceMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'ember_lantern',
    rx: 0.194,
    ry: 0.168,
    rz: 0.18,
    sculptOpts: headSculpt,
    offsetY: -0.012,
    offsetZ: 0.01,
    pad: 1.055,
  });

  const hatGeo = makeSculptedLathe(
    'lantern_v2_hat',
    [
      [0.01, 0.205],
      [0.072, 0.168],
      [0.145, 0.1],
      [0.245, 0.042],
      [0.342, 0.022],
      [0.33, -0.008],
      [0.165, -0.012],
      [0.01, -0.008],
    ],
    (x, y, z) => {
      const ang = Math.atan2(z, x);
      const r = Math.hypot(x, z);
      const brimRipple =
        r > 0.15
          ? 0.026 * Math.cos(ang * 2) - 0.012 * Math.cos(ang * 4) + (z > 0 ? 0.016 : 0)
          : 0;
      return [x * 1.04, y + brimRipple, z * 0.85];
    },
    14,
  );
  headGroup.add(
    createToonPart(hatGeo, nightMat, {
      name: 'HatV2',
      position: [0, 0.105, -0.012],
      outlineColor: pal.outline,
    }),
  );

  const hatFlameGeo = makeSculptedLeaf('lantern_v2_hat_flame', {
    length: 0.145,
    width: 0.07,
    thickness: 0.052,
    arch: 0.008,
    widthSegs: 5,
    lengthSegs: 5,
  });
  headGroup.add(
    createToonPart(hatFlameGeo, flameMat, {
      name: 'HatFlameFinialV2',
      position: [0, 0.298, -0.012],
      outlineColor: pal.outline,
    }),
  );
  body.add(headGroup);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.36, 0.34);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: staffLantern,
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
