import * as THREE from 'three';
import {
  buildTailChain,
  createDrawnFaceRig,
  createFxRing,
  createToonPart,
  getCachedGeometry,
  makeBlob,
  makeCapsule,
  makeExtrudedShape,
  makeLatheBody,
  makeSculptedHead,
  makeSculptedLathe,
  makeTubeGeometry,
  toonMat,
  type CreaturePalette,
  type ModelBuildContext,
  type ModelBuildOutput,
} from './modelUtils';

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

function makeLeafShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.12, 0.06, 0.15, 0.22, 0, 0.34);
  s.bezierCurveTo(-0.15, 0.22, -0.12, 0.06, 0, 0);
  return s;
}

function makeCapePetalShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.14, 0);
  s.quadraticCurveTo(-0.18, -0.14, 0, -0.22);
  s.quadraticCurveTo(0.18, -0.14, 0.14, 0);
  s.quadraticCurveTo(0, 0.05, -0.14, 0);
  return s;
}

function makeMantaWingShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0.15);
  s.quadraticCurveTo(0.24, 0.12, 0.42, -0.04);
  s.quadraticCurveTo(0.28, -0.18, 0.06, -0.1);
  s.quadraticCurveTo(0, 0.02, 0, 0.15);
  return s;
}

function makeFinEarShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.08, 0.1, 0.16, 0.12, 0.22, 0.02);
  s.bezierCurveTo(0.14, -0.05, 0.06, -0.07, 0, -0.02);
  return s;
}

/** 1. Cipoalho (`flora_crest`): duende silvestre de capa foliada, capuz de pétala e cauda de cipó */
export function buildFloraCrest({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#dcfce7', '#bef264');
  const baseMat = toonMat(pal.base);
  const shadowMat = toonMat(pal.shadow);
  const skinMat = toonMat(pal.highlight);
  const barkMat = toonMat('#5c4033');

  // Botas de raiz esculpidas em Y = 0
  const bootGeo = makeSculptedLathe(
    'flora_boot',
    [
      [0.01, 0.0],
      [0.08, 0.01],
      [0.07, 0.06],
      [0.055, 0.12],
      [0.01, 0.13],
    ],
    (x, y, z) => [x * 0.9, y, z + (y < 0.06 ? 0.035 : 0)],
    10,
  );
  const footL = createToonPart(bootGeo, barkMat, {
    position: [0.11, 0, 0.03],
    outlineColor: pal.outline,
  });
  const footR = createToonPart(bootGeo, barkMat, {
    position: [-0.11, 0, 0.03],
    outlineColor: pal.outline,
  });
  body.add(footL, footR);
  legs.push(footL, footR);

  // Túnica foliada esculpida com cintura fina e barra ondulada
  const tunicGeo = makeSculptedLathe(
    'flora_tunic_v2',
    [
      [0.01, 0.0],
      [0.24, 0.03],
      [0.2, 0.14],
      [0.14, 0.24],
      [0.17, 0.32],
      [0.1, 0.36],
      [0.01, 0.37],
    ],
    (x, y, z) => {
      const ang = Math.atan2(z, x);
      const flare = y < 0.12 ? 1 + 0.14 * Math.cos(ang * 5) : 1;
      return [x * flare, y, z * flare * (y > 0.24 ? 0.92 : 1)];
    },
    14,
  );
  body.add(
    createToonPart(tunicGeo, baseMat, {
      name: 'Torso',
      position: [0, 0.06, 0],
      outlineColor: pal.outline,
    }),
  );

  // Gola/manto de pétalas chanfradas caindo sobre os ombros (abaixo do queixo)
  const capeGeo = makeExtrudedShape('flora_cape', makeCapePetalShape(), 0.025, 0.012, 4);
  const collarGroup = new THREE.Group();
  collarGroup.name = 'CrestGroup';
  collarGroup.position.set(0, 0.39, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    collarGroup.add(
      createToonPart(capeGeo, shadowMat, {
        position: [Math.sin(a) * 0.16, -0.02, Math.cos(a) * 0.16],
        rotation: [Math.cos(a) * 1.12, a, -Math.sin(a) * 0.22],
        outlineColor: pal.outline,
      }),
    );
  }
  body.add(collarGroup);

  // Cabeça esculpida com bochechas e capuz pontudo atrás
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.62, 0.02);

  const headSculptOpts = {
    cheekFullness: 0.18,
    snoutPull: 0.14,
    jawTaper: 0.2,
    browRidge: 0.11,
    crownLift: 0.1,
  };
  headGroup.add(
    createToonPart(makeSculptedHead('flora', 0.21, 0.185, 0.2, headSculptOpts, 14, 10), skinMat, {
      outlineColor: pal.outline,
    }),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'flora_crest',
    rx: 0.21,
    ry: 0.185,
    rz: 0.2,
    sculptOpts: headSculptOpts,
  });

  // Capuz folha traseiro + orelhas-folha duplas abertas
  const leafGeo = makeExtrudedShape('flora_leaf', makeLeafShape(), 0.026, 0.014, 5);
  const hoodBack = createToonPart(leafGeo, shadowMat, {
    position: [0, 0.13, -0.14],
    rotation: [-0.85, 0, 0],
    scale: [1.3, 1.1, 1],
    outlineColor: pal.outline,
  });
  headGroup.add(hoodBack);

  const earL = new THREE.Group();
  earL.name = 'ear_L';
  earL.position.set(0.14, 0.12, -0.02);
  earL.rotation.set(0.25, 0.2, -0.95);
  earL.add(
    createToonPart(leafGeo, baseMat, {
      position: [0, 0.15, 0],
      scale: [1.05, 1.18, 1],
      outlineColor: pal.outline,
    }),
  );
  const earR = new THREE.Group();
  earR.name = 'ear_R';
  earR.position.set(-0.14, 0.12, -0.02);
  earR.rotation.set(0.25, -0.2, 0.95);
  earR.add(
    createToonPart(leafGeo, shadowMat, {
      position: [0, 0.15, 0],
      scale: [1.05, 1.18, 1],
      outlineColor: pal.outline,
    }),
  );
  headGroup.add(earL, earR);
  body.add(headGroup);

  // Braços articulados com luva de cipó
  const makeLeafArm = (x: number, sideName: 'arm_L' | 'arm_R', sign: number) => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.4, 0.04);
    arm.add(
      createToonPart(makeCapsule(0.036, 0.1, 3, 7), skinMat, {
        position: [sign * 0.04, -0.05, 0.04],
        rotation: [0.35, 0, -sign * 0.55],
        outlineColor: pal.outline,
      }),
    );
    arm.add(
      createToonPart(makeBlob(0.056, 0.048, 0.062, 8, 6), shadowMat, {
        position: [sign * 0.09, -0.1, 0.09],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };
  const armL = makeLeafArm(0.19, 'arm_L', 1);
  const armR = makeLeafArm(-0.19, 'arm_R', -1);

  const tailSegments = buildTailChain(
    body,
    'tail',
    3,
    [0, 0.18, -0.2],
    [0, 0.03, -0.09],
    0.048,
    shadowMat,
    pal.outline,
  );

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.44, 0.36);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: collarGroup,
    weaponArm: armL,
    armL,
    armR,
    earL,
    earR,
    tailSegments,
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
  };
}

/** 2. Lamparim (`ember_lantern`): monge-vagalume com cabeça sob chapéu pagode e lanterna no peito */
export function buildEmberLantern({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#ffedd5', '#fde047');
  const robeMat = toonMat(pal.base);
  const bronzeMat = toonMat(pal.shadow);
  const flameMat = toonMat(pal.glow, '#fb923c', 0.9);
  const skinMat = toonMat(pal.highlight);

  // Sandálias de madeira em Y = 0
  const clogGeo = makeSculptedLathe(
    'lantern_clog',
    [
      [0.01, 0.0],
      [0.085, 0.01],
      [0.075, 0.055],
      [0.01, 0.07],
    ],
    (x, y, z) => [x * 0.88, y, z * 1.25 + 0.02],
    10,
  );
  const footL = createToonPart(clogGeo, bronzeMat, {
    position: [0.11, 0, 0.03],
    outlineColor: pal.outline,
  });
  const footR = createToonPart(clogGeo, bronzeMat, {
    position: [-0.11, 0, 0.03],
    outlineColor: pal.outline,
  });
  body.add(footL, footR);
  legs.push(footL, footR);

  // Manto de viajante esculpido com cintura marcada
  const robeGeo = makeSculptedLathe(
    'lantern_robe',
    [
      [0.01, 0.0],
      [0.24, 0.02],
      [0.22, 0.16],
      [0.16, 0.3],
      [0.19, 0.4],
      [0.12, 0.45],
      [0.01, 0.46],
    ],
    (x, y, z) => [x * 1.05, y, z * 0.92],
    14,
  );
  body.add(
    createToonPart(robeGeo, robeMat, {
      position: [0, 0.07, 0],
      outlineColor: pal.outline,
    }),
  );

  // Núcleo de lanterna-brasa incrustado no peito (com arcos de bronze curvos)
  const chestCore = createToonPart(makeBlob(0.11, 0.13, 0.08, 9, 7), flameMat, {
    name: 'CrestGroup',
    position: [0, 0.29, 0.17],
    outlineColor: pal.outline,
  });
  body.add(chestCore);

  const cageGeo = makeTubeGeometry(
    'lantern_cage',
    [
      [0, -0.14, 0.02],
      [0.08, 0, 0.08],
      [0, 0.14, 0.02],
    ],
    0.018,
    7,
    5,
  );
  for (const sx of [-1, 1]) {
    body.add(
      createToonPart(cageGeo, bronzeMat, {
        position: [0, 0.29, 0.17],
        scale: [sx, 1, 1],
        outline: false,
      }),
    );
  }

  // Cabeça própria esculpida acima da gola + rosto expressivo sob o chapéu pagode
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.61, 0.02);

  const headSculpt = {
    cheekFullness: 0.18,
    snoutPull: 0.1,
    jawTaper: 0.14,
    browRidge: 0.08,
  };
  headGroup.add(
    createToonPart(makeSculptedHead('lantern', 0.185, 0.165, 0.18, headSculpt, 12, 9), skinMat, {
      outlineColor: pal.outline,
    }),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'ember_lantern',
    rx: 0.185,
    ry: 0.165,
    rz: 0.18,
    sculptOpts: headSculpt,
  });

  // Chapéu pagode amplo com aba erguida e borda ondulada quadrifólia
  const hatGeo = makeSculptedLathe(
    'lantern_hat_v3',
    [
      [0.01, 0.22],
      [0.08, 0.19],
      [0.22, 0.07],
      [0.39, 0.03],
      [0.37, -0.015],
      [0.01, -0.015],
    ],
    (x, y, z) => {
      const ang = Math.atan2(z, x);
      const wave = 1 + 0.14 * Math.cos(ang * 4);
      const lift = Math.hypot(x, z) > 0.22 ? 0.03 * Math.cos(ang * 4) : 0;
      return [x * wave, y + lift, z * wave];
    },
    14,
  );
  headGroup.add(
    createToonPart(hatGeo, bronzeMat, {
      position: [0, 0.135, -0.03],
      rotation: [-0.15, 0, 0],
      outlineColor: pal.outline,
    }),
  );
  headGroup.add(
    createToonPart(makeBlob(0.055, 0.075, 0.055, 8, 6), flameMat, {
      position: [0, 0.375, -0.05],
      outlineColor: pal.outline,
    }),
  );
  body.add(headGroup);

  // Mangas largas articuladas com punhos em brasa
  const makeLanternArm = (x: number, sideName: 'arm_L' | 'arm_R', sign: number) => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.43, 0.03);
    arm.add(
      createToonPart(makeCapsule(0.048, 0.12, 3, 7), robeMat, {
        position: [sign * 0.06, -0.05, 0.03],
        rotation: [0.3, 0, -sign * 0.65],
        outlineColor: pal.outline,
      }),
    );
    arm.add(
      createToonPart(makeBlob(0.048, 0.048, 0.048, 7, 5), flameMat, {
        position: [sign * 0.13, -0.11, 0.07],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };
  const armL = makeLanternArm(0.2, 'arm_L', 1);
  const armR = makeLanternArm(-0.2, 'arm_R', -1);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.42, 0.36);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: chestCore,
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

/** 3. Conchelo (`shell_chime`): bardo marinho de manto nacarado, concha-espiral nas costas e sino dourado */
export function buildShellChime({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#e0f2fe', '#facc15');
  const shellMat = toonMat(pal.base);
  const deepMat = toonMat(pal.shadow);
  const pearlMat = toonMat(pal.highlight);
  const goldMat = toonMat(pal.glow, '#fde047', 0.35);

  // Nadadeiras esculpidas em Y = 0
  const flipperGeo = makeExtrudedShape('conchelo_flipper', makeFinEarShape(), 0.036, 0.015, 5);
  const finL = createToonPart(flipperGeo, deepMat, {
    position: [0.16, 0.045, 0.06],
    rotation: [Math.PI / 2, 0, -0.35],
    scale: [1.15, 1.15, 1],
    outlineColor: pal.outline,
  });
  const finR = createToonPart(flipperGeo, deepMat, {
    position: [-0.16, 0.045, 0.06],
    rotation: [Math.PI / 2, Math.PI, 0.35],
    scale: [1.15, 1.15, 1],
    outlineColor: pal.outline,
  });
  body.add(finL, finR);
  legs.push(finL, finR);

  // Corpo esguio de bardo com manto acampanado
  const torsoGeo = makeSculptedLathe(
    'shell_torso_v2',
    [
      [0.01, 0.0],
      [0.21, 0.02],
      [0.18, 0.16],
      [0.13, 0.3],
      [0.15, 0.37],
      [0.1, 0.41],
      [0.01, 0.42],
    ],
    (x, y, z) => [x * 0.94, y, z * 1.06],
    14,
  );
  body.add(
    createToonPart(torsoGeo, shellMat, {
      position: [0, 0.04, 0],
      outlineColor: pal.outline,
    }),
  );

  // Concha-trompa espiral assimétrica visível no ombro/costas
  const spiralGeo = makeTubeGeometry(
    'conchelo_spiral_v3',
    [
      [-0.04, 0.22, -0.13],
      [0.14, 0.36, -0.22],
      [0.16, 0.56, -0.2],
      [0.02, 0.64, -0.14],
      [-0.04, 0.52, -0.11],
    ],
    0.09,
    11,
    6,
  );
  const backShell = createToonPart(spiralGeo, deepMat, {
    name: 'CrestGroup',
    outlineColor: pal.outline,
  });
  body.add(backShell);

  // Cabeça esculpida com crista coral superior, barbatanas laterais e rosto cantando
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.61, 0.03);

  const headSculpt = {
    cheekFullness: 0.17,
    snoutPull: 0.16,
    jawTaper: 0.18,
    browRidge: 0.1,
    crownLift: 0.14,
  };
  headGroup.add(
    createToonPart(makeSculptedHead('conchelo', 0.19, 0.175, 0.195, headSculpt, 14, 10), pearlMat, {
      outlineColor: pal.outline,
    }),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'shell_chime',
    rx: 0.19,
    ry: 0.175,
    rz: 0.195,
    sculptOpts: headSculpt,
  });

  const earGeo = makeExtrudedShape('conchelo_earfin', makeFinEarShape(), 0.022, 0.01, 4);
  const earL = createToonPart(earGeo, shellMat, {
    name: 'ear_L',
    position: [0.16, 0.04, -0.02],
    rotation: [0.2, -0.2, 0.45],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(earGeo, shellMat, {
    name: 'ear_R',
    position: [-0.16, 0.04, -0.02],
    rotation: [0.2, Math.PI + 0.2, -0.45],
    outlineColor: pal.outline,
  });
  const topWaveFin = createToonPart(earGeo, deepMat, {
    position: [0, 0.18, -0.03],
    rotation: [0.15, Math.PI / 2, 1.35],
    scale: [1.0, 1.1, 1.0],
    outlineColor: pal.outline,
  });
  headGroup.add(earL, earR, topWaveFin);
  body.add(headGroup);

  // Braço direito erguido + braço esquerdo empunhando badalo/sino dourado
  const clapperArm = new THREE.Group();
  clapperArm.name = 'weaponArm';
  clapperArm.position.set(0.18, 0.38, 0.08);
  clapperArm.add(
    createToonPart(makeCapsule(0.034, 0.11, 3, 6), pearlMat, {
      position: [0.02, -0.04, 0.07],
      rotation: [0.95, 0, -0.25],
      outlineColor: pal.outline,
    }),
  );
  clapperArm.add(
    createToonPart(makeLatheBody('shell_bell_hand', [[0.01, 0.08], [0.08, 0.0], [0.045, -0.07], [0.01, -0.08]], 10), goldMat, {
      position: [0.04, -0.06, 0.18],
      outlineColor: pal.outline,
    }),
  );
  const armR = createToonPart(makeCapsule(0.032, 0.1, 3, 6), pearlMat, {
    name: 'arm_R',
    position: [-0.18, 0.36, 0.03],
    rotation: [0.3, 0, 0.6],
    outlineColor: pal.outline,
  });
  body.add(clapperArm, armR);

  const tailSegments = buildTailChain(
    body,
    'tail',
    2,
    [0, 0.12, -0.18],
    [0, 0.01, -0.1],
    0.062,
    shellMat,
    pal.outline,
  );

  const fxRing = createFxRing(pal.base);
  body.add(fxRing);
  spawnPoint.position.set(0.14, 0.42, 0.36);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: backShell,
    weaponArm: clapperArm,
    armL: clapperArm,
    armR,
    earL,
    earR,
    tailSegments,
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
  };
}

/** 4. Zunzal (`volt_glider`): acrobata-falcão voltaico com bico, asas varridas e cauda bifurcada */
export function buildVoltGlider({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#fef9c3', '#38bdf8');
  const hullMat = toonMat(pal.base);
  const trimMat = toonMat(pal.shadow);
  const bellyMat = toonMat(pal.highlight);
  const boltMat = toonMat(pal.glow, pal.glow, 0.45);

  // Garras de pouso estilizadas em Y = 0
  const clawGeo = makeCapsule(0.035, 0.1, 3, 6);
  const legL = createToonPart(clawGeo, trimMat, {
    position: [0.09, 0.08, 0.02],
    rotation: [0.2, 0, -0.15],
    outlineColor: pal.outline,
  });
  const legR = createToonPart(clawGeo, trimMat, {
    position: [-0.09, 0.08, 0.02],
    rotation: [0.2, 0, 0.15],
    outlineColor: pal.outline,
  });
  body.add(legL, legR);
  legs.push(legL, legR);

  // Tronco aerodinâmico em quilha esculpida
  const torsoGeo = makeSculptedLathe(
    'glider_torso',
    [
      [0.01, 0.0],
      [0.11, 0.04],
      [0.1, 0.16],
      [0.17, 0.3],
      [0.13, 0.41],
      [0.01, 0.44],
    ],
    (x, y, z) => [x * 0.92, y, z * 1.18 + (y > 0.22 ? 0.04 : 0)],
    12,
  );
  const torso = createToonPart(torsoGeo, hullMat, {
    position: [0, 0.12, 0],
    outlineColor: pal.outline,
  });
  body.add(torso);

  // Cabeça aerodinâmica de falcão com crista frontal, plumas laterais e bico projetado
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.61, 0.06);

  const headSculpt = {
    cheekFullness: 0.14,
    snoutPull: 0.28,
    jawTaper: 0.24,
    browRidge: 0.16,
    crownLift: 0.16,
  };
  headGroup.add(
    createToonPart(makeSculptedHead('zunzal', 0.175, 0.16, 0.2, headSculpt, 14, 10), bellyMat, {
      outlineColor: pal.outline,
    }),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'volt_glider',
    rx: 0.175,
    ry: 0.16,
    rz: 0.2,
    sculptOpts: headSculpt,
  });

  // Crista frontal de elmo + plumas laterais varridas para trás
  const crestFinGeo = makeExtrudedShape('zunzal_crest', makeFinEarShape(), 0.024, 0.01, 4);
  headGroup.add(
    createToonPart(crestFinGeo, hullMat, {
      position: [0, 0.16, 0.02],
      rotation: [-0.25, Math.PI / 2, 1.05],
      scale: [1.1, 1.0, 1.0],
      outlineColor: pal.outline,
    }),
  );
  for (const sx of [-1, 1]) {
    headGroup.add(
      createToonPart(crestFinGeo, trimMat, {
        position: [sx * 0.15, 0.02, -0.02],
        rotation: [0.1, sx > 0 ? -0.4 : Math.PI + 0.4, sx * 0.35],
        scale: [0.8, 0.85, 1],
        outlineColor: pal.outline,
      }),
    );
  }

  // Antenas-relâmpago varridas para trás
  const antGeo = makeTubeGeometry(
    'glider_ant_v2',
    [
      [0, 0, 0],
      [0.07, 0.13, -0.04],
      [0.14, 0.2, -0.18],
    ],
    0.022,
    8,
    5,
  );
  const earL = createToonPart(antGeo, boltMat, {
    name: 'ear_L',
    position: [0.08, 0.1, 0.02],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(antGeo, boltMat, {
    name: 'ear_R',
    position: [-0.08, 0.1, 0.02],
    scale: [-1, 1, 1],
    outlineColor: pal.outline,
  });
  headGroup.add(earL, earR);
  body.add(headGroup);

  // Asas manta amplas articuladas nos ombros
  const wingGeo = makeExtrudedShape('glider_wing_v2', makeMantaWingShape(), 0.03, 0.014, 5);
  const armL = new THREE.Group();
  armL.name = 'arm_L';
  armL.position.set(0.14, 0.45, 0.02);
  armL.add(
    createToonPart(wingGeo, trimMat, {
      position: [0.22, 0.03, -0.05],
      rotation: [Math.PI / 2 - 0.14, 0, -0.18],
      outlineColor: pal.outline,
    }),
  );
  const armR = new THREE.Group();
  armR.name = 'arm_R';
  armR.position.set(-0.14, 0.45, 0.02);
  armR.add(
    createToonPart(wingGeo, trimMat, {
      position: [-0.22, 0.03, -0.05],
      rotation: [Math.PI / 2 - 0.14, Math.PI, 0.18],
      outlineColor: pal.outline,
    }),
  );
  body.add(armL, armR);

  const tailSegments = buildTailChain(
    body,
    'tail',
    3,
    [0, 0.28, -0.18],
    [0, 0.02, -0.1],
    0.044,
    hullMat,
    pal.outline,
  );

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.48, 0.38);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: torso,
    weaponArm: armL,
    armL,
    armR,
    earL,
    earR,
    tailSegments,
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
  };
}
