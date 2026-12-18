import { useCallback, useMemo, useRef, useState } from 'react';
import {
  CHARACTER_ROSTER,
  INITIAL_CAPTURE_CHARGES,
  INITIAL_GOLD,
  INITIAL_LIVES,
  MAX_SPECIAL_TEAM_SLOTS,
  isSpecialUnitCategory,
} from './constants';
import type { SavedUnitCollectionSnapshot } from './persistence';
import {
  createInitialOwnedUnits,
  createInitialSimState,
  createInitialTeamIds,
  type SimState,
} from './simulation';
import type {
  ActiveContract,
  ContractOffer,
  ContractResolutionResult,
  EnemyInstance,
  EnemyProjectileInstance,
  GuardianLanternInstance,
  HazardZoneInstance,
  OwnedUnit,
  ParticleBurst,
  PendingCaptureChoice,
  PlacedTower,
  PowerVfxInstance,
  ProjectileInstance,
  StageId,
} from '../types/game';
import type { GuardianHealthRecord } from './simulation/types';

export function useSimSnapshotState(
  isSoftwareGl: boolean,
  initialStageId: StageId = 'kenney-valley',
  savedCollection?: SavedUnitCollectionSnapshot,
  initialActiveForms?: Record<string, number>,
) {
  const initialUnits = useMemo(() => {
    if (!savedCollection?.ownedUnits) {
      return createInitialOwnedUnits();
    }
    const currentOwned = [...savedCollection.ownedUnits];
    const ownedCharIds = new Set(currentOwned.map((u) => u.characterId));

    for (const def of CHARACTER_ROSTER) {
      if (!def.isCapturableArchetype && !ownedCharIds.has(def.id)) {
        currentOwned.push({
          instanceId: `unit-${def.id}-1`,
          characterId: def.id,
          starLevel: 1 as const,
          xp: 0,
          xpToNext: 100,
        });
        ownedCharIds.add(def.id);
      }
    }
    return currentOwned;
    // Initial snapshot resolved once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const initialTeamIds = useMemo(() => {
    const rawIds =
      savedCollection?.teamUnitIds ?? createInitialTeamIds(initialUnits);
    return rawIds.filter((id) => {
      const unit = initialUnits.find((u) => u.instanceId === id);
      if (!unit) return false;
      const def = CHARACTER_ROSTER.find((c) => c.id === unit.characterId);
      return !isSpecialUnitCategory(def?.unitCategory ?? 'Padrão');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUnits]);
  const initialSpecialIds = useMemo(() => {
    const existing = savedCollection?.specialTeamUnitIds
      ? savedCollection.specialTeamUnitIds.filter((id) => {
          const unit = initialUnits.find((u) => u.instanceId === id);
          if (!unit) return false;
          const def = CHARACTER_ROSTER.find((c) => c.id === unit.characterId);
          return isSpecialUnitCategory(def?.unitCategory ?? 'Padrão');
        })
      : [];
    if (!savedCollection && existing.length < MAX_SPECIAL_TEAM_SLOTS) {
      const usedIds = new Set([...initialTeamIds, ...existing]);
      for (const u of initialUnits) {
        if (existing.length >= MAX_SPECIAL_TEAM_SLOTS) break;
        if (usedIds.has(u.instanceId)) continue;
        const def = CHARACTER_ROSTER.find((c) => c.id === u.characterId);
        if (def && isSpecialUnitCategory(def.unitCategory ?? 'Padrão')) {
          existing.push(u.instanceId);
          usedIds.add(u.instanceId);
        }
      }
    }
    return existing;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUnits, initialTeamIds]);

  const [ownedUnits, setOwnedUnits] = useState<OwnedUnit[]>(initialUnits);
  const [teamUnitIds, setTeamUnitIds] = useState<string[]>(initialTeamIds);
  const [specialTeamUnitIds, setSpecialTeamUnitIds] =
    useState<string[]>(initialSpecialIds);
  const [placedTowers, setPlacedTowers] = useState<PlacedTower[]>([]);
  const [unitHealthByInstanceId, setUnitHealthByInstanceId] = useState<
    Record<string, GuardianHealthRecord>
  >({});
  const [enemies, setEnemies] = useState<EnemyInstance[]>([]);
  const [projectiles, setProjectiles] = useState<ProjectileInstance[]>([]);
  const [enemyProjectiles, setEnemyProjectiles] = useState<EnemyProjectileInstance[]>([]);
  const [particles, setParticles] = useState<ParticleBurst[]>([]);
  const [powerVfx, setPowerVfx] = useState<PowerVfxInstance[]>([]);
  const [hazardZones, setHazardZones] = useState<HazardZoneInstance[]>([]);
  const [guardianLanterns, setGuardianLanterns] = useState<
    GuardianLanternInstance[]
  >([]);
  const [waveIndex, setWaveIndex] = useState(0);
  const [waveActive, setWaveActive] = useState(false);
  const [gold, setGold] = useState(INITIAL_GOLD);
  const [lives, setLives] = useState(INITIAL_LIVES);
  const [leakedCount, setLeakedCount] = useState(0);
  const [captureCharges, setCaptureCharges] = useState(
    INITIAL_CAPTURE_CHARGES,
  );
  const [capturedCount, setCapturedCount] = useState(0);
  const [pendingCaptureChoice, setPendingCaptureChoice] =
    useState<PendingCaptureChoice | null>(null);
  const [availableContractOffer, setAvailableContractOffer] =
    useState<ContractOffer | null>(null);
  const [activeContract, setActiveContract] =
    useState<ActiveContract | null>(null);
  const [lastContractResult, setLastContractResult] =
    useState<ContractResolutionResult | null>(null);
  const [selectedTeamUnitId, setSelectedTeamUnitId] = useState<string | null>(
    () => initialTeamIds[0] ?? initialSpecialIds[0] ?? null,
  );

  const lastSyncTimeRef = useRef(0);
  const simRef = useRef<SimState>(
    createInitialSimState(initialStageId, initialUnits, initialActiveForms),
  );

  const syncUiFromSim = useCallback(
    (force = false) => {
      const now = performance.now();
      if (!force && !isSoftwareGl && now - lastSyncTimeRef.current < 45) {
        return;
      }
      lastSyncTimeRef.current = now;
      const s = simRef.current;
      setPlacedTowers([...s.placedTowers]);
      setOwnedUnits([...s.ownedUnits]);
      setUnitHealthByInstanceId({ ...s.unitHealthByInstanceId });
      setEnemies([...s.enemies]);
      setProjectiles([...s.projectiles]);
      setEnemyProjectiles([...s.enemyProjectiles]);
      setParticles([...s.particles]);
      setPowerVfx([...s.powerVfx]);
      setHazardZones([...s.hazardZones]);
      setGuardianLanterns([...s.guardianLanterns]);
      setWaveActive(s.waveActive);
      setWaveIndex(s.waveIndex);
      setGold(s.gold);
      setLives(s.lives);
      setLeakedCount(s.leakedCount);
      setCaptureCharges(s.captureCharges);
      setCapturedCount(s.capturedCount);
      setPendingCaptureChoice(s.pendingCaptureChoice);
      setAvailableContractOffer(
        s.availableContractOffer ? { ...s.availableContractOffer } : null,
      );
      setActiveContract(s.activeContract ? { ...s.activeContract } : null);
      setLastContractResult(s.lastContractResult ?? null);
    },
    [isSoftwareGl],
  );

  return {
    simRef,
    ownedUnits,
    setOwnedUnits,
    teamUnitIds,
    setTeamUnitIds,
    specialTeamUnitIds,
    setSpecialTeamUnitIds,
    placedTowers,
    unitHealthByInstanceId,
    enemies,
    projectiles,
    enemyProjectiles,
    particles,
    powerVfx,
    hazardZones,
    guardianLanterns,
    waveIndex,
    waveActive,
    gold,
    lives,
    leakedCount,
    captureCharges,
    capturedCount,
    pendingCaptureChoice,
    availableContractOffer,
    activeContract,
    lastContractResult,
    selectedTeamUnitId,
    setSelectedTeamUnitId,
    syncUiFromSim,
  };
}
