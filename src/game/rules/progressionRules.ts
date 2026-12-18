import {
  CHARACTER_ROSTER,
  FACTION_META,
  MAX_SPECIAL_TEAM_SLOTS,
  MAX_SPECIES_COPIES_IN_COLLECTION,
  MAX_SPECIES_COPIES_IN_TEAM,
  MAX_TEAM_SLOTS,
  isSpecialUnitCategory,
} from '../constants';
import type {
  ActiveSynergy,
  CharacterDef,
  FactionGroup,
  OwnedUnit,
  PlacedTower,
  UnitCategory,
} from '../../types/game';

const XP_THRESHOLD_STAR_1 = 100;
const XP_THRESHOLD_STAR_2 = 240;
const XP_THRESHOLD_MAX = 9999;

export function getCharacterDef(characterId: string): CharacterDef {
  return (
    CHARACTER_ROSTER.find((c) => c.id === characterId) ?? CHARACTER_ROSTER[0]
  );
}

export function getUnitCategory(def: CharacterDef): UnitCategory {
  return def.unitCategory ?? 'Padrão';
}

export function countSpeciesOwned(
  ownedUnits: OwnedUnit[],
  characterId: string,
): number {
  let count = 0;
  for (const u of ownedUnits) {
    if (u.characterId === characterId) count += 1;
  }
  return count;
}

export function countSpeciesInTeam(
  ownedUnits: OwnedUnit[],
  teamUnitIds: string[],
  characterId: string,
): number {
  let count = 0;
  for (const id of teamUnitIds) {
    const unit = ownedUnits.find((u) => u.instanceId === id);
    if (unit && unit.characterId === characterId) count += 1;
  }
  return count;
}

export function countSpeciesInActiveTeam(
  ownedUnits: OwnedUnit[],
  teamUnitIds: string[],
  specialTeamUnitIds: string[],
  characterId: string,
): number {
  const uniqueIds = new Set([...teamUnitIds, ...specialTeamUnitIds]);
  let count = 0;
  for (const id of uniqueIds) {
    const unit = ownedUnits.find((u) => u.instanceId === id);
    if (unit && unit.characterId === characterId) count += 1;
  }
  return count;
}

export function canRecruitSpeciesCopy(
  ownedUnits: OwnedUnit[],
  characterId: string,
): {
  allowed: boolean;
  currentCount: number;
  maxCount: number;
  reason?: string;
} {
  const currentCount = countSpeciesOwned(ownedUnits, characterId);
  if (currentCount >= MAX_SPECIES_COPIES_IN_COLLECTION) {
    const def = getCharacterDef(characterId);
    return {
      allowed: false,
      currentCount,
      maxCount: MAX_SPECIES_COPIES_IN_COLLECTION,
      reason: `Limite de ${MAX_SPECIES_COPIES_IN_COLLECTION} cópias de ${def.name} na coleção atingido.`,
    };
  }
  return {
    allowed: true,
    currentCount,
    maxCount: MAX_SPECIES_COPIES_IN_COLLECTION,
  };
}

export function canAddUnitToTeam(
  ownedUnits: OwnedUnit[],
  teamUnitIds: string[],
  instanceId: string,
  specialTeamUnitIds: string[] = [],
): { allowed: boolean; reason?: string } {
  if (teamUnitIds.includes(instanceId)) {
    return { allowed: true };
  }
  if (specialTeamUnitIds.includes(instanceId)) {
    return {
      allowed: false,
      reason: 'Esta unidade já ocupa um espaço especial do time.',
    };
  }
  const unit = ownedUnits.find((u) => u.instanceId === instanceId);
  if (!unit) {
    return { allowed: false, reason: 'Unidade não encontrada na coleção.' };
  }
  const def = getCharacterDef(unit.characterId);
  const category = getUnitCategory(def);
  if (isSpecialUnitCategory(category)) {
    return {
      allowed: false,
      reason: `${def.name} (${category}) só pode ser escalado nos espaços especiais da equipe.`,
    };
  }
  if (teamUnitIds.length >= MAX_TEAM_SLOTS) {
    return {
      allowed: false,
      reason: `O time ativo já possui o máximo de ${MAX_TEAM_SLOTS} guardiões.`,
    };
  }
  const speciesCount = countSpeciesInActiveTeam(
    ownedUnits,
    teamUnitIds,
    specialTeamUnitIds,
    unit.characterId,
  );
  if (speciesCount >= MAX_SPECIES_COPIES_IN_TEAM) {
    return {
      allowed: false,
      reason: `Máximo de ${MAX_SPECIES_COPIES_IN_TEAM} cópias de ${def.name} no time ativo (incluindo espaços especiais).`,
    };
  }
  return { allowed: true };
}

export function canAddUnitToSpecialTeam(
  ownedUnits: OwnedUnit[],
  specialTeamUnitIds: string[],
  teamUnitIds: string[],
  instanceId: string,
): { allowed: boolean; reason?: string } {
  if (specialTeamUnitIds.includes(instanceId)) {
    return { allowed: true };
  }
  if (teamUnitIds.includes(instanceId)) {
    return {
      allowed: false,
      reason: 'Esta unidade já ocupa um espaço normal do time.',
    };
  }
  const unit = ownedUnits.find((u) => u.instanceId === instanceId);
  if (!unit) {
    return { allowed: false, reason: 'Unidade não encontrada na coleção.' };
  }
  const def = getCharacterDef(unit.characterId);
  const category = getUnitCategory(def);
  if (!isSpecialUnitCategory(category)) {
    return {
      allowed: false,
      reason: `${def.name} (${category}) não pode entrar nos espaços especiais; apenas Elementares e Heróis.`,
    };
  }
  if (specialTeamUnitIds.length >= MAX_SPECIAL_TEAM_SLOTS) {
    return {
      allowed: false,
      reason: `Os ${MAX_SPECIAL_TEAM_SLOTS} espaços especiais já estão ocupados.`,
    };
  }
  const speciesCount = countSpeciesInActiveTeam(
    ownedUnits,
    teamUnitIds,
    specialTeamUnitIds,
    unit.characterId,
  );
  if (speciesCount >= MAX_SPECIES_COPIES_IN_TEAM) {
    return {
      allowed: false,
      reason: `Máximo de ${MAX_SPECIES_COPIES_IN_TEAM} cópias de ${def.name} no time ativo (incluindo espaços especiais).`,
    };
  }
  return { allowed: true };
}

const XP_MAX_BANKED_FOR_UPGRADE = XP_THRESHOLD_STAR_1 + XP_THRESHOLD_STAR_2;

export function getXpThresholdForStar(starLevel: 1 | 2 | 3): number {
  if (starLevel === 1) return XP_THRESHOLD_STAR_1;
  if (starLevel === 2) return XP_THRESHOLD_STAR_2;
  return XP_THRESHOLD_MAX;
}

export function isUnitXpUpgradeReady(
  unit: Pick<OwnedUnit, 'starLevel' | 'xp' | 'xpToNext'>,
): boolean {
  return unit.starLevel < 3 && unit.xp >= unit.xpToNext;
}

export function applyUnitXp(
  unit: OwnedUnit,
  xpGain: number,
): { updated: OwnedUnit; evolved: boolean; unlockedUpgrade: boolean } {
  if (unit.starLevel >= 3) {
    return { updated: unit, evolved: false, unlockedUpgrade: false };
  }

  const threshold = getXpThresholdForStar(unit.starLevel);
  const clampedGain = Math.max(0, xpGain);
  const nextXp = Math.min(XP_MAX_BANKED_FOR_UPGRADE, unit.xp + clampedGain);
  const unlockedUpgrade = unit.xp < threshold && nextXp >= threshold;

  return {
    updated: {
      ...unit,
      xp: nextXp,
      xpToNext: threshold,
    },
    evolved: false,
    unlockedUpgrade,
  };
}

export function computeActiveSynergies(
  placedTowers: PlacedTower[],
): ActiveSynergy[] {
  const uniqueCharsByFaction = new Map<FactionGroup, Set<string>>();

  for (const tower of placedTowers) {
    if (tower.incapacitated) continue;
    const def = getCharacterDef(tower.characterId);
    const set = uniqueCharsByFaction.get(def.faction) ?? new Set<string>();
    set.add(def.id);
    uniqueCharsByFaction.set(def.faction, set);
  }

  const factions: FactionGroup[] = ['Combate', 'Místico', 'Fera', 'Aço'];

  return factions
    .map((faction): ActiveSynergy => {
      const count = uniqueCharsByFaction.get(faction)?.size ?? 0;
      const tier: 0 | 2 | 3 = count >= 3 ? 3 : count >= 2 ? 2 : 0;

      let damageMult = 1;
      let attackSpeedMult = 1;
      let rangeBonus = 0;
      let energyGainBonus = 0;

      if (faction === 'Combate') {
        if (tier === 2) damageMult = 1.18;
        if (tier === 3) {
          damageMult = 1.35;
          attackSpeedMult = 1.15;
        }
      } else if (faction === 'Místico') {
        if (tier === 2) energyGainBonus = 0.25;
        if (tier === 3) {
          energyGainBonus = 0.5;
          damageMult = 1.18;
        }
      } else if (faction === 'Fera') {
        if (tier === 2) {
          attackSpeedMult = 1.15;
          rangeBonus = 0.22;
        }
        if (tier === 3) {
          attackSpeedMult = 1.3;
          rangeBonus = 0.45;
        }
      } else if (faction === 'Aço') {
        if (tier === 2) {
          rangeBonus = 0.3;
          damageMult = 1.12;
        }
        if (tier === 3) {
          rangeBonus = 0.6;
          damageMult = 1.28;
        }
      }

      const meta = FACTION_META[faction];
      const bonusLabel =
        tier === 3
          ? meta.tier3Desc
          : tier === 2
            ? meta.tier2Desc
            : `${count}/2 para ativar`;

      return {
        faction,
        count,
        tier,
        bonusLabel,
        damageMult,
        attackSpeedMult,
        rangeBonus,
        energyGainBonus,
      };
    })
    .sort((a, b) => b.tier - a.tier || b.count - a.count);
}

export function computeEffectiveUnitStats(
  def: CharacterDef,
  starLevel: 1 | 2 | 3,
  synergies: ActiveSynergy[],
  auraBonus = 0,
  extraSpeedBuff = 0,
  cadenceDebuff = 0,
): {
  damage: number;
  attackSpeed: number;
  range: number;
  energyGainPerHit: number;
} {
  const starMult = starLevel === 1 ? 1 : starLevel === 2 ? 1.55 : 2.35;
  const speedStarMult = starLevel === 1 ? 1 : starLevel === 2 ? 1.12 : 1.28;

  const factionSyn = synergies.find((s) => s.faction === def.faction);
  const damageMult = (factionSyn?.damageMult ?? 1) + auraBonus;
  const speedMult =
    (factionSyn?.attackSpeedMult ?? 1) + auraBonus * 0.6 + extraSpeedBuff;
  const rangeBonus = factionSyn?.rangeBonus ?? 0;
  const energyBonus = factionSyn?.energyGainBonus ?? 0;
  const cadenceMult =
    cadenceDebuff > 0 ? Math.max(0.1, 1 - cadenceDebuff) : 1;

  const classRangeStep =
    def.rangePerStar ??
    (def.unitClass === 'Atirador'
      ? 0.16
      : def.unitClass === 'Suporte de Campo'
        ? 0.13
        : def.unitClass === 'Ataque em Área'
          ? 0.1
          : 0.08);
  const starRangeBonus = (starLevel - 1) * classRangeStep;

  return {
    damage: Math.round(def.baseDamage * starMult * damageMult),
    attackSpeed: Number(
      (def.attackSpeed * speedStarMult * speedMult * cadenceMult).toFixed(2),
    ),
    range: Number((def.range + starRangeBonus + rangeBonus).toFixed(2)),
    energyGainPerHit: 1 + energyBonus,
  };
}

export function computeRawSupportAuraForSlot(
  slotId: string,
  placedTowers: PlacedTower[],
  ownedUnits: OwnedUnit[],
): number {
  const targetTower = placedTowers.find((t) => t.slotId === slotId);
  if (!targetTower || targetTower.incapacitated) return 0;

  let maxBuff = 0;
  for (const tower of placedTowers) {
    if (tower.slotId === slotId || tower.incapacitated) continue;
    const def = getCharacterDef(tower.characterId);
    if (!def.supportAuraBuff) continue;
    const unit = ownedUnits.find((u) => u.instanceId === tower.unitInstanceId);
    const supportRange = computeEffectiveUnitStats(
      def,
      unit?.starLevel ?? 1,
      [],
    ).range;
    const dist = Math.hypot(tower.x - targetTower.x, tower.z - targetTower.z);
    if (dist <= supportRange) {
      const starBonus =
        unit?.starLevel === 3 ? 0.1 : unit?.starLevel === 2 ? 0.05 : 0;
      maxBuff = Math.max(maxBuff, def.supportAuraBuff + starBonus);
    }
  }
  return maxBuff;
}

export function computeSupportAuraForSlot(
  slotId: string,
  placedTowers: PlacedTower[],
  ownedUnits: OwnedUnit[],
): number {
  const targetTower = placedTowers.find((t) => t.slotId === slotId);
  if (!targetTower || targetTower.incapacitated) return 0;

  const rawBuff = computeRawSupportAuraForSlot(slotId, placedTowers, ownedUnits);
  if (rawBuff <= 0) return 0;
  if ((targetTower.auraInterferenceTimer ?? 0) > 0) {
    const reduction = Math.min(0.95, targetTower.auraInterferenceAmount ?? 0.4);
    return Number((rawBuff * (1 - reduction)).toFixed(4));
  }
  return rawBuff;
}

export interface StageUnlockReward {
  characterId: string;
  name: string;
  message: string;
}

/**
 * Recompensas de liberação de guardiões ao concluir fases do Capítulo 1:
 * - Fase 3 (ou 4): Dobrim (Herói de suporte tático)
 * - Fase 10: Somente Lamparim (Guardião de Ataque em Área)
 */
export function getStageUnlockReward(mapIndex: number): StageUnlockReward | null {
  if (mapIndex === 3) {
    return {
      characterId: 'dobrim',
      name: 'Dobrim',
      message: 'Dobrim resgatado! Novo Herói liberado para os espaços especiais da equipe.',
    };
  }
  if (mapIndex === 10) {
    return {
      characterId: 'lamparim',
      name: 'Lamparim',
      message: 'Capítulo 1 concluído! Lamparim agora faz parte da sua equipe.',
    };
  }
  return null;
}

