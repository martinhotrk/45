import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, Search, X } from 'lucide-react';
import {
  FieldCoinIcon,
  FieldStudioModelIcon,
} from './icons/FieldNotebookIcons';
import {
  MAX_SPECIAL_TEAM_SLOTS,
  MAX_TEAM_SLOTS,
  UNIT_CATEGORY_META,
} from '../../game/constants';
import {
  countSpeciesOwned,
  getCharacterDef,
  getUnitCategory,
} from '../../game/rules';
import type {
  FactionGroup,
  GlbCustomAsset,
  OwnedUnit,
  PlacedTower,
  UnitCategory,
  UnitClass,
} from '../../types/game';
import { RosterTeamSidebar } from './RosterTeamSidebar';
import { RosterUnitCard } from './RosterUnitCard';

interface RosterViewProps {
  gold: number;
  ownedUnits: OwnedUnit[];
  teamUnitIds: string[];
  specialTeamUnitIds: string[];
  placedTowers: PlacedTower[];
  customGlbs: Record<string, GlbCustomAsset>;
  activeForms?: Record<string, number>;
  rosterNotice?: string | null;
  showStudio?: boolean;
  onDismissNotice?: () => void;
  onToggleTeamMember: (instanceId: string) => void;
  onToggleSpecialTeamMember: (instanceId: string) => void;
  onRecruitAllyCopy: (characterId: string) => void;
  onPromoteUnit: (instanceId: string) => void;
  onEvolveUnitByXp?: (instanceId: string) => void;
  onChoosePowerEvolution?: (instanceId: string, evolutionId: string) => void;
  onOpenUnitInStudio: (characterId: string) => void;
  onOpenStudio: () => void;
  onGoToPlay: () => void;
}

export const RosterView: React.FC<RosterViewProps> = ({
  gold,
  ownedUnits,
  teamUnitIds,
  specialTeamUnitIds,
  placedTowers,
  customGlbs,
  activeForms,
  rosterNotice,
  showStudio = false,
  onDismissNotice,
  onToggleTeamMember,
  onToggleSpecialTeamMember,
  onRecruitAllyCopy,
  onPromoteUnit,
  onEvolveUnitByXp,
  onChoosePowerEvolution,
  onOpenUnitInStudio,
  onOpenStudio,
  onGoToPlay,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'Todas' | UnitCategory>(
    'Todas',
  );
  const [classFilter, setClassFilter] = useState<'Todas' | UnitClass>('Todas');
  const [factionFilter, setFactionFilter] = useState<'Todas' | FactionGroup>(
    'Todas',
  );
  const [searchQuery, setSearchQuery] = useState('');

  const filteredUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ownedUnits.filter((u) => {
      const def = getCharacterDef(u.characterId);
      const category = getUnitCategory(def);
      if (categoryFilter !== 'Todas' && category !== categoryFilter) return false;
      if (classFilter !== 'Todas' && def.unitClass !== classFilter) return false;
      if (factionFilter !== 'Todas' && def.faction !== factionFilter)
        return false;
      if (q) {
        const matches =
          def.name.toLowerCase().includes(q) ||
          (def.elementLabel ?? '').toLowerCase().includes(q) ||
          (def.roleLabel ?? '').toLowerCase().includes(q) ||
          category.toLowerCase().includes(q) ||
          def.unitClass.toLowerCase().includes(q) ||
          def.faction.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [ownedUnits, categoryFilter, classFilter, factionFilter, searchQuery]);

  const categories: ('Todas' | UnitCategory)[] = [
    'Todas',
    'Padrão',
    'Elementares',
    'Heróis',
  ];

  const classes: ('Todas' | UnitClass)[] = [
    'Todas',
    'Atirador',
    'Ataque em Área',
    'Suporte de Campo',
    'Caçador de Pesados',
  ];

  const factions: ('Todas' | FactionGroup)[] = [
    'Todas',
    'Fera',
    'Místico',
    'Combate',
    'Aço',
  ];

  const seenSpeciesInGrid = new Set<string>();

  return (
    <div className="fixed inset-0 z-35 overflow-y-auto overflow-x-hidden overscroll-contain custom-scroll bg-[#F6F4EF] text-[#30204E] btd-safe-screen">
      <div className="max-w-[1440px] mx-auto space-y-4 min-w-0">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#E5E0D5] pb-3 min-w-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onGoToPlay}
              className="min-h-[44px] px-3 sm:px-3.5 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] border-2 border-[#30204E] font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shadow-[2px_3px_0_#30204E] shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Voltar</span>
            </button>

            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-[#30204E] leading-tight">
                Elenco e Equipe
              </h2>
              <p className="font-mono-num text-[11px] sm:text-xs text-[#5E5370] flex flex-wrap items-center gap-x-1.5">
                <span>
                  {teamUnitIds.length}/{MAX_TEAM_SLOTS} TIME ·{' '}
                  {specialTeamUnitIds.length}/{MAX_SPECIAL_TEAM_SLOTS} ESPECIAIS · MÁX. 2 CÓPIAS/ESPÉCIE ·
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-[#9E6B09]">
                  <FieldCoinIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{gold} OURO</span>
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {showStudio && (
              <button
                type="button"
                onClick={onOpenStudio}
                className="min-h-[44px] px-3 rounded-xl bg-[#F3E9D2] hover:bg-[#FAF2E3] text-[#30204E] border-2 border-[#30204E] font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <FieldStudioModelIcon className="w-4 h-4 text-[#5B3A92]" />
                <span>Estúdio .GLB</span>
              </button>
            )}

            <div className="relative flex-1 sm:w-64 min-w-[180px]">
              <Search className="w-4 h-4 text-[#5E5370] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar criatura..."
                aria-label="Buscar criatura"
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] text-sm text-[#30204E] placeholder:text-[#5E5370] focus:outline-none focus:ring-2 focus:ring-[#5B3A92]"
              />
            </div>
          </div>
        </header>

        {rosterNotice && (
          <div
            role="status"
            className="rounded-xl border-2 border-[#30204E] bg-[#F3E9D2] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#30204E] shadow-[2px_3px_0_#30204E]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-[#5B3A92] shrink-0" />
              <span>{rosterNotice}</span>
            </div>
            {onDismissNotice && (
              <button
                type="button"
                onClick={onDismissNotice}
                aria-label="Fechar aviso"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#FFFFFF] border border-[#30204E] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Category, Class & Faction Filter Row */}
        <div className="flex flex-col gap-2 bg-[#FFFFFF] border-2 border-[#E5E0D5] rounded-2xl p-2.5 sm:p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5E5370] px-1 shrink-0">
              CATEGORIA:
            </span>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[44px] px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer border shrink-0 ${
                  categoryFilter === cat
                    ? cat === 'Heróis'
                      ? 'bg-[#0F766E] text-[#FFFFFF] border-[#30204E]'
                      : 'bg-[#4F46E5] text-[#FFFFFF] border-[#30204E]'
                    : 'bg-[#F6F4EF] text-[#30204E] border-[#E5E0D5] hover:border-[#30204E]'
                }`}
              >
                {cat === 'Todas' ? 'Todas' : UNIT_CATEGORY_META[cat].label}
              </button>
            ))}
            {categoryFilter === 'Elementares' && (
              <span className="text-[11px] text-[#4F46E5] font-semibold px-1.5">
                {UNIT_CATEGORY_META.Elementares.shortDesc}
              </span>
            )}
            {categoryFilter === 'Heróis' && (
              <span className="text-[11px] text-[#0F766E] font-semibold px-1.5">
                {UNIT_CATEGORY_META.Heróis.shortDesc}
              </span>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5E5370] px-1 shrink-0">
                CLASSES:
              </span>
              {classes.map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setClassFilter(cls)}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer border shrink-0 ${
                    classFilter === cls
                      ? 'bg-[#5B3A92] text-[#F3E9D2] border-[#30204E]'
                      : 'bg-[#F6F4EF] text-[#30204E] border-[#E5E0D5] hover:border-[#30204E]'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5E5370] px-1 shrink-0">
                FACÇÕES:
              </span>
              {factions.map((fac) => (
                <button
                  key={fac}
                  type="button"
                  onClick={() => setFactionFilter(fac)}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer border shrink-0 ${
                    factionFilter === fac
                      ? 'bg-[#5B3A92] text-[#F3E9D2] border-[#30204E]'
                      : 'bg-[#F6F4EF] text-[#30204E] border-[#E5E0D5] hover:border-[#30204E]'
                  }`}
                >
                  {fac}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Desktop Split: Left Equipe Ativa + Right Creature Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <RosterTeamSidebar
            ownedUnits={ownedUnits}
            teamUnitIds={teamUnitIds}
            specialTeamUnitIds={specialTeamUnitIds}
            placedTowers={placedTowers}
            onToggleTeamMember={onToggleTeamMember}
            onToggleSpecialTeamMember={onToggleSpecialTeamMember}
          />

          {/* Owned Units Grid */}
          <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5 pb-6">
            {filteredUnits.map((unit) => {
              const allOfSpecies = ownedUnits.filter(
                (u) => u.characterId === unit.characterId,
              );
              const copyNumber =
                allOfSpecies.findIndex((u) => u.instanceId === unit.instanceId) +
                1;
              const speciesTotalCount = countSpeciesOwned(
                ownedUnits,
                unit.characterId,
              );
              const isFirstCardForSpecies = !seenSpeciesInGrid.has(
                unit.characterId,
              );
              seenSpeciesInGrid.add(unit.characterId);

              return (
                <RosterUnitCard
                  key={unit.instanceId}
                  unit={unit}
                  copyNumber={copyNumber}
                  speciesTotalCount={speciesTotalCount}
                  isFirstCardForSpecies={isFirstCardForSpecies}
                  ownedUnits={ownedUnits}
                  teamUnitIds={teamUnitIds}
                  specialTeamUnitIds={specialTeamUnitIds}
                  placedTowers={placedTowers}
                  gold={gold}
                  hasCustomGlb={Boolean(customGlbs[unit.characterId])}
                  showStudio={showStudio}
                  activeForms={activeForms}
                  onToggleTeamMember={onToggleTeamMember}
                  onToggleSpecialTeamMember={onToggleSpecialTeamMember}
                  onRecruitAllyCopy={onRecruitAllyCopy}
                  onPromoteUnit={onPromoteUnit}
                  onEvolveUnitByXp={onEvolveUnitByXp}
                  onChoosePowerEvolution={onChoosePowerEvolution}
                  onOpenUnitInStudio={onOpenUnitInStudio}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
