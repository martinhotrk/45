import type {
  BoardSlot,
  FactionGroup,
  TargetingMode,
  UnitClass,
} from '../../types/game';

export const GAME_TITLE = 'Bibitopia TD';

export const MAX_TEAM_SLOTS = 6;
export const INITIAL_LIVES = 20;
export const INITIAL_GOLD = 175;
export const INITIAL_CAPTURE_CHARGES = 3;
export const CAPTURE_HP_THRESHOLD = 0.25;
export const PROMOTE_TIER2_COST = 75;
export const PROMOTE_TIER3_COST = 140;
export const WAVE_COMPLETION_BASE_GOLD = 12;
export const WAVE_COMPLETION_STEP_GOLD = 2;

export const MAP_HALF_EXTENT = 5.65;
export const PATH_CLEARANCE = 0.94;
export const TOWER_MIN_SPACING = 0.98;
export const BOARD_SLOTS: BoardSlot[] = [];

export const TARGETING_LABELS: Record<TargetingMode, string> = {
  first: 'Primeiro',
  strong: 'Mais Forte',
  last: 'Último',
  close: 'Mais Perto',
};

export const CLASS_META: Record<
  UnitClass,
  { color: string; shortDesc: string }
> = {
  Atirador: {
    color: '#38bdf8',
    shortDesc: 'Longo alcance e disparo contínuo de precisão.',
  },
  'Ataque em Área': {
    color: '#34d399',
    shortDesc: 'Aplica lentidão, veneno ou dano em área na trilha.',
  },
  'Suporte de Campo': {
    color: '#a78bfa',
    shortDesc: 'Fortalece dano e velocidade dos aliados próximos.',
  },
  'Caçador de Pesados': {
    color: '#fb923c',
    shortDesc: 'Perfura carapaças e derruba criaturas resistentes.',
  },
};

export const FACTION_META: Record<
  FactionGroup,
  {
    color: string;
    tier2Desc: string;
    tier3Desc: string;
  }
> = {
  Combate: {
    color: '#f43f5e',
    tier2Desc: '+18% Dano',
    tier3Desc: '+35% Dano e +15% Cadência',
  },
  Místico: {
    color: '#c084fc',
    tier2Desc: '+25% Recarga',
    tier3Desc: '+50% Recarga e +18% Dano',
  },
  Fera: {
    color: '#4ade80',
    tier2Desc: '+15% Cadência e +0.22 Alcance',
    tier3Desc: '+30% Cadência e +0.45 Alcance',
  },
  Aço: {
    color: '#fbbf24',
    tier2Desc: '+0.30 Alcance e +12% Dano',
    tier3Desc: '+0.60 Alcance e +28% Dano',
  },
};

export const STARTER_CHARACTER_IDS = [
  'cipoalho',
  'lamparim',
  'conchelo',
  'zunzal',
  'bumbatu',
  'birutim',
];
