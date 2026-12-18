import React from 'react';
import {
  ArrowRight,
  LocateFixed,
  MapPin,
  MessageSquare,
  MessageSquareOff,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  FieldCentelhaIcon,
  FieldDefeatSealIcon,
  FieldStarIcon,
  FieldVictorySealIcon,
} from './icons/FieldNotebookIcons';
import type {
  ContractResolutionResult,
  GameStatus,
  StageVictoryRewardBreakdown,
} from '../../types/game';

interface GameModalsProps {
  status: GameStatus;
  stageName: string;
  stageNumber: number;
  hasNextStage: boolean;
  waveReached: number;
  totalWaves: number;
  gold: number;
  lives: number;
  leakedCount: number;
  capturedCount: number;
  lastContractResult?: ContractResolutionResult | null;
  victoryReward?: StageVictoryRewardBreakdown | null;
  centelhasBalance?: number;
  muted: boolean;
  mentorEnabled: boolean;
  onToggleMute: () => void;
  onToggleMentor: () => void;
  onResetCamera: () => void;
  onResume: () => void;
  onRestart: () => void;
  onNextStage: () => void;
  onOpenStageSelector: () => void;
  onOpenCamp?: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  status,
  stageName,
  stageNumber,
  hasNextStage,
  waveReached,
  totalWaves,
  gold,
  lives,
  leakedCount,
  capturedCount,
  lastContractResult,
  victoryReward,
  centelhasBalance,
  muted,
  mentorEnabled,
  onToggleMute,
  onToggleMentor,
  onResetCamera,
  onResume,
  onRestart,
  onNextStage,
  onOpenStageSelector,
  onOpenCamp,
}) => {
  if (status !== 'paused' && status !== 'victory' && status !== 'gameover') {
    return null;
  }

  const stageLabel = `Fase #${String(stageNumber).padStart(2, '0')} · ${stageName}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center pt-[max(1rem,env(safe-area-inset-top,0px))] pb-[max(1rem,env(safe-area-inset-bottom,0px))] pl-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))] bg-[#1A1830]/82 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto p-5 sm:p-7 text-center space-y-4 rounded-3xl border-[2.5px] border-[#30204E] shadow-[6px_8px_0_#30204E] bg-[#F3E9D2] text-[#30204E] relative">
        {status === 'paused' && (
          <>
            <div className="space-y-1">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5E5370]">
                BIBITOPIA TD · {stageLabel}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#30204E]">
                Partida Pausada
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Ativar som' : 'Silenciar som'}
                className="min-h-[44px] px-2 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] border-2 border-[#30204E] text-[#30204E] text-xs font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 text-[#C81E4A]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#5B3A92]" />
                )}
                <span>{muted ? 'Mudo' : 'Som'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetCamera();
                  onResume();
                }}
                aria-label="Centralizar câmera"
                className="min-h-[44px] px-2 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] border-2 border-[#30204E] text-[#30204E] text-xs font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer"
              >
                <LocateFixed className="w-4 h-4 text-[#5B3A92]" />
                <span>Câmera</span>
              </button>

              <button
                type="button"
                onClick={onToggleMentor}
                aria-label={mentorEnabled ? 'Desativar dicas' : 'Ativar dicas'}
                className="min-h-[44px] px-2 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] border-2 border-[#30204E] text-[#30204E] text-xs font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer"
              >
                {mentorEnabled ? (
                  <MessageSquare className="w-4 h-4 text-[#5B3A92]" />
                ) : (
                  <MessageSquareOff className="w-4 h-4 text-[#5E5370]" />
                )}
                <span>{mentorEnabled ? 'Dicas On' : 'Dicas Off'}</span>
              </button>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={onResume}
                className="w-full min-h-[48px] rounded-xl bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2] font-display font-bold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer border-2 border-[#30204E] shadow-[3px_4px_0_#30204E]"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Continuar</span>
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full min-h-[44px] rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer border-2 border-[#30204E]"
              >
                <RotateCcw className="w-4 h-4 text-[#5B3A92]" />
                <span>Reiniciar Mapa</span>
              </button>
              <button
                type="button"
                onClick={onOpenStageSelector}
                className="w-full min-h-[44px] rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer border-2 border-[#30204E]"
              >
                <MapPin className="w-4 h-4 text-[#5B3A92]" />
                <span>Trocar Fase</span>
              </button>
            </div>
          </>
        )}

        {status === 'victory' && (
          <>
            <div className="space-y-1">
              <div className="mx-auto w-9 h-9 rounded-full bg-[#E8A317]/20 border-2 border-[#30204E] flex items-center justify-center text-[#E8A317]">
                <FieldVictorySealIcon className="w-5 h-5" />
              </div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5E5370]">
                FAROL PROTEGIDO · {stageLabel}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#30204E]">
                Rota Protegida!
              </h2>
              <p className="font-sans text-xs sm:text-sm text-[#5E5370]">
                Você superou todas as {totalWaves} ondas e protegeu o Farol de Bibitopia.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] p-2.5">
                <div className="font-mono-num text-lg font-bold text-[#30204E]">
                  {lives}
                </div>
                <div className="font-mono text-[10px] uppercase text-[#5E5370]">
                  Vidas
                </div>
              </div>
              <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] p-2.5">
                <div className="font-mono-num text-lg font-bold text-[#C81E4A]">
                  {leakedCount}
                </div>
                <div className="font-mono text-[10px] uppercase text-[#5E5370]">
                  Invadiram a Base
                </div>
              </div>
              <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] p-2.5">
                <div className="font-mono-num text-lg font-bold text-[#E8A317]">
                  {gold}
                </div>
                <div className="font-mono text-[10px] uppercase text-[#5E5370]">
                  Ouro
                </div>
              </div>
              <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] p-2.5">
                <div className="font-mono-num text-lg font-bold text-[#5B3A92]">
                  {capturedCount}
                </div>
                <div className="font-mono text-[10px] uppercase text-[#5E5370]">
                  Capturas
                </div>
              </div>
            </div>

            {victoryReward && (
              <div
                data-testid="victory-centelhas-card"
                className="rounded-2xl bg-[#FFFFFF] border-2 border-[#30204E] p-3 text-left space-y-2 shadow-[2px_3px_0_#30204E]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="flex items-center gap-1"
                    aria-label={`${victoryReward.starsEarned} de 3 estrelas`}
                  >
                    {[1, 2, 3].map((starIdx) => (
                      <FieldStarIcon
                        key={starIdx}
                        className={`w-4 h-4 ${
                          starIdx <= victoryReward.starsEarned
                            ? 'text-[#E8A317]'
                            : 'text-[#D6CFC0]'
                        }`}
                      />
                    ))}
                    <span className="ml-1 font-mono text-[11px] font-bold text-[#30204E]">
                      {victoryReward.starsEarned}/3★
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1 font-mono-num text-sm font-extrabold text-[#9E6B09]">
                    <FieldCentelhaIcon className="w-4 h-4 text-[#E8A317] shrink-0" />
                    <span>+{victoryReward.totalCentelhasEarned} Centelhas</span>
                  </div>
                </div>

                {victoryReward.totalCentelhasEarned > 0 ? (
                  <ul className="space-y-0.5 text-[11px] font-sans text-[#5E5370]">
                    {victoryReward.firstClearBonus > 0 && (
                      <li className="flex items-center justify-between">
                        <span>1ª vitória da fase</span>
                        <span className="font-mono-num font-bold text-[#30204E]">
                          +{victoryReward.firstClearBonus}
                        </span>
                      </li>
                    )}
                    {victoryReward.newStarsBonus > 0 && (
                      <li className="flex items-center justify-between">
                        <span>
                          Estrelas novas ({victoryReward.newStarsCount}★)
                        </span>
                        <span className="font-mono-num font-bold text-[#30204E]">
                          +{victoryReward.newStarsBonus}
                        </span>
                      </li>
                    )}
                    {victoryReward.bossFirstWinBonus > 0 && (
                      <li className="flex items-center justify-between">
                        <span>1ª vitória contra chefe</span>
                        <span className="font-mono-num font-bold text-[#30204E]">
                          +{victoryReward.bossFirstWinBonus}
                        </span>
                      </li>
                    )}
                  </ul>
                ) : (
                  <p className="text-[11px] font-sans text-[#5E5370]">
                    Recompensas desta fase já foram resgatadas ao máximo (replay sem ganho extra).
                  </p>
                )}

                <div className="pt-1 border-t border-[#E5E0D5] flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[#5E5370]">Saldo atual</span>
                  <span className="font-bold text-[#30204E]">
                    {centelhasBalance ?? victoryReward.nextBalance} Centelhas
                  </span>
                </div>
              </div>
            )}

            {lastContractResult && (
              <div
                className={`rounded-xl border-2 px-3 py-2 text-left text-xs ${
                  lastContractResult.success
                    ? 'bg-[#ECFDF5] border-[#065F46] text-[#065F46]'
                    : 'bg-[#FFF1F2] border-[#9F1239] text-[#9F1239]'
                }`}
              >
                <div className="font-display font-bold">
                  Contrato: {lastContractResult.contract.title}
                </div>
                <div className="font-sans text-[11px]">
                  {lastContractResult.summaryText}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2.5 pt-1">
              {hasNextStage && (
                <button
                  type="button"
                  onClick={onNextStage}
                  className="w-full min-h-[48px] rounded-xl bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2] font-display font-bold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer border-2 border-[#30204E] shadow-[3px_4px_0_#30204E]"
                >
                  <span>Próxima Fase</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              {onOpenCamp && (
                <button
                  type="button"
                  onClick={onOpenCamp}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] font-display font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer border-2 border-[#30204E]"
                >
                  <FieldCentelhaIcon className="w-4 h-4 text-[#E8A317] shrink-0" />
                  <span>Ir ao Acampamento</span>
                </button>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  data-start="true"
                  onClick={onRestart}
                  className={`w-full min-h-[44px] px-3 rounded-xl font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer border-2 border-[#30204E] ${
                    hasNextStage
                      ? 'bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E]'
                      : 'bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2] shadow-[3px_4px_0_#30204E]'
                  }`}
                >
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span>Jogar Novamente</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenStageSelector}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer border-2 border-[#30204E]"
                >
                  <MapPin className="w-4 h-4 text-[#5B3A92] shrink-0" />
                  <span>Escolher Outra Fase</span>
                </button>
              </div>
            </div>
          </>
        )}

        {status === 'gameover' && (
          <>
            <div className="space-y-1">
              <div className="mx-auto w-9 h-9 rounded-xl bg-[#C81E4A]/15 border-2 border-[#30204E] flex items-center justify-center text-[#C81E4A]">
                <FieldDefeatSealIcon className="w-5 h-5" />
              </div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5E5370]">
                FIM DA PARTIDA · {stageLabel}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#30204E]">
                Defesa Rompida
              </h2>
              <p className="font-sans text-xs sm:text-sm text-[#5E5370]">
                O Farol perdeu todas as vidas na onda {waveReached} de {totalWaves}.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] p-2.5">
                <div className="font-mono-num text-lg font-bold text-[#30204E]">
                  {waveReached}/{totalWaves}
                </div>
                <div className="font-mono text-[10px] uppercase text-[#5E5370]">
                  Onda Alcançada
                </div>
              </div>
              <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] p-2.5">
                <div className="font-mono-num text-lg font-bold text-[#C81E4A]">
                  {leakedCount}
                </div>
                <div className="font-mono text-[10px] uppercase text-[#5E5370]">
                  Invadiram a Base
                </div>
              </div>
              <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] p-2.5">
                <div className="font-mono-num text-lg font-bold text-[#5B3A92]">
                  {capturedCount}
                </div>
                <div className="font-mono text-[10px] uppercase text-[#5E5370]">
                  Capturados
                </div>
              </div>
            </div>

            {lastContractResult && (
              <div
                className={`rounded-xl border-2 px-3 py-2 text-left text-xs ${
                  lastContractResult.success
                    ? 'bg-[#ECFDF5] border-[#065F46] text-[#065F46]'
                    : 'bg-[#FFF1F2] border-[#9F1239] text-[#9F1239]'
                }`}
              >
                <div className="font-display font-bold">
                  Contrato: {lastContractResult.contract.title}
                </div>
                <div className="font-sans text-[11px]">
                  {lastContractResult.summaryText}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="w-full min-h-[48px] rounded-xl bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2] font-display font-bold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer border-2 border-[#30204E] shadow-[3px_4px_0_#30204E]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Tentar Novamente</span>
              </button>
              <button
                type="button"
                onClick={onOpenStageSelector}
                className="w-full min-h-[44px] rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer border-2 border-[#30204E]"
              >
                <MapPin className="w-4 h-4 text-[#5B3A92]" />
                <span>Trocar Fase</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

