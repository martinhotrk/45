import type { PowerEvolutionConfig } from '../../types/game';

export const EVOLVED_POWER_IDS = {
  CIPOALHO: 'semente_marcadora',
  CIPOALHO_V2: 'casulo_de_raizes',
  LAMPARIM: 'farol_de_brasa',
  LAMPARIM_V2: 'lanterna_guardia',
  COFRELO: 'escotilha_blindada',
  CONCHELO: 'casco_ressonante',
  BUMBATU: 'baqueta_sismica',
  BIRUTIM: 'brisa_de_desvio',
  NEVOAR: 'nuvem_de_orvalho',
  ZUNZAL: 'giro_eletrico',
  POTIRA: 'flecha_sinalizadora',
  LUNALITO: 'ancora_lunar',
  DOBRIM: 'fita_de_impulso',
  PACTARIO: 'selo_de_anulacao',
} as const;

export const EVOLVED_CIPOALHO_CONFIG = {
  markDuration: 5.0,
  markBonus: 0.25,
  poisonDuration: 4.5,
  poisonDps: 28,
} as const;

export const EVOLVED_LAMPARIM_CONFIG = {
  coneRange: 2.95,
  coneCosHalfAngle: Math.cos((34 * Math.PI) / 180),
  coneDamageScale: 0.65,
  markDuration: 4.0,
  markBonus: 0.18,
} as const;

export const EVOLVED_COFRELO_CONFIG = {
  shieldDuration: 4.5,
  blockCharges: 2,
  shieldGainRatio: 0.25,
  maxShieldRatio: 0.4,
} as const;

export const EVOLVED_CONCHELO_CONFIG = {
  shellDuration: 4.2,
  rangedDeflectCharges: 2,
  pulseRadius: 1.85,
  pulseDamageScale: 0.55,
  pulseSlowFactor: 0.25,
  pulseSlowDuration: 2.2,
} as const;

export const EVOLVED_BUMBATU_CONFIG = {
  seismicRadius: 2.35,
  seismicDamageScale: 0.6,
  stunDuration: 1.1,
} as const;

export const EVOLVED_BIRUTIM_CONFIG = {
  breezeDuration: 4.5,
  deflectCharges: 1,
} as const;

export const EVOLVED_NEVOAR_CONFIG = {
  mistDuration: 4.5,
  deflectCharges: 2,
} as const;

export const EVOLVED_ZUNZAL_CONFIG = {
  staticRadius: 2.3,
  maxTargets: 3,
  arcDamageScale: 0.72,
  wetShockStunSeconds: 0.55,
} as const;

export const EVOLVED_POTIRA_CONFIG = {
  beaconRadius: 1.95,
  beaconDuration: 4.5,
  beaconDps: 6,
  beaconSlow: 0.12,
  markDuration: 2.5,
  markBonus: 0.22,
} as const;

export const EVOLVED_LUNALITO_CONFIG = {
  castRange: 2.75,
  zoneRadius: 1.9,
  zoneDuration: 4.5,
  zoneSlow: 0.52,
  zoneDps: 22,
  cooldownSeconds: 10,
} as const;

export const EVOLVED_DOBRIM_CONFIG = {
  castRange: 2.95,
  buffDuration: 5.0,
  speedBuffAmount: 0.42,
  cooldownReductionSeconds: 3.0,
  energyBonus: 1,
  cooldownSeconds: 10,
} as const;

export const EVOLVED_PACTARIO_CONFIG = {
  maxEnergy: 3,
  armorStripDuration: 3.5,
  bonusDamageScale: 0.6,
  interruptedAbilityCooldown: 4.5,
} as const;

export const CIPOALHO_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: EVOLVED_POWER_IDS.CIPOALHO,
  name: 'Semente Marcadora',
  replacesPowerName: 'Rede Viva',
  description:
    'Substitui a zona de raízes em área por uma semente viva que marca e envenena intensamente um único alvo.',
  specialAttackName: 'Semente Marcadora',
  specialDescription:
    'Lança semente luminosa no alvo único, aplicando Marcação de Alvo (+25% de dano sofrido) e veneno intenso por 4,5s sem enraizamento em área.',
};

export const LAMPARIM_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: EVOLVED_POWER_IDS.LAMPARIM,
  name: 'Farol de Brasa',
  replacesPowerName: 'Pó de Vaga-luz',
  description:
    'Substitui as faíscas pós-morte por um facho cônico direcional que queima e marca vários inimigos à frente.',
  specialAttackName: 'Farol de Brasa',
  specialDescription:
    'Projeta um facho cônico de brasa dourada em direção ao alvo, causando dano em cone e marcando inimigos atingidos (+18% de dano sofrido).',
};

export const COFRELO_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: EVOLVED_POWER_IDS.COFRELO,
  name: 'Escotilha Blindada',
  replacesPowerName: 'Giro do Mealheiro',
  description:
    'Substitui o atordoamento em área por uma cúpula blindada frontal que concede escudo e bloqueia até 2 ataques diretos.',
  specialAttackName: 'Escotilha Blindada',
  specialDescription:
    'Ergue escotilha de aço com borda dourada por 4,5s, ganhando escudo próprio e bloqueando até 2 golpes inimigos sem atordoar.',
};

export const CONCHELO_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: EVOLVED_POWER_IDS.CONCHELO,
  name: 'Casco Ressonante',
  replacesPowerName: 'Badalada',
  description:
    'Substitui o recuo na trilha por uma cúpula sônica ao redor de Conchelo que desvia projéteis e emite pulso sonoro.',
  specialAttackName: 'Casco Ressonante',
  specialDescription:
    'Cria cúpula sônica por 4,2s que desvia até 2 projéteis inimigos e dispara pulso sonoro de área com lentidão leve.',
};

export const BUMBATU_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: EVOLVED_POWER_IDS.BUMBATU,
  name: 'Baqueta Sísmica',
  replacesPowerName: 'Rufar',
  description:
    'Substitui a quebra de armadura prolongada por uma batida sísmica ampla em anéis que atordoa brevemente inimigos próximos.',
  specialAttackName: 'Baqueta Sísmica',
  specialDescription:
    'Golpeia o tambor no chão gerando ondas sísmicas douradas em 2,35m que causam dano em área e atordoam brevemente os inimigos.',
};

export const BIRUTIM_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: EVOLVED_POWER_IDS.BIRUTIM,
  name: 'Brisa de Desvio',
  replacesPowerName: 'Vento a Favor',
  description:
    'Substitui o bônus de cadência por uma corrente de vento protetora que desvia o próximo ataque contra Birutim e um aliado próximo.',
  specialAttackName: 'Brisa de Desvio',
  specialDescription:
    'Sopra fitas de vento esmeralda em Birutim e no aliado próximo, bloqueando 1 ataque direto em cada por até 4,5s.',
};

export const NEVOAR_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: EVOLVED_POWER_IDS.NEVOAR,
  name: 'Nuvem de Orvalho',
  replacesPowerName: 'Véu',
  description:
    'Substitui a amplificação de dano na trilha por um manto de névoa protetora sobre o aliado próximo, desviando ataques.',
  specialAttackName: 'Nuvem de Orvalho',
  specialDescription:
    'Envolve o aliado próximo (ou a si mesmo) em névoa ciano por 4,5s, desviando até 2 ataques diretos inimigos.',
};

export const ZUNZAL_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: EVOLVED_POWER_IDS.ZUNZAL,
  name: 'Giro Elétrico',
  replacesPowerName: 'Rasante',
  description:
    'Substitui o bônus de dano por distância por um loop elétrico de curto alcance que descarrega arcos em até 3 alvos.',
  specialAttackName: 'Giro Elétrico',
  specialDescription:
    'Executa giro voltaico que atinge até 3 inimigos próximos em 2,3m e dispara reação elétrica imediata.',
};

export const POTIRA_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: EVOLVED_POWER_IDS.POTIRA,
  name: 'Flecha Sinalizadora',
  replacesPowerName: 'Flecha de Travessia',
  description:
    'Substitui a flecha perfurante em linha reta por um farol sinalizador fixado na trilha que marca inimigos na área.',
  specialAttackName: 'Flecha Sinalizadora',
  specialDescription:
    'Crava flecha sinalizadora na trilha por 4,5s emitindo pulsos lavanda-ouro que mantêm os inimigos próximos marcados (+22% de dano sofrido).',
};

export const LUNALITO_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: EVOLVED_POWER_IDS.LUNALITO,
  name: 'Âncora Lunar',
  replacesPowerName: 'Chamado da Gravidade',
  description:
    'Substitui a provocação individual por dois pilares lunares na trilha que desaceleram e comprimem todos os inimigos na zona.',
  specialAttackName: 'Âncora Lunar',
  specialDescription:
    'Habilidade ativável: crava pilares gêmeos na trilha por 4,5s com feixes gravitacionais que retêm e causam dano contínuo sem provocar ataques (recarga 10s).',
};

export const DOBRIM_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: EVOLVED_POWER_IDS.DOBRIM,
  name: 'Fita de Impulso',
  replacesPowerName: 'Laço de Resgate',
  description:
    'Substitui o reposicionamento tático de aliado por um disparo de impulso que acelera cadência e recarga do aliado escolhido.',
  specialAttackName: 'Fita de Impulso',
  specialDescription:
    'Habilidade ativável: dispara núcleo de impulso em 1 aliado próximo (+42% cadência por 5s, -3s recarga e +1 energia, recarga 10s).',
};

export const PACTARIO_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: EVOLVED_POWER_IDS.PACTARIO,
  name: 'Selo de Anulação',
  replacesPowerName: 'Contrato do Farol',
  description:
    'Substitui os Contratos do Farol por um selo ofensivo carregado (3 energia) que estilhaça escudos e interrompe preparações inimigas.',
  specialAttackName: 'Selo de Anulação',
  specialDescription:
    'Ao atingir 3 de energia, lança selo púrpura-ouro que quebra proteção frontal (Escudeco), rompe armadura e cancela habilidades em preparação.',
};
