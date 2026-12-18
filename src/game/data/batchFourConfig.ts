import type {
  CharacterDef,
  PowerEvolutionConfig,
  SpecialPowerConfig,
  UnitCategory,
} from '../../types/game';

// 1. MELÍRIO — Apicultor / Invocador e Economia
export const MELIRIO_ID = 'melirio';
export const MELIRIO_NAME = 'Melírio';
export const MELIRIO_SUBTITLE = 'Apicultor Floral';
export const MELIRIO_CATEGORY: UnitCategory = 'Elementares';
export const MELIRIO_ROLE = 'Invocador de Enxame';
export const MELIRIO_ELEMENT = 'Planta';
export const MELIRIO_CLASS = 'Suporte de Campo' as const;
export const MELIRIO_FACTION = 'Fera' as const;
export const MELIRIO_ARCHETYPE = 'beekeeper' as const;
export const MELIRIO_COST = 110;
export const MELIRIO_BASE_DAMAGE = 24;
export const MELIRIO_ATTACK_SPEED = 1.05;
export const MELIRIO_RANGE = 2.85;
export const MELIRIO_RANGE_PER_STAR = 0.15;
export const MELIRIO_MAX_ENERGY = 3;
export const MELIRIO_BASIC_ATTACK_NAME = 'Enxame Perseguidor';
export const MELIRIO_SPECIAL_ATTACK_NAME = 'Sinergia Floral & Néctar';
export const MELIRIO_SPECIAL_DESCRIPTION = 'Invoca canteiro floral que enraíza inimigos na área e coleta néctar para gerar bônus de ouro.';
export const MELIRIO_PRIMARY_COLOR = '#FAF3DE';
export const MELIRIO_ACCENT_COLOR = '#E6A820';
export const MELIRIO_PROJECTILE_COLOR = '#F5D033';

export const MELIRIO_SPECIAL_POWER: SpecialPowerConfig = {
  kind: 'swarm_harvest',
  bonusGold: 12,
  rootDuration: 2.2,
  hazardRadius: 1.75,
  hazardDuration: 4.0,
  hazardSlow: 0.35,
};

export const MELIRIO_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: 'escudo_cera_protetora',
  name: 'Escudo de Cera Protetora',
  replacesPowerName: 'Sinergia Floral & Néctar',
  description: 'Substitui a Sinergia Floral e Coleta de Néctar por um escudo hexagonal de cera para Melírio e aliados no alcance.',
  specialAttackName: 'Escudo de Cera Protetora',
  specialDescription: 'Envolve Melírio e aliados próximos com um escudo de cera dourada que absorve dano inimigo.',
};

export const MELIRIO_DEF: CharacterDef = {
  id: MELIRIO_ID,
  name: MELIRIO_NAME,
  subtitle: MELIRIO_SUBTITLE,
  unitCategory: MELIRIO_CATEGORY,
  roleLabel: MELIRIO_ROLE,
  elementLabel: MELIRIO_ELEMENT,
  unitClass: MELIRIO_CLASS,
  faction: MELIRIO_FACTION,
  archetype: MELIRIO_ARCHETYPE,
  cost: MELIRIO_COST,
  baseDamage: MELIRIO_BASE_DAMAGE,
  attackSpeed: MELIRIO_ATTACK_SPEED,
  range: MELIRIO_RANGE,
  rangePerStar: MELIRIO_RANGE_PER_STAR,
  maxEnergy: MELIRIO_MAX_ENERGY,
  basicAttackName: MELIRIO_BASIC_ATTACK_NAME,
  specialAttackName: MELIRIO_SPECIAL_ATTACK_NAME,
  specialDescription: MELIRIO_SPECIAL_DESCRIPTION,
  specialPower: MELIRIO_SPECIAL_POWER,
  powerEvolution: MELIRIO_POWER_EVOLUTION,
  primaryColor: MELIRIO_PRIMARY_COLOR,
  accentColor: MELIRIO_ACCENT_COLOR,
  projectileColor: MELIRIO_PROJECTILE_COLOR,
  supportAuraBuff: 0.15,
};

// 2. MARULHINHO — Maré / Controle
export const MARULHINHO_ID = 'marulhinho';
export const MARULHINHO_NAME = 'Marulhinho';
export const MARULHINHO_SUBTITLE = 'Controle de Maré';
export const MARULHINHO_CATEGORY: UnitCategory = 'Elementares';
export const MARULHINHO_ROLE = 'Mestre das Águas';
export const MARULHINHO_ELEMENT = 'Água';
export const MARULHINHO_CLASS = 'Ataque em Área' as const;
export const MARULHINHO_FACTION = 'Místico' as const;
export const MARULHINHO_ARCHETYPE = 'tide_master' as const;
export const MARULHINHO_COST = 100;
export const MARULHINHO_BASE_DAMAGE = 28;
export const MARULHINHO_ATTACK_SPEED = 0.95;
export const MARULHINHO_RANGE = 2.95;
export const MARULHINHO_RANGE_PER_STAR = 0.16;
export const MARULHINHO_MAX_ENERGY = 3;
export const MARULHINHO_BASIC_ATTACK_NAME = 'Jato Concentrado';
export const MARULHINHO_SPECIAL_ATTACK_NAME = 'Onda de Maré';
export const MARULHINHO_SPECIAL_DESCRIPTION = 'Dispara onda de maré que empurra para trás, desacelera e aplica Estado Molhado (reativo a Elétrico e Gelo).';
export const MARULHINHO_PRIMARY_COLOR = '#7EE2D8';
export const MARULHINHO_ACCENT_COLOR = '#2ABDB4';
export const MARULHINHO_PROJECTILE_COLOR = '#7EE2D8';

export const MARULHINHO_SPECIAL_POWER: SpecialPowerConfig = {
  kind: 'tide_wave',
  pushBackDistance: 1.6,
  slowFactor: 0.45,
  duration: 3.5,
  splashRadius: 1.85,
};

export const MARULHINHO_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: 'redemoinho_baixamar',
  name: 'Redemoinho de Baixamar',
  replacesPowerName: 'Onda de Maré',
  description: 'Substitui a Onda de Maré por um redemoinho contínuo que puxa inimigos para o centro e mantém o Estado Molhado.',
  specialAttackName: 'Redemoinho de Baixamar',
  specialDescription: 'Cria vórtice marinho na trilha que puxa alvos para o centro, aplica dano contínuo e renova o Estado Molhado.',
};

export const MARULHINHO_DEF: CharacterDef = {
  id: MARULHINHO_ID,
  name: MARULHINHO_NAME,
  subtitle: MARULHINHO_SUBTITLE,
  unitCategory: MARULHINHO_CATEGORY,
  roleLabel: MARULHINHO_ROLE,
  elementLabel: MARULHINHO_ELEMENT,
  unitClass: MARULHINHO_CLASS,
  faction: MARULHINHO_FACTION,
  archetype: MARULHINHO_ARCHETYPE,
  cost: MARULHINHO_COST,
  baseDamage: MARULHINHO_BASE_DAMAGE,
  attackSpeed: MARULHINHO_ATTACK_SPEED,
  range: MARULHINHO_RANGE,
  rangePerStar: MARULHINHO_RANGE_PER_STAR,
  maxEnergy: MARULHINHO_MAX_ENERGY,
  basicAttackName: MARULHINHO_BASIC_ATTACK_NAME,
  specialAttackName: MARULHINHO_SPECIAL_ATTACK_NAME,
  specialDescription: MARULHINHO_SPECIAL_DESCRIPTION,
  specialPower: MARULHINHO_SPECIAL_POWER,
  powerEvolution: MARULHINHO_POWER_EVOLUTION,
  primaryColor: MARULHINHO_PRIMARY_COLOR,
  accentColor: MARULHINHO_ACCENT_COLOR,
  projectileColor: MARULHINHO_PROJECTILE_COLOR,
  appliesSlow: 0.3,
};

// 3. ALQUIMISTA — Versátil / Controle
export const ALQUIMISTA_ID = 'alquimista';
export const ALQUIMISTA_NAME = 'Alquimista';
export const ALQUIMISTA_SUBTITLE = 'Misturas & Controle';
export const ALQUIMISTA_CATEGORY: UnitCategory = 'Elementares';
export const ALQUIMISTA_ROLE = 'Mestre dos Frascos';
export const ALQUIMISTA_ELEMENT = 'Místico';
export const ALQUIMISTA_CLASS = 'Ataque em Área' as const;
export const ALQUIMISTA_FACTION = 'Místico' as const;
export const ALQUIMISTA_ARCHETYPE = 'alchemist' as const;
export const ALQUIMISTA_COST = 105;
export const ALQUIMISTA_BASE_DAMAGE = 30;
export const ALQUIMISTA_ATTACK_SPEED = 0.90;
export const ALQUIMISTA_RANGE = 2.80;
export const ALQUIMISTA_RANGE_PER_STAR = 0.15;
export const ALQUIMISTA_MAX_ENERGY = 3;
export const ALQUIMISTA_BASIC_ATTACK_NAME = 'Arremesso de Frasco';
export const ALQUIMISTA_SPECIAL_ATTACK_NAME = '6 Misturas Alquímicas';
export const ALQUIMISTA_SPECIAL_DESCRIPTION = 'Alterna entre 6 misturas: Veneno, Fogo, Ácido, Fumaça, Lentidão e Benefício para Aliados.';
export const ALQUIMISTA_PRIMARY_COLOR = '#434C63';
export const ALQUIMISTA_ACCENT_COLOR = '#D4A76A';
export const ALQUIMISTA_PROJECTILE_COLOR = '#22C55E';

export const ALQUIMISTA_SPECIAL_POWER: SpecialPowerConfig = {
  kind: 'alchemy_splash',
  splashRadius: 1.8,
  armorBreak: 0.25,
  poisonDps: 14,
  duration: 4.2,
  speedBuffAmount: 0.3,
  speedBuffDuration: 4.5,
};

export const ALQUIMISTA_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: 'catalisador_bancada',
  name: 'Catalisador de Bancada',
  replacesPowerName: '6 Misturas Alquímicas',
  description: 'Substitui o ciclo das 6 misturas por uma bancada catalisadora que acelera aliados com energia bônus e detona reagente ácido.',
  specialAttackName: 'Catalisador de Bancada',
  specialDescription: 'Ativa bancada catalítica que energiza e acelera aliados próximos enquanto espalha ácido corrosivo em área.',
};

export const ALQUIMISTA_DEF: CharacterDef = {
  id: ALQUIMISTA_ID,
  name: ALQUIMISTA_NAME,
  subtitle: ALQUIMISTA_SUBTITLE,
  unitCategory: ALQUIMISTA_CATEGORY,
  roleLabel: ALQUIMISTA_ROLE,
  elementLabel: ALQUIMISTA_ELEMENT,
  unitClass: ALQUIMISTA_CLASS,
  faction: ALQUIMISTA_FACTION,
  archetype: ALQUIMISTA_ARCHETYPE,
  cost: ALQUIMISTA_COST,
  baseDamage: ALQUIMISTA_BASE_DAMAGE,
  attackSpeed: ALQUIMISTA_ATTACK_SPEED,
  range: ALQUIMISTA_RANGE,
  rangePerStar: ALQUIMISTA_RANGE_PER_STAR,
  maxEnergy: ALQUIMISTA_MAX_ENERGY,
  basicAttackName: ALQUIMISTA_BASIC_ATTACK_NAME,
  specialAttackName: ALQUIMISTA_SPECIAL_ATTACK_NAME,
  specialDescription: ALQUIMISTA_SPECIAL_DESCRIPTION,
  specialPower: ALQUIMISTA_SPECIAL_POWER,
  powerEvolution: ALQUIMISTA_POWER_EVOLUTION,
  primaryColor: ALQUIMISTA_PRIMARY_COLOR,
  accentColor: ALQUIMISTA_ACCENT_COLOR,
  projectileColor: ALQUIMISTA_PROJECTILE_COLOR,
  appliesPoisonDps: 6,
};

// 4. PENUMBRIM — Vigilante / Assassino tático
export const PENUMBRIM_ID = 'penumbrim';
export const PENUMBRIM_NAME = 'Penumbrim';
export const PENUMBRIM_SUBTITLE = 'Vigilante Tático';
export const PENUMBRIM_CATEGORY: UnitCategory = 'Heróis';
export const PENUMBRIM_ROLE = 'Assassino Sombrio';
export const PENUMBRIM_ELEMENT = 'Aço';
export const PENUMBRIM_CLASS = 'Caçador de Pesados' as const;
export const PENUMBRIM_FACTION = 'Combate' as const;
export const PENUMBRIM_ARCHETYPE = 'shadow_vigilante' as const;
export const PENUMBRIM_COST = 120;
export const PENUMBRIM_BASE_DAMAGE = 46;
export const PENUMBRIM_ATTACK_SPEED = 1.25;
export const PENUMBRIM_RANGE = 2.40;
export const PENUMBRIM_RANGE_PER_STAR = 0.14;
export const PENUMBRIM_MAX_ENERGY = 3;
export const PENUMBRIM_BASIC_ATTACK_NAME = 'Arremesso Tático';
export const PENUMBRIM_SPECIAL_ATTACK_NAME = 'Marcação, Camuflagem & Crítico';
export const PENUMBRIM_SPECIAL_DESCRIPTION = 'Marca o alvo (+dano), lança fumaça de camuflagem e desfere golpe crítico perfurante.';
export const PENUMBRIM_PRIMARY_COLOR = '#27233D';
export const PENUMBRIM_ACCENT_COLOR = '#C59A45';
export const PENUMBRIM_PROJECTILE_COLOR = '#C7E8FA';

export const PENUMBRIM_SPECIAL_POWER: SpecialPowerConfig = {
  kind: 'shadow_strike',
  criticalMultiplier: 2.4,
  smokeDuration: 3.5,
  markDuration: 5.0,
};

export const PENUMBRIM_POWER_EVOLUTION: PowerEvolutionConfig = {
  id: 'fio_de_prisma',
  name: 'Fio de Prisma',
  replacesPowerName: 'Marcação, Camuflagem & Crítico',
  description: 'Substitui a emboscada de fumaça por fios de prisma refratados que marcam e cortam até 3 inimigos em cadeia.',
  specialAttackName: 'Fio de Prisma',
  specialDescription: 'Dispara fios de luz prismática que conectam até 3 inimigos próximos, aplicando Marcação de Alvo e dano crítico em cadeia.',
};

export const PENUMBRIM_DEF: CharacterDef = {
  id: PENUMBRIM_ID,
  name: PENUMBRIM_NAME,
  subtitle: PENUMBRIM_SUBTITLE,
  unitCategory: PENUMBRIM_CATEGORY,
  roleLabel: PENUMBRIM_ROLE,
  elementLabel: PENUMBRIM_ELEMENT,
  unitClass: PENUMBRIM_CLASS,
  faction: PENUMBRIM_FACTION,
  archetype: PENUMBRIM_ARCHETYPE,
  cost: PENUMBRIM_COST,
  baseDamage: PENUMBRIM_BASE_DAMAGE,
  attackSpeed: PENUMBRIM_ATTACK_SPEED,
  range: PENUMBRIM_RANGE,
  rangePerStar: PENUMBRIM_RANGE_PER_STAR,
  maxEnergy: PENUMBRIM_MAX_ENERGY,
  basicAttackName: PENUMBRIM_BASIC_ATTACK_NAME,
  specialAttackName: PENUMBRIM_SPECIAL_ATTACK_NAME,
  specialDescription: PENUMBRIM_SPECIAL_DESCRIPTION,
  specialPower: PENUMBRIM_SPECIAL_POWER,
  powerEvolution: PENUMBRIM_POWER_EVOLUTION,
  primaryColor: PENUMBRIM_PRIMARY_COLOR,
  accentColor: PENUMBRIM_ACCENT_COLOR,
  projectileColor: PENUMBRIM_PROJECTILE_COLOR,
};
