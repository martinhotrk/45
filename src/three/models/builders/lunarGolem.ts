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

function makeLunarWingPlateShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.02, -0.065);
  s.lineTo(0.085, -0.105);
  s.lineTo(0.115, -0.045);
  s.lineTo(0.065, 0.01);
  s.lineTo(0.115, 0.065);
  s.lineTo(0.085, 0.11);
  s.lineTo(-0.02, 0.068);
  s.closePath();
  return s;
}

function makeMineralShardShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -0.09);
  s.lineTo(0.052, -0.018);
  s.lineTo(0.036, 0.085);
  s.lineTo(-0.024, 0.105);
  s.lineTo(-0.056, 0.01);
  s.closePath();
  return s;
}

/** Lunálito (`lunar_golem`): golem mineral compacto em ardósia, pedra clara, ombreiras assimétricas e núcleo gelo */
export function buildLunarGolem({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncapacitated = primaryColor === '#64748b';
  const pal: CreaturePalette = {
    base: isIncapacitated ? primaryColor : '#8D9AA6',
    shadow: isIncapacitated ? accentColor : '#1A2236',
    highlight: isIncapacitated ? '#94a3b8' : '#D3DCE4',
    glow: isIncapacitated ? '#cbd5e1' : '#BAE6FD',
    outline: '#181426',
  };

  const slateMat = toonMat(pal.base, undefined, 0.5, true);
  const darkNavyMat = toonMat(pal.shadow, undefined, 0.5, true);
  const lavenderCrystalMat = toonMat(
    isIncapacitated ? '#64748b' : '#8682DB',
    undefined,
    0.5,
    true,
  );
  const lightStoneMat = toonMat(pal.highlight, undefined, 0.5, true);
  const iceCoreMat = toonMat(
    pal.glow,
    isIncapacitated ? '#64748b' : '#7DD3FC',
    isIncapacitated ? 0.25 : 0.65,
    true,
  );

  // Pés blocos largos em Marinho Escuro assentados em Y = 0
  const footGeo = makeSculptedLathe(
    'lunar_foot_v3',
    [
      [0.01, 0.0],
      [0.145, 0.006],
      [0.135, 0.065],
      [0.108, 0.115],
      [0.01, 0.125],
    ],
    (x, y, z) => [x * 0.96, y, z * 1.18],
    7,
  );
  for (const [idx, sx] of [-1, 1].entries()) {
    const footPivot = new THREE.Group();
    footPivot.name = `leg_${idx + 1}`;
    footPivot.position.set(sx * 0.175, 0, 0.015);
    footPivot.add(
      createToonPart(footGeo, darkNavyMat, {
        rotation: [0, sx * 0.1, 0],
        outlineColor: pal.outline,
      }),
    );
    body.add(footPivot);
    legs.push(footPivot);
  }

  // Torso maciço arredondado/facetado em Ardósia
  const torsoGeo = makeSculptedLathe(
    'lunar_torso_v3',
    [
      [0.01, 0.0],
      [0.245, 0.03],
      [0.335, 0.145],
      [0.36, 0.28],
      [0.295, 0.4],
      [0.14, 0.445],
      [0.01, 0.455],
    ],
    (x, y, z) => {
      const ang = Math.atan2(z, x);
      const facet = 1 + 0.04 * Math.cos(ang * 6);
      return [x * 1.16 * facet, y, z * 0.9 * facet];
    },
    8,
  );
  body.add(
    createToonPart(torsoGeo, slateMat, {
      position: [0, 0.085, 0],
      outlineColor: pal.outline,
    }),
  );

  // Placas aladas em X (Pedra Clara) emoldurando o núcleo cápsula vertical (Gelo Luminoso)
  const wingPlateGeo = makeExtrudedShape(
    'lunar_wing_plate_v3',
    makeLunarWingPlateShape(),
    0.042,
    0.01,
    1,
  );
  for (const sx of [-1, 1]) {
    body.add(
      createToonPart(wingPlateGeo, lightStoneMat, {
        position: [sx * 0.075, 0.305, 0.28],
        rotation: [-0.08, sx * 0.26, 0],
        scale: [sx * 0.96, 0.94, 0.9],
        outlineColor: pal.outline,
      }),
    );
  }

  const coreGeo = makeCapsule(0.064, 0.125, 3, 7);
  body.add(
    createToonPart(coreGeo, iceCoreMat, {
      position: [0, 0.305, 0.31],
      scale: [1, 1, 0.72],
      outlineColor: '#312e81',
    }),
  );

  // Costas: 2 espigões dorsais superiores em Lavanda Cristal (esquerdo maior, direito menor) + 2 caroços rochosos inferiores
  const dorsalSpikeGeo = makeExtrudedShape(
    'lunar_dorsal_spike_v3',
    makeMineralShardShape(),
    0.036,
    0.008,
    1,
  );
  body.add(
    createToonPart(dorsalSpikeGeo, lavenderCrystalMat, {
      position: [-0.095, 0.485, -0.155],
      rotation: [-0.42, 0.18, 0.28],
      scale: [1.0, 1.15, 0.95],
      outlineColor: pal.outline,
    }),
  );
  body.add(
    createToonPart(dorsalSpikeGeo, lavenderCrystalMat, {
      position: [0.09, 0.45, -0.175],
      rotation: [-0.48, -0.16, -0.26],
      scale: [0.78, 0.85, 0.85],
      outlineColor: pal.outline,
    }),
  );

  const rockBumpGeo = makeBlob(0.076, 0.068, 0.064, 6, 5);
  body.add(
    createToonPart(rockBumpGeo, lightStoneMat, {
      position: [-0.115, 0.23, -0.285],
      rotation: [0.22, -0.28, 0],
      outlineColor: pal.outline,
    }),
  );
  body.add(
    createToonPart(rockBumpGeo, slateMat, {
      position: [0.115, 0.24, -0.27],
      rotation: [0.2, 0.25, 0],
      scale: [0.85, 0.85, 0.85],
      outlineColor: pal.outline,
    }),
  );

  // Cabeça ovoide clara elevada o suficiente para o rosto aparecer limpo acima do torso
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.59, 0.045);

  const headSculpt = {
    cheekFullness: 0.15,
    snoutPull: 0.08,
    jawTaper: 0.12,
    browRidge: 0.22,
    crownLift: 0.12,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('lunalito_v3', 0.195, 0.182, 0.185, headSculpt, 8, 6),
      lightStoneMat,
      { outlineColor: pal.outline },
    ),
  );

  // Crista mineral inclinada levemente para a esquerda no alto da cabeça
  const crestGeo = makeExtrudedShape(
    'lunar_head_crest_v3',
    makeMineralShardShape(),
    0.042,
    0.01,
    1,
  );
  headGroup.add(
    createToonPart(crestGeo, lavenderCrystalMat, {
      position: [0.025, 0.175, -0.015],
      rotation: [-0.12, 0.12, 0.2],
      scale: [1.18, 1.18, 1.0],
      outlineColor: pal.outline,
    }),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'lunar_golem',
    rx: 0.195,
    ry: 0.182,
    rz: 0.185,
    sculptOpts: headSculpt,
    phiSpan: 1.48,
    thetaStart: Math.PI * 0.25,
    thetaLength: Math.PI * 0.45,
    offsetY: 0.014,
    offsetZ: 0.014,
    pad: 1.06,
  });
  body.add(headGroup);

  // Braços escuros (Marinho Escuro) descendo ao lado do corpo com punhos de pedra clara e ombreiras assimétricas
  const pauldronGeo = makeSculptedLathe(
    'lunar_pauldron_v3',
    [
      [0.01, -0.055],
      [0.12, -0.02],
      [0.138, 0.045],
      [0.088, 0.105],
      [0.01, 0.12],
    ],
    (x, y, z) => [x * 1.12, y, z * 0.96],
    7,
  );
  const fistGeo = makeSculptedMitten('lunar_fist_v3', 0.078, 0.115, 0.072, 1);

  const buildArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.name = side > 0 ? 'arm_L' : 'arm_R';
    arm.position.set(side * 0.355, 0.43, 0.01);

    arm.add(
      createToonPart(
        pauldronGeo,
        side > 0 ? lavenderCrystalMat : slateMat,
        {
          position: [side * 0.02, 0.04, 0],
          rotation: [0, 0, -side * 0.32],
          scale: side > 0 ? [1.12, 1.08, 1.06] : [1.0, 0.98, 0.98],
          outlineColor: pal.outline,
        },
      ),
    );

    if (side > 0) {
      // Ombreira esquerda (+X): ponta de cristal azul-gelo apontando para baixo
      arm.add(
        createToonPart(dorsalSpikeGeo, iceCoreMat, {
          position: [0.068, -0.045, 0.025],
          rotation: [Math.PI, 0.22, -0.18],
          scale: [0.92, 0.95, 0.92],
          outlineColor: pal.outline,
        }),
      );
    } else {
      // Ombreira direita (-X): caco roxo vertical frontal
      arm.add(
        createToonPart(dorsalSpikeGeo, lavenderCrystalMat, {
          position: [0.015, 0.015, 0.095],
          rotation: [0.18, 0.18, 0.14],
          scale: [0.76, 0.88, 0.82],
          outlineColor: pal.outline,
        }),
      );
    }

    const forearmGeo = makeTaperedTube(
      `lunar_arm_v3_${side > 0 ? 'L' : 'R'}`,
      [
        [0, 0, 0],
        [side * 0.045, -0.12, 0.02],
        [side * 0.045, -0.23, 0.055],
      ],
      {
        radiusStart: 0.062,
        radiusEnd: 0.072,
        tubularSegs: 5,
        radialSegs: 6,
        outwardNormals: true,
      },
    );
    arm.add(
      createToonPart(forearmGeo, darkNavyMat, {
        outlineColor: pal.outline,
      }),
    );
    arm.add(
      createToonPart(fistGeo, lightStoneMat, {
        position: [side * 0.048, -0.265, 0.085],
        rotation: [1.15, side * 0.16, -side * 0.18],
        scale: [side, 1, 1],
        outlineColor: pal.outline,
      }),
    );
    return arm;
  };

  const armL = buildArm(1);
  const armR = buildArm(-1);
  body.add(armL, armR);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);

  spawnPoint.position.set(0, 0.36, 0.38);
  body.add(spawnPoint);

  return {
    head: headGroup,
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
