import React, { useEffect, useState } from 'react';
import { Check, Landmark, Shield, X } from 'lucide-react';
import {
  FieldCaptureSealIcon,
  FieldCoinIcon,
  FieldContractIcon,
} from '../icons/FieldNotebookIcons';
import { computeContractBonus } from '../../../game/data/pactarioConfig';
import { CreatureImage } from '../../../game/creatureArt';
import type { ContractOffer, PactarioFieldStatus } from '../../../types/game';

interface ContractHudPanelProps {
  offer: ContractOffer | null;
  fieldStatus: PactarioFieldStatus;
  currentGold: number;
  onActivate: (chosenBet: number) => void;
  onClose: () => void;
}

export const ContractHudPanel: React.FC<ContractHudPanelProps> = ({
  offer,
  fieldStatus,
  currentGold,
  onActivate,
  onClose,
}) => {
  const [chosenBet, setChosenBet] = useState<number>(offer?.selectedBet ?? 10);

  useEffect(() => {
    if (offer) {
      setChosenBet(offer.selectedBet);
    }
  }, [offer]);

  const isPactarioReady = fieldStatus === 'active';
  const bonus = offer ? computeContractBonus(chosenBet) : 0;
  const totalPayout = offer ? chosenBet + bonus : 0;
  const canAfford = Boolean(
    isPactarioReady &&
      offer &&
      offer.availableBets.includes(chosenBet) &&
      currentGold >= chosenBet,
  );

  return (
    <div
      role="region"
      aria-label="Painel de contrato do Pactário"
      className="pointer-events-auto w-[min(92vw,316px)] rounded-2xl border-2 border-[#30204E] shadow-[4px_6px_0_#201336] bg-[#F3E9D2] text-[#30204E] p-3 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="shrink-0 w-9 h-9 rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] flex items-center justify-center overflow-hidden">
            <CreatureImage
              characterId="pactario"
              name="Pactário"
              tipo="icone"
              size={32}
              fallbackColor="#30204E"
            />
          </div>
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#5B3A92]">
              <FieldContractIcon className="w-3 h-3 shrink-0" />
              <span>
                {offer ? `Contrato · Onda ${offer.waveNumber}` : 'Pactário'}
              </span>
            </div>
            <h3 className="font-display text-sm font-extrabold text-[#30204E] leading-tight truncate">
              {offer ? offer.title : 'Contrato Indisponível'}
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar painel de contrato"
          className="w-11 h-11 -m-1 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] border-2 border-[#30204E] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {!isPactarioReady ? (
        <div className="rounded-xl bg-[#FFF1F2] border-2 border-[#9F1239] px-3 py-2 text-xs font-sans text-[#9F1239] leading-snug">
          {fieldStatus === 'incapacitated'
            ? 'Pactário está incapacitado. Contratos reativam automaticamente quando ele voltar ao campo.'
            : 'Pactário precisa estar posicionado e ativo no mapa para firmar contratos.'}
        </div>
      ) : !offer ? (
        <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E]/40 px-3 py-2 text-xs font-sans text-[#5E5370] leading-snug">
          Nenhum contrato disponível no momento (ouro mínimo: 10₽).
        </div>
      ) : (
        <>
          <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] px-2.5 py-2 text-xs font-sans font-semibold text-[#30204E] leading-snug flex items-center gap-2">
            <span
              className="shrink-0 w-7 h-7 rounded-lg bg-[#F3E9D2] border border-[#30204E]/40 flex items-center justify-center text-[#5B3A92]"
              aria-hidden="true"
            >
              {offer.type === 'farol_sob_controle' ? (
                <Landmark className="w-4 h-4 text-[#B45309]" />
              ) : offer.type === 'equipe_de_pe' ? (
                <Shield className="w-4 h-4 text-[#5B3A92]" />
              ) : (
                <FieldCaptureSealIcon className="w-4 h-4 text-[#0F766E]" />
              )}
            </span>
            <span>{offer.conditionDescription}</span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="font-bold uppercase tracking-wider text-[#5E5370]">
                Aposta
              </span>
              <span className="font-mono-num font-bold text-[#065F46]">
                Prêmio {totalPayout}₽ (+{bonus}₽)
              </span>
            </div>

            <div
              className="grid grid-cols-3 gap-1.5"
              role="radiogroup"
              aria-label="Opções de aposta do contrato"
            >
              {offer.availableBets.map((bet) => {
                const selected = bet === chosenBet;
                return (
                  <button
                    key={bet}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-bet={bet}
                    onClick={() => setChosenBet(bet)}
                    className={`min-h-[44px] px-2 rounded-xl font-mono-num font-bold text-xs border-2 transition-all cursor-pointer flex items-center justify-center gap-1 ${
                      selected
                        ? 'bg-[#5B3A92] text-[#F3E9D2] border-[#30204E] shadow-[2px_2px_0_#30204E]'
                        : 'bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] border-[#30204E]/50'
                    }`}
                  >
                    <FieldCoinIcon className="w-3 h-3 text-[#E8A317] shrink-0" />
                    <span>{bet}₽</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={!canAfford}
            onClick={() => onActivate(chosenBet)}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[#5B3A92] hover:bg-[#30204E] disabled:opacity-50 text-[#F3E9D2] font-display font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer border-2 border-[#30204E] shadow-[2px_3px_0_#30204E] transition-colors"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>Ativar contrato ({chosenBet}₽)</span>
          </button>
        </>
      )}
    </div>
  );
};
