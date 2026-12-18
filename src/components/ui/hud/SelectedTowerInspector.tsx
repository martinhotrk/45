import React, { useEffect, useRef, useState } from 'react';
import { LocateFixed, X } from 'lucide-react';
import {
  FieldGravityPulseIcon,
  FieldPromoteIcon,
  FieldRecallIcon,
  FieldRescueLassoIcon,
  FieldShieldIcon,
  FieldStarIcon,
} from '../icons/FieldNotebookIcons';
import {
  COFRELO_ECONOMY_CONFIG,
  PROMOTE_TIER2_COST,
  PROMOTE_TIER3_COST,
  TARGETING_LABELS,
  UNIT_CATEGORY_META,
  computeCofreloDividend,
  isSpecialUnitCategory,
} from '../../../game/constants';
import { EVOLVED_DOBRIM_CONFIG } from '../../../game/data/powerEvolutionsConfig';
import {
  computeEffectiveUnitStats,
  computeSupportAuraForSlot,
  getCharacterDef,
  getEffectiveActivatableKind,
  getEffectiveMaxEnergy,
  getEffectivePowerEvolution,
  getEffectiveSpecialPowerInfo,
  getUnitCategory,
  isCipoalhoV2Active,
  isPactarioContractEnabled,
  isUnitXpUpgradeReady,
} from '../../../game/rules';
import { CreatureImage } from '../../../game/creatureArt';
import type { RescueSelectionState } from '../../../game/useGameController';
import type {
  ActiveSynergy,
  OwnedUnit,
  PlacedTower,
  TargetingMode,
} from '../../../types/game';

interface SelectedTowerInspectorProps {
  selectedSlotId: string | null;
  placedTowers: PlacedTower[];
  ownedUnits: OwnedUnit[];
  synergies: ActiveSynergy[];
  gold: number;
  activeForms?: Record<string, number>;
  rescueSelection?: RescueSelectionState | null;
  eligibleRescueTargetIds?: string[];
  deferredPowerEvoIds?: string[];
  onPromoteTower: (slotId: string) => void;
  onEvolveUnitByXp?: (instanceId: string) => void;
  onChoosePowerEvolution?: (instanceId: string, evolutionId: string) => void;
  onDeferPowerEvolution?: (instanceId: string) => void;
  onReviewPowerEvolution?: (instanceId: string) => void;
  onActivateGravityCall: (slotId: string) => void;
  onStartRescueFlow?: (slotId: string) => void;
  onSelectRescueTarget?: (targetSlotId: string) => void;
  onCancelRescueFlow?: () => void;
  onSetTargeting: (slotId: string, mode: TargetingMode) => void;
  onRemoveTower: (slotId: string) => void;
  onFocusTower?: (slotId: string) => void;
  onClearSlotSelection: () => void;
}

const ALL_TARGETING: TargetingMode[] = ['first', 'strong', 'last', 'close'];

export const SelectedTowerInspector: React.FC<SelectedTowerInspectorProps> = ({
  selectedSlotId,
  placedTowers,
  ownedUnits,
  synergies,
  gold,
  activeForms,
  rescueSelection,
  eligibleRescueTargetIds = [],
  deferredPowerEvoIds,
  onPromoteTower,
  onEvolveUnitByXp,
  onChoosePowerEvolution,
  onDeferPowerEvolution,
  onReviewPowerEvolution,
  onActivateGravityCall,
  onStartRescueFlow,
  onSelectRescueTarget,
  onCancelRescueFlow,
  onSetTargeting,
  onRemoveTower,
  onFocusTower,
  onClearSlotSelection,
}) => {
  const [localDeferredPowerIds, setLocalDeferredPowerIds] = useState<string[]>([]);
  const [hpFlashing, setHpFlashing] = useState(false);
  const selectedTower = selectedSlotId
    ? placedTowers.find((t) => t.slotId === selectedSlotId)
    : undefined;
  const selectedTowerUnit = selectedTower
    ? ownedUnits.find((u) => u.instanceId === selectedTower.unitInstanceId)
    : undefined;
  const selectedTowerDef = selectedTower
    ? getCharacterDef(selectedTower.characterId)
    : undefined;
  const prevTowerHpRef = useRef<{ slotId: string; hp: number } | null>(null);

  useEffect(() => {
    if (!selectedTower) {
      prevTowerHpRef.current = null;
      setHpFlashing(false);
      return;
    }
    const prev = prevTowerHpRef.current;
    prevTowerHpRef.current = {
      slotId: selectedTower.slotId,
      hp: selectedTower.hp,
    };
    if (
      prev &&
      prev.slotId === selectedTower.slotId &&
      selectedTower.hp < prev.hp
    ) {
      setHpFlashing(true);
      const timer = setTimeout(() => setHpFlashing(false), 350);
      return () => clearTimeout(timer);
    }
    if (!prev || prev.slotId !== selectedTower.slotId) {
      setHpFlashing(false);
    }
  }, [selectedTower?.slotId, selectedTower?.hp]);

  if (!selectedTower || !selectedTowerDef || !selectedTowerUnit) {
    return null;
  }

  const category = getUnitCategory(selectedTowerDef);
  const categoryMeta = UNIT_CATEGORY_META[category];
  const speciesCopies = ownedUnits.filter(
    (u) => u.characterId === selectedTowerDef.id,
  );
  const copyIndex = speciesCopies.findIndex(
    (u) => u.instanceId === selectedTowerUnit.instanceId,
  );

  const selectedTowerAura = computeSupportAuraForSlot(
    selectedTower.slotId,
    placedTowers,
    ownedUnits,
  );
  const speedBuff =
    ((selectedTower.speedBuffTimer ?? 0) > 0
      ? (selectedTower.speedBuffAmount ?? 0)
      : 0) +
    ((selectedTower.catalystBuffTimer ?? 0) > 0
      ? (selectedTower.catalystBuffAmount ?? 0)
      : 0) +
    ((selectedTower.impulseBuffTimer ?? 0) > 0
      ? (selectedTower.impulseBuffAmount ?? 0)
      : 0);
  const cadenceDebuff =
    (selectedTower.cadenceDebuffTimer ?? 0) > 0
      ? (selectedTower.cadenceDebuffAmount ?? 0)
      : 0;
  const auraInterferenceTimer = Math.max(
    0,
    selectedTower.auraInterferenceTimer ?? 0,
  );
  const selectedTowerStats = computeEffectiveUnitStats(
    selectedTowerDef,
    selectedTowerUnit.starLevel,
    synergies,
    selectedTowerAura,
    speedBuff,
    cadenceDebuff,
  );
  const promoteCost =
    selectedTowerUnit.starLevel === 1
      ? PROMOTE_TIER2_COST
      : selectedTowerUnit.starLevel === 2
        ? PROMOTE_TIER3_COST
        : 0;
  const xpUpgradeReady = isUnitXpUpgradeReady(selectedTowerUnit);
  const effectiveDeferredIds = deferredPowerEvoIds ?? localDeferredPowerIds;
  const powerEvoDeferred = effectiveDeferredIds.includes(
    selectedTowerUnit.instanceId,
  );

  const shieldValue = Math.max(0, selectedTower.shield ?? 0);
  const maxShieldValue = Math.max(0, selectedTower.maxShield ?? 0);
  const hasCouracaPassive =
    selectedTowerDef.passiveTrait?.kind === 'couraca_cratera';
  const hasWaxShield =
    !hasCouracaPassive &&
    !selectedTower.incapacitated &&
    (selectedTower.waxShieldTimer ?? 0) > 0 &&
    shieldValue > 0;
  const specialInfo = getEffectiveSpecialPowerInfo(
    selectedTowerUnit,
    selectedTowerDef,
    activeForms,
  );
  const effectiveMaxEnergy = getEffectiveMaxEnergy(
    selectedTowerUnit,
    selectedTowerDef,
    activeForms,
  );
  const effectivePowerEvolution = getEffectivePowerEvolution(
    selectedTowerDef,
    activeForms,
  );
  const isCipoalhoV2 =
    selectedTowerDef.id === 'cipoalho' && isCipoalhoV2Active(activeForms);
  const activatableKind = getEffectiveActivatableKind(selectedTowerUnit, selectedTowerDef);
  const pactarioContractEnabled =
    selectedTowerDef.id === 'pactario' &&
    isPactarioContractEnabled(selectedTowerUnit);
  const hasElasticPassive =
    selectedTowerDef.passiveTrait?.kind === 'reflexo_elastico';
  const hasCofreloPassive =
    selectedTowerDef.passiveTrait?.kind === 'fundo_reserva';
  const projectedDividend = hasCofreloPassive
    ? computeCofreloDividend(gold, selectedTowerUnit.starLevel)
    : 0;
  const maxDividendCap =
    COFRELO_ECONOMY_CONFIG.maxInterestByStar[selectedTowerUnit.starLevel] ?? 8;
  const couracaCooldown = Math.max(0, selectedTower.couracaCooldown ?? 0);
  const passiveCooldown = Math.max(0, selectedTower.passiveCooldown ?? 0);
  const hasGravityOrAnchor =
    activatableKind === 'gravity_call' || activatableKind === 'lunar_anchor';
  const isLunarAnchor = activatableKind === 'lunar_anchor';
  const hasRescueOrImpulse =
    activatableKind === 'rescue_lasso' || activatableKind === 'impulse_ribbon';
  const isImpulseRibbon = activatableKind === 'impulse_ribbon';
  const specialCooldown = Math.max(0, selectedTower.specialCooldown ?? 0);
  const tauntTimer = Math.max(0, selectedTower.tauntTimer ?? 0);
  const gravityReady =
    hasGravityOrAnchor &&
    !selectedTower.incapacitated &&
    selectedTower.energy >= effectiveMaxEnergy &&
    specialCooldown <= 0;

  const rescueRange = isImpulseRibbon
    ? EVOLVED_DOBRIM_CONFIG.castRange
    : (selectedTowerDef.specialPower?.rescueRange ?? 2.95);
  const eligibleRescueTargets = hasRescueOrImpulse
    ? placedTowers.filter(
        (t) =>
          t.slotId !== selectedTower.slotId &&
          !t.incapacitated &&
          t.hp > 0 &&
          Math.hypot(t.x - selectedTower.x, t.z - selectedTower.z) <= rescueRange,
      )
    : [];
  const rescueReady =
    hasRescueOrImpulse &&
    !selectedTower.incapacitated &&
    selectedTower.energy >= effectiveMaxEnergy &&
    specialCooldown <= 0 &&
    eligibleRescueTargets.length > 0;
  const isRescueFlowActive =
    rescueSelection?.casterSlotId === selectedTower.slotId;
  const rescueTargetTower = isRescueFlowActive && rescueSelection?.targetSlotId
    ? placedTowers.find((t) => t.slotId === rescueSelection.targetSlotId)
    : undefined;

  const triggerHaptic = (ms = 15) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="pointer-events-auto bg-[#3E2B63]/95 border-2 border-[#5B3A92] shadow-[3px_4px_0_#201336] rounded-2xl p-3 sm:p-4 flex flex-col gap-2.5 w-full md:w-80 max-h-[calc(100dvh-6rem)] overflow-y-auto text-[#F3E9D2]"
      aria-label={`Inspetor de ${selectedTowerDef.name}`}
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="shrink-0 w-12 h-12 rounded-xl bg-[#F3E9D2] border-2 border-[#30204E] flex items-center justify-center overflow-hidden">
            <CreatureImage
              characterId={selectedTowerDef.id}
              name={selectedTowerDef.name}
              tipo="arte"
              size={44}
              fallbackColor={selectedTowerDef.primaryColor}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-display font-bold text-base text-[#F3E9D2] truncate">
                {selectedTowerDef.name}
                {speciesCopies.length > 1 && copyIndex >= 0
                  ? ` #${copyIndex + 1}`
                  : ''}
              </span>
              {isSpecialUnitCategory(category) && (
                <span
                  className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase text-white border border-white/25"
                  style={{ backgroundColor: categoryMeta.color }}
                >
                  {category === 'Heróis'
                    ? 'Herói'
                    : (selectedTowerDef.elementLabel ?? 'Elementar')}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#E8A317] font-mono font-semibold flex-wrap">
              <span
                className="inline-flex items-center gap-0.5"
                aria-label={`${selectedTowerUnit.starLevel} estrelas`}
              >
                {Array.from({ length: selectedTowerUnit.starLevel }).map((_, i) => (
                  <FieldStarIcon key={i} className="w-3 h-3" />
                ))}
              </span>
              <span className="text-[#B9A5E8]">·</span>
              <span className="text-[#B9A5E8] text-[10px]">
                {selectedTowerDef.roleLabel ?? selectedTowerDef.unitClass}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onFocusTower && (
            <button
              type="button"
              onClick={() => onFocusTower(selectedTower.slotId)}
              aria-label="Focar câmera no guardião (F)"
              title="Focar câmera no guardião (F)"
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-[#30204E] hover:bg-[#5B3A92] text-[#E8A317] border border-[#5B3A92] flex items-center justify-center cursor-pointer transition-colors"
            >
              <LocateFixed className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onCancelRescueFlow?.();
              onClearSlotSelection();
            }}
            aria-label="Fechar inspetor"
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-[#30204E] hover:bg-[#5B3A92] text-[#F3E9D2] border border-[#5B3A92] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Guardian HP, Shield (when applicable), and Special Energy — kept separate */}
      <div className={`rounded-xl bg-[#30204E]/90 border border-[#5B3A92] px-2.5 py-2 space-y-1.5 transition-all ${hpFlashing ? 'btd-flash-rose' : ''}`}>
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="font-bold text-[#F3E9D2]">VIDA</span>
          <span
            className={`font-mono-num font-bold ${
              selectedTower.incapacitated
                ? 'text-rose-400'
                : selectedTower.hp / Math.max(1, selectedTower.maxHp) <= 0.35
                  ? 'text-amber-300'
                  : 'text-emerald-300'
            }`}
          >
            {selectedTower.hp}/{selectedTower.maxHp}
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-slate-950/90 overflow-hidden border border-white/20">
          <div
            className={`h-full transition-all duration-150 ${
              selectedTower.incapacitated
                ? 'bg-rose-600'
                : selectedTower.hp / Math.max(1, selectedTower.maxHp) > 0.55
                  ? 'bg-emerald-400'
                  : selectedTower.hp / Math.max(1, selectedTower.maxHp) > 0.35
                    ? 'bg-amber-400'
                    : 'bg-rose-500'
            }`}
            style={{
              width: `${Math.round(
                (Math.max(0, selectedTower.hp) / Math.max(1, selectedTower.maxHp)) *
                  100,
              )}%`,
            }}
          />
        </div>

        {hasCouracaPassive && (maxShieldValue > 0 || shieldValue > 0) && (
          <div className="pt-0.5 space-y-1">
            <div className="flex items-center justify-between text-[10.5px] font-mono">
              <span className="font-bold text-[#93C5FD] flex items-center gap-1">
                <FieldShieldIcon className="w-3 h-3" />
                <span>ESCUDO LUNAR</span>
              </span>
              <span className="font-mono-num font-bold text-[#93C5FD]">
                {shieldValue}/{maxShieldValue}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-950/90 overflow-hidden border border-sky-300/30">
              <div
                className="h-full bg-[#93C5FD] transition-all duration-150"
                style={{
                  width: `${
                    maxShieldValue > 0
                      ? Math.round(
                          (Math.min(shieldValue, maxShieldValue) /
                            maxShieldValue) *
                            100,
                        )
                      : 0
                  }%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-[#B9A5E8]">
              <span>{selectedTowerDef.passiveTrait?.name}</span>
              <span className="font-mono-num text-[#93C5FD]">
                {couracaCooldown > 0
                  ? `Recarga ${couracaCooldown.toFixed(1)}s`
                  : 'Pronta'}
              </span>
            </div>
          </div>
        )}

        {hasWaxShield && (
          <div className="pt-0.5 space-y-1">
            <div className="flex items-center justify-between text-[10.5px] font-mono">
              <span className="font-bold text-[#F5D033] flex items-center gap-1">
                <FieldShieldIcon className="w-3 h-3" />
                <span>ESCUDO DE CERA</span>
              </span>
              <span className="font-mono-num font-bold text-[#F5D033]">
                {shieldValue}/{maxShieldValue} · {(selectedTower.waxShieldTimer ?? 0).toFixed(1)}s
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-950/90 overflow-hidden border border-amber-300/40">
              <div
                className="h-full bg-[#F5D033] transition-all duration-150"
                style={{
                  width: `${
                    maxShieldValue > 0
                      ? Math.round((Math.min(shieldValue, maxShieldValue) / maxShieldValue) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Special Power & Optional Evolution Selector */}
      <div className="rounded-xl bg-[#30204E]/80 border border-[#5B3A92] px-2.5 py-2 space-y-1.5 text-[11px]">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="font-display font-bold text-[#F3E9D2]">
            Especial: {specialInfo.specialAttackName}
          </span>
          {specialInfo.isEvolved && (
            <span className="px-1.5 py-0.5 rounded bg-[#E8A317] text-[#30204E] text-[9.5px] font-mono font-bold uppercase">
              Evoluído
            </span>
          )}
        </div>
        <p className="text-[#D8CEF0] leading-snug">{specialInfo.specialDescription}</p>
        {specialInfo.isEvolved && specialInfo.replacesPowerName && (
          <p className="text-[10px] font-mono text-[#B9A5E8]">
            Substituiu: {specialInfo.replacesPowerName}
          </p>
        )}
        {effectivePowerEvolution && !specialInfo.isEvolved && onChoosePowerEvolution && (
          <div className="pt-1 border-t border-[#5B3A92]/70 space-y-1.5">
            {powerEvoDeferred ? (
              <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono text-[#B9A5E8]">
                <span>Evolução de poder adiada (atual mantido)</span>
                <button
                  type="button"
                  onClick={() => {
                    if (onReviewPowerEvolution) {
                      onReviewPowerEvolution(selectedTowerUnit.instanceId);
                    } else {
                      setLocalDeferredPowerIds((prev) =>
                        prev.filter((id) => id !== selectedTowerUnit.instanceId),
                      );
                    }
                  }}
                  className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[#30204E] hover:bg-[#5B3A92]/50 text-[#E8A317] border border-[#5B3A92] font-bold cursor-pointer"
                >
                  Rever
                </button>
              </div>
            ) : (
              <>
                <div className="text-[10px] font-mono text-[#E8A317] font-bold uppercase">
                  Evolução Opcional (substitui {effectivePowerEvolution.replacesPowerName})
                </div>
                <p className="text-[10.5px] text-[#F3E9D2]/90 leading-snug">
                  {effectivePowerEvolution.description}
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(20);
                      onChoosePowerEvolution(
                        selectedTowerUnit.instanceId,
                        effectivePowerEvolution.id,
                      );
                    }}
                    className="flex-1 min-h-[44px] px-3 py-1.5 rounded-xl bg-[#E8A317] hover:bg-[#F2B93B] text-[#30204E] font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer border-2 border-[#F3E9D2] shadow-[2px_2px_0_#201336]"
                  >
                    <span>Evoluir para {effectivePowerEvolution.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(15);
                      if (onDeferPowerEvolution) {
                        onDeferPowerEvolution(selectedTowerUnit.instanceId);
                      } else {
                        setLocalDeferredPowerIds((prev) =>
                          prev.includes(selectedTowerUnit.instanceId)
                            ? prev
                            : [...prev, selectedTowerUnit.instanceId],
                        );
                      }
                    }}
                    className="min-h-[44px] px-2.5 py-1.5 rounded-xl bg-[#30204E] hover:bg-[#5B3A92]/50 text-[#F3E9D2] font-display font-bold text-xs cursor-pointer border border-[#5B3A92]"
                  >
                    Adiar
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Activatable Gravity Call / Âncora Lunar Button (Lunálito) */}
      {hasGravityOrAnchor && (
        <button
          type="button"
          disabled={!gravityReady}
          onClick={() => {
            triggerHaptic(20);
            onActivateGravityCall(selectedTower.slotId);
          }}
          className={`w-full min-h-[44px] px-3 py-2 rounded-xl border-2 font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
            gravityReady
              ? isLunarAnchor
                ? 'bg-[#B9A5E8] hover:bg-[#D1C4F3] text-[#201336] border-[#F3E9D2] shadow-[2px_2px_0_#201336] cursor-pointer'
                : 'bg-[#93C5FD] hover:bg-[#BFDBFE] text-[#201336] border-[#F3E9D2] shadow-[2px_2px_0_#201336] cursor-pointer'
              : 'bg-[#30204E] text-[#B9A5E8] border-[#5B3A92] cursor-not-allowed opacity-80'
          }`}
        >
          <FieldGravityPulseIcon className="w-4 h-4 shrink-0" />
          <span>
            {tauntTimer > 0 && !isLunarAnchor
              ? `Chamado ativo (${tauntTimer.toFixed(1)}s)`
              : specialCooldown > 0
                ? `${isLunarAnchor ? 'Âncora' : 'Chamado'} em recarga (${specialCooldown.toFixed(1)}s)`
                : gravityReady
                  ? isLunarAnchor
                    ? 'Ativar Âncora Lunar'
                    : 'Ativar Chamado da Gravidade'
                  : `${isLunarAnchor ? 'Âncora' : 'Chamado'} (${Math.floor(selectedTower.energy)}/${effectiveMaxEnergy})`}
          </span>
        </button>
      )}

      {/* Activatable Rescue Lasso / Fita de Impulso Flow (Dobrim) */}
      {hasRescueOrImpulse && !isRescueFlowActive && (
        <button
          type="button"
          disabled={!rescueReady}
          onClick={() => {
            triggerHaptic(15);
            onStartRescueFlow?.(selectedTower.slotId);
          }}
          className={`w-full min-h-[44px] px-3 py-2 rounded-xl border-2 font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
            rescueReady
              ? isImpulseRibbon
                ? 'bg-[#FB7185] hover:bg-[#FDA4AF] text-[#201336] border-[#F3E9D2] shadow-[2px_2px_0_#201336] cursor-pointer'
                : 'bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#201336] border-[#F3E9D2] shadow-[2px_2px_0_#201336] cursor-pointer'
              : 'bg-[#30204E] text-[#B9A5E8] border-[#5B3A92] cursor-not-allowed opacity-80'
          }`}
        >
          <FieldRescueLassoIcon className="w-4 h-4 shrink-0" />
          <span>
            {specialCooldown > 0
              ? `${isImpulseRibbon ? 'Fita' : 'Laço'} em recarga (${specialCooldown.toFixed(1)}s)`
              : selectedTower.energy < effectiveMaxEnergy
                ? `${isImpulseRibbon ? 'Fita' : 'Laço'} (${Math.floor(selectedTower.energy)}/${effectiveMaxEnergy})`
                : eligibleRescueTargets.length === 0
                  ? 'Sem aliado ao alcance'
                  : isImpulseRibbon
                    ? 'Ativar Fita de Impulso'
                    : 'Ativar Laço de Resgate'}
          </span>
        </button>
      )}

      {hasRescueOrImpulse && isRescueFlowActive && (
        <div
          className={`rounded-xl border-2 p-2.5 space-y-2 ${
            isImpulseRibbon
              ? 'bg-[#4C0519]/90 border-[#FB7185]'
              : 'bg-[#134E4A]/90 border-[#2DD4BF]'
          }`}
        >
          {isImpulseRibbon ? (
            <>
              <div className="text-[11px] font-display font-bold text-[#F3E9D2]">
                Escolha 1 aliado próximo no tabuleiro ou abaixo para impulsionar:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {placedTowers
                  .filter((t) => eligibleRescueTargetIds.includes(t.slotId))
                  .map((ally) => {
                    const allyDef = getCharacterDef(ally.characterId);
                    return (
                      <button
                        key={ally.slotId}
                        type="button"
                        onClick={() => {
                          triggerHaptic(15);
                          onSelectRescueTarget?.(ally.slotId);
                        }}
                        className="min-h-[44px] px-2.5 rounded-lg bg-[#FB7185] hover:bg-[#FDA4AF] text-[#201336] font-display font-bold text-[11px] cursor-pointer border border-[#201336]"
                      >
                        {allyDef.name} ({ally.hp}/{ally.maxHp})
                      </button>
                    );
                  })}
              </div>
            </>
          ) : !rescueSelection?.targetSlotId ? (
            <>
              <div className="text-[11px] font-display font-bold text-[#F3E9D2]">
                Passo 1/2: Escolha um aliado próximo no tabuleiro ou abaixo:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {placedTowers
                  .filter((t) => eligibleRescueTargetIds.includes(t.slotId))
                  .map((ally) => {
                    const allyDef = getCharacterDef(ally.characterId);
                    return (
                      <button
                        key={ally.slotId}
                        type="button"
                        onClick={() => {
                          triggerHaptic(15);
                          onSelectRescueTarget?.(ally.slotId);
                        }}
                        className="min-h-[44px] px-3 rounded-lg bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#201336] font-display font-bold text-[11px] cursor-pointer border border-[#201336]"
                      >
                        {allyDef.name} ({ally.hp}/{ally.maxHp})
                      </button>
                    );
                  })}
              </div>
            </>
          ) : (
            <div className="text-[11px] font-display font-bold text-[#5EEAD4] leading-snug">
              Passo 2/2: Toque em um tile verde livre no mapa para resgatar{' '}
              <span className="text-[#F3E9D2]">
                {rescueTargetTower
                  ? getCharacterDef(rescueTargetTower.characterId).name
                  : 'o aliado'}
              </span>
              .
            </div>
          )}
          <div className="flex items-center gap-1.5">
            {!isImpulseRibbon && rescueSelection?.targetSlotId && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(15);
                  onStartRescueFlow?.(selectedTower.slotId);
                }}
                className="flex-1 min-h-[44px] px-2.5 rounded-lg bg-[#30204E] hover:bg-[#5B3A92] text-[#F3E9D2] text-[11px] font-bold cursor-pointer border border-[#5B3A92]"
              >
                Trocar alvo
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                triggerHaptic(15);
                onCancelRescueFlow?.();
              }}
              className="flex-1 min-h-[44px] px-2.5 rounded-lg bg-rose-900/70 hover:bg-rose-800 text-[#F3E9D2] text-[11px] font-bold cursor-pointer border border-rose-400/50"
            >
              {isImpulseRibbon ? 'Cancelar impulso' : 'Cancelar resgate'}
            </button>
          </div>
        </div>
      )}

      {/* Active Combat States, Buffs, Debuffs & Special Readiness */}
      {(((selectedTower.camouflageTimer ?? 0) > 0 && !selectedTower.incapacitated) ||
        ((selectedTower.catalystBuffTimer ?? 0) > 0 && !selectedTower.incapacitated) ||
        (hasElasticPassive && Boolean(selectedTowerDef.passiveTrait)) ||
        (hasCofreloPassive && Boolean(selectedTowerDef.passiveTrait)) ||
        (cadenceDebuff > 0 && !selectedTower.incapacitated) ||
        (auraInterferenceTimer > 0 && !selectedTower.incapacitated) ||
        ((selectedTower.hatchShieldTimer ?? 0) > 0 &&
          (selectedTower.hatchBlocksRemaining ?? 0) > 0 &&
          !selectedTower.incapacitated) ||
        ((selectedTower.sonicShellTimer ?? 0) > 0 &&
          (selectedTower.sonicBlocksRemaining ?? 0) > 0 &&
          !selectedTower.incapacitated) ||
        ((selectedTower.breezeDeflectTimer ?? 0) > 0 &&
          (selectedTower.breezeBlocksRemaining ?? 0) > 0 &&
          !selectedTower.incapacitated) ||
        ((selectedTower.dewMistTimer ?? 0) > 0 &&
          (selectedTower.dewBlocksRemaining ?? 0) > 0 &&
          !selectedTower.incapacitated) ||
        ((selectedTower.impulseBuffTimer ?? 0) > 0 && !selectedTower.incapacitated) ||
        selectedTower.incapacitated ||
        effectiveMaxEnergy > 0 ||
        isCipoalhoV2 ||
        selectedTowerDef.id === 'pactario') && (
        <div className="rounded-xl bg-[#30204E]/80 border border-[#5B3A92] px-2.5 py-2 space-y-1">
          {(selectedTower.camouflageTimer ?? 0) > 0 && !selectedTower.incapacitated && (
            <div className="flex items-center justify-between text-[10px] font-mono text-indigo-300 pt-0.5">
              <span>Camuflagem Ativa</span>
              <span className="font-mono-num font-bold">
                {(selectedTower.camouflageTimer ?? 0).toFixed(1)}s
              </span>
            </div>
          )}

        {(selectedTower.catalystBuffTimer ?? 0) > 0 && !selectedTower.incapacitated && (
          <div className="flex items-center justify-between text-[10px] font-mono text-emerald-300 pt-0.5">
            <span>Catalisador de Bancada</span>
            <span className="font-mono-num font-bold">
              +{Math.round((selectedTower.catalystBuffAmount ?? 0) * 100)}% vel. ({(selectedTower.catalystBuffTimer ?? 0).toFixed(1)}s)
            </span>
          </div>
        )}

        {hasElasticPassive && selectedTowerDef.passiveTrait && (
          <div className="flex items-center justify-between text-[10px] font-mono text-[#5EEAD4] pt-0.5">
            <span>Passiva · {selectedTowerDef.passiveTrait.name}</span>
            <span className="font-mono-num font-bold">
              {passiveCooldown > 0
                ? `Recarga ${passiveCooldown.toFixed(1)}s`
                : 'Pronta'}
            </span>
          </div>
        )}

        {hasCofreloPassive && selectedTowerDef.passiveTrait && (
          <div className="flex flex-wrap items-center justify-between text-[10px] font-mono text-[#E8A317] pt-0.5 gap-x-2 gap-y-0.5">
            <span>Passiva · {selectedTowerDef.passiveTrait.name}</span>
            <span className="font-mono-num font-bold whitespace-nowrap">
              {selectedTower.incapacitated
                ? 'Suspensa (incapacitado)'
                : `+${projectedDividend} / máx ${maxDividendCap} Ouro · +${COFRELO_ECONOMY_CONFIG.captureBonusGold}/cap`}
            </span>
          </div>
        )}

        {cadenceDebuff > 0 && !selectedTower.incapacitated && (
          <div className="flex items-center justify-between text-[10px] font-mono text-amber-300 pt-0.5">
            <span>Pulso de Ruído · Cadência</span>
            <span className="font-mono-num font-bold">
              -{Math.round(cadenceDebuff * 100)}% ({(selectedTower.cadenceDebuffTimer ?? 0).toFixed(1)}s)
            </span>
          </div>
        )}

        {auraInterferenceTimer > 0 && !selectedTower.incapacitated && (
          <div className="flex items-center justify-between text-[10px] font-mono text-[#c4b5fd] pt-0.5">
            <span>Ruptura de Aura · Passivas locais</span>
            <span className="font-mono-num font-bold">
              -{Math.round((selectedTower.auraInterferenceAmount ?? 0.4) * 100)}% ({auraInterferenceTimer.toFixed(1)}s)
            </span>
          </div>
        )}

        {(selectedTower.hatchShieldTimer ?? 0) > 0 &&
          (selectedTower.hatchBlocksRemaining ?? 0) > 0 &&
          !selectedTower.incapacitated && (
            <div className="flex items-center justify-between text-[10px] font-mono text-[#FACC15] pt-0.5">
              <span>Escotilha Blindada</span>
              <span className="font-mono-num font-bold">
                {selectedTower.hatchBlocksRemaining} bloq. ({(selectedTower.hatchShieldTimer ?? 0).toFixed(1)}s)
              </span>
            </div>
          )}

        {(selectedTower.sonicShellTimer ?? 0) > 0 &&
          (selectedTower.sonicBlocksRemaining ?? 0) > 0 &&
          !selectedTower.incapacitated && (
            <div className="flex items-center justify-between text-[10px] font-mono text-[#67E8F9] pt-0.5">
              <span>Casco Ressonante</span>
              <span className="font-mono-num font-bold">
                {selectedTower.sonicBlocksRemaining} proj. ({(selectedTower.sonicShellTimer ?? 0).toFixed(1)}s)
              </span>
            </div>
          )}

        {(selectedTower.breezeDeflectTimer ?? 0) > 0 &&
          (selectedTower.breezeBlocksRemaining ?? 0) > 0 &&
          !selectedTower.incapacitated && (
            <div className="flex items-center justify-between text-[10px] font-mono text-[#6EE7B7] pt-0.5">
              <span>Brisa de Desvio</span>
              <span className="font-mono-num font-bold">
                {selectedTower.breezeBlocksRemaining} desvio ({(selectedTower.breezeDeflectTimer ?? 0).toFixed(1)}s)
              </span>
            </div>
          )}

        {(selectedTower.dewMistTimer ?? 0) > 0 &&
          (selectedTower.dewBlocksRemaining ?? 0) > 0 &&
          !selectedTower.incapacitated && (
            <div className="flex items-center justify-between text-[10px] font-mono text-[#7DD3FC] pt-0.5">
              <span>Nuvem de Orvalho</span>
              <span className="font-mono-num font-bold">
                {selectedTower.dewBlocksRemaining} bloq. ({(selectedTower.dewMistTimer ?? 0).toFixed(1)}s)
              </span>
            </div>
          )}

        {(selectedTower.impulseBuffTimer ?? 0) > 0 && !selectedTower.incapacitated && (
          <div className="flex items-center justify-between text-[10px] font-mono text-[#FDA4AF] pt-0.5">
            <span>Fita de Impulso</span>
            <span className="font-mono-num font-bold">
              +{Math.round((selectedTower.impulseBuffAmount ?? 0) * 100)}% vel. ({(selectedTower.impulseBuffTimer ?? 0).toFixed(1)}s)
            </span>
          </div>
        )}

        {(selectedTower.incapacitated ||
          effectiveMaxEnergy > 0 ||
          isCipoalhoV2 ||
          selectedTowerDef.id === 'pactario') && (
          <div className="flex items-center justify-between text-[10px] font-mono-num text-[#B9A5E8] pt-0.5">
            <span>
              {selectedTower.incapacitated
                ? 'Incapacitado · volta na próxima onda'
                : effectiveMaxEnergy > 0
                  ? `Energia Especial: ${Math.floor(selectedTower.energy)}/${effectiveMaxEnergy}`
                  : isCipoalhoV2
                    ? specialCooldown > 0
                      ? `${specialInfo.specialAttackName}: Recarga ${specialCooldown.toFixed(1)}s`
                      : `${specialInfo.specialAttackName}: Pronto (recarga 10s)`
                    : pactarioContractEnabled
                      ? 'Ataque Básico: Selo de Tinta · Contratos em campo'
                      : 'Ataque Básico: Selo de Tinta'}
            </span>
          </div>
        )}
        </div>
      )}
      {/* Target Priority Selector */}
      <div className="flex flex-col gap-1.5 pt-0.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] text-[#B9A5E8] font-bold uppercase tracking-wider">
            PRIORIDADE DE ALVO
          </span>
          <span className="font-mono-num text-[10px] text-[#F3E9D2]">
            Dano {selectedTowerStats.damage} · {selectedTowerStats.attackSpeed}/s · {selectedTowerStats.range}m
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 gap-1.5">
          {ALL_TARGETING.map((tp) => {
            const isActive = selectedTower.targeting === tp;
            return (
              <button
                key={tp}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  triggerHaptic(15);
                  onSetTargeting(selectedTower.slotId, tp);
                }}
                className={`min-h-[44px] py-1.5 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                  isActive
                    ? 'bg-[#5B3A92] text-[#F3E9D2] border-[#F3E9D2]'
                    : 'bg-[#30204E] text-[#B9A5E8] border-[#5B3A92] hover:bg-[#5B3A92]/40'
                }`}
              >
                {TARGETING_LABELS[tp]}
              </button>
            );
          })}
        </div>

        {selectedTowerUnit.starLevel < 3 && (
          <div className="rounded-xl bg-[#30204E]/80 border border-[#5B3A92] px-2.5 py-1.5 text-[11px] font-mono text-[#B9A5E8] flex items-center justify-between gap-2">
            <span className="uppercase tracking-wider">
              {xpUpgradeReady ? 'XP PRONTO' : `XP ${selectedTowerUnit.xp}/${selectedTowerUnit.xpToNext}`}
            </span>
            <span className="font-mono-num text-[#F3E9D2]">
              {xpUpgradeReady
                ? `Evoluir ${selectedTowerUnit.starLevel + 1}★: 0 Ouro`
                : `Ouro: ${promoteCost}`}
            </span>
          </div>
        )}
      </div>

      {/* Promote & Recall Actions */}
      <div className="grid grid-cols-3 gap-2 pt-0.5">
        {selectedTowerUnit.starLevel < 3 ? (
          xpUpgradeReady && onEvolveUnitByXp ? (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(20);
                onEvolveUnitByXp(selectedTowerUnit.instanceId);
              }}
              className="col-span-2 min-h-[44px] px-3 py-2 rounded-xl bg-[#E8A317] hover:bg-[#F2B93B] text-[#30204E] font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer border-2 border-[#F3E9D2] shadow-[2px_2px_0_#201336] transition-transform active:translate-x-[1px] active:translate-y-[1px]"
            >
              <FieldPromoteIcon className="w-4 h-4 shrink-0" />
              <span>
                Evoluir {selectedTowerUnit.starLevel + 1}★ (XP · 0 Ouro)
              </span>
            </button>
          ) : (
            <button
              type="button"
              disabled={gold < promoteCost}
              onClick={() => {
                triggerHaptic(20);
                onPromoteTower(selectedTower.slotId);
              }}
              className="col-span-2 min-h-[44px] px-3 py-2 rounded-xl bg-[#E8A317] hover:bg-[#F2B93B] disabled:bg-white/10 disabled:text-white/40 text-[#30204E] font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer border-2 border-[#F3E9D2] shadow-[2px_2px_0_#201336] transition-transform active:translate-x-[1px] active:translate-y-[1px]"
            >
              <FieldPromoteIcon className="w-4 h-4 shrink-0" />
              <span>
                Promover {selectedTowerUnit.starLevel + 1}★ ({promoteCost} Ouro)
              </span>
            </button>
          )
        ) : (
          <div className="col-span-2 min-h-[44px] px-3 rounded-xl bg-[#5B3A92]/50 border-2 border-[#5B3A92] text-[#E8A317] font-display font-bold text-xs flex items-center justify-center">
            Nível Máximo (3★)
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            triggerHaptic(15);
            onRemoveTower(selectedTower.slotId);
          }}
          className="col-span-1 min-h-[44px] px-2.5 py-2 rounded-xl bg-[#30204E] hover:bg-rose-900/60 text-[#F3E9D2] border-2 border-[#5B3A92] font-display font-bold text-xs flex items-center justify-center gap-1 cursor-pointer transition-colors"
          title="Recolher unidade para o time"
        >
          <FieldRecallIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Recolher</span>
        </button>
      </div>
    </div>
  );
};
