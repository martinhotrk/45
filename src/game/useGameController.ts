import { useCallback, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { detectSoftwareGl } from '../three/softwareGl';
import {
  activateGravityCallAction,
  activateImpulseRibbonAction,
  captureEnemyAction,
  chooseUnitPowerEvolutionAction,
  cycleTargetingAction,
  evolveUnitByXpAction,
  getEligibleImpulseTargets,
  getEligibleRescueTargets,
  placeTowerAtAction,
  promoteUnitAction,
  recruitAllyCopyAction,
  removeTowerAction,
  rescueAllyAction,
  resolveCaptureChoiceAction,
  sendToTeamFromStudioAction,
  setTargetingAction,
  startWaveAction,
} from './actions/matchActions';
import {
  activateContractAction,
  getPactarioFieldStatus,
  syncContractState,
} from './actions/contractActions';
import {
  buildStepSimulationCallbacks,
  createMentorTriggerState,
} from './actions/matchLifecycle';
import { STAGE_ORDER, STAGES } from './constants';
import { loadProgressSave, persistProgressSave } from './persistence';
import {
  INITIAL_CENTELHAS,
  canAddUnitToSpecialTeam,
  canAddUnitToTeam,
  canCaptureEnemy,
  computeActiveSynergies,
  getCharacterDef,
  getEffectiveActivatableKind,
  getEffectiveMaxEnergy,
  getEffectivePowerEvolution,
  getStageUnlockReward,
  isPowerEvolutionActive,
  isUnitXpUpgradeReady,
  resolveStageVictoryRewards,
} from './rules';
import { createInitialSimState, stepSimulation } from './simulation';
import { useMatchEffects } from './useMatchEffects';
import { useSimSnapshotState } from './useSimSnapshotState';
import { useUiSettingsState } from './useUiSettingsState';
import type { CameraFocusRequest } from '../components/three/board/cameraMath';
import type {
  GameStatus,
  OwnedUnit,
  StageId,
  StageProgressRecord,
  StageVictoryRewardBreakdown,
  TargetingMode,
} from '../types/game';

const DEFAULT_STAGE_ID: StageId = 'kenney-valley';

export interface RescueSelectionState {
  casterSlotId: string;
  targetSlotId: string | null;
}

function resolveInitialStageId(savedStageId?: string): StageId {
  if (typeof window !== 'undefined') {
    const queryStage = new URLSearchParams(window.location.search).get('stage');
    if (queryStage && STAGES[queryStage]) {
      return queryStage;
    }
  }
  if (savedStageId && STAGES[savedStageId]) {
    return savedStageId;
  }
  return DEFAULT_STAGE_ID;
}

export function useGameController() {
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);
  const isDevMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('dev') === '1';
  }, []);
  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);
  const initialSave = useMemo(() => loadProgressSave(), []);

  const [status, setStatus] = useState<GameStatus>(
    autostart ? 'playing' : 'title',
  );
  const [stageId, setStageId] = useState<StageId>(() =>
    resolveInitialStageId(initialSave.selectedStageId),
  );
  const [maxUnlockedIndex, setMaxUnlockedIndex] = useState<number>(
    () => initialSave.maxUnlockedIndex,
  );
  const maxUnlockedRef = useRef<number>(initialSave.maxUnlockedIndex);
  const [centelhas, setCentelhas] = useState<number>(
    () => initialSave.centelhas ?? INITIAL_CENTELHAS,
  );
  const centelhasRef = useRef<number>(initialSave.centelhas ?? INITIAL_CENTELHAS);
  const [stageProgress, setStageProgress] = useState<
    Record<string, StageProgressRecord>
  >(() => initialSave.stageProgress ?? {});
  const stageProgressRef = useRef<Record<string, StageProgressRecord>>(
    initialSave.stageProgress ?? {},
  );
  const [lastVictoryReward, setLastVictoryReward] =
    useState<StageVictoryRewardBreakdown | null>(null);
  const victoryAwardedThisRunRef = useRef(false);
  const [unlockedForms, setUnlockedForms] = useState<Record<string, number[]>>(
    () => initialSave.unlockedForms ?? { cipoalho: [1], lamparim: [1] },
  );
  const [activeForms, setActiveForms] = useState<Record<string, number>>(
    () => initialSave.activeForms ?? { cipoalho: 1, lamparim: 1 },
  );
  const [campOpen, setCampOpen] = useState<boolean>(false);
  const [stageSelectorOpen, setStageSelectorOpen] = useState(false);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [rosterNotice, setRosterNotice] = useState<string | null>(null);
  const [deferredXpUpgradeKeys, setDeferredXpUpgradeKeys] = useState<string[]>([]);
  const [deferredPowerEvoIds, setDeferredPowerEvoIds] = useState<string[]>([]);
  const [cameraFocusRequest, setCameraFocusRequest] =
    useState<CameraFocusRequest | null>(null);
  const focusNonceRef = useRef(0);
  const [rescueSelection, setRescueSelection] =
    useState<RescueSelectionState | null>(null);

  const ui = useUiSettingsState();
  const sim = useSimSnapshotState(
    isSoftwareGl,
    stageId,
    initialSave.savedCollection,
    initialSave.activeForms,
  );
  const {
    setActiveTab,
    mentorEnabled,
    recruitMode,
    setRecruitMode,
    autoWave,
    setAutoWave,
    pushMentor,
    setMentorMessage,
  } = ui;
  const {
    simRef,
    ownedUnits,
    setOwnedUnits,
    teamUnitIds,
    setTeamUnitIds,
    specialTeamUnitIds,
    setSpecialTeamUnitIds,
    placedTowers,
    enemies,
    captureCharges,
    selectedTeamUnitId,
    setSelectedTeamUnitId,
    syncUiFromSim,
  } = sim;

  const mentorTriggeredRef = useRef(createMentorTriggerState(false));
  const spawnPointsRef = useRef<Record<string, [number, number, number]>>({});

  const saveSnapshot = useCallback(
    (params?: {
      maxUnlocked?: number;
      nextStageId?: StageId;
      nextOwnedUnits?: OwnedUnit[];
      nextTeamIds?: string[];
      nextSpecialIds?: string[];
      nextCentelhas?: number;
      nextUnlockedForms?: Record<string, number[]>;
      nextActiveForms?: Record<string, number>;
      nextStageProgress?: Record<string, StageProgressRecord>;
    }) => {
      persistProgressSave({
        maxUnlockedIndex: params?.maxUnlocked ?? maxUnlockedRef.current,
        selectedStageId: params?.nextStageId ?? stageId,
        savedCollection: {
          ownedUnits: params?.nextOwnedUnits ?? simRef.current.ownedUnits,
          teamUnitIds: params?.nextTeamIds ?? teamUnitIds,
          specialTeamUnitIds: params?.nextSpecialIds ?? specialTeamUnitIds,
        },
        centelhas: params?.nextCentelhas ?? centelhasRef.current,
        unlockedForms: params?.nextUnlockedForms ?? unlockedForms,
        activeForms: params?.nextActiveForms ?? activeForms,
        stageProgress: params?.nextStageProgress ?? stageProgressRef.current,
      });
    },
    [
      stageId,
      simRef,
      teamUnitIds,
      specialTeamUnitIds,
      unlockedForms,
      activeForms,
    ],
  );

  const handleUnlockForm = useCallback(
    (characterId: string, starLevel: number, cost: number) => {
      if (centelhasRef.current < cost) return;
      const nextCentelhas = centelhasRef.current - cost;
      const currentUnlocked = unlockedForms[characterId] || [1];
      if (currentUnlocked.includes(starLevel)) {
        const nextActive = { ...activeForms, [characterId]: starLevel };
        simRef.current.activeForms = { ...nextActive };
        centelhasRef.current = nextCentelhas;
        setCentelhas(nextCentelhas);
        setActiveForms(nextActive);
        saveSnapshot({ nextCentelhas, nextActiveForms: nextActive });
        return;
      }
      const nextUnlocked = {
        ...unlockedForms,
        [characterId]: Array.from(new Set([...currentUnlocked, starLevel])),
      };
      const nextActive = { ...activeForms, [characterId]: starLevel };
      simRef.current.activeForms = { ...nextActive };
      centelhasRef.current = nextCentelhas;
      setCentelhas(nextCentelhas);
      setUnlockedForms(nextUnlocked);
      setActiveForms(nextActive);
      saveSnapshot({
        nextCentelhas,
        nextUnlockedForms: nextUnlocked,
        nextActiveForms: nextActive,
      });
      soundEngine.playVictory();
    },
    [unlockedForms, activeForms, simRef, saveSnapshot],
  );

  const handleSelectForm = useCallback(
    (characterId: string, starLevel: number) => {
      const unlocked = unlockedForms[characterId] || [1];
      if (!unlocked.includes(starLevel)) return;
      const nextActive = { ...activeForms, [characterId]: starLevel };
      simRef.current.activeForms = { ...nextActive };
      setActiveForms(nextActive);
      saveSnapshot({ nextActiveForms: nextActive });
      soundEngine.playTap();
    },
    [unlockedForms, activeForms, simRef, saveSnapshot],
  );

  const handleStartGame = useCallback(() => {
    soundEngine.playTap();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setStatus('playing');
    setActiveTab('play');
  }, [setActiveTab]);

  const handleRestartGame = useCallback(
    (targetStageId: StageId = stageId) => {
      soundEngine.playTap();
      const safeStageId = STAGES[targetStageId] ? targetStageId : DEFAULT_STAGE_ID;
      const preservedUnits = simRef.current.ownedUnits.map((u) => ({ ...u }));
      spawnPointsRef.current = {};
      simRef.current = createInitialSimState(safeStageId, preservedUnits, activeForms);
      mentorTriggeredRef.current = createMentorTriggerState(true);
      victoryAwardedThisRunRef.current = false;
      setLastVictoryReward(null);
      setStageId(safeStageId);
      setOwnedUnits(preservedUnits);
      setSelectedTeamUnitId(teamUnitIds[0] ?? specialTeamUnitIds[0] ?? null);
      setSelectedSlotId(null);
      setRescueSelection(null);
      setRosterNotice(null);
      setDeferredXpUpgradeKeys([]);
      setDeferredPowerEvoIds([]);
      setCameraFocusRequest(null);
      setRecruitMode(false);
      setAutoWave(false);
      setMentorMessage(null);
      if (status !== 'title') {
        setStatus('playing');
        setActiveTab('play');
      }
      syncUiFromSim(true);
    },
    [
      stageId,
      status,
      activeForms,
      simRef,
      teamUnitIds,
      specialTeamUnitIds,
      setOwnedUnits,
      setSelectedTeamUnitId,
      setRecruitMode,
      setAutoWave,
      setMentorMessage,
      setActiveTab,
      syncUiFromSim,
    ],
  );

  const handleSelectStage = useCallback(
    (targetStageId: StageId, startPlaying = false) => {
      if (!STAGES[targetStageId]) return;
      soundEngine.playTap();
      const preservedUnits = simRef.current.ownedUnits.map((u) => ({ ...u }));
      spawnPointsRef.current = {};
      simRef.current = createInitialSimState(targetStageId, preservedUnits, activeForms);
      mentorTriggeredRef.current = createMentorTriggerState(false);
      victoryAwardedThisRunRef.current = false;
      setLastVictoryReward(null);
      setStageId(targetStageId);
      setOwnedUnits(preservedUnits);
      setSelectedTeamUnitId(teamUnitIds[0] ?? specialTeamUnitIds[0] ?? null);
      setSelectedSlotId(null);
      setRescueSelection(null);
      setRosterNotice(null);
      setDeferredXpUpgradeKeys([]);
      setDeferredPowerEvoIds([]);
      setCameraFocusRequest(null);
      setRecruitMode(false);
      setAutoWave(false);
      setMentorMessage(null);
      setStageSelectorOpen(false);
      saveSnapshot({
        nextStageId: targetStageId,
        nextOwnedUnits: preservedUnits,
      });
      if (startPlaying) {
        setStatus('playing');
        setActiveTab('play');
      }
      syncUiFromSim(true);
    },
    [
      simRef,
      activeForms,
      teamUnitIds,
      specialTeamUnitIds,
      setOwnedUnits,
      setSelectedTeamUnitId,
      setRecruitMode,
      setAutoWave,
      setMentorMessage,
      setActiveTab,
      saveSnapshot,
      syncUiFromSim,
    ],
  );

  const nextStageId = useMemo(() => {
    const idx = STAGE_ORDER.indexOf(stageId);
    if (idx < 0 || idx + 1 >= STAGE_ORDER.length) return null;
    return STAGE_ORDER[idx + 1] ?? null;
  }, [stageId]);

  const handleNextStage = useCallback(() => {
    if (!nextStageId) return;
    handleSelectStage(nextStageId, true);
  }, [nextStageId, handleSelectStage]);

  const synergies = useMemo(
    () => computeActiveSynergies(placedTowers),
    [placedTowers],
  );

  const pactarioFieldStatus = useMemo(
    () =>
      getPactarioFieldStatus(
        {
          ownedUnits,
          placedTowers,
          unitHealthByInstanceId: sim.unitHealthByInstanceId,
        },
        teamUnitIds,
        specialTeamUnitIds,
      ),
    [
      ownedUnits,
      placedTowers,
      sim.unitHealthByInstanceId,
      teamUnitIds,
      specialTeamUnitIds,
    ],
  );

  const capturableEnemyCount = useMemo(
    () => enemies.filter((e) => canCaptureEnemy(e, captureCharges)).length,
    [enemies, captureCharges],
  );

  const xpReadyUnits = useMemo(() => {
    const placedIds = new Set(placedTowers.map((t) => t.unitInstanceId));
    const teamSet = new Set([...teamUnitIds, ...specialTeamUnitIds]);
    return ownedUnits
      .filter(
        (u) =>
          isUnitXpUpgradeReady(u) &&
          !deferredXpUpgradeKeys.includes(`${u.instanceId}:${u.starLevel}`),
      )
      .sort((a, b) => {
        const scoreA = placedIds.has(a.instanceId) ? 2 : teamSet.has(a.instanceId) ? 1 : 0;
        const scoreB = placedIds.has(b.instanceId) ? 2 : teamSet.has(b.instanceId) ? 1 : 0;
        return scoreB - scoreA;
      });
  }, [ownedUnits, placedTowers, teamUnitIds, specialTeamUnitIds, deferredXpUpgradeKeys]);

  const powerEvoReadyUnits = useMemo(() => {
    const placedIds = new Set(placedTowers.map((t) => t.unitInstanceId));
    const teamSet = new Set([...teamUnitIds, ...specialTeamUnitIds]);
    return ownedUnits
      .filter((u) => {
        const def = getCharacterDef(u.characterId);
        const effectiveEvo = getEffectivePowerEvolution(def, activeForms);
        if (!effectiveEvo) return false;
        if (isPowerEvolutionActive(u, def, activeForms)) return false;
        if (!(u.starLevel >= 2 || isUnitXpUpgradeReady(u))) return false;
        return !deferredPowerEvoIds.includes(u.instanceId);
      })
      .sort((a, b) => {
        const scoreA = placedIds.has(a.instanceId) ? 2 : teamSet.has(a.instanceId) ? 1 : 0;
        const scoreB = placedIds.has(b.instanceId) ? 2 : teamSet.has(b.instanceId) ? 1 : 0;
        return scoreB - scoreA;
      });
  }, [
    ownedUnits,
    activeForms,
    placedTowers,
    teamUnitIds,
    specialTeamUnitIds,
    deferredPowerEvoIds,
  ]);

  const eligibleRescueTargetIds = useMemo(() => {
    if (!rescueSelection) return [];
    const caster = simRef.current.placedTowers.find(
      (t) => t.slotId === rescueSelection.casterSlotId,
    );
    if (!caster) return [];
    const casterUnit = simRef.current.ownedUnits.find(
      (u) => u.instanceId === caster.unitInstanceId,
    );
    const def = getCharacterDef(caster.characterId);
    const activatableKind = getEffectiveActivatableKind(casterUnit, def);
    const targets =
      activatableKind === 'impulse_ribbon'
        ? getEligibleImpulseTargets(simRef.current, rescueSelection.casterSlotId)
        : getEligibleRescueTargets(simRef.current, rescueSelection.casterSlotId);
    return targets.map((t) => t.slotId);
    // Recompute whenever towers or evolutions move/change state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rescueSelection, placedTowers, ownedUnits, simRef]);

  const handleSelectRescueTarget = useCallback(
    (targetSlotId: string) => {
      if (!rescueSelection) return;
      const caster = simRef.current.placedTowers.find(
        (t) => t.slotId === rescueSelection.casterSlotId,
      );
      const casterUnit = caster
        ? simRef.current.ownedUnits.find(
            (u) => u.instanceId === caster.unitInstanceId,
          )
        : undefined;
      const activatableKind = caster
        ? getEffectiveActivatableKind(casterUnit, getCharacterDef(caster.characterId))
        : null;

      if (activatableKind === 'impulse_ribbon') {
        const validIds = getEligibleImpulseTargets(
          simRef.current,
          rescueSelection.casterSlotId,
        ).map((t) => t.slotId);
        if (!validIds.includes(targetSlotId)) {
          soundEngine.playError();
          return;
        }
        const res = activateImpulseRibbonAction(
          simRef.current,
          rescueSelection.casterSlotId,
          targetSlotId,
          {
            onSpecial: (el, id) => soundEngine.playSpecial(el, id),
          },
        );
        if (!res.activated) {
          soundEngine.playError();
          if (res.reason) {
            pushMentor({
              title: 'Fita de Impulso bloqueada',
              text: res.reason,
              expression: 'alert',
            });
          }
          return;
        }
        setRescueSelection(null);
        syncUiFromSim(true);
        return;
      }

      const validIds = getEligibleRescueTargets(
        simRef.current,
        rescueSelection.casterSlotId,
      ).map((t) => t.slotId);
      if (!validIds.includes(targetSlotId)) {
        soundEngine.playError();
        return;
      }
      soundEngine.playTap();
      setRescueSelection({
        casterSlotId: rescueSelection.casterSlotId,
        targetSlotId,
      });
    },
    [rescueSelection, simRef, pushMentor, syncUiFromSim],
  );

  const handleStartRescueFlow = useCallback(
    (casterSlotId: string) => {
      const caster = simRef.current.placedTowers.find(
        (t) => t.slotId === casterSlotId,
      );
      if (!caster || caster.incapacitated || caster.hp <= 0) {
        soundEngine.playError();
        return;
      }
      const casterUnit = simRef.current.ownedUnits.find(
        (u) => u.instanceId === caster.unitInstanceId,
      );
      const def = getCharacterDef(caster.characterId);
      const activatableKind = getEffectiveActivatableKind(casterUnit, def);
      const maxEnergy = getEffectiveMaxEnergy(casterUnit, def);
      if (
        (activatableKind !== 'rescue_lasso' && activatableKind !== 'impulse_ribbon') ||
        caster.energy < maxEnergy ||
        (caster.specialCooldown ?? 0) > 0
      ) {
        soundEngine.playError();
        return;
      }
      const eligible =
        activatableKind === 'impulse_ribbon'
          ? getEligibleImpulseTargets(simRef.current, casterSlotId)
          : getEligibleRescueTargets(simRef.current, casterSlotId);
      if (eligible.length === 0) {
        soundEngine.playError();
        pushMentor({
          title: 'Nenhum aliado ao alcance',
          text:
            activatableKind === 'impulse_ribbon'
              ? 'A Fita de Impulso precisa de um aliado vivo próximo a Dobrim para ser ativada.'
              : 'O Laço de Resgate precisa de um aliado vivo próximo a Dobrim para ser ativado.',
          expression: 'alert',
        });
        return;
      }
      soundEngine.playTap();
      setSelectedTeamUnitId(null);
      setRescueSelection({ casterSlotId, targetSlotId: null });
    },
    [simRef, pushMentor, setSelectedTeamUnitId],
  );

  const handleCancelRescueFlow = useCallback(() => {
    setRescueSelection(null);
  }, []);

  const handleExecuteRescueTo = useCallback(
    (destX: number, destZ: number) => {
      if (!rescueSelection || !rescueSelection.targetSlotId) return;
      const res = rescueAllyAction(
        simRef.current,
        rescueSelection.casterSlotId,
        rescueSelection.targetSlotId,
        destX,
        destZ,
        spawnPointsRef.current,
        {
          onSpecial: (el, id) => soundEngine.playSpecial(el, id),
        },
      );
      if (!res.rescued) {
        soundEngine.playError();
        if (res.reason) {
          pushMentor({
            title: 'Resgate bloqueado',
            text: res.reason,
            expression: 'alert',
          });
        }
        return;
      }
      setRescueSelection(null);
      syncUiFromSim(true);
    },
    [rescueSelection, simRef, pushMentor, syncUiFromSim],
  );

  const handleSelectTower = useCallback(
    (slotId: string) => {
      if (rescueSelection) {
        if (slotId === rescueSelection.casterSlotId) {
          soundEngine.playTap();
          setRescueSelection(null);
          return;
        }
        if (eligibleRescueTargetIds.includes(slotId)) {
          handleSelectRescueTarget(slotId);
          return;
        }
      }

      setSelectedSlotId((prev) => {
        if (prev === slotId) {
          soundEngine.playRecall();
          return null;
        }
        soundEngine.playTap();
        return slotId;
      });
    },
    [rescueSelection, eligibleRescueTargetIds, handleSelectRescueTarget],
  );

  const handlePlaceTowerAt = useCallback(
    (x: number, z: number) => {
      const combinedPoolIds = [...teamUnitIds, ...specialTeamUnitIds];
      const res = placeTowerAtAction(
        simRef.current,
        selectedTeamUnitId,
        combinedPoolIds,
        x,
        z,
        mentorTriggeredRef.current.firstSynergyOrEvolve,
        {
          normalTeamUnitIds: teamUnitIds,
          specialTeamUnitIds,
        },
      );
      if (res.sfx === 'error') soundEngine.playError();
      if (res.sfx === 'place') soundEngine.playPlace();
      if (res.synergyTriggered) {
        mentorTriggeredRef.current.firstSynergyOrEvolve = true;
      }
      if (res.mentor) pushMentor(res.mentor);
      if (!res.placed) return;
      syncContractState(simRef.current, teamUnitIds, specialTeamUnitIds);
      if (res.towerId) setSelectedSlotId(res.towerId);
      setSelectedTeamUnitId(res.nextSelectedTeamUnitId ?? null);
      syncUiFromSim(true);
    },
    [
      selectedTeamUnitId,
      teamUnitIds,
      specialTeamUnitIds,
      simRef,
      setSelectedTeamUnitId,
      pushMentor,
      syncUiFromSim,
    ],
  );

  const handleStartWave = useCallback(() => {
    if (simRef.current.waveActive) {
      return;
    }
    const res = startWaveAction(
      simRef.current,
      mentorTriggeredRef.current.waveThreatIds,
    );
    if (!res.started) return;
    syncContractState(simRef.current, teamUnitIds, specialTeamUnitIds);
    soundEngine.playWaveStart();
    if (res.mentor) pushMentor(res.mentor);
    syncUiFromSim(true);
  }, [simRef, teamUnitIds, specialTeamUnitIds, pushMentor, syncUiFromSim]);

  const handleActivateContract = useCallback(
    (chosenBet: number) => {
      const offer = simRef.current.availableContractOffer;
      if (!offer) {
        soundEngine.playError();
        syncUiFromSim(true);
        return;
      }
      const res = activateContractAction(
        simRef.current,
        offer,
        chosenBet,
        teamUnitIds,
        specialTeamUnitIds,
      );
      if (!res.activated) {
        soundEngine.playError();
        syncUiFromSim(true);
        return;
      }
      soundEngine.playTap();
      syncUiFromSim(true);
    },
    [simRef, teamUnitIds, specialTeamUnitIds, syncUiFromSim],
  );

  const handleDismissContractResult = useCallback(() => {
    simRef.current.lastContractResult = null;
    syncUiFromSim(true);
  }, [simRef, syncUiFromSim]);

  const handleFocusTower = useCallback(
    (slotId?: string) => {
      const targetSlotId = slotId ?? selectedSlotId;
      if (!targetSlotId) return;
      const tower = simRef.current.placedTowers.find(
        (t) => t.slotId === targetSlotId,
      );
      if (!tower) return;
      soundEngine.playTap();
      focusNonceRef.current += 1;
      setCameraFocusRequest({
        nonce: focusNonceRef.current,
        x: tower.x,
        y: tower.y + 0.35,
        z: tower.z,
      });
    },
    [selectedSlotId, simRef],
  );

  useMatchEffects({
    status,
    setStatus,
    stageId,
    mentorEnabled,
    mentorTriggeredRef,
    autoWave,
    waveActive: sim.waveActive,
    waveIndex: sim.waveIndex,
    placedTowerCount: placedTowers.length,
    suppressTitleHotkeys: stageSelectorOpen,
    suppressPauseHotkey:
      stageSelectorOpen || Boolean(sim.pendingCaptureChoice),
    suppressAutoWave: Boolean(sim.pendingCaptureChoice),
    hasSelectedTower: Boolean(selectedSlotId),
    pushMentor,
    handleStartGame,
    handleStartWave,
    onFocusSelectedTower: handleFocusTower,
  });

  const handleCaptureEnemy = useCallback(
    (enemyId: string) => {
      const res = captureEnemyAction(simRef.current, enemyId, recruitMode);
      if (res.sfx === 'capture_fail') soundEngine.playCaptureAttempt(false);
      if (res.sfx === 'capture_success') soundEngine.playCaptureAttempt(true);
      if (res.clearRecruitMode) setRecruitMode(false);
      if (res.mentor) pushMentor(res.mentor);
      if (res.captured) {
        saveSnapshot({ nextOwnedUnits: [...simRef.current.ownedUnits] });
        syncUiFromSim(true);
      }
    },
    [recruitMode, simRef, setRecruitMode, pushMentor, saveSnapshot, syncUiFromSim],
  );

  const handlePromoteUnit = useCallback(
    (instanceId: string) => {
      const res = promoteUnitAction(
        simRef.current,
        instanceId,
        mentorTriggeredRef.current.firstSynergyOrEvolve,
      );
      if (!res.promoted) return;
      soundEngine.playEvolve();
      if (res.markedFirstEvolve) {
        mentorTriggeredRef.current.firstSynergyOrEvolve = true;
      }
      if (res.mentor) pushMentor(res.mentor);
      saveSnapshot({ nextOwnedUnits: [...simRef.current.ownedUnits] });
      syncUiFromSim(true);
    },
    [simRef, pushMentor, saveSnapshot, syncUiFromSim],
  );

  const handlePromoteTowerSlot = useCallback(
    (slotId: string) => {
      const tower = simRef.current.placedTowers.find(
        (t) => t.slotId === slotId,
      );
      if (tower) handlePromoteUnit(tower.unitInstanceId);
    },
    [simRef, handlePromoteUnit],
  );

  const handleEvolveUnitByXp = useCallback(
    (instanceId: string) => {
      const res = evolveUnitByXpAction(
        simRef.current,
        instanceId,
        mentorTriggeredRef.current.firstSynergyOrEvolve,
      );
      if (!res.evolved) return;
      soundEngine.playEvolve();
      setDeferredXpUpgradeKeys((prev) =>
        prev.filter((k) => !k.startsWith(`${instanceId}:`)),
      );
      if (res.markedFirstEvolve) {
        mentorTriggeredRef.current.firstSynergyOrEvolve = true;
      }
      if (res.mentor) pushMentor(res.mentor);
      saveSnapshot({ nextOwnedUnits: [...simRef.current.ownedUnits] });
      syncUiFromSim(true);
    },
    [simRef, pushMentor, saveSnapshot, syncUiFromSim],
  );

  const handleDeferXpUpgrade = useCallback(
    (instanceId: string, starLevel: 1 | 2 | 3) => {
      soundEngine.playTap();
      const key = `${instanceId}:${starLevel}`;
      setDeferredXpUpgradeKeys((prev) =>
        prev.includes(key) ? prev : [...prev, key],
      );
    },
    [],
  );

  const handleChoosePowerEvolution = useCallback(
    (instanceId: string, evolutionId: string) => {
      const res = chooseUnitPowerEvolutionAction(
        simRef.current,
        instanceId,
        evolutionId,
      );
      if (!res.evolved) return;
      soundEngine.playEvolve();
      setDeferredPowerEvoIds((prev) => prev.filter((id) => id !== instanceId));
      syncContractState(simRef.current, teamUnitIds, specialTeamUnitIds);
      if (res.mentor) pushMentor(res.mentor);
      saveSnapshot({ nextOwnedUnits: [...simRef.current.ownedUnits] });
      syncUiFromSim(true);
    },
    [simRef, teamUnitIds, specialTeamUnitIds, pushMentor, saveSnapshot, syncUiFromSim],
  );

  const handleDeferPowerEvolution = useCallback((instanceId: string) => {
    soundEngine.playTap();
    setDeferredPowerEvoIds((prev) =>
      prev.includes(instanceId) ? prev : [...prev, instanceId],
    );
  }, []);

  const handleReviewPowerEvolution = useCallback((instanceId: string) => {
    soundEngine.playTap();
    setDeferredPowerEvoIds((prev) => prev.filter((id) => id !== instanceId));
  }, []);

  const handleRemoveTower = useCallback(
    (slotId: string) => {
      if (!removeTowerAction(simRef.current, slotId, spawnPointsRef.current)) {
        return;
      }
      soundEngine.playRecall();
      if (
        rescueSelection &&
        (rescueSelection.casterSlotId === slotId ||
          rescueSelection.targetSlotId === slotId)
      ) {
        setRescueSelection(null);
      }
      setSelectedSlotId(null);
      syncContractState(simRef.current, teamUnitIds, specialTeamUnitIds);
      syncUiFromSim(true);
    },
    [simRef, teamUnitIds, specialTeamUnitIds, rescueSelection, syncUiFromSim],
  );

  const handleCycleTargeting = useCallback(
    (slotId: string) => {
      if (!cycleTargetingAction(simRef.current, slotId)) return;
      soundEngine.playTap();
      syncUiFromSim(true);
    },
    [simRef, syncUiFromSim],
  );

  const handleSetTargeting = useCallback(
    (slotId: string, mode: TargetingMode) => {
      if (!setTargetingAction(simRef.current, slotId, mode)) return;
      soundEngine.playTap();
      syncUiFromSim(true);
    },
    [simRef, syncUiFromSim],
  );

  const handleToggleTeamMember = useCallback(
    (instanceId: string) => {
      const isPlaced = simRef.current.placedTowers.some(
        (t) => t.unitInstanceId === instanceId,
      );
      if (isPlaced) return;

      if (teamUnitIds.includes(instanceId)) {
        const nextTeamIds = teamUnitIds.filter((id) => id !== instanceId);
        setTeamUnitIds(nextTeamIds);
        if (selectedTeamUnitId === instanceId) {
          setSelectedTeamUnitId(nextTeamIds[0] ?? specialTeamUnitIds[0] ?? null);
        }
        setRosterNotice(null);
        soundEngine.playTap();
        syncContractState(simRef.current, nextTeamIds, specialTeamUnitIds);
        syncUiFromSim(true);
        saveSnapshot({ nextTeamIds });
        return;
      }

      const check = canAddUnitToTeam(
        simRef.current.ownedUnits,
        teamUnitIds,
        instanceId,
        specialTeamUnitIds,
      );
      if (!check.allowed) {
        soundEngine.playError();
        setRosterNotice(check.reason ?? 'Limite do time ativo atingido.');
        return;
      }

      const nextTeamIds = [...teamUnitIds, instanceId];
      setTeamUnitIds(nextTeamIds);
      setRosterNotice(null);
      soundEngine.playTap();
      syncContractState(simRef.current, nextTeamIds, specialTeamUnitIds);
      syncUiFromSim(true);
      saveSnapshot({ nextTeamIds });
    },
    [
      simRef,
      teamUnitIds,
      specialTeamUnitIds,
      selectedTeamUnitId,
      setTeamUnitIds,
      setSelectedTeamUnitId,
      syncUiFromSim,
      saveSnapshot,
    ],
  );

  const handleToggleSpecialTeamMember = useCallback(
    (instanceId: string) => {
      const isPlaced = simRef.current.placedTowers.some(
        (t) => t.unitInstanceId === instanceId,
      );
      if (isPlaced) return;

      if (specialTeamUnitIds.includes(instanceId)) {
        const nextSpecialIds = specialTeamUnitIds.filter(
          (id) => id !== instanceId,
        );
        setSpecialTeamUnitIds(nextSpecialIds);
        if (selectedTeamUnitId === instanceId) {
          setSelectedTeamUnitId(teamUnitIds[0] ?? nextSpecialIds[0] ?? null);
        }
        setRosterNotice(null);
        soundEngine.playTap();
        syncContractState(simRef.current, teamUnitIds, nextSpecialIds);
        syncUiFromSim(true);
        saveSnapshot({ nextSpecialIds });
        return;
      }

      const check = canAddUnitToSpecialTeam(
        simRef.current.ownedUnits,
        specialTeamUnitIds,
        teamUnitIds,
        instanceId,
      );
      if (!check.allowed) {
        soundEngine.playError();
        setRosterNotice(
          check.reason ?? 'Não foi possível escalar no espaço especial.',
        );
        return;
      }

      const nextSpecialIds = [...specialTeamUnitIds, instanceId];
      setSpecialTeamUnitIds(nextSpecialIds);
      setRosterNotice(null);
      soundEngine.playTap();
      syncContractState(simRef.current, teamUnitIds, nextSpecialIds);
      syncUiFromSim(true);
      saveSnapshot({ nextSpecialIds });
    },
    [
      simRef,
      specialTeamUnitIds,
      teamUnitIds,
      selectedTeamUnitId,
      setSpecialTeamUnitIds,
      setSelectedTeamUnitId,
      syncUiFromSim,
      saveSnapshot,
    ],
  );

  const handleRecruitAllyCopy = useCallback(
    (characterId: string) => {
      const res = recruitAllyCopyAction(simRef.current, characterId);
      if (!res.recruited) {
        soundEngine.playError();
        setRosterNotice(res.message);
        return;
      }
      soundEngine.playPlace();
      setRosterNotice(res.message);
      saveSnapshot({ nextOwnedUnits: [...simRef.current.ownedUnits] });
      syncUiFromSim(true);
    },
    [simRef, saveSnapshot, syncUiFromSim],
  );

  const handleActivateGravityCall = useCallback(
    (slotId: string) => {
      const res = activateGravityCallAction(simRef.current, slotId, {
        onSpecial: (el, id) => soundEngine.playSpecial(el, id),
      });
      if (!res.activated) {
        soundEngine.playError();
        return;
      }
      syncUiFromSim(true);
    },
    [simRef, syncUiFromSim],
  );

  const handleResolveCaptureChoice = useCallback(
    (mode: 'recruit' | 'strengthen', targetInstanceId?: string) => {
      const token = simRef.current.pendingCaptureChoice?.token;
      if (!token) return;
      const res = resolveCaptureChoiceAction(
        simRef.current,
        token,
        mode,
        targetInstanceId,
      );
      if (res.sfx === 'capture_success') soundEngine.playCaptureAttempt(true);
      if (res.sfx === 'error') soundEngine.playError();
      if (res.mentor) pushMentor(res.mentor);
      saveSnapshot({ nextOwnedUnits: [...simRef.current.ownedUnits] });
      syncUiFromSim(true);
    },
    [simRef, pushMentor, saveSnapshot, syncUiFromSim],
  );

  const handleStepSimulation = useCallback(
    (dt: number) => {
      if (status !== 'playing') return;
      let xpUnlockedDuringStep = false;
      const unlockedKeys: string[] = [];
      const result = stepSimulation(
        simRef.current,
        dt,
        buildStepSimulationCallbacks({
          spawnPoints: spawnPointsRef.current,
          triggers: mentorTriggeredRef.current,
          pushMentor,
          onXpUpgradeReady: (unit) => {
            xpUnlockedDuringStep = true;
            unlockedKeys.push(`${unit.instanceId}:${unit.starLevel}`);
          },
          onGameOver: () => setStatus('gameover'),
          onVictory: (nextUnlockIndex) => {
            setStatus('victory');
            if (victoryAwardedThisRunRef.current) return;
            victoryAwardedThisRunRef.current = true;

            const currentStageDef = STAGES[simRef.current.stageId];
            if (currentStageDef) {
              const reward = getStageUnlockReward(currentStageDef.mapIndex);
              if (
                reward &&
                !simRef.current.ownedUnits.some(
                  (u) => u.characterId === reward.characterId,
                )
              ) {
                const nextInstanceId = `unit-${simRef.current.ownedUnits.length + 1}`;
                const newUnit: OwnedUnit = {
                  instanceId: nextInstanceId,
                  characterId: reward.characterId,
                  starLevel: 1,
                  xp: 0,
                  xpToNext: 100,
                };
                simRef.current.ownedUnits = [
                  ...simRef.current.ownedUnits,
                  newUnit,
                ];
                setOwnedUnits([...simRef.current.ownedUnits]);
                setRosterNotice(reward.message);
              }
            }

            const { breakdown, nextStageProgress, nextCentelhas } =
              resolveStageVictoryRewards({
                stageId: simRef.current.stageId,
                lives: simRef.current.lives,
                leakedCount: simRef.current.leakedCount,
                currentCentelhas: centelhasRef.current,
                stageProgress: stageProgressRef.current,
              });
            centelhasRef.current = nextCentelhas;
            stageProgressRef.current = nextStageProgress;
            setCentelhas(nextCentelhas);
            setStageProgress(nextStageProgress);
            setLastVictoryReward(breakdown);

            const nextMax =
              nextUnlockIndex !== null
                ? Math.max(maxUnlockedRef.current, nextUnlockIndex)
                : maxUnlockedRef.current;
            maxUnlockedRef.current = nextMax;
            setMaxUnlockedIndex(nextMax);

            saveSnapshot({
              maxUnlocked: nextMax,
              nextOwnedUnits: [...simRef.current.ownedUnits],
              nextCentelhas,
              nextStageProgress,
            });
          },
        }),
      );
      if (xpUnlockedDuringStep) {
        setDeferredXpUpgradeKeys((prev) =>
          prev.filter((k) => !unlockedKeys.includes(k)),
        );
        saveSnapshot({ nextOwnedUnits: [...simRef.current.ownedUnits] });
      }
      if (rescueSelection) {
        const casterTower = simRef.current.placedTowers.find(
          (t) => t.slotId === rescueSelection.casterSlotId,
        );
        const targetTower = rescueSelection.targetSlotId
          ? simRef.current.placedTowers.find(
              (t) => t.slotId === rescueSelection.targetSlotId,
            )
          : undefined;
        if (
          !casterTower ||
          casterTower.incapacitated ||
          casterTower.hp <= 0 ||
          (rescueSelection.targetSlotId &&
            (!targetTower || targetTower.incapacitated || targetTower.hp <= 0))
        ) {
          setRescueSelection(null);
        }
      }
      syncUiFromSim(
        result.waveCompleted || result.gameOver || xpUnlockedDuringStep,
      );
    },
    [
      status,
      simRef,
      pushMentor,
      saveSnapshot,
      rescueSelection,
      setOwnedUnits,
      syncUiFromSim,
    ],
  );

  const handleUpdateSpawnPoint = useCallback(
    (slotId: string, worldPos: [number, number, number]) => {
      spawnPointsRef.current[slotId] = worldPos;
    },
    [],
  );

  const handleSendToTeamFromStudio = useCallback(
    (characterId: string): { ok: boolean; message: string } => {
      const res = sendToTeamFromStudioAction(
        simRef.current,
        teamUnitIds,
        characterId,
        specialTeamUnitIds,
      );
      const nextOwned = [...simRef.current.ownedUnits];
      if (res.addedOwnedUnit) setOwnedUnits(nextOwned);
      if (res.sfx === 'tap') soundEngine.playTap();
      if (res.sfx === 'place') soundEngine.playPlace();
      if (res.sfx === 'error') soundEngine.playError();
      const nextTeam = res.nextTeamUnitIds ?? teamUnitIds;
      const nextSpecial = res.nextSpecialTeamUnitIds ?? specialTeamUnitIds;
      if (res.nextTeamUnitIds) setTeamUnitIds(res.nextTeamUnitIds);
      if (res.nextSpecialTeamUnitIds) {
        setSpecialTeamUnitIds(res.nextSpecialTeamUnitIds);
      }
      if (res.nextTeamUnitIds || res.nextSpecialTeamUnitIds) {
        syncContractState(simRef.current, nextTeam, nextSpecial);
        syncUiFromSim(true);
      }
      if (res.selectedUnitId) setSelectedTeamUnitId(res.selectedUnitId);
      if (res.addedOwnedUnit || res.nextTeamUnitIds || res.nextSpecialTeamUnitIds) {
        saveSnapshot({
          nextOwnedUnits: nextOwned,
          nextTeamIds: nextTeam,
          nextSpecialIds: nextSpecial,
        });
      }
      return { ok: res.ok, message: res.message };
    },
    [
      teamUnitIds,
      specialTeamUnitIds,
      simRef,
      setOwnedUnits,
      setTeamUnitIds,
      setSpecialTeamUnitIds,
      setSelectedTeamUnitId,
      saveSnapshot,
    ],
  );

  return {
    isSoftwareGl,
    isDevMode,
    status,
    setStatus,
    stageId,
    nextStageId,
    maxUnlockedIndex,
    stageSelectorOpen,
    setStageSelectorOpen,
    ...ui,
    ownedUnits,
    teamUnitIds,
    specialTeamUnitIds,
    placedTowers,
    unitHealthByInstanceId: sim.unitHealthByInstanceId,
    synergies,
    enemies,
    projectiles: sim.projectiles,
    enemyProjectiles: sim.enemyProjectiles,
    particles: sim.particles,
    powerVfx: sim.powerVfx,
    hazardZones: sim.hazardZones,
    guardianLanterns: sim.guardianLanterns,
    waveIndex: sim.waveIndex,
    waveActive: sim.waveActive,
    gold: sim.gold,
    lives: sim.lives,
    leakedCount: sim.leakedCount,
    captureCharges,
    capturableEnemyCount,
    xpReadyUnits,
    powerEvoReadyUnits,
    deferredPowerEvoIds,
    capturedCount: sim.capturedCount,
    pendingCaptureChoice: sim.pendingCaptureChoice,
    availableContractOffer: sim.availableContractOffer,
    pactarioFieldStatus,
    activeContract: sim.activeContract,
    lastContractResult: sim.lastContractResult,
    rosterNotice,
    setRosterNotice,
    selectedTeamUnitId,
    setSelectedTeamUnitId,
    selectedSlotId,
    setSelectedSlotId,
    cameraFocusRequest,
    handleFocusTower,
    rescueSelection,
    eligibleRescueTargetIds,
    handleStartGame,
    handleRestartGame,
    handleSelectStage,
    handleNextStage,
    handleSelectTower,
    handlePlaceTowerAt,
    handleStartWave,
    handleActivateContract,
    handleDismissContractResult,
    handleCaptureEnemy,
    handleResolveCaptureChoice,
    handleActivateGravityCall,
    handleStartRescueFlow,
    handleSelectRescueTarget,
    handleExecuteRescueTo,
    handleCancelRescueFlow,
    handleRecruitAllyCopy,
    handlePromoteUnit,
    handlePromoteTowerSlot,
    handleEvolveUnitByXp,
    handleDeferXpUpgrade,
    handleChoosePowerEvolution,
    handleDeferPowerEvolution,
    handleReviewPowerEvolution,
    handleRemoveTower,
    handleCycleTargeting,
    handleSetTargeting,
    handleToggleTeamMember,
    handleToggleSpecialTeamMember,
    handleStepSimulation,
    handleUpdateSpawnPoint,
    centelhas,
    stageProgress,
    lastVictoryReward,
    unlockedForms,
    activeForms,
    campOpen,
    setCampOpen,
    handleUnlockForm,
    handleSelectForm,
    handleSendToTeamFromStudio,
  };
}
