export const CREATURE_SCALE_MAP: Record<string, number> = {
  // Ágeis / Scouts / Batedores
  'tiquim-cap': 0.78,
  'assovio-cap': 0.85,
  zunzal: 0.92,

  // Padrão / Aliados médios
  cipoalho: 1.0,
  lamparim: 0.96,
  conchelo: 1.0,
  birutim: 1.04,
  nevoar: 1.12,
  bumbatu: 1.1,
  dobrim: 1.06,
  pactario: 1.05,
  potira: 1.06,
  cofrelo: 1.04,
  melirio: 1.02,
  marulhinho: 0.98,
  alquimista: 1.04,
  penumbrim: 1.05,

  // Pesados / Sentinelas / Chefes / Novos inimigos
  quartzico: 1.18,
  lunalito: 1.16,
  'lajota-cap': 1.35,
  bordao: 1.5,
  berranteiro: 1.02,
  escudeco: 1.08,
  desatador: 0.96,
  quebra_selo: 1.05,
  rastreiro: 0.98,
};

export function getCreatureScaleMultiplier(characterId?: string): number {
  if (!characterId) return 1.0;
  return CREATURE_SCALE_MAP[characterId] ?? 1.0;
}
