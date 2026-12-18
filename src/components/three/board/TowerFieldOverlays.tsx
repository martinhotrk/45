import React from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { FieldStarIcon } from '../../ui/icons/FieldNotebookIcons';
import { LOW_HP_ALERT_RATIO } from '../../../game/constants';
import {
  getEffectiveActivatableKind,
  getEffectiveMaxEnergy,
  isPactarioContractEnabled,
} from '../../../game/rules';
import type { CharacterDef, OwnedUnit, PlacedTower } from '../../../types/game';

interface TowerFieldOverlaysProps {
  tower: PlacedTower;
  unit: OwnedUnit;
  def: CharacterDef;
  activeForms?: Record<string, number>;
  pactarioContractActive?: boolean;
}

export const TowerFieldOverlays: React.FC<TowerFieldOverlaysProps> = ({
  tower,
  unit,
  def,
  activeForms,
  pactarioContractActive = false,
}) => {
  const maxHp = Math.max(1, tower.maxHp);
  const towerHpRatio = Math.max(0, Math.min(1, tower.hp / maxHp));
  const shield = Math.max(0, tower.shield ?? 0);
  const maxShield = Math.max(0, tower.maxShield ?? 0);
  const shieldRatio =
    maxShield > 0 && shield > 0 ? Math.min(1, shield / maxShield) : 0;
  const isLowHp = !tower.incapacitated && towerHpRatio <= LOW_HP_ALERT_RATIO;
  const tauntTimer = tower.tauntTimer ?? 0;
  const tauntRadius = def.specialPower?.tauntRadius ?? 2.75;
  const effectiveMaxEnergy = getEffectiveMaxEnergy(unit, def, activeForms);
  const activatableKind = getEffectiveActivatableKind(unit, def);
  const gravityReady =
    !tower.incapacitated &&
    effectiveMaxEnergy > 0 &&
    (activatableKind === 'gravity_call' || activatableKind === 'lunar_anchor') &&
    tower.energy >= effectiveMaxEnergy &&
    (tower.specialCooldown ?? 0) <= 0;
  const lassoReady =
    !tower.incapacitated &&
    effectiveMaxEnergy > 0 &&
    (activatableKind === 'rescue_lasso' || activatableKind === 'impulse_ribbon') &&
    tower.energy >= effectiveMaxEnergy &&
    (tower.specialCooldown ?? 0) <= 0;
  const evadeFlash = !tower.incapacitated && (tower.evadeFlashTimer ?? 0) > 0;
  const isCamouflaged = !tower.incapacitated && (tower.camouflageTimer ?? 0) > 0;
  const hasCatalystBuff = !tower.incapacitated && (tower.catalystBuffTimer ?? 0) > 0;
  const hasImpulseBuff = !tower.incapacitated && (tower.impulseBuffTimer ?? 0) > 0;
  const hasBreezeShield =
    !tower.incapacitated &&
    (tower.breezeDeflectTimer ?? 0) > 0 &&
    (tower.breezeBlocksRemaining ?? 0) > 0;
  const hasDewMist =
    !tower.incapacitated &&
    (tower.dewMistTimer ?? 0) > 0 &&
    (tower.dewBlocksRemaining ?? 0) > 0;
  const isHatchShield =
    !tower.incapacitated &&
    (tower.hatchShieldTimer ?? 0) > 0 &&
    (tower.hatchBlocksRemaining ?? 0) > 0;
  const isSonicShell =
    !tower.incapacitated &&
    (tower.sonicShellTimer ?? 0) > 0 &&
    (tower.sonicBlocksRemaining ?? 0) > 0;
  const isWaxShield =
    !tower.incapacitated &&
    (tower.waxShieldTimer ?? 0) > 0 &&
    def.passiveTrait?.kind !== 'couraca_cratera';
  const shieldHaloColor = isWaxShield
    ? '#F5D033'
    : isHatchShield
      ? '#E8A317'
      : '#93C5FD';
  const hasCadenceDebuff =
    !tower.incapacitated && (tower.cadenceDebuffTimer ?? 0) > 0;
  const hasAuraInterference =
    !tower.incapacitated && (tower.auraInterferenceTimer ?? 0) > 0;
  const showPactarioSeal =
    def.id === 'pactario' &&
    isPactarioContractEnabled(unit, def) &&
    pactarioContractActive &&
    !tower.incapacitated;

  return (
    <>
      {showPactarioSeal && (
        <group>
          <mesh
            position={[0, 0.024, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={4}
          >
            <ringGeometry args={[0.47, 0.56, 28]} />
            <meshBasicMaterial
              color="#E8A317"
              transparent
              opacity={0.72}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh
            position={[0, 0.026, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={4}
          >
            <ringGeometry args={[0.37, 0.43, 24]} />
            <meshBasicMaterial
              color="#B9A5E8"
              transparent
              opacity={0.62}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {/* Translucent Barrier Dome & Ground Halo when Shield > 0 or Sonic/Hatch Dome active */}
      {(shield > 0 || isHatchShield || isSonicShell) && !tower.incapacitated && (
        <group>
          <mesh position={[0, 0.45, 0]} renderOrder={4}>
            <sphereGeometry
              args={[
                isSonicShell ? 0.64 : 0.56,
                isWaxShield ? 6 : 18,
                isWaxShield ? 6 : 14,
              ]}
            />
            <meshBasicMaterial
              color={isSonicShell && shield <= 0 ? '#67e8f9' : shieldHaloColor}
              transparent
              opacity={isWaxShield ? 0.2 : isSonicShell ? 0.16 : 0.22}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh
            position={[0, 0.02, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={4}
          >
            <ringGeometry args={[0.48, 0.57, isWaxShield ? 6 : 28]} />
            <meshBasicMaterial
              color={isSonicShell && shield <= 0 ? '#38bdf8' : shieldHaloColor}
              transparent
              opacity={0.78}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {/* Expanding Lunar Gravity Taunt Ring when Chamado da Gravidade is active */}
      {tauntTimer > 0 && !tower.incapacitated && (
        <mesh
          position={[0, 0.025, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={4}
        >
          <ringGeometry args={[tauntRadius * 0.9, tauntRadius, 36]} />
          <meshBasicMaterial
            color="#60A5FA"
            transparent
            opacity={0.45}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      <Html
        position={[0, 1.5, 0]}
        center
        distanceFactor={10}
        zIndexRange={[1, 5]}
        style={{ pointerEvents: 'none' }}
      >
        <div className="flex flex-col items-center gap-0.5 select-none">
          {!tower.incapacitated && (
            <div className="flex items-center gap-1">
              <div className="flex items-center gap-0.5 text-amber-400">
                {Array.from({ length: unit.starLevel }).map((_, i) => (
                  <FieldStarIcon key={i} className="w-2.5 h-2.5" />
                ))}
              </div>
              {gravityReady && (
                <span className="px-1 rounded bg-sky-500 text-[#201336] text-[8.5px] font-display font-bold border border-[#30204E] leading-tight">
                  {activatableKind === 'lunar_anchor' ? 'Âncora!' : 'Pulso!'}
                </span>
              )}
              {lassoReady && (
                <span className="px-1 rounded bg-teal-400 text-[#201336] text-[8.5px] font-display font-bold border border-[#30204E] leading-tight">
                  {activatableKind === 'impulse_ribbon' ? 'Impulso!' : 'Laço!'}
                </span>
              )}
              {evadeFlash && (
                <span className="px-1 rounded bg-teal-300 text-[#201336] text-[8.5px] font-display font-bold border border-[#30204E] leading-tight animate-bounce">
                  Desvio!
                </span>
              )}
              {isCamouflaged && (
                <span className="px-1 rounded bg-indigo-500/90 text-white text-[8px] font-display font-bold border border-[#30204E] leading-tight">
                  Camuflado
                </span>
              )}
              {hasCatalystBuff && (
                <span className="px-1 rounded bg-teal-400/90 text-[#201336] text-[8px] font-display font-bold border border-[#30204E] leading-tight">
                  Catalisador
                </span>
              )}
              {hasImpulseBuff && (
                <span className="px-1 rounded bg-rose-400/95 text-[#201336] text-[8px] font-display font-bold border border-[#30204E] leading-tight">
                  Impulso
                </span>
              )}
              {hasBreezeShield && (
                <span className="px-1 rounded bg-emerald-400/90 text-[#201336] text-[8px] font-display font-bold border border-[#30204E] leading-tight">
                  Brisa
                </span>
              )}
              {hasDewMist && (
                <span className="px-1 rounded bg-sky-200/95 text-[#201336] text-[8px] font-display font-bold border border-[#30204E] leading-tight">
                  Orvalho
                </span>
              )}
              {hasCadenceDebuff && (
                <span
                  className="px-1 rounded bg-[#30204E]/95 text-amber-300 text-[8px] font-mono-num font-bold border border-amber-400/70 leading-tight"
                  title="Pulso de Ruído: cadência reduzida"
                >
                  -20% Cad.
                </span>
              )}
              {hasAuraInterference && (
                <span
                  className="px-1 rounded bg-[#30204E]/95 text-violet-200 text-[8px] font-mono-num font-bold border border-violet-400/70 leading-tight"
                  title="Ruptura de Aura: bônus passivos locais reduzidos"
                >
                  Aura -40%
                </span>
              )}
              {isLowHp && (
                <span className="px-1 rounded bg-rose-600 text-white text-[9px] font-bold border border-[#30204E] leading-tight">
                  !
                </span>
              )}
            </div>
          )}

          {/* Shield Bar (Lunar or Golden Wax Shield) */}
          {shield > 0 && !tower.incapacitated && (
            <div
              className={`w-10 h-1 rounded-full bg-[#201336]/95 overflow-hidden border ${
                isWaxShield ? 'border-amber-200/80' : 'border-sky-200/70'
              }`}
            >
              <div
                className={`h-full transition-all duration-150 ${
                  isWaxShield ? 'bg-amber-300' : 'bg-sky-300'
                }`}
                style={{ width: `${Math.round(shieldRatio * 100)}%` }}
              />
            </div>
          )}

          {/* Guardian HP Bar (~4px thickness: h-1) */}
          <div className="w-10 h-1 rounded-full bg-[#201336]/95 overflow-hidden border border-[#B9A5E8]/35">
            <div
              className={`h-full transition-all duration-150 ${
                towerHpRatio > 0.55
                  ? 'bg-emerald-400'
                  : towerHpRatio > LOW_HP_ALERT_RATIO
                    ? 'bg-amber-400'
                    : 'bg-rose-500'
              }`}
              style={{ width: `${Math.round(towerHpRatio * 100)}%` }}
            />
          </div>

          {/* Guardian Special Energy Bar (only for guardians with special energy) */}
          {effectiveMaxEnergy > 0 && (
            <div className="w-9 h-1 rounded-full bg-[#201336]/95 overflow-hidden border border-[#B9A5E8]/25">
              <div
                className="h-full bg-cyan-400"
                style={{
                  width: `${Math.min(
                    100,
                    (tower.energy / effectiveMaxEnergy) * 100,
                  )}%`,
                }}
              />
            </div>
          )}
        </div>
      </Html>
    </>
  );
};
