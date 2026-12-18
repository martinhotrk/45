export const PACTARIO_ID = 'pactario';
export const PACTARIO_NAME = 'Pactário';
export const PACTARIO_SUBTITLE = 'Viajante-Escrivão';
export const PACTARIO_ROLE = 'Contratos táticos';
export const PACTARIO_ELEMENT = 'Tinta & Selos';
export const PACTARIO_CATEGORY = 'Heróis' as const;
export const PACTARIO_CLASS = 'Atirador' as const;
export const PACTARIO_FACTION = 'Místico' as const;
export const PACTARIO_ARCHETYPE = 'pact_scribe' as const;

export const PACTARIO_COST = 105;
export const PACTARIO_BASE_DAMAGE = 22;
export const PACTARIO_ATTACK_SPEED = 1.15;
export const PACTARIO_RANGE = 2.58;
export const PACTARIO_RANGE_PER_STAR = 0.12;
export const PACTARIO_MAX_ENERGY = 0;

export const PACTARIO_BASIC_ATTACK_NAME = 'Selo de Tinta';
export const PACTARIO_SPECIAL_ATTACK_NAME = 'Contrato do Farol';
export const PACTARIO_SPECIAL_DESCRIPTION =
  'Oferece contratos de aposta opcionais antes de cada onda quando escalado em um espaço especial do time.';

export const PACTARIO_PRIMARY_COLOR = '#30204E';
export const PACTARIO_ACCENT_COLOR = '#E8A317';
export const PACTARIO_PROJECTILE_COLOR = '#FDE047';

/** Economia configurável de apostas e contratos */
export const CONTRACT_ECONOMY = {
  MIN_BET_GOLD: 10,
  MAX_BET_GOLD: 40,
  BET_RATIOS: [0.05, 0.1, 0.15] as const,
  BET_ROUNDING_STEP: 5,
  BONUS_RATIO: 0.75,
  MAX_BONUS_GOLD: 30,
};

export type ContractType =
  | 'farol_sob_controle'
  | 'equipe_de_pe'
  | 'captura_oportuna';

export interface ContractArchetypeMeta {
  type: ContractType;
  title: string;
  tagline: string;
}

export const CONTRACT_ARCHETYPES: Record<ContractType, ContractArchetypeMeta> = {
  farol_sob_controle: {
    type: 'farol_sob_controle',
    title: 'Farol sob Controle',
    tagline: 'Garantir a integridade do Farol sem vazamentos excessivos.',
  },
  equipe_de_pe: {
    type: 'equipe_de_pe',
    title: 'Equipe de Pé',
    tagline: 'Manter todos os guardiões posicionados em combate sem incapacitações.',
  },
  captura_oportuna: {
    type: 'captura_oportuna',
    title: 'Captura Oportuna',
    tagline: 'Recrutar com sucesso pelo menos uma criatura elegível durante a onda.',
  },
};

/**
 * Calcula opções de aposta (5%, 10%, 15%), arredondadas para múltiplos de 5,
 * limitadas entre 10 e 40 moedas, sem duplicatas e que não ultrapassem o ouro atual.
 */
export function computeAvailableBets(currentGold: number): number[] {
  if (currentGold < CONTRACT_ECONOMY.MIN_BET_GOLD) {
    return [];
  }

  const bets: number[] = [];
  for (const ratio of CONTRACT_ECONOMY.BET_RATIOS) {
    const raw = currentGold * ratio;
    const rounded =
      Math.round(raw / CONTRACT_ECONOMY.BET_ROUNDING_STEP) *
      CONTRACT_ECONOMY.BET_ROUNDING_STEP;
    const clamped = Math.max(
      CONTRACT_ECONOMY.MIN_BET_GOLD,
      Math.min(CONTRACT_ECONOMY.MAX_BET_GOLD, rounded),
    );
    if (clamped <= currentGold && !bets.includes(clamped)) {
      bets.push(clamped);
    }
  }

  return bets.sort((a, b) => a - b);
}

/**
 * Calcula o bônus de lucro líquido: 75% da aposta, arredondado para inteiro e limitado a 30 moedas.
 */
export function computeContractBonus(bet: number): number {
  return Math.min(
    CONTRACT_ECONOMY.MAX_BONUS_GOLD,
    Math.round(bet * CONTRACT_ECONOMY.BONUS_RATIO),
  );
}
