import React, { useEffect, useMemo } from 'react';
import { Users, X } from 'lucide-react';
import { CreatureImage } from '../../../game/creatureArt';
import { computeTeamSynergyPreview } from '../../../game/rules/lobbyRules';
import type { OwnedUnit } from '../../../types/game';
import { FieldSynergyIcon } from '../icons/FieldNotebookIcons';

interface SynergiesModalProps {
  open: boolean;
  ownedUnits: OwnedUnit[];
  teamUnitIds: string[];
  specialTeamUnitIds: string[];
  onOpenRoster: () => void;
  onClose: () => void;
}

export const SynergiesModal: React.FC<SynergiesModalProps> = ({
  open,
  ownedUnits,
  teamUnitIds,
  specialTeamUnitIds,
  onOpenRoster,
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

  const routes = useMemo(
    () =>
      computeTeamSynergyPreview(ownedUnits, teamUnitIds, specialTeamUnitIds),
    [ownedUnits, teamUnitIds, specialTeamUnitIds],
  );

  if (!open) return null;

  const activeRoutesCount = routes.filter((r) => r.activeSynergy.tier > 0).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center btd-safe-modal bg-[#1A1830]/85 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Rotas de Sinergias"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[90dvh] flex flex-col bg-[#F6F4EF] text-[#30204E] rounded-2xl sm:rounded-3xl border-2 border-[#30204E] shadow-[5px_7px_0_#30204E] overflow-hidden">
        <header className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-b-2 border-[#E5E0D5] bg-[#F3E9D2]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#5B3A92] text-[#F3E9D2] border-2 border-[#30204E] shrink-0">
              <FieldSynergyIcon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <span className="font-mono-num text-[11px] uppercase tracking-wider text-[#5E5370] block">
                SINERGIAS DE FACÇÃO • {activeRoutesCount}/4 ATIVAS NA EQUIPE
              </span>
              <h2 className="font-display font-bold text-lg sm:text-xl text-[#30204E] leading-tight">
                Rotas & Bônus da Equipe Ativa
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de sinergias"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] border-2 border-[#30204E] shadow-[2px_2px_0_#30204E] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-6 space-y-4">
          <p className="text-xs sm:text-sm text-[#5E5370] bg-[#FFFFFF] rounded-xl border border-[#E5E0D5] px-3.5 py-2.5">
            Em combate, cada espécie distinta da mesma facção posicionada no tabuleiro ativa bônus automáticos com{' '}
            <strong className="text-[#30204E]">2 unidades</strong> e fortalece com{' '}
            <strong className="text-[#30204E]">3 ou mais unidades</strong>. Abaixo está a leitura em tempo real da sua equipe equipada.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {routes.map((route) => {
              const { activeSynergy } = route;
              const isTier3 = activeSynergy.tier >= 3;
              const isTier2 = activeSynergy.tier === 2;

              return (
                <article
                  key={route.faction}
                  className={`rounded-2xl border-2 p-3.5 sm:p-4 flex flex-col gap-3 ${
                    activeSynergy.tier > 0
                      ? 'bg-[#FFFFFF] border-[#30204E] shadow-[3px_4px_0_#30204E]'
                      : 'bg-[#FAF8F4] border-[#D8D0C2]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-[#30204E] shrink-0"
                        style={{ backgroundColor: route.color }}
                      />
                      <h3 className="font-display font-bold text-base sm:text-lg text-[#30204E]">
                        {route.faction}
                      </h3>
                    </div>

                    <span
                      className={`font-mono-num text-xs px-2.5 py-1 rounded-full border font-semibold ${
                        isTier3
                          ? 'bg-[#E8A317] text-[#30204E] border-[#30204E]'
                          : isTier2
                            ? 'bg-[#5B3A92] text-[#F3E9D2] border-[#30204E]'
                            : 'bg-[#EFECE4] text-[#5E5370] border-[#D8D0C2]'
                      }`}
                    >
                      {activeSynergy.count} na equipe •{' '}
                      {activeSynergy.tier > 0 ? `Nível ${activeSynergy.tier}` : 'Inativa'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div
                      className={`rounded-xl px-2.5 py-2 border ${
                        isTier2 || isTier3
                          ? 'bg-[#F3E9D2] border-[#30204E] text-[#30204E] font-semibold'
                          : 'bg-[#F6F4EF] border-[#E5E0D5] text-[#5E5370]'
                      }`}
                    >
                      <span className="font-mono-num text-[10px] block uppercase opacity-80">
                        2/3 na rota
                      </span>
                      <span>{route.tier2Desc}</span>
                    </div>
                    <div
                      className={`rounded-xl px-2.5 py-2 border ${
                        isTier3
                          ? 'bg-[#F3E9D2] border-[#E8A317] text-[#30204E] font-semibold'
                          : 'bg-[#F6F4EF] border-[#E5E0D5] text-[#5E5370]'
                      }`}
                    >
                      <span className="font-mono-num text-[10px] block uppercase opacity-80">
                        3/3 na rota
                      </span>
                      <span>{route.tier3Desc}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {route.members.map(({ def, isOwned, isInActiveTeam }) => (
                      <div
                        key={def.id}
                        className={`flex items-center gap-2 px-2 py-1.5 rounded-xl border text-xs ${
                          isInActiveTeam
                            ? 'bg-[#30204E] text-[#F3E9D2] border-[#30204E]'
                            : isOwned
                              ? 'bg-[#FFFFFF] text-[#30204E] border-[#C9C0B1]'
                              : 'bg-[#EFECE4] text-[#7A728A] border-[#E5E0D5] opacity-75'
                        }`}
                      >
                        <CreatureImage
                          characterId={def.id}
                          name={def.name}
                          size={28}
                          className="rounded-lg shrink-0"
                        />
                        <div className="min-w-0 leading-tight">
                          <span className="font-semibold block">{def.name}</span>
                          <span
                            className={`font-mono-num text-[10px] block ${
                              isInActiveTeam ? 'text-[#B9A5E8]' : 'text-[#5E5370]'
                            }`}
                          >
                            {isInActiveTeam
                              ? 'Na equipe'
                              : isOwned
                                ? 'Reserva'
                                : def.isCapturableArchetype
                                  ? 'Capturável'
                                  : 'Bloqueado'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <footer className="flex flex-col sm:flex-row items-center justify-between gap-2.5 px-4 py-3 sm:px-6 border-t-2 border-[#E5E0D5] bg-[#FFFFFF]">
          <span className="text-xs text-[#5E5370]">
            Troque os 6 titulares no Elenco para testar combinações antes da batalha.
          </span>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRoster();
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2] border-2 border-[#30204E] font-display font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer shadow-[2px_3px_0_#30204E]"
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>Ajustar no Elenco</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default SynergiesModal;
