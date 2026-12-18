import React from 'react';
import { MAX_SPECIAL_TEAM_SLOTS, MAX_TEAM_SLOTS, UNIT_CATEGORY_META } from '../../game/constants';
import { CreatureDisc, CreatureImage } from '../../game/creatureArt';
import { getCharacterDef, getUnitCategory } from '../../game/rules';
import type { OwnedUnit, PlacedTower } from '../../types/game';
import { FieldCoinIcon, FieldStarIcon } from './icons/FieldNotebookIcons';

interface RosterTeamSidebarProps {
  ownedUnits: OwnedUnit[];
  teamUnitIds: string[];
  specialTeamUnitIds: string[];
  placedTowers: PlacedTower[];
  onToggleTeamMember: (instanceId: string) => void;
  onToggleSpecialTeamMember: (instanceId: string) => void;
}

export const RosterTeamSidebar: React.FC<RosterTeamSidebarProps> = ({
  ownedUnits,
  teamUnitIds,
  specialTeamUnitIds,
  placedTowers,
  onToggleTeamMember,
  onToggleSpecialTeamMember,
}) => {
  const combinedActiveIds = [...teamUnitIds, ...specialTeamUnitIds];

  const renderSlotCard = (
    unit: OwnedUnit,
    labelPrefix: string,
    isSpecialSlot: boolean,
  ) => {
    const def = getCharacterDef(unit.characterId);
    const category = getUnitCategory(def);
    const categoryMeta = UNIT_CATEGORY_META[category];
    const isPlaced = placedTowers.some(
      (t) => t.unitInstanceId === unit.instanceId,
    );
    const speciesActiveIds = combinedActiveIds.filter(
      (tid) =>
        ownedUnits.find((ou) => ou.instanceId === tid)?.characterId ===
        unit.characterId,
    );
    const copyTag =
      speciesActiveIds.length > 1
        ? ` #${speciesActiveIds.indexOf(unit.instanceId) + 1}`
        : '';

    return (
      <div
        key={unit.instanceId}
        className={`rounded-xl border-2 border-[#30204E] px-2.5 py-2 flex items-center justify-between gap-2 min-h-[48px] ${
          isSpecialSlot ? 'bg-[#F8FAFF]' : 'bg-[#FFFFFF]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <CreatureDisc size={32} isPlaced={isPlaced}>
            <CreatureImage
              characterId={def.id}
              name={def.name}
              tipo="icone"
              size={28}
              fallbackColor={def.primaryColor}
              grayscale={isPlaced}
            />
          </CreatureDisc>
          <div className="min-w-0">
            <div className="font-display font-bold text-xs text-[#30204E] truncate">
              {labelPrefix} {def.name}
              {copyTag}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-mono text-[10px] text-[#E8A317] font-bold inline-flex items-center gap-1">
                <span
                  className="inline-flex items-center gap-0.5"
                  aria-label={`${unit.starLevel} estrelas`}
                >
                  {Array.from({ length: unit.starLevel }).map((_, i) => (
                    <FieldStarIcon key={i} className="w-2.5 h-2.5" />
                  ))}
                </span>
                <span className="inline-flex items-center gap-1">
                  · <FieldCoinIcon className="w-3 h-3 shrink-0" /> {def.cost}
                </span>
              </span>
              {isSpecialSlot && (
                <span
                  className="px-1 rounded text-[9px] font-mono font-bold text-white"
                  style={{ backgroundColor: categoryMeta.color }}
                >
                  {category === 'Heróis' ? 'Herói' : 'Elemental'}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={isPlaced}
          onClick={() =>
            isSpecialSlot
              ? onToggleSpecialTeamMember(unit.instanceId)
              : onToggleTeamMember(unit.instanceId)
          }
          className="min-h-[44px] px-3 rounded-lg bg-[#F6F4EF] hover:bg-[#FAF2E3] border border-[#30204E] disabled:opacity-45 font-mono text-[11px] font-bold text-[#30204E] cursor-pointer shrink-0"
        >
          {isPlaced ? 'Campo' : 'Banco'}
        </button>
      </div>
    );
  };

  return (
    <aside
      aria-label="Time ativo"
      className="lg:col-span-3 rounded-2xl border-2 border-[#30204E] bg-[#F3E9D2] p-3.5 shadow-[3px_4px_0_#30204E] space-y-3"
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between border-b border-[#30204E]/20 pb-2">
          <h3 className="font-display text-base sm:text-lg font-extrabold text-[#30204E]">
            Equipe Ativa
          </h3>
          <span className="font-mono text-xs font-bold text-[#30204E]">
            {teamUnitIds.length} / {MAX_TEAM_SLOTS}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
          {Array.from({ length: MAX_TEAM_SLOTS }).map((_, idx) => {
            const id = teamUnitIds[idx];
            const unit = ownedUnits.find((u) => u.instanceId === id);
            if (!unit) {
              return (
                <div
                  key={`normal-empty-${idx}`}
                  className="rounded-xl border-2 border-dashed border-[#30204E]/30 bg-[#FFFFFF]/50 px-3 py-2.5 flex items-center justify-center font-mono text-[11px] text-[#5E5370] min-h-[46px]"
                >
                  Vaga {idx + 1} livre
                </div>
              );
            }
            return renderSlotCard(unit, `${idx + 1}.`, false);
          })}
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t-2 border-[#30204E]/20">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="font-display text-sm font-extrabold text-[#0F766E]">
              Espaços Especiais
            </h4>
            <p className="font-mono text-[10px] text-[#5E5370]">
              Elementares &amp; Heróis (opcional)
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-[#0F766E]">
            {specialTeamUnitIds.length} / {MAX_SPECIAL_TEAM_SLOTS}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2">
          {Array.from({ length: MAX_SPECIAL_TEAM_SLOTS }).map((_, idx) => {
            const id = specialTeamUnitIds[idx];
            const unit = ownedUnits.find((u) => u.instanceId === id);
            if (!unit) {
              return (
                <div
                  key={`special-empty-${idx}`}
                  className="rounded-xl border-2 border-dashed border-[#0F766E]/45 bg-[#ECFDF5]/60 px-3 py-2.5 flex items-center justify-center font-mono text-[11px] text-[#0F766E] min-h-[46px] text-center"
                >
                  Especial {idx + 1} livre
                </div>
              );
            }
            return renderSlotCard(unit, `E${idx + 1}.`, true);
          })}
        </div>
      </div>
    </aside>
  );
};
