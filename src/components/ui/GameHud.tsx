import React from 'react';
import { FastForward, Play, Repeat, X } from 'lucide-react';
import {
  FieldCaptureSealIcon,
  FieldContractIcon,
} from './icons/FieldNotebookIcons';
import { LOW_HP_ALERT_RATIO, STAGES } from '../../game/constants';
import { getCharacterDef, getEffectiveActivatableKind } from '../../game/rules';
import type { GuardianHealthRecord } from '../../game/simulation/types';
import type { RescueSelectionState } from '../../game/useGameController';
import type {
  ActiveContract,
  ActiveSynergy,
  ContractOffer,
  ContractResolutionResult,
  EnemyInstance,
  MentorMessage,
  OwnedUnit,
  PactarioFieldStatus,
  PlacedTower,
  StageId,
  TargetingMode,
} from '../../types/game';
import { MentorOverlay } from './MentorOverlay';
import { PowerEvolutionNotice } from './hud/PowerEvolutionNotice';
import { SelectedTowerInspector } from './hud/SelectedTowerInspector';
import { TeamDock } from './hud/TeamDock';
import { TopStatusBar } from './hud/TopStatusBar';
import { XpUpgradeNotice } from './hud/XpUpgradeNotice';

interface GameHudProps {
  stageId: StageId;
  waveIndex: number;
  waveActive: boolean;
  autoWave: boolean;
  gold: number;
  lives: number;
  captureCharges: number;
  capturableEnemyCount: number;
  recruitMode: boolean;
  speedMultiplier: 1 | 2;
  muted: boolean;
  mentorEnabled: boolean;
  mentorMessage: MentorMessage | null;
  teamUnitIds: string[];
  specialTeamUnitIds: string[];
  ownedUnits: OwnedUnit[];
  placedTowers: PlacedTower[];
  unitHealthByInstanceId?: Record<string, GuardianHealthRecord>;
  enemies?: EnemyInstance[];
  xpReadyUnits?: OwnedUnit[];
  powerEvoReadyUnits?: OwnedUnit[];
  deferredPowerEvoIds?: string[];
  synergies: ActiveSynergy[];
  availableContractOffer?: ContractOffer | null;
  pactarioFieldStatus?: PactarioFieldStatus;
  activeContract?: ActiveContract | null;
  lastContractResult?: ContractResolutionResult | null;
  showStudio?: boolean;
  activeForms?: Record<string, number>;
  selectedTeamUnitId: string | null;
  selectedSlotId: string | null;
  rescueSelection?: RescueSelectionState | null;
  eligibleRescueTargetIds?: string[];
  onToggleSpeed: () => void;
  onToggleAutoWave: () => void;
  onToggleMute: () => void;
  onDismissMentor: () => void;
  onActivateContract?: (chosenBet: number) => void;
  onDismissContractResult?: () => void;
  onPause: () => void;
  onOpenRoster: () => void;
  onOpenStudio: () => void;
  onStartWave: () => void;
  onToggleRecruitMode: () => void;
  onSelectTeamUnit: (instanceId: string) => void;
  onPromoteTower: (slotId: string) => void;
  onEvolveUnitByXp?: (instanceId: string) => void;
  onDeferXpUpgrade?: (instanceId: string, starLevel: 1 | 2 | 3) => void;
  onChoosePowerEvolution?: (instanceId: string, evolutionId: string) => void;
  onDeferPowerEvolution?: (instanceId: string) => void;
  onReviewPowerEvolution?: (instanceId: string) => void;
  onActivateGravityCall: (slotId: string) => void;
  onStartRescueFlow: (slotId: string) => void;
  onSelectRescueTarget: (targetSlotId: string) => void;
  onCancelRescueFlow: () => void;
  onSetTargeting: (slotId: string, mode: TargetingMode) => void;
  onRemoveTower: (slotId: string) => void;
  onFocusTower?: (slotId: string) => void;
  onClearSlotSelection: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  stageId,
  waveIndex,
  waveActive,
  autoWave,
  gold,
  lives,
  captureCharges,
  capturableEnemyCount,
  recruitMode,
  speedMultiplier,
  muted,
  mentorEnabled,
  mentorMessage,
  teamUnitIds,
  specialTeamUnitIds,
  ownedUnits,
  placedTowers,
  unitHealthByInstanceId,
  enemies,
  xpReadyUnits = [],
  powerEvoReadyUnits = [],
  deferredPowerEvoIds,
  synergies,
  availableContractOffer,
  pactarioFieldStatus,
  activeContract,
  lastContractResult,
  showStudio = false,
  activeForms,
  selectedTeamUnitId,
  selectedSlotId,
  rescueSelection,
  eligibleRescueTargetIds,
  onToggleSpeed,
  onToggleAutoWave,
  onToggleMute,
  onDismissMentor,
  onActivateContract,
  onDismissContractResult,
  onPause,
  onOpenRoster,
  onOpenStudio,
  onStartWave,
  onToggleRecruitMode,
  onSelectTeamUnit,
  onPromoteTower,
  onEvolveUnitByXp,
  onDeferXpUpgrade,
  onChoosePowerEvolution,
  onDeferPowerEvolution,
  onReviewPowerEvolution,
  onActivateGravityCall,
  onStartRescueFlow,
  onSelectRescueTarget,
  onCancelRescueFlow,
  onSetTargeting,
  onRemoveTower,
  onFocusTower,
  onClearSlotSelection,
}) => {
  const stageWaves = STAGES[stageId].waves;
  const allWavesStarted = waveIndex >= stageWaves.length && !waveActive;
  const showRecruitAction = captureCharges > 0;
  const bossTelegraphing = Boolean(
    enemies?.some(
      (e) => !e.fainting && e.kind === 'boss' && e.attackPhase === 'windup',
    ),
  );
  const lowHpCount = placedTowers.filter(
    (t) =>
      !t.incapacitated &&
      t.maxHp > 0 &&
      t.hp / t.maxHp <= LOW_HP_ALERT_RATIO,
  ).length;
  const incapCount = placedTowers.filter((t) => t.incapacitated).length;
  const rescueCaster = rescueSelection
    ? placedTowers.find((t) => t.slotId === rescueSelection.casterSlotId)
    : undefined;
  const rescueCasterUnit = rescueCaster
    ? ownedUnits.find((u) => u.instanceId === rescueCaster.unitInstanceId)
    : undefined;
  const isImpulseMode = Boolean(
    rescueCaster &&
      getEffectiveActivatableKind(
        rescueCasterUnit,
        getCharacterDef(rescueCaster.characterId),
      ) === 'impulse_ribbon',
  );
  const tacticalAlert = rescueSelection
    ? isImpulseMode
      ? 'Fita de Impulso: escolha 1 aliado próximo'
      : rescueSelection.targetSlotId
        ? 'Laço de Resgate: toque em um tile livre'
        : 'Laço de Resgate: escolha o aliado próximo'
    : bossTelegraphing
      ? 'Bordão preparando Abalo!'
      : lowHpCount > 0
        ? `${lowHpCount} guardião em risco`
        : incapCount > 0
          ? `${incapCount} incapacitado`
          : null;

  // Safe mobile haptic feedback helper
  const triggerHaptic = (ms = 15) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore
    }
  };

  // Stitch Primary Wave Status Button
  const renderPrimaryWaveButton = (compact: boolean) => {
    if (waveActive) {
      return (
        <div
          className={`min-h-[46px] ${
            compact ? 'flex-1 px-3' : 'w-full px-3'
          } rounded-xl bg-[#30204E]/95 border-2 border-[#5B3A92] text-[#B9A5E8] font-display text-xs font-bold flex items-center justify-center gap-1.5 shadow-[2px_3px_0_#201336]`}
        >
          <span>Onda Ativa</span>
        </div>
      );
    }

    return (
      <button
        type="button"
        disabled={allWavesStarted}
        onClick={() => {
          triggerHaptic(20);
          onStartWave();
        }}
        aria-label={`Iniciar Onda ${Math.min(waveIndex + 1, stageWaves.length)}`}
        className={`min-h-[46px] ${
          compact ? 'flex-1 px-3' : 'w-full px-3'
        } rounded-xl bg-[#5B3A92] hover:bg-[#30204E] disabled:bg-white/10 disabled:text-white/40 text-[#F3E9D2] font-display text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer border-2 border-[#F3E9D2] shadow-[2px_3px_0_#201336] active:translate-y-[1px]`}
      >
        <Play className="w-4 h-4 fill-current shrink-0" />
        <span className="whitespace-nowrap font-bold">
          Iniciar Onda {Math.min(waveIndex + 1, stageWaves.length)}
        </span>
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between pt-[max(0.5rem,env(safe-area-inset-top,0px))] pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] pl-[max(0.5rem,env(safe-area-inset-left,0px))] pr-[max(0.5rem,env(safe-area-inset-right,0px))] sm:p-3 md:p-4 overflow-hidden">
      {/* TOP ZONE: Corner Resources + Action Icons */}
      <div className="flex flex-col gap-1.5 w-full min-w-0">
        <TopStatusBar
          stageId={stageId}
          waveIndex={waveIndex}
          waveActive={waveActive}
          stageWavesLength={stageWaves.length}
          gold={gold}
          lives={lives}
          captureCharges={captureCharges}
          speedMultiplier={speedMultiplier}
          muted={muted}
          showStudio={showStudio}
          synergies={synergies}
          availableContractOffer={availableContractOffer}
          pactarioFieldStatus={pactarioFieldStatus}
          activeContract={activeContract}
          tacticalAlert={tacticalAlert}
          onActivateContract={onActivateContract}
          onDismissContractResult={onDismissContractResult}
          onToggleSpeed={onToggleSpeed}
          onToggleMute={onToggleMute}
          onPause={onPause}
          onOpenRoster={onOpenRoster}
          onOpenStudio={onOpenStudio}
        />

        {onEvolveUnitByXp && onDeferXpUpgrade && (
          <XpUpgradeNotice
            readyUnits={xpReadyUnits}
            onEvolveUnitByXp={onEvolveUnitByXp}
            onDeferXpUpgrade={onDeferXpUpgrade}
          />
        )}

        {onChoosePowerEvolution && onDeferPowerEvolution && (
          <PowerEvolutionNotice
            readyUnits={powerEvoReadyUnits}
            activeForms={activeForms}
            onChoosePowerEvolution={onChoosePowerEvolution}
            onDeferPowerEvolution={onDeferPowerEvolution}
          />
        )}

        <MentorOverlay
          message={mentorMessage}
          enabled={mentorEnabled}
          onDismiss={onDismissMentor}
        />

        {lastContractResult && (
          <div
            role="status"
            aria-label="Resultado do contrato"
            className={`pointer-events-auto self-start max-w-md rounded-2xl border-2 px-3 py-2 shadow-[3px_4px_0_#201336] flex items-center gap-2.5 text-xs ${
              lastContractResult.success
                ? 'bg-[#064E3B]/95 border-[#34D399] text-[#ECFDF5]'
                : 'bg-[#4C0519]/95 border-[#FB7185] text-[#FFF1F2]'
            }`}
          >
            <FieldContractIcon className="w-4 h-4 shrink-0 text-[#E8A317]" />
            <div className="min-w-0 flex-1 leading-snug">
              <div className="font-display font-bold">
                {lastContractResult.contract.title} · Onda{' '}
                {lastContractResult.contract.waveNumber}
              </div>
              <div className="font-sans text-[11px] opacity-95">
                {lastContractResult.summaryText}
              </div>
            </div>
            {onDismissContractResult && (
              <button
                type="button"
                onClick={onDismissContractResult}
                aria-label="Fechar resumo do contrato"
                className="w-8 h-8 rounded-lg bg-black/25 hover:bg-black/40 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* DESKTOP (>= md): Right-Side Tower Shop Rail & Bottom-Left Tower Inspector */}
      <div className="hidden md:flex items-end justify-between gap-4 w-full flex-1 min-h-0 pt-2">
        <div className="pb-1">
          <SelectedTowerInspector
            selectedSlotId={selectedSlotId}
            placedTowers={placedTowers}
            ownedUnits={ownedUnits}
            synergies={synergies}
            gold={gold}
            activeForms={activeForms}
            rescueSelection={rescueSelection}
            eligibleRescueTargetIds={eligibleRescueTargetIds}
            deferredPowerEvoIds={deferredPowerEvoIds}
            onPromoteTower={onPromoteTower}
            onEvolveUnitByXp={onEvolveUnitByXp}
            onChoosePowerEvolution={onChoosePowerEvolution}
            onDeferPowerEvolution={onDeferPowerEvolution}
            onReviewPowerEvolution={onReviewPowerEvolution}
            onActivateGravityCall={onActivateGravityCall}
            onStartRescueFlow={onStartRescueFlow}
            onSelectRescueTarget={onSelectRescueTarget}
            onCancelRescueFlow={onCancelRescueFlow}
            onSetTargeting={onSetTargeting}
            onRemoveTower={onRemoveTower}
            onFocusTower={onFocusTower}
            onClearSlotSelection={onClearSlotSelection}
          />
        </div>

        <aside
          aria-label="Loja de criaturas e controles de onda"
          className="pointer-events-auto bg-[#3E2B63]/95 border-2 border-[#5B3A92] shadow-[3px_4px_0_#201336] rounded-2xl w-52 p-2.5 flex flex-col gap-2.5 self-center my-auto max-h-[calc(100dvh-6.5rem)] overflow-y-auto"
        >
          <TeamDock
            teamUnitIds={teamUnitIds}
            specialTeamUnitIds={specialTeamUnitIds}
            ownedUnits={ownedUnits}
            placedTowers={placedTowers}
            unitHealthByInstanceId={unitHealthByInstanceId}
            selectedTeamUnitId={selectedTeamUnitId}
            layout="vertical"
            onSelectTeamUnit={onSelectTeamUnit}
          />

          <div className="flex flex-col gap-1.5 pt-1 border-t border-[#5B3A92]">
            {renderPrimaryWaveButton(false)}
            <button
              type="button"
              onClick={() => {
                triggerHaptic(15);
                onToggleAutoWave();
              }}
              aria-pressed={autoWave}
              aria-label="Alternar início automático de ondas"
              title="Auto-Onda"
              className={`w-full min-h-[38px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer border transition-colors ${
                autoWave
                  ? 'bg-[#E8A317] text-[#30204E] border-[#F3E9D2]'
                  : 'bg-[#30204E] hover:bg-[#5B3A92]/40 text-[#F3E9D2] border-[#5B3A92]'
              }`}
            >
              <Repeat className="w-3.5 h-3.5 shrink-0" />
              <span>Auto</span>
            </button>

            {showRecruitAction && capturableEnemyCount !== 1 && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(15);
                  onToggleRecruitMode();
                }}
                aria-pressed={recruitMode}
                aria-label={`Modo captura (${captureCharges} cargas)`}
                title="Recrutar inimigo (<25% HP)"
                className={`w-full min-h-[40px] px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer border-2 transition-colors ${
                  recruitMode
                    ? 'bg-[#E8A317] text-[#30204E] border-[#F3E9D2] ring-2 ring-white/60'
                    : capturableEnemyCount > 0
                      ? 'bg-[#E8A317] text-[#30204E] border-[#F3E9D2]'
                      : 'bg-[#30204E] hover:bg-[#5B3A92]/40 text-[#F3E9D2] border-[#5B3A92]'
                }`}
              >
                <FieldCaptureSealIcon className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {capturableEnemyCount > 0
                    ? `Capturar (${capturableEnemyCount})`
                    : `Capturar (${captureCharges})`}
                </span>
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* MOBILE (< md): Slim Portrait Bottom Dock — swaps cleanly to Tower Inspector when a tower is selected */}
      <div className="md:hidden flex flex-col gap-1.5 w-full max-w-lg mx-auto min-w-0">
        {selectedSlotId ? (
          <SelectedTowerInspector
            selectedSlotId={selectedSlotId}
            placedTowers={placedTowers}
            ownedUnits={ownedUnits}
            synergies={synergies}
            gold={gold}
            activeForms={activeForms}
            rescueSelection={rescueSelection}
            eligibleRescueTargetIds={eligibleRescueTargetIds}
            deferredPowerEvoIds={deferredPowerEvoIds}
            onPromoteTower={onPromoteTower}
            onEvolveUnitByXp={onEvolveUnitByXp}
            onChoosePowerEvolution={onChoosePowerEvolution}
            onDeferPowerEvolution={onDeferPowerEvolution}
            onReviewPowerEvolution={onReviewPowerEvolution}
            onActivateGravityCall={onActivateGravityCall}
            onStartRescueFlow={onStartRescueFlow}
            onSelectRescueTarget={onSelectRescueTarget}
            onCancelRescueFlow={onCancelRescueFlow}
            onSetTargeting={onSetTargeting}
            onRemoveTower={onRemoveTower}
            onFocusTower={onFocusTower}
            onClearSlotSelection={onClearSlotSelection}
          />
        ) : (
          <>
            <div className="pointer-events-auto flex items-center gap-1.5 min-w-0">
              {renderPrimaryWaveButton(true)}

              <button
                type="button"
                onClick={() => {
                  triggerHaptic(15);
                  onToggleAutoWave();
                }}
                aria-pressed={autoWave}
                aria-label="Alternar início automático de ondas"
                className={`min-h-[46px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer shrink-0 border-2 border-[#5B3A92] shadow-[2px_3px_0_#201336] transition-colors ${
                  autoWave
                    ? 'bg-[#E8A317] text-[#30204E]'
                    : 'bg-[#3E2B63] text-[#F3E9D2]'
                }`}
              >
                <Repeat className="w-4 h-4 shrink-0" />
                <span>Auto</span>
              </button>

              {showRecruitAction && capturableEnemyCount !== 1 && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(15);
                    onToggleRecruitMode();
                  }}
                  aria-pressed={recruitMode}
                  aria-label="Modo captura de inimigo"
                  className={`min-h-[46px] px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1 cursor-pointer shrink-0 border-2 border-[#5B3A92] shadow-[2px_3px_0_#201336] transition-colors ${
                    recruitMode
                      ? 'bg-[#E8A317] text-[#30204E] ring-2 ring-white/70'
                      : capturableEnemyCount > 0
                        ? 'bg-[#E8A317] text-[#30204E]'
                        : 'bg-[#3E2B63] text-[#F3E9D2]'
                  }`}
                >
                  <FieldCaptureSealIcon className="w-4 h-4 shrink-0" />
                  <span className="font-mono font-bold">
                    {capturableEnemyCount > 0 ? capturableEnemyCount : captureCharges}
                  </span>
                </button>
              )}
            </div>

            <TeamDock
              teamUnitIds={teamUnitIds}
              specialTeamUnitIds={specialTeamUnitIds}
              ownedUnits={ownedUnits}
              placedTowers={placedTowers}
              unitHealthByInstanceId={unitHealthByInstanceId}
              selectedTeamUnitId={selectedTeamUnitId}
              layout="horizontal"
              onSelectTeamUnit={onSelectTeamUnit}
            />
          </>
        )}
      </div>
    </div>
  );
};
