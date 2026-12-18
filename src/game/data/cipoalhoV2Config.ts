import type { PowerEvolutionConfig } from '../../types/game';

export const CIPOALHO_CHARACTER_ID = 'cipoalho';
export const CIPOALHO_V2_MIN_FORM_LEVEL = 2;
export const CIPOALHO_V2_EVOLUTION_ID = 'casulo_de_raizes';

export const CIPOALHO_V2_BASE_POWER = {
  name: 'Cipó-Elo',
  durationSeconds: 4.0,
  relayRatio: 0.25,
  bossRelayRatio: 0.1,
  cooldownSeconds: 10.0,
  partnerSearchRadius: 3.6,
  description:
    'Amarra 2 inimigos por 4s; 25% do dano sofrido por um é repassado ao outro (10% em chefes). Recarga: 10s.',
} as const;

export const CIPOALHO_V2_COCOON_CONFIG = {
  name: 'Casulo de Raízes',
  durationSeconds: 2.0,
  burstRatio: 0.3,
  bossBurstRatio: 0.15,
  maxAttackMultiplier: 3,
  burstRadius: 2.15,
  cooldownSeconds: 10.0,
} as const;

export const CIPOALHO_V2_EVOLUTION: PowerEvolutionConfig = {
  id: CIPOALHO_V2_EVOLUTION_ID,
  name: CIPOALHO_V2_COCOON_CONFIG.name,
  replacesPowerName: CIPOALHO_V2_BASE_POWER.name,
  description:
    'Substitui o Cipó-Elo por um casulo que prende o inimigo mais forte no alcance por 2s, acumula o dano recebido e estoura nos vizinhos.',
  specialAttackName: CIPOALHO_V2_COCOON_CONFIG.name,
  specialDescription:
    'Prende o inimigo mais forte no alcance por 2s e acumula o dano; ao terminar ou se ele morrer antes, estoura 30% nos vizinhos (15% em chefes, que não ficam presos), limitado a 3× o ataque do Cipoalho. Recarga: 10s.',
};
