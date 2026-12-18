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

function makeShieldCrescentShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.08, -0.15);
  s.quadraticCurveTo(0, -0.2, 0.08, -0.15);
  s.quadraticCurveTo(0.12, 0, 0.06, 0.17);
  s.quadraticCurveTo(0, 0.22, -0.06, 0.17);
  s.quadraticCurveTo(-0.12, 0, -0.08, -0.15);
  return s;
}

function makePlumeShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.08, 0.08, 0.11, 0.22, -0.04, 0.3);
  s.bezierCurveTo(-0.09, 0.2, -0.06, 0.08, 0, 0);
  return s;
}

function makeElfEarShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0.03);
  s.quadraticCurveTo(0.14, 0.07, 0.24, 0.11);
  s.quadraticCurveTo(0.14, -0.03, 0, -0.03);
  return s;
}

/** 5. Bumbatu (`vine_drummer`): xamã guerreiro com cabeça mascarada, tambor na cintura e baquetas */
export function buildVineDrummer({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#fef3c7', '#facc15');
  const leafMat = toonMat(pal.base);
  const woodMat = toonMat(pal.shadow);
  const skinMat = toonMat('#86efac');
  const drumMat = toonMat(pal.highlight);
  const strapMat = toonMat('#78350f');

  // Pernas robustas com tornozelos afinados em Y = 0
  const legGeo = makeSculptedLathe(
    'drummer_leg',
    [
      [0.01, 0.0],
      [0.09, 0.01],
      [0.075, 0.08],
      [0.095, 0.17],
      [0.01, 0.19],
    ],
    (x, y, z) => [x, y, z * 1.15 + (y < 0.06 ? 0.025 : 0)],
    10,
  );
  const legL = createToonPart(legGeo, woodMat, {
    position: [0.13, 0, 0],
    outlineColor: pal.outline,
  });
  const legR = createToonPart(legGeo, woodMat, {
    position: [-0.13, 0, 0],
    outlineColor: pal.outline,
  });
  body.add(legL, legR);
  legs.push(legL, legR);

  // Tronco forte com cintura e peito largo
  const torsoGeo = makeSculptedLathe(
    'drummer_torso',
    [
      [0.01, 0.0],
      [0.18, 0.02],
      [0.2, 0.14],
      [0.24, 0.26],
      [0.16, 0.34],
      [0.01, 0.35],
    ],
    (x, y, z) => [x * 1.08, y, z * 0.88],
    12,
  );
  body.add(
    createToonPart(torsoGeo, woodMat, {
      position: [0, 0.16, -0.02],
      outlineColor: pal.outline,
    }),
  );

  // Tambor de guerra suspenso à frente da cintura
  const drumGroup = new THREE.Group();
  drumGroup.name = 'CrestGroup';
  drumGroup.position.set(0, 0.24, 0.19);
  drumGroup.rotation.x = 0.22;
  const drumShellGeo = makeLatheBody(
    'drummer_war_drum',
    [
      [0.01, -0.08],
      [0.15, -0.07],
      [0.19, 0.0],
      [0.17, 0.09],
      [0.01, 0.1],
    ],
    12,
  );
  drumGroup.add(
    createToonPart(drumShellGeo, strapMat, {
      outlineColor: pal.outline,
    }),
  );
  drumGroup.add(
    createToonPart(makeBlob(0.16, 0.025, 0.16, 10, 5), drumMat, {
      position: [0, 0.095, 0],
      outline: false,
    }),
  );
  body.add(drumGroup);

  // Cabeça própria esculpida de xamã acima dos ombros + cocar de folhas
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.62, 0.02);

  const headSculpt = {
    cheekFullness: 0.18,
    snoutPull: 0.16,
    jawTaper: 0.08,
    browRidge: 0.14,
  };
  headGroup.add(
    createToonPart(makeSculptedHead('bumbatu', 0.2, 0.175, 0.19, headSculpt, 12, 9), skinMat, {
      outlineColor: pal.outline,
    }),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'vine_drummer',
    rx: 0.2,
    ry: 0.175,
    rz: 0.19,
    sculptOpts: headSculpt,
  });

  // Tiara tribal de madeira e crista de folhas
  const crownPlumeGeo = makeExtrudedShape('bumbatu_plume', makePlumeShape(), 0.024, 0.01, 4);
  for (const ang of [-0.4, 0, 0.4]) {
    headGroup.add(
      createToonPart(crownPlumeGeo, leafMat, {
        position: [Math.sin(ang) * 0.07, 0.14, -0.03],
        rotation: [-0.25, 0, -ang * 1.1],
        scale: [0.85, 0.85, 1],
        outlineColor: pal.outline,
      }),
    );
  }
  body.add(headGroup);

  // Braços musculosos segurando baquetas de bambu
  const buildMalletArm = (x: number, sideName: 'arm_L' | 'arm_R', sign: number) => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.45, 0.02);
    arm.add(
      createToonPart(makeCapsule(0.052, 0.12, 3, 7), skinMat, {
        position: [sign * 0.04, -0.05, 0.04],
        rotation: [0.55, 0, -sign * 0.45],
        outlineColor: pal.outline,
      }),
    );
    arm.add(
      createToonPart(makeCapsule(0.02, 0.22, 2, 6), strapMat, {
        position: [sign * 0.07, -0.06, 0.16],
        rotation: [1.15, 0, sign * 0.22],
        outlineColor: pal.outline,
      }),
    );
    arm.add(
      createToonPart(makeBlob(0.055, 0.055, 0.055, 7, 5), leafMat, {
        position: [sign * 0.03, -0.02, 0.27],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };
  const armL = buildMalletArm(0.24, 'arm_L', 1);
  const armR = buildMalletArm(-0.24, 'arm_R', -1);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.45, 0.4);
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

/** 6. Quartzico (`prism_sentinel`): autômato rúnico lapidado com elmo-visor ciclope e 3 escudos orbitais */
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

  // Pedestal rúnico octogonal em Y = 0
  const plinthGeo = makeLatheBody(
    'prism_plinth_v2',
    [
      [0.01, 0.0],
      [0.24, 0.01],
      [0.2, 0.07],
      [0.12, 0.11],
      [0.01, 0.12],
    ],
    8,
  );
  const plinth = createToonPart(plinthGeo, stoneMat, {
    outlineColor: pal.outline,
  });
  body.add(plinth);
  legs.push(plinth);

  // Torso lapidado em ampulheta facetada (8 lados)
  const torsoGeo = makeSculptedLathe(
    'prism_torso_v2',
    [
      [0.01, 0.0],
      [0.1, 0.05],
      [0.08, 0.15],
      [0.21, 0.3],
      [0.17, 0.38],
      [0.01, 0.41],
    ],
    (x, y, z) => [x * 1.05, y, z * 0.84],
    8,
  );
  body.add(
    createToonPart(torsoGeo, stoneMat, {
      position: [0, 0.13, 0],
      outlineColor: pal.outline,
    }),
  );

  // Cabeça/elmo cristalino pontudo + olho ciclope rúnico desenhado
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.58, 0.01);

  const headSculpt = {
    cheekFullness: 0.1,
    snoutPull: 0.12,
    jawTaper: 0.22,
    browRidge: 0.14,
    crownLift: 0.22,
  };
  headGroup.add(
    createToonPart(makeSculptedHead('quartzico', 0.18, 0.2, 0.18, headSculpt, 12, 9), crystalMat, {
      outlineColor: pal.outline,
    }),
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

  // Crista mineral lapidada no topo do elmo
  const crestGeo = makeExtrudedShape('prism_crest', makeShieldCrescentShape(), 0.036, 0.012, 4);
  headGroup.add(
    createToonPart(crestGeo, highlightMat, {
      position: [0, 0.22, -0.02],
      rotation: [0.15, Math.PI / 2, 0],
      scale: [0.9, 0.8, 0.9],
      outlineColor: pal.outline,
    }),
  );
  body.add(headGroup);

  // Gema rúnica no peito
  body.add(
    createToonPart(makeBlob(0.055, 0.075, 0.04, 6, 5), runeMat, {
      position: [0, 0.4, 0.16],
      outlineColor: pal.outline,
    }),
  );

  // 3 placas-escudo curvas orbitais
  const plateGroup = new THREE.Group();
  plateGroup.name = 'CrestGroup';
  plateGroup.position.set(0, 0.44, 0);
  const shieldGeo = makeExtrudedShape(
    'prism_shield_v2',
    makeShieldCrescentShape(),
    0.034,
    0.014,
    5,
  );
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    plateGroup.add(
      createToonPart(shieldGeo, highlightMat, {
        position: [Math.cos(angle) * 0.29, 0, Math.sin(angle) * 0.29],
        rotation: [0, -angle + Math.PI / 2, 0],
        outlineColor: pal.outline,
      }),
    );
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

/** 7. Birutim (`gale_harpist`): menestrel élfico com orelhas longas, cachecol e harpa com cordas */
export function buildGaleHarpist({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#f8fafc', '#fde047');
  const cloakMat = toonMat(pal.base);
  const trimMat = toonMat(pal.shadow);
  const headMat = toonMat(pal.highlight);
  const harpMat = toonMat(pal.glow, '#facc15', 0.35);

  // Manto em pétalas de vento ondulado em Y = 0
  const cloakGeo = makeSculptedLathe(
    'harpist_cloak_v3',
    [
      [0.01, 0.0],
      [0.24, 0.01],
      [0.21, 0.13],
      [0.12, 0.29],
      [0.14, 0.39],
      [0.09, 0.43],
      [0.01, 0.44],
    ],
    (x, y, z) => {
      const ang = Math.atan2(z, x);
      const pleat = y < 0.2 ? 1 + 0.1 * Math.cos(ang * 6) : 1;
      return [x * pleat, y, z * pleat * 0.94];
    },
    14,
  );
  const skirt = createToonPart(cloakGeo, cloakMat, {
    outlineColor: pal.outline,
  });
  body.add(skirt);
  legs.push(skirt);

  // Cachecol esvoaçante nos ombros (abaixo do queixo)
  const scarfGeo = getCachedGeometry('birutim:scarf', () => {
    const g = new THREE.TorusGeometry(0.14, 0.042, 6, 12);
    g.rotateX(Math.PI / 2.2);
    return g;
  });
  body.add(
    createToonPart(scarfGeo, trimMat, {
      position: [0, 0.435, 0.01],
      outlineColor: pal.outline,
    }),
  );

  // Cabeça élfica esculpida + orelhas longas varridas + rosto desenhado sereno
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.64, 0.02);

  const headSculpt = {
    cheekFullness: 0.15,
    snoutPull: 0.13,
    jawTaper: 0.21,
    browRidge: 0.09,
    crownLift: 0.08,
  };
  headGroup.add(
    createToonPart(makeSculptedHead('birutim', 0.175, 0.165, 0.175, headSculpt, 14, 10), headMat, {
      outlineColor: pal.outline,
    }),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'gale_harpist',
    rx: 0.175,
    ry: 0.165,
    rz: 0.175,
    sculptOpts: headSculpt,
  });

  const elfEarGeo = makeExtrudedShape('birutim_ear', makeElfEarShape(), 0.02, 0.009, 4);
  const earL = createToonPart(elfEarGeo, headMat, {
    name: 'ear_L',
    position: [0.16, 0.03, -0.02],
    rotation: [0.1, -0.3, 0.2],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(elfEarGeo, headMat, {
    name: 'ear_R',
    position: [-0.16, 0.03, -0.02],
    rotation: [0.1, Math.PI + 0.3, -0.2],
    outlineColor: pal.outline,
  });
  const plumeGeo = makeExtrudedShape('harpist_plume_v2', makePlumeShape(), 0.022, 0.01, 4);
  const plume = createToonPart(plumeGeo, trimMat, {
    position: [0, 0.16, -0.05],
    rotation: [-0.45, Math.PI / 2, 0],
    outlineColor: pal.outline,
  });
  headGroup.add(earL, earR, plume);
  body.add(headGroup);

  // Harpa crescente dourada com cordas finas no braço esquerdo
  const harpArm = new THREE.Group();
  harpArm.name = 'arm_L';
  harpArm.position.set(0.22, 0.42, 0.08);
  const harpGeo = makeTubeGeometry(
    'birutim_harp_v2',
    [
      [0, -0.15, 0],
      [0.09, -0.05, 0.05],
      [0.1, 0.09, 0.05],
      [-0.01, 0.17, 0],
    ],
    0.024,
    10,
    6,
  );
  harpArm.add(
    createToonPart(harpGeo, harpMat, {
      outlineColor: pal.outline,
    }),
  );
  const stringGeo = makeCapsule(0.005, 0.21, 2, 4);
  for (const sx of [0.02, 0.05]) {
    harpArm.add(
      createToonPart(stringGeo, headMat, {
        position: [sx, 0.01, 0.025],
        outline: false,
      }),
    );
  }
  body.add(harpArm);

  const armR = createToonPart(makeCapsule(0.034, 0.12, 3, 7), trimMat, {
    name: 'arm_R',
    position: [-0.18, 0.37, 0.05],
    rotation: [0.25, 0, 0.55],
    outlineColor: pal.outline,
  });
  body.add(armR);

  const tailSegments = buildTailChain(
    body,
    'tail',
    3,
    [0, 0.4, -0.14],
    [0, -0.03, -0.09],
    0.04,
    trimMat,
    pal.outline,
  );

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0.18, 0.44, 0.36);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: plume,
    weaponArm: harpArm,
    armL: harpArm,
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

/** 8. Nevoar (`mist_guardian`): oráculo encapuzado da garoa com xale de névoa, auréola dorsal e mangas fluidas */
export function buildMistGuardian({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const pal = buildPalette(primaryColor, accentColor, '#dbeafe', '#7dd3fc');
  const mistMat = toonMat(pal.base);
  const deepMat = toonMat(pal.shadow);
  const cloudMat = toonMat(pal.highlight);
  const haloMat = toonMat(pal.glow, pal.glow, 0.55);

  // Poça de orvalho com ondulação em Y = 0
  const poolGeo = makeSculptedLathe(
    'mist_pool_v2',
    [
      [0.01, 0.0],
      [0.3, 0.01],
      [0.28, 0.06],
      [0.2, 0.08],
      [0.01, 0.08],
    ],
    (x, y, z) => {
      const ang = Math.atan2(z, x);
      const r = 1 + 0.08 * Math.sin(ang * 5);
      return [x * r, y, z * r];
    },
    14,
  );
  const basePool = createToonPart(poolGeo, deepMat, {
    outlineColor: pal.outline,
  });
  body.add(basePool);
  legs.push(basePool);

  // Manto em sino com cintura alta e dobras esculpidas
  const mantleGeo = makeSculptedLathe(
    'mist_mantle_v3',
    [
      [0.01, 0.0],
      [0.25, 0.02],
      [0.22, 0.15],
      [0.14, 0.27],
      [0.17, 0.36],
      [0.01, 0.38],
    ],
    (x, y, z) => {
      const ang = Math.atan2(z, x);
      const fold = 1 + 0.08 * Math.cos(ang * 6);
      return [x * fold, y, z * fold];
    },
    14,
  );
  body.add(
    createToonPart(mantleGeo, mistMat, {
      position: [0, 0.06, 0],
      outlineColor: pal.outline,
    }),
  );

  // Xale esculpido de nuvem ondulado (abaixo do rosto)
  const shawlGeo = makeSculptedLathe(
    'mist_shawl',
    [
      [0.11, 0.0],
      [0.24, 0.02],
      [0.21, 0.08],
      [0.11, 0.1],
    ],
    (x, y, z) => {
      const ang = Math.atan2(z, x);
      const puff = 1 + 0.18 * Math.cos(ang * 6);
      return [x * puff, y + 0.015 * Math.sin(ang * 6), z * puff];
    },
    14,
  );
  body.add(
    createToonPart(shawlGeo, cloudMat, {
      position: [0, 0.37, 0],
      outlineColor: pal.outline,
    }),
  );

  // Cabeça esculpida dentro de capuz de gota + orelhas caídas
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.63, 0.02);

  const headSculpt = {
    cheekFullness: 0.17,
    snoutPull: 0.12,
    jawTaper: 0.16,
    browRidge: 0.09,
    crownLift: 0.18,
  };
  headGroup.add(
    createToonPart(makeSculptedHead('nevoar', 0.185, 0.18, 0.185, headSculpt, 14, 10), mistMat, {
      outlineColor: pal.outline,
    }),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'mist_guardian',
    rx: 0.185,
    ry: 0.18,
    rz: 0.185,
    sculptOpts: headSculpt,
  });

  // Orelhas de gota fluidas nas laterais do capuz
  const earGeo = makeExtrudedShape('nevoar_drop', makePlumeShape(), 0.024, 0.01, 4);
  const earL = createToonPart(earGeo, cloudMat, {
    name: 'ear_L',
    position: [0.16, 0.04, -0.02],
    rotation: [0.2, 0, -2.35],
    scale: [0.85, 0.85, 1],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(earGeo, cloudMat, {
    name: 'ear_R',
    position: [-0.16, 0.04, -0.02],
    rotation: [0.2, 0, 2.35],
    scale: [-0.85, 0.85, 1],
    outlineColor: pal.outline,
  });
  headGroup.add(earL, earR);
  body.add(headGroup);

  // Auréola celeste atrás dos ombros (deslocada para trás para nunca atravessar o rosto)
  const haloGeo = getCachedGeometry('mist:halo_v2', () => {
    const g = new THREE.TorusGeometry(0.24, 0.026, 6, 16);
    return g;
  });
  const halo = createToonPart(haloGeo, haloMat, {
    name: 'CrestGroup',
    position: [0, 0.56, -0.2],
    rotation: [0.25, 0, 0],
    outline: false,
  });
  body.add(halo);

  // Mangas amplas fluidas
  const sleeveGeo = makeSculptedLathe(
    'mist_sleeve',
    [
      [0.01, 0.0],
      [0.09, 0.02],
      [0.07, 0.12],
      [0.045, 0.22],
      [0.01, 0.24],
    ],
    (x, y, z) => [x, y, z],
    10,
  );
  const armL = createToonPart(sleeveGeo, cloudMat, {
    name: 'arm_L',
    position: [0.22, 0.44, 0.03],
    rotation: [0.25, 0, -2.2],
    outlineColor: pal.outline,
  });
  const armR = createToonPart(sleeveGeo, cloudMat, {
    name: 'arm_R',
    position: [-0.22, 0.44, 0.03],
    rotation: [0.25, 0, 2.2],
    outlineColor: pal.outline,
  });
  body.add(armL, armR);

  const tailSegments = buildTailChain(
    body,
    'tail',
    2,
    [0, 0.12, -0.22],
    [0, 0.02, -0.11],
    0.068,
    mistMat,
    pal.outline,
  );

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.position.set(0, 0.48, 0.36);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: halo,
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
