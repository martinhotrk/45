import React, { useState } from 'react';
import {
  LocateFixed,
  Pause,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  FieldAlertIcon,
  FieldCaptureSealIcon,
  FieldCoinIcon,
  FieldContractIcon,
  FieldHeartIcon,
  FieldStudioModelIcon,
  FieldSynergyIcon,
} from '../icons/FieldNotebookIcons';
import { STAGES } from '../../../game/constants';
import { CreatureImage } from '../../../game/creatureArt';
import type {
  ActiveContract,
  ActiveSynergy,
  ContractOffer,
  EnemyKind,
  PactarioFieldStatus,
  StageId,
} from '../../../types/game';
import { ContractHudPanel } from './ContractHudPanel';

const ENEMY_PREVIEW_MAP: Record<
  EnemyKind,
  { characterId: string; name: string; color: string }
> = {
  scout: { characterId: 'tiquim-cap', name: 'Tiquim', color: '#a855f7' },
  wisp: { characterId: 'assovio-cap', name: 'Assovio', color: '#6366f1' },
  armored: { characterId: 'lajota-cap', name: 'Lajota', color: '#94a3b8' },
  boss: { characterId: 'bordao', name: 'Bordão', color: '#16a34a' },
  healer: { characterId: 'sussurio', name: 'Sussúrio', color: '#10b981' },
  splitter: { characterId: 'cascalho', name: 'Cascalho', color: '#b45309' },
  splitter_fragment: {
    characterId: 'cascalho-frag',
    name: 'Estilhaço',
    color: '#d97706',
  },
  berranteiro: {
    characterId: 'berranteiro',
    name: 'Berranteiro',
    color: '#6e52a3',
  },
  escudeco: {
    characterId: 'escudeco',
    name: 'Escudeco',
    color: '#64748b',
  },
  desatador: {
    characterId: 'desatador',
    name: 'Desatador',
    color: '#6b7d72',
  },
  quebra_selo: {
    characterId: 'quebra_selo',
    name: 'Quebra-selo',
    color: '#5e498a',
  },
  rastreiro: {
    characterId: 'rastreiro',
    name: 'Rastreiro',
    color: '#467354',
  },
};

interface TopStatusBarProps {
  stageId: StageId;
  waveIndex: number;
  waveActive: boolean;
  stageWavesLength: number;
  gold: number;
  lives: number;
  captureCharges: number;
  speedMultiplier: 1 | 2;
  muted: boolean;
  showStudio?: boolean;
  synergies: ActiveSynergy[];
  availableContractOffer?: ContractOffer | null;
  pactarioFieldStatus?: PactarioFieldStatus;
  activeContract?: ActiveContract | null;
  tacticalAlert?: string | null;
  onActivateContract?: (chosenBet: number) => void;
  onDismissContractResult?: () => void;
  onToggleSpeed: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenRoster: () => void;
  onOpenStudio: () => void;
  onResetCamera?: () => void;
}

export const TopStatusBar: React.FC<TopStatusBarProps> = ({
  stageId,
  waveIndex,
  waveActive,
  stageWavesLength,
  gold,
  lives,
  captureCharges,
  speedMultiplier,
  muted,
  showStudio = false,
  synergies,
  availableContractOffer = null,
  pactarioFieldStatus = 'not_equipped',
  activeContract,
  tacticalAlert,
  onActivateContract,
  onDismissContractResult,
  onToggleSpeed,
  onToggleMute,
  onPause,
  onOpenRoster,
  onOpenStudio,
  onResetCamera,
}) => {
  const [wavePopoverOpen, setWavePopoverOpen] = useState(false);
  const [contractPanelOpen, setContractPanelOpen] = useState(false);
  const [synergyPopoverOpen, setSynergyPopoverOpen] = useState(false);
  const [livesFlashing, setLivesFlashing] = useState(false);
  const [goldFlashing, setGoldFlashing] = useState(false);
  const [waveFlashing, setWaveFlashing] = useState(false);
  const prevLivesRef = React.useRef(lives);
  const prevGoldRef = React.useRef(gold);
  const prevWaveActiveRef = React.useRef(waveActive);

  const triggerHaptic = (ms = 15) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore
    }
  };

  React.useEffect(() => {
    if (lives < prevLivesRef.current) {
      setLivesFlashing(true);
      const t = setTimeout(() => setLivesFlashing(false), 400);
      return () => clearTimeout(t);
    }
    prevLivesRef.current = lives;
  }, [lives]);

  React.useEffect(() => {
    if (gold > prevGoldRef.current) {
      setGoldFlashing(true);
      const t = setTimeout(() => setGoldFlashing(false), 400);
      return () => clearTimeout(t);
    }
    prevGoldRef.current = gold;
  }, [gold]);

  React.useEffect(() => {
    if (waveActive !== prevWaveActiveRef.current) {
      setWaveFlashing(true);
      const t = setTimeout(() => setWaveFlashing(false), 400);
      return () => clearTimeout(t);
    }
    prevWaveActiveRef.current = waveActive;
  }, [waveActive]);

  const currentStage = STAGES[stageId];
  const currentWave =
    currentStage.waves[Math.min(waveIndex, currentStage.waves.length - 1)];
  const activeTierSynergies = synergies.filter((s) => s.tier > 0);
  const hasUnresolvedContract = Boolean(
    activeContract && !activeContract.resolved,
  );
  const showContractIndicator =
    !hasUnresolvedContract && pactarioFieldStatus !== 'not_equipped';

  return (
    <div className="relative flex flex-wrap sm:flex-nowrap items-start justify-between gap-1.5 sm:gap-2 w-full min-w-0">
      {/* Top-Left: Stitch HUD Resource Counters */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 min-w-0">
        <div
          className="bg-[#3E2B63]/95 border-2 border-[#5B3A92] shadow-[2px_3px_0_#201336] rounded-xl px-2.5 sm:px-3.5 min-h-[44px] flex items-center gap-2.5 sm:gap-3.5 text-[#F3E9D2]"
          aria-label="Recursos da partida"
        >
          <span className="hidden md:inline font-display font-bold text-xs sm:text-sm text-[#F3E9D2] pr-1 border-r border-[#5B3A92]">
            Bibitopia TD
          </span>

          <div className={`flex items-center gap-1 text-[#B9A5E8] transition-all ${livesFlashing ? 'btd-flash-rose rounded px-1' : ''}`} title="Vidas">
            <FieldHeartIcon className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" />
            <span className="font-mono-num text-xs sm:text-sm font-bold text-[#F3E9D2]">
              {lives} <span className="hidden sm:inline text-[10px] text-[#B9A5E8]">VIDAS</span>
            </span>
          </div>

          <div className={`flex items-center gap-1 text-[#E8A317] transition-all ${goldFlashing ? 'btd-flash-gold rounded px-1' : ''}`} title="Ouro">
            <FieldCoinIcon className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" />
            <span className="font-mono-num text-xs sm:text-sm font-bold text-[#F3E9D2]">
              {gold} <span className="hidden sm:inline text-[10px] text-[#E8A317]">OURO</span>
            </span>
          </div>

          <div className="flex items-center gap-1 text-[#B9A5E8]" title="Cargas de Captura">
            <FieldCaptureSealIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="font-mono-num text-xs sm:text-sm font-bold text-[#F3E9D2]">
              {captureCharges} <span className="hidden lg:inline text-[10px] text-[#B9A5E8]">CAPTURAS</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              setWavePopoverOpen((v) => !v);
              setContractPanelOpen(false);
              setSynergyPopoverOpen(false);
            }}
            aria-expanded={wavePopoverOpen}
            aria-label={`Onda ${Math.min(waveIndex + 1, stageWavesLength)} de ${stageWavesLength}. Toque para ver inimigos`}
            className={`flex items-center gap-1 text-[#B9A5E8] hover:text-[#F3E9D2] cursor-pointer min-h-[44px] px-2 pl-2 border-l border-[#5B3A92] transition-all ${
              waveFlashing ? 'btd-flash-gold' : ''
            }`}
            title="Ver inimigos da onda"
          >
            <span className="hidden sm:inline text-[11px] font-bold text-[#B9A5E8]">
              ONDA
            </span>
            <span className="font-mono-num text-xs sm:text-sm font-bold text-[#F3E9D2]">
              {Math.min(waveIndex + 1, stageWavesLength)}/{stageWavesLength}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              onToggleSpeed();
            }}
            aria-label={`Velocidade ${speedMultiplier}x`}
            title={`Velocidade ${speedMultiplier}x`}
            className={`min-h-[44px] px-2.5 rounded-lg border-l border-[#5B3A92] flex items-center gap-1 cursor-pointer transition-colors ${
              speedMultiplier === 2
                ? 'text-[#E8A317]'
                : 'text-[#F3E9D2] hover:text-[#E8A317]'
            }`}
          >
            <span className="font-mono-num text-xs sm:text-sm font-bold">{speedMultiplier}x</span>
          </button>
        </div>

        {activeTierSynergies.length > 0 && (
          <>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(15);
                setSynergyPopoverOpen((v) => !v);
                setWavePopoverOpen(false);
                setContractPanelOpen(false);
              }}
              aria-expanded={synergyPopoverOpen}
              aria-label={`Sinergias ativas (${activeTierSynergies.length}). Toque para ver detalhes`}
              className="sm:hidden bg-[#3E2B63]/95 border-2 border-[#5B3A92] shadow-[2px_3px_0_#201336] rounded-xl px-2.5 min-h-[44px] flex items-center gap-1.5 text-xs text-[#F3E9D2] font-bold cursor-pointer"
            >
              <FieldSynergyIcon className="w-3.5 h-3.5 text-[#E8A317] shrink-0" />
              <span className="font-mono-num">{activeTierSynergies.length}</span>
            </button>
            <div
              className="hidden sm:flex bg-[#3E2B63]/95 border-2 border-[#5B3A92] shadow-[2px_3px_0_#201336] rounded-xl px-2.5 min-h-[44px] items-center gap-1.5 text-xs text-[#B9A5E8] font-bold"
              title={activeTierSynergies
                .map((s) => `${s.faction} (${s.bonusLabel})`)
                .join(' · ')}
            >
              <FieldSynergyIcon className="w-3.5 h-3.5 text-[#E8A317] shrink-0" />
              <span>
                {activeTierSynergies.map((s) => `${s.faction} ${s.bonusLabel}`).join(' · ')}
              </span>
            </div>
          </>
        )}

        {activeContract && !activeContract.resolved && (
          <div
            role="status"
            aria-label={
              activeContract.suspended
                ? `Contrato suspenso: ${activeContract.title}. Pactário indisponível.`
                : `Contrato ativo: ${activeContract.title}`
            }
            className={`shadow-[2px_3px_0_#201336] rounded-xl px-2.5 min-h-[44px] flex items-center gap-1.5 text-[11px] sm:text-xs border-2 ${
              activeContract.suspended
                ? 'bg-[#3F1F35]/95 border-rose-400 text-[#FFE4E6]'
                : 'bg-[#30204E]/95 border-[#E8A317] text-[#F3E9D2]'
            }`}
          >
            <FieldContractIcon
              className={`w-3.5 h-3.5 shrink-0 ${
                activeContract.suspended ? 'text-rose-300' : 'text-[#E8A317]'
              }`}
            />
            <span className="font-display font-bold whitespace-nowrap">
              {activeContract.title}
            </span>
            {activeContract.suspended ? (
              <span className="font-mono font-bold text-rose-300 whitespace-nowrap">
                Suspenso ·{' '}
                {activeContract.suspensionReason === 'incapacitated'
                  ? 'Pactário caído'
                  : 'Pactário indisponível'}
              </span>
            ) : (
              <>
                <span className="font-mono-num font-bold text-[#E8A317] whitespace-nowrap">
                  {activeContract.type === 'farol_sob_controle'
                    ? `${activeContract.waveLeaks}/${activeContract.targetMaxLeaks ?? 0} fugas`
                    : activeContract.type === 'equipe_de_pe'
                      ? `${activeContract.waveIncapacitations} quedas`
                      : `${activeContract.waveCaptures}/1 captura`}
                </span>
                <span className="hidden sm:inline font-mono-num text-[10.5px] text-[#B9A5E8] whitespace-nowrap">
                  (+{activeContract.bonusAmount} Ouro)
                </span>
              </>
            )}
          </div>
        )}

        {showContractIndicator && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              const next = !contractPanelOpen;
              setContractPanelOpen(next);
              if (next) onDismissContractResult?.();
              setWavePopoverOpen(false);
              setSynergyPopoverOpen(false);
            }}
            aria-expanded={contractPanelOpen}
            aria-label={
              pactarioFieldStatus === 'active' && availableContractOffer
                ? `Contrato disponível: ${availableContractOffer.title}`
                : pactarioFieldStatus === 'incapacitated'
                  ? 'Pactário indisponível no momento'
                  : pactarioFieldStatus === 'not_placed'
                    ? 'Pactário fora de campo'
                    : 'Painel de contrato do Pactário'
            }
            className={`min-h-[44px] px-2.5 rounded-xl border-2 shadow-[2px_3px_0_#201336] flex items-center gap-1.5 text-[11px] sm:text-xs font-bold cursor-pointer transition-colors ${
              pactarioFieldStatus === 'active' && availableContractOffer
                ? 'bg-[#30204E]/95 hover:bg-[#5B3A92] border-[#E8A317] text-[#F3E9D2]'
                : pactarioFieldStatus === 'incapacitated'
                  ? 'bg-[#3F1F35]/95 hover:bg-[#4B1D36] border-rose-400 text-[#FFE4E6]'
                  : 'bg-[#3E2B63]/95 hover:bg-[#5B3A92]/70 border-[#5B3A92] text-[#B9A5E8]'
            }`}
          >
            <FieldContractIcon
              className={`w-3.5 h-3.5 shrink-0 ${
                pactarioFieldStatus === 'active' && availableContractOffer
                  ? 'text-[#E8A317]'
                  : pactarioFieldStatus === 'incapacitated'
                    ? 'text-rose-300'
                    : 'text-[#B9A5E8]'
              }`}
            />
            <span className="whitespace-nowrap">
              {pactarioFieldStatus === 'active' && availableContractOffer
                ? `Contrato · Onda ${availableContractOffer.waveNumber}`
                : pactarioFieldStatus === 'incapacitated'
                  ? 'Pactário indisponível'
                  : pactarioFieldStatus === 'not_placed'
                    ? 'Pactário fora'
                    : 'Contrato (10+ Ouro)'}
            </span>
          </button>
        )}

        {tacticalAlert && (
          <div
            role="status"
            className="bg-[#4B1D36]/95 border-2 border-rose-400 shadow-[2px_3px_0_#201336] rounded-xl px-2.5 min-h-[38px] sm:min-h-[44px] flex items-center gap-1.5 text-[11px] sm:text-xs text-[#F3E9D2] font-bold"
          >
            <FieldAlertIcon className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span className="whitespace-nowrap">{tacticalAlert}</span>
          </div>
        )}
      </div>

      {/* Top-Right: Action Icons */}
      <div className="pointer-events-auto flex items-center gap-1.5 shrink-0 ml-auto">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(15);
            onOpenRoster();
          }}
          aria-label="Abrir Elenco e Equipe"
          title="Elenco"
          className="bg-[#3E2B63]/95 border-2 border-[#5B3A92] shadow-[2px_3px_0_#201336] rounded-xl min-w-[44px] min-h-[44px] px-2.5 sm:px-3 hover:bg-[#5B3A92] text-[#F3E9D2] flex items-center justify-center gap-1.5 cursor-pointer text-xs font-bold transition-colors"
        >
          <Users className="w-4 h-4 text-[#B9A5E8] shrink-0" />
          <span className="hidden md:inline">Elenco</span>
        </button>

        {showStudio && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              onOpenStudio();
            }}
            aria-label="Abrir Estúdio 3D"
            title="Estúdio .GLB"
            className="bg-[#3E2B63]/95 border-2 border-[#5B3A92] shadow-[2px_3px_0_#201336] rounded-xl min-w-[44px] min-h-[44px] px-2.5 sm:px-3 hover:bg-[#5B3A92] text-[#F3E9D2] flex items-center justify-center gap-1.5 cursor-pointer text-xs font-bold transition-colors"
          >
            <FieldStudioModelIcon className="w-4 h-4 text-[#E8A317] shrink-0" />
            <span className="hidden md:inline">Estúdio</span>
          </button>
        )}

        {onResetCamera && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(15);
                onResetCamera();
              }}
              aria-label="Centralizar câmera (R)"
              title="Centralizar câmera (R ou Home)"
              className="flex bg-[#3E2B63]/95 border-2 border-[#5B3A92] shadow-[2px_3px_0_#201336] rounded-xl min-w-[44px] min-h-[44px] items-center justify-center cursor-pointer text-[#B9A5E8] hover:text-[#F3E9D2] hover:bg-[#5B3A92] transition-colors"
            >
              <LocateFixed className="w-4 h-4" />
            </button>
        )}

        <button
          type="button"
          onClick={() => {
            triggerHaptic(15);
            onToggleMute();
          }}
          aria-label={muted ? 'Ativar som' : 'Silenciar som'}
          title={muted ? 'Ativar som' : 'Silenciar som'}
          className={`flex bg-[#3E2B63]/95 border-2 border-[#5B3A92] shadow-[2px_3px_0_#201336] rounded-xl min-w-[44px] min-h-[44px] items-center justify-center cursor-pointer transition-colors ${
            muted ? 'text-rose-400' : 'text-[#F3E9D2] hover:bg-[#5B3A92]'
          }`}
        >
          {muted ? (
            <VolumeX className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(15);
            onPause();
          }}
          aria-label="Pausar e opções"
          title="Pausar"
          className="bg-[#3E2B63]/95 border-2 border-[#5B3A92] shadow-[2px_3px_0_#201336] rounded-xl min-w-[44px] min-h-[44px] hover:bg-[#5B3A92] text-[#F3E9D2] flex items-center justify-center cursor-pointer transition-colors"
        >
          <Pause className="w-4 h-4 text-[#F3E9D2]" />
        </button>
      </div>

      {/* On-Demand Wave Preview Popover (hidden by default to keep screen clean) */}
      {wavePopoverOpen && currentWave && (
        <div
          className="pointer-events-auto absolute top-full mt-1.5 left-0 z-30 btd-panel p-3 min-w-[210px] max-w-[90vw] space-y-2"
          role="dialog"
          aria-label="Detalhes da onda atual"
        >
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="font-display text-amber-300">
              {waveActive ? 'Onda Ativa' : 'Próxima Onda'}: {currentWave.title}
            </span>
            <span className="text-[#D9CCB0] font-mono-num">
              #{String(currentStage.mapIndex).padStart(2, '0')}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {currentWave.groups.map((grp) => {
              const info = ENEMY_PREVIEW_MAP[grp.kind];
              return (
                <div key={grp.kind} className="flex items-center gap-1.5">
                  <CreatureImage
                    characterId={info.characterId}
                    name={info.name}
                    tipo="icone"
                    size={26}
                    fallbackColor={info.color}
                  />
                  <span className="font-mono-num text-xs text-[#FBF6E9]">
                    ×{grp.count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Active Synergies Popover */}
      {synergyPopoverOpen && activeTierSynergies.length > 0 && (
        <div
          className="pointer-events-auto sm:hidden absolute top-full mt-1.5 left-0 z-30 btd-panel p-3 min-w-[210px] max-w-[90vw] space-y-1.5"
          role="dialog"
          aria-label="Sinergias ativas da equipe"
        >
          <div className="flex items-center gap-1.5 text-xs font-display text-[#E8A317] font-bold">
            <FieldSynergyIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Sinergias Ativas</span>
          </div>
          <ul className="space-y-1 text-xs text-[#F3E9D2]">
            {activeTierSynergies.map((s) => (
              <li key={s.faction} className="flex items-center justify-between gap-2">
                <span className="font-bold">{s.faction}</span>
                <span className="font-mono-num text-[#B9A5E8]">{s.bonusLabel}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Discreet Non-Blocking Contract Panel */}
      {contractPanelOpen && !hasUnresolvedContract && (
        <div className="absolute top-full mt-1.5 left-0 z-40">
          <ContractHudPanel
            offer={availableContractOffer}
            fieldStatus={pactarioFieldStatus}
            currentGold={gold}
            onActivate={(bet) => {
              onActivateContract?.(bet);
              setContractPanelOpen(false);
            }}
            onClose={() => setContractPanelOpen(false)}
          />
        </div>
      )}
    </div>
  );
};
