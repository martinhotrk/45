import React from 'react';
import { FieldPromoteIcon } from '../icons/FieldNotebookIcons';
import { CreatureImage } from '../../../game/creatureArt';
import { getCharacterDef } from '../../../game/rules';
import type { OwnedUnit } from '../../../types/game';

interface XpUpgradeNoticeProps {
  readyUnits: OwnedUnit[];
  onEvolveUnitByXp: (instanceId: string) => void;
  onDeferXpUpgrade: (instanceId: string, starLevel: 1 | 2 | 3) => void;
}

export const XpUpgradeNotice: React.FC<XpUpgradeNoticeProps> = ({
  readyUnits,
  onEvolveUnitByXp,
  onDeferXpUpgrade,
}) => {
  if (readyUnits.length === 0) return null;

  const primary = readyUnits[0];
  const def = getCharacterDef(primary.characterId);
  const nextStar = Math.min(3, primary.starLevel + 1);
  const extraCount = readyUnits.length - 1;

  return (
    <div
      role="status"
      aria-label={`${def.name} pronto para evoluir para ${nextStar} estrelas`}
      className="pointer-events-auto self-start max-w-md rounded-2xl border-2 border-[#E8A317] bg-[#3E2B63]/95 text-[#F3E9D2] px-3 py-2 shadow-[3px_4px_0_#201336] flex items-center gap-2.5"
    >
      <div className="shrink-0 w-9 h-9 rounded-xl bg-[#F3E9D2] border border-[#201336] flex items-center justify-center overflow-hidden">
        <CreatureImage
          characterId={def.id}
          name={def.name}
          tipo="icone"
          size={32}
          fallbackColor={def.primaryColor}
        />
      </div>

      <div className="min-w-0 flex-1 leading-tight">
        <div className="font-display font-bold text-xs sm:text-sm text-[#E8A317] flex items-center gap-1.5 flex-wrap">
          <span className="truncate">{def.name}</span>
          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#E8A317]/20 text-[#F3E9D2] border border-[#E8A317]/60">
            {primary.starLevel}★ → {nextStar}★
          </span>
          {extraCount > 0 && (
            <span className="font-mono text-[10px] text-[#B9A5E8]">
              +{extraCount}
            </span>
          )}
        </div>
        <div className="text-[11px] text-[#D8CEF0]">
          XP completo · evolução opcional gratuita
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => onEvolveUnitByXp(primary.instanceId)}
          aria-label={`Evoluir ${def.name} para ${nextStar} estrelas com XP`}
          className="min-h-[38px] px-2.5 rounded-xl bg-[#E8A317] hover:bg-[#F2B93B] text-[#30204E] font-display font-bold text-xs flex items-center gap-1 cursor-pointer border-2 border-[#F3E9D2] shadow-[1px_2px_0_#201336]"
        >
          <FieldPromoteIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Evoluir</span>
        </button>

        <button
          type="button"
          onClick={() => onDeferXpUpgrade(primary.instanceId, primary.starLevel)}
          aria-label={`Adiar evolução de ${def.name}`}
          className="min-h-[38px] px-2.5 rounded-xl bg-[#30204E] hover:bg-[#5B3A92]/60 text-[#F3E9D2] font-display font-bold text-xs cursor-pointer border border-[#5B3A92]"
        >
          Adiar
        </button>
      </div>
    </div>
  );
};
