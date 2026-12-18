import React from 'react';
import { FieldPromoteIcon } from '../icons/FieldNotebookIcons';
import { CreatureImage } from '../../../game/creatureArt';
import { getCharacterDef, getEffectivePowerEvolution } from '../../../game/rules';
import type { OwnedUnit } from '../../../types/game';

interface PowerEvolutionNoticeProps {
  readyUnits: OwnedUnit[];
  activeForms?: Record<string, number>;
  onChoosePowerEvolution: (instanceId: string, evolutionId: string) => void;
  onDeferPowerEvolution: (instanceId: string) => void;
}

export const PowerEvolutionNotice: React.FC<PowerEvolutionNoticeProps> = ({
  readyUnits,
  activeForms,
  onChoosePowerEvolution,
  onDeferPowerEvolution,
}) => {
  if (readyUnits.length === 0) return null;

  const primary = readyUnits[0];
  const def = getCharacterDef(primary.characterId);
  const evo = getEffectivePowerEvolution(def, activeForms);
  if (!evo) return null;

  const extraCount = readyUnits.length - 1;

  return (
    <div
      role="status"
      aria-label={`${def.name} pode evoluir o poder para ${evo.name}`}
      className="pointer-events-auto self-start max-w-lg rounded-2xl border-2 border-[#B9A5E8] bg-[#3E2B63]/95 text-[#F3E9D2] px-3 py-2 shadow-[3px_4px_0_#201336] flex flex-wrap sm:flex-nowrap items-center gap-2.5"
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

      <div className="min-w-0 flex-1 leading-snug">
        <div className="font-display font-bold text-xs sm:text-sm text-[#E8A317] flex items-center gap-1.5 flex-wrap">
          <span>{def.name}</span>
          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#5B3A92] text-[#F3E9D2] border border-[#B9A5E8]/60">
            {evo.name}
          </span>
          {extraCount > 0 && (
            <span className="font-mono text-[10px] text-[#B9A5E8]">
              +{extraCount}
            </span>
          )}
        </div>
        <div className="text-[11px] text-[#D8CEF0]">
          Substitui {evo.replacesPowerName} (opcional · adiar mantém o atual)
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto justify-end">
        <button
          type="button"
          onClick={() => onChoosePowerEvolution(primary.instanceId, evo.id)}
          aria-label={`Evoluir poder de ${def.name} para ${evo.name}`}
          className="min-h-[44px] px-3 rounded-xl bg-[#E8A317] hover:bg-[#F2B93B] text-[#30204E] font-display font-bold text-xs flex items-center gap-1 cursor-pointer border-2 border-[#F3E9D2] shadow-[1px_2px_0_#201336]"
        >
          <FieldPromoteIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Evoluir</span>
        </button>

        <button
          type="button"
          onClick={() => onDeferPowerEvolution(primary.instanceId)}
          aria-label={`Adiar evolução de poder de ${def.name}`}
          className="min-h-[44px] px-3 rounded-xl bg-[#30204E] hover:bg-[#5B3A92]/60 text-[#F3E9D2] font-display font-bold text-xs cursor-pointer border border-[#5B3A92]"
        >
          Adiar
        </button>
      </div>
    </div>
  );
};
