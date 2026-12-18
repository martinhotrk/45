import * as THREE from 'three';
import {
  buildOrganicTailChain,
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

/** Inimigo Berranteiro (`enemy_berranteiro`): corpo roxo robusto com grande corneta dourada frontal e detalhes em madeira */
export function buildEnemyBerranteiro({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#6e52a3', '#e0a42c');
  const bodyMat = toonMat(pal.base);
  const darkPurpleMat = toonMat('#281d42');
  const woodMat = toonMat('#6b4428');
  const tanMat = toonMat('#a97c52');
  const goldMat = toonMat('#e0a42c', '#f59e0b', 0.45);
  const hornHollowMat = toonMat('#2b1810');

  // Botas de madeira firmes em Y = 0
  const bootGeo = makeSculptedLathe(
    'berranteiro_boot_v2',
    [
      [0.01, 0.0],
      [0.095, 0.01],
      [0.088, 0.11],
      [0.082, 0.2],
      [0.01, 0.22],
    ],
    (x, y, z) => [x, y, z * 1.2 + (y < 0.07 ? 0.025 : 0)],
    8,
  );
  const legL = createToonPart(bootGeo, woodMat, {
    name: 'leg_L',
    position: [0.14, 0, 0.02],
    outlineColor: pal.outline,
  });
  const legR = createToonPart(bootGeo, woodMat, {
    name: 'leg_R',
    position: [-0.14, 0, 0.02],
    outlineColor: pal.outline,
  });
  body.add(legL, legR);
  legs.push(legL, legR);

  // Torso compacto roxo profundo
  const torsoGeo = makeSculptedLathe(
    'berranteiro_torso_v2',
    [
      [0.01, 0.0],
      [0.22, 0.05],
      [0.31, 0.22],
      [0.32, 0.39],
      [0.24, 0.5],
      [0.01, 0.54],
    ],
    (x, y, z) => [x * 1.06, y, z * 0.96],
    10,
  );
  body.add(
    createToonPart(torsoGeo, bodyMat, {
      name: 'Torso',
      position: [0, 0.14, 0],
      outlineColor: pal.outline,
    }),
  );

  // Coleira / armadura de madeira ao redor dos ombros + placa frontal
  const collarGeo = new THREE.TorusGeometry(0.28, 0.052, 8, 16);
  const collar = createToonPart(collarGeo, woodMat, {
    name: 'WoodCollar',
    position: [0, 0.53, 0.02],
    rotation: [Math.PI / 2 - 0.16, 0, 0],
    outlineColor: pal.outline,
  });
  body.add(collar);

  const bibGeo = makeBlob(0.22, 0.14, 0.12, 8, 6);
  body.add(
    createToonPart(bibGeo, woodMat, {
      name: 'ChestHarness',
      position: [0, 0.41, 0.22],
      outlineColor: pal.outline,
    }),
  );

  // Cristas dorsais em madeira esculpida nas costas
  const dorsalSpine = new THREE.Group();
  dorsalSpine.name = 'BackSpine';
  const spinePlateGeo = makeBlob(0.055, 0.12, 0.08, 7, 5);
  for (let i = 0; i < 3; i++) {
    dorsalSpine.add(
      createToonPart(spinePlateGeo, woodMat, {
        position: [0, 0.26 + i * 0.11, -0.27 - (i === 1 ? 0.03 : 0)],
        rotation: [-0.35 + i * 0.18, 0, 0],
        outlineColor: pal.outline,
      }),
    );
  }
  body.add(dorsalSpine);

  // Órgão acústico / Berrante frontal dourado articulado para vibrar no pulso
  const hornGroup = new THREE.Group();
  hornGroup.name = 'ChestHorn';
  hornGroup.position.set(0, 0.49, 0.21);

  const hornRing = createToonPart(
    new THREE.TorusGeometry(0.145, 0.036, 7, 14),
    woodMat,
    { position: [0, 0, 0.02], outlineColor: pal.outline },
  );
  const hornBellGeo = makeSculptedLathe(
    'berranteiro_bell_v2',
    [
      [0.05, 0.0],
      [0.095, 0.09],
      [0.185, 0.2],
      [0.21, 0.24],
      [0.185, 0.24],
      [0.05, 0.1],
    ],
    (x, y, z) => [x, y, z],
    12,
  );
  const hornBell = createToonPart(hornBellGeo, goldMat, {
    position: [0, 0, 0.02],
    rotation: [Math.PI / 2, 0, 0],
    outlineColor: pal.outline,
  });
  const hornMouth = createToonPart(makeBlob(0.11, 0.11, 0.04, 8, 6), hornHollowMat, {
    position: [0, 0, 0.19],
    outline: false,
  });
  hornGroup.add(hornRing, hornBell, hornMouth);
  body.add(hornGroup);

  // Cabeça integrada com crista de madeira entre pequenas orelhas
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.72, 0.02);
  const headSculpt = {
    cheekFullness: 0.18,
    snoutPull: 0.08,
    jawTaper: 0.12,
    browRidge: 0.2,
    crownLift: 0.14,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('berranteiro_head_v2', 0.25, 0.22, 0.23, headSculpt, 12, 9),
      bodyMat,
      { outlineColor: pal.outline },
    ),
  );
  headGroup.add(
    createToonPart(makeBlob(0.068, 0.055, 0.14, 7, 5), woodMat, {
      name: 'ForeheadCrest',
      position: [0, 0.19, 0.02],
      outlineColor: pal.outline,
    }),
  );

  const earGeo = makeSculptedLathe(
    'berranteiro_ear_v2',
    [
      [0.01, 0.0],
      [0.055, 0.02],
      [0.032, 0.09],
      [0.008, 0.13],
    ],
    (x, y, z) => [x, y, z * 0.75],
    7,
  );
  const earL = createToonPart(earGeo, bodyMat, {
    name: 'ear_L',
    position: [0.16, 0.16, -0.02],
    rotation: [-0.15, 0, -0.35],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(earGeo, bodyMat, {
    name: 'ear_R',
    position: [-0.16, 0.16, -0.02],
    rotation: [-0.15, 0, 0.35],
    outlineColor: pal.outline,
  });
  headGroup.add(earL, earR);

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'enemy_berranteiro',
    rx: 0.25,
    ry: 0.22,
    rz: 0.23,
    sculptOpts: headSculpt,
    phiSpan: 1.35,
    thetaStart: Math.PI * 0.24,
    thetaLength: Math.PI * 0.36,
    offsetY: 0.025,
  });
  body.add(headGroup);

  // Braços pesados com pulseiras duplas douradas e mãos marrons
  const buildArm = (x: number, name: 'arm_L' | 'arm_R', sign: number) => {
    const arm = new THREE.Group();
    arm.name = name;
    arm.position.set(x, 0.5, 0.02);
    const armTube = makeTaperedTube(
      `berranteiro_arm_${sign > 0 ? 'L' : 'R'}`,
      [
        [0, 0, 0],
        [sign * 0.07, -0.1, 0.03],
        [sign * 0.09, -0.22, 0.06],
      ],
      { radiusStart: 0.068, radiusEnd: 0.058, tubularSegs: 6, radialSegs: 6 },
    );
    arm.add(createToonPart(armTube, darkPurpleMat, { outlineColor: pal.outline }));
    arm.add(
      createToonPart(
        new THREE.CylinderGeometry(0.072, 0.076, 0.1, 10),
        woodMat,
        { position: [sign * 0.085, -0.18, 0.05], outlineColor: pal.outline },
      ),
    );
    arm.add(
      createToonPart(new THREE.TorusGeometry(0.074, 0.018, 6, 12), goldMat, {
        position: [sign * 0.085, -0.14, 0.05],
        rotation: [Math.PI / 2, 0, 0],
        outlineColor: pal.outline,
      }),
    );
    arm.add(
      createToonPart(
        makeSculptedMitten(`berranteiro_hand_${sign}`, 0.065, 0.1, 0.06, sign),
        tanMat,
        { position: [sign * 0.09, -0.25, 0.07], outlineColor: pal.outline },
      ),
    );
    body.add(arm);
    return arm;
  };
  const armL = buildArm(0.32, 'arm_L', 1);
  const armR = buildArm(-0.32, 'arm_R', -1);

  const fxRing = createFxRing('#d9a441');
  body.add(fxRing);
  spawnPoint.position.set(0, 0.49, 0.45);
  body.add(spawnPoint);

  return {
    mesh: body,
    head: headGroup,
    bulbOrBack: hornGroup,
    weaponArm: hornGroup,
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

/** Inimigo Escudeco (`enemy_escudeco`): golem blindado de ardósia com grande escudo frontal fissurado e casco hexagonal dorsal */
export function buildEnemyEscudeco({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#9aa5b4', '#f5b935');
  const slateMat = toonMat('#55606e');
  const stoneMat = toonMat('#7a8694');
  const creamMat = toonMat('#e5dcc5');
  const crackGlowMat = toonMat('#f5b935', '#f59e0b', 0.95);

  // Botas blindadas plantadas em Y = 0 + coxas creme
  const bootGeo = makeSculptedLathe(
    'escudeco_boot_v2',
    [
      [0.01, 0.0],
      [0.105, 0.01],
      [0.095, 0.1],
      [0.085, 0.17],
      [0.01, 0.19],
    ],
    (x, y, z) => [x, y, z * 1.2 + (y < 0.06 ? 0.025 : 0)],
    8,
  );
  const thighGeo = makeBlob(0.085, 0.09, 0.085, 7, 5);
  const buildLeg = (x: number, name: 'leg_L' | 'leg_R') => {
    const leg = new THREE.Group();
    leg.name = name;
    leg.position.set(x, 0, 0.02);
    leg.add(createToonPart(bootGeo, slateMat, { outlineColor: pal.outline }));
    leg.add(
      createToonPart(thighGeo, creamMat, {
        position: [0, 0.21, -0.01],
        outlineColor: pal.outline,
      }),
    );
    body.add(leg);
    legs.push(leg);
    return leg;
  };
  buildLeg(0.16, 'leg_L');
  buildLeg(-0.16, 'leg_R');

  // Torso creme robusto
  body.add(
    createToonPart(makeBlob(0.28, 0.3, 0.24, 10, 7), creamMat, {
      name: 'Torso',
      position: [0, 0.42, 0],
      outlineColor: pal.outline,
    }),
  );

  // Casco hexagonal dorsal de tartaruga com fendas sutis
  const shellGeo = new THREE.CylinderGeometry(0.29, 0.31, 0.14, 6);
  const backShell = createToonPart(shellGeo, slateMat, {
    name: 'BackShell',
    position: [0, 0.46, -0.22],
    rotation: [Math.PI / 2, 0, 0],
    outlineColor: pal.outline,
  });
  body.add(backShell);

  // Escudo frontal em forma de pipa facetada com fendas douradas energizadas
  const shieldGroup = new THREE.Group();
  shieldGroup.name = 'FrontalShieldGroup';
  shieldGroup.position.set(0, 0.43, 0.26);

  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, 0.23);
  shieldShape.lineTo(0.26, 0.29);
  shieldShape.lineTo(0.24, -0.08);
  shieldShape.lineTo(0.0, -0.29);
  shieldShape.lineTo(-0.24, -0.08);
  shieldShape.lineTo(-0.26, 0.29);
  shieldShape.closePath();

  const shieldGeo = new THREE.ExtrudeGeometry(shieldShape, {
    steps: 1,
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  shieldGeo.center();
  const frontalShield = createToonPart(shieldGeo, stoneMat, {
    name: 'FrontalShield',
    outlineColor: pal.outline,
  });
  shieldGroup.add(frontalShield);

  // Fendas douradas em Y no escudo frontal (reagem proporcionalmente à reserva do escudo)
  const crackGroup = new THREE.Group();
  crackGroup.name = 'ShieldCrack';
  crackGroup.position.set(0, 0, 0.056);
  const crackStem = createToonPart(
    new THREE.BoxGeometry(0.032, 0.34, 0.02),
    crackGlowMat,
    { position: [0, -0.04, 0], outline: false },
  );
  const crackBranchL = createToonPart(
    new THREE.BoxGeometry(0.024, 0.16, 0.02),
    crackGlowMat,
    { position: [0.06, 0.11, 0], rotation: [0, 0, -0.58], outline: false },
  );
  const crackBranchR = createToonPart(
    new THREE.BoxGeometry(0.024, 0.16, 0.02),
    crackGlowMat,
    { position: [-0.06, 0.06, 0], rotation: [0, 0, 0.62], outline: false },
  );
  crackGroup.add(crackStem, crackBranchL, crackBranchR);
  shieldGroup.add(crackGroup);
  body.add(shieldGroup);

  // Cabeça com elmo cônico pesado e queixo creme
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.77, 0.03);
  const headSculpt = {
    cheekFullness: 0.22,
    snoutPull: 0.12,
    jawTaper: 0.08,
    browRidge: 0.24,
    crownLift: 0.28,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('escudeco_head_v2', 0.23, 0.22, 0.21, headSculpt, 10, 8),
      creamMat,
      { outlineColor: pal.outline },
    ),
  );
  // Capacete cônico em ardósia cobrindo topo e nuca
  const helmetGeo = makeSculptedLathe(
    'escudeco_helmet_v2',
    [
      [0.01, -0.06],
      [0.26, -0.02],
      [0.25, 0.1],
      [0.16, 0.24],
      [0.01, 0.3],
    ],
    (x, y, z) => [x * 1.02, y, z > 0.08 ? z * 0.42 - 0.03 : z * 1.12 - 0.02],
    8,
  );
  headGroup.add(
    createToonPart(helmetGeo, slateMat, {
      name: 'StoneHelmet',
      position: [0, 0.04, -0.01],
      outlineColor: pal.outline,
    }),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'enemy_escudeco',
    rx: 0.23,
    ry: 0.22,
    rz: 0.21,
    sculptOpts: headSculpt,
    phiSpan: 1.38,
    thetaStart: Math.PI * 0.32,
    thetaLength: Math.PI * 0.45,
    offsetY: -0.02,
  });
  body.add(headGroup);

  // Braços com ombreiras e manoplas de pedra facetada
  const buildArm = (x: number, name: 'arm_L' | 'arm_R', sign: number) => {
    const arm = new THREE.Group();
    arm.name = name;
    arm.position.set(x, 0.56, 0.02);
    arm.add(
      createToonPart(makeBlob(0.11, 0.1, 0.1, 7, 5), slateMat, {
        position: [sign * 0.03, 0.04, 0],
        outlineColor: pal.outline,
      }),
    );
    const upperArm = makeTaperedTube(
      `escudeco_upper_${sign}`,
      [
        [0, 0, 0],
        [sign * 0.06, -0.1, 0.03],
      ],
      { radiusStart: 0.065, radiusEnd: 0.06, tubularSegs: 4, radialSegs: 6 },
    );
    arm.add(createToonPart(upperArm, creamMat, { outlineColor: pal.outline }));
    arm.add(
      createToonPart(makeBlob(0.095, 0.14, 0.095, 7, 5), stoneMat, {
        position: [sign * 0.08, -0.22, 0.06],
        outlineColor: pal.outline,
      }),
    );
    arm.add(
      createToonPart(
        makeSculptedMitten(`escudeco_fist_${sign}`, 0.065, 0.09, 0.065, sign),
        creamMat,
        { position: [sign * 0.08, -0.32, 0.07], outlineColor: pal.outline },
      ),
    );
    body.add(arm);
    return arm;
  };
  const armL = buildArm(0.34, 'arm_L', 1);
  const armR = buildArm(-0.34, 'arm_R', -1);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.45, 0.45);
  body.add(spawnPoint);

  return {
    mesh: body,
    head: headGroup,
    bulbOrBack: backShell,
    accessory: crackGroup,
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

/** Inimigo Desatador (`enemy_desatador`): criatura ágil verde-acinzentada com placas lavanda, nós nos membros e cauda de 3 cordas */
export function buildEnemyDesatador({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#e6dfd1', '#c084fc');
  const sageMat = toonMat('#6b7d72');
  const lavenderMat = toonMat('#9f95c4');
  const creamMat = toonMat('#e6dfd1');
  const ropeMat = toonMat('#c2b28f');

  // Pernas digitígradas com nós de corda nos joelhos e 2 garras creme em Y = 0
  const buildLeg = (x: number, name: 'leg_L' | 'leg_R', sign: number) => {
    const leg = new THREE.Group();
    leg.name = name;
    leg.position.set(x, 0, 0);
    const tube = makeTaperedTube(
      `desatador_leg_${sign}`,
      [
        [0, 0.28, -0.02],
        [0, 0.16, 0.05],
        [0, 0.04, -0.01],
      ],
      { radiusStart: 0.062, radiusEnd: 0.042, tubularSegs: 4, radialSegs: 5 },
    );
    leg.add(createToonPart(tube, sageMat, { outlineColor: pal.outline }));
    // Corda amarrada no joelho
    leg.add(
      createToonPart(new THREE.TorusGeometry(0.052, 0.016, 5, 8), ropeMat, {
        position: [0, 0.16, 0.04],
        rotation: [Math.PI / 2, 0, 0],
        outlineColor: pal.outline,
      }),
    );
    // Pontas soltas de corda no joelho
    leg.add(
      createToonPart(makeBlob(0.018, 0.055, 0.018, 4, 3), ropeMat, {
        position: [sign * 0.06, 0.13, 0.04],
        rotation: [0, 0, sign * 0.7],
        outlineColor: pal.outline,
      }),
    );
    // Pé creme com 2 garras
    leg.add(
      createToonPart(makeBlob(0.052, 0.032, 0.075, 5, 4), creamMat, {
        position: [0, 0.032, 0.03],
        outlineColor: pal.outline,
      }),
    );
    body.add(leg);
    legs.push(leg);
    return leg;
  };
  buildLeg(0.12, 'leg_L', 1);
  buildLeg(-0.12, 'leg_R', -1);

  // Torso ágil + placa peitoral lavanda/creme + abdômen creme
  const torsoGeo = makeSculptedLathe(
    'desatador_torso_v2',
    [
      [0.01, 0.0],
      [0.13, 0.05],
      [0.15, 0.18],
      [0.2, 0.34],
      [0.14, 0.42],
      [0.01, 0.44],
    ],
    (x, y, z) => [x * 1.05, y, z * 0.86],
    7,
  );
  body.add(
    createToonPart(torsoGeo, sageMat, {
      name: 'Torso',
      position: [0, 0.22, 0],
      outlineColor: pal.outline,
    }),
  );
  body.add(
    createToonPart(makeBlob(0.15, 0.13, 0.1, 6, 4), lavenderMat, {
      name: 'ChestArmor',
      position: [0, 0.49, 0.08],
      outlineColor: pal.outline,
    }),
  );
  body.add(
    createToonPart(makeBlob(0.11, 0.1, 0.08, 6, 4), creamMat, {
      name: 'BellyPatch',
      position: [0, 0.32, 0.09],
      outlineColor: pal.outline,
    }),
  );

  // Cabeça poligonal arredondada com máscara creme, orelhas integradas
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.74, 0.03);
  const headSculpt = {
    cheekFullness: 0.22,
    snoutPull: 0.18,
    jawTaper: 0.2,
    browRidge: 0.1,
    crownLift: 0.14,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('desatador_head_v2', 0.21, 0.19, 0.19, headSculpt, 8, 6),
      sageMat,
      { outlineColor: pal.outline },
    ),
  );
  headGroup.add(
    createToonPart(makeBlob(0.16, 0.12, 0.13, 6, 4), creamMat, {
      name: 'FaceMask',
      position: [0, -0.02, 0.07],
      outlineColor: pal.outline,
    }),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'enemy_desatador',
    rx: 0.21,
    ry: 0.19,
    rz: 0.19,
    sculptOpts: headSculpt,
    phiSpan: 1.48,
    thetaStart: Math.PI * 0.27,
    thetaLength: Math.PI * 0.5,
  });
  body.add(headGroup);

  // Braços com nós de corda no ombro & cotovelo + braçadeiras lavanda
  const buildArm = (x: number, name: 'arm_L' | 'arm_R', sign: number) => {
    const arm = new THREE.Group();
    arm.name = name;
    arm.position.set(x, 0.57, 0.01);
    const armTube = makeTaperedTube(
      `desatador_arm_${sign}`,
      [
        [0, 0, 0],
        [sign * 0.07, -0.11, 0.03],
        [sign * 0.11, -0.22, 0.07],
      ],
      { radiusStart: 0.05, radiusEnd: 0.042, tubularSegs: 4, radialSegs: 5 },
    );
    arm.add(createToonPart(armTube, sageMat, { outlineColor: pal.outline }));
    // Laços de corda no ombro e antebraço
    arm.add(
      createToonPart(new THREE.TorusGeometry(0.056, 0.015, 5, 8), ropeMat, {
        position: [sign * 0.01, -0.02, 0],
        rotation: [0.4, 0, sign * 0.6],
        outlineColor: pal.outline,
      }),
    );
    arm.add(
      createToonPart(new THREE.TorusGeometry(0.048, 0.015, 5, 8), ropeMat, {
        position: [sign * 0.075, -0.12, 0.035],
        rotation: [Math.PI / 2, 0, 0],
        outlineColor: pal.outline,
      }),
    );
    arm.add(
      createToonPart(makeBlob(0.05, 0.075, 0.05, 5, 4), lavenderMat, {
        position: [sign * 0.1, -0.19, 0.06],
        outlineColor: pal.outline,
      }),
    );
    arm.add(
      createToonPart(
        makeSculptedMitten(`desatador_hand_${sign}`, 0.044, 0.072, 0.042, sign),
        creamMat,
        { position: [sign * 0.11, -0.27, 0.08], outlineColor: pal.outline },
      ),
    );
    body.add(arm);
    return arm;
  };
  const armL = buildArm(0.21, 'arm_L', 1);
  const armR = buildArm(-0.21, 'arm_R', -1);

  // Cauda de 3 cordas trançadas splayed atrás
  const tailSegments = buildOrganicTailChain(
    'desatador_tail',
    body,
    3,
    [0, 0.25, -0.13],
    [0, -0.04, -0.09],
    0.028,
    ropeMat,
    pal.outline,
    creamMat,
  );
  const ropeTailGroup = new THREE.Group();
  ropeTailGroup.name = 'RopeTailCluster';
  ropeTailGroup.position.set(0, 0.25, -0.13);
  for (const xOffset of [-0.07, 0.07]) {
    const strand = makeTaperedTube(
      `desatador_strand_${xOffset > 0 ? 'L' : 'R'}`,
      [
        [0, 0, 0],
        [xOffset * 1.4, -0.09, -0.12],
        [xOffset * 2.2, -0.18, -0.24],
      ],
      { radiusStart: 0.02, radiusEnd: 0.015, tubularSegs: 4, radialSegs: 4 },
    );
    ropeTailGroup.add(createToonPart(strand, ropeMat, { outlineColor: pal.outline }));
  }
  body.add(ropeTailGroup);

  const fxRing = createFxRing('#a855f7');
  body.add(fxRing);
  spawnPoint.position.set(0, 0.45, 0.36);
  body.add(spawnPoint);

  return {
    mesh: body,
    head: headGroup,
    bulbOrBack: ropeTailGroup,
    weaponArm: armL,
    armL,
    armR,
    tailSegments,
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
  };
}

/** Inimigo Quebra-selo (`enemy_quebra_selo`): golem roxo/prata encapuzado com selo dourado rachado e cristais flutuantes */
export function buildEnemyQuebraSelo({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#b6bccb', '#e8a828');
  const stonePurpleMat = toonMat('#5e498a');
  const deepPurpleMat = toonMat('#362859');
  const silverMat = toonMat('#b6bccb');
  const goldSealMat = toonMat('#e8a828', '#f59e0b', 0.85);

  // Pernas pilares de pedra roxa em Y = 0
  const pillarGeo = makeSculptedLathe(
    'quebraselo_leg_v2',
    [
      [0.01, 0.0],
      [0.092, 0.01],
      [0.086, 0.11],
      [0.088, 0.21],
      [0.01, 0.22],
    ],
    (x, y, z) => [x, y, z * 1.12],
    7,
  );
  const legL = createToonPart(pillarGeo, deepPurpleMat, {
    name: 'leg_L',
    position: [0.15, 0, 0],
    outlineColor: pal.outline,
  });
  const legR = createToonPart(pillarGeo, deepPurpleMat, {
    name: 'leg_R',
    position: [-0.15, 0, 0],
    outlineColor: pal.outline,
  });
  body.add(legL, legR);
  legs.push(legL, legR);

  // Torso facetado roxo + placa peitoral prateada
  const torsoGeo = makeSculptedLathe(
    'quebraselo_torso_v2',
    [
      [0.01, 0.0],
      [0.24, 0.04],
      [0.34, 0.22],
      [0.32, 0.42],
      [0.2, 0.5],
      [0.01, 0.52],
    ],
    (x, y, z) => [x * 1.06, y, z * 0.94],
    8,
  );
  body.add(
    createToonPart(torsoGeo, stonePurpleMat, {
      name: 'Torso',
      position: [0, 0.16, 0],
      outlineColor: pal.outline,
    }),
  );
  body.add(
    createToonPart(makeBlob(0.24, 0.19, 0.14, 8, 6), silverMat, {
      name: 'ChestSilverPlate',
      position: [0, 0.46, 0.17],
      outlineColor: pal.outline,
    }),
  );

  // Encaixe diamante escuro + Selo / Núcleo dourado central
  const socket = createToonPart(
    new THREE.OctahedronGeometry(0.15, 0),
    deepPurpleMat,
    {
      name: 'SealSocket',
      position: [0, 0.42, 0.27],
      scale: [1.05, 1.15, 0.42],
      outlineColor: pal.outline,
    },
  );
  const coreSeal = createToonPart(makeBlob(0.105, 0.115, 0.055, 9, 7), goldSealMat, {
    name: 'CoreSeal',
    position: [0, 0.42, 0.3],
    outlineColor: pal.outline,
  });
  body.add(socket, coreSeal);

  // Cristais flutuantes roxos e dourados nos ombros
  const crystalGroup = new THREE.Group();
  crystalGroup.name = 'FloatingCrystals';
  crystalGroup.position.set(0, 0.56, 0);
  const shardGeo = new THREE.OctahedronGeometry(0.068, 0);
  const crystalSpecs: { pos: [number, number, number]; rot: [number, number, number]; scale: number; gold?: boolean }[] = [
    { pos: [0.38, 0.08, 0.02], rot: [0.2, 0.1, -0.35], scale: 1.05 },
    { pos: [0.46, 0.18, -0.05], rot: [-0.2, 0.4, -0.5], scale: 0.72, gold: true },
    { pos: [-0.38, 0.08, 0.02], rot: [0.2, -0.1, 0.35], scale: 1.05 },
    { pos: [-0.46, 0.18, -0.05], rot: [-0.2, -0.4, 0.5], scale: 0.72, gold: true },
  ];
  for (const cs of crystalSpecs) {
    crystalGroup.add(
      createToonPart(shardGeo, cs.gold ? goldSealMat : stonePurpleMat, {
        position: cs.pos,
        rotation: cs.rot,
        scale: [cs.scale * 0.75, cs.scale * 1.45, cs.scale * 0.75],
        outlineColor: pal.outline,
      }),
    );
  }
  body.add(crystalGroup);

  // Punhos redondos prateados flutuando nas laterais
  const armL = createToonPart(makeBlob(0.082, 0.082, 0.082, 8, 6), silverMat, {
    name: 'arm_L',
    position: [0.39, 0.38, 0.04],
    outlineColor: pal.outline,
  });
  const armR = createToonPart(makeBlob(0.082, 0.082, 0.082, 8, 6), silverMat, {
    name: 'arm_R',
    position: [-0.39, 0.38, 0.04],
    outlineColor: pal.outline,
  });
  body.add(armL, armR);

  // Cabeça encapuzada com rosto de pedra prateada
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.77, 0.03);
  const headSculpt = {
    cheekFullness: 0.16,
    snoutPull: 0.08,
    jawTaper: 0.15,
    browRidge: 0.14,
    crownLift: 0.18,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('quebraselo_face_v2', 0.2, 0.18, 0.18, headSculpt, 10, 8),
      silverMat,
      { outlineColor: pal.outline },
    ),
  );
  const hoodGeo = makeSculptedLathe(
    'quebraselo_hood_v2',
    [
      [0.01, -0.05],
      [0.24, -0.02],
      [0.25, 0.09],
      [0.18, 0.21],
      [0.06, 0.27],
      [0.01, 0.28],
    ],
    (x, y, z) => [x * 1.04, y, z > 0.05 ? z * 0.42 - 0.03 : z * 1.1 - 0.03],
    8,
  );
  headGroup.add(
    createToonPart(hoodGeo, stonePurpleMat, {
      name: 'StoneHood',
      position: [0, 0.03, -0.02],
      outlineColor: pal.outline,
    }),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'enemy_quebra_selo',
    rx: 0.2,
    ry: 0.18,
    rz: 0.18,
    sculptOpts: headSculpt,
    phiSpan: 1.4,
    thetaStart: Math.PI * 0.28,
    thetaLength: Math.PI * 0.48,
  });
  body.add(headGroup);

  const fxRing = createFxRing('#a855f7');
  body.add(fxRing);
  spawnPoint.position.set(0, 0.42, 0.4);
  body.add(spawnPoint);

  return {
    mesh: body,
    head: headGroup,
    bulbOrBack: crystalGroup,
    accessory: coreSeal,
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

/** Inimigo Rastreiro (`enemy_rastreiro`): batedor agachado roxo/verde com mira telescópica dourada no topo da cabeça */
export function buildEnemyRastreiro({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#86efac', '#fde047');
  const purpleMat = toonMat('#3c2c66');
  const greenMat = toonMat('#467354');
  const goldMat = toonMat('#d8a436', '#f59e0b', 0.45);
  const lensGlowMat = toonMat('#fde047', '#facc15', 0.9);

  // Pernas digitígradas ágeis com garras douradas em Y = 0
  const buildLeg = (x: number, name: 'leg_L' | 'leg_R', sign: number) => {
    const leg = new THREE.Group();
    leg.name = name;
    leg.position.set(x, 0, -0.02);
    const tube = makeTaperedTube(
      `rastreiro_leg_${sign}`,
      [
        [0, 0.3, -0.02],
        [0, 0.17, 0.06],
        [0, 0.04, -0.02],
      ],
      { radiusStart: 0.064, radiusEnd: 0.04, tubularSegs: 6, radialSegs: 6 },
    );
    leg.add(createToonPart(tube, purpleMat, { outlineColor: pal.outline }));
    leg.add(
      createToonPart(makeBlob(0.045, 0.03, 0.075, 6, 4), greenMat, {
        position: [0, 0.032, 0.03],
        outlineColor: pal.outline,
      }),
    );
    for (const clawOffset of [-0.024, 0.024]) {
      leg.add(
        createToonPart(makeBlob(0.018, 0.018, 0.048, 5, 4), goldMat, {
          position: [clawOffset, 0.022, 0.085],
          outlineColor: pal.outline,
        }),
      );
    }
    body.add(leg);
    legs.push(leg);
    return leg;
  };
  buildLeg(0.13, 'leg_L', 1);
  buildLeg(-0.13, 'leg_R', -1);

  // Torso atlético inclinado com colete verde e colarinho dourado + rabinho curto
  const torsoGeo = makeSculptedLathe(
    'rastreiro_torso_v2',
    [
      [0.01, 0.0],
      [0.12, 0.04],
      [0.18, 0.22],
      [0.19, 0.36],
      [0.12, 0.42],
      [0.01, 0.44],
    ],
    (x, y, z) => [x * 1.04, y, z * 0.85],
    9,
  );
  body.add(
    createToonPart(torsoGeo, purpleMat, {
      name: 'Torso',
      position: [0, 0.24, 0],
      outlineColor: pal.outline,
    }),
  );
  body.add(
    createToonPart(makeBlob(0.17, 0.14, 0.14, 8, 6), greenMat, {
      name: 'ChestVest',
      position: [0, 0.49, 0.03],
      outlineColor: pal.outline,
    }),
  );
  body.add(
    createToonPart(new THREE.TorusGeometry(0.14, 0.026, 6, 12), goldMat, {
      name: 'GoldCollar',
      position: [0, 0.61, 0.02],
      rotation: [Math.PI / 2 - 0.15, 0, 0],
      outlineColor: pal.outline,
    }),
  );
  body.add(
    createToonPart(makeBlob(0.042, 0.055, 0.075, 6, 4), purpleMat, {
      name: 'ShortTail',
      position: [0, 0.28, -0.15],
      rotation: [-0.35, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  // Cabeça com máscara visor verde apontada & mira telescópica montada no topo
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.74, 0.06);
  const headSculpt = {
    cheekFullness: 0.16,
    snoutPull: 0.2,
    jawTaper: 0.22,
    browRidge: 0.18,
    crownLift: 0.15,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('rastreiro_head_v2', 0.21, 0.18, 0.2, headSculpt, 10, 8),
      purpleMat,
      { outlineColor: pal.outline },
    ),
  );

  // Orelhas pontudas da máscara lateral
  const finGeo = new THREE.ConeGeometry(0.055, 0.16, 5);
  const earL = createToonPart(finGeo, greenMat, {
    name: 'ear_L',
    position: [0.19, 0.06, -0.02],
    rotation: [-0.2, 0, -0.85],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(finGeo, greenMat, {
    name: 'ear_R',
    position: [-0.19, 0.06, -0.02],
    rotation: [-0.2, 0, 0.85],
    outlineColor: pal.outline,
  });
  headGroup.add(earL, earR);

  // Lançador/mira telescópica no topo da cabeça
  const scopeGroup = new THREE.Group();
  scopeGroup.name = 'ScopeLauncher';
  scopeGroup.position.set(0, 0.21, 0);
  scopeGroup.add(
    createToonPart(new THREE.CylinderGeometry(0.062, 0.088, 0.3, 8), greenMat, {
      rotation: [Math.PI / 2 - 0.12, 0, 0],
      outlineColor: pal.outline,
    }),
  );
  scopeGroup.add(
    createToonPart(new THREE.CylinderGeometry(0.072, 0.072, 0.045, 6), goldMat, {
      position: [0, 0.02, 0.14],
      rotation: [Math.PI / 2 - 0.12, 0, 0],
      outlineColor: pal.outline,
    }),
  );
  const scopeLens = createToonPart(
    new THREE.SphereGeometry(0.046, 8, 6),
    lensGlowMat,
    {
      name: 'ScopeLens',
      position: [0, 0.02, 0.165],
      outline: false,
    },
  );
  scopeGroup.add(scopeLens);
  scopeGroup.add(
    createToonPart(new THREE.CylinderGeometry(0.055, 0.065, 0.04, 8), goldMat, {
      position: [0, -0.015, -0.15],
      rotation: [Math.PI / 2 - 0.12, 0, 0],
      outlineColor: pal.outline,
    }),
  );
  headGroup.add(scopeGroup);

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'enemy_rastreiro',
    rx: 0.21,
    ry: 0.18,
    rz: 0.2,
    sculptOpts: headSculpt,
    phiSpan: 1.44,
    thetaStart: Math.PI * 0.25,
    thetaLength: Math.PI * 0.44,
  });
  body.add(headGroup);

  // Braços com ombreiras douradas e braçadeiras verdes
  const buildArm = (x: number, name: 'arm_L' | 'arm_R', sign: number) => {
    const arm = new THREE.Group();
    arm.name = name;
    arm.position.set(x, 0.56, 0.02);
    arm.add(
      createToonPart(makeBlob(0.072, 0.058, 0.068, 6, 5), goldMat, {
        position: [sign * 0.02, 0.03, 0],
        outlineColor: pal.outline,
      }),
    );
    const armTube = makeTaperedTube(
      `rastreiro_arm_${sign}`,
      [
        [0, 0, 0],
        [sign * 0.07, -0.1, 0.04],
        [sign * 0.1, -0.22, 0.08],
      ],
      { radiusStart: 0.046, radiusEnd: 0.04, tubularSegs: 6, radialSegs: 6 },
    );
    arm.add(createToonPart(armTube, purpleMat, { outlineColor: pal.outline }));
    arm.add(
      createToonPart(makeBlob(0.052, 0.088, 0.052, 6, 5), greenMat, {
        position: [sign * 0.09, -0.18, 0.07],
        outlineColor: pal.outline,
      }),
    );
    arm.add(
      createToonPart(
        makeSculptedMitten(`rastreiro_hand_${sign}`, 0.046, 0.076, 0.046, sign),
        purpleMat,
        { position: [sign * 0.1, -0.26, 0.09], outlineColor: pal.outline },
      ),
    );
    body.add(arm);
    return arm;
  };
  const armL = buildArm(0.2, 'arm_L', 1);
  const armR = buildArm(-0.2, 'arm_R', -1);

  const fxRing = createFxRing('#fde047');
  body.add(fxRing);
  spawnPoint.position.set(0, 0.96, 0.25);
  body.add(spawnPoint);

  return {
    mesh: body,
    head: headGroup,
    bulbOrBack: scopeGroup,
    accessory: scopeLens,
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
