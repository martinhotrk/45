import React, { useEffect } from 'react';
import { FastForward, HelpCircle, PlayCircle, Volume2, VolumeX, X } from 'lucide-react';

interface SettingsModalProps {
  open: boolean;
  muted: boolean;
  mentorEnabled: boolean;
  speedMultiplier: 1 | 2;
  autoWave: boolean;
  isSoftwareGl: boolean;
  stageNumber: number;
  stageName: string;
  unlockedStagesCount: number;
  totalStages: number;
  ownedInstanceCount: number;
  onToggleMute: () => void;
  onToggleMentor: () => void;
  onToggleSpeed: () => void;
  onToggleAutoWave: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  muted,
  mentorEnabled,
  speedMultiplier,
  autoWave,
  isSoftwareGl,
  stageNumber,
  stageName,
  unlockedStagesCount,
  totalStages,
  ownedInstanceCount,
  onToggleMute,
  onToggleMentor,
  onToggleSpeed,
  onToggleAutoWave,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const formattedStage = String(stageNumber).padStart(2, '0');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#1A1830]/85 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Configurações do Caderno de Campo"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90dvh] flex flex-col bg-[#F6F4EF] text-[#30204E] rounded-2xl sm:rounded-3xl border-2 border-[#30204E] shadow-[5px_7px_0_#30204E] overflow-hidden">
        <header className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-b-2 border-[#E5E0D5] bg-[#F3E9D2]">
          <div>
            <span className="font-mono-num text-[11px] uppercase tracking-wider text-[#5E5370] block">
              PREFERÊNCIAS DE CAMPANHA
            </span>
            <h2 className="font-display font-bold text-lg sm:text-xl text-[#30204E]">
              Configurações
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] border-2 border-[#30204E] shadow-[2px_2px_0_#30204E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-6 space-y-3">
          {/* Audio Toggle */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={!muted}
            className="w-full min-h-[54px] px-4 py-3 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] border-2 border-[#30204E] flex items-center justify-between gap-3 cursor-pointer shadow-[2px_3px_0_#30204E]"
          >
            <span className="flex items-center gap-3 text-left">
              {muted ? (
                <VolumeX className="w-5 h-5 text-[#7A728A] shrink-0" />
              ) : (
                <Volume2 className="w-5 h-5 text-[#5B3A92] shrink-0" />
              )}
              <span>
                <span className="font-display font-bold text-sm text-[#30204E] block">
                  Efeitos Sonoros (Web Audio)
                </span>
                <span className="text-xs text-[#5E5370] block">
                  Sons procedurais de interface e combate
                </span>
              </span>
            </span>
            <span
              className={`font-mono-num text-xs px-2.5 py-1 rounded-full border font-semibold shrink-0 ${
                muted
                  ? 'bg-[#EFECE4] text-[#5E5370] border-[#D8D0C2]'
                  : 'bg-[#5B3A92] text-[#F3E9D2] border-[#30204E]'
              }`}
            >
              {muted ? 'MUDO' : 'ATIVO'}
            </span>
          </button>

          {/* Mentor Toggle */}
          <button
            type="button"
            onClick={onToggleMentor}
            aria-pressed={mentorEnabled}
            className="w-full min-h-[54px] px-4 py-3 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] border-2 border-[#30204E] flex items-center justify-between gap-3 cursor-pointer shadow-[2px_3px_0_#30204E]"
          >
            <span className="flex items-center gap-3 text-left">
              <HelpCircle className="w-5 h-5 text-[#5B3A92] shrink-0" />
              <span>
                <span className="font-display font-bold text-sm text-[#30204E] block">
                  Dicas do Mentor em Campo
                </span>
                <span className="text-xs text-[#5E5370] block">
                  Anotações táticas sobre rotas e captura
                </span>
              </span>
            </span>
            <span
              className={`font-mono-num text-xs px-2.5 py-1 rounded-full border font-semibold shrink-0 ${
                mentorEnabled
                  ? 'bg-[#5B3A92] text-[#F3E9D2] border-[#30204E]'
                  : 'bg-[#EFECE4] text-[#5E5370] border-[#D8D0C2]'
              }`}
            >
              {mentorEnabled ? 'LIGADO' : 'DESLIGADO'}
            </span>
          </button>

          {/* Battle Speed Toggle */}
          <button
            type="button"
            onClick={onToggleSpeed}
            aria-pressed={speedMultiplier === 2}
            className="w-full min-h-[54px] px-4 py-3 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] border-2 border-[#30204E] flex items-center justify-between gap-3 cursor-pointer shadow-[2px_3px_0_#30204E]"
          >
            <span className="flex items-center gap-3 text-left">
              <FastForward className="w-5 h-5 text-[#5B3A92] shrink-0" />
              <span>
                <span className="font-display font-bold text-sm text-[#30204E] block">
                  Velocidade de Batalha
                </span>
                <span className="text-xs text-[#5E5370] block">
                  Ritmo inicial das ondas no tabuleiro 3D
                </span>
              </span>
            </span>
            <span className="font-mono-num text-xs px-3 py-1 rounded-full bg-[#F3E9D2] text-[#30204E] border border-[#30204E] font-bold shrink-0">
              {speedMultiplier}x
            </span>
          </button>

          {/* Auto Wave Toggle */}
          <button
            type="button"
            onClick={onToggleAutoWave}
            aria-pressed={autoWave}
            className="w-full min-h-[54px] px-4 py-3 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] border-2 border-[#30204E] flex items-center justify-between gap-3 cursor-pointer shadow-[2px_3px_0_#30204E]"
          >
            <span className="flex items-center gap-3 text-left">
              <PlayCircle className="w-5 h-5 text-[#5B3A92] shrink-0" />
              <span>
                <span className="font-display font-bold text-sm text-[#30204E] block">
                  Próxima Onda Automática
                </span>
                <span className="text-xs text-[#5E5370] block">
                  Inicia a onda seguinte ao limpar a trilha
                </span>
              </span>
            </span>
            <span
              className={`font-mono-num text-xs px-2.5 py-1 rounded-full border font-semibold shrink-0 ${
                autoWave
                  ? 'bg-[#5B3A92] text-[#F3E9D2] border-[#30204E]'
                  : 'bg-[#EFECE4] text-[#5E5370] border-[#D8D0C2]'
              }`}
            >
              {autoWave ? 'ATIVO' : 'MANUAL'}
            </span>
          </button>

          {/* Local Save Info */}
          <div className="rounded-xl border border-[#D8D0C2] bg-[#FFFFFF] p-3.5 space-y-1 text-xs text-[#5E5370]">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#30204E]">Progresso salvo localmente</span>
              <span className="font-mono-num text-[#5B3A92]">
                {unlockedStagesCount}/{totalStages} fases
              </span>
            </div>
            <p>
              Fase selecionada: <strong className="text-[#30204E]">Fase {formattedStage} — {stageName}</strong> ·{' '}
              {ownedInstanceCount} unidades na coleção.
            </p>
            <p className="font-mono-num text-[11px] opacity-80">
              Perfil gráfico: {isSoftwareGl ? 'Modo compatível (sob demanda)' : 'Aceleração 3D ativa'}
            </p>
          </div>
        </div>

        <footer className="px-4 py-3 sm:px-6 border-t-2 border-[#E5E0D5] bg-[#FFFFFF] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2] border-2 border-[#30204E] font-display font-bold text-sm cursor-pointer shadow-[2px_3px_0_#30204E]"
          >
            Concluir
          </button>
        </footer>
      </div>
    </div>
  );
};

export default SettingsModal;
