import * as THREE from 'three';
import { makeSculptedMitten, makeTaperedTube } from '../anatomyParts';
import {
  createDrawnFaceRig,
  createFxRing,
  createToonPart,
  makeBlob,
  makeCapsule,
  makeExtrudedShape,
  makeSculptedHead,
  makeSculptedLathe,
  toonMat,
  type CreaturePalette,
  type ModelBuildContext,
  type ModelBuildOutput,
} from '../modelUtils';

function makeSealRibbonShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.045, 0.045);
  s.lineTo(0.045, 0.045);
  s.lineTo(0.048, -0.068);
  s.lineTo(0.014, -0.04);
  s.lineTo(-0.018, -0.072);
  s.lineTo(-0.048, -0.042);
  s.closePath();
  return s;
}

function makeQuillFeatherShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.038, 0.08, 0.014, 0.175);
  s.quadraticCurveTo(-0.014, 0.135, -0.024, 0.055);
  s.closePath();
  return s;
}

function makeNotebookCoverShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.078, -0.092);
  s.lineTo(0.078, -0.092);
  s.lineTo(0.078, 0.092);
  s.lineTo(-0.078, 0.092);
  s.closePath();
  return s;
}

/** Pactário (`pact_scribe`): escrivão-viajante com chapéu plano roxo/ouro, gola recortada 360°, pena e caderno */
export function buildPactScribe({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncapacitated = primaryColor === '#64748b';
  const pal: CreaturePalette = {
    base: isIncapacitated ? primaryColor : '#221B46',
    shadow: isIncapacitated ? '#475569' : '#4E2F82',
    highlight: isIncapacitated ? '#cbd5e1' : '#EFEAD8',
    glow: isIncapacitated ? '#94a3b8' : accentColor || '#E8B923',
    outline: '#181426',
  };

  const coatMat = toonMat(pal.base, undefined, 0.5, true);
  const violetMat = toonMat(pal.shadow, undefined, 0.5, true);
  const creamMat = toonMat(pal.highlight, undefined, 0.5, true);
  const leatherMat = toonMat(
    isIncapacitated ? '#475569' : '#5D3321',
    undefined,
    0.5,
    true,
  );
  const goldMat = toonMat(
    pal.glow,
    isIncapacitated ? '#64748b' : '#FACC15',
    isIncapacitated ? 0.18 : 0.3,
    true,
  );

  // Botas marrom couro e pernas assentadas exatamente em Y = 0
  const bootGeo = makeSculptedLathe(
    'pactario_boot_v3',
    [
      [0.01, 0.0],
      [0.074, 0.008],
      [0.068, 0.055],
      [0.052, 0.095],
      [0.01, 0.105],
    ],
    (x, y, z) => [x * 0.9, y, z * 1.24],
    7,
  );
  const legGeo = makeCapsule(0.036, 0.12, 3, 6);

  for (const [idx, sx] of [-1, 1].entries()) {
    const legPivot = new THREE.Group();
    legPivot.name = `leg_${idx + 1}`;
    legPivot.position.set(sx * 0.098, 0.22, 0);

    legPivot.add(
      createToonPart(legGeo, coatMat, {
        position: [0, -0.075, 0],
        outlineColor: pal.outline,
      }),
    );
    legPivot.add(
      createToonPart(bootGeo, leatherMat, {
        position: [0, -0.22, 0.02],
        rotation: [0, sx * 0.06, 0],
        outlineColor: pal.outline,
      }),
    );
    body.add(legPivot);
    legs.push(legPivot);
  }

  // Sobretudo longo em Índigo Escuro
  const coatGeo = makeSculptedLathe(
    'pactario_coat_v3',
    [
      [0.01, 0.0],
      [0.19, 0.015],
      [0.172, 0.14],
      [0.142, 0.27],
      [0.155, 0.37],
      [0.125, 0.435],
      [0.01, 0.445],
    ],
    (x, y, z) => [x * 1.04, y, z * 0.88],
    8,
  );
  body.add(
    createToonPart(coatGeo, coatMat, {
      position: [0, 0.17, 0],
      outlineColor: pal.outline,
    }),
  );

  // Gola recortada em 8 lobos limpos 360° (Roxo Violeta) + broche plano Ouro Vivo
  const collarBaseGeo = makeBlob(0.168, 0.036, 0.148, 8, 5);
  body.add(
    createToonPart(collarBaseGeo, violetMat, {
      position: [0, 0.578, -0.004],
      outlineColor: pal.outline,
    }),
  );
  const lobeGeo = makeBlob(0.056, 0.022, 0.054, 6, 4);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    body.add(
      createToonPart(lobeGeo, violetMat, {
        position: [Math.sin(ang) * 0.148, 0.562, Math.cos(ang) * 0.132],
        rotation: [0.22 * Math.cos(ang), ang, -0.22 * Math.sin(ang)],
        outlineColor: pal.outline,
      }),
    );
  }
  const broochGeo = makeBlob(0.034, 0.036, 0.016, 6, 4);
  body.add(
    createToonPart(broochGeo, goldMat, {
      position: [0, 0.568, 0.154],
      outlineColor: pal.outline,
    }),
  );

  // Fita de selo creme com lacre dourado na frente do casaco (PactSealAccessory)
  const sealRibbonPivot = new THREE.Group();
  sealRibbonPivot.name = 'PactSealAccessory';
  sealRibbonPivot.position.set(-0.075, 0.405, 0.135);
  const sealRibbonGeo = makeExtrudedShape(
    'pactario_seal_ribbon_v3',
    makeSealRibbonShape(),
    0.012,
    0.003,
    1,
  );
  sealRibbonPivot.add(
    createToonPart(sealRibbonGeo, creamMat, {
      position: [0, -0.045, 0],
      outlineColor: pal.outline,
    }),
  );
  sealRibbonPivot.add(
    createToonPart(makeBlob(0.026, 0.026, 0.014, 6, 4), goldMat, {
      position: [0, 0, 0.014],
      outlineColor: pal.outline,
    }),
  );
  body.add(sealRibbonPivot);

  // Cabeça Creme Claro + chapéu horizontal plano em Roxo Violeta com fita Ouro Vivo
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.745, 0.012);

  const headSculpt = {
    cheekFullness: 0.08,
    snoutPull: 0.03,
    jawTaper: 0.2,
    browRidge: 0.06,
    crownLift: 0.06,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('pactario_head_v3', 0.156, 0.162, 0.152, headSculpt, 8, 6),
      creamMat,
      { outlineColor: pal.outline },
    ),
  );

  // Chapéu horizontal reto com copa cilíndrica fechada (sem z-fighting polar)
  const hatBrimGeo = makeSculptedLathe(
    'pactario_hat_brim_v3',
    [
      [0.01, 0.0],
      [0.145, 0.0],
      [0.242, 0.006],
      [0.248, 0.02],
      [0.15, 0.026],
      [0.01, 0.026],
    ],
    undefined,
    10,
  );
  headGroup.add(
    createToonPart(hatBrimGeo, violetMat, {
      position: [0, 0.088, 0],
      outlineColor: pal.outline,
    }),
  );

  const hatCrownGeo = makeSculptedLathe(
    'pactario_hat_crown_v3',
    [
      [0.01, 0.0],
      [0.152, 0.004],
      [0.148, 0.082],
      [0.132, 0.104],
      [0.06, 0.112],
      [0.0, 0.114],
    ],
    undefined,
    10,
  );
  headGroup.add(
    createToonPart(hatCrownGeo, violetMat, {
      position: [0, 0.11, 0],
      outlineColor: pal.outline,
    }),
  );

  const hatBandGeo = makeSculptedLathe(
    'pactario_hat_band_v3',
    [
      [0.144, 0.0],
      [0.156, 0.002],
      [0.155, 0.028],
      [0.144, 0.03],
    ],
    undefined,
    10,
  );
  headGroup.add(
    createToonPart(hatBandGeo, goldMat, {
      position: [0, 0.112, 0],
      outlineColor: pal.outline,
    }),
  );

  const earGeo = makeBlob(0.026, 0.036, 0.02, 5, 4);
  for (const sx of [-1, 1]) {
    headGroup.add(
      createToonPart(earGeo, creamMat, {
        position: [sx * 0.154, -0.01, 0],
        outlineColor: pal.outline,
      }),
    );
  }

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'pact_scribe',
    rx: 0.156,
    ry: 0.162,
    rz: 0.152,
    sculptOpts: headSculpt,
    phiSpan: 1.44,
    thetaStart: Math.PI * 0.27,
    thetaLength: Math.PI * 0.48,
    offsetY: -0.014,
    offsetZ: 0.01,
    pad: 1.055,
  });
  body.add(headGroup);

  // Braços em pose A aberta com luvas Ouro Vivo
  const cuffGeo = makeBlob(0.044, 0.028, 0.044, 6, 4);
  const mittenGeo = makeSculptedMitten('pactario_hand_v3', 0.044, 0.084, 0.042, 1);

  const armL = new THREE.Group();
  armL.name = 'arm_L';
  armL.position.set(0.165, 0.53, 0.01);
  armL.add(
    createToonPart(
      makeTaperedTube(
        'pactario_arm_v3_L',
        [
          [0, 0, 0],
          [0.065, -0.1, 0.035],
          [0.09, -0.19, 0.08],
        ],
        {
          radiusStart: 0.038,
          radiusEnd: 0.044,
          tubularSegs: 5,
          radialSegs: 6,
          outwardNormals: true,
        },
      ),
      coatMat,
      { outlineColor: pal.outline },
    ),
  );
  armL.add(
    createToonPart(cuffGeo, violetMat, {
      position: [0.086, -0.17, 0.072],
      outlineColor: pal.outline,
    }),
  );
  armL.add(
    createToonPart(mittenGeo, goldMat, {
      position: [0.096, -0.215, 0.095],
      rotation: [1.05, 0.18, -0.22],
      outlineColor: pal.outline,
    }),
  );

  // Caderno de Campo retangular na mão esquerda (capa marrom + página creme)
  const notebookGroup = new THREE.Group();
  notebookGroup.name = 'FieldNotebook';
  notebookGroup.position.set(0.115, -0.205, 0.135);
  notebookGroup.rotation.set(-0.22, -0.35, 0.08);
  const coverGeo = makeExtrudedShape(
    'pactario_notebook_cover_v3',
    makeNotebookCoverShape(),
    0.018,
    0.004,
    1,
  );
  notebookGroup.add(
    createToonPart(coverGeo, leatherMat, {
      outlineColor: pal.outline,
    }),
  );
  const pageGeo = makeExtrudedShape(
    'pactario_notebook_page_v3',
    makeNotebookCoverShape(),
    0.012,
    0.002,
    1,
  );
  notebookGroup.add(
    createToonPart(pageGeo, creamMat, {
      position: [0, 0, 0.014],
      scale: [0.85, 0.88, 1],
      outlineColor: pal.outline,
    }),
  );
  armL.add(notebookGroup);

  const armR = new THREE.Group();
  armR.name = 'arm_R';
  armR.position.set(-0.165, 0.53, 0.01);
  armR.add(
    createToonPart(
      makeTaperedTube(
        'pactario_arm_v3_R',
        [
          [0, 0, 0],
          [-0.065, -0.1, 0.035],
          [-0.09, -0.19, 0.08],
        ],
        {
          radiusStart: 0.038,
          radiusEnd: 0.044,
          tubularSegs: 5,
          radialSegs: 6,
          outwardNormals: true,
        },
      ),
      coatMat,
      { outlineColor: pal.outline },
    ),
  );
  armR.add(
    createToonPart(cuffGeo, violetMat, {
      position: [-0.086, -0.17, 0.072],
      outlineColor: pal.outline,
    }),
  );
  armR.add(
    createToonPart(mittenGeo, goldMat, {
      position: [-0.096, -0.215, 0.095],
      rotation: [1.05, -0.18, 0.22],
      scale: [-1, 1, 1],
      outlineColor: pal.outline,
    }),
  );

  // Pena erguida na mão direita (haste Ouro Vivo + pluma Creme Claro)
  const quillShaftGeo = makeCapsule(0.011, 0.145, 2, 5);
  armR.add(
    createToonPart(quillShaftGeo, goldMat, {
      position: [-0.105, -0.125, 0.11],
      rotation: [0.12, 0, 0.08],
      outlineColor: pal.outline,
    }),
  );
  const quillPlumeGeo = makeExtrudedShape(
    'pactario_quill_plume_v3',
    makeQuillFeatherShape(),
    0.01,
    0.002,
    1,
  );
  armR.add(
    createToonPart(quillPlumeGeo, creamMat, {
      position: [-0.112, -0.048, 0.12],
      rotation: [0.12, 0.18, 0.08],
      outlineColor: pal.outline,
    }),
  );

  body.add(armL, armR);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);

  spawnPoint.position.set(-0.14, 0.42, 0.34);
  body.add(spawnPoint);

  return {
    head: headGroup,
    accessory: sealRibbonPivot,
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
