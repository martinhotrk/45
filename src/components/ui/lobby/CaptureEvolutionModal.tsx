import React, { useEffect, useMemo } from 'react';
import { ArrowUpRight, Map, Users, X } from 'lucide-react';
import {
  PROMOTE_TIER2_COST,
  PROMOTE_TIER3_COST,
} from '../../../game/constants';
import { CreatureImage } from '../../../game/creatureArt';
import { getCharacterDef } from '../../../game/rules';
import { computeCaptureOverview } from '../../../game/rules/lobbyRules';
import type { OwnedUnit } from '../../../types/game';
import {
  FieldCaptureSealIcon,
  FieldCoinIcon,
  FieldPromoteIcon,
  FieldStarIcon,
} from '../icons/FieldNotebookIcons';

interface CaptureEvolutionModalProps {
  open: boolean;
  gold: number;
  captureCharges: number;
  ownedUnits: OwnedUnit[];
  onPromoteUnit: (instanceId: string) => void;
  onOpenRoster: () => void;
  onOpenStageSelector: () => void;
  onClose: () => void;
}

export const CaptureEvolutionModal: React.FC<CaptureEvolutionModalProps> = ({
  open,
  gold,
  captureCharges,
  ownedUnits,
  onPromoteUnit,
  onOpenRoster,
  onOpenStageSelector,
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

  const overview = useMemo(
    () => computeCaptureOverview(ownedUnits, captureCharges),
    [ownedUnits, captureCharges],
  );

  const promotableUnits = useMemo(() => {
    return [...ownedUnits].sort(
      (a, b) => a.starLevel - b.starLevel || b.xp - a.xp,
    );
  }, [ownedUnits]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center btd-safe-modal bg-[#1A1830]/85 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Captura e Evoluções por Estrelas"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[90dvh] flex flex-col bg-[#F6F4EF] text-[#30204E] rounded-2xl sm:rounded-3xl border-2 border-[#30204E] shadow-[5px_7px_0_#30204E] overflow-hidden">
        <header className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-b-2 border-[#E5E0D5] bg-[#F3E9D2]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#5B3A92] text-[#E8A317] border-2 border-[#30204E] shrink-0">
              <FieldCaptureSealIcon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <span className="font-mono-num text-[11px] uppercase tracking-wider text-[#5E5370] block">
                CAPTURA CONTEXTUAL & PROMOÇÃO 1★ A 3★
              </span>
              <h2 className="font-display font-bold text-lg sm:text-xl text-[#30204E] leading-tight">
                Captura & Evoluções
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de captura e evoluções"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] border-2 border-[#30204E] shadow-[2px_2px_0_#30204E] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-6 space-y-5">
          {/* Live counters clearly separating Capture Charges vs Captured Units */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] px-3.5 py-2.5 flex items-center justify-between">
              <div>
                <span className="font-mono-num text-[10px] uppercase text-[#5E5370] block">
                  Cargas disponíveis
                </span>
                <span className="font-display font-bold text-base text-[#30204E]">
                  Captura em campo
                </span>
              </div>
              <span className="font-mono-num text-xl font-bold text-[#5B3A92]">
                {overview.captureCharges}
              </span>
            </div>

            <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] px-3.5 py-2.5 flex items-center justify-between">
              <div>
                <span className="font-mono-num text-[10px] uppercase text-[#5E5370] block">
                  Variantes capturadas
                </span>
                <span className="font-display font-bold text-base text-[#30204E]">
                  {overview.capturedSpeciesCount}/{overview.totalCapturableSpecies} espécies
                </span>
              </div>
              <span className="font-mono-num text-xl font-bold text-[#30204E]">
                {overview.capturedUnitsCount}
              </span>
            </div>

            <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] px-3.5 py-2.5 flex items-center justify-between">
              <div>
                <span className="font-mono-num text-[10px] uppercase text-[#5E5370] block">
                  Ouro disponível
                </span>
                <span className="font-display font-bold text-base text-[#30204E]">
                  Para promoções
                </span>
              </div>
              <span className="font-mono-num text-xl font-bold text-[#9E6B09] inline-flex items-center gap-1">
                <FieldCoinIcon className="w-4 h-4 text-[#E8A317]" />
                {gold}
              </span>
            </div>
          </div>

          {/* Capturable species section */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base text-[#30204E]">
                Variantes Capturáveis em Batalha
              </h3>
              <span className="font-mono-num text-[11px] px-2.5 py-1 rounded-full bg-[#30204E] text-[#F3E9D2]">
                ATÉ {overview.hpThresholdPercent}% HP • BORDÃO IMUNE • MÁX.{' '}
                {overview.maxCopiesPerSpecies}/ESPÉCIE
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#5E5370] bg-[#FFFFFF] rounded-xl border border-[#E5E0D5] px-3.5 py-2">
              Enfraqueça inimigos elegíveis até{' '}
              <strong className="text-[#30204E]">{overview.hpThresholdPercent}% de vida</strong>{' '}
              durante uma fase e toque no selo para gastar 1 carga de captura. Escolha entre recrutar uma nova cópia ou fortalecer um aliado (+25 XP e +15 Ouro).
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {overview.capturables.map(({ def, copiesOwned, maxCopies, highestStar }) => (
                <article
                  key={def.id}
                  className="rounded-2xl border-2 border-[#30204E] bg-[#FFFFFF] p-3 flex items-center gap-3 shadow-[2px_3px_0_#30204E]"
                >
                  <CreatureImage
                    characterId={def.id}
                    name={def.name}
                    size={52}
                    className="rounded-xl border border-[#E5E0D5] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display font-bold text-sm text-[#30204E] truncate">
                        {def.name}
                      </span>
                      {highestStar > 0 && (
                        <span className="font-mono-num text-[11px] font-bold text-[#9E6B09] inline-flex items-center gap-0.5 shrink-0">
                          {highestStar}
                          <FieldStarIcon className="w-3 h-3 text-[#E8A317]" />
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[#5E5370] block truncate">
                      {def.faction} • {def.unitClass}
                    </span>
                    <span className="font-mono-num text-[11px] font-semibold text-[#5B3A92] mt-1 block">
                      {copiesOwned}/{maxCopies} na coleção
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Real Star Promotion Section */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base text-[#30204E]">
                Evoluções por Estrela (Ouro & XP)
              </h3>
              <span className="font-mono-num text-[11px] text-[#5E5370]">
                2★ = {PROMOTE_TIER2_COST} Ouro • 3★ = {PROMOTE_TIER3_COST} Ouro
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {promotableUnits.map((unit) => {
                const def = getCharacterDef(unit.characterId);
                const isMaxStar = unit.starLevel >= 3;
                const cost =
                  unit.starLevel === 1
                    ? PROMOTE_TIER2_COST
                    : unit.starLevel === 2
                      ? PROMOTE_TIER3_COST
                      : 0;
                const canAfford = !isMaxStar && gold >= cost;

                return (
                  <div
                    key={unit.instanceId}
                    className="rounded-xl border border-[#D8D0C2] bg-[#FFFFFF] px-3 py-2.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CreatureImage
                        characterId={def.id}
                        name={def.name}
                        size={40}
                        className="rounded-lg shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display font-bold text-sm text-[#30204E] truncate">
                            {def.name}
                          </span>
                          <span className="font-mono-num text-xs font-bold text-[#9E6B09] inline-flex items-center">
                            {unit.starLevel}★
                          </span>
                        </div>
                        <span className="font-mono-num text-[11px] text-[#5E5370] block">
                          {isMaxStar
                            ? 'Nível máximo atingido'
                            : `XP ${unit.xp}/${unit.xpToNext}`}
                        </span>
                      </div>
                    </div>

                    {isMaxStar ? (
                      <span className="font-mono-num text-[11px] px-2.5 py-1 rounded-lg bg-[#F3E9D2] text-[#30204E] border border-[#30204E] font-semibold shrink-0">
                        3★ MÁX
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onPromoteUnit(unit.instanceId)}
                        className={`min-h-[44px] px-3 py-1.5 rounded-xl border-2 font-display font-bold text-xs inline-flex items-center gap-1 shrink-0 transition-colors ${
                          canAfford
                            ? 'bg-[#E8A317] hover:bg-[#D99612] text-[#30204E] border-[#30204E] cursor-pointer shadow-[2px_2px_0_#30204E]'
                            : 'bg-[#EFECE4] text-[#8E869E] border-[#D8D0C2] cursor-not-allowed'
                        }`}
                      >
                        <FieldPromoteIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {unit.starLevel + 1}★ ({cost} Ouro)
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 border-t-2 border-[#E5E0D5] bg-[#FFFFFF]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenRoster();
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] border-2 border-[#30204E] font-display font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Users className="w-4 h-4 text-[#5B3A92]" />
            <span>Ver Elenco Completo</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenStageSelector();
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2] border-2 border-[#30204E] font-display font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer shadow-[2px_3px_0_#30204E]"
          >
            <Map className="w-4 h-4" />
            <span>Escolher Fase para Capturar</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </footer>
      </div>
    </div>
  );
};

export default CaptureEvolutionModal;
