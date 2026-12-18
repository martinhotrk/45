import React, { Suspense, lazy, useEffect } from 'react';
import { INITIAL_LIVES, STAGES } from './game/constants';
import { useGameController } from './game/useGameController';
import { syncActiveFormsForThumbnails } from './three/creatureThumbnailRenderer';
import { useGlbLibrary } from './three/useGlbLibrary';
import { TitleScreen } from './components/ui/TitleScreen';
import { GameHud } from './components/ui/GameHud';

const TacticalBoardScene = lazy(() =>
  import('./components/three/TacticalBoardScene').then((m) => ({
    default: m.TacticalBoardScene,
  })),
);

const RosterView = lazy(() =>
  import('./components/ui/RosterView').then((m) => ({
    default: m.RosterView,
  })),
);

const GlbStudioView = lazy(() =>
  import('./components/ui/GlbStudioView').then((m) => ({
    default: m.GlbStudioView,
  })),
);

const GameModals = lazy(() =>
  import('./components/ui/GameModals').then((m) => ({
    default: m.GameModals,
  })),
);

const StageSelectorModal = lazy(() =>
  import('./components/ui/StageSelectorModal').then((m) => ({
    default: m.StageSelectorModal,
  })),
);

const CaptureChoiceModal = lazy(() =>
  import('./components/ui/hud/CaptureChoiceModal').then((m) => ({
    default: m.CaptureChoiceModal,
  })),
);

const CampModal = lazy(() =>
  import('./components/ui/lobby/CampModal').then((m) => ({
    default: m.CampModal,
  })),
);

const SceneLoadingFallback: React.FC = () => (
  <div className="fixed inset-0 z-10 flex items-center justify-center bg-[#2B1D47] text-[#F3E9D2]">
    <div className="rounded-2xl border-2 border-[#5B3A92] bg-[#3E2B63] px-5 py-3 shadow-[3px_4px_0_#201336] font-display text-sm font-bold">
      Carregando tabuleiro 3D...
    </div>
  </div>
);

export function App() {
  const ctrl = useGameController();
  const glb = useGlbLibrary();

  useEffect(() => {
    syncActiveFormsForThumbnails(ctrl.activeForms);
  }, [ctrl.activeForms]);

  const currentStage = STAGES[ctrl.stageId];
  const isTitle = ctrl.status === 'title';
  const showStudio = true;
  const isBoardPaused =
    ctrl.status !== 'playing' ||
    ctrl.activeTab !== 'play' ||
    ctrl.stageSelectorOpen ||
    Boolean(ctrl.pendingCaptureChoice);

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#2B1D47] text-[#F3E9D2] select-none">
      {!isTitle && (
        <Suspense fallback={<SceneLoadingFallback />}>
          <TacticalBoardScene
            stageId={ctrl.stageId}
            isSoftwareGl={ctrl.isSoftwareGl}
            isTitleMode={isTitle}
            isPaused={isBoardPaused}
            speedMultiplier={ctrl.speedMultiplier}
            lives={ctrl.lives}
            maxLives={INITIAL_LIVES}
            captureCharges={ctrl.captureCharges}
            recruitMode={ctrl.recruitMode}
            selectedSlotId={ctrl.selectedSlotId}
            selectedTeamUnitId={ctrl.selectedTeamUnitId}
            placedTowers={ctrl.placedTowers}
            ownedUnits={ctrl.ownedUnits}
            synergies={ctrl.synergies}
            enemies={ctrl.enemies}
            projectiles={ctrl.projectiles}
            enemyProjectiles={ctrl.enemyProjectiles}
            particles={ctrl.particles}
            powerVfx={ctrl.powerVfx}
            hazardZones={ctrl.hazardZones}
            guardianLanterns={ctrl.guardianLanterns}
            pactarioContractActive={Boolean(
              (ctrl.availableContractOffer && ctrl.pactarioFieldStatus === 'active') ||
                (ctrl.activeContract &&
                  !ctrl.activeContract.resolved &&
                  !ctrl.activeContract.suspended),
            )}
            customGlbs={glb.customGlbs}
            activeForms={ctrl.activeForms}
            cameraPresetNonce={ctrl.cameraPresetNonce}
            focusRequest={ctrl.cameraFocusRequest}
            rescueSelection={ctrl.rescueSelection}
            eligibleRescueTargetIds={ctrl.eligibleRescueTargetIds}
            onSelectTower={ctrl.handleSelectTower}
            onPlaceTowerAt={ctrl.handlePlaceTowerAt}
            onExecuteRescueTo={ctrl.handleExecuteRescueTo}
            onClearSelection={() => ctrl.setSelectedSlotId(null)}
            onCaptureEnemy={ctrl.handleCaptureEnemy}
            onStepSimulation={ctrl.handleStepSimulation}
            onUpdateSpawnPoint={ctrl.handleUpdateSpawnPoint}
          />
        </Suspense>
      )}

      {isTitle && ctrl.activeTab === 'play' && (
        <TitleScreen
          stageId={ctrl.stageId}
          maxUnlockedIndex={ctrl.maxUnlockedIndex}
          gold={ctrl.gold}
          centelhas={ctrl.centelhas}
          captureCharges={ctrl.captureCharges}
          ownedUnits={ctrl.ownedUnits}
          teamUnitIds={ctrl.teamUnitIds}
          specialTeamUnitIds={ctrl.specialTeamUnitIds}
          customGlbs={glb.customGlbs}
          activeForms={ctrl.activeForms}
          isSoftwareGl={ctrl.isSoftwareGl}
          muted={ctrl.muted}
          mentorEnabled={ctrl.mentorEnabled}
          speedMultiplier={ctrl.speedMultiplier}
          autoWave={ctrl.autoWave}
          showStudio={showStudio}
          onStart={ctrl.handleStartGame}
          onOpenStageSelector={() => ctrl.setStageSelectorOpen(true)}
          onOpenRoster={() => ctrl.setActiveTab('roster')}
          onOpenStudio={() => ctrl.setActiveTab('studio')}
          onOpenCamp={() => ctrl.setCampOpen(true)}
          onPromoteUnit={ctrl.handlePromoteUnit}
          onToggleMute={ctrl.handleToggleMute}
          onToggleMentor={() => ctrl.setMentorEnabled((prev) => !prev)}
          onToggleSpeed={() =>
            ctrl.setSpeedMultiplier((prev) => (prev === 1 ? 2 : 1))
          }
          onToggleAutoWave={() => ctrl.setAutoWave((prev) => !prev)}
        />
      )}

      {!isTitle && ctrl.activeTab === 'play' && (
        <GameHud
          stageId={ctrl.stageId}
          waveIndex={ctrl.waveIndex}
          waveActive={ctrl.waveActive}
          autoWave={ctrl.autoWave}
          gold={ctrl.gold}
          lives={ctrl.lives}
          captureCharges={ctrl.captureCharges}
          capturableEnemyCount={ctrl.capturableEnemyCount}
          recruitMode={ctrl.recruitMode}
          speedMultiplier={ctrl.speedMultiplier}
          muted={ctrl.muted}
          mentorEnabled={ctrl.mentorEnabled}
          mentorMessage={ctrl.mentorMessage}
          teamUnitIds={ctrl.teamUnitIds}
          specialTeamUnitIds={ctrl.specialTeamUnitIds}
          ownedUnits={ctrl.ownedUnits}
          placedTowers={ctrl.placedTowers}
          unitHealthByInstanceId={ctrl.unitHealthByInstanceId}
          enemies={ctrl.enemies}
          xpReadyUnits={ctrl.xpReadyUnits}
          powerEvoReadyUnits={ctrl.powerEvoReadyUnits}
          deferredPowerEvoIds={ctrl.deferredPowerEvoIds}
          synergies={ctrl.synergies}
          availableContractOffer={ctrl.availableContractOffer}
          pactarioFieldStatus={ctrl.pactarioFieldStatus}
          activeContract={ctrl.activeContract}
          lastContractResult={ctrl.lastContractResult}
          showStudio={showStudio}
          activeForms={ctrl.activeForms}
          selectedTeamUnitId={ctrl.selectedTeamUnitId}
          selectedSlotId={ctrl.selectedSlotId}
          rescueSelection={ctrl.rescueSelection}
          eligibleRescueTargetIds={ctrl.eligibleRescueTargetIds}
          onToggleSpeed={() =>
            ctrl.setSpeedMultiplier((prev) => (prev === 1 ? 2 : 1))
          }
          onToggleAutoWave={() => ctrl.setAutoWave((prev) => !prev)}
          onToggleMute={ctrl.handleToggleMute}
          onDismissMentor={ctrl.handleDismissMentor}
          onActivateContract={ctrl.handleActivateContract}
          onDismissContractResult={ctrl.handleDismissContractResult}
          onPause={() => ctrl.setStatus('paused')}
          onOpenRoster={() => ctrl.setActiveTab('roster')}
          onOpenStudio={() => ctrl.setActiveTab('studio')}
          onStartWave={ctrl.handleStartWave}
          onToggleRecruitMode={() => ctrl.setRecruitMode((prev) => !prev)}
          onSelectTeamUnit={(instanceId) =>
            ctrl.setSelectedTeamUnitId((prev) =>
              prev === instanceId ? null : instanceId,
            )
          }
          onPromoteTower={ctrl.handlePromoteTowerSlot}
          onEvolveUnitByXp={ctrl.handleEvolveUnitByXp}
          onDeferXpUpgrade={ctrl.handleDeferXpUpgrade}
          onChoosePowerEvolution={ctrl.handleChoosePowerEvolution}
          onDeferPowerEvolution={ctrl.handleDeferPowerEvolution}
          onReviewPowerEvolution={ctrl.handleReviewPowerEvolution}
          onActivateGravityCall={ctrl.handleActivateGravityCall}
          onStartRescueFlow={ctrl.handleStartRescueFlow}
          onSelectRescueTarget={ctrl.handleSelectRescueTarget}
          onCancelRescueFlow={ctrl.handleCancelRescueFlow}
          onSetTargeting={ctrl.handleSetTargeting}
          onRemoveTower={ctrl.handleRemoveTower}
          onFocusTower={ctrl.handleFocusTower}
          onClearSlotSelection={() => ctrl.setSelectedSlotId(null)}
          onResetCamera={() => ctrl.setCameraPresetNonce((n) => n + 1)}
        />
      )}

      {ctrl.activeTab === 'roster' && (
        <Suspense fallback={<SceneLoadingFallback />}>
          <RosterView
            gold={ctrl.gold}
            ownedUnits={ctrl.ownedUnits}
            teamUnitIds={ctrl.teamUnitIds}
            specialTeamUnitIds={ctrl.specialTeamUnitIds}
            placedTowers={ctrl.placedTowers}
            customGlbs={glb.customGlbs}
            activeForms={ctrl.activeForms}
            rosterNotice={ctrl.rosterNotice}
            showStudio={showStudio}
            onDismissNotice={() => ctrl.setRosterNotice(null)}
            onToggleTeamMember={ctrl.handleToggleTeamMember}
            onToggleSpecialTeamMember={ctrl.handleToggleSpecialTeamMember}
            onRecruitAllyCopy={ctrl.handleRecruitAllyCopy}
            onPromoteUnit={ctrl.handlePromoteUnit}
            onEvolveUnitByXp={ctrl.handleEvolveUnitByXp}
            onChoosePowerEvolution={ctrl.handleChoosePowerEvolution}
            onOpenUnitInStudio={(characterId) => {
              ctrl.setStudioCharacterId(characterId);
              ctrl.setActiveTab('studio');
            }}
            onOpenStudio={() => ctrl.setActiveTab('studio')}
            onGoToPlay={() => ctrl.setActiveTab('play')}
          />
        </Suspense>
      )}

      {ctrl.activeTab === 'studio' && (
        <Suspense fallback={<SceneLoadingFallback />}>
          <GlbStudioView
            isSoftwareGl={ctrl.isSoftwareGl}
            selectedCharacterId={ctrl.studioCharacterId}
            customGlbs={glb.customGlbs}
            activeForms={ctrl.activeForms}
            savedSkinIds={glb.savedSkinIds}
            teamUnitIds={ctrl.teamUnitIds}
            specialTeamUnitIds={ctrl.specialTeamUnitIds}
            ownedUnits={ctrl.ownedUnits}
            onSelectCharacter={ctrl.setStudioCharacterId}
            onAssignGlb={glb.handleAssignGlb}
            onSaveSkin={glb.handleSaveSkin}
            onSaveAllSkins={glb.handleSaveAllSkins}
            onResetGlb={glb.handleResetGlb}
            onSendToTeam={ctrl.handleSendToTeamFromStudio}
            onOpenRoster={() => ctrl.setActiveTab('roster')}
            onGoToPlay={() => ctrl.setActiveTab('play')}
            backLabel={isTitle ? 'Voltar ao Início' : 'Voltar ao Jogo'}
          />
        </Suspense>
      )}

      {(ctrl.status === 'paused' ||
        ctrl.status === 'victory' ||
        ctrl.status === 'gameover') && (
        <Suspense fallback={null}>
          <GameModals
            status={ctrl.status}
            stageName={currentStage.name}
            stageNumber={currentStage.mapIndex}
            hasNextStage={Boolean(ctrl.nextStageId)}
            waveReached={Math.min(
              ctrl.waveIndex + (ctrl.waveActive ? 1 : 0),
              currentStage.waves.length,
            )}
            totalWaves={currentStage.waves.length}
            gold={ctrl.gold}
            lives={ctrl.lives}
            leakedCount={ctrl.leakedCount}
            capturedCount={ctrl.capturedCount}
            lastContractResult={ctrl.lastContractResult}
            victoryReward={ctrl.lastVictoryReward}
            centelhasBalance={ctrl.centelhas}
            muted={ctrl.muted}
            mentorEnabled={ctrl.mentorEnabled}
            onToggleMute={ctrl.handleToggleMute}
            onToggleMentor={() => ctrl.setMentorEnabled((prev) => !prev)}
            onResetCamera={() => ctrl.setCameraPresetNonce((n) => n + 1)}
            onResume={() => ctrl.setStatus('playing')}
            onRestart={() => ctrl.handleRestartGame(ctrl.stageId)}
            onNextStage={ctrl.handleNextStage}
            onOpenStageSelector={() => ctrl.setStageSelectorOpen(true)}
            onOpenCamp={() => {
              ctrl.setCampOpen(true);
              ctrl.setStatus('title');
            }}
          />
        </Suspense>
      )}

      {ctrl.stageSelectorOpen && (
        <Suspense fallback={null}>
          <StageSelectorModal
            open={ctrl.stageSelectorOpen}
            currentStageId={ctrl.stageId}
            maxUnlockedIndex={ctrl.maxUnlockedIndex}
            onSelectStage={(id) => ctrl.handleSelectStage(id, true)}
            onClose={() => ctrl.setStageSelectorOpen(false)}
          />
        </Suspense>
      )}

      {ctrl.campOpen && (
        <Suspense fallback={null}>
          <CampModal
            open={ctrl.campOpen}
            centelhas={ctrl.centelhas}
            unlockedForms={ctrl.unlockedForms}
            activeForms={ctrl.activeForms}
            ownedUnits={ctrl.ownedUnits}
            onUnlockForm={ctrl.handleUnlockForm}
            onSelectForm={ctrl.handleSelectForm}
            onClose={() => ctrl.setCampOpen(false)}
          />
        </Suspense>
      )}

      {ctrl.pendingCaptureChoice && (
        <Suspense fallback={null}>
          <CaptureChoiceModal
            choice={ctrl.pendingCaptureChoice}
            ownedUnits={ctrl.ownedUnits}
            teamUnitIds={ctrl.teamUnitIds}
            specialTeamUnitIds={ctrl.specialTeamUnitIds}
            placedTowers={ctrl.placedTowers}
            onChooseRecruit={() => ctrl.handleResolveCaptureChoice('recruit')}
            onChooseStrengthen={(targetInstanceId) =>
              ctrl.handleResolveCaptureChoice('strengthen', targetInstanceId)
            }
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;
