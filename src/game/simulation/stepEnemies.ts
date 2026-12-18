import {
  COFRELO_ID,
  computeCofreloDividend,
  ENEMY_PATH_MIN_SEPARATION,
  STAGE_ORDER,
  STAGES,
  WAVE_COMPLETION_BASE_GOLD,
  WAVE_COMPLETION_STEP_GOLD,
} from '../constants';
import {
  applyTargetMarkState,
  applyWetState,
  clearVineLink,
  createEnemyForWave,
  getEffectiveSlowForEnemy,
  getEnemyLeakLives,
  getRiverCurrentSpeedMultiplier,
  isEnemyKindCapturable,
  onEnemyDamagedByNonRecursiveSource,
  recoverGuardiansBetweenWaves,
  samplePathPosition,
  stepGuardianLanterns,
  tickCipoalhoV2EnemyStatuses,
  tryApplyRootToEnemy,
} from '../rules';
import { EVOLVED_POTIRA_CONFIG } from '../data/powerEvolutionsConfig';
import type { EnemyInstance } from '../../types/game';
import { pushParticleBurst } from './particles';
import { pushPowerVfx, stepPowerVfx } from './powerVfx';
import { recordEnemyDamageSource, triggerEnemyFaint } from './stepCombat';
import {
  recordContractLeak,
  resolveContractOnWaveEnd,
  syncContractState,
} from '../actions/contractActions';
import type { SimState, SimStepCallbacks } from './types';

export function stepWaveSpawn(
  s: SimState,
  dt: number,
  callbacks: SimStepCallbacks,
): void {
  if (!s.waveActive || s.spawnQueue.length === 0) return;
  s.spawnTimer -= dt;
  if (s.spawnTimer <= 0) {
    const next = s.spawnQueue.shift()!;
    const enemy = createEnemyForWave(
      next.kind,
      s.waveIndex + 1,
      `en-${s.nextUid++}`,
      s.stageId,
    );
    s.enemies.push(enemy);
    if (enemy.kind === 'boss') {
      callbacks.onBossAlert?.();
      pushParticleBurst(s, {
        idPrefix: 'pt-boss',
        x: enemy.x,
        y: enemy.y + 0.55,
        z: enemy.z,
        color: '#ef4444',
        duration: 0.85,
        scale: 1.75,
        kind: 'boss',
      });
    }
    s.spawnTimer = s.spawnQueue[0]?.delay ?? 0.8;
  }
}

export function stepEnemiesAndParticles(
  s: SimState,
  dt: number,
  callbacks: SimStepCallbacks,
): { waveCompleted: boolean; victory: boolean; gameOver: boolean } {
  let gameOver = false;
  const survivingEnemies: EnemyInstance[] = [];

  for (const enemy of s.enemies) {
    if (enemy.hitFlashTimer > 0) {
      enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
    }
    if (enemy.shieldFlashTimer && enemy.shieldFlashTimer > 0) {
      enemy.shieldFlashTimer = Math.max(0, enemy.shieldFlashTimer - dt);
    }
    if (enemy.ccEscapeFlashTimer && enemy.ccEscapeFlashTimer > 0) {
      enemy.ccEscapeFlashTimer = Math.max(0, enemy.ccEscapeFlashTimer - dt);
    }

    if (enemy.effectivenessNotice) {
      enemy.effectivenessNotice.timer = Math.max(
        0,
        enemy.effectivenessNotice.timer - dt,
      );
      if (enemy.effectivenessNotice.timer === 0) {
        enemy.effectivenessNotice = undefined;
      }
    }

    if (enemy.fainting) {
      enemy.faintTimer -= dt;
      if (enemy.faintTimer > 0) {
        survivingEnemies.push(enemy);
      }
      continue;
    }

    if (enemy.slowTimer > 0) {
      enemy.slowTimer = Math.max(0, enemy.slowTimer - dt);
      if (enemy.slowTimer === 0) enemy.slowFactor = 0;
    }

    if (enemy.stunTimer && enemy.stunTimer > 0) {
      enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);
      if (enemy.stunTimer === 0) {
        enemy.stunType = undefined;
      }
    }

    if (enemy.rootImmunityTimer && enemy.rootImmunityTimer > 0) {
      enemy.rootImmunityTimer = Math.max(0, enemy.rootImmunityTimer - dt);
    }

    if (enemy.armorStripTimer && enemy.armorStripTimer > 0) {
      enemy.armorStripTimer = Math.max(0, enemy.armorStripTimer - dt);
    }

    if (enemy.fireflyMarkTimer && enemy.fireflyMarkTimer > 0) {
      enemy.fireflyMarkTimer = Math.max(0, enemy.fireflyMarkTimer - dt);
      if (enemy.fireflyMarkTimer === 0) {
        enemy.fireflyMarkDamage = 0;
      }
    }

    if (enemy.veilDamageAmpTimer && enemy.veilDamageAmpTimer > 0) {
      enemy.veilDamageAmpTimer = Math.max(0, enemy.veilDamageAmpTimer - dt);
      if (enemy.veilDamageAmpTimer === 0) {
        enemy.veilDamageAmp = 0;
      }
    }

    if (enemy.wetTimer && enemy.wetTimer > 0) {
      enemy.wetTimer = Math.max(0, enemy.wetTimer - dt);
    }

    if (enemy.targetMarkTimer && enemy.targetMarkTimer > 0) {
      enemy.targetMarkTimer = Math.max(0, enemy.targetMarkTimer - dt);
      if (enemy.targetMarkTimer === 0) {
        enemy.targetMarkBonus = 0;
      }
    }

    if (enemy.poisonTimer > 0) {
      enemy.poisonTimer = Math.max(0, enemy.poisonTimer - dt);
      const poisonDmg = enemy.poisonDps * dt;
      enemy.hp = Math.max(0, enemy.hp - poisonDmg);
      onEnemyDamagedByNonRecursiveSource(
        s,
        enemy,
        poisonDmg,
        callbacks,
        (killed) => triggerEnemyFaint(s, killed, callbacks, true),
        { allowRelay: true, allowCocoonAccumulate: true },
      );
      if (enemy.hp <= 0) {
        triggerEnemyFaint(s, enemy, callbacks, true);
        survivingEnemies.push(enemy);
        continue;
      }
    }

    const isStunned = (enemy.stunTimer ?? 0) > 0;
    const isAttacking =
      enemy.attackPhase === 'windup' || enemy.attackPhase === 'commit';
    const isAbilityWindup = enemy.abilityPhase === 'windup';
    const currentSpeedMultiplier = getRiverCurrentSpeedMultiplier(
      s.stageId,
      enemy.x,
      enemy.z,
    );
    const effectiveSpeed =
      isStunned || isAttacking || isAbilityWindup
        ? 0
        : enemy.speed * (1 - enemy.slowFactor) * currentSpeedMultiplier;
    enemy.pathProgress += effectiveSpeed * dt;

    // Mantém espaçamento mínimo na rota para evitar empilhamento atrás de quem parou para atacar
    if (effectiveSpeed > 0) {
      let maxAllowedProgress = Infinity;
      for (const other of s.enemies) {
        if (other.id === enemy.id || other.fainting || other.hp <= 0) continue;
        if (other.pathProgress > enemy.pathProgress - 0.002) {
          const cap = other.pathProgress - ENEMY_PATH_MIN_SEPARATION;
          if (cap >= enemy.pathProgress - effectiveSpeed * dt - 0.002) {
            maxAllowedProgress = Math.min(maxAllowedProgress, cap);
          }
        }
      }
      if (maxAllowedProgress < enemy.pathProgress) {
        enemy.pathProgress = Math.max(0, maxAllowedProgress);
      }
    }

    if (enemy.pathProgress >= 1) {
      clearVineLink(s, enemy);
      const totalWaves = STAGES[s.stageId].waves.length;
      const dmgLives = getEnemyLeakLives(enemy.kind, s.waveIndex, totalWaves);
      s.lives = Math.max(0, s.lives - dmgLives);
      if (enemy.kind !== 'splitter_fragment') {
        s.leakedCount += 1;
      }
      recordContractLeak(s);
      callbacks.onDamageBase?.();
      if (s.lives <= 0 && !gameOver) {
        gameOver = true;
        const res = resolveContractOnWaveEnd(s, false);
        if (res) callbacks.onContractResolved?.(res);
        callbacks.onGameOver?.();
      }
      continue;
    }

    const pos = samplePathPosition(enemy.pathProgress, s.stageId);
    if (enemy.speed !== 0) {
      enemy.x = pos.x;
      enemy.y = pos.y;
      enemy.z = pos.z;
    }
    enemy.travelYaw = pos.yaw;
    // Escudeco mantém o escudo frontal orientado para a direção da trilha
    enemy.yaw =
      enemy.kind === 'escudeco'
        ? pos.yaw
        : isAttacking && enemy.attackYaw !== undefined
          ? enemy.attackYaw
          : pos.yaw;
    survivingEnemies.push(enemy);
  }
  s.enemies = survivingEnemies;

  // Zonas de efeito na trilha (Rede Viva, Véu, Rastro de Brasa, etc.)
  const survivingZones = [];
  const emberTrailByEnemy = new Map<
    string,
    { enemy: EnemyInstance; dps: number; sourceUnitInstanceId?: string }
  >();
  for (const zone of s.hazardZones) {
    zone.age += dt;
    zone.duration -= dt;
    if (zone.duration <= 0) continue;

    for (const en of s.enemies) {
      if (en.fainting || en.hp <= 0) continue;
      const d = Math.hypot(en.x - zone.x, en.z - zone.z);
      if (d <= zone.radius) {
        if (zone.kind === 'ember_trail') {
          const prev = emberTrailByEnemy.get(en.id);
          if (!prev || zone.dps > prev.dps) {
            emberTrailByEnemy.set(en.id, {
              enemy: en,
              dps: zone.dps,
              sourceUnitInstanceId: zone.sourceUnitInstanceId,
            });
          }
          continue;
        }
        recordEnemyDamageSource(en, zone.sourceUnitInstanceId);
        const zoneDmg = zone.dps * dt;
        en.hp = Math.max(0, en.hp - zoneDmg);
        onEnemyDamagedByNonRecursiveSource(
          s,
          en,
          zoneDmg,
          callbacks,
          (killed) => triggerEnemyFaint(s, killed, callbacks, true),
          { allowRelay: true, allowCocoonAccumulate: true },
        );
        const effectiveZoneSlow = getEffectiveSlowForEnemy(en, zone.slowFactor);
        if (
          en.kind === 'desatador' &&
          effectiveZoneSlow > 0 &&
          en.slowTimer <= 0
        ) {
          en.ccEscapeFlashTimer = Math.max(en.ccEscapeFlashTimer ?? 0, 0.5);
          pushPowerVfx(s, {
            kind: 'desatador_break',
            x: en.x,
            y: en.y + 0.38,
            z: en.z,
            radius: 0.65,
            intensity: 1,
            color: '#a855f7',
            duration: 0.45,
          });
        }
        en.slowTimer = Math.max(en.slowTimer, 0.4);
        en.slowFactor = Math.max(en.slowFactor, effectiveZoneSlow);

        // Rede Viva / Floral: aplica raiz respeitando imunidade por alvo
        if (
          zone.rootDuration &&
          zone.rootDuration > 0 &&
          (!zone.rootedEnemyIds || !zone.rootedEnemyIds.includes(en.id))
        ) {
          if (!zone.rootedEnemyIds) zone.rootedEnemyIds = [];
          zone.rootedEnemyIds.push(en.id);
          const rootResult = tryApplyRootToEnemy(en, zone.rootDuration);
          if (rootResult.applied) {
            if (en.kind === 'desatador') {
              en.ccEscapeFlashTimer = 0.65;
              pushPowerVfx(s, {
                kind: 'desatador_break',
                x: en.x,
                y: en.y + 0.38,
                z: en.z,
                radius: 0.72,
                intensity: 1,
                color: '#a855f7',
                duration: 0.55,
              });
            }
            en.effectivenessNotice = {
              text:
                en.kind === 'desatador'
                  ? 'DESATADO (-40% RAIZ)'
                  : 'ENRAIZADO!',
              timer: 1.1,
              color: en.kind === 'desatador' ? '#c084fc' : '#4ade80',
            };
          }
        }

        // Véu: amplia dano sofrido enquanto dentro da zona (não acumulável)
        if (zone.incomingDamageAmp && zone.incomingDamageAmp > 0) {
          en.veilDamageAmp = Math.max(
            en.veilDamageAmp ?? 0,
            zone.incomingDamageAmp,
          );
          en.veilDamageAmpTimer = Math.max(en.veilDamageAmpTimer ?? 0, 0.25);
        }

        // Ácido do Alquimista: mantém armadura quebrada dentro da poça
        if (zone.kind === 'acid') {
          en.armorStripTimer = Math.max(en.armorStripTimer ?? 0, 0.65);
        }

        // Flecha Sinalizadora: mantém Marcação de Alvo ativa nos inimigos na área
        if (zone.kind === 'flare_beacon') {
          applyTargetMarkState(
            en,
            zone.sourceUnitInstanceId,
            EVOLVED_POTIRA_CONFIG.markDuration,
            EVOLVED_POTIRA_CONFIG.markBonus,
          );
        }

        // Redemoinho de Baixamar: mantém Estado Molhado e puxa para o centro
        if (zone.kind === 'whirlpool') {
          applyWetState(en, zone.sourceUnitInstanceId, 1.5);
          if (zone.pullStrength && zone.pullStrength > 0 && d > 0.14) {
            const travelYaw = en.travelYaw ?? en.yaw;
            const fwdX = Math.sin(travelYaw);
            const fwdZ = Math.cos(travelYaw);
            const toCenterDot = (zone.x - en.x) * fwdX + (zone.z - en.z) * fwdZ;
            if (Math.abs(toCenterDot) > 0.05) {
              const dir = toCenterDot > 0 ? 1 : -1;
              en.pathProgress = Math.max(
                0,
                Math.min(0.99, en.pathProgress + dir * zone.pullStrength * dt),
              );
              const pulledPos = samplePathPosition(en.pathProgress, s.stageId);
              en.x = pulledPos.x;
              en.y = pulledPos.y;
              en.z = pulledPos.z;
            }
          }
        }

        if (en.hp <= 0 && !en.fainting) {
          triggerEnemyFaint(s, en, callbacks, true);
        }
      }
    }
    survivingZones.push(zone);
  }
  s.hazardZones = survivingZones;

  // Rastro de Brasa: dano único por inimigo (não acumula entre placas nem múltiplos Lamparins)
  for (const entry of emberTrailByEnemy.values()) {
    const en = entry.enemy;
    if (en.fainting || en.hp <= 0) continue;
    recordEnemyDamageSource(en, entry.sourceUnitInstanceId);
    const burnDmg = entry.dps * dt;
    en.hp = Math.max(0, en.hp - burnDmg);
    onEnemyDamagedByNonRecursiveSource(
      s,
      en,
      burnDmg,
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
  }

  stepGuardianLanterns(s, dt, callbacks, (killed) => {
    triggerEnemyFaint(s, killed, callbacks, true);
  });

  tickCipoalhoV2EnemyStatuses(s, dt, callbacks, (killed) => {
    triggerEnemyFaint(s, killed, callbacks, true);
  });

  s.particles = s.particles
    .map((p) => ({ ...p, age: p.age + dt }))
    .filter((p) => p.age < p.duration);
  stepPowerVfx(s, dt);

  if (
    s.waveActive &&
    s.spawnQueue.length === 0 &&
    s.enemies.length === 0 &&
    s.lives > 0
  ) {
    s.waveActive = false;
    s.enemyProjectiles = [];
    s.guardianLanterns = [];
    if (s.activeContract && !s.activeContract.resolved) {
      const contractRes = resolveContractOnWaveEnd(s, true);
      if (contractRes) callbacks.onContractResolved?.(contractRes);
    }
    s.availableContractOffer = null;
    const activeCofrelos = s.placedTowers.filter(
      (t) => t.characterId === COFRELO_ID && !t.incapacitated && t.hp > 0,
    );
    let cofreloDividend = 0;
    if (activeCofrelos.length > 0) {
      let maxStar: 1 | 2 | 3 = 1;
      for (const t of activeCofrelos) {
        const u = s.ownedUnits.find(
          (unit) => unit.instanceId === t.unitInstanceId,
        );
        if (u && u.starLevel > maxStar) {
          maxStar = u.starLevel;
        }
      }
      cofreloDividend = computeCofreloDividend(s.gold, maxStar);
    }
    recoverGuardiansBetweenWaves(s);
    s.gold +=
      WAVE_COMPLETION_BASE_GOLD + s.waveIndex * WAVE_COMPLETION_STEP_GOLD;
    if (cofreloDividend > 0 && activeCofrelos.length > 0) {
      s.gold += cofreloDividend;
      const mainCofrelo = activeCofrelos[0];
      pushParticleBurst(s, {
        idPrefix: 'pt-cofrelo-div',
        x: mainCofrelo.x,
        y: mainCofrelo.y + 0.5,
        z: mainCofrelo.z,
        color: '#e8a317',
        duration: 0.65,
        scale: 1.3,
        kind: 'special',
      });
    }
    const stageWaves = STAGES[s.stageId].waves;
    if (s.waveIndex + 1 >= stageWaves.length) {
      if (!s.victoryHandled) {
        s.victoryHandled = true;
        const currentIdx = STAGE_ORDER.indexOf(s.stageId);
        const nextIdx = currentIdx + 1;
        const unlock = nextIdx < STAGE_ORDER.length ? nextIdx : null;
        for (const tower of s.placedTowers.slice(0, 4)) {
          pushParticleBurst(s, {
            idPrefix: 'pt-vic',
            x: tower.x,
            y: tower.y + 0.65,
            z: tower.z,
            color: '#facc15',
            duration: 0.9,
            scale: 1.6,
            kind: 'victory',
          });
        }
        callbacks.onVictory?.(unlock);
      }
      return { waveCompleted: true, victory: true, gameOver };
    }
    s.waveIndex += 1;
    syncContractState(s);
    return { waveCompleted: true, victory: false, gameOver };
  }

  return { waveCompleted: false, victory: false, gameOver };
}
