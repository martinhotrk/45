import * as THREE from 'three';
import { makeSculptedLeaf, makeTaperedTube } from '../anatomyParts';
import {
  createDrawnFaceRig,
  createFxRing,
  createToonPart,
  getCachedGeometry,
  makeBlob,
  makeExtrudedShape,
  makeSculptedHead,
  makeSculptedLathe,
  toonMat,
  type CreaturePalette,
  type ModelBuildContext,
  type ModelBuildOutput,
} from '../modelUtils';
import { buildFloraCrestV2 } from './floraCrestV2';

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

function makeBotanicalHoodGeo(
  cacheKey: string,
  rx: number,
  ry: number,
  rz: number,
): THREE.BufferGeometry {
  const key = `hood:${cacheKey}:${rx.toFixed(3)}:${ry.toFixed(3)}:${rz.toFixed(3)}`;
  return getCachedGeometry(key, () => {
    const segU = 10;
    const segV = 6;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const addShell = (radScale: number, flip: boolean) => {
      const baseIdx = positions.length / 3;
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV; // 0 crown .. 1 nape/jaw edge
        const theta = 0.04 + v * (Math.PI * 0.78);
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        const openHalf =
          v < 0.22
            ? 0.02
            : Math.min(Math.PI * 0.44, ((v - 0.22) / 0.78) * Math.PI * 0.48);
        const phiStart = openHalf;
        const phiEnd = Math.PI * 2 - openHalf;

        for (let iu = 0; iu <= segU; iu++) {
          const u = iu / segU;
          const phi = phiStart + u * (phiEnd - phiStart);
          const x = sinT * Math.sin(phi) * rx * radScale;
          const y = cosT * ry * radScale;
          const z = sinT * Math.cos(phi) * rz * radScale - 0.012;
          positions.push(x, y, z);
          uvs.push(u, v);
        }
      }

      const stride = segU + 1;
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = baseIdx + iv * stride + iu;
          const b = a + 1;
          const c = baseIdx + (iv + 1) * stride + iu;
          const d = c + 1;
          if (!flip) {
            indices.push(a, b, c, b, d, c);
          } else {
            indices.push(a, c, b, b, c, d);
          }
        }
      }
    };

    const outerBase = 0;
    addShell(1.075, false);
    const innerBase = positions.length / 3;
    addShell(0.99, true);

    // Stitch rim edges between outer & inner shells
    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      // Left opening edge (iu = 0)
      const oA = outerBase + iv * stride;
      const oC = outerBase + (iv + 1) * stride;
      const iA = innerBase + iv * stride;
      const iC = innerBase + (iv + 1) * stride;
      indices.push(oA, oC, iA, iA, oC, iC);

      // Right opening edge (iu = segU)
      const oB = outerBase + iv * stride + segU;
      const oD = outerBase + (iv + 1) * stride + segU;
      const iB = innerBase + iv * stride + segU;
      const iD = innerBase + (iv + 1) * stride + segU;
      indices.push(oB, iB, oD, iB, iD, oD);
    }
    // Bottom nape edge (iv = segV)
    for (let iu = 0; iu < segU; iu++) {
      const oA = outerBase + segV * stride + iu;
      const oB = oA + 1;
      const iA = innerBase + segV * stride + iu;
      const iB = iA + 1;
      indices.push(oA, iA, oB, oB, iA, iB);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    return geom;
  });
}

function makeDiamondShape(w: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, h);
  s.lineTo(w, 0);
  s.lineTo(0, -h);
  s.lineTo(-w, 0);
  s.closePath();
  return s;
}

/** 1. Cipoalho (`flora_crest`): fiel à folha de 4 vistas com touca verde-escura, losango frontal, folhas nos ombros e túnica em sino */
export function buildFloraCrest(ctx: ModelBuildContext): ModelBuildOutput {
  const {
    body,
    spawnPoint,
    legs,
    primaryColor,
    accentColor,
    formLevel = 1,
  } = ctx;
  const isV2 = formLevel >= 2;
  if (isV2) {
    return buildFloraCrestV2(ctx);
  }
  const isIncap = primaryColor.toLowerCase() === '#64748b';
  const pal = buildPalette(
    isIncap ? primaryColor : '#23A447',
    isIncap ? accentColor : '#1B7E3E',
    isIncap ? '#cbd5e1' : '#D8F1DF',
    isIncap ? '#94a3b8' : isV2 ? '#FACC15' : '#F7DF67',
  );

  const tunicMat = toonMat(pal.base, undefined, 0, true);
  const hoodMat = toonMat(pal.shadow, undefined, 0, true);
  const faceMat = toonMat(pal.highlight, undefined, 0, true);
  const gemMat = toonMat(
    pal.glow,
    isV2 && !isIncap ? '#E8A317' : undefined,
    isV2 && !isIncap ? 0.72 : 0,
    true,
  );
  const sleeveBeltMat = toonMat(isIncap ? '#334155' : '#1C2233', undefined, 0, true);
  const vineMat = toonMat(isIncap ? '#475569' : '#6C472B', undefined, 0, true);
  const pouchMat = toonMat(isIncap ? '#334155' : '#4A2B1D', undefined, 0, true);
  const markerSeedMat = toonMat(
    isIncap ? '#94a3b8' : '#A3E635',
    isIncap ? undefined : '#65A30D',
    isIncap ? 0 : 0.6,
    true,
  );
  const bootMat = toonMat(isIncap ? '#475569' : '#4A2B1D', undefined, 0, true);

  // Botas simples e firmes em marrom escuro apoiadas em Y = 0
  const bootGeo = makeSculptedLathe(
    'flora_boot_sheet_v1',
    [
      [0.008, 0.0],
      [0.068, 0.008],
      [0.062, 0.048],
      [0.052, 0.115],
      [0.008, 0.125],
    ],
    (x, y, z) => {
      const toe = y < 0.055 && z > 0 ? z * 1.45 + 0.022 : z * 1.05;
      return [x * 0.9, y, toe];
    },
    8,
  );
  const footL = createToonPart(bootGeo, bootMat, {
    position: [0.088, 0, 0.015],
    rotation: [0, 0.12, 0],
    outlineColor: pal.outline,
  });
  const footR = createToonPart(bootGeo, bootMat, {
    position: [-0.088, 0, 0.015],
    rotation: [0, -0.12, 0],
    outlineColor: pal.outline,
  });
  body.add(footL, footR);
  legs.push(footL, footR);

  // Túnica em linha A limpa com barra cônica aberta e cintura marcada
  const tunicGeo = makeSculptedLathe(
    'flora_tunic_sheet_v1',
    [
      [0.01, 0.0],
      [0.235, 0.015],
      [0.195, 0.12],
      [0.135, 0.22],
      [0.145, 0.34],
      [0.105, 0.39],
      [0.01, 0.395],
    ],
    (x, y, z) => [x * 1.02, y, z * 0.92],
    10,
  );
  body.add(
    createToonPart(tunicGeo, tunicMat, {
      name: 'Torso',
      position: [0, 0.085, 0],
      outlineColor: pal.outline,
    }),
  );

  // Faixa na cintura: em V1 é grafite liso; em V2 é Cinto de Cipó trançado + aljava de sementes marcadoras
  if (!isV2) {
    const beltGeo = makeSculptedLathe(
      'flora_belt_sheet_v1',
      [
        [0.132, -0.022],
        [0.148, -0.018],
        [0.148, 0.018],
        [0.132, 0.022],
      ],
      (x, y, z) => [x * 1.03, y, z * 0.94],
      10,
    );
    body.add(
      createToonPart(beltGeo, sleeveBeltMat, {
        position: [0, 0.312, 0],
        outlineColor: pal.outline,
      }),
    );
  } else {
    // Cinto e Aljava de Sementes Marcadoras (V2)
    const vineBeltGeo = makeSculptedLathe(
      'flora_vine_belt_v2',
      [
        [0.134, -0.03],
        [0.158, -0.024],
        [0.152, 0.0],
        [0.16, 0.024],
        [0.134, 0.03],
      ],
      (x, y, z) => {
        // Ondulação orgânica de cipó trançado
        const ang = Math.atan2(z, x);
        const wave = 1 + 0.045 * Math.sin(ang * 7);
        return [x * wave * 1.02, y, z * wave * 0.94];
      },
      10,
    );
    body.add(
      createToonPart(vineBeltGeo, vineMat, {
        name: 'VineBelt_V2',
        position: [0, 0.312, 0],
        outlineColor: pal.outline,
      }),
    );

    // Aljavas / Bolsas de Sementes Marcadoras nos quadris (esquerda e direita)
    const pouchGeo = makeBlob(0.038, 0.052, 0.042, 5, 4);
    const pouchCollarGeo = makeBlob(0.04, 0.016, 0.044, 5, 4);
    const markerSeedGeo = makeBlob(0.015, 0.022, 0.015, 4, 4);

    for (const sx of [-1, 1]) {
      const pouchGroup = new THREE.Group();
      pouchGroup.name = `SeedQuiver_${sx > 0 ? 'L' : 'R'}`;
      pouchGroup.position.set(sx * 0.165, 0.282, 0.02);
      pouchGroup.rotation.set(0.12, 0, -sx * 0.2);

      // Bolsa de couro/casca
      pouchGroup.add(
        createToonPart(pouchGeo, pouchMat, {
          outlineColor: pal.outline,
        }),
      );
      // Aba/amarra de cipó na bolsa
      pouchGroup.add(
        createToonPart(pouchCollarGeo, vineMat, {
          position: [0, 0.032, 0],
          outlineColor: pal.outline,
        }),
      );
      // Sementes Marcadoras dourado-esmeralda saindo da boca da aljava
      pouchGroup.add(
        createToonPart(markerSeedGeo, markerSeedMat, {
          position: [0, 0.046, 0.008],
          rotation: [0.2, 0.15 * sx, 0],
          outline: false,
        }),
        createToonPart(markerSeedGeo, markerSeedMat, {
          position: [-sx * 0.014, 0.04, -0.01],
          rotation: [-0.1, -0.2 * sx, 0],
          scale: [0.85, 0.85, 0.85],
          outline: false,
        }),
      );
      body.add(pouchGroup);
    }
  }

  // Colarinho de folhas nos ombros (em V1: 3 pontas de cada lado; em V2: Manto de Folhas Sobrepostos)
  const shoulderGroup = new THREE.Group();
  shoulderGroup.name = 'CrestGroup';
  shoulderGroup.position.set(0, 0.455, 0);

  const shoulderSpikeGeo = makeSculptedLeaf('flora_sh_spike_v1', {
    length: 0.17,
    width: 0.068,
    thickness: 0.018,
    arch: 0.018,
    cup: 0.01,
    widthSegs: 4,
    lengthSegs: 4,
  });
  for (const sx of [-1, 1]) {
    shoulderGroup.add(
      createToonPart(shoulderSpikeGeo, hoodMat, {
        position: [sx * 0.105, 0.005, 0.01],
        rotation: [0.15, 0, -sx * 1.1],
        scale: [1, 0.95, 1],
        outlineColor: pal.outline,
      }),
      createToonPart(shoulderSpikeGeo, tunicMat, {
        position: [sx * 0.115, -0.015, 0],
        rotation: [0.05, 0, -sx * 1.52],
        scale: [1, 1.04, 1],
        outlineColor: pal.outline,
      }),
      createToonPart(shoulderSpikeGeo, hoodMat, {
        position: [sx * 0.105, -0.03, -0.02],
        rotation: [-0.25, 0, -sx * 1.85],
        scale: [0.95, 0.9, 1],
        outlineColor: pal.outline,
      }),
    );
  }

  if (isV2) {
    // Manto de Folhas Sobrepostos (V2): camadas frontais e capa traseira
    const mantleLeafGeo = makeSculptedLeaf('flora_mantle_leaf_v2', {
      length: 0.22,
      width: 0.088,
      thickness: 0.02,
      arch: 0.026,
      cup: 0.014,
      widthSegs: 2,
      lengthSegs: 3,
    });

    // Camada frontal de folhas sobrepostas no peito
    shoulderGroup.add(
      createToonPart(mantleLeafGeo, tunicMat, {
        name: 'Mantle_Front_Center',
        position: [0, 0.015, 0.078],
        rotation: [2.62, 0, 0],
        scale: [0.95, 0.88, 1],
        outlineColor: pal.outline,
      }),
      createToonPart(mantleLeafGeo, hoodMat, {
        name: 'Mantle_Front_L',
        position: [0.068, 0.008, 0.07],
        rotation: [2.52, 0.25, -0.35],
        scale: [0.88, 0.82, 1],
        outlineColor: pal.outline,
      }),
      createToonPart(mantleLeafGeo, hoodMat, {
        name: 'Mantle_Front_R',
        position: [-0.068, 0.008, 0.07],
        rotation: [2.52, -0.25, 0.35],
        scale: [0.88, 0.82, 1],
        outlineColor: pal.outline,
      }),
    );

    // Manto Traseiro (Capa natural de folhas nas costas até a cintura)
    const capeLeafGeo = makeSculptedLeaf('flora_cape_leaf_v2', {
      length: 0.28,
      width: 0.11,
      thickness: 0.022,
      arch: 0.032,
      cup: 0.016,
      widthSegs: 2,
      lengthSegs: 3,
    });
    shoulderGroup.add(
      createToonPart(capeLeafGeo, hoodMat, {
        name: 'Cape_Back_Center',
        position: [0, 0.02, -0.095],
        rotation: [-2.6, 0, 0],
        scale: [1.1, 1.15, 1],
        outlineColor: pal.outline,
      }),
      createToonPart(capeLeafGeo, tunicMat, {
        name: 'Cape_Back_L',
        position: [0.065, 0.015, -0.088],
        rotation: [-2.54, 0.18, -0.22],
        scale: [0.95, 1.05, 1],
        outlineColor: pal.outline,
      }),
      createToonPart(capeLeafGeo, tunicMat, {
        name: 'Cape_Back_R',
        position: [-0.065, 0.015, -0.088],
        rotation: [-2.54, -0.18, 0.22],
        scale: [0.95, 1.05, 1],
        outlineColor: pal.outline,
      }),
    );
  } else {
    // Pequena gola V frontal e traseira bem junta ao pescoço (V1)
    shoulderGroup.add(
      createToonPart(shoulderSpikeGeo, hoodMat, {
        position: [0, 0.03, 0.082],
        rotation: [2.2, 0, 0],
        scale: [0.85, 0.42, 1],
        outlineColor: pal.outline,
      }),
      createToonPart(shoulderSpikeGeo, hoodMat, {
        position: [0, 0.03, -0.082],
        rotation: [-2.2, 0, 0],
        scale: [0.85, 0.42, 1],
        outlineColor: pal.outline,
      }),
    );
  }
  body.add(shoulderGroup);

  // Braços simétricos com manga grafite curta e mão esférica verde folha
  const makeArm = (x: number, sideName: 'arm_L' | 'arm_R', sign: number) => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.425, 0);

    const sleeveGeo = makeTaperedTube(
      `flora_sleeve_sheet_${sign > 0 ? 'L' : 'R'}`,
      [
        [0, 0, 0],
        [sign * 0.055, -0.065, 0.005],
        [sign * 0.095, -0.115, 0.01],
      ],
      {
        radiusStart: 0.042,
        radiusEnd: 0.036,
        tubularSegs: 5,
        radialSegs: 6,
        outwardNormals: true,
      },
    );
    arm.add(createToonPart(sleeveGeo, sleeveBeltMat, { outlineColor: pal.outline }));

    // Braceletes de Cipó (V2): enrolados nos punhos entre a manga e a mão
    if (isV2) {
      const braceletGeo = getCachedGeometry('flora_vine_bracelet_geo_v2', () => {
        const tor = new THREE.TorusGeometry(0.044, 0.013, 5, 8);
        tor.rotateX(Math.PI / 2);
        return tor;
      });
      arm.add(
        createToonPart(braceletGeo, vineMat, {
          name: `VineBracelet_${sideName}`,
          position: [sign * 0.082, -0.1, 0.008],
          rotation: [0, 0, sign * 0.69],
          outlineColor: pal.outline,
        }),
      );
    }

    arm.add(
      createToonPart(makeBlob(0.046, 0.046, 0.046, 7, 6), tunicMat, {
        position: [sign * 0.105, -0.13, 0.012],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };
  const armL = makeArm(0.135, 'arm_L', 1);
  const armR = makeArm(-0.135, 'arm_R', -1);

  // Cabeça creme menta facetada + touca verde escura envolvente + losango amarelo/dourado + orelhas-folha em V
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.645, 0.01);

  const headSculpt = {
    cheekFullness: 0.16,
    snoutPull: 0.06,
    jawTaper: 0.18,
    browRidge: 0.05,
    crownLift: 0.06,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('flora_sheet', 0.195, 0.178, 0.185, headSculpt, 10, 7),
      faceMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'flora_crest',
    rx: 0.195,
    ry: 0.178,
    rz: 0.185,
    sculptOpts: headSculpt,
    offsetY: -0.012,
    offsetZ: 0.009,
    pad: 1.055,
  });

  headGroup.add(
    createToonPart(
      makeBotanicalHoodGeo('flora_hood_v1', 0.198, 0.182, 0.188),
      hoodMat,
      { outlineColor: pal.outline },
    ),
  );

  // Losango na testa: em V1 é amarelo claro sutil; em V2 é a Gema Dourada 2★ expandida com brilho áureo
  const gemGeo = isV2
    ? makeExtrudedShape(
        'flora_gem_gold_v2',
        makeDiamondShape(0.046, 0.076),
        0.03,
        0.007,
        1,
      )
    : makeExtrudedShape(
        'flora_gem_sheet_v1',
        makeDiamondShape(0.034, 0.056),
        0.022,
        0.004,
        1,
      );
  headGroup.add(
    createToonPart(gemGeo, gemMat, {
      name: isV2 ? 'GoldenGem2Star' : 'ForeheadGem',
      position: isV2 ? [0, 0.192, 0.118] : [0, 0.188, 0.11],
      rotation: [-0.22, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  // Orelhas-folha grandes em V e ponta central traseira no alto da touca
  const earLeafGeo = makeSculptedLeaf('flora_ear_sheet_v1', {
    length: 0.285,
    width: 0.12,
    thickness: 0.022,
    arch: 0.02,
    cup: 0.012,
    widthSegs: 4,
    lengthSegs: 4,
  });
  const earL = createToonPart(earLeafGeo, tunicMat, {
    name: 'ear_L',
    position: [0.11, 0.145, -0.01],
    rotation: [-0.08, 0.12, -0.82],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(earLeafGeo, tunicMat, {
    name: 'ear_R',
    position: [-0.11, 0.145, -0.01],
    rotation: [-0.08, -0.12, 0.82],
    scale: [-1, 1, 1],
    outlineColor: pal.outline,
  });
  // Ponta central traseira da touca bem visível acima da nuca
  headGroup.add(
    createToonPart(earLeafGeo, hoodMat, {
      position: [0, 0.19, -0.062],
      rotation: [-0.22, 0, 0],
      scale: [0.76, 0.65, 1],
      outlineColor: pal.outline,
    }),
  );
  if (isV2) {
    // Touca dupla (V2): cristas foliadas complementares na abóbada superior traseira da touca
    const doubleHoodLeafGeo = makeSculptedLeaf('flora_double_hood_v2', {
      length: 0.18,
      width: 0.08,
      thickness: 0.018,
      arch: 0.018,
      cup: 0.01,
      widthSegs: 2,
      lengthSegs: 3,
    });
    headGroup.add(
      createToonPart(doubleHoodLeafGeo, hoodMat, {
        name: 'DoubleHood_L',
        position: [0.062, 0.185, -0.052],
        rotation: [-0.24, 0.2, -0.34],
        outlineColor: pal.outline,
      }),
      createToonPart(doubleHoodLeafGeo, hoodMat, {
        name: 'DoubleHood_R',
        position: [-0.062, 0.185, -0.052],
        rotation: [-0.24, -0.2, 0.34],
        outlineColor: pal.outline,
      }),
    );
  }
  headGroup.add(earL, earR);
  body.add(headGroup);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.set(0, 0.44, 0.34);

  return {
    head: headGroup,
    bulbOrBack: shoulderGroup,
    weaponArm: armL,
    armL,
    armR,
    earL,
    earR,
    tailSegments: [],
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
  };
}
