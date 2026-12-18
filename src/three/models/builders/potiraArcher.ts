import * as THREE from 'three';
import { makeSculptedMitten, makeTaperedTube } from '../anatomyParts';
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

/**
 * Potira (`forest_archer`): arqueiro masculino de inspiração Tupi-Guarani.
 * Fidelidade à folha oficial: pele Tan Natural (#C48B5C), cabelo com rabo de cavalo
 * Índigo Escuro (#30204E), faixa frontal trançada Lavanda (#B9A5E8), túnica
 * Verde Floresta (#2F6B43) com gola/mangas Roxo Guardião (#5B3A92), detalhe frontal
 * terroso e fecho Ouro Vivo (#E8A317), cinto índigo com fivela dourada, aljava com
 * 3 flechas atrás do ombro direito, braçadeiras e botas altas Marrom Couro (#6B3E26),
 * e arco recurvo na mão esquerda (+X) com flecha acoplável para puxada/disparo.
 */
export function buildPotiraArcher({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncapacitated = primaryColor === '#64748b';
  const pal: CreaturePalette = {
    base: isIncapacitated ? primaryColor : '#2F6B43',
    shadow: isIncapacitated ? '#475569' : '#5B3A92',
    highlight: isIncapacitated ? '#cbd5e1' : '#C48B5C',
    glow: isIncapacitated ? '#94a3b8' : accentColor || '#E8A317',
    outline: '#181426',
  };

  const tunicMat = toonMat(pal.base, undefined, 0.5, true);
  const violetMat = toonMat(pal.shadow, undefined, 0.5, true);
  const skinMat = toonMat(pal.highlight, undefined, 0.5, true);
  const indigoMat = toonMat(
    isIncapacitated ? '#334155' : '#30204E',
    undefined,
    0.5,
    true,
  );
  const headbandMat = toonMat(
    isIncapacitated ? '#94a3b8' : '#B9A5E8',
    undefined,
    0.45,
    true,
  );
  const leatherMat = toonMat(
    isIncapacitated ? '#475569' : '#6B3E26',
    undefined,
    0.5,
    true,
  );
  const bowWoodMat = toonMat(
    isIncapacitated ? '#475569' : '#8A4F28',
    undefined,
    0.45,
    true,
  );
  const tunicTrimMat = toonMat(
    isIncapacitated ? '#475569' : '#8C4D2D',
    undefined,
    0.5,
    true,
  );
  const creamMat = toonMat(
    isIncapacitated ? '#cbd5e1' : '#F3E9D2',
    undefined,
    0.45,
    true,
  );
  const goldMat = toonMat(
    pal.glow,
    isIncapacitated ? '#64748b' : '#FACC15',
    isIncapacitated ? 0.18 : 0.28,
    true,
  );

  // Botas altas Marrom Couro assentadas exatamente em Y = 0 e calça Índigo Escuro
  const bootGeo = makeSculptedLathe(
    'potira_boot_v1',
    [
      [0.01, 0.0],
      [0.072, 0.008],
      [0.064, 0.055],
      [0.056, 0.145],
      [0.064, 0.16],
      [0.062, 0.178],
      [0.01, 0.182],
    ],
    (x, y, z) => [x * 0.9, y, z * 1.24],
    7,
  );
  const legGeo = makeCapsule(0.04, 0.14, 2, 5);

  for (const [idx, sx] of [-1, 1].entries()) {
    const legPivot = new THREE.Group();
    legPivot.name = `leg_${idx + 1}`;
    legPivot.position.set(sx * 0.094, 0.25, 0);

    legPivot.add(
      createToonPart(legGeo, indigoMat, {
        position: [0, -0.07, 0],
        outlineColor: pal.outline,
      }),
    );
    legPivot.add(
      createToonPart(bootGeo, leatherMat, {
        position: [0, -0.25, 0.02],
        rotation: [0, sx * 0.05, 0],
        outlineColor: pal.outline,
      }),
    );
    body.add(legPivot);
    legs.push(legPivot);
  }

  // Túnica Verde Floresta até acima do joelho, com faixa frontal terrosa
  const tunicGeo = makeSculptedLathe(
    'potira_tunic_v1',
    [
      [0.01, 0.0],
      [0.166, 0.014],
      [0.148, 0.115],
      [0.132, 0.175],
      [0.148, 0.295],
      [0.136, 0.36],
      [0.06, 0.39],
      [0.01, 0.395],
    ],
    (x, y, z) => [x * 1.04, y, z * 0.86],
    7,
  );
  body.add(
    createToonPart(tunicGeo, tunicMat, {
      position: [0, 0.195, 0],
      outlineColor: pal.outline,
    }),
  );

  // Painel frontal assimétrico em tom terroso da túnica
  const placketGeo = makeBlob(0.055, 0.165, 0.025, 5, 3);
  body.add(
    createToonPart(placketGeo, tunicTrimMat, {
      position: [0.018, 0.36, 0.116],
      rotation: [0.06, 0, -0.05],
      outline: false,
    }),
  );

  // Gola Roxo Guardião + fecho Ouro Vivo na garganta
  const collarGeo = makeSculptedLathe(
    'potira_collar_v1',
    [
      [0.072, 0.0],
      [0.138, 0.012],
      [0.142, 0.036],
      [0.088, 0.05],
      [0.072, 0.025],
    ],
    (x, y, z) => [x * 1.02, y, z * 0.88],
    7,
  );
  body.add(
    createToonPart(collarGeo, violetMat, {
      position: [0, 0.545, 0.004],
      outlineColor: pal.outline,
    }),
  );
  const claspGeo = makeBlob(0.036, 0.016, 0.014, 5, 4);
  body.add(
    createToonPart(claspGeo, goldMat, {
      position: [0, 0.542, 0.126],
      outlineColor: pal.outline,
    }),
  );

  // Cinto Índigo Escuro + fivela retangular Ouro Vivo
  const beltGeo = makeSculptedLathe(
    'potira_belt_v1',
    [
      [0.132, 0.0],
      [0.144, 0.008],
      [0.144, 0.038],
      [0.132, 0.044],
    ],
    (x, y, z) => [x * 1.04, y, z * 0.88],
    7,
  );
  body.add(
    createToonPart(beltGeo, indigoMat, {
      position: [0, 0.326, 0],
      outlineColor: pal.outline,
    }),
  );

  const buckleGroup = new THREE.Group();
  buckleGroup.name = 'PotiraBeltBuckle';
  buckleGroup.position.set(0, 0.348, 0.128);
  buckleGroup.add(
    createToonPart(makeBlob(0.038, 0.028, 0.012, 5, 3), goldMat, {
      outlineColor: pal.outline,
    }),
  );
  buckleGroup.add(
    createToonPart(makeBlob(0.022, 0.014, 0.015, 4, 3), indigoMat, {
      position: [0, 0, 0.003],
      outline: false,
    }),
  );
  body.add(buckleGroup);

  // Alça diagonal Marrom Couro cruzando peito e costas (ombro direito -X ao quadril esquerdo +X)
  const chestStrapGeo = makeTaperedTube(
    'potira_chest_strap_v1',
    [
      [-0.088, 0.556, -0.085],
      [-0.088, 0.556, 0.085],
      [0.025, 0.445, 0.124],
      [0.138, 0.355, 0.06],
      [0.138, 0.355, -0.06],
      [0.01, 0.445, -0.118],
      [-0.088, 0.556, -0.085],
    ],
    {
      radiusStart: 0.018,
      radiusEnd: 0.018,
      tubularSegs: 9,
      radialSegs: 5,
      outwardNormals: true,
    },
  );
  body.add(
    createToonPart(chestStrapGeo, leatherMat, {
      outlineColor: pal.outline,
    }),
  );

  // Aljava nas costas inclinada sobre o ombro direito (-X) com 3 flechas emplumadas
  const quiverGroup = new THREE.Group();
  quiverGroup.name = 'PotiraQuiver';
  quiverGroup.position.set(-0.025, 0.445, -0.142);
  quiverGroup.rotation.set(0.14, 0.06, 0.54);

  const quiverBodyGeo = makeSculptedLathe(
    'potira_quiver_v1',
    [
      [0.01, -0.14],
      [0.044, -0.135],
      [0.048, 0.08],
      [0.056, 0.125],
      [0.058, 0.148],
      [0.044, 0.152],
      [0.042, 0.12],
      [0.01, 0.115],
    ],
    (x, y, z) => [x, y, z * 0.88],
    7,
  );
  quiverGroup.add(
    createToonPart(quiverBodyGeo, leatherMat, {
      outlineColor: pal.outline,
    }),
  );

  const arrowShaftGeo = makeCapsule(0.007, 0.125, 1, 5);
  const fletchGeo = makeBlob(0.022, 0.03, 0.007, 4, 3);
  const arrowOffsets: [number, number, number, number][] = [
    [-0.02, 0.165, 0.0, 0.14],
    [0.002, 0.178, 0.012, 0.01],
    [0.022, 0.16, -0.008, -0.12],
  ];
  for (const [ax, ay, az, rotZ] of arrowOffsets) {
    const arr = new THREE.Group();
    arr.position.set(ax, ay, az);
    arr.rotation.z = rotZ;
    arr.add(
      createToonPart(arrowShaftGeo, bowWoodMat, {
        outline: false,
      }),
    );
    arr.add(
      createToonPart(fletchGeo, creamMat, {
        position: [0, 0.042, 0],
        rotation: [0, 0.3, 0],
        outlineColor: pal.outline,
      }),
    );
    quiverGroup.add(arr);
  }
  body.add(quiverGroup);

  // Cabeça masculina Tan Natural + cabelo e rabo de cavalo Índigo Escuro + faixa trançada Lavanda
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.725, 0.012);

  const headSculpt = {
    cheekFullness: 0.05,
    snoutPull: 0.04,
    jawTaper: 0.16,
    browRidge: 0.09,
    crownLift: 0.06,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('potira_head_v1', 0.15, 0.158, 0.146, headSculpt, 7, 5),
      skinMat,
      { outlineColor: pal.outline },
    ),
  );

  const earGeo = makeBlob(0.024, 0.036, 0.018, 5, 3);
  for (const sx of [-1, 1]) {
    headGroup.add(
      createToonPart(earGeo, skinMat, {
        position: [sx * 0.148, -0.012, 0],
        outlineColor: pal.outline,
      }),
    );
  }

  // Calota de cabelo Índigo Escuro cobrindo o topo e a nuca + costeletas laterais
  const hairCapGeo = makeSculptedLathe(
    'potira_hair_cap_v1',
    [
      [0.148, -0.01],
      [0.156, 0.035],
      [0.148, 0.095],
      [0.105, 0.138],
      [0.01, 0.148],
    ],
    (x, y, z) => [x * 1.01, y, z * 1.02],
    7,
  );
  headGroup.add(
    createToonPart(hairCapGeo, indigoMat, {
      position: [0, 0.032, -0.008],
      rotation: [-0.1, 0, 0],
      outlineColor: pal.outline,
    }),
  );
  // Nuca traseira fechada para a vista lateral e traseira
  headGroup.add(
    createToonPart(makeBlob(0.138, 0.095, 0.095, 6, 4), indigoMat, {
      position: [0, -0.015, -0.065],
      outlineColor: pal.outline,
    }),
  );

  // Faixa trançada Lavanda na testa
  const headbandGeo = makeSculptedLathe(
    'potira_headband_v1',
    [
      [0.148, 0.0],
      [0.16, 0.008],
      [0.162, 0.026],
      [0.148, 0.036],
    ],
    (x, y, z) => [x * 1.0, y, z * 0.99],
    8,
  );
  headGroup.add(
    createToonPart(headbandGeo, headbandMat, {
      position: [0, 0.044, -0.002],
      outlineColor: pal.outline,
    }),
  );
  // Gomos sutis da trança ao longo da testa
  const braidSegGeo = makeBlob(0.026, 0.016, 0.014, 4, 3);
  for (let i = -3; i <= 3; i++) {
    const ang = i * 0.28;
    headGroup.add(
      createToonPart(braidSegGeo, headbandMat, {
        position: [Math.sin(ang) * 0.15, 0.062, Math.cos(ang) * 0.146],
        rotation: [0, ang, (i % 2 === 0 ? 1 : -1) * 0.25],
        outline: false,
      }),
    );
  }

  // Rabo de cavalo atrás (pivotado na nuca para oscilar suavemente)
  const ponytailPivot = new THREE.Group();
  ponytailPivot.name = 'PotiraPonytail';
  ponytailPivot.position.set(0, 0.042, -0.145);
  ponytailPivot.add(
    createToonPart(makeBlob(0.034, 0.026, 0.032, 5, 3), headbandMat, {
      outlineColor: pal.outline,
    }),
  );
  const ponytailGeo = makeTaperedTube(
    'potira_ponytail_v1',
    [
      [0, -0.005, -0.01],
      [0, -0.055, -0.055],
      [0, -0.145, -0.068],
      [0, -0.22, -0.04],
    ],
    {
      radiusStart: 0.038,
      radiusEnd: 0.014,
      midBoost: 0.022,
      tubularSegs: 5,
      radialSegs: 5,
      outwardNormals: true,
    },
  );
  ponytailPivot.add(
    createToonPart(ponytailGeo, indigoMat, {
      outlineColor: pal.outline,
    }),
  );
  headGroup.add(ponytailPivot);

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'forest_archer',
    rx: 0.15,
    ry: 0.158,
    rz: 0.146,
    sculptOpts: headSculpt,
    phiSpan: 1.42,
    thetaStart: Math.PI * 0.3,
    thetaLength: Math.PI * 0.45,
    offsetY: -0.016,
    offsetZ: 0.01,
    pad: 1.055,
  });
  body.add(headGroup);

  // Braços: ombro com manga Verde Floresta + barra Roxo Guardião + braçadeira Marrom Couro + mão Tan Natural
  const sleeveCapGeo = makeBlob(0.062, 0.058, 0.058, 5, 3);
  const sleeveTrimGeo = makeBlob(0.052, 0.022, 0.052, 5, 3);
  const bracerGeo = makeSculptedLathe(
    'potira_bracer_v1',
    [
      [0.032, 0.0],
      [0.044, 0.015],
      [0.048, 0.085],
      [0.036, 0.098],
    ],
    undefined,
    6,
  );
  const mittenGeo = makeSculptedMitten('potira_hand_v1', 0.04, 0.076, 0.038, 1);

  const buildArcherArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.name = side > 0 ? 'arm_L' : 'arm_R';
    arm.position.set(side * 0.16, 0.515, 0.008);

    arm.add(
      createToonPart(sleeveCapGeo, tunicMat, {
        position: [side * 0.016, -0.01, 0.004],
        rotation: [0, 0, side * 0.32],
        outlineColor: pal.outline,
      }),
    );
    arm.add(
      createToonPart(sleeveTrimGeo, violetMat, {
        position: [side * 0.034, -0.048, 0.012],
        rotation: [0.15, 0, side * 0.35],
        outline: false,
      }),
    );

    const upperArmGeo = makeTaperedTube(
      `potira_upper_arm_${side > 0 ? 'L' : 'R'}`,
      [
        [side * 0.025, -0.045, 0.01],
        [side * 0.068, -0.125, 0.038],
        [side * 0.09, -0.2, 0.078],
      ],
      {
        radiusStart: 0.036,
        radiusEnd: 0.033,
        tubularSegs: 4,
        radialSegs: 5,
        outwardNormals: true,
      },
    );
    arm.add(
      createToonPart(upperArmGeo, skinMat, {
        outlineColor: pal.outline,
      }),
    );

    arm.add(
      createToonPart(bracerGeo, leatherMat, {
        position: [side * 0.088, -0.195, 0.072],
        rotation: [0.45, 0, side * 0.25],
        outlineColor: pal.outline,
      }),
    );

    arm.add(
      createToonPart(mittenGeo, skinMat, {
        position: [side * 0.098, -0.222, 0.095],
        rotation: [1.05, side * 0.14, -side * 0.16],
        scale: [side, 1, 1],
        outlineColor: pal.outline,
      }),
    );

    return arm;
  };

  const armL = buildArcherArm(1); // Mão esquerda (+X) segura o arco
  const armR = buildArcherArm(-1); // Mão direita (-X) busca e puxa a flecha

  // Arco curvo de madeira com pontas Ouro Vivo e corda na mão esquerda (armL)
  const bowGroup = new THREE.Group();
  bowGroup.name = 'PotiraBow';
  bowGroup.position.set(0.104, -0.218, 0.108);
  // Em repouso (Espera / Vista 3/4), inclinado suavemente para frente como na folha
  bowGroup.rotation.set(0.32, 0.18, 0.26);

  const bowWoodGeo = makeTaperedTube(
    'potira_bow_limb_v1',
    [
      [0, -0.25, -0.095],
      [0, -0.18, -0.025],
      [0, -0.08, 0.012],
      [0, 0, 0.022],
      [0, 0.08, 0.012],
      [0, 0.18, -0.025],
      [0, 0.25, -0.095],
    ],
    {
      radiusStart: 0.013,
      radiusEnd: 0.013,
      midBoost: 0.008,
      tubularSegs: 9,
      radialSegs: 5,
      outwardNormals: true,
    },
  );
  bowGroup.add(
    createToonPart(bowWoodGeo, bowWoodMat, {
      outlineColor: pal.outline,
    }),
  );

  // Pontas recurvas em Ouro Vivo
  const tipGeo = makeTaperedTube(
    'potira_bow_tip_v1',
    [
      [0, 0, 0],
      [0, 0.036, 0.024],
    ],
    {
      radiusStart: 0.013,
      radiusEnd: 0.007,
      tubularSegs: 3,
      radialSegs: 5,
      outwardNormals: true,
    },
  );
  bowGroup.add(
    createToonPart(tipGeo, goldMat, {
      position: [0, 0.248, -0.093],
      outlineColor: pal.outline,
    }),
  );
  bowGroup.add(
    createToonPart(tipGeo, goldMat, {
      position: [0, -0.248, -0.093],
      rotation: [Math.PI, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  // Corda tensa do arco
  const stringGeo = new THREE.CylinderGeometry(0.0032, 0.0032, 0.5, 5);
  const stringMesh = new THREE.Mesh(stringGeo, creamMat);
  stringMesh.name = 'PotiraBowString';
  stringMesh.position.set(0, 0, -0.095);
  bowGroup.add(stringMesh);

  // Flecha encaixada no arco (visível apenas durante Encaixe/Mira/Carga)
  const drawArrowGroup = new THREE.Group();
  drawArrowGroup.name = 'PotiraDrawArrow';
  drawArrowGroup.visible = false;
  drawArrowGroup.position.set(0, 0, 0.04);

  const nockShaftGeo = makeCapsule(0.007, 0.34, 2, 5);
  drawArrowGroup.add(
    createToonPart(nockShaftGeo, bowWoodMat, {
      rotation: [Math.PI / 2, 0, 0],
      outlineColor: pal.outline,
    }),
  );
  const arrowheadGeo = new THREE.ConeGeometry(0.022, 0.068, 5);
  drawArrowGroup.add(
    createToonPart(arrowheadGeo, goldMat, {
      position: [0, 0, 0.2],
      rotation: [Math.PI / 2, 0, 0],
      outlineColor: pal.outline,
    }),
  );
  drawArrowGroup.add(
    createToonPart(fletchGeo, creamMat, {
      position: [0, 0, -0.165],
      rotation: [Math.PI / 2, 0, 0],
      scale: [1.1, 0.9, 1],
      outlineColor: pal.outline,
    }),
  );
  bowGroup.add(drawArrowGroup);

  armL.add(bowGroup);
  body.add(armL, armR);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);

  spawnPoint.position.set(0.06, 0.49, 0.34);
  body.add(spawnPoint);

  return {
    head: headGroup,
    bulbOrBack: bowGroup,
    accessory: drawArrowGroup,
    weaponArm: armR,
    armL,
    armR,
    tailSegments: [ponytailPivot],
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
  };
}
