import React from 'react';
import { Check, CopyPlus, Plus } from 'lucide-react';
import {
  FieldPromoteIcon,
  FieldStarIcon,
  FieldStudioModelIcon,
} from './icons/FieldNotebookIcons';
import {
  CLASS_META,
  FACTION_META,
  MAX_SPECIES_COPIES_IN_COLLECTION,
  PROMOTE_TIER2_COST,
  PROMOTE_TIER3_COST,
  UNIT_CATEGORY_META,
  isSpecialUnitCategory,
} from '../../game/constants';
import { CreatureImage, CreatureTypeBadge } from '../../game/creatureArt';
import {
  canAddUnitToSpecialTeam,
  canAddUnitToTeam,
  canRecruitSpeciesCopy,
  computeEffectiveUnitStats,
  getCharacterDef,
  getEffectivePowerEvolution,
  getEffectiveSpecialPowerInfo,
  getUnitCategory,
  isUnitXpUpgradeReady,
} from '../../game/rules';
import type { OwnedUnit, PlacedTower } from '../../types/game';

interface RosterUnitCardProps {
  unit: OwnedUnit;
  copyNumber: number;
  speciesTotalCount: number;
  isFirstCardForSpecies: boolean;
  ownedUnits: OwnedUnit[];
  teamUnitIds: string[];
  specialTeamUnitIds: string[];
  placedTowers: PlacedTower[];
  gold: number;
  hasCustomGlb: boolean;
  showStudio: boolean;
  activeForms?: Record<string, number>;
  onToggleTeamMember: (instanceId: string) => void;
  onToggleSpecialTeamMember: (instanceId: string) => void;
  onRecruitAllyCopy: (characterId: string) => void;
  onPromoteUnit: (instanceId: string) => void;
  onEvolveUnitByXp?: (instanceId: string) => void;
  onChoosePowerEvolution?: (instanceId: string, evolutionId: string) => void;
  onOpenUnitInStudio: (characterId: string) => void;
}

export const RosterUnitCard: React.FC<RosterUnitCardProps> = ({
  unit,
  copyNumber,
  speciesTotalCount,
  isFirstCardForSpecies,
  ownedUnits,
  teamUnitIds,
  specialTeamUnitIds,
  placedTowers,
  gold,
  hasCustomGlb,
  showStudio,
  activeForms,
  onToggleTeamMember,
  onToggleSpecialTeamMember,
  onRecruitAllyCopy,
  onPromoteUnit,
  onEvolveUnitByXp,
  onChoosePowerEvolution,
  onOpenUnitInStudio,
}) => {
  const def = getCharacterDef(unit.characterId);
  const category = getUnitCategory(def);
  const categoryMeta = UNIT_CATEGORY_META[category];
  const isSpecialCategory = isSpecialUnitCategory(category);
  const inNormalTeam = teamUnitIds.includes(unit.instanceId);
  const inSpecialTeam = specialTeamUnitIds.includes(unit.instanceId);
  const inActiveTeam = inNormalTeam || inSpecialTeam;
  const isPlaced = placedTowers.some(
    (t) => t.unitInstanceId === unit.instanceId,
  );
  const promoteCost =
    unit.starLevel === 1
      ? PROMOTE_TIER2_COST
      : unit.starLevel === 2
        ? PROMOTE_TIER3_COST
        : 0;
  const stats = computeEffectiveUnitStats(def, unit.starLevel, []);
  const teamEligibility = canAddUnitToTeam(
    ownedUnits,
    teamUnitIds,
    unit.instanceId,
    specialTeamUnitIds,
  );
  const specialEligibility = canAddUnitToSpecialTeam(
    ownedUnits,
    specialTeamUnitIds,
    teamUnitIds,
    unit.instanceId,
  );
  const copyEligibility = canRecruitSpeciesCopy(ownedUnits, def.id);
  const isHero = category === 'Heróis';
  const isElemental = category === 'Elementares';
  const specialInfo = getEffectiveSpecialPowerInfo(unit, def, activeForms);
  const effectivePowerEvolution = getEffectivePowerEvolution(def, activeForms);
  const xpUpgradeReady = isUnitXpUpgradeReady(unit);

  return (
    <article
      className={`rounded-2xl p-3.5 flex flex-col justify-between gap-3 border-2 shadow-[3px_4px_0_#30204E] ${
        isHero
          ? 'border-[#30204E] bg-[#F2FBF9]'
          : isElemental
            ? 'border-[#30204E] bg-[#FAF8FF]'
            : 'border-[#30204E] bg-[#FFFFFF]'
      }`}
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="font-display text-base sm:text-lg font-extrabold text-[#30204E] truncate">
                {def.name}
                {speciesTotalCount > 1 ? ` #${copyNumber}` : ''}
              </h3>
              {isSpecialCategory && (
                <span
                  className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase text-white border border-[#30204E]"
                  style={{ backgroundColor: categoryMeta.color }}
                >
                  {categoryMeta.label}
                </span>
              )}
            </div>
            {def.roleLabel && (
              <div
                className="text-[11px] font-semibold"
                style={{ color: isHero ? '#0F766E' : '#5B3A92' }}
              >
                {def.roleLabel}
              </div>
            )}
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-md border border-[#30204E] ${
                inSpecialTeam
                  ? 'bg-[#0F766E] text-[#FFFFFF]'
                  : inNormalTeam
                    ? 'bg-[#30204E] text-[#F3E9D2]'
                    : 'bg-[#F6F4EF] text-[#5E5370]'
              }`}
            >
              {unit.starLevel}★ ·{' '}
              {inSpecialTeam ? 'ESPECIAL' : inNormalTeam ? 'TIME' : 'BANCO'}
            </span>
            <span className="font-mono-num text-[10px] text-[#5E5370] font-bold">
              Cópias: {speciesTotalCount}/{MAX_SPECIES_COPIES_IN_COLLECTION}
            </span>
          </div>
        </div>

        {/* Portrait + Badges */}
        <div className="flex items-center gap-3 rounded-xl bg-[#F6F4EF] border border-[#E5E0D5] p-2.5">
          <div className="shrink-0 p-1 rounded-xl bg-[#F3E9D2] border border-[#30204E] flex items-center justify-center">
            <CreatureImage
              characterId={def.id}
              name={def.name}
              tipo="arte"
              size={68}
              fallbackColor={def.primaryColor}
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <CreatureTypeBadge typeLabel={def.elementLabel} />
              <span className="font-mono text-[11px] font-bold text-[#5B3A92]">
                {def.cost}₽
              </span>
            </div>
            <div className="text-[11px] font-bold flex items-center gap-1 flex-wrap">
              <span style={{ color: CLASS_META[def.unitClass].color }}>
                {def.unitClass}
              </span>
              <span className="text-[#5E5370]">·</span>
              <span style={{ color: FACTION_META[def.faction].color }}>
                {def.faction}
              </span>
            </div>
            {unit.starLevel < 3 ? (
              <div className="font-mono-num text-[10px] text-[#5E5370] flex items-center gap-1.5 flex-wrap">
                <span>XP: {unit.xp}/{unit.xpToNext}</span>
                {xpUpgradeReady && (
                  <span className="px-1.5 py-0.5 rounded bg-[#E8A317] text-[#30204E] font-bold">
                    Pronto!
                  </span>
                )}
              </div>
            ) : (
              <div className="font-mono text-[10px] text-[#E8A317] font-bold">
                Estrela Máxima (3★)
              </div>
            )}
            {unit.capturedFromWave && (
              <div className="font-mono text-[10px] text-[#5B3A92] font-bold">
                Capturado (Onda {unit.capturedFromWave})
              </div>
            )}
          </div>
        </div>

        {/* Compact Stats */}
        <div className="grid grid-cols-3 gap-1.5 text-center bg-[#F3E9D2] rounded-xl p-2 border border-[#30204E]">
          <div>
            <div className="text-[10px] text-[#5E5370]">Dano</div>
            <div className="font-mono-num text-xs sm:text-sm font-bold text-[#30204E]">
              {stats.damage}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[#5E5370]">Cadência</div>
            <div className="font-mono-num text-xs sm:text-sm font-bold text-[#30204E]">
              {stats.attackSpeed}/s
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[#5E5370]">Alcance</div>
            <div className="font-mono-num text-xs sm:text-sm font-bold text-[#30204E]">
              {stats.range}m
            </div>
          </div>
        </div>

        <div className="text-xs text-[#5E5370] space-y-1">
          {def.passiveTrait && (
            <div
              className={`rounded-lg px-2.5 py-1.5 text-[#30204E] border ${
                isHero
                  ? 'bg-[#CCFBF1]/70 border-[#5EEAD4]'
                  : 'bg-[#EEF2FF] border-[#93C5FD]'
              }`}
            >
              <strong style={{ color: isHero ? '#0F766E' : '#4F46E5' }}>
                Passiva · {def.passiveTrait.name}:
              </strong>{' '}
              <span>{def.passiveTrait.description}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 flex-wrap">
            <strong className="text-[#30204E]">{def.basicAttackName}</strong>
            <span>· Especial:</span>
            <strong className="text-[#5B3A92]">{specialInfo.specialAttackName}</strong>
            {specialInfo.isEvolved && (
              <span className="px-1.5 py-0.5 rounded bg-[#E8A317] text-[#30204E] text-[9.5px] font-mono font-bold uppercase border border-[#30204E]">
                Evoluído
              </span>
            )}
          </div>
          <p className="leading-snug">{specialInfo.specialDescription}</p>
          {specialInfo.isEvolved && specialInfo.replacesPowerName && (
            <p className="text-[10.5px] font-mono text-[#5B3A92]">
              Substituiu: {specialInfo.replacesPowerName}
            </p>
          )}
          {effectivePowerEvolution && !specialInfo.isEvolved && onChoosePowerEvolution && (
            <div className="mt-1.5 rounded-xl bg-[#FAF2E3] border border-[#30204E]/40 p-2 space-y-1.5">
              <div className="text-[10.5px] font-mono font-bold text-[#30204E]">
                Evolução Opcional (substitui {effectivePowerEvolution.replacesPowerName}):
              </div>
              <p className="text-[11px] text-[#30204E] leading-snug">
                {effectivePowerEvolution.description}
              </p>
              <button
                type="button"
                onClick={() =>
                  onChoosePowerEvolution(unit.instanceId, effectivePowerEvolution.id)
                }
                className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[#E8A317] hover:bg-[#F2B93B] text-[#30204E] font-display font-bold text-xs flex items-center justify-center cursor-pointer border-2 border-[#30204E] shadow-[2px_2px_0_#30204E]"
              >
                Evoluir para {effectivePowerEvolution.name}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Card Footer Buttons */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        {inActiveTeam ? (
          <button
            type="button"
            disabled={isPlaced}
            onClick={() =>
              inSpecialTeam
                ? onToggleSpecialTeamMember(unit.instanceId)
                : onToggleTeamMember(unit.instanceId)
            }
            className="flex-1 min-h-[44px] px-3 rounded-xl text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors border-2 border-[#30204E] bg-[#F3E9D2] text-[#30204E]"
          >
            <Check className="w-4 h-4 text-[#5B3A92]" />
            <span>
              {isPlaced
                ? 'Em Jogo'
                : inSpecialTeam
                  ? 'No Especial (Remover)'
                  : 'No Time (Remover)'}
            </span>
          </button>
        ) : isSpecialCategory ? (
          <>
            <button
              type="button"
              disabled={!specialEligibility.allowed}
              title={!specialEligibility.allowed ? specialEligibility.reason : undefined}
              onClick={() => onToggleSpecialTeamMember(unit.instanceId)}
              className={`flex-1 min-h-[44px] px-2.5 rounded-xl text-xs font-display font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors border-2 border-[#30204E] ${
                specialEligibility.allowed
                  ? 'bg-[#0F766E] hover:bg-[#115E59] text-white'
                  : 'bg-[#E5E0D5] text-[#5E5370] cursor-not-allowed'
              }`}
            >
              <FieldStarIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Especial</span>
            </button>
            <button
              type="button"
              disabled={!teamEligibility.allowed}
              title={!teamEligibility.allowed ? teamEligibility.reason : undefined}
              onClick={() => onToggleTeamMember(unit.instanceId)}
              className={`min-h-[44px] px-2.5 rounded-xl text-xs font-display font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors border-2 border-[#30204E] ${
                teamEligibility.allowed
                  ? 'bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2]'
                  : 'bg-[#E5E0D5] text-[#5E5370] cursor-not-allowed'
              }`}
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Time</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={!teamEligibility.allowed}
            title={!teamEligibility.allowed ? teamEligibility.reason : undefined}
            onClick={() => onToggleTeamMember(unit.instanceId)}
            className={`flex-1 min-h-[44px] px-3 rounded-xl text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors border-2 border-[#30204E] ${
              !teamEligibility.allowed
                ? 'bg-[#E5E0D5] text-[#5E5370]'
                : 'bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2]'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>
              {!teamEligibility.allowed ? 'Limite atingido' : 'Escalar'}
            </span>
          </button>
        )}

        {isFirstCardForSpecies && !def.isCapturableArchetype && (
          <button
            type="button"
            disabled={!copyEligibility.allowed}
            onClick={() => onRecruitAllyCopy(def.id)}
            title={
              copyEligibility.allowed
                ? `Adicionar 2ª cópia de ${def.name} ao Banco (paga ${def.cost}₽ ao posicionar)`
                : copyEligibility.reason
            }
            className="min-h-[44px] px-2.5 rounded-xl bg-[#F3E9D2] hover:bg-[#FAF2E3] disabled:bg-[#E5E0D5] disabled:text-[#5E5370] text-[#30204E] text-xs font-display font-bold flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed border-2 border-[#30204E]"
          >
            <CopyPlus className="w-3.5 h-3.5 text-[#5B3A92]" />
            <span>
              {copyEligibility.allowed
                ? `+ Cópia (${speciesTotalCount}/${MAX_SPECIES_COPIES_IN_COLLECTION})`
                : `${speciesTotalCount}/${MAX_SPECIES_COPIES_IN_COLLECTION}`}
            </span>
          </button>
        )}

        {unit.starLevel < 3 && (
          xpUpgradeReady && onEvolveUnitByXp ? (
            <button
              type="button"
              onClick={() => onEvolveUnitByXp(unit.instanceId)}
              className="min-h-[44px] px-3 rounded-xl bg-[#E8A317] hover:bg-[#F2B93B] text-[#30204E] text-xs font-display font-bold flex items-center gap-1 cursor-pointer border-2 border-[#30204E]"
            >
              <FieldPromoteIcon className="w-4 h-4" />
              <span>Evoluir {unit.starLevel + 1}★ (XP · 0₽)</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={gold < promoteCost}
              onClick={() => onPromoteUnit(unit.instanceId)}
              className="min-h-[44px] px-3 rounded-xl bg-[#E8A317] hover:bg-[#F2B93B] disabled:bg-[#E5E0D5] disabled:text-[#5E5370] text-[#30204E] text-xs font-display font-bold flex items-center gap-1 cursor-pointer border-2 border-[#30204E]"
            >
              <FieldPromoteIcon className="w-4 h-4" />
              <span className="font-mono-num">{promoteCost}₽</span>
            </button>
          )
        )}

        {showStudio && (
          <button
            type="button"
            onClick={() => onOpenUnitInStudio(def.id)}
            className="min-h-[44px] px-3 rounded-xl bg-[#F6F4EF] hover:bg-[#FAF2E3] border-2 border-[#30204E] text-xs font-bold text-[#30204E] flex items-center gap-1 cursor-pointer"
          >
            <FieldStudioModelIcon className="w-3.5 h-3.5 text-[#5B3A92]" />
            <span>{hasCustomGlb ? '.GLB' : 'Estúdio'}</span>
          </button>
        )}
      </div>
    </article>
  );
};
