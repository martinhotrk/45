import type { EnemyKind, WaveDef } from '../../types/game';

export const WAVES: WaveDef[] = [
  {
    waveNumber: 1,
    title: 'Rota da Floresta',
    groups: [{ kind: 'scout', count: 6, interval: 1.1 }],
    recommendedClass: 'Ataque em Área',
    recommendedFaction: 'Fera',
    threatNote:
      'Tiquins ágeis avançam rápido. Cipoalho ou Lamparim seguram a curva inicial.',
  },
  {
    waveNumber: 2,
    title: 'Névoa da Torre',
    groups: [
      { kind: 'scout', count: 5, interval: 0.95 },
      { kind: 'wisp', count: 4, interval: 1.2 },
    ],
    recommendedClass: 'Atirador',
    recommendedFaction: 'Místico',
    threatNote:
      'Assovios flutuantes cruzam a trilha. Atiradores como Zunzal e Conchelo cobrem duas curvas.',
  },
  {
    waveNumber: 3,
    title: 'Muralha de Pedra',
    groups: [
      { kind: 'armored', count: 3, interval: 1.6 },
      { kind: 'splitter', count: 2, interval: 2.0 },
      { kind: 'scout', count: 4, interval: 0.95 },
    ],
    recommendedClass: 'Caçador de Pesados',
    recommendedFaction: 'Combate',
    threatNote:
      'Lajotas resistem a golpes leves e Cascalhos se partem em 2 estilhaços velozes ao cair!',
  },
  {
    waveNumber: 4,
    title: 'Avanço Combinado',
    groups: [
      { kind: 'wisp', count: 5, interval: 0.95 },
      { kind: 'healer', count: 2, interval: 2.3 },
      { kind: 'armored', count: 3, interval: 1.45 },
    ],
    recommendedClass: 'Suporte de Campo',
    recommendedFaction: 'Místico',
    threatNote:
      'Sussúrios curam aliados feridos pelo caminho! Interrompa o pulso ou foque os curandeiros.',
  },
  {
    waveNumber: 5,
    title: 'Bordão à frente!',
    groups: [
      { kind: 'scout', count: 5, interval: 0.8 },
      { kind: 'boss', count: 1, interval: 2.2 },
      { kind: 'armored', count: 3, interval: 1.4 },
    ],
    recommendedClass: 'Caçador de Pesados',
    recommendedFaction: 'Fera',
    threatNote:
      'Bordão vem com blindagem pesada — combine Rede Viva com Caçadores de Pesados!',
    isBossWave: true,
  },
  {
    waveNumber: 6,
    title: 'Bando Veloz',
    groups: [
      { kind: 'scout', count: 8, interval: 0.72 },
      { kind: 'splitter', count: 2, interval: 1.85 },
      { kind: 'wisp', count: 5, interval: 0.88 },
    ],
    recommendedClass: 'Ataque em Área',
    recommendedFaction: 'Místico',
    threatNote:
      'Golpes em área de Cipoalho e Lamparim limpam enxames e estilhaços de Cascalho rapidamente.',
  },
  {
    waveNumber: 7,
    title: 'Guarda Blindada',
    groups: [
      { kind: 'armored', count: 5, interval: 1.2 },
      { kind: 'healer', count: 2, interval: 2.1 },
      { kind: 'splitter', count: 2, interval: 1.9 },
      { kind: 'wisp', count: 5, interval: 0.85 },
    ],
    recommendedClass: 'Caçador de Pesados',
    recommendedFaction: 'Aço',
    threatNote:
      'Sussúrios sustentam a linha de frente. Evolua guardiões para 2★/3★ e use mira "Mais Forte"!',
  },
  {
    waveNumber: 8,
    title: 'Dupla de Bordões à frente!',
    groups: [
      { kind: 'armored', count: 5, interval: 1.1 },
      { kind: 'splitter', count: 1, interval: 2.0 },
      { kind: 'boss', count: 2, interval: 3.4 },
      { kind: 'wisp', count: 7, interval: 0.75 },
    ],
    recommendedClass: 'Caçador de Pesados',
    recommendedFaction: 'Combate',
    threatNote:
      'Reta final com dois Bordões! Ative bônus de equipe e especiais em cadeia.',
    isBossWave: true,
  },
];

function scaleSpawnInterval(base: number, mapIndex: number): number {
  const offset = Math.max(0, mapIndex - 11);
  const scale = Math.max(0.75, 1 - offset * 0.0062);
  return Math.max(0.5, Number((base * scale).toFixed(2)));
}

function buildGradualLateStageWaves(mapIndex: number): WaveDef[] {
  const offset = Math.max(0, mapIndex - 11);
  const scoutStep = Math.floor(offset / 9);
  const wispStep = Math.floor(offset / 10);
  const armorStep = Math.floor((offset + 4) / 11);
  const splitterStep = mapIndex >= 22 ? 2 : 1;
  const healerCount = mapIndex >= 18 ? 2 : mapIndex >= 12 ? 1 : 0;
  const hasMidBoss = mapIndex >= 15;
  const finalBossCount = mapIndex >= 46 ? 3 : mapIndex >= 20 ? 2 : 1;

  const waves: WaveDef[] = [
    {
      waveNumber: 1,
      title: 'Batedores da Fronteira',
      groups: [{ kind: 'scout', count: 9 + scoutStep, interval: 0.88 }],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote:
        'Tiquins ágeis avançam rápido pela rota inicial. Cubra a entrada sem gastar ouro em excesso.',
    },
    {
      waveNumber: 2,
      title: 'Névoa em Movimento',
      groups: [
        { kind: 'scout', count: 8 + scoutStep, interval: 0.84 },
        { kind: 'wisp', count: 5 + wispStep, interval: 1.04 },
      ],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Místico',
      threatNote:
        'Assovios flutuantes cruzam a trilha com os batedores. Atiradores mantêm pressão contínua.',
    },
    {
      waveNumber: 3,
      title: 'Carapaças na Rota',
      groups: [
        { kind: 'armored', count: 4 + armorStep, interval: 1.45 },
        { kind: 'splitter', count: mapIndex >= 16 ? 2 : 1, interval: 1.95 },
        { kind: 'scout', count: 6 + Math.floor(scoutStep / 2), interval: 0.82 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote:
        'Cascalhos se partem em 2 estilhaços velozes ao cair e escoltam as Lajotas blindadas!',
    },
    {
      waveNumber: 4,
      title: healerCount > 0 ? 'Vanguarda Sustentada' : 'Avanço Combinado',
      groups: [
        { kind: 'armored', count: 5 + armorStep, interval: 1.38 },
        { kind: 'wisp', count: 6 + wispStep, interval: 0.94 },
        ...(healerCount > 0
          ? [{ kind: 'healer' as EnemyKind, count: healerCount, interval: 2.25 }]
          : [{ kind: 'scout' as EnemyKind, count: 6, interval: 0.8 }]),
      ],
      recommendedClass: 'Suporte de Campo',
      recommendedFaction: 'Místico',
      threatNote:
        healerCount > 0
          ? 'Sussúrios canalizam cura em aliados feridos! Use atordoamento ou foco concentrado.'
          : 'Pressão mista de blindados e espectros. Prepare reforços antes do clímax central.',
    },
    {
      waveNumber: 5,
      title: hasMidBoss ? 'Bordão na Vanguarda!' : 'Coluna de Ardósia',
      groups: [
        { kind: 'armored', count: 6 + armorStep, interval: 1.3 },
        { kind: 'scout', count: 7 + scoutStep, interval: 0.76 },
        ...(hasMidBoss
          ? [{ kind: 'boss' as EnemyKind, count: 1, interval: 2.4 }]
          : [
              { kind: 'splitter' as EnemyKind, count: 1, interval: 1.9 },
              { kind: 'wisp' as EnemyKind, count: 5 + wispStep, interval: 0.92 },
            ]),
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Fera',
      threatNote: hasMidBoss
        ? 'Bordão lidera o bloco central — combine redução de velocidade com Caçadores de Pesados!'
        : 'Formação blindada densa no meio da fase. Ajuste a mira para "Mais Forte".',
      isBossWave: hasMidBoss || undefined,
    },
    {
      waveNumber: 6,
      title: 'Bando Fragmentado',
      groups: [
        { kind: 'scout', count: 8 + scoutStep, interval: 0.72 },
        { kind: 'splitter', count: splitterStep, interval: 1.8 },
        { kind: 'wisp', count: 6 + wispStep, interval: 0.86 },
      ],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Místico',
      threatNote:
        'Ataques em área limpam enxames e estilhaços de Cascalho antes que alcancem o Farol.',
    },
    {
      waveNumber: 7,
      title: 'Guarda Blindada',
      groups: [
        { kind: 'armored', count: 6 + armorStep, interval: 1.2 },
        ...(healerCount > 0
          ? [{ kind: 'healer' as EnemyKind, count: healerCount, interval: 2.05 }]
          : []),
        { kind: 'splitter', count: splitterStep, interval: 1.85 },
        { kind: 'wisp', count: 6 + wispStep, interval: 0.82 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Aço',
      threatNote:
        'Última guarda antes do clímax. Promova seus guardiões principais e alinhe sinergias.',
    },
    {
      waveNumber: 8,
      title:
        finalBossCount >= 2
          ? 'Clímax: Bordões à frente!'
          : 'Clímax: Bordão Líder!',
      groups: [
        { kind: 'armored', count: 5 + armorStep, interval: 1.15 },
        { kind: 'splitter', count: mapIndex >= 28 ? 2 : 1, interval: 1.9 },
        { kind: 'boss', count: finalBossCount, interval: 3.3 },
        { kind: 'wisp', count: 7 + wispStep, interval: 0.76 },
        ...(mapIndex >= 36
          ? [{ kind: 'healer' as EnemyKind, count: 1, interval: 2.1 }]
          : []),
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote:
        finalBossCount >= 2
          ? 'Reta final com múltiplos Bordões! Sincronize bônus de equipe e especiais.'
          : 'Bordão líder marcha na retaguarda! Concentre dano perfurante e controle.',
      isBossWave: true,
    },
  ];

  // Berranteiro continua presente em fases 11–50
  waves[3].groups.push({
    kind: 'berranteiro',
    count: mapIndex >= 22 ? 2 : 1,
    interval: 2.0,
  });
  waves[5].groups.push({
    kind: 'berranteiro',
    count: mapIndex >= 28 ? 2 : 1,
    interval: 1.9,
  });
  if (mapIndex >= 16) {
    waves[6].groups.push({
      kind: 'berranteiro',
      count: mapIndex >= 38 ? 2 : 1,
      interval: 1.85,
    });
  }

  // Escudeco — estreia na Fase 14 e escala gradualmente até a Fase 50
  if (mapIndex >= 14) {
    const isCap5Late = mapIndex >= 33;
    waves[2].groups.push({
      kind: 'escudeco',
      count: mapIndex === 14 ? 1 : 2,
      interval: 1.8,
    });
    waves[5].groups.push({
      kind: 'escudeco',
      count: mapIndex === 14 ? 1 : 2,
      interval: 1.75,
    });
    if (mapIndex >= 15) {
      waves[4].groups.push({ kind: 'escudeco', count: 2, interval: 1.7 });
      waves[6].groups.push({
        kind: 'escudeco',
        count: mapIndex >= 22 ? 3 : 2,
        interval: 1.6,
      });
    }
    if (mapIndex >= 16) {
      waves[7].groups.push({
        kind: 'escudeco',
        count: isCap5Late ? 3 : 2,
        interval: 1.55,
      });
    }
    if (mapIndex <= 16) {
      waves[2].threatNote =
        'Escudeco avança com Guarda Frontal! Ataques pelas costas e zonas no chão ignoram o escudo.';
    }
  }

  // Desatador — estreia na Fase 18 e segue até a Fase 50
  if (mapIndex >= 18) {
    const isCap5Late = mapIndex >= 33;
    waves[1].groups.push({
      kind: 'desatador',
      count: mapIndex >= 20 ? 3 : 2,
      interval: 1.45,
    });
    waves[5].groups.push({
      kind: 'desatador',
      count: mapIndex >= 24 ? 4 : mapIndex >= 20 ? 3 : 2,
      interval: 1.35,
    });
    if (mapIndex >= 19) {
      waves[3].groups.push({
        kind: 'desatador',
        count: mapIndex >= 24 ? 3 : 2,
        interval: 1.4,
      });
    }
    if (mapIndex >= 20) {
      waves[7].groups.push({
        kind: 'desatador',
        count: isCap5Late ? 3 : 2,
        interval: 1.3,
      });
    }
    if (mapIndex <= 20) {
      waves[1].threatNote =
        'Desatador tem Passo Desatado: reduz lentidão em 30% e escapa antes de enraizamentos.';
    }
  }

  // Quebra-selo — estreia na Fase 24 e segue até a Fase 50
  if (mapIndex >= 24) {
    const isCap5Late = mapIndex >= 33;
    waves[3].groups.push({
      kind: 'quebra_selo',
      count: mapIndex >= 26 ? 2 : 1,
      interval: 2.1,
    });
    waves[6].groups.push({
      kind: 'quebra_selo',
      count: mapIndex >= 25 ? 2 : 1,
      interval: 1.95,
    });
    if (mapIndex >= 25) {
      waves[5].groups.push({ kind: 'quebra_selo', count: 2, interval: 1.95 });
    }
    if (mapIndex >= 26) {
      waves[7].groups.push({
        kind: 'quebra_selo',
        count: isCap5Late ? 2 : 1,
        interval: 1.9,
      });
    }
    if (mapIndex <= 26) {
      waves[3].threatNote =
        'Quebra-selo emite Ruptura de Aura e reduz em 40% as auras passivas locais por 2s!';
    }
  }

  // Rastreiro — estreia na Fase 30 e segue até a Fase 50
  if (mapIndex >= 30) {
    const isCap5Late = mapIndex >= 33;
    waves[3].groups.push({
      kind: 'rastreiro',
      count: mapIndex >= 31 ? 2 : 1,
      interval: 1.85,
    });
    waves[6].groups.push({
      kind: 'rastreiro',
      count: mapIndex >= 32 ? 3 : 2,
      interval: 1.75,
    });
    if (mapIndex >= 31) {
      waves[5].groups.push({ kind: 'rastreiro', count: 2, interval: 1.75 });
      waves[7].groups.push({
        kind: 'rastreiro',
        count: isCap5Late ? 3 : 2,
        interval: 1.65,
      });
    }
    if (mapIndex >= 36) {
      waves[1].groups.push({ kind: 'rastreiro', count: 1, interval: 1.9 });
    }
    if (mapIndex <= 32) {
      waves[3].threatNote =
        'Rastreiro usa Mira Distante contra o guardião mais distante ao alcance! Proteja a retaguarda.';
    }
  }

  for (const wave of waves) {
    for (const group of wave.groups) {
      group.interval = scaleSpawnInterval(group.interval, mapIndex);
    }
  }

  return waves;
}

export function makeWavesForStage(mapIndex: number): WaveDef[] {
  if (mapIndex < 11) {
    return WAVES.map((w) => ({
      ...w,
      groups: w.groups.map((g) => ({ ...g })),
    }));
  }
  return buildGradualLateStageWaves(mapIndex);
}


