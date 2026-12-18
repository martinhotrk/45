import React, { useState } from 'react';
import { X, Sparkles, Check, ArrowRight, Shield, Zap } from 'lucide-react';
import { FieldCentelhaIcon, FieldStarIcon } from '../icons/FieldNotebookIcons';
import { getCharacterDef } from '../../../game/rules';
import { useCreatureFormPreview } from '../../../three/creatureThumbnailRenderer';
import type { OwnedUnit } from '../../../types/game';

interface CampModalProps {
  open: boolean;
  centelhas: number;
  unlockedForms: Record<string, number[]>;
  activeForms: Record<string, number>;
  ownedUnits: OwnedUnit[];
  onUnlockForm: (characterId: string, starLevel: number, cost: number) => void;
  onSelectForm: (characterId: string, starLevel: number) => void;
  onClose: () => void;
}

export const CampModal: React.FC<CampModalProps> = ({
  open,
  centelhas,
  unlockedForms,
  activeForms,
  ownedUnits,
  onUnlockForm,
  onSelectForm,
  onClose,
}) => {
  const [selectedCharacterId, setSelectedCharacterId] = useState<string>('cipoalho');
  const [confirmTarget, setConfirmTarget] = useState<{
    characterId: string;
    starLevel: number;
    cost: number;
  } | null>(null);

  const cipoalhoPreviewSrc = useCreatureFormPreview('cipoalho', activeForms['cipoalho'] || 1);
  const lamparimPreviewSrc = useCreatureFormPreview('lamparim', activeForms['lamparim'] || 1);
  const cipoalhoForm1Src = useCreatureFormPreview('cipoalho', 1);
  const lamparimForm1Src = useCreatureFormPreview('lamparim', 1);
  const cipoalhoForm2Src = useCreatureFormPreview('cipoalho', 2);
  const lamparimForm2Src = useCreatureFormPreview('lamparim', 2);
  const cipoalhoForm3Src = useCreatureFormPreview('cipoalho', 3);
  const lamparimForm3Src = useCreatureFormPreview('lamparim', 3);

  if (!open) return null;

  const activeCharUnlocked = unlockedForms[selectedCharacterId] || [1];
  const activeCharActive = activeForms[selectedCharacterId] || 1;

  const capturedUnits = ownedUnits.filter((u) => u.capturedFromWave !== undefined);

  const handleAttemptUnlock = (characterId: string, starLevel: number, cost: number) => {
    const unlocked = unlockedForms[characterId] || [1];
    if (unlocked.includes(starLevel)) {
      onSelectForm(characterId, starLevel);
      return;
    }
    if (centelhas >= cost) {
      setConfirmTarget({ characterId, starLevel, cost });
    }
  };

  const handleConfirmPurchase = () => {
    if (!confirmTarget) return;
    onUnlockForm(confirmTarget.characterId, confirmTarget.starLevel, confirmTarget.cost);
    setConfirmTarget(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center btd-safe-modal bg-[#1A1830]/85 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Acampamento de Bibitopia"
    >
      <div className="w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-3xl border-[2.5px] border-[#30204E] shadow-[8px_10px_0_#30204E] bg-[#F3E9D2] text-[#30204E] flex flex-col relative">
        {/* Top Header Banner */}
        <div className="flex items-center justify-between px-5 sm:px-8 py-4 sm:py-5 border-b-2 border-[#30204E]/15 bg-[#EFE3CC]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#5B3A92] text-[#F3E9D2] border-2 border-[#30204E] shadow-[2px_3px_0_#30204E]">
              <FieldCentelhaIcon className="w-5 h-5 text-[#E8A317]" />
            </span>
            <div>
              <div className="font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#5B3A92]">
                ACAMPAMENTO DE BIBITOPIA · PILOTO CIPOALHO
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#30204E]">
                Acampamento e Evolução de Poderes
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Centelhas Balance Pill */}
            <div className="hud-pill-dark flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#30204E] text-[#F3E9D2] border-2 border-[#B9A5E8]">
              <FieldCentelhaIcon className="w-4 h-4 text-[#E8A317]" />
              <div className="flex flex-col leading-none text-right">
                <span className="font-mono text-sm sm:text-base font-bold text-[#E8A317] tabular-nums">
                  {centelhas}
                </span>
                <span className="font-mono text-[9px] text-[#B9A5E8]">CENTELHAS</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar acampamento"
              className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-[#30204E] text-[#F3E9D2] hover:bg-[#5B3A92] border-2 border-[#30204E] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body Content */}
        <div className="p-5 sm:p-8 space-y-6 overflow-y-auto">
          {/* Elenco Overview Section */}
          <section className="space-y-3">
            <h3 className="font-display text-lg font-bold text-[#30204E] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#5B3A92]" />
              <span>Elenco Atual e Guardiões</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Cipoalho Guardian Card */}
              <div
                onClick={() => setSelectedCharacterId?.('cipoalho')}
                className={`p-3.5 rounded-2xl bg-[#FFFFFF] border-2 cursor-pointer transition-all flex flex-col gap-2 ${
                  selectedCharacterId === 'cipoalho'
                    ? 'border-[#5B3A92] shadow-[4px_5px_0_#5B3A92]'
                    : 'border-[#30204E]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase text-[#5B3A92]">
                    PILOTO 1 · CIPOALHO
                  </span>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#5B3A92] text-[#F3E9D2]">
                    {activeForms['cipoalho'] || 1}★ Ativa
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#FAF2E3] border-2 border-[#30204E] overflow-hidden shrink-0 flex items-center justify-center">
                    <img
                      src={cipoalhoPreviewSrc ?? undefined}
                      alt="Cipoalho"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div>
                    <div className="font-display font-bold text-sm text-[#30204E]">
                      Cipoalho (V{activeForms['cipoalho'] || 1})
                    </div>
                    <p className="font-sans text-xs text-[#5E5370]">
                      Rede Viva / Cipó-Elo &amp; Casulo de Raízes
                    </p>
                  </div>
                </div>
              </div>

              {/* Lamparim Guardian Card */}
              <div
                onClick={() => setSelectedCharacterId?.('lamparim')}
                className={`p-3.5 rounded-2xl bg-[#FFFFFF] border-2 cursor-pointer transition-all flex flex-col gap-2 ${
                  selectedCharacterId === 'lamparim'
                    ? 'border-[#5B3A92] shadow-[4px_5px_0_#5B3A92]'
                    : 'border-[#30204E]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase text-[#5B3A92]">
                    PILOTO 2 · LAMPARIM
                  </span>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#5B3A92] text-[#F3E9D2]">
                    {activeForms['lamparim'] || 1}★ Ativa
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#FAF2E3] border-2 border-[#30204E] overflow-hidden shrink-0 flex items-center justify-center">
                    <img
                      src={lamparimPreviewSrc ?? undefined}
                      alt="Lamparim"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div>
                    <div className="font-display font-bold text-sm text-[#30204E]">
                      Lamparim (V{activeForms['lamparim'] || 1})
                    </div>
                    <p className="font-sans text-xs text-[#5E5370]">
                      Pó de Vaga-luz / Rastro de Brasa &amp; Lanterna Guardiã
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Captured Creatures Summary */}
            {capturedUnits.length > 0 && (
              <div className="pt-2">
                <div className="font-mono text-xs font-bold text-[#5B3A92] uppercase mb-2">
                  Criaturas Capturadas em Batalha ({capturedUnits.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {capturedUnits.map((u) => (
                    <div
                      key={u.instanceId}
                      className="px-3 py-1.5 rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] text-xs font-mono flex items-center gap-2"
                    >
                      <span className="font-bold text-[#30204E]">
                        {getCharacterDef(u.characterId).name}
                      </span>
                      <span className="text-[#5B3A92]">{u.starLevel}★</span>
                      {u.capturedFromWave && (
                        <span className="text-[10px] text-[#5E5370]">(Onda {u.capturedFromWave})</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Form Evolution Selector */}
          <section className="space-y-4 pt-2 border-t-2 border-[#30204E]/15">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-[#30204E] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#E8A317]" />
                  <span>
                    Árvore de Formas do{' '}
                    {selectedCharacterId === 'lamparim' ? 'Lamparim' : 'Cipoalho'}
                  </span>
                </h3>
                <p className="font-sans text-xs text-[#5E5370]">
                  Desbloqueie formas permanentes com Centelhas. Alternar entre formas já desbloqueadas é totalmente gratuito!
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Form 1★ */}
              <div
                className={`p-4 rounded-2xl border-2 transition-all flex flex-col justify-between ${
                  activeCharActive === 1
                    ? 'bg-[#FFFFFF] border-[#5B3A92] shadow-[4px_5px_0_#5B3A92]'
                    : 'bg-[#FAF2E3] border-[#30204E]'
                }`}
              >
                <div className="space-y-3">
                  <div className="w-full h-24 rounded-xl bg-[#FAF2E3] border-2 border-[#30204E] overflow-hidden flex items-center justify-center mb-2">
                    <img
                      src={
                        selectedCharacterId === 'lamparim'
                          ? (lamparimForm1Src ?? undefined)
                          : (cipoalhoForm1Src ?? undefined)
                      }
                      alt="Forma 1★"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#5B3A92] text-[#F3E9D2]">
                      1★ INICIAL
                    </span>
                    {activeCharActive === 1 && (
                      <span className="font-mono text-xs font-bold text-[#5B3A92] flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> ATIVA
                      </span>
                    )}
                  </div>
                  <div className="font-display font-extrabold text-base text-[#30204E]">
                    {selectedCharacterId === 'lamparim'
                      ? 'Lamparim · Pó de Vaga-luz'
                      : 'Cipoalho · Rede Viva'}
                  </div>
                  <p className="font-sans text-xs text-[#5E5370] leading-relaxed">
                    {selectedCharacterId === 'lamparim'
                      ? 'Lança feixes de pó de vaga-luz guiado com alta cadência e dano equilibrado.'
                      : 'Cria uma zona viva na trilha que retarda e enraíza inimigos que passam pela primeira vez.'}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-[#30204E]/15 flex items-center justify-between">
                  <span className="font-mono text-xs text-[#065F46] font-bold">DESBLOQUEADO</span>
                  {activeCharActive !== 1 && (
                    <button
                      type="button"
                      onClick={() => onSelectForm(selectedCharacterId, 1)}
                      className="min-h-[44px] px-3 py-1.5 rounded-xl bg-[#30204E] hover:bg-[#5B3A92] text-[#F3E9D2] font-display font-bold text-xs cursor-pointer border-2 border-[#30204E]"
                    >
                      Selecionar (Grátis)
                    </button>
                  )}
                </div>
              </div>

              {/* Form 2★ (V2 Skin & Powers) */}
              <div
                className={`p-4 rounded-2xl border-2 transition-all flex flex-col justify-between ${
                  activeCharActive === 2
                    ? 'bg-[#FFFFFF] border-[#5B3A92] shadow-[4px_5px_0_#5B3A92]'
                    : activeCharUnlocked.includes(2)
                    ? 'bg-[#FAF2E3] border-[#30204E]'
                    : 'bg-[#EAE0CD] border-[#30204E]/60'
                }`}
              >
                <div className="space-y-3">
                  <div className="w-full h-24 rounded-xl bg-[#FAF2E3] border-2 border-[#30204E] overflow-hidden flex items-center justify-center mb-2">
                    <img
                      src={
                        selectedCharacterId === 'lamparim'
                          ? (lamparimForm2Src ?? undefined)
                          : (cipoalhoForm2Src ?? undefined)
                      }
                      alt="Forma 2★"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#E8A317] text-[#30204E]">
                      2★ EVOLUÇÃO
                    </span>
                    {activeCharActive === 2 && (
                      <span className="font-mono text-xs font-bold text-[#5B3A92] flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> ATIVA
                      </span>
                    )}
                  </div>
                  <div className="font-display font-extrabold text-base text-[#30204E]">
                    {selectedCharacterId === 'lamparim'
                      ? 'Lamparim V2 · Rastro de Brasa &amp; Lanterna Guardiã'
                      : 'Cipoalho V2 · Cipó-Elo &amp; Casulo de Raízes'}
                  </div>
                  <p className="font-sans text-xs text-[#5E5370] leading-relaxed">
                    {selectedCharacterId === 'lamparim'
                      ? 'Poder base Rastro de Brasa (deixa brasas na trilha por 3s, causando 30% do ataque por segundo; não acumula). Evolução opcional na partida: Lanterna Guardiã (solta uma lanterna por 5s que dispara faíscas 1x/s com 40% do ataque; só uma por vez).'
                      : 'Poder base Cipó-Elo (amarra 2 inimigos por 4s, repassando 25% do dano; 10% em chefes). Evolução opcional na partida: Casulo de Raízes (prende o mais forte por 2s e estoura 30% do dano acumulado nos vizinhos).'}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-[#30204E]/15 flex items-center justify-between">
                  {activeCharUnlocked.includes(2) ? (
                    <>
                      <span className="font-mono text-xs text-[#065F46] font-bold">DESBLOQUEADO</span>
                      {activeCharActive !== 2 && (
                        <button
                          type="button"
                          onClick={() => onSelectForm(selectedCharacterId, 2)}
                          className="min-h-[44px] px-3 py-1.5 rounded-xl bg-[#30204E] hover:bg-[#5B3A92] text-[#F3E9D2] font-display font-bold text-xs cursor-pointer border-2 border-[#30204E]"
                        >
                          Selecionar (Grátis)
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-1 font-mono text-xs font-bold text-[#30204E]">
                        <FieldCentelhaIcon className="w-3.5 h-3.5 text-[#E8A317]" />
                        <span>400 Centelhas</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAttemptUnlock(selectedCharacterId, 2, 400)}
                        className={`min-h-[44px] px-3 py-1.5 rounded-xl font-display font-bold text-xs cursor-pointer border-2 border-[#30204E] ${
                          centelhas >= 400
                            ? 'bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2]'
                            : 'bg-[#C81E4A]/20 text-[#C81E4A] cursor-not-allowed'
                        }`}
                      >
                        Desbloquear
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Form 3★ */}
              <div
                className={`p-4 rounded-2xl border-2 transition-all flex flex-col justify-between ${
                  activeCharActive === 3
                    ? 'bg-[#FFFFFF] border-[#5B3A92] shadow-[4px_5px_0_#5B3A92]'
                    : activeCharUnlocked.includes(3)
                    ? 'bg-[#FAF2E3] border-[#30204E]'
                    : 'bg-[#EAE0CD] border-[#30204E]/60'
                }`}
              >
                <div className="space-y-3">
                  <div className="w-full h-24 rounded-xl bg-[#FAF2E3] border-2 border-[#30204E] overflow-hidden flex items-center justify-center mb-2">
                    <img
                      src={
                        selectedCharacterId === 'lamparim'
                          ? (lamparimForm3Src ?? undefined)
                          : (cipoalhoForm3Src ?? undefined)
                      }
                      alt="Forma 3★"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#30204E] text-[#F3E9D2]">
                      3★ ÁPICE
                    </span>
                    {activeCharActive === 3 && (
                      <span className="font-mono text-xs font-bold text-[#5B3A92] flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> ATIVA
                      </span>
                    )}
                  </div>
                  <div className="font-display font-extrabold text-base text-[#30204E]">
                    {selectedCharacterId === 'lamparim'
                      ? 'Lamparim · Fogo Fátuo Ancestral'
                      : 'Cipoalho · Ápice Ancestral'}
                  </div>
                  <p className="font-sans text-xs text-[#5E5370] leading-relaxed">
                    {selectedCharacterId === 'lamparim'
                      ? 'Chamas ancestrais que iluminam a escuridão e incineram hordas em facho contínuo.'
                      : 'Pulso de raízes ancestrais que desarma armaduras em área e invoca vinhas de contenção.'}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-[#30204E]/15 flex items-center justify-between">
                  {activeCharUnlocked.includes(3) ? (
                    <>
                      <span className="font-mono text-xs text-[#065F46] font-bold">DESBLOQUEADO</span>
                      {activeCharActive !== 3 && (
                        <button
                          type="button"
                          onClick={() => onSelectForm(selectedCharacterId, 3)}
                          className="min-h-[44px] px-3 py-1.5 rounded-xl bg-[#30204E] hover:bg-[#5B3A92] text-[#F3E9D2] font-display font-bold text-xs cursor-pointer border-2 border-[#30204E]"
                        >
                          Selecionar (Grátis)
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-1 font-mono text-xs font-bold text-[#30204E]">
                        <FieldCentelhaIcon className="w-3.5 h-3.5 text-[#E8A317]" />
                        <span>1.200 Centelhas</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAttemptUnlock(selectedCharacterId, 3, 1200)}
                        className={`min-h-[44px] px-3 py-1.5 rounded-xl font-display font-bold text-xs cursor-pointer border-2 border-[#30204E] ${
                          centelhas >= 1200
                            ? 'bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2]'
                            : 'bg-[#C81E4A]/20 text-[#C81E4A] cursor-not-allowed'
                        }`}
                      >
                        Desbloquear
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Footer actions */}
        <div className="px-5 sm:px-8 py-4 border-t-2 border-[#30204E]/15 bg-[#EFE3CC] flex items-center justify-between">
          <span className="font-mono text-xs text-[#5E5370]">
            As formas desbloqueadas permanecem salvas permanentemente no seu diário de campo.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2] font-display font-bold text-sm cursor-pointer border-2 border-[#30204E] shadow-[2px_3px_0_#30204E]"
          >
            Voltar ao Lobby
          </button>
        </div>

        {/* Confirmation Modal Overlay */}
        {confirmTarget && (
          <div className="absolute inset-0 z-50 bg-[#30204E]/75 flex items-center justify-center p-4">
            <div className="w-full max-w-md p-6 rounded-3xl bg-[#F3E9D2] border-2 border-[#30204E] shadow-[6px_8px_0_#30204E] text-center space-y-4">
              <div className="mx-auto w-10 h-10 rounded-2xl bg-[#E8A317]/20 border-2 border-[#30204E] flex items-center justify-center text-[#E8A317]">
                <FieldCentelhaIcon className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="font-display text-xl font-extrabold text-[#30204E]">
                  Confirmar Desbloqueio da Forma {confirmTarget.starLevel}★?
                </h4>
                <p className="font-sans text-xs text-[#5E5370]">
                  Custo: {confirmTarget.cost} Centelhas. Após o desbloqueio permanente, você poderá alternar para esta forma gratuitamente a qualquer momento.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] text-xs font-mono flex items-center justify-between">
                <span>Saldo após a compra:</span>
                <span className="font-bold text-[#E8A317]">
                  {centelhas} → {centelhas - confirmTarget.cost} Centelhas
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmTarget(null)}
                  className="px-4 py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] font-display font-bold text-sm cursor-pointer border-2 border-[#30204E]"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPurchase}
                  className="px-4 py-2.5 rounded-xl bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2] font-display font-bold text-sm cursor-pointer border-2 border-[#30204E]"
                >
                  Confirmar Compra
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
