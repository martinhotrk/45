import * as THREE from 'three';
import { makeTaperedTube } from '../anatomyParts';
import {
  createDrawnFaceRig,
  createFxRing,
  createToonPart,
  makeBlob,
  makeExtrudedShape,
  makeSculptedHead,
  makeSculptedLathe,
  toonMat,
  type CreaturePalette,
  type ModelBuildContext,
  type ModelBuildOutput,
} from '../modelUtils';

function makeVaultBodyProfileShape(): THREE.Shape {
  // Perfil Z-Y da abóbada do cofre (base horizontal reta, laterais retas e topo em arco cheio)
  const s = new THREE.Shape();
  s.moveTo(-0.185, 0);
  s.lineTo(0.185, 0);
  s.lineTo(0.185, 0.125);
  s.absarc(0, 0.125, 0.185, 0, Math.PI, false);
  s.closePath();
  return s;
}

function makeVaultSideFrameShape(): THREE.Shape {
  // Aro lateral espesso em U invertido + barra horizontal inferior
  const s = new THREE.Shape();
  s.moveTo(-0.195, -0.008);
  s.lineTo(0.195, -0.008);
  s.lineTo(0.195, 0.125);
  s.absarc(0, 0.125, 0.195, 0, Math.PI, false);
  s.lineTo(-0.195, -0.008);
  s.closePath();
  return s;
}

function makeVaultCrownCrestShape(): THREE.Shape {
  // Crista serrilhada transversal (plano X-Y, vista de frente/trás mostra 3 pontas douradas)
  const s = new THREE.Shape();
  s.moveTo(-0.115, 0);
  s.lineTo(0.115, 0);
  s.lineTo(0.092, 0.048);
  s.lineTo(0.056, 0.025);
  s.lineTo(0.032, 0.068);
  s.lineTo(0, 0.036);
  s.lineTo(-0.032, 0.068);
  s.lineTo(-0.056, 0.025);
  s.lineTo(-0.092, 0.048);
  s.closePath();
  return s;
}

function makeVaultTailShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.035, 0.025);
  s.lineTo(0.035, 0.025);
  s.lineTo(0.008, -0.045);
  s.lineTo(-0.008, -0.045);
  s.closePath();
  return s;
}

/** Cofrelo (`treasure_shell`): casco-cofre abobadado com aros laterais prata, rebites e crista ouro, corpo/patas marinho e chifrinhos */
export function buildCofrelo({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncapacitated = primaryColor === '#64748b';
  const pal: CreaturePalette = {
    base: isIncapacitated ? primaryColor : '#7D91A3',
    shadow: isIncapacitated ? '#334155' : '#1A2438',
    highlight: isIncapacitated ? '#cbd5e1' : '#C6D2DC',
    glow: isIncapacitated ? '#94a3b8' : accentColor || '#E8B923',
    outline: '#161A2C',
  };

  const steelMat = toonMat(pal.base, undefined, 0.5, true);
  const darkNavyMat = toonMat(pal.shadow, undefined, 0.5, true);
  const silverMat = toonMat(pal.highlight, undefined, 0.5, true);
  const goldMat = toonMat(
    pal.glow,
    isIncapacitated ? '#64748b' : '#FACC15',
    isIncapacitated ? 0.16 : 0.28,
    true,
  );

  // 1. Quatro patas robustas facetadas em Azul Marinho assentadas em Y = 0
  const footPositions = [
    [-0.175, 0.145, 1],
    [0.175, 0.145, 2],
    [-0.178, -0.135, 3],
    [0.178, -0.135, 4],
  ] as const;

  const legGeo = makeSculptedLathe(
    'cofrelo_foot_v5',
    [
      [0.01, 0.0],
      [0.088, 0.004],
      [0.084, 0.065],
      [0.068, 0.125],
      [0.01, 0.135],
    ],
    (x, y, z) => [x * 0.98, y, z * 1.12],
    6,
  );

  for (const [lx, lz, legId] of footPositions) {
    const footPivot = new THREE.Group();
    footPivot.name = `leg_${legId}`;
    footPivot.position.set(lx, 0, lz);
    footPivot.add(
      createToonPart(legGeo, darkNavyMat, {
        rotation: [0, (lx > 0 ? -1 : 1) * 0.14, 0],
        outlineColor: pal.outline,
      }),
    );
    legs.push(footPivot);
    body.add(footPivot);
  }

  // 2. Corpo inferior em Azul Marinho + pequena ponta traseira
  const underBodyGeo = makeBlob(0.23, 0.125, 0.245, 7, 5);
  body.add(
    createToonPart(underBodyGeo, darkNavyMat, {
      position: [0, 0.155, 0],
      outlineColor: pal.outline,
    }),
  );

  const tailTipGeo = makeExtrudedShape(
    'cofrelo_tail_tip_v5',
    makeVaultTailShape(),
    0.048,
    0.008,
    1,
  );
  body.add(
    createToonPart(tailTipGeo, darkNavyMat, {
      position: [0, 0.145, -0.245],
      rotation: [-1.15, Math.PI / 2, 0],
      outlineColor: pal.outline,
    }),
  );

  // 3. Carapaça-cofre abobadada transversal (eixo X) com aros laterais prata, rebites e crista ouro
  const vaultShellPivot = new THREE.Group();
  vaultShellPivot.name = 'bulb_or_back';
  vaultShellPivot.position.set(0, 0.235, -0.022);

  // Corpo principal do cofre extrudado ao longo do eixo X (de -0.21 a +0.21)
  const bodyProfileGeo = makeExtrudedShape(
    'cofrelo_vault_body_v5',
    makeVaultBodyProfileShape(),
    0.39,
    0.014,
    2,
  );
  bodyProfileGeo.center();
  vaultShellPivot.add(
    createToonPart(bodyProfileGeo, steelMat, {
      position: [0, 0.165, 0],
      rotation: [0, Math.PI / 2, 0],
      outlineColor: pal.outline,
    }),
  );

  // Faixa horizontal inferior em Prata Claro envolvendo frente e trás do cofre
  const lowerTrimGeo = makeExtrudedShape(
    'cofrelo_lower_trim_v5',
    (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.194, 0);
      s.lineTo(0.194, 0);
      s.lineTo(0.194, 0.056);
      s.lineTo(-0.194, 0.056);
      s.closePath();
      return s;
    })(),
    0.435,
    0.008,
    1,
  );
  lowerTrimGeo.center();
  vaultShellPivot.add(
    createToonPart(lowerTrimGeo, silverMat, {
      position: [0, 0.036, 0],
      rotation: [0, Math.PI / 2, 0],
      outlineColor: pal.outline,
    }),
  );

  // Aros laterais em Prata Claro + painéis rebaixados Cinza Aço + 4 rebites Ouro Brilhante cada lado
  const sideFrameGeo = makeExtrudedShape(
    'cofrelo_side_frame_v5',
    makeVaultSideFrameShape(),
    0.042,
    0.01,
    2,
  );
  sideFrameGeo.center();

  const innerPanelGeo = makeExtrudedShape(
    'cofrelo_inner_panel_v5',
    makeVaultBodyProfileShape(),
    0.02,
    0.006,
    1,
  );
  innerPanelGeo.center();

  const rivetGeo = makeBlob(0.016, 0.016, 0.014, 5, 4);

  for (const sx of [-1, 1]) {
    vaultShellPivot.add(
      createToonPart(sideFrameGeo, silverMat, {
        position: [sx * 0.212, 0.168, 0],
        rotation: [0, Math.PI / 2, 0],
        outlineColor: pal.outline,
      }),
    );
    vaultShellPivot.add(
      createToonPart(innerPanelGeo, steelMat, {
        position: [sx * 0.23, 0.172, 0],
        rotation: [0, Math.PI / 2, 0],
        scale: [0.82, 0.78, 1.0],
        outlineColor: pal.outline,
      }),
    );
    // 2 rebites no painel superior + 2 na barra inferior da lateral
    for (const rz of [-0.072, 0.072]) {
      vaultShellPivot.add(
        createToonPart(rivetGeo, goldMat, {
          position: [sx * 0.244, 0.135, rz],
          outlineColor: pal.outline,
        }),
      );
      vaultShellPivot.add(
        createToonPart(rivetGeo, goldMat, {
          position: [sx * 0.24, 0.034, rz * 1.15],
          outlineColor: pal.outline,
        }),
      );
    }
  }

  // Crista serrilhada transversal em Ouro Brilhante no topo do cofre (visível de frente/trás, fina de perfil)
  const crestGeo = makeExtrudedShape(
    'cofrelo_top_crest_v5',
    makeVaultCrownCrestShape(),
    0.028,
    0.005,
    1,
  );
  crestGeo.center();
  vaultShellPivot.add(
    createToonPart(crestGeo, goldMat, {
      position: [0, 0.365, -0.01],
      outlineColor: pal.outline,
    }),
  );

  body.add(vaultShellPivot);

  // 4. Cabeça frontal larga em Cinza Aço, placa dourada na testa e chifrinhos curvos em Ouro Brilhante
  const headPivot = new THREE.Group();
  headPivot.name = 'head';
  headPivot.position.set(0, 0.195, 0.225);

  const headSculpt = {
    cheekFullness: 0.16,
    snoutPull: 0.06,
    jawTaper: 0.08,
    browRidge: 0.04,
  };
  headPivot.add(
    createToonPart(
      makeSculptedHead('cofrelo_head_v5', 0.128, 0.108, 0.118, headSculpt, 8, 6),
      steelMat,
      { outlineColor: pal.outline },
    ),
  );

  // Calota / faixa dourada cobrindo o alto da testa
  const browPlateGeo = makeBlob(0.098, 0.032, 0.078, 6, 5);
  headPivot.add(
    createToonPart(browPlateGeo, goldMat, {
      position: [0, 0.082, 0.025],
      rotation: [0.18, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  // Dois chifrinhos curvos rígidos em Ouro Brilhante nas laterais da testa
  for (const sx of [-1, 1]) {
    const hornGeo = makeTaperedTube(
      `cofrelo_horn_v5_${sx > 0 ? 'L' : 'R'}`,
      [
        [sx * 0.09, 0.045, 0.0],
        [sx * 0.122, 0.095, 0.008],
        [sx * 0.112, 0.155, 0.022],
      ],
      {
        radiusStart: 0.032,
        radiusEnd: 0.01,
        tubularSegs: 5,
        radialSegs: 6,
        outwardNormals: true,
      },
    );
    headPivot.add(
      createToonPart(hornGeo, goldMat, {
        outlineColor: pal.outline,
      }),
    );
  }

  const faceRig = createDrawnFaceRig(headPivot, {
    archetype: 'treasure_shell',
    rx: 0.128,
    ry: 0.108,
    rz: 0.118,
    sculptOpts: headSculpt,
    phiSpan: 1.48,
    thetaStart: Math.PI * 0.28,
    thetaLength: Math.PI * 0.45,
    offsetY: -0.008,
    offsetZ: 0.012,
    pad: 1.06,
  });

  body.add(headPivot);

  spawnPoint.set(0, 0.24, 0.38);

  const fxRing = createFxRing(pal.glow);
  fxRing.position.set(0, 0.015, 0);
  body.add(fxRing);

  return {
    mesh: body,
    head: headPivot,
    bulbOrBack: vaultShellPivot,
    legs,
    faceMesh: faceRig.faceMesh,
    faceMaterials: faceRig.faceMaterials,
    fxRing,
  };
}
