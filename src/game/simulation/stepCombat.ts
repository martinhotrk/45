import {
  applySpecialPowerOnHit,
  applyUnitXp,
  applyWetState,
  clearVineLink,
  computeActiveSynergies,
  computeDamageAgainstEnemy,
  computeEffectiveUnitStats,
  computeSupportAuraForSlot,
  createCascalhoFragments,
  detonateCocoonBurst,
  getAttackEffectiveness,
  getCharacterDef,
  getEffectiveActivatableKind,
  getEffectiveMaxEnergy,
  getEffectiveSlowForEnemy,
  isEnemyKindCapturable,
  isLamparimV2Active,
  isPowerEvolutionActive,
  onEnemyDamagedByNonRecursiveSource,
  resolveEscudecoShieldBlock,
  resolveWetElementalReaction,
  selectTargetEnemy,
  tryCastCipoalhoV2Power,
} from '../rules';
import type {
  CharacterDef,
  EnemyInstance,
  ProjectileInstance,
} from '../../types/game';
import { PACTARIO_ID } from '../data/pactarioConfig';
import { syncContractState } from '../actions/contractActions';
import { pushParticleBurst } from './particles';
import { pushPowerVfx } from './powerVfx';
import type { SimState, SimStepCallbacks } from './types';

function resolveProjectileKind(
  def: CharacterDef,
  isSpecial: boolean,
): ProjectileInstance['kind'] {
  if (def.id === 'cipoalho') return isSpecial ? 'spores' : 'orb';
  if (def.id === 'conchelo') return 'chime';
  if (def.id === 'zunzal') return 'bolt';
  if (def.id === 'bumbatu') return 'drum';
  if (def.id === 'quartzico') return 'prism';
  if (def.id === 'birutim') return 'gale';
  if (def.id === 'nevoar') return 'veil';
  if (def.id === 'potira') return 'arrow';
  if (def.id === 'melirio') return 'bee_swarm';
  if (def.id === 'marulhinho') return 'water_jet';
  if (def.id === 'alquimista') return 'flask';
  if (def.id === 'penumbrim') return 'dart';
  return 'orb';
}

export function recordEnemyDamageSource(
  enemy: EnemyInstance,
  unitInstanceId?: string,
): void {
  if (!unitInstanceId) return;
  if (!enemy.damagedByUnitIds) {
    enemy.damagedByUnitIds = [unitInstanceId];
    return;
  }
  if (!enemy.damagedByUnitIds.includes(unitInstanceId)) {
    enemy.damagedByUnitIds.push(unitInstanceId);
  }
}

export function awardEnemyKill(
  s: SimState,
  enemy: EnemyInstance,
  callbacks: SimStepCallbacks,
): void {
  s.gold += enemy.rewardGold;
  if (
    (!s.activeContract || s.activeContract.resolved) &&
    s.placedTowers.some((t) => t.characterId === PACTARIO_ID)
  ) {
    syncContractState(s);
  }
  if (enemy.rewardXp <= 0) return;
  const attackerIds = enemy.damagedByUnitIds ?? [];
  if (attackerIds.length === 0) return;

  const eligibleTowers = s.placedTowers.filter(
    (t) => !t.incapacitated && attackerIds.includes(t.unitInstanceId),
  );
  if (eligibleTowers.length === 0) return;

  const xpEach = Math.max(
    3,
    Math.round(enemy.rewardXp / eligibleTowers.length),
  );
  for (const tower of eligibleTowers) {
    const uIdx = s.ownedUnits.findIndex(
      (u) => u.instanceId === tower.unitInstanceId,
    );
    if (uIdx < 0) continue;
    const { updated, unlockedUpgrade } = applyUnitXp(
      s.ownedUnits[uIdx],
      xpEach,
    );
    s.ownedUnits[uIdx] = updated;
    if (unlockedUpgrade) {
      callbacks.onXpUpgradeReady?.(updated);
    }
  }
}

export function triggerEnemyFaint(
  s: SimState,
  enemy: EnemyInstance,
  callbacks: SimStepCallbacks,
  allowFireflyBurst = true,
): void {
  if (enemy.fainting) return;
  enemy.fainting = true;
  enemy.faintTimer = 0.55;
  enemy.healPhase = 'idle';
  enemy.healTargetEnemyId = null;
  enemy.healTimer = 0;
  clearVineLink(s, enemy);
  detonateCocoonBurst(s, enemy, callbacks, (killed) => {
    triggerEnemyFaint(s, killed, callbacks, allowFireflyBurst);
  });
  callbacks.onFaint?.();
  awardEnemyKill(s, enemy, callbacks);
  pushParticleBurst(s, {
    idPrefix: 'pt-faint',
    x: enemy.x,
    y: enemy.y + 0.4,
    z: enemy.z,
    color: enemy.primaryColor,
    duration: 0.55,
    scale: 1.25,
    kind: 'faint',
  });

  if (
    enemy.kind === 'splitter' &&
    !enemy.captured &&
    !enemy.isFragment
  ) {
    const fragments = createCascalhoFragments(
      enemy,
      `en-${s.nextUid++}`,
      `en-${s.nextUid++}`,
      s.stageId,
    );
    s.enemies.push(...fragments);
    pushParticleBurst(s, {
      idPrefix: 'pt-split',
      x: enemy.x,
      y: enemy.y + 0.45,
      z: enemy.z,
      color: '#f59e0b',
      duration: 0.55,
      scale: 1.35,
      kind: 'split',
    });
  }

  // Pó de Vaga-luz: ao morrer marcado por qualquer fonte, emite faíscas sem encadear
  if (
    allowFireflyBurst &&
    (enemy.fireflyMarkTimer ?? 0) > 0 &&
    (enemy.fireflyMarkDamage ?? 0) > 0
  ) {
    const sparkRadius = enemy.fireflyMarkRadius ?? 1.85;
    const sparkDmg = enemy.fireflyMarkDamage ?? 12;
    enemy.fireflyMarkTimer = 0;
    enemy.fireflyMarkDamage = 0;

    for (const other of s.enemies) {
      if (other.id === enemy.id || other.fainting || other.hp <= 0) continue;
      const dist = Math.hypot(other.x - enemy.x, other.z - enemy.z);
      if (dist <= sparkRadius) {
        recordEnemyDamageSource(other, enemy.fireflySourceUnitId);
        other.hp = Math.max(0, other.hp - sparkDmg);
        other.hitFlashTimer = 0.09;
        other.effectivenessNotice = {
          text: 'FAÍSCA!',
          timer: 0.9,
          color: '#fb923c',
        };
        pushParticleBurst(s, {
          idPrefix: 'pt-spark',
          x: other.x,
          y: other.y + 0.45,
          z: other.z,
          color: '#fb923c',
          duration: 0.35,
          scale: 1.05,
          kind: 'hit',
        });
        pushPowerVfx(s, {
          kind: 'firefly_sparks',
          x: enemy.x,
          y: enemy.y + 0.45 * enemy.scale,
          z: enemy.z,
          targetX: other.x,
          targetY: other.y + 0.45 * other.scale,
          targetZ: other.z,
          radius: sparkRadius,
          intensity: 1,
          color: '#fb923c',
          duration: 0.5,
        });
        onEnemyDamagedByNonRecursiveSource(
          s,
          other,
          sparkDmg,
          callbacks,
          (killed) => triggerEnemyFaint(s, killed, callbacks, false),
          { allowRelay: true, allowCocoonAccumulate: true },
        );
        if (other.hp <= 0 && !other.fainting) {
          triggerEnemyFaint(s, other, callbacks, false);
        }
      }
    }
  }
}

export function stepTowersAndProjectiles(
  s: SimState,
  dt: number,
  callbacks: SimStepCallbacks,
): void {
  const spawnPoints = callbacks.spawnPoints ?? {};
  const activeSynergies = computeActiveSynergies(s.placedTowers);

  for (const tower of s.placedTowers) {
    if (tower.evolveAnimTimer > 0) {
      tower.evolveAnimTimer = Math.max(0, tower.evolveAnimTimer - dt);
      if (tower.evolveAnimTimer === 0 && tower.animState === 'Evolve_Up') {
        tower.animState = 'Idle';
      }
    }

    if (tower.speedBuffTimer && tower.speedBuffTimer > 0) {
      tower.speedBuffTimer = Math.max(0, tower.speedBuffTimer - dt);
      if (tower.speedBuffTimer === 0) {
        tower.speedBuffAmount = 0;
      }
    }

    if (tower.cadenceDebuffTimer && tower.cadenceDebuffTimer > 0) {
      tower.cadenceDebuffTimer = Math.max(0, tower.cadenceDebuffTimer - dt);
      if (tower.cadenceDebuffTimer === 0) {
        tower.cadenceDebuffAmount = 0;
      }
    }

    if (tower.auraInterferenceTimer && tower.auraInterferenceTimer > 0) {
      tower.auraInterferenceTimer = Math.max(
        0,
        tower.auraInterferenceTimer - dt,
      );
      if (tower.auraInterferenceTimer === 0) {
        tower.auraInterferenceAmount = 0;
      }
    }

    if (tower.incapacitated || tower.hp <= 0) {
      if (tower.animState !== 'Faint') {
        tower.animState = 'Faint';
      }
      continue;
    }

    const unit = s.ownedUnits.find((u) => u.instanceId === tower.unitInstanceId);
    if (!unit) continue;

    const def = getCharacterDef(tower.characterId);
    const auraBonus = computeSupportAuraForSlot(
      tower.slotId,
      s.placedTowers,
      s.ownedUnits,
    );
    const extraSpeedBuff =
      ((tower.speedBuffTimer ?? 0) > 0 ? (tower.speedBuffAmount ?? 0) : 0) +
      ((tower.catalystBuffTimer ?? 0) > 0 ? (tower.catalystBuffAmount ?? 0) : 0) +
      ((tower.impulseBuffTimer ?? 0) > 0 ? (tower.impulseBuffAmount ?? 0) : 0);
    const cadenceDebuff =
      (tower.cadenceDebuffTimer ?? 0) > 0 ? (tower.cadenceDebuffAmount ?? 0) : 0;
    const stats = computeEffectiveUnitStats(
      def,
      unit.starLevel,
      activeSynergies,
      auraBonus,
      extraSpeedBuff,
      cadenceDebuff,
    );

    tower.cooldown = Math.max(0, tower.cooldown - dt);

    tryCastCipoalhoV2Power(
      s,
      tower,
      unit,
      def,
      stats.range,
      stats.damage,
      callbacks,
    );

    const bestTarget = selectTargetEnemy(
      s.enemies,
      tower.x,
      tower.z,
      stats.range,
      tower.targeting,
    );

    if (bestTarget && tower.cooldown <= 0) {
      tower.facingYaw = Math.atan2(
        bestTarget.x - tower.x,
        bestTarget.z - tower.z,
      );
      const effectiveMaxEnergy = getEffectiveMaxEnergy(unit, def, s.activeForms);
      const activatableKind = getEffectiveActivatableKind(unit, def);
      const isActivatableSpecial = activatableKind !== null;
      const isSpecial =
        effectiveMaxEnergy > 0 &&
        !isActivatableSpecial &&
        tower.energy >= effectiveMaxEnergy;
      const soundElement = def.elementLabel ?? def.faction;
      if (isSpecial) {
        tower.energy = 0;
        callbacks.onSpecial?.(soundElement, def.id);
      } else {
        tower.energy =
          effectiveMaxEnergy > 0
            ? Math.min(effectiveMaxEnergy, tower.energy + stats.energyGainPerHit)
            : 0;
        callbacks.onShot?.(soundElement, def.id);
      }

      tower.cooldown = 1 / stats.attackSpeed;
      if (tower.evolveAnimTimer <= 0) {
        tower.animState = isSpecial ? 'Attack_Special' : 'Attack_Basic';
        tower.animNonce += 1;
      }

      const sp = spawnPoints[tower.slotId] ?? [
        tower.x,
        tower.y + 0.55,
        tower.z,
      ];

      const isEvo = isPowerEvolutionActive(unit, def, s.activeForms);
      const isLamparimV2Special =
        isSpecial && def.id === 'lamparim' && isLamparimV2Active(s.activeForms);
      const isSingleTargetEvolvedSpecial =
        isSpecial && isEvo && def.id === 'cipoalho';
      s.projectiles.push({
        id: `prj-${s.nextUid++}`,
        fromX: sp[0],
        fromY: sp[1],
        fromZ: sp[2],
        x: sp[0],
        y: sp[1],
        z: sp[2],
        targetEnemyId: bestTarget.id,
        speed:
          def.id === 'potira' || def.id === 'penumbrim'
            ? isSpecial
              ? 11.8
              : 10.2
            : isSpecial
              ? 9.5
              : 8.2,
        damage: stats.damage,
        color: isSpecial ? '#facc15' : def.projectileColor,
        isSpecial,
        splashRadius:
          def.specialPower?.kind === 'flecha_travessia' ||
          isSingleTargetEvolvedSpecial ||
          isLamparimV2Special
            ? 0
            : isSpecial
              ? def.splashRadius ?? (def.id === 'alquimista' ? 1.8 : 1.25)
              : def.splashRadius
                ? def.splashRadius * 0.55
                : 0,
        appliesSlow: isLamparimV2Special
          ? 0
          : isSpecial
            ? def.appliesSlow ?? 0.15
            : (def.appliesSlow ?? 0) * 0.45,
        appliesPoisonDps: isLamparimV2Special
          ? 0
          : isSpecial
            ? def.appliesPoisonDps ?? 0
            : (def.appliesPoisonDps ?? 0) * 0.4,
        sourceUnitInstanceId: unit.instanceId,
        specialPower: isSpecial ? def.specialPower : undefined,
        kind: resolveProjectileKind(def, isSpecial),
        isEvolution: isSpecial ? isEvo : false,
        alchemyMixIndex:
          isSpecial && def.id === 'alquimista' && !isEvo
            ? ((tower.alchemyMixIndex ?? -1) + 1) % 6
            : undefined,
      });
    } else if (!bestTarget && tower.evolveAnimTimer <= 0 && tower.cooldown <= 0.1) {
      if (tower.animState !== 'Idle') {
        tower.animState = 'Idle';
      }
    }
  }

  const survivingProjectiles: ProjectileInstance[] = [];
  for (const proj of s.projectiles) {
    const target = s.enemies.find((e) => e.id === proj.targetEnemyId);
    if (!target || target.fainting) continue;

    const tx = target.x;
    const ty = target.y + 0.52;
    const tz = target.z;
    const dx = tx - proj.x;
    const dy = ty - proj.y;
    const dz = tz - proj.z;
    const dist = Math.hypot(dx, dy, dz);
    const step = proj.speed * dt;

    if (dist <= step + 0.15) {
      const sourceTower = s.placedTowers.find(
        (t) => t.unitInstanceId === proj.sourceUnitInstanceId,
      );
      const sourceDef = getCharacterDef(
        sourceTower?.characterId ?? 'cipoalho',
      );
      const sourceUnit = sourceTower
        ? s.ownedUnits.find((u) => u.instanceId === sourceTower.unitInstanceId)
        : undefined;
      const effectiveRange = sourceTower
        ? computeEffectiveUnitStats(
            sourceDef,
            sourceUnit?.starLevel ?? 1,
            activeSynergies,
          ).range
        : sourceDef.range;

      const applyHitTo = (
        en: EnemyInstance,
        dmgScale = 1,
        attackerX = sourceTower?.x ?? proj.fromX,
        attackerZ = sourceTower?.z ?? proj.fromZ,
      ) => {
        if (en.fainting) return;
        recordEnemyDamageSource(en, proj.sourceUnitInstanceId);
        const distanceToTarget = sourceTower
          ? Math.hypot(en.x - sourceTower.x, en.z - sourceTower.z)
          : undefined;
        const incomingRaw = proj.damage * dmgScale;
        const shieldBlock = resolveEscudecoShieldBlock(
          incomingRaw,
          en,
          attackerX,
          attackerZ,
          true,
        );
        const penumbrimBasicCrit =
          !proj.isSpecial &&
          sourceDef.id === 'penumbrim' &&
          (en.targetMarkTimer ?? 0) > 0;
        const dmg = computeDamageAgainstEnemy(
          shieldBlock.rawAfterBlock * (penumbrimBasicCrit ? 1.4 : 1),
          sourceDef,
          en,
          proj.isSpecial,
          {
            distanceToTarget,
            effectiveRange,
            allowRasante: !proj.isEvolution,
          },
        );
        en.hp = Math.max(0, en.hp - dmg);
        en.hitFlashTimer = 0.09;

        const eff = getAttackEffectiveness(sourceDef, en);
        if (shieldBlock.wasBlocked) {
          en.shieldFlashTimer = 0.34;
          pushPowerVfx(s, {
            kind: shieldBlock.shattered ? 'escudeco_shatter' : 'escudeco_block',
            x: en.x,
            y: en.y + 0.45 * en.scale,
            z: en.z,
            radius: 0.72,
            intensity: 1,
            color: '#f5b935',
            duration: shieldBlock.shattered ? 0.65 : 0.42,
          });
          en.effectivenessNotice = shieldBlock.shattered
            ? { text: 'ESCUDO QUEBRADO!', timer: 1.25, color: '#fbbf24' }
            : {
                text: `BLOQUEIO -${shieldBlock.blockedAmount}`,
                timer: 0.9,
                color: '#fbbf24',
              };
        } else if (penumbrimBasicCrit) {
          en.effectivenessNotice = {
            text: 'CRÍTICO!',
            timer: 1.0,
            color: '#C7E8FA',
          };
        } else if (eff === 'super') {
          en.effectivenessNotice = { text: 'Vantagem!', timer: 1.1 };
        } else if (eff === 'resist') {
          en.effectivenessNotice = { text: 'Resistiu', timer: 1.1 };
        }

        if (proj.appliesSlow > 0) {
          const effectiveSlow = getEffectiveSlowForEnemy(en, proj.appliesSlow);
          const firstOrStrongerSlow =
            en.slowTimer <= 0 || effectiveSlow > en.slowFactor;
          if (en.kind === 'desatador' && firstOrStrongerSlow) {
            en.ccEscapeFlashTimer = Math.max(en.ccEscapeFlashTimer ?? 0, 0.55);
            if (en.slowTimer <= 0) {
              pushPowerVfx(s, {
                kind: 'desatador_break',
                x: en.x,
                y: en.y + 0.38,
                z: en.z,
                radius: 0.68,
                intensity: 1,
                color: '#a855f7',
                duration: 0.48,
              });
            }
            if (!en.effectivenessNotice) {
              en.effectivenessNotice = {
                text: 'DESATADO (-30% LENTIDÃO)',
                timer: 0.95,
                color: '#c084fc',
              };
            }
          }
          en.slowTimer = Math.max(en.slowTimer, proj.isSpecial ? 2.8 : 1.6);
          en.slowFactor = Math.max(en.slowFactor, effectiveSlow);
        }
        if (proj.appliesPoisonDps > 0) {
          en.poisonTimer = Math.max(en.poisonTimer, proj.isSpecial ? 3.5 : 2.2);
          en.poisonDps = Math.max(en.poisonDps, proj.appliesPoisonDps);
        }

        // Reação elemental com Estado Molhado (Elétrico / Gelo)
        let totalDealtDamage = dmg;
        resolveWetElementalReaction(
          s,
          en,
          sourceDef,
          dmg,
          proj.sourceUnitInstanceId,
          (reactedEnemy, bonusDmg) => {
            reactedEnemy.hp = Math.max(0, reactedEnemy.hp - bonusDmg);
            if (reactedEnemy.id === en.id) {
              totalDealtDamage += bonusDmg;
            }
          },
        );
        if (sourceDef.id === 'marulhinho') {
          applyWetState(en, proj.sourceUnitInstanceId);
        }

        onEnemyDamagedByNonRecursiveSource(
          s,
          en,
          totalDealtDamage,
          callbacks,
          (killed) => triggerEnemyFaint(s, killed, callbacks, true),
          { allowRelay: true, allowCocoonAccumulate: true },
        );

        if (
          en.hp > 0 &&
          en.hp / en.maxHp <= 0.25 &&
          isEnemyKindCapturable(en.kind) &&
          s.captureCharges > 0
        ) {
          callbacks.onLowHpCapturePrompt?.(en);
        }

        if (en.hp <= 0 && !en.fainting) {
          triggerEnemyFaint(s, en, callbacks, true);
        }
      };

      applyHitTo(
        target,
        1,
        sourceTower?.x ?? proj.fromX,
        sourceTower?.z ?? proj.fromZ,
      );

      if (proj.isSpecial && (sourceDef.specialPower || proj.isEvolution)) {
        applySpecialPowerOnHit(
          s,
          sourceTower,
          sourceDef,
          target,
          proj.damage,
          callbacks,
          (en, scale) =>
            applyHitTo(
              en,
              scale,
              sourceTower?.x ?? proj.fromX,
              sourceTower?.z ?? proj.fromZ,
            ),
          sourceUnit,
          effectiveRange,
        );
      }

      if (proj.splashRadius > 0) {
        for (const other of s.enemies) {
          if (other.id === target.id || other.fainting) continue;
          const sDist = Math.hypot(other.x - target.x, other.z - target.z);
          if (sDist <= proj.splashRadius) {
            applyHitTo(
              other,
              0.72,
              sourceTower?.x ?? target.x,
              sourceTower?.z ?? target.z,
            );
          }
        }
      }

      const effectiveness = getAttackEffectiveness(sourceDef, target);
      callbacks.onHit?.(effectiveness);
      pushParticleBurst(s, {
        idPrefix: 'pt-hit',
        x: tx,
        y: ty,
        z: tz,
        color: proj.color,
        duration: proj.isSpecial ? 0.5 : 0.32,
        scale: proj.isSpecial ? 1.45 : 0.8,
        kind:
          proj.kind === 'spores'
            ? 'vine'
            : proj.isSpecial
              ? 'special'
              : 'hit',
      });
    } else {
      proj.x += (dx / dist) * step;
      proj.y += (dy / dist) * step;
      proj.z += (dz / dist) * step;
      survivingProjectiles.push(proj);
    }
  }
  s.projectiles = survivingProjectiles;
}
