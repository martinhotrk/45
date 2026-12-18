import React from 'react';
import { Search } from 'lucide-react';
import { CLASS_META } from '../../../game/constants';
import { CreatureImage } from '../../../game/creatureArt';
import type { CharacterDef, GlbCustomAsset } from '../../../types/game';

interface StudioSidebarListProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  elementOptions: string[];
  elementFilter: string;
  onElementFilterChange: (value: string) => void;
  filteredRoster: CharacterDef[];
  selectedCharacterId: string;
  customGlbs: Record<string, GlbCustomAsset>;
  savedSkinIds: string[];
  onSelectCharacter: (characterId: string) => void;
}

export const StudioSidebarList: React.FC<StudioSidebarListProps> = ({
  searchQuery,
  onSearchChange,
  elementOptions,
  elementFilter,
  onElementFilterChange,
  filteredRoster,
  selectedCharacterId,
  customGlbs,
  savedSkinIds,
  onSelectCharacter,
}) => (
  <div className="order-2 lg:order-1 lg:col-span-4 flex flex-col gap-3 rounded-2xl p-3 sm:p-4 max-h-[340px] lg:max-h-none min-h-0 border-2 border-[#30204E] shadow-[3px_4px_0_#30204E] bg-[#FFFFFF]">
    <div className="relative flex items-center bg-[#F6F4EF] border-2 border-[#30204E] rounded-xl px-3 min-h-[44px] gap-2">
      <Search className="w-4 h-4 text-[#5E5370] shrink-0" />
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Buscar criatura..."
        className="w-full bg-transparent border-0 p-0 text-sm sm:text-xs text-[#30204E] placeholder:text-[#5E5370] focus:outline-none"
      />
    </div>

    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
      {elementOptions.map((elem) => (
        <button
          key={elem}
          type="button"
          onClick={() => onElementFilterChange(elem)}
          className={`min-h-[44px] px-3 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-all border ${
            elementFilter === elem
              ? 'bg-[#5B3A92] text-[#F3E9D2] border-[#30204E]'
              : 'bg-[#F6F4EF] text-[#30204E] border-[#E5E0D5] hover:border-[#30204E]'
          }`}
        >
          {elem}
        </button>
      ))}
    </div>

    <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 custom-scroll">
      {filteredRoster.map((char) => {
        const isSelected = char.id === selectedCharacterId;
        const hasGlb = Boolean(customGlbs[char.id]);
        const isSaved = savedSkinIds.includes(char.id);
        const classMeta = CLASS_META[char.unitClass];

        return (
          <button
            key={char.id}
            type="button"
            onClick={() => onSelectCharacter(char.id)}
            className={`w-full text-left px-3 py-2.5 rounded-xl border-2 transition-all flex items-center justify-between gap-3 cursor-pointer ${
              isSelected
                ? 'bg-[#5B3A92] text-[#F3E9D2] border-[#30204E]'
                : 'bg-[#F6F4EF] hover:bg-[#F3E9D2] text-[#30204E] border-[#E5E0D5]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="shrink-0 w-10 h-10 rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] flex items-center justify-center overflow-hidden">
                <CreatureImage
                  characterId={char.id}
                  name={char.name}
                  tipo="icone"
                  size={36}
                  fallbackColor={char.primaryColor}
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-xs truncate">
                    {char.name}
                  </span>
                  {char.unitCategory === 'Elementares' && (
                    <span className="px-1.5 py-0.5 rounded bg-[#4F46E5] text-white text-[9px] font-mono font-bold uppercase shrink-0">
                      Elementar
                    </span>
                  )}
                  {char.unitCategory === 'Heróis' && (
                    <span className="px-1.5 py-0.5 rounded bg-[#0F766E] text-white text-[9px] font-mono font-bold uppercase shrink-0">
                      Herói
                    </span>
                  )}
                  <span
                    className={`text-[10px] shrink-0 ${
                      isSelected ? 'text-[#B9A5E8]' : 'text-[#5E5370]'
                    }`}
                  >
                    {char.isCapturableArchetype
                      ? 'Capturável'
                      : (char.roleLabel ?? char.unitClass)}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-[#30204E]"
                    style={{ backgroundColor: classMeta.color }}
                  />
                  <span
                    className={`text-[11px] font-semibold truncate ${
                      isSelected ? 'text-[#F3E9D2]' : 'text-[#5E5370]'
                    }`}
                  >
                    {char.elementLabel ?? char.unitClass}
                  </span>
                </div>
              </div>
            </div>

            <div className="shrink-0 flex items-center gap-1.5">
              {hasGlb && (
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-md font-bold border border-[#30204E] ${
                    isSaved
                      ? 'bg-[#E8A317] text-[#30204E]'
                      : 'bg-[#F3E9D2] text-[#30204E]'
                  }`}
                >
                  {isSaved ? '.GLB Salvo' : '.GLB'}
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  </div>
);

