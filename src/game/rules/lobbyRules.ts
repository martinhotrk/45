import {
  CAPTURE_HP_THRESHOLD,
  CHAPTER_META,
  CHARACTER_ROSTER,
  FACTION_META,
  MAX_SPECIES_COPIES_IN_COLLECTION,
  STAGE_ORDER,
  STAGES,
} from '../constants';
import { computeActiveSynergies, getCharacterDef } from './progressionRules';
import type {
  ActiveSynergy,
  CharacterDef,
  FactionGroup,
  OwnedUnit,
  PlacedTower,
  StageId,
} from '../../types/game';

export interface LobbyMetrics {
  chapterNumber: number;
  chapterTitle: string;
  stageNumber: number;
  totalStages: number;
  unlockedStagesCount: number;
  unlockedRatio: number;
  totalChapters: number;
  gold: number;
  captureCharges: number;
  capturedUnitsCount: number;
  capturedSpeciesCount: number;
  totalCapturableSpecies: number;
  ownedSpeciesCount: number;
  totalRosterSpecies: number;
  ownedInstanceCount: number;
  maxCollectionInstances: number;
}

export interface SynergyRouteInfo {
  faction: FactionGroup;
  color: string;
  tier2Desc: string;
  tier3Desc: string;
  activeSynergy: ActiveSynergy;
  members: Array<{
    def: CharacterDef;
    isOwned: boolean;
    isInActiveTeam: boolean;
  }>;
}

export interface CapturableSpeciesStatus {
  def: CharacterDef;
  copiesOwned: number;
  maxCopies: number;
  highestStar: 1 | 2 | 3 | 0;
}

export interface CaptureOverview {
  captureCharges: number;
  hpThresholdPercent: number;
  maxCopiesPerSpecies: number;
  capturedUnitsCount: number;
  capturedSpeciesCount: number;
  totalCapturableSpecies: number;
  capturables: CapturableSpeciesStatus[];
}

export function computeLobbyMetrics(params: {
  stageId: StageId;
  maxUnlockedIndex: number;
  gold: number;
  captureCharges: number;
  ownedUnits: OwnedUnit[];
}): LobbyMetrics {
  const { stageId, maxUnlockedIndex, gold, captureCharges, ownedUnits } = params;
  const stage = STAGES[stageId] ?? STAGES[STAGE_ORDER[0]];
  const totalStages = STAGE_ORDER.length;
  const chapterMeta =
    CHAPTER_META.find((c) => c.actNumber === stage.actNumber) ?? CHAPTER_META[0];

  const unlockedStagesCount = Math.max(
    1,
    Math.min(totalStages, Math.floor(maxUnlockedIndex) + 1),
  );
  const unlockedRatio = totalStages > 0 ? unlockedStagesCount / totalStages : 0;

  const ownedSpeciesSet = new Set<string>();
  const capturableSpeciesDefs = CHARACTER_ROSTER.filter(
    (c) => c.isCapturableArchetype,
  );
  const capturableIdSet = new Set(capturableSpeciesDefs.map((c) => c.id));
  const capturedSpeciesSet = new Set<string>();
  let capturedUnitsCount = 0;

  for (const unit of ownedUnits) {
    ownedSpeciesSet.add(unit.characterId);
    if (unit.capturedFromWave !== undefined || capturableIdSet.has(unit.characterId)) {
      capturedUnitsCount += 1;
      if (capturableIdSet.has(unit.characterId)) {
        capturedSpeciesSet.add(unit.characterId);
      }
    }
  }

  const rawChapterTitle = chapterMeta.title.replace(/^Cap\.\s*\d+\s*·\s*/i, '');

  return {
    chapterNumber: stage.actNumber,
    chapterTitle: rawChapterTitle,
    stageNumber: stage.mapIndex,
    totalStages,
    unlockedStagesCount,
    unlockedRatio,
    totalChapters: CHAPTER_META.length,
    gold: Math.max(0, Math.floor(gold)),
    captureCharges: Math.max(0, Math.floor(captureCharges)),
    capturedUnitsCount,
    capturedSpeciesCount: capturedSpeciesSet.size,
    totalCapturableSpecies: capturableSpeciesDefs.length,
    ownedSpeciesCount: ownedSpeciesSet.size,
    totalRosterSpecies: CHARACTER_ROSTER.length,
    ownedInstanceCount: ownedUnits.length,
    maxCollectionInstances:
      CHARACTER_ROSTER.length * MAX_SPECIES_COPIES_IN_COLLECTION,
  };
}

export function computeTeamSynergyPreview(
  ownedUnits: OwnedUnit[],
  teamUnitIds: string[],
  specialTeamUnitIds: string[],
): SynergyRouteInfo[] {
  const equippedIds = [...teamUnitIds, ...specialTeamUnitIds];
  const equippedCharIds = new Set<string>();
  const previewTowers: PlacedTower[] = [];

  for (const id of equippedIds) {
    const unit = ownedUnits.find((u) => u.instanceId === id);
    if (!unit) continue;
    equippedCharIds.add(unit.characterId);
    previewTowers.push({
      slotId: `preview-${id}`,
      x: 0,
      y: 0,
      z: 0,
      unitInstanceId: unit.instanceId,
      characterId: unit.characterId,
      cooldown: 0,
      energy: 0,
      hp: 100,
      maxHp: 100,
      incapacitated: false,
      hitFlashTimer: 0,
      animState: 'Idle',
      animNonce: 0,
      facingYaw: 0,
      evolveAnimTimer: 0,
      targeting: 'first',
    });
  }

  const ownedCharIds = new Set(ownedUnits.map((u) => u.characterId));
  const activeSynergies = computeActiveSynergies(previewTowers);
  const factionOrder: FactionGroup[] = ['Combate', 'Místico', 'Fera', 'Aço'];

  const routes: SynergyRouteInfo[] = factionOrder.map((faction) => {
    const meta = FACTION_META[faction];
    const activeSynergy =
      activeSynergies.find((s) => s.faction === faction) ?? {
        faction,
        count: 0,
        tier: 0,
        bonusLabel: '0/2 para ativar',
        damageMult: 1,
        attackSpeedMult: 1,
        rangeBonus: 0,
        energyGainBonus: 0,
      };
    const members = CHARACTER_ROSTER.filter((c) => c.faction === faction).map(
      (def) => ({
        def,
        isOwned: ownedCharIds.has(def.id),
        isInActiveTeam: equippedCharIds.has(def.id),
      }),
    );

    return {
      faction,
      color: meta.color,
      tier2Desc: meta.tier2Desc,
      tier3Desc: meta.tier3Desc,
      activeSynergy,
      members,
    };
  });

  return routes.sort(
    (a, b) =>
      b.activeSynergy.tier - a.activeSynergy.tier ||
      b.activeSynergy.count - a.activeSynergy.count,
  );
}

export function computeCaptureOverview(
  ownedUnits: OwnedUnit[],
  captureCharges: number,
): CaptureOverview {
  const capturableDefs = CHARACTER_ROSTER.filter((c) => c.isCapturableArchetype);
  const capturableIdSet = new Set(capturableDefs.map((c) => c.id));
  const capturedSpeciesSet = new Set<string>();
  let capturedUnitsCount = 0;

  for (const unit of ownedUnits) {
    if (unit.capturedFromWave !== undefined || capturableIdSet.has(unit.characterId)) {
      capturedUnitsCount += 1;
      if (capturableIdSet.has(unit.characterId)) {
        capturedSpeciesSet.add(unit.characterId);
      }
    }
  }

  const capturables: CapturableSpeciesStatus[] = capturableDefs.map((def) => {
    const matching = ownedUnits.filter((u) => u.characterId === def.id);
    let highestStar: 1 | 2 | 3 | 0 = 0;
    for (const m of matching) {
      if (m.starLevel > highestStar) highestStar = m.starLevel;
    }
    return {
      def,
      copiesOwned: matching.length,
      maxCopies: MAX_SPECIES_COPIES_IN_COLLECTION,
      highestStar,
    };
  });

  return {
    captureCharges: Math.max(0, Math.floor(captureCharges)),
    hpThresholdPercent: Math.round(CAPTURE_HP_THRESHOLD * 100),
    maxCopiesPerSpecies: MAX_SPECIES_COPIES_IN_COLLECTION,
    capturedUnitsCount,
    capturedSpeciesCount: capturedSpeciesSet.size,
    totalCapturableSpecies: capturableDefs.length,
    capturables,
  };
}

export function computeLobbyShowcaseIds(
  ownedUnits: OwnedUnit[],
  teamUnitIds: string[],
  specialTeamUnitIds: string[],
): string[] {
  const preferredDefaults = ['cipoalho', 'bumbatu', 'nevoar', 'cofrelo'];
  const picked: string[] = [];

  for (const id of [...teamUnitIds, ...specialTeamUnitIds]) {
    const unit = ownedUnits.find((u) => u.instanceId === id);
    if (!unit) continue;
    const def = getCharacterDef(unit.characterId);
    if (!picked.includes(def.id)) {
      picked.push(def.id);
    }
    if (picked.length >= 4) break;
  }

  for (const fallbackId of preferredDefaults) {
    if (picked.length >= 4) break;
    if (!picked.includes(fallbackId)) {
      picked.push(fallbackId);
    }
  }

  return picked.slice(0, 4);
}
