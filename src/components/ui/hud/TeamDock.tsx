import React from 'react';
import { Check } from 'lucide-react';
import { FieldCoinIcon, FieldStarIcon } from '../icons/FieldNotebookIcons';
import {
  LOW_HP_ALERT_RATIO,
  MAX_SPECIAL_TEAM_SLOTS,
  MAX_TEAM_SLOTS,
} from '../../../game/constants';
import { getCharacterDef, isUnitXpUpgradeReady } from '../../../game/rules';
import { CreatureImage } from '../../../game/creatureArt';
import { soundEngine } from '../../../audio/soundEngine';
import type { GuardianHealthRecord } from '../../../game/simulation/types';
import type { OwnedUnit, PlacedTower } from '../../../types/game';

interface TeamDockProps {
  teamUnitIds: string[];
  specialTeamUnitIds?: string[];
  ownedUnits: OwnedUnit[];
  placedTowers: PlacedTower[];
  unitHealthByInstanceId?: Record<string, GuardianHealthRecord>;
  selectedTeamUnitId: string | null;
  layout?: 'horizontal' | 'vertical';
  onSelectTeamUnit: (instanceId: string) => void;
}

export const TeamDock: React.FC<TeamDockProps> = ({
  teamUnitIds,
  specialTeamUnitIds = [],
  ownedUnits,
  placedTowers,
  unitHealthByInstanceId,
  selectedTeamUnitId,
  layout = 'horizontal',
  onSelectTeamUnit,
}) => {
  const isVertical = layout === 'vertical';
  const combinedActiveIds = [...teamUnitIds, ...specialTeamUnitIds];

  const [newlyReadyUnitIds, setNewlyReadyUnitIds] = React.useState<Record<string, boolean>>({});
  const prevReadyUnitIdsRef = React.useRef<Set<string>>(new Set());

  const triggerHaptic = (ms = 15) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore
    }
  };

  React.useEffect(() => {
    const currentReady = new Set<string>();
    ownedUnits.forEach((u) => {
      if (isUnitXpUpgradeReady(u)) {
        currentReady.add(u.instanceId);
      }
    });

    const justBecameReady: Record<string, boolean> = {};
    let hasNew = false;
    currentReady.forEach((id) => {
      if (!prevReadyUnitIdsRef.current.has(id)) {
        justBecameReady[id] = true;
        hasNew = true;
      }
    });

    prevReadyUnitIdsRef.current = currentReady;

    if (hasNew) {
      setNewlyReadyUnitIds((prev) => ({ ...prev, ...justBecameReady }));
      const timer = setTimeout(() => {
        setNewlyReadyUnitIds((prev) => {
          const next = { ...prev };
          Object.keys(justBecameReady).forEach((id) => delete next[id]);
          return next;
        });
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [ownedUnits]);

  const renderUnitSlot = (
    unitId: string | undefined,
    idx: number,
    isSpecialSlot: boolean,
  ) => {
    const unit = unitId
      ? ownedUnits.find((u) => u.instanceId === unitId)
      : undefined;
    const def = unit ? getCharacterDef(unit.characterId) : undefined;
    const placedTower = unit
      ? placedTowers.find((t) => t.unitInstanceId === unit.instanceId)
      : undefined;
    const isPlaced = Boolean(placedTower);
    const healthRec = unit ? unitHealthByInstanceId?.[unit.instanceId] : undefined;
    const isIncapacitated = Boolean(
      placedTower?.incapacitated ?? healthRec?.incapacitated,
    );
    const hpCurrent = placedTower?.hp ?? healthRec?.hp;
    const hpMax = placedTower?.maxHp ?? healthRec?.maxHp;
    const showHpBar =
      hpCurrent !== undefined &&
      hpMax !== undefined &&
      hpMax > 0 &&
      hpCurrent < hpMax;
    const hpRatio = showHpBar ? Math.max(0, Math.min(1, hpCurrent / hpMax)) : 1;
    const isSelected = Boolean(
      unit && selectedTeamUnitId === unit.instanceId,
    );

    const speciesTeamMatches = unit
      ? combinedActiveIds.filter((tid) => {
          const u = ownedUnits.find((ou) => ou.instanceId === tid);
          return u?.characterId === unit.characterId;
        })
      : [];
    const copyIndexInTeam =
      unit && speciesTeamMatches.length > 1
        ? speciesTeamMatches.indexOf(unit.instanceId) + 1
        : 0;
    const shieldCurrent = placedTower?.shield ?? healthRec?.shield ?? 0;
    const shieldMax = placedTower?.maxShield ?? healthRec?.maxShield ?? 0;
    const showShieldBar = shieldMax > 0 && shieldCurrent > 0;
    const shieldRatio = showShieldBar
      ? Math.max(0, Math.min(1, shieldCurrent / shieldMax))
      : 0;
    const xpUpgradeReady = Boolean(unit && isUnitXpUpgradeReady(unit));

    if (!unit || !def) {
      return (
        <div
          key={`${isSpecialSlot ? 'sp' : 'nm'}-empty-${idx}`}
          className={`${
            isSpecialSlot
              ? isVertical
                ? 'min-h-[54px] border-[#2DD4BF]/45 bg-[#1E2E3A]/45 text-[#5EEAD4]/60'
                : 'min-h-[26px] border-[#2DD4BF]/45 bg-[#1E2E3A]/55 text-[#5EEAD4]/65'
              : isVertical
                ? 'min-h-[72px] border-[#5B3A92]/60 bg-[#30204E]/40 text-[#B9A5E8]/40'
                : 'min-h-[60px] border-[#5B3A92]/60 bg-[#30204E]/40 text-[#B9A5E8]/40'
          } rounded-xl border border-dashed flex items-center justify-center text-[9.5px] font-mono select-none`}
        >
          {isSpecialSlot ? `E${idx + 1}` : '—'}
        </div>
      );
    }

    return (
      <button
        key={unit.instanceId}
        type="button"
        onClick={() => {
          triggerHaptic(15);
          soundEngine.playTap();
          onSelectTeamUnit(unit.instanceId);
        }}
        aria-pressed={isSelected}
        aria-label={`${def.name}${
          copyIndexInTeam > 0 ? ` cópia ${copyIndexInTeam}` : ''
        }${isSpecialSlot ? ' (espaço especial)' : ''}, ${
          isIncapacitated
            ? 'incapacitado'
            : isPlaced
              ? 'em campo'
              : `${def.cost} Ouro`
        }${xpUpgradeReady ? ', evolução por XP disponível' : ''}`}
        className={`relative rounded-xl border-2 flex flex-col items-center justify-between text-center transition-all cursor-pointer ${
          newlyReadyUnitIds[unit.instanceId] ? 'btd-flash-gold' : ''
        } ${
          isVertical
            ? isSpecialSlot
              ? 'min-h-[64px] p-1'
              : 'min-h-[74px] p-1.5'
            : isSpecialSlot
              ? 'min-h-[52px] min-w-[46px] px-1.5 py-1'
              : 'min-h-[64px] min-w-[46px] px-1.5 py-1'
        } ${
          isIncapacitated
            ? 'bg-[#26193E] border-rose-500/70 opacity-70 transition-opacity duration-300'
            : isSelected
              ? 'bg-[#E8A317]/25 border-[#E8A317] ring-2 ring-[#E8A317]/70 scale-[1.02] transition-transform duration-150'
              : isPlaced
                ? 'bg-[#30204E]/70 border-[#5B3A92]/70 opacity-75 hover:opacity-100'
                : isSpecialSlot
                  ? 'bg-[#173A3B] hover:bg-[#0F766E]/60 border-[#2DD4BF]/70'
                  : 'bg-[#30204E] hover:bg-[#5B3A92]/40 border-[#5B3A92]'
        }`}
      >
        <div className="relative flex items-center justify-center">
          <div className="rounded-full bg-[#F3E9D2] border border-[#201336] p-0.5 flex items-center justify-center overflow-hidden shadow-inner">
            <CreatureImage
              characterId={def.id}
              name={def.name}
              tipo="icone"
              size={isVertical ? (isSpecialSlot ? 32 : 40) : isSpecialSlot ? 28 : 34}
              fallbackColor={def.primaryColor}
              grayscale={isPlaced || isIncapacitated}
            />
          </div>
          {copyIndexInTeam > 0 && (
            <span className="absolute -top-0.5 -left-1.5 px-1 rounded bg-[#4F46E5] text-white text-[8px] font-mono font-bold shadow">
              #{copyIndexInTeam}
            </span>
          )}
          {xpUpgradeReady && (
            <span
              className={`absolute -bottom-0.5 -right-1.5 px-1 rounded bg-[#E8A317] text-[#30204E] border border-[#30204E] text-[8px] font-mono font-extrabold shadow transition-transform ${
                newlyReadyUnitIds[unit.instanceId] ? 'scale-110' : ''
              }`}
              title="Evolução por XP disponível"
            >
              ↑XP
            </span>
          )}
          {isPlaced && !isIncapacitated && (
            <span
              className="absolute -top-0.5 -right-1.5 w-4 h-4 rounded-full bg-[#E8A317] text-[#30204E] flex items-center justify-center shadow"
              title="Em campo"
            >
              <Check className="w-2.5 h-2.5 stroke-[3]" />
            </span>
          )}
          {isIncapacitated && (
            <span
              className="absolute -top-0.5 -right-1.5 px-1 rounded bg-rose-600 text-white text-[8px] font-mono font-bold shadow"
              title="Incapacitado até a próxima onda"
            >
              KO
            </span>
          )}
        </div>

        {(showHpBar || showShieldBar) && (
          <div className="w-full px-1 mt-0.5 space-y-0.5">
            {showShieldBar && (
              <div className="w-full h-1 rounded-full bg-slate-950/90 overflow-hidden">
                <div
                  className="h-full bg-[#93C5FD]"
                  style={{ width: `${Math.round(shieldRatio * 100)}%` }}
                />
              </div>
            )}
            {showHpBar && (
              <div className="w-full h-1 rounded-full bg-slate-950/90 overflow-hidden">
                <div
                  className={`h-full ${
                    isIncapacitated
                      ? 'bg-rose-600'
                      : hpRatio <= LOW_HP_ALERT_RATIO
                        ? 'bg-rose-500'
                        : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.round(hpRatio * 100)}%` }}
                />
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-center gap-0.5 text-amber-400 my-0.5">
          {Array.from({ length: unit.starLevel }).map((_, i) => (
            <FieldStarIcon key={i} className="w-2 h-2" />
          ))}
        </div>

        <div className="w-full leading-none space-y-1">
          <div className="text-[9px] min-[380px]:text-[10px] sm:text-[11px] font-display text-[#F3E9D2] tracking-normal font-bold whitespace-nowrap truncate">
            {def.name.split(' ')[0]}
          </div>
          <div
            className={`text-[10px] sm:text-[11.5px] font-mono-num flex items-center justify-center gap-0.5 ${
              isIncapacitated
                ? 'text-rose-400 font-bold'
                : isPlaced
                  ? 'text-[#B9A5E8]'
                  : 'text-[#E8A317] font-bold'
            }`}
          >
            {isIncapacitated ? (
              'Caído'
            ) : isPlaced ? (
              'Em jogo'
            ) : (
              <>
                <FieldCoinIcon className="w-2.5 h-2.5 shrink-0" />
                <span>{def.cost}</span>
              </>
            )}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className={isVertical ? 'flex flex-col gap-2' : 'flex flex-col gap-1'}>
      <div
        className={
          isVertical
            ? 'grid grid-cols-2 gap-1.5'
            : 'pointer-events-auto bg-[#3E2B63]/95 border-2 border-[#5B3A92] shadow-[3px_4px_0_#201336] rounded-2xl p-1.5 grid grid-cols-6 gap-1 sm:gap-1.5'
        }
        aria-label="Time ativo de 6 personagens"
      >
        {Array.from({ length: MAX_TEAM_SLOTS }).map((_, idx) =>
          renderUnitSlot(teamUnitIds[idx], idx, false),
        )}
      </div>

      {/* 3 Optional Special Team Slots (Elementares & Heróis) */}
      <div
        className={
          isVertical
            ? 'pt-1.5 border-t border-[#5B3A92]/80 space-y-1'
            : 'pointer-events-auto bg-[#30204E]/95 border-2 border-[#2DD4BF]/65 shadow-[2px_3px_0_#201336] rounded-xl px-1.5 py-1 space-y-1'
        }
        aria-label="Espaços especiais do time ativo"
      >
        <div className="flex items-center justify-between px-0.5 text-[9.5px] font-mono text-[#5EEAD4]">
          <span className="flex items-center gap-1 font-bold uppercase tracking-wider">
            <FieldStarIcon className="w-2.5 h-2.5" />
            <span>Especiais</span>
          </span>
          <span className="font-mono-num font-bold">
            {specialTeamUnitIds.length}/{MAX_SPECIAL_TEAM_SLOTS}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {Array.from({ length: MAX_SPECIAL_TEAM_SLOTS }).map((_, idx) =>
            renderUnitSlot(specialTeamUnitIds[idx], idx, true),
          )}
        </div>
      </div>
    </div>
  );
};
