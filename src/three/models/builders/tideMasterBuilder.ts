import * as THREE from 'three';
import {
  createDrawnFaceRig,
  createFxRing,
  createToonPart,
  makeBlob,
  makeCapsule,
  makeSculptedHead,
  makeSculptedLathe,
  toonMat,
  type CreaturePalette,
  type ModelBuildContext,
  type ModelBuildOutput,
} from '../modelUtils';

export function buildTideMaster({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncapacitated = primaryColor === '#64748b';
  const pal: CreaturePalette = {
    base: isIncapacitated ? primaryColor : '#1B4A6B',
    shadow: isIncapacitated ? '#475569' : '#0F2C42',
    highlight: isIncapacitated ? '#cbd5e1' : '#7EE2D8',
    glow: isIncapacitated ? '#94a3b8' : accentColor || '#2ABDB4',
    outline: '#102230',
  };

  const oceanMat = toonMat(pal.base, undefined, 0.5, true);
  const deepInnerMat = toonMat(pal.shadow, undefined, 0.5, true);
  const waveMat = toonMat(pal.glow, undefined, 0.45, true);
  const seafoamMat = toonMat(pal.highlight, undefined, 0.48, true);
  const waterFacetMat = toonMat(isIncapacitated ? '#64748b' : '#2E98A8', undefined, 0.48, true);
  const shellGoldMat = toonMat(isIncapacitated ? '#64748b' : '#F3D794', undefined, 0.45, true);
  const pearlMat = toonMat(isIncapacitated ? '#cbd5e1' : '#F1F5F9', undefined, 0.45, true);
  const woodMat = toonMat(isIncapacitated ? '#475569' : '#825435', undefined, 0.5, true);
  const waterGlowMat = new THREE.MeshBasicMaterial({
    color: '#67E8F9',
    transparent: true,
    opacity: 0.88,
  });

  // Botas marrons e pernas
  const bootGeo = makeSculptedLathe(
    'marulhinho_boot_v1',
    [
      [0.01, 0.0],
      [0.075, 0.008],
      [0.068, 0.06],
      [0.052, 0.11],
      [0.01, 0.12],
    ],
    (x, y, z) => [x * 0.92, y, z * 1.25],
    7,
  );
  const legGeo = makeCapsule(0.04, 0.13, 3, 6);

  for (const [idx, sx] of [-1, 1].entries()) {
    const legPivot = new THREE.Group();
    legPivot.name = `leg_${idx + 1}`;
    legPivot.position.set(sx * 0.098, 0.22, 0);

    legPivot.add(
      createToonPart(legGeo, oceanMat, {
        position: [0, -0.05, 0],
        outlineColor: pal.outline,
      }),
      createToonPart(bootGeo, woodMat, {
        position: [0, -0.22, 0.015],
        outlineColor: pal.outline,
      }),
    );
    legs.push(legPivot);
    body.add(legPivot);
  }

  // Túnica Azul Oceano aberta em V invertido revelando camisa escura + borda dourada
  const torsoGroup = new THREE.Group();
  torsoGroup.name = 'marulhinho_torso';

  const innerShirtGeo = makeSculptedLathe(
    'marulhinho_inner_shirt_v1',
    [
      [0.01, 0.0],
      [0.165, 0.02],
      [0.15, 0.16],
      [0.135, 0.28],
      [0.08, 0.35],
      [0.01, 0.36],
    ],
    (x, y, z) => [x * 1.02, y, z * 0.88],
    8,
  );
  torsoGroup.add(
    createToonPart(innerShirtGeo, deepInnerMat, {
      position: [0, 0.24, 0],
      outlineColor: pal.outline,
    }),
  );

  // Painéis esquerdo e direito do casaco oceano com borda dourada
  for (const sx of [-1, 1]) {
    const flapGeo = new THREE.BoxGeometry(0.115, 0.26, 0.18);
    torsoGroup.add(
      createToonPart(flapGeo, oceanMat, {
        position: [sx * 0.095, 0.35, -0.005],
        rotation: [0, 0, sx * -0.14],
        outlineColor: pal.outline,
      }),
    );
    // Friso dourado na abertura em V invertido e barra inferior
    torsoGroup.add(
      createToonPart(new THREE.BoxGeometry(0.018, 0.25, 0.025), shellGoldMat, {
        position: [sx * 0.052, 0.35, 0.098],
        rotation: [0, 0, sx * -0.2],
        outlineColor: pal.outline,
      }),
      createToonPart(new THREE.BoxGeometry(0.115, 0.02, 0.185), shellGoldMat, {
        position: [sx * 0.098, 0.228, -0.005],
        rotation: [0, 0, sx * -0.14],
        outlineColor: pal.outline,
      }),
    );
  }

  // Gola de espuma de onda em duas camadas (#2ABDB4 base + #7EE2D8 crista enrolada)
  const collarBaseGeo = makeSculptedLathe(
    'marulhinho_wave_collar_base_v2',
    [
      [0.08, 0.0],
      [0.21, 0.05],
      [0.245, 0.11],
      [0.20, 0.16],
      [0.10, 0.18],
    ],
    (x, y, z) => [x * 1.08, y, z * 1.02],
    8,
  );
  torsoGroup.add(
    createToonPart(collarBaseGeo, waveMat, {
      position: [0, 0.425, -0.01],
      outlineColor: pal.outline,
    }),
  );

  // Crista alta de espuma Aqua Claro ao redor do pescoço/ombros
  for (let k = 0; k < 7; k++) {
    const ang = -Math.PI * 0.72 + (k / 6) * Math.PI * 1.44;
    const cx = Math.sin(ang) * 0.185;
    const cz = -Math.cos(ang) * 0.165;
    torsoGroup.add(
      createToonPart(makeBlob(0.062, 0.055, 0.056, 5, 4), seafoamMat, {
        position: [cx, 0.565 + Math.abs(Math.cos(ang)) * 0.02, cz],
        outlineColor: pal.outline,
      }),
    );
  }

  // Broche de concha perolada com detalhe dourado no centro do peito
  const shellGroup = new THREE.Group();
  shellGroup.position.set(0, 0.485, 0.142);
  shellGroup.add(
    createToonPart(new THREE.ConeGeometry(0.042, 0.05, 6), pearlMat, {
      rotation: [Math.PI, 0, 0],
      scale: [1.15, 1, 0.55],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.SphereGeometry(0.015, 5, 5), shellGoldMat, {
      position: [0, -0.016, 0.015],
      outlineColor: pal.outline,
    }),
  );
  torsoGroup.add(shellGroup);

  // Capa de onda nas costas com barra aqua claro ondulada
  const capeGeo = makeBlob(0.185, 0.25, 0.04, 6, 6);
  torsoGroup.add(
    createToonPart(capeGeo, waveMat, {
      position: [0, 0.37, -0.125],
      rotation: [0.16, 0, 0],
      outlineColor: pal.outline,
    }),
  );
  for (const cx of [-0.11, -0.04, 0.04, 0.11]) {
    torsoGroup.add(
      createToonPart(makeBlob(0.052, 0.036, 0.028, 5, 4), seafoamMat, {
        position: [cx, 0.22, -0.155],
        outlineColor: pal.outline,
      }),
    );
  }

  body.add(torsoGroup);

  // Cabeça facetada de água + placas superiores oceano + barbatanas laterais
  const headGroup = new THREE.Group();
  headGroup.name = 'marulhinho_head';
  headGroup.position.set(0, 0.62, 0);

  const headGeo = makeSculptedHead(
    'marulhinho_head_v1',
    0.19,
    0.18,
    0.185,
    { cheekFullness: 0.2, crownLift: 0.12, jawTaper: 0.08 },
    9,
    6,
  );
  headGroup.add(createToonPart(headGeo, waterFacetMat, { outlineColor: pal.outline }));

  // Placas d'água no topo/trás da cabeça
  headGroup.add(
    createToonPart(makeBlob(0.145, 0.075, 0.145, 6, 4), seafoamMat, {
      position: [0, 0.142, -0.01],
      outlineColor: pal.outline,
    }),
    createToonPart(makeBlob(0.135, 0.085, 0.125, 6, 4), oceanMat, {
      position: [0, 0.07, -0.1],
      outlineColor: pal.outline,
    }),
  );

  // Barbatanas pequenas nas têmporas/bochechas
  const finGeo = new THREE.ConeGeometry(0.032, 0.068, 3);
  for (const sx of [-1, 1]) {
    headGroup.add(
      createToonPart(finGeo, waveMat, {
        position: [sx * 0.188, 0.01, -0.025],
        rotation: [0, 0, sx * -1.2],
        outlineColor: pal.outline,
      }),
    );
  }

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'tide_master',
    rx: 0.16,
    ry: 0.165,
    rz: 0.155,
    phiSpan: 1.45,
    thetaStart: Math.PI * 0.32,
    thetaLength: Math.PI * 0.42,
    offsetY: -0.02,
    offsetZ: 0.012,
    pad: 1.05,
  });

  body.add(headGroup);

  // Braços com punhos dourados e barbatanas de antebraço
  const armR = new THREE.Group();
  armR.name = 'arm_R';
  armR.position.set(0.19, 0.52, 0.02);

  const sleeveGeo = makeCapsule(0.045, 0.14, 3, 6);
  armR.add(
    createToonPart(sleeveGeo, oceanMat, {
      position: [0.03, -0.06, 0],
      rotation: [0, 0, -0.2],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.CylinderGeometry(0.048, 0.048, 0.02, 8), shellGoldMat, {
      position: [0.052, -0.125, 0.015],
      rotation: [0, 0, -0.2],
      outlineColor: pal.outline,
    }),
    createToonPart(finGeo, waveMat, {
      position: [0.082, -0.095, -0.01],
      rotation: [0, 0, -1.05],
      outlineColor: pal.outline,
    }),
    createToonPart(makeBlob(0.042, 0.042, 0.042, 4, 3), seafoamMat, {
      position: [0.06, -0.16, 0.03],
      outlineColor: pal.outline,
    }),
  );

  // Cajado torto de madeira com gancho superior, cristal e órbita de água
  const staffGroup = new THREE.Group();
  staffGroup.name = 'marulhinho_staff';
  const staffCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.01, -0.34, 0),
    new THREE.Vector3(-0.015, -0.1, 0.01),
    new THREE.Vector3(0.015, 0.14, -0.01),
    new THREE.Vector3(-0.01, 0.34, 0.01),
    new THREE.Vector3(0.05, 0.45, 0.02),
    new THREE.Vector3(0.095, 0.42, 0.02),
    new THREE.Vector3(0.075, 0.35, 0.01),
  ]);
  const crookedPoleGeo = new THREE.TubeGeometry(staffCurve, 14, 0.017, 6, false);
  staffGroup.add(
    createToonPart(crookedPoleGeo, woodMat, {
      outlineColor: pal.outline,
    }),
  );

  // Cristal d'água e anel líquido inclinado com gotículas
  const crystalGeo = new THREE.OctahedronGeometry(0.046, 0);
  const crystalMesh = new THREE.Mesh(crystalGeo, waterGlowMat);
  crystalMesh.position.set(0.035, 0.34, 0.02);
  crystalMesh.scale.set(0.85, 1.35, 0.85);
  staffGroup.add(crystalMesh);

  const splashRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.013, 6, 14),
    waterGlowMat,
  );
  splashRing.position.set(0.035, 0.33, 0.02);
  splashRing.rotation.set(0.95, 0.35, 0.25);
  staffGroup.add(splashRing);

  const dropletGeo = new THREE.SphereGeometry(0.014, 5, 5);
  for (const [dx, dy, dz] of [
    [-0.055, 0.36, 0.04],
    [0.115, 0.31, -0.01],
  ] as const) {
    const drop = new THREE.Mesh(dropletGeo, waterGlowMat);
    drop.position.set(dx, dy, dz);
    staffGroup.add(drop);
  }

  staffGroup.position.set(0.09, -0.15, 0.12);
  staffGroup.rotation.set(0.14, 0, -0.08);
  armR.add(staffGroup);

  // Braço esquerdo com punho dourado e barbatana
  const armL = new THREE.Group();
  armL.name = 'arm_L';
  armL.position.set(-0.19, 0.52, 0.02);
  armL.add(
    createToonPart(sleeveGeo, oceanMat, {
      position: [-0.03, -0.06, 0],
      rotation: [0, 0, 0.2],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.CylinderGeometry(0.048, 0.048, 0.02, 8), shellGoldMat, {
      position: [-0.052, -0.125, 0.015],
      rotation: [0, 0, 0.2],
      outlineColor: pal.outline,
    }),
    createToonPart(finGeo, waveMat, {
      position: [-0.082, -0.095, -0.01],
      rotation: [0, 0, 1.05],
      outlineColor: pal.outline,
    }),
    createToonPart(makeBlob(0.042, 0.042, 0.042, 4, 3), seafoamMat, {
      position: [-0.06, -0.16, 0.03],
      outlineColor: pal.outline,
    }),
  );

  body.add(armR, armL);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);

  spawnPoint.position.set(0.08, 0.5, 0.35);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: torsoGroup,
    accessory: staffGroup,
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
