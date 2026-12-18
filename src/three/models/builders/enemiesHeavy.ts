import * as THREE from 'three';
import {
  makeSculptedLeaf,
  makeSculptedMitten,
  makeTaperedTube,
} from '../anatomyParts';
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

/** Inimigo Lajota (`enemy_armored`): golem monolítico chanfrado com gema oval ciano em moldura losango, cristais flutuantes e carapaça traseira em 2 níveis */
export function buildEnemyArmored({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isDefault = primaryColor.toLowerCase() === '#94a3b8';
  const stoneHex = isDefault ? '#7E8D9F' : primaryColor;
  const darkHex = isDefault ? '#334155' : accentColor;
  const crystalHex = isDefault ? '#1E293B' : accentColor;
  const gemHex = isDefault ? '#99F6E4' : '#67E8F9';
  const pal = buildPalette(stoneHex, darkHex, '#ccfbf1', gemHex);

  const stoneMat = toonMat(stoneHex, undefined, 0, true);
  const armorMat = toonMat(darkHex, undefined, 0, true);
  const crystalMat = toonMat(crystalHex, undefined, 0, true);
  const coreMat = toonMat(gemHex, '#22d3ee', 0.55);

  // 2 botas robustas chanfradas no solo (Y=0)
  const bootGeo = makeSculptedLathe(
    'lajota_boot_v6',
    [
      [0.01, 0.0],
      [0.105, 0.01],
      [0.092, 0.09],
      [0.082, 0.19],
      [0.01, 0.21],
    ],
    (x, y, z) => [x * 0.96, y, z * 1.18 + (y < 0.05 ? 0.02 : 0)],
    7,
  );
  const bootL = createToonPart(bootGeo, armorMat, {
    position: [0.145, 0, 0.01],
    outlineColor: pal.outline,
  });
  const bootR = createToonPart(bootGeo, armorMat, {
    position: [-0.145, 0, 0.01],
    outlineColor: pal.outline,
  });
  body.add(bootL, bootR);
  legs.push(bootL, bootR);

  // Tronco monolítico hexagonal em ardósia
  const torsoGeo = makeSculptedLathe(
    'lajota_torso_v6',
    [
      [0.01, 0.0],
      [0.24, 0.03],
      [0.31, 0.22],
      [0.265, 0.39],
      [0.16, 0.46],
      [0.01, 0.48],
    ],
    (x, y, z) => [x * 1.1, y, z * 0.86],
    8,
  );
  body.add(
    createToonPart(torsoGeo, stoneMat, {
      name: 'Torso',
      position: [0, 0.16, 0],
      outlineColor: pal.outline,
    }),
  );

  // Moldura losango escura + grande gema oval ciano no peito
  const bezelGeo = new THREE.OctahedronGeometry(0.145, 0);
  bezelGeo.scale(0.92, 1.18, 0.34);
  body.add(
    createToonPart(bezelGeo, crystalMat, {
      position: [0, 0.39, 0.235],
      outlineColor: pal.outline,
    }),
  );

  const coreGem = createToonPart(makeBlob(0.088, 0.105, 0.048, 9, 7), coreMat, {
    name: 'CrestGroup',
    position: [0, 0.39, 0.265],
    outlineColor: pal.outline,
  });
  body.add(coreGem);

  // Carapaça traseira em 2 níveis (vista lateral e traseira da folha)
  const backTopGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.16, 6);
  backTopGeo.scale(1.12, 1, 0.42);
  body.add(
    createToonPart(backTopGeo, armorMat, {
      position: [0, 0.45, -0.215],
      rotation: [0.12, 0, 0],
      outlineColor: pal.outline,
    }),
  );
  const backLowGeo = new THREE.CylinderGeometry(0.22, 0.17, 0.16, 6);
  backLowGeo.scale(1.1, 1, 0.4);
  body.add(
    createToonPart(backLowGeo, armorMat, {
      position: [0, 0.28, -0.215],
      rotation: [-0.08, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  // 2 cristais de diamante escuros flutuando acima dos ombros inclinados ~42°
  const shardGeo = new THREE.OctahedronGeometry(0.085, 0);
  shardGeo.scale(0.75, 1.38, 0.65);
  for (const sign of [-1, 1]) {
    body.add(
      createToonPart(shardGeo, crystalMat, {
        position: [sign * 0.34, 0.56, 0.0],
        rotation: [0, 0, -sign * 0.72],
        outlineColor: pal.outline,
      }),
    );
  }

  // Cabeça abobadada integrada aos ombros com rosto rebaixado
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.68, 0.01);

  const headSculpt = {
    cheekFullness: 0.1,
    snoutPull: 0.04,
    jawTaper: 0.14,
    browRidge: 0.16,
    crownLift: 0.16,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('lajota_v6', 0.225, 0.195, 0.2, headSculpt, 10, 7),
      stoneMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'enemy_armored',
    rx: 0.225,
    ry: 0.195,
    rz: 0.2,
    sculptOpts: headSculpt,
    phiSpan: 1.5,
    thetaStart: Math.PI * 0.24,
    thetaLength: Math.PI * 0.56,
    offsetY: -0.01,
  });
  body.add(headGroup);

  // Braços curtos com punhos esféricos de pedra (sem ombreiras caídas)
  const buildArm = (x: number, sideName: 'arm_L' | 'arm_R') => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.42, 0.02);
    arm.add(
      createToonPart(makeBlob(0.072, 0.072, 0.072, 7, 6), stoneMat, {
        position: [0, -0.05, 0.01],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };
  const armL = buildArm(0.32, 'arm_L');
  const armR = buildArm(-0.32, 'arm_R');

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.44, 0.4);
  body.add(spawnPoint);

  return {
    mesh: body,
    head: headGroup,
    bulbOrBack: coreGem,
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

/** Chefe Bordão (`enemy_boss`): armadura titânica afunilada com chifres acústicos e núcleo vermelho */
export function buildEnemyBoss({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#fecdd3', '#e11d48');
  const bossMat = toonMat(pal.base);
  const trimMat = toonMat(pal.shadow);
  const coreMat = toonMat(pal.glow, '#f43f5e', 0.95);

  // Pilares blindados apoiados no chão (Y=0)
  const legGeo = makeSculptedLathe(
    'boss_leg_v4',
    [
      [0.01, 0.0],
      [0.135, 0.01],
      [0.12, 0.12],
      [0.105, 0.24],
      [0.01, 0.27],
    ],
    (x, y, z) => [x, y, z * 1.18 + (y < 0.07 ? 0.03 : 0)],
    8,
  );
  const legL = createToonPart(legGeo, trimMat, {
    position: [0.19, 0, 0],
    outlineColor: pal.outline,
  });
  const legR = createToonPart(legGeo, trimMat, {
    position: [-0.19, 0, 0],
    outlineColor: pal.outline,
  });
  body.add(legL, legR);
  legs.push(legL, legR);

  // Tronco titânico com cinto de guerra
  const torsoGeo = makeSculptedLathe(
    'boss_torso_v4',
    [
      [0.01, 0.0],
      [0.24, 0.04],
      [0.36, 0.25],
      [0.32, 0.5],
      [0.22, 0.66],
      [0.01, 0.7],
    ],
    (x, y, z) => [x * 1.14, y, z * 0.92],
    10,
  );
  body.add(
    createToonPart(torsoGeo, bossMat, {
      name: 'Torso',
      position: [0, 0.2, 0],
      outlineColor: pal.outline,
    }),
  );

  const beltGeo = makeLatheBody(
    'boss_belt_v4',
    [
      [0.24, 0.0],
      [0.34, 0.03],
      [0.34, 0.1],
      [0.24, 0.13],
    ],
    10,
  );
  body.add(
    createToonPart(beltGeo, trimMat, {
      position: [0, 0.28, 0],
      outlineColor: pal.outline,
    }),
  );

  const coreGem = createToonPart(makeBlob(0.115, 0.115, 0.08, 9, 7), coreMat, {
    name: 'CrestGroup',
    position: [0, 0.58, 0.3],
    outlineColor: pal.outline,
  });
  body.add(coreGem);

  // Cabeça com chifres acústicos curvos
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.96, 0.04);

  const headSculpt = {
    cheekFullness: 0.16,
    snoutPull: 0.2,
    jawTaper: 0.1,
    browRidge: 0.24,
    crownLift: 0.16,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('boss', 0.25, 0.23, 0.24, headSculpt, 12, 9),
      bossMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'enemy_boss',
    rx: 0.25,
    ry: 0.23,
    rz: 0.24,
    sculptOpts: headSculpt,
  });

  const hornGeo = makeTaperedTube(
    'boss_horn_v4',
    [
      [0, 0, 0],
      [0.14, 0.12, 0.04],
      [0.2, 0.3, -0.02],
    ],
    { radiusStart: 0.068, radiusEnd: 0.022, midBoost: 0.012, tubularSegs: 7, radialSegs: 6 },
  );
  const earL = createToonPart(hornGeo, trimMat, {
    name: 'ear_L',
    position: [0.16, 0.12, 0],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(hornGeo, trimMat, {
    name: 'ear_R',
    position: [-0.16, 0.12, 0],
    scale: [-1, 1, 1],
    outlineColor: pal.outline,
  });
  headGroup.add(earL, earR);
  body.add(headGroup);

  // Braços pesados do chefe
  const buildBossArm = (x: number, sideName: 'arm_L' | 'arm_R', sign: number) => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.72, 0.02);

    const armGeo = makeTaperedTube(
      `boss_arm_${sign > 0 ? 'L' : 'R'}`,
      [
        [0, 0, 0],
        [sign * 0.1, -0.14, 0.05],
        [sign * 0.12, -0.26, 0.14],
      ],
      { radiusStart: 0.088, radiusEnd: 0.062, midBoost: 0.014, tubularSegs: 6, radialSegs: 6 },
    );
    arm.add(createToonPart(armGeo, bossMat, { outlineColor: pal.outline }));

    const fistGeo = makeSculptedMitten('boss_fist', 0.088, 0.14, 0.085, sign);
    arm.add(
      createToonPart(fistGeo, trimMat, {
        position: [sign * 0.12, -0.28, 0.16],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };
  const armL = buildBossArm(0.34, 'arm_L', 1);
  const armR = buildBossArm(-0.34, 'arm_R', -1);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.56, 0.52);
  body.add(spawnPoint);

  return {
    mesh: body,
    head: headGroup,
    bulbOrBack: coreGem,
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
