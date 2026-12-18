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

/** Inimigo Sussúrio (`enemy_healer`): herbalista espectral com capuz esmeralda e turíbulo luminoso */
export function buildEnemyHealer({
  body,
  spawnPoint,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#d1fae5', '#34d399');
  const robeMat = toonMat(pal.base);
  const mantleMat = toonMat(pal.shadow);
  const herbMat = toonMat('#a7f3d0');
  const chimeMat = toonMat(pal.glow, '#10b981', 0.85);
  const woodMat = toonMat('#78350f');

  // Barra inferior encostando em Y = 0.02 para grounding limpo e silhueta flutuante
  const robeGeo = makeSculptedLathe(
    'sussurio_robe_v1',
    [
      [0.01, 0.0],
      [0.24, 0.04],
      [0.21, 0.2],
      [0.16, 0.36],
      [0.18, 0.48],
      [0.01, 0.51],
    ],
    (x, y, z) => {
      const ang = Math.atan2(z, x);
      const pleat = y < 0.16 ? 1 + 0.12 * Math.sin(ang * 6) : 1;
      return [x * pleat, y, z * pleat];
    },
    10,
  );
  body.add(
    createToonPart(robeGeo, robeMat, {
      name: 'Torso',
      position: [0, 0.02, 0],
      outlineColor: pal.outline,
    }),
  );

  // Xale foliado ao redor dos ombros
  const leafGeo = makeSculptedLeaf('sussurio_leaf_v1', {
    length: 0.2,
    width: 0.12,
    thickness: 0.022,
    arch: 0.03,
    widthSegs: 4,
    lengthSegs: 5,
  });
  const collarGroup = new THREE.Group();
  collarGroup.name = 'CrestGroup';
  for (let i = 0; i < 4; i++) {
    const yaw = (i * Math.PI) / 2 + Math.PI / 4;
    collarGroup.add(
      createToonPart(leafGeo, mantleMat, {
        position: [Math.sin(yaw) * 0.14, 0.48, Math.cos(yaw) * 0.14],
        rotation: [0.45, yaw, 0],
        outlineColor: pal.outline,
      }),
    );
  }
  body.add(collarGroup);

  // Cabeça encapuzada com crista curativa
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.66, 0.02);

  const headSculpt = {
    cheekFullness: 0.16,
    snoutPull: 0.1,
    jawTaper: 0.2,
    browRidge: 0.12,
    crownLift: 0.24,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('sussurio_head', 0.19, 0.2, 0.19, headSculpt, 12, 9),
      herbMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'enemy_healer',
    rx: 0.19,
    ry: 0.2,
    rz: 0.19,
    sculptOpts: headSculpt,
  });

  const hoodGeo = makeSculptedLathe(
    'sussurio_hood_v1',
    [
      [0.01, -0.08],
      [0.22, -0.04],
      [0.24, 0.08],
      [0.18, 0.21],
      [0.06, 0.3],
      [0.01, 0.33],
    ],
    (x, y, z) => [x * 1.06, y, z > 0.05 ? z * 0.58 - 0.03 : z * 1.15 - 0.04],
    10,
  );
  headGroup.add(
    createToonPart(hoodGeo, mantleMat, {
      position: [0, 0.03, -0.02],
      rotation: [-0.14, 0, 0],
      outlineColor: pal.outline,
    }),
  );
  body.add(headGroup);

  // Braço esquerdo segurando cajado-turíbulo curativo
  const armL = new THREE.Group();
  armL.name = 'arm_L';
  armL.position.set(0.2, 0.48, 0.04);

  const sleeveGeo = makeTaperedTube(
    'sussurio_sleeve_L',
    [
      [0, 0, 0],
      [0.08, -0.05, 0.08],
      [0.12, -0.06, 0.16],
    ],
    { radiusStart: 0.038, radiusEnd: 0.052, tubularSegs: 6, radialSegs: 5 },
  );
  armL.add(createToonPart(sleeveGeo, mantleMat, { outlineColor: pal.outline }));

  const staffGeo = makeTaperedTube(
    'sussurio_staff',
    [
      [0.13, -0.26, 0.17],
      [0.13, 0.02, 0.19],
      [0.15, 0.24, 0.22],
      [0.09, 0.3, 0.24],
    ],
    { radiusStart: 0.02, radiusEnd: 0.018, tubularSegs: 8, radialSegs: 5 },
  );
  armL.add(createToonPart(staffGeo, woodMat, { outlineColor: pal.outline }));

  const censerGem = createToonPart(makeBlob(0.072, 0.09, 0.072, 9, 7), chimeMat, {
    position: [0.08, 0.21, 0.24],
    outlineColor: pal.outline,
  });
  armL.add(censerGem);
  body.add(armL);

  // Braço direito em gesto de canalização
  const armR = new THREE.Group();
  armR.name = 'arm_R';
  armR.position.set(-0.2, 0.48, 0.04);
  const sleeveGeoR = makeTaperedTube(
    'sussurio_sleeve_R',
    [
      [0, 0, 0],
      [-0.08, -0.06, 0.06],
      [-0.12, -0.09, 0.14],
    ],
    { radiusStart: 0.038, radiusEnd: 0.05, tubularSegs: 6, radialSegs: 5 },
  );
  armR.add(createToonPart(sleeveGeoR, mantleMat, { outlineColor: pal.outline }));
  armR.add(
    createToonPart(makeSculptedMitten('sussurio_hand_R', 0.04, 0.072, 0.035, -1), herbMat, {
      position: [-0.12, -0.09, 0.16],
      rotation: [0.9, -0.2, 0.2],
      outlineColor: pal.outline,
    }),
  );
  body.add(armR);

  const tailSegments = buildOrganicTailChain(
    'sussurio',
    body,
    3,
    [0, 0.24, -0.17],
    [0, 0.035, -0.09],
    0.05,
    robeMat,
    pal.outline,
    chimeMat,
  );

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0.08, 0.65, 0.34);
  body.add(spawnPoint);

  return {
    mesh: body,
    head: headGroup,
    bulbOrBack: collarGroup,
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

/** Inimigo Cascalho (`enemy_splitter`): golem mineral fissurado com núcleo âmbar bipartido */
export function buildEnemySplitter({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#fef3c7', '#f59e0b');
  const rockMat = toonMat(pal.base);
  const darkRockMat = toonMat(pal.shadow);
  const fissureMat = toonMat(pal.glow, '#fbbf24', 0.9);

  // Botas rochosas largas em Y = 0
  const footGeo = makeSculptedLathe(
    'cascalho_foot_v1',
    [
      [0.01, 0.0],
      [0.115, 0.01],
      [0.1, 0.1],
      [0.088, 0.19],
      [0.01, 0.21],
    ],
    (x, y, z) => [x * 1.04, y, z * 1.18 + (y < 0.06 ? 0.02 : 0)],
    7,
  );
  const legL = createToonPart(footGeo, darkRockMat, {
    position: [0.16, 0, 0.02],
    outlineColor: pal.outline,
  });
  const legR = createToonPart(footGeo, darkRockMat, {
    position: [-0.16, 0, 0.02],
    outlineColor: pal.outline,
  });
  body.add(legL, legR);
  legs.push(legL, legR);

  // Torso mineral angular com cintura estreita e ombros largos
  const torsoGeo = makeSculptedLathe(
    'cascalho_torso_v1',
    [
      [0.01, 0.0],
      [0.2, 0.04],
      [0.29, 0.22],
      [0.31, 0.37],
      [0.2, 0.47],
      [0.01, 0.49],
    ],
    (x, y, z) => {
      const ang = Math.atan2(z, x);
      const facet = 1 + 0.08 * Math.cos(ang * 4);
      return [x * 1.12 * facet, y, z * 0.94 * facet];
    },
    8,
  );
  body.add(
    createToonPart(torsoGeo, rockMat, {
      name: 'Torso',
      position: [0, 0.16, 0],
      outlineColor: pal.outline,
    }),
  );

  // Fissura central brilhante sugerindo a divisão em 2 metades
  const seamGeo = makeSculptedLeaf('cascalho_seam_v1', {
    length: 0.34,
    width: 0.08,
    thickness: 0.036,
    arch: 0.01,
    widthSegs: 4,
    lengthSegs: 4,
  });
  const seamCore = createToonPart(seamGeo, fissureMat, {
    name: 'CrestGroup',
    position: [0, 0.41, 0.24],
    outlineColor: pal.outline,
  });
  body.add(seamCore);

  // Cristais dorsais duplos (um de cada lado da rachadura)
  const shardGeo = makeSculptedLeaf('cascalho_shard_v1', {
    length: 0.2,
    width: 0.1,
    thickness: 0.04,
    arch: 0.02,
    widthSegs: 4,
    lengthSegs: 4,
  });
  body.add(
    createToonPart(shardGeo, fissureMat, {
      position: [0.14, 0.58, -0.14],
      rotation: [-0.45, 0.25, -0.35],
      outlineColor: pal.outline,
    }),
    createToonPart(shardGeo, fissureMat, {
      position: [-0.14, 0.58, -0.14],
      rotation: [-0.45, -0.25, 0.35],
      outlineColor: pal.outline,
    }),
  );

  // Cabeça mineral baixa entre os ombros
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.72, 0.04);

  const headSculpt = {
    cheekFullness: 0.18,
    snoutPull: 0.14,
    jawTaper: 0.12,
    browRidge: 0.24,
    crownLift: 0.14,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('cascalho_head', 0.22, 0.19, 0.2, headSculpt, 10, 8),
      rockMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'enemy_splitter',
    rx: 0.22,
    ry: 0.19,
    rz: 0.2,
    sculptOpts: headSculpt,
  });

  const hornGeo = makeSculptedLeaf('cascalho_horn_v1', {
    length: 0.16,
    width: 0.075,
    thickness: 0.032,
    arch: 0.015,
    widthSegs: 4,
    lengthSegs: 4,
  });
  const earL = createToonPart(hornGeo, darkRockMat, {
    name: 'ear_L',
    position: [0.15, 0.14, -0.02],
    rotation: [-0.2, 0, -0.55],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(hornGeo, darkRockMat, {
    name: 'ear_R',
    position: [-0.15, 0.14, -0.02],
    rotation: [-0.2, 0, 0.55],
    outlineColor: pal.outline,
  });
  headGroup.add(earL, earR);
  body.add(headGroup);

  // Braços pesados de pedra
  const buildRockArm = (x: number, sideName: 'arm_L' | 'arm_R', sign: number) => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.53, 0.02);
    const armGeo = makeTaperedTube(
      `cascalho_arm_${sign > 0 ? 'L' : 'R'}`,
      [
        [0, 0, 0],
        [sign * 0.08, -0.1, 0.05],
        [sign * 0.09, -0.2, 0.11],
      ],
      { radiusStart: 0.075, radiusEnd: 0.055, tubularSegs: 5, radialSegs: 5 },
    );
    arm.add(createToonPart(armGeo, darkRockMat, { outlineColor: pal.outline }));
    arm.add(
      createToonPart(makeSculptedMitten('cascalho_fist', 0.068, 0.11, 0.065, sign), rockMat, {
        position: [sign * 0.09, -0.22, 0.12],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };
  const armL = buildRockArm(0.3, 'arm_L', 1);
  const armR = buildRockArm(-0.3, 'arm_R', -1);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.46, 0.42);
  body.add(spawnPoint);

  return {
    mesh: body,
    head: headGroup,
    bulbOrBack: seamCore,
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

/** Fragmento de Cascalho (`enemy_fragment`): estilhaço ágil mineral gerado ao partir um Cascalho */
export function buildEnemyFragment({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#fef08a', '#fb923c');
  const rockMat = toonMat(pal.base);
  const darkRockMat = toonMat(pal.shadow);
  const shardMat = toonMat(pal.glow, '#f59e0b', 0.9);

  // Duas perninhas rochosas curtas em Y = 0
  const legGeo = makeSculptedLathe(
    'fragment_leg_v1',
    [
      [0.01, 0.0],
      [0.075, 0.01],
      [0.064, 0.09],
      [0.056, 0.17],
      [0.01, 0.19],
    ],
    (x, y, z) => [x, y, z * 1.15 + (y < 0.04 ? 0.02 : 0)],
    7,
  );
  const legL = createToonPart(legGeo, darkRockMat, {
    position: [0.11, 0, 0.02],
    outlineColor: pal.outline,
  });
  const legR = createToonPart(legGeo, darkRockMat, {
    position: [-0.11, 0, 0.02],
    outlineColor: pal.outline,
  });
  body.add(legL, legR);
  legs.push(legL, legR);

  // Corpo compacto facetado
  const torsoGeo = makeSculptedLathe(
    'fragment_torso_v1',
    [
      [0.01, 0.0],
      [0.16, 0.04],
      [0.21, 0.16],
      [0.18, 0.27],
      [0.01, 0.31],
    ],
    (x, y, z) => [x * 1.05, y, z * 0.95],
    8,
  );
  body.add(
    createToonPart(torsoGeo, rockMat, {
      name: 'Torso',
      position: [0, 0.13, 0],
      outlineColor: pal.outline,
    }),
  );

  // Cabeça mineral expressiva
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.49, 0.04);

  const headSculpt = {
    cheekFullness: 0.16,
    snoutPull: 0.18,
    jawTaper: 0.18,
    browRidge: 0.22,
    crownLift: 0.18,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('fragment_head', 0.19, 0.17, 0.18, headSculpt, 10, 8),
      rockMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'enemy_fragment',
    rx: 0.19,
    ry: 0.17,
    rz: 0.18,
    sculptOpts: headSculpt,
  });

  // Crista assimétrica de estilhaço
  const spikeGeo = makeSculptedLeaf('fragment_spike_v1', {
    length: 0.18,
    width: 0.08,
    thickness: 0.032,
    arch: 0.02,
    widthSegs: 4,
    lengthSegs: 4,
  });
  const earL = createToonPart(spikeGeo, shardMat, {
    name: 'ear_L',
    position: [0.1, 0.13, -0.02],
    rotation: [-0.3, 0.1, -0.45],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(spikeGeo, darkRockMat, {
    name: 'ear_R',
    position: [-0.1, 0.1, -0.03],
    rotation: [-0.25, -0.1, 0.55],
    scale: [0.8, 0.8, 0.8],
    outlineColor: pal.outline,
  });
  headGroup.add(earL, earR);
  body.add(headGroup);

  // Núcleo luminoso frontal + garrinhas laterais
  const coreShard = createToonPart(makeBlob(0.062, 0.072, 0.048, 8, 6), shardMat, {
    name: 'CrestGroup',
    position: [0, 0.3, 0.18],
    outlineColor: pal.outline,
  });
  body.add(coreShard);

  const clawL = createToonPart(makeSculptedMitten('fragment_claw_L', 0.048, 0.085, 0.046, 1), darkRockMat, {
    name: 'arm_L',
    position: [0.22, 0.32, 0.08],
    rotation: [0.6, 0, -0.35],
    outlineColor: pal.outline,
  });
  const clawR = createToonPart(makeSculptedMitten('fragment_claw_R', 0.048, 0.085, 0.046, -1), darkRockMat, {
    name: 'arm_R',
    position: [-0.22, 0.32, 0.08],
    rotation: [0.6, 0, 0.35],
    outlineColor: pal.outline,
  });
  body.add(clawL, clawR);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.34, 0.34);
  body.add(spawnPoint);

  return {
    mesh: body,
    head: headGroup,
    bulbOrBack: coreShard,
    weaponArm: clawL,
    armL: clawL,
    armR: clawR,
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
