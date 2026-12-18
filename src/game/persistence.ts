import {
  CHARACTER_ROSTER,
  MAX_SPECIAL_TEAM_SLOTS,
  MAX_SPECIES_COPIES_IN_COLLECTION,
  MAX_SPECIES_COPIES_IN_TEAM,
  MAX_TEAM_SLOTS,
  STAGE_ORDER,
  isSpecialUnitCategory,
} from './constants';
import { getXpThresholdForStar } from './rules/progressionRules';
import {
  INITIAL_CENTELHAS,
  clampStageStars,
} from './rules/stageRewardsRules';
import {
  CIPOALHO_CHARACTER_ID,
  CIPOALHO_V2_EVOLUTION_ID,
} from './data/cipoalhoV2Config';
import {
  LAMPARIM_CHARACTER_ID,
  LAMPARIM_V2_EVOLUTION_ID,
} from './data/lamparimV2Config';
import type { OwnedUnit, StageProgressRecord } from '../types/game';

export const SAVE_STORAGE_KEY = 'monstrinhos_td_save_v1';
export const LEGACY_UNLOCK_KEY = 'bastion_max_unlocked_index';
export const CURRENT_SAVE_SCHEMA_VERSION = 5;

export interface SavedUnitCollectionSnapshot {
  ownedUnits: OwnedUnit[];
  teamUnitIds: string[];
  specialTeamUnitIds?: string[];
}

export interface SaveProgressV1 {
  schemaVersion: 1;
  maxUnlockedIndex: number;
  selectedStageId?: string;
  updatedAt: number;
}

export interface SaveProgressV2 {
  schemaVersion: 2;
  maxUnlockedIndex: number;
  selectedStageId?: string;
  savedCollection?: SavedUnitCollectionSnapshot;
  updatedAt: number;
}

export interface SaveProgressV3 {
  schemaVersion: 3;
  maxUnlockedIndex: number;
  selectedStageId?: string;
  savedCollection?: SavedUnitCollectionSnapshot;
  updatedAt: number;
}

export interface SaveProgressV4 {
  schemaVersion: 4;
  maxUnlockedIndex: number;
  selectedStageId?: string;
  savedCollection?: SavedUnitCollectionSnapshot;
  centelhas?: number;
  unlockedForms?: Record<string, number[]>;
  activeForms?: Record<string, number>;
  updatedAt: number;
}

export interface SaveProgressV5 {
  schemaVersion: 5;
  maxUnlockedIndex: number;
  selectedStageId?: string;
  savedCollection?: SavedUnitCollectionSnapshot;
  centelhas?: number;
  unlockedForms?: Record<string, number[]>;
  activeForms?: Record<string, number>;
  stageProgress?: Record<string, StageProgressRecord>;
  updatedAt: number;
}

export type SaveProgress = SaveProgressV5;

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
}

function resolveStorage(customStorage?: StorageLike | null): StorageLike | null {
  if (customStorage !== undefined) return customStorage;
  if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) {
    return null;
  }
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

function clampUnlockedIndex(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  const maxAllowed = Math.max(0, STAGE_ORDER.length - 1);
  return Math.max(0, Math.min(maxAllowed, Math.floor(value)));
}

function sanitizeStageId(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  return STAGE_ORDER.includes(value) ? value : undefined;
}

function clampStarLevel(value: unknown): 1 | 2 | 3 {
  if (value === 2 || value === 3) return value;
  return 1;
}

function sanitizeUnlockedForms(raw: unknown): Record<string, number[]> {
  const result: Record<string, number[]> = { cipoalho: [1], lamparim: [1] };
  if (raw && typeof raw === 'object') {
    const record = raw as Record<string, unknown>;
    for (const [k, v] of Object.entries(record)) {
      if (typeof k === 'string' && Array.isArray(v)) {
        const validStars = v.filter(
          (n): n is number =>
            typeof n === 'number' && (n === 1 || n === 2 || n === 3),
        );
        if (!validStars.includes(1)) validStars.unshift(1);
        result[k] = Array.from(new Set(validStars));
      }
    }
  }
  return result;
}

function sanitizeActiveForms(raw: unknown): Record<string, number> {
  const result: Record<string, number> = { cipoalho: 1, lamparim: 1 };
  if (raw && typeof raw === 'object') {
    const record = raw as Record<string, unknown>;
    for (const [k, v] of Object.entries(record)) {
      if (typeof k === 'string' && (v === 1 || v === 2 || v === 3)) {
        result[k] = v;
      }
    }
  }
  return result;
}

function sanitizeStageProgress(
  raw: unknown,
): Record<string, StageProgressRecord> {
  const result: Record<string, StageProgressRecord> = {};
  if (!raw || typeof raw !== 'object') return result;
  const record = raw as Record<string, unknown>;
  for (const [stageId, entry] of Object.entries(record)) {
    if (!STAGE_ORDER.includes(stageId) || !entry || typeof entry !== 'object') {
      continue;
    }
    const item = entry as Record<string, unknown>;
    const bestStars = clampStageStars(item.bestStars);
    const cleared = Boolean(item.cleared) || bestStars > 0;
    const bossBonusClaimed = Boolean(item.bossBonusClaimed);
    if (!cleared && bestStars === 0 && !bossBonusClaimed) continue;
    result[stageId] = {
      cleared,
      bestStars,
      bossBonusClaimed,
    };
  }
  return result;
}

const ROSTER_BY_ID = new Map(CHARACTER_ROSTER.map((c) => [c.id, c]));

export function sanitizeSavedUnitCollection(
  raw: unknown,
): SavedUnitCollectionSnapshot | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const record = raw as Record<string, unknown>;
  if (!Array.isArray(record.ownedUnits)) return undefined;

  const validCharIds = new Set(CHARACTER_ROSTER.map((c) => c.id));
  const usedInstanceIds = new Set<string>();
  const speciesCounts = new Map<string, number>();
  const sanitizedUnits: OwnedUnit[] = [];
  let fallbackCounter = 1;

  for (const item of record.ownedUnits) {
    if (!item || typeof item !== 'object') continue;
    const rawUnit = item as Record<string, unknown>;
    const charId = typeof rawUnit.characterId === 'string' ? rawUnit.characterId : '';
    if (!validCharIds.has(charId)) continue;

    const currentSpeciesCount = speciesCounts.get(charId) ?? 0;
    if (currentSpeciesCount >= MAX_SPECIES_COPIES_IN_COLLECTION) continue;

    let instanceId =
      typeof rawUnit.instanceId === 'string' && rawUnit.instanceId.trim().length > 0
        ? rawUnit.instanceId.trim()
        : `unit-mig-${fallbackCounter++}`;
    while (usedInstanceIds.has(instanceId)) {
      instanceId = `${instanceId}-dup-${fallbackCounter++}`;
    }

    const starLevel = clampStarLevel(rawUnit.starLevel);
    const xpRaw = typeof rawUnit.xp === 'number' && Number.isFinite(rawUnit.xp) ? rawUnit.xp : 0;
    const xp = starLevel >= 3 ? 0 : Math.max(0, Math.floor(xpRaw));
    const xpToNext = getXpThresholdForStar(starLevel);
    const capturedFromWave =
      typeof rawUnit.capturedFromWave === 'number' &&
      Number.isFinite(rawUnit.capturedFromWave)
        ? Math.max(1, Math.floor(rawUnit.capturedFromWave))
        : undefined;

    const charDef = ROSTER_BY_ID.get(charId);
    const isValidEvoId =
      typeof rawUnit.evolvedPowerId === 'string' &&
      (charDef?.powerEvolution?.id === rawUnit.evolvedPowerId ||
        (charId === CIPOALHO_CHARACTER_ID &&
          rawUnit.evolvedPowerId === CIPOALHO_V2_EVOLUTION_ID) ||
        (charId === LAMPARIM_CHARACTER_ID &&
          rawUnit.evolvedPowerId === LAMPARIM_V2_EVOLUTION_ID));
    const evolvedPowerId = isValidEvoId ? (rawUnit.evolvedPowerId as string) : undefined;

    usedInstanceIds.add(instanceId);
    speciesCounts.set(charId, currentSpeciesCount + 1);
    sanitizedUnits.push({
      instanceId,
      characterId: charId,
      starLevel,
      xp,
      xpToNext,
      ...(capturedFromWave !== undefined ? { capturedFromWave } : {}),
    });
  }

  if (sanitizedUnits.length === 0) return undefined;

  const unitById = new Map(sanitizedUnits.map((u) => [u.instanceId, u]));
  const teamSpeciesCounts = new Map<string, number>();
  const usedActiveIds = new Set<string>();
  const sanitizedTeamIds: string[] = [];
  const migratedSpecialCandidates: string[] = [];

  if (Array.isArray(record.teamUnitIds)) {
    for (const rawId of record.teamUnitIds) {
      if (typeof rawId !== 'string') continue;
      if (usedActiveIds.has(rawId)) continue;
      const u = unitById.get(rawId);
      if (!u) continue;
      const def = ROSTER_BY_ID.get(u.characterId);
      const category = def?.unitCategory ?? 'Padrão';
      if (isSpecialUnitCategory(category)) {
        if (!migratedSpecialCandidates.includes(rawId)) {
          migratedSpecialCandidates.push(rawId);
        }
        continue;
      }
      if (sanitizedTeamIds.length >= MAX_TEAM_SLOTS) continue;
      const spCount = teamSpeciesCounts.get(u.characterId) ?? 0;
      if (spCount >= MAX_SPECIES_COPIES_IN_TEAM) continue;
      teamSpeciesCounts.set(u.characterId, spCount + 1);
      usedActiveIds.add(rawId);
      sanitizedTeamIds.push(rawId);
    }
  }

  const sanitizedSpecialIds: string[] = [];
  if (Array.isArray(record.specialTeamUnitIds)) {
    for (const rawId of record.specialTeamUnitIds) {
      if (typeof rawId !== 'string') continue;
      if (sanitizedSpecialIds.length >= MAX_SPECIAL_TEAM_SLOTS) break;
      if (usedActiveIds.has(rawId)) continue;
      const u = unitById.get(rawId);
      if (!u) continue;
      const def = ROSTER_BY_ID.get(u.characterId);
      const category = def?.unitCategory ?? 'Padrão';
      if (!isSpecialUnitCategory(category)) continue;
      const spCount = teamSpeciesCounts.get(u.characterId) ?? 0;
      if (spCount >= MAX_SPECIES_COPIES_IN_TEAM) continue;
      teamSpeciesCounts.set(u.characterId, spCount + 1);
      usedActiveIds.add(rawId);
      sanitizedSpecialIds.push(rawId);
    }
  }

  for (const rawId of migratedSpecialCandidates) {
    if (sanitizedSpecialIds.length >= MAX_SPECIAL_TEAM_SLOTS) break;
    if (usedActiveIds.has(rawId)) continue;
    const u = unitById.get(rawId);
    if (!u) continue;
    const spCount = teamSpeciesCounts.get(u.characterId) ?? 0;
    if (spCount >= MAX_SPECIES_COPIES_IN_TEAM) continue;
    teamSpeciesCounts.set(u.characterId, spCount + 1);
    usedActiveIds.add(rawId);
    sanitizedSpecialIds.push(rawId);
  }

  return {
    ownedUnits: sanitizedUnits,
    teamUnitIds: sanitizedTeamIds,
    specialTeamUnitIds: sanitizedSpecialIds,
  };
}

export function migrateRawSaveData(
  rawJson: string | null,
  legacyMaxUnlockedRaw: string | null,
): SaveProgressV5 {
  if (rawJson) {
    try {
      const parsed: unknown = JSON.parse(rawJson);
      if (parsed && typeof parsed === 'object') {
        const record = parsed as Record<string, unknown>;
        const maxUnlocked = clampUnlockedIndex(record.maxUnlockedIndex);
        const selectedStageId = sanitizeStageId(record.selectedStageId);
        const savedCollection = sanitizeSavedUnitCollection(record.savedCollection);
        const centelhas =
          typeof record.centelhas === 'number' && Number.isFinite(record.centelhas)
            ? Math.max(0, Math.floor(record.centelhas))
            : INITIAL_CENTELHAS;
        const unlockedForms = sanitizeUnlockedForms(record.unlockedForms);
        const activeForms = sanitizeActiveForms(record.activeForms);
        const stageProgress = sanitizeStageProgress(record.stageProgress);
        const updatedAt =
          typeof record.updatedAt === 'number' && Number.isFinite(record.updatedAt)
            ? record.updatedAt
            : Date.now();
        return {
          schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
          maxUnlockedIndex: maxUnlocked,
          ...(selectedStageId ? { selectedStageId } : {}),
          ...(savedCollection ? { savedCollection } : {}),
          centelhas,
          unlockedForms,
          activeForms,
          stageProgress,
          updatedAt,
        };
      }
    } catch {
      // Corrupted JSON falls back to legacy check or safe default below
    }
  }

  if (legacyMaxUnlockedRaw) {
    const parsedLegacy = Number.parseInt(legacyMaxUnlockedRaw, 10);
    if (Number.isFinite(parsedLegacy)) {
      return {
        schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
        maxUnlockedIndex: clampUnlockedIndex(parsedLegacy),
        centelhas: INITIAL_CENTELHAS,
        unlockedForms: { cipoalho: [1], lamparim: [1] },
        activeForms: { cipoalho: 1, lamparim: 1 },
        stageProgress: {},
        updatedAt: Date.now(),
      };
    }
  }

  return {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    maxUnlockedIndex: 0,
    centelhas: INITIAL_CENTELHAS,
    unlockedForms: { cipoalho: [1], lamparim: [1] },
    activeForms: { cipoalho: 1, lamparim: 1 },
    stageProgress: {},
    updatedAt: 0,
  };
}

export function loadProgressSave(
  customStorage?: StorageLike | null,
): SaveProgressV5 {
  const storage = resolveStorage(customStorage);
  if (!storage) {
    return {
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      maxUnlockedIndex: 0,
      centelhas: INITIAL_CENTELHAS,
      unlockedForms: { cipoalho: [1], lamparim: [1] },
      activeForms: { cipoalho: 1, lamparim: 1 },
      stageProgress: {},
      updatedAt: 0,
    };
  }

  let rawSave: string | null = null;
  let rawLegacy: string | null = null;
  try {
    rawSave = storage.getItem(SAVE_STORAGE_KEY);
    rawLegacy = storage.getItem(LEGACY_UNLOCK_KEY);
  } catch {
    return {
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      maxUnlockedIndex: 0,
      centelhas: INITIAL_CENTELHAS,
      unlockedForms: { cipoalho: [1], lamparim: [1] },
      activeForms: { cipoalho: 1, lamparim: 1 },
      stageProgress: {},
      updatedAt: 0,
    };
  }

  const migrated = migrateRawSaveData(rawSave, rawLegacy);
  if (rawSave) {
    try {
      const parsed = JSON.parse(rawSave) as Record<string, unknown>;
      if (parsed?.schemaVersion !== CURRENT_SAVE_SCHEMA_VERSION) {
        persistProgressSave(migrated, storage);
      }
    } catch {
      // Keep safe default
    }
  } else if (rawLegacy !== null) {
    persistProgressSave(migrated, storage);
  }
  return migrated;
}

export function persistProgressSave(
  save: Omit<SaveProgressV5, 'schemaVersion' | 'updatedAt'> & {
    updatedAt?: number;
  },
  customStorage?: StorageLike | null,
): boolean {
  const storage = resolveStorage(customStorage);
  if (!storage) return false;

  const selectedStageId = sanitizeStageId(save.selectedStageId);
  const savedCollection = sanitizeSavedUnitCollection(save.savedCollection);
  const centelhas =
    typeof save.centelhas === 'number' && Number.isFinite(save.centelhas)
      ? Math.max(0, Math.floor(save.centelhas))
      : INITIAL_CENTELHAS;
  const unlockedForms = sanitizeUnlockedForms(save.unlockedForms);
  const activeForms = sanitizeActiveForms(save.activeForms);
  const stageProgress = sanitizeStageProgress(save.stageProgress);

  const payload: SaveProgressV5 = {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    maxUnlockedIndex: clampUnlockedIndex(save.maxUnlockedIndex),
    ...(selectedStageId ? { selectedStageId } : {}),
    ...(savedCollection ? { savedCollection } : {}),
    centelhas,
    unlockedForms,
    activeForms,
    stageProgress,
    updatedAt: save.updatedAt ?? Date.now(),
  };

  try {
    storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}