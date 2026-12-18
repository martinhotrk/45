import type { WaveDef } from '../../types/game';

/**
 * Ondas dedicadas do Capítulo 1 (Vale Clássico · Fases 1 a 10).
 * Curva C2 de crescimento de ondas:
 * - Fases 1 e 2: 4 ondas
 * - Fases 3 e 4: 5 ondas
 * - Fases 5 e 6: 6 ondas
 * - Fases 7 a 10: 8 ondas
 *
 * Progressão de inimigos:
 * - Sem curandeiro (healer) e sem divisor (splitter) em nenhuma das 10 fases.
 * - Fases 1 a 3: apenas batedores (scout / Tiquim).
 * - Fases 4 a 6: batedores e espectros (wisp / Assovio), com estreia gradual de Berranteiro nas Fases 5 e 6.
 * - Fases 7 a 9: batedores, espectros e blindados (armored / Lajota antecipada na Fase 7).
 * - Fase 10: batedores, espectros, blindados e o chefe (boss / Bordão na onda 8).
 */
export const WAVES_CAP1: Record<number, WaveDef[]> = {
  1: [
    {
      waveNumber: 1,
      title: 'Trilha do Vale',
      groups: [{ kind: 'scout', count: 5, interval: 1.2 }],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote:
        'Tiquins avançam rápido. Cipoalho ou Bumbatu cobrem a curva inicial.',
    },
    {
      waveNumber: 2,
      title: 'Avanço Veloz',
      groups: [{ kind: 'scout', count: 7, interval: 1.1 }],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Combate',
      threatNote:
        'Batedores em fila contínua. Posicione atiradores para cobertura linear.',
    },
    {
      waveNumber: 3,
      title: 'Bando Crescente',
      groups: [{ kind: 'scout', count: 9, interval: 1.0 }],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote:
        'O grupo se desloca em bloco. Mantenha os guardiões cobrindo os cantos.',
    },
    {
      waveNumber: 4,
      title: 'Enxame Final',
      groups: [{ kind: 'scout', count: 12, interval: 0.9 }],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Combate',
      threatNote:
        'Onda final de batedores! Foque o alcance próximo à aproximação do Farol.',
    },
  ],
  2: [
    {
      waveNumber: 1,
      title: 'Primeira Travessia',
      groups: [{ kind: 'scout', count: 6, interval: 1.15 }],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote:
        'Tiquins cruzam a ponte leste. Cubra as cabeceiras da ponte.',
    },
    {
      waveNumber: 2,
      title: 'Curvas da Ponte',
      groups: [{ kind: 'scout', count: 8, interval: 1.05 }],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Combate',
      threatNote:
        'O bando serpenteia o rio. Atiradores alcançam ambos os lados.',
    },
    {
      waveNumber: 3,
      title: 'Pressão nas Margens',
      groups: [{ kind: 'scout', count: 11, interval: 0.95 }],
      recommendedClass: 'Suporte de Campo',
      recommendedFaction: 'Combate',
      threatNote:
        'Batedores acelerados pelo caminho. Fortaleça os aliados com Birutim.',
    },
    {
      waveNumber: 4,
      title: 'Carga das Pontes',
      groups: [{ kind: 'scout', count: 14, interval: 0.85 }],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote:
        'Enxame contínuo através das pontes! Sincronize ataques de impacto.',
    },
  ],
  3: [
    {
      waveNumber: 1,
      title: 'Vau de Entrada',
      groups: [{ kind: 'scout', count: 6, interval: 1.1 }],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote:
        'Tiquins avançam pela água baixa. Cubra a primeira curva.',
    },
    {
      waveNumber: 2,
      title: 'Estreito do Rio',
      groups: [{ kind: 'scout', count: 8, interval: 1.0 }],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Combate',
      threatNote:
        'Disparos contínuos seguram a rota estreita.',
    },
    {
      waveNumber: 3,
      title: 'Cruzamento Duplo',
      groups: [{ kind: 'scout', count: 10, interval: 0.95 }],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Combate',
      threatNote:
        'Batedores em ritmo firme. Posicione guardiões com alcance longo.',
    },
    {
      waveNumber: 4,
      title: 'Avanço dos Batedores',
      groups: [{ kind: 'scout', count: 12, interval: 0.85 }],
      recommendedClass: 'Suporte de Campo',
      recommendedFaction: 'Combate',
      threatNote:
        'Mantenha bônus de equipe ativo para maximizar o dano.',
    },
    {
      waveNumber: 5,
      title: 'Horda das Pontes',
      groups: [{ kind: 'scout', count: 15, interval: 0.8 }],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote:
        'Clímax da Fase 3! Concentre poder em área para concluir a fase e resgatar Dobrim.',
    },
  ],
  4: [
    {
      waveNumber: 1,
      title: 'Trilha da Clareira',
      groups: [{ kind: 'scout', count: 7, interval: 1.0 }],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote:
        'Batedores abrem o caminho na clareira.',
    },
    {
      waveNumber: 2,
      title: 'Ecos Espectrais',
      groups: [
        { kind: 'scout', count: 6, interval: 0.95 },
        { kind: 'wisp', count: 3, interval: 1.25 },
      ],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Fera',
      threatNote:
        'Assovios espectrais cruzam o centro! Guardiões de precisão evitam vazamentos.',
    },
    {
      waveNumber: 3,
      title: 'Névoa Espiralada',
      groups: [
        { kind: 'scout', count: 7, interval: 0.9 },
        { kind: 'wisp', count: 4, interval: 1.2 },
      ],
      recommendedClass: 'Suporte de Campo',
      recommendedFaction: 'Combate',
      threatNote:
        'Assovios e Tiquins intercalados. Mantenha suporte de cadência.',
    },
    {
      waveNumber: 4,
      title: 'Vórtice Sombrio',
      groups: [
        { kind: 'scout', count: 8, interval: 0.85 },
        { kind: 'wisp', count: 6, interval: 1.1 },
      ],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Combate',
      threatNote:
        'Espectros avançam em linha. Foque ataques contínuos.',
    },
    {
      waveNumber: 5,
      title: 'Ventos da Clareira',
      groups: [
        { kind: 'scout', count: 10, interval: 0.8 },
        { kind: 'wisp', count: 7, interval: 1.0 },
      ],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote:
        'Último avanço na espiral! Use habilidades de recuo e controle.',
    },
  ],
  5: [
    {
      waveNumber: 1,
      title: 'Primeira Curva',
      groups: [{ kind: 'scout', count: 7, interval: 0.95 }],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Combate',
      threatNote:
        'Pactário disponível! Abra o Contrato na barra superior para apostar Ouro e buscar bônus por onda.',
    },
    {
      waveNumber: 2,
      title: 'Ventos Gêmeos',
      groups: [
        { kind: 'scout', count: 6, interval: 0.9 },
        { kind: 'wisp', count: 4, interval: 1.2 },
      ],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Fera',
      threatNote:
        'Assovios sobrevoam o vale. Guardiões com cadência mantêm o Farol seguro.',
    },
    {
      waveNumber: 3,
      title: 'Passagem Cortada',
      groups: [
        { kind: 'scout', count: 8, interval: 0.85 },
        { kind: 'wisp', count: 5, interval: 1.15 },
      ],
      recommendedClass: 'Suporte de Campo',
      recommendedFaction: 'Combate',
      threatNote:
        'Grupos rápidos se alternam. Reforce o centro das curvas.',
    },
    {
      waveNumber: 4,
      title: 'Corredores da Bruma',
      groups: [
        { kind: 'scout', count: 8, interval: 0.8 },
        { kind: 'wisp', count: 6, interval: 1.1 },
        { kind: 'berranteiro', count: 1, interval: 2.2 },
      ],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote:
        'Estreia do Berranteiro! Seu Pulso de Ruído reduz temporariamente a cadência dos guardiões próximos.',
    },
    {
      waveNumber: 5,
      title: 'Revoada Veloz',
      groups: [
        { kind: 'scout', count: 10, interval: 0.78 },
        { kind: 'wisp', count: 7, interval: 1.05 },
        { kind: 'berranteiro', count: 1, interval: 2.1 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote:
        'Ritmo acelerado nas duas curvas. Interrompa ou elimine o Berranteiro antes do pulso.',
    },
    {
      waveNumber: 6,
      title: 'Onda Triunfante',
      groups: [
        { kind: 'scout', count: 12, interval: 0.75 },
        { kind: 'wisp', count: 8, interval: 0.95 },
        { kind: 'berranteiro', count: 2, interval: 2.0 },
      ],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Combate',
      threatNote:
        'Dois Berranteiros acompanham a investida final. Feche as Curvas Gêmeas com equipe firme.',
    },
  ],
  6: [
    {
      waveNumber: 1,
      title: 'Arco de Entrada',
      groups: [{ kind: 'scout', count: 8, interval: 0.9 }],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote:
        'Batedores avançam pelo topo do arco. Cubra a primeira descida.',
    },
    {
      waveNumber: 2,
      title: 'Brumas do Sul',
      groups: [
        { kind: 'scout', count: 7, interval: 0.88 },
        { kind: 'wisp', count: 4, interval: 1.15 },
      ],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Combate',
      threatNote:
        'Assovios descem a encosta. Posicione atiradores na curva inferior.',
    },
    {
      waveNumber: 3,
      title: 'Travessia Curva',
      groups: [
        { kind: 'scout', count: 8, interval: 0.82 },
        { kind: 'wisp', count: 6, interval: 1.1 },
        { kind: 'berranteiro', count: 1, interval: 2.1 },
      ],
      recommendedClass: 'Suporte de Campo',
      recommendedFaction: 'Fera',
      threatNote:
        'Espectros em voo rápido com suporte de Berranteiro. Eleve o alcance com suporte.',
    },
    {
      waveNumber: 4,
      title: 'Pressão Meridional',
      groups: [
        { kind: 'scout', count: 10, interval: 0.78 },
        { kind: 'wisp', count: 7, interval: 1.05 },
      ],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote:
        'Enxames velozes. Combine lentidão e dano concentrado.',
    },
    {
      waveNumber: 5,
      title: 'Avante das Sombras',
      groups: [
        { kind: 'scout', count: 11, interval: 0.75 },
        { kind: 'wisp', count: 8, interval: 0.98 },
        { kind: 'berranteiro', count: 2, interval: 1.95 },
      ],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Combate',
      threatNote:
        'Berranteiros reduzem a cadência local em 20%; mantenha bônus de Birutim e sinergias ativos.',
    },
    {
      waveNumber: 6,
      title: 'Arco Definitivo',
      groups: [
        { kind: 'scout', count: 14, interval: 0.7 },
        { kind: 'wisp', count: 9, interval: 0.9 },
        { kind: 'berranteiro', count: 2, interval: 1.85 },
      ],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Combate',
      threatNote:
        'Fim do setor sul. Prepare-se para tropas blindadas no próximo setor!',
    },
  ],
  7: [
    {
      waveNumber: 1,
      title: 'Primeiro Degrau',
      groups: [{ kind: 'scout', count: 6, interval: 0.95 }],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote:
        'Batedores sobem os degraus da colina.',
    },
    {
      waveNumber: 2,
      title: 'Névoa da Encosta',
      groups: [
        { kind: 'scout', count: 6, interval: 0.9 },
        { kind: 'wisp', count: 4, interval: 1.1 },
      ],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Combate',
      threatNote:
        'Assovios acompanham os corredores. Cubra as transições de nível.',
    },
    {
      waveNumber: 3,
      title: 'Muralha de Pedra',
      groups: [
        { kind: 'armored', count: 2, interval: 1.8 },
        { kind: 'scout', count: 6, interval: 0.9 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote:
        'Lajotas blindadas na rota! Bumbatu e Caçadores de Pesados rompem sua armadura.',
    },
    {
      waveNumber: 4,
      title: 'Coluna de Ardósia',
      groups: [
        { kind: 'armored', count: 3, interval: 1.65 },
        { kind: 'wisp', count: 5, interval: 1.05 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote:
        'Lajotas resistem a golpes leves. Use atordoamento e dano perfurante.',
    },
    {
      waveNumber: 5,
      title: 'Escalada Combinada',
      groups: [
        { kind: 'armored', count: 3, interval: 1.55 },
        { kind: 'scout', count: 6, interval: 0.85 },
        { kind: 'wisp', count: 4, interval: 1.0 },
      ],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote:
        'Tropas mistas nos degraus. Alinhe guardiões de área e atiradores.',
    },
    {
      waveNumber: 6,
      title: 'Marcha de Pedra',
      groups: [
        { kind: 'armored', count: 4, interval: 1.45 },
        { kind: 'scout', count: 7, interval: 0.8 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote:
        'Blindados protegendo a dianteira. Foque os alvos mais fortes.',
    },
    {
      waveNumber: 7,
      title: 'Batalhão das Rochas',
      groups: [
        { kind: 'armored', count: 4, interval: 1.35 },
        { kind: 'wisp', count: 6, interval: 0.95 },
        { kind: 'scout', count: 6, interval: 0.8 },
      ],
      recommendedClass: 'Suporte de Campo',
      recommendedFaction: 'Combate',
      threatNote:
        'Ritmo intenso na subida. Eleve guardiões para 2★ com ouro de combate.',
    },
    {
      waveNumber: 8,
      title: 'Topo da Colina',
      groups: [
        { kind: 'armored', count: 5, interval: 1.25 },
        { kind: 'scout', count: 8, interval: 0.75 },
        { kind: 'wisp', count: 6, interval: 0.9 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote:
        'Resista à investida pesada de Lajotas para garantir as 3 estrelas!',
    },
  ],
  8: [
    {
      waveNumber: 1,
      title: 'Borda Esmeralda',
      groups: [{ kind: 'scout', count: 7, interval: 0.9 }],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote: 'Batedores avançam pelas bordas do planalto.',
    },
    {
      waveNumber: 2,
      title: 'Sussurros do Planalto',
      groups: [
        { kind: 'scout', count: 6, interval: 0.85 },
        { kind: 'wisp', count: 4, interval: 1.05 },
      ],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Místico',
      threatNote: 'Assovios rápidos buscam contornar as torres.',
    },
    {
      waveNumber: 3,
      title: 'Frente Rochosa',
      groups: [
        { kind: 'armored', count: 3, interval: 1.6 },
        { kind: 'scout', count: 6, interval: 0.85 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote: 'Lajotas reforçam a linha de frente do planalto.',
    },
    {
      waveNumber: 4,
      title: 'Divisão de Forças',
      groups: [
        { kind: 'armored', count: 3, interval: 1.5 },
        { kind: 'wisp', count: 6, interval: 1.0 },
      ],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Combate',
      threatNote: 'Espectros e blindados dividem a atenção das torres.',
    },
    {
      waveNumber: 5,
      title: 'Pressão Contínua',
      groups: [
        { kind: 'armored', count: 4, interval: 1.45 },
        { kind: 'scout', count: 6, interval: 0.8 },
        { kind: 'wisp', count: 4, interval: 0.95 },
      ],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote: 'Enxames velozes escoltam os blindados.',
    },
    {
      waveNumber: 6,
      title: 'Avanço Esmeralda',
      groups: [
        { kind: 'armored', count: 4, interval: 1.35 },
        { kind: 'wisp', count: 7, interval: 0.9 },
        { kind: 'scout', count: 6, interval: 0.75 },
        { kind: 'berranteiro', count: 1, interval: 2.0 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote: 'Use mira no Mais Forte para derrubar as Lajotas e evite o pulso do Berranteiro.',
    },
    {
      waveNumber: 7,
      title: 'Horda do Planalto',
      groups: [
        { kind: 'armored', count: 5, interval: 1.3 },
        { kind: 'scout', count: 8, interval: 0.75 },
        { kind: 'wisp', count: 5, interval: 0.9 },
      ],
      recommendedClass: 'Suporte de Campo',
      recommendedFaction: 'Aço',
      threatNote: 'Mantenha bônus de cadência ativo em toda a linha defensiva.',
    },
    {
      waveNumber: 8,
      title: 'Cerco do Platô',
      groups: [
        { kind: 'armored', count: 6, interval: 1.2 },
        { kind: 'scout', count: 9, interval: 0.7 },
        { kind: 'wisp', count: 6, interval: 0.85 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote: 'Onda final com esquadrão completo de Lajotas!',
    },
  ],
  9: [
    {
      waveNumber: 1,
      title: 'Anel Exterior',
      groups: [{ kind: 'scout', count: 8, interval: 0.85 }],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote: 'Tiquins correm pelo anel externo da floresta.',
    },
    {
      waveNumber: 2,
      title: 'Sombras do Bosque',
      groups: [
        { kind: 'scout', count: 6, interval: 0.8 },
        { kind: 'wisp', count: 5, interval: 1.0 },
      ],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Místico',
      threatNote: 'Assovios voam entre as copas das árvores.',
    },
    {
      waveNumber: 3,
      title: 'Escudo das Folhas',
      groups: [
        { kind: 'armored', count: 3, interval: 1.55 },
        { kind: 'scout', count: 7, interval: 0.8 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote: 'Lajotas pesadas entram na trilha circular.',
    },
    {
      waveNumber: 4,
      title: 'Espiral Boscosa',
      groups: [
        { kind: 'armored', count: 4, interval: 1.45 },
        { kind: 'wisp', count: 6, interval: 0.95 },
      ],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Combate',
      threatNote: 'Posicione atiradores no centro para cobrir duas passagens.',
    },
    {
      waveNumber: 5,
      title: 'Matilha do Anel',
      groups: [
        { kind: 'armored', count: 4, interval: 1.35 },
        { kind: 'scout', count: 7, interval: 0.78 },
        { kind: 'wisp', count: 5, interval: 0.9 },
      ],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote: 'Tropas em ritmo constante. Sincronize especiais de controle.',
    },
    {
      waveNumber: 6,
      title: 'Cerco Arbóreo',
      groups: [
        { kind: 'armored', count: 5, interval: 1.3 },
        { kind: 'scout', count: 8, interval: 0.72 },
        { kind: 'wisp', count: 6, interval: 0.85 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote: 'Armaduras espessas. Quebre a blindagem com Bumbatu.',
    },
    {
      waveNumber: 7,
      title: 'Torrente de Sombras',
      groups: [
        { kind: 'armored', count: 5, interval: 1.25 },
        { kind: 'wisp', count: 8, interval: 0.82 },
        { kind: 'scout', count: 7, interval: 0.7 },
      ],
      recommendedClass: 'Suporte de Campo',
      recommendedFaction: 'Místico',
      threatNote: 'Grande densidade de inimigos na aproximação final.',
    },
    {
      waveNumber: 8,
      title: 'Última Guarda do Bosque',
      groups: [
        { kind: 'armored', count: 6, interval: 1.15 },
        { kind: 'scout', count: 10, interval: 0.68 },
        { kind: 'wisp', count: 7, interval: 0.8 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote: 'Vença a guarda do bosque para desbloquear o Bastião da Campina!',
    },
  ],
  10: [
    {
      waveNumber: 1,
      title: 'Portões do Bastião',
      groups: [{ kind: 'scout', count: 8, interval: 0.85 }],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote: 'Batedores sondam os portões do Bastião.',
    },
    {
      waveNumber: 2,
      title: 'Sentinelas Espectrais',
      groups: [
        { kind: 'scout', count: 7, interval: 0.8 },
        { kind: 'wisp', count: 5, interval: 1.0 },
      ],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Místico',
      threatNote: 'Assovios tentam sobrevoar a muralha.',
    },
    {
      waveNumber: 3,
      title: 'Palanque de Ardósia',
      groups: [
        { kind: 'armored', count: 3, interval: 1.5 },
        { kind: 'scout', count: 7, interval: 0.8 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote: 'Lajotas avançam em formação blindada.',
    },
    {
      waveNumber: 4,
      title: 'Artilharia Ligeira',
      groups: [
        { kind: 'armored', count: 4, interval: 1.4 },
        { kind: 'wisp', count: 6, interval: 0.95 },
      ],
      recommendedClass: 'Atirador',
      recommendedFaction: 'Combate',
      threatNote: 'Foque nos espectros antes que se aproximem do Farol.',
    },
    {
      waveNumber: 5,
      title: 'Vanguarda do Bastião',
      groups: [
        { kind: 'armored', count: 4, interval: 1.35 },
        { kind: 'scout', count: 7, interval: 0.75 },
        { kind: 'wisp', count: 5, interval: 0.9 },
      ],
      recommendedClass: 'Ataque em Área',
      recommendedFaction: 'Fera',
      threatNote: 'Use habilidades ativáveis e mantenha guardiões em 2★.',
    },
    {
      waveNumber: 6,
      title: 'Marcha do Bastião',
      groups: [
        { kind: 'armored', count: 5, interval: 1.25 },
        { kind: 'scout', count: 8, interval: 0.7 },
        { kind: 'wisp', count: 6, interval: 0.85 },
        { kind: 'berranteiro', count: 1, interval: 2.0 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote: 'Blindados pesados protegem a retaguarda sob apoio sonoro de Berranteiro.',
    },
    {
      waveNumber: 7,
      title: 'Alerta Geral',
      groups: [
        { kind: 'armored', count: 5, interval: 1.2 },
        { kind: 'wisp', count: 8, interval: 0.8 },
        { kind: 'scout', count: 7, interval: 0.68 },
      ],
      recommendedClass: 'Suporte de Campo',
      recommendedFaction: 'Aço',
      threatNote: 'O líder colossal se prepara para emergir na próxima onda!',
    },
    {
      waveNumber: 8,
      title: 'Clímax: Bordão Líder!',
      groups: [
        { kind: 'scout', count: 6, interval: 0.75 },
        { kind: 'wisp', count: 6, interval: 0.8 },
        { kind: 'armored', count: 4, interval: 1.4 },
        { kind: 'boss', count: 1, interval: 2.5 },
      ],
      recommendedClass: 'Caçador de Pesados',
      recommendedFaction: 'Combate',
      threatNote:
        'Bordão líder na retaguarda da onda! Concentre Caçadores de Pesados e habilidades especiais!',
      isBossWave: true,
    },
  ],
};
