import {
  COFRELO_ECONOMY_CONFIG,
  COFRELO_ID,
  MAX_SPECIAL_TEAM_SLOTS,
  MAX_SPECIES_COPIES_IN_TEAM,
  MAX_TEAM_SLOTS,
  PROMOTE_TIER2_COST,
  PROMOTE_TIER3_COST,
  RECALL_REFUND_RATIO,
  STAGES,
  isSpecialUnitCategory,
} from '../constants';
import {
  canCaptureEnemy,
  canRecruitSpeciesCopy,
  clearTauntFromUnit,
  computeActiveSynergies,
  countSpeciesInActiveTeam,
  getCharacterDef,
  getEffectivePowerEvolution,
  getOrInitGuardianHealth,
  getUnitCategory,
  getXpThresholdForStar,
  isEnemyKindCapturable,
  isUnitXpUpgradeReady,
  isValidTowerPlacement,
  syncPlacedTowerHealth,
} from '../rules';
import { buildWaveSpawnQueue, type SimState } from '../simulation';
import { pushParticleBurst } from '../simulation/particles';
import { recordContractCapture, syncContractState } from './contractActions';
import type {
  MentorMessage,
  OwnedUnit,
  PendingCaptureChoice,
  PlacedTower,
  TargetingMode,
} from '../../types/game';
export {
  activateGravityCallAction,
  recruitAllyCopyAction,
  resolveCaptureChoiceAction,
  type ActivateGravityCallResult,
  type RecruitAllyCopyResult,
  type ResolveCaptureChoiceResult,
} from './elementalActions';
export {
  activateImpulseRibbonAction,
  getEligibleImpulseTargets,
  getEligibleRescueTargets,
  getHeroRescueRange,
  rescueAllyAction,
  type ActivateImpulseRibbonResult,
  type RescueAllyResult,
} from './heroActions';

export interface PlaceTowerResult {
  placed: boolean;
  towerId?: string;
  nextSelectedTeamUnitId?: string | null;
  sfx: 'place' | 'error' | 'none';
  mentor?: Omit<MentorMessage, 'id'>;
  synergyTriggered?: boolean;
}

export function placeTowerAtAction(
  s: SimState,
  selectedTeamUnitId: string | null,
  teamUnitIds: string[],
  x: number,
  z: number,
  alreadyTriggeredSynergyOrEvolve: boolean,
  teamPools?: {
    normalTeamUnitIds: string[];
    specialTeamUnitIds: string[];
  },
): PlaceTowerResult {
  if (!selectedTeamUnitId) return { placed: false, sfx: 'none' };
  if (s.placedTowers.some((t) => t.unitInstanceId === selectedTeamUnitId)) {
    return { placed: false, sfx: 'none' };
  }

  const unit = s.ownedUnits.find((u) => u.instanceId === selectedTeamUnitId);
  if (!unit) return { placed: false, sfx: 'none' };
  const def = getCharacterDef(unit.characterId);
  if (teamPools) {
    const isSpecial = isSpecialUnitCategory(getUnitCategory(def));
    if (isSpecial && !teamPools.specialTeamUnitIds.includes(unit.instanceId)) {
      return {
        placed: false,
        sfx: 'error',
        mentor: {
          title: 'Espaço Especial Necessário',
          text: `${def.name} só pode ser posicionado a partir de um dos ${MAX_SPECIAL_TEAM_SLOTS} espaços especiais do time.`,
          expression: 'alert',
        },
      };
    }
    if (!isSpecial && !teamPools.normalTeamUnitIds.includes(unit.instanceId)) {
      return {
        placed: false,
        sfx: 'error',
        mentor: {
          title: 'Fora do Time Ativo',
          text: `${def.name} precisa estar escalado no time normal para entrar em campo.`,
          expression: 'alert',
        },
      };
    }
  }

  const check = isValidTowerPlacement(x, z, s.placedTowers, s.stageId);
  if (!check.valid) {
    return {
      placed: false,
      sfx: 'error',
      mentor: {
        title: 'Local Bloqueado',
        text:
          check.reason === 'path'
            ? 'Não é possível posicionar sobre a trilha! Escolha um espaço livre ao lado do caminho.'
            : check.reason === 'tower'
              ? 'Muito perto de outro guardião! Deixe um pequeno espaço entre as unidades.'
              : 'Escolha um tile de grama livre, fora do rio, das árvores e das rochas.',
        expression: 'alert',
      },
    };
  }

  const healthRecord = getOrInitGuardianHealth(
    s,
    unit.instanceId,
    def.id,
    unit.starLevel,
  );
  if (healthRecord.incapacitated || healthRecord.hp <= 0) {
    return {
      placed: false,
      sfx: 'error',
      mentor: {
        title: `${def.name} Incapacitado`,
        text: `${def.name} ficou sem energia vital e recupera forças na próxima onda.`,
        expression: 'alert',
      },
    };
  }
  if (s.gold < def.cost) {
    return {
      placed: false,
      sfx: 'error',
      mentor: {
        title: 'Ouro Insuficiente',
        text: `Você precisa de ${def.cost} de ouro para posicionar ${def.name}. Derrote inimigos ou inicie a onda!`,
        expression: 'alert',
      },
    };
  }

  s.gold -= def.cost;
  const towerId = `tw-${s.nextUid++}`;
  const yGround = STAGES[s.stageId].gridLayout.grassTopY;
  const newTower: PlacedTower = {
    slotId: towerId,
    x,
    y: yGround,
    z,
    unitInstanceId: unit.instanceId,
    characterId: def.id,
    cooldown: 0.15,
    energy: 0,
    hp: healthRecord.hp,
    maxHp: healthRecord.maxHp,
    shield: healthRecord.shield ?? 0,
    maxShield: healthRecord.maxShield ?? 0,
    couracaCooldown: healthRecord.couracaCooldown ?? 0,
    passiveCooldown: healthRecord.passiveCooldown ?? 0,
    evadeFlashTimer: 0,
    specialCooldown: healthRecord.specialCooldown ?? 0,
    tauntTimer: healthRecord.tauntTimer ?? 0,
    incapacitated: healthRecord.incapacitated,
    hitFlashTimer: 0,
    animState: 'Idle',
    animNonce: 1,
    facingYaw: 0,
    evolveAnimTimer: 0,
    targeting: 'first',
  };
  s.placedTowers = [...s.placedTowers, newTower];
  syncContractState(s);
  pushParticleBurst(s, {
    idPrefix: undefined,
    x,
    y: yGround + 0.35,
    z,
    color: def.primaryColor,
    duration: 0.55,
    scale: 1.1,
    kind: 'evolve',
  });

  const nextUnplaced = teamUnitIds.find(
    (id) => !s.placedTowers.some((t) => t.unitInstanceId === id),
  );

  const nextSynergies = computeActiveSynergies(s.placedTowers);
  const activeSyn = nextSynergies.find((syn) => syn.tier >= 2);
  const shouldShowSyn = Boolean(activeSyn && !alreadyTriggeredSynergyOrEvolve);

  return {
    placed: true,
    towerId,
    nextSelectedTeamUnitId: nextUnplaced ?? null,
    sfx: 'place',
    synergyTriggered: shouldShowSyn,
    mentor: shouldShowSyn && activeSyn
      ? {
          title: `Estilo ${activeSyn.faction} ativo!`,
          text: `Boa formação! Com ${activeSyn.count} aliados de ${activeSyn.faction}, a equipe ganhou ${activeSyn.bonusLabel}.`,
          expression: 'excited',
        }
      : undefined,
  };
}

export function startWaveAction(
  s: SimState,
  waveThreatIds: Set<number>,
): { started: boolean; mentor?: Omit<MentorMessage, 'id'> } {
  const stageWaves = STAGES[s.stageId].waves;
  if (s.waveActive || s.waveIndex >= stageWaves.length) {
    return { started: false };
  }

  const waveDef = stageWaves[s.waveIndex];
  if (s.activeContract?.resolved) {
    s.activeContract = null;
  }
  s.spawnQueue = buildWaveSpawnQueue(s.stageId, s.waveIndex);
  s.spawnTimer = 0.25;
  s.waveActive = true;
  syncContractState(s);

  let mentor: Omit<MentorMessage, 'id'> | undefined;
  if (
    (waveDef.isBossWave || waveDef.waveNumber >= 2) &&
    !waveThreatIds.has(waveDef.waveNumber)
  ) {
    waveThreatIds.add(waveDef.waveNumber);
    mentor = {
      title: `Onda ${waveDef.waveNumber}: ${waveDef.title}`,
      text: `${waveDef.threatNote} Dica: ${waveDef.recommendedClass} (${waveDef.recommendedFaction}).`,
      expression: 'alert',
    };
  }

  return { started: true, mentor };
}

export function captureEnemyAction(
  s: SimState,
  enemyId: string,
  recruitMode: boolean,
): {
  captured: boolean;
  clearRecruitMode: boolean;
  pendingChoice?: PendingCaptureChoice;
  sfx?: 'capture_success' | 'capture_fail';
  mentor?: Omit<MentorMessage, 'id'>;
} {
  if (s.pendingCaptureChoice) {
    return { captured: false, clearRecruitMode: false };
  }

  const target = s.enemies.find((e) => e.id === enemyId);
  if (!target) return { captured: false, clearRecruitMode: false };

  if (!canCaptureEnemy(target, s.captureCharges)) {
    if (recruitMode && !target.fainting && !target.captured) {
      const immuneByKind = !isEnemyKindCapturable(target.kind);
      return {
        captured: false,
        clearRecruitMode: false,
        sfx: 'capture_fail',
        mentor: {
          title:
            target.kind === 'boss'
              ? 'Chefe Imune à Captura!'
              : immuneByKind
                ? 'Criatura Imune à Captura!'
                : 'Ainda está muito forte!',
          text:
            target.kind === 'boss'
              ? `${target.name} é um chefe e não pode ser capturado diretamente.`
              : immuneByKind
                ? `${target.name} não pode ser recrutado com cargas de captura.`
                : `Enfraqueça ${target.name} até 25% de vida ou menos antes de lançar o recrutamento.`,
          expression: 'alert',
        },
      };
    }
    return { captured: false, clearRecruitMode: false };
  }

  s.captureCharges -= 1;
  s.capturedCount += 1;
  recordContractCapture(s);
  target.captured = true;
  target.fainting = true;
  target.faintTimer = 0.35;

  pushParticleBurst(s, {
    idPrefix: 'pt-cap',
    x: target.x,
    y: target.y + 0.5,
    z: target.z,
    color: '#facc15',
    duration: 0.75,
    scale: 1.5,
    kind: 'capture',
  });

  const activeCofrelos = s.placedTowers.filter(
    (t) => t.characterId === COFRELO_ID && !t.incapacitated && t.hp > 0,
  );
  if (activeCofrelos.length > 0) {
    s.gold += COFRELO_ECONOMY_CONFIG.captureBonusGold;
    const cTower = activeCofrelos[0];
    pushParticleBurst(s, {
      idPrefix: 'pt-cofrelo-cap',
      x: cTower.x,
      y: cTower.y + 0.45,
      z: cTower.z,
      color: '#e8a317',
      duration: 0.5,
      scale: 1.15,
      kind: 'special',
    });
  }

  const recDef = getCharacterDef(target.characterDefId);
  const existingCopies = s.ownedUnits.filter(
    (u) => u.characterId === target.characterDefId,
  );

  if (existingCopies.length > 0) {
    const eligibility = canRecruitSpeciesCopy(
      s.ownedUnits,
      target.characterDefId,
    );
    const pendingChoice: PendingCaptureChoice = {
      token: `cap-${s.nextUid++}`,
      enemyId: target.id,
      characterId: target.characterDefId,
      waveNumber: s.waveIndex + 1,
      canRecruitCopy: eligibility.allowed,
      recruitBlockReason: eligibility.reason,
      existingUnitIds: existingCopies.map((u) => u.instanceId),
    };
    s.pendingCaptureChoice = pendingChoice;

    return {
      captured: true,
      clearRecruitMode: true,
      pendingChoice,
      sfx: 'capture_success',
    };
  }

  const recruitId = `unit-cap-${s.nextUid++}`;
  const recruited: OwnedUnit = {
    instanceId: recruitId,
    characterId: target.characterDefId,
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
    capturedFromWave: s.waveIndex + 1,
  };
  s.ownedUnits = [...s.ownedUnits, recruited];

  return {
    captured: true,
    clearRecruitMode: true,
    sfx: 'capture_success',
    mentor: {
      title: 'Recrutamento Concluído!',
      text: `${recDef.name} foi enviado para o seu Banco no Elenco. Você pode escalá-lo no time a qualquer momento!`,
      expression: 'excited',
    },
  };
}

export function promoteUnitAction(
  s: SimState,
  instanceId: string,
  alreadyShownFirstEvolve: boolean,
): {
  promoted: boolean;
  markedFirstEvolve: boolean;
  mentor?: Omit<MentorMessage, 'id'>;
} {
  const idx = s.ownedUnits.findIndex((u) => u.instanceId === instanceId);
  if (idx < 0) return { promoted: false, markedFirstEvolve: false };
  const unit = s.ownedUnits[idx];
  if (unit.starLevel >= 3) return { promoted: false, markedFirstEvolve: false };
  const cost =
    unit.starLevel === 1 ? PROMOTE_TIER2_COST : PROMOTE_TIER3_COST;
  if (s.gold < cost) return { promoted: false, markedFirstEvolve: false };

  s.gold -= cost;
  const nextStar = (unit.starLevel + 1) as 2 | 3;
  const nextThreshold = getXpThresholdForStar(nextStar);
  s.ownedUnits[idx] = {
    ...unit,
    starLevel: nextStar,
    xp: 0,
    xpToNext: nextThreshold,
  };

  if (s.unitHealthByInstanceId[instanceId]) {
    getOrInitGuardianHealth(s, instanceId, unit.characterId, nextStar);
  }

  const tower = s.placedTowers.find((t) => t.unitInstanceId === instanceId);
  if (tower) {
    syncPlacedTowerHealth(s, tower, nextStar);
    if (!tower.incapacitated) {
      tower.animState = 'Evolve_Up';
      tower.animNonce += 1;
      tower.evolveAnimTimer = 1.05;
    }
    pushParticleBurst(s, {
      idPrefix: 'pt-evo',
      x: tower.x,
      y: tower.y + 0.45,
      z: tower.z,
      color: '#facc15',
      duration: 0.85,
      scale: 1.6,
      kind: 'evolve',
    });
  }

  if (!alreadyShownFirstEvolve) {
    const def = getCharacterDef(unit.characterId);
    return {
      promoted: true,
      markedFirstEvolve: true,
      mentor: {
        title: `${def.name} subiu para ${nextStar}★!`,
        text: `${def.name} ficou mais forte! Seu dano e velocidade de ataque subiram bastante.`,
        expression: 'excited',
      },
    };
  }

  return { promoted: true, markedFirstEvolve: false };
}

export function evolveUnitByXpAction(
  s: SimState,
  instanceId: string,
  alreadyShownFirstEvolve: boolean,
): {
  evolved: boolean;
  markedFirstEvolve: boolean;
  mentor?: Omit<MentorMessage, 'id'>;
} {
  const idx = s.ownedUnits.findIndex((u) => u.instanceId === instanceId);
  if (idx < 0) return { evolved: false, markedFirstEvolve: false };
  const unit = s.ownedUnits[idx];
  if (unit.starLevel >= 3 || !isUnitXpUpgradeReady(unit)) {
    return { evolved: false, markedFirstEvolve: false };
  }

  const nextStar = (unit.starLevel + 1) as 2 | 3;
  const nextThreshold = getXpThresholdForStar(nextStar);
  const remainingXp =
    nextStar === 3 ? 0 : Math.max(0, unit.xp - unit.xpToNext);
  s.ownedUnits[idx] = {
    ...unit,
    starLevel: nextStar,
    xp: remainingXp,
    xpToNext: nextThreshold,
  };

  if (s.unitHealthByInstanceId[instanceId]) {
    getOrInitGuardianHealth(s, instanceId, unit.characterId, nextStar);
  }

  const tower = s.placedTowers.find((t) => t.unitInstanceId === instanceId);
  if (tower) {
    syncPlacedTowerHealth(s, tower, nextStar);
    if (!tower.incapacitated) {
      tower.animState = 'Evolve_Up';
      tower.animNonce += 1;
      tower.evolveAnimTimer = 1.05;
    }
    pushParticleBurst(s, {
      idPrefix: 'pt-evo',
      x: tower.x,
      y: tower.y + 0.45,
      z: tower.z,
      color: '#facc15',
      duration: 0.85,
      scale: 1.6,
      kind: 'evolve',
    });
  }

  if (!alreadyShownFirstEvolve) {
    const def = getCharacterDef(unit.characterId);
    return {
      evolved: true,
      markedFirstEvolve: true,
      mentor: {
        title: `${def.name} evoluiu para ${nextStar}★!`,
        text: `Você usou o XP acumulado em batalha para evoluir ${def.name} sem gastar Ouro.`,
        expression: 'excited',
      },
    };
  }

  return { evolved: true, markedFirstEvolve: false };
}

export function chooseUnitPowerEvolutionAction(
  s: SimState,
  instanceId: string,
  evolutionId: string,
): {
  evolved: boolean;
  mentor?: Omit<MentorMessage, 'id'>;
} {
  const idx = s.ownedUnits.findIndex((u) => u.instanceId === instanceId);
  if (idx < 0) return { evolved: false };
  const unit = s.ownedUnits[idx];
  const def = getCharacterDef(unit.characterId);
  const effectiveEvo = getEffectivePowerEvolution(def, s.activeForms);
  if (!effectiveEvo || effectiveEvo.id !== evolutionId) {
    return { evolved: false };
  }
  if (unit.evolvedPowerId === evolutionId) {
    return { evolved: false };
  }

  s.ownedUnits[idx] = { ...unit, evolvedPowerId: evolutionId };
  syncContractState(s);

  const tower = s.placedTowers.find((t) => t.unitInstanceId === instanceId);
  if (tower) {
    if (!tower.incapacitated) {
      tower.animState = 'Evolve_Up';
      tower.animNonce += 1;
      tower.evolveAnimTimer = 1.05;
    }
    pushParticleBurst(s, {
      idPrefix: 'pt-pwr-evo',
      x: tower.x,
      y: tower.y + 0.5,
      z: tower.z,
      color: '#E8A317',
      duration: 0.85,
      scale: 1.55,
      kind: 'evolve',
    });
  }

  return {
    evolved: true,
    mentor: {
      title: `${def.name}: ${effectiveEvo.name}!`,
      text: `${effectiveEvo.name} agora substitui ${effectiveEvo.replacesPowerName} em combate.`,
      expression: 'excited',
    },
  };
}

export function removeTowerAction(
  s: SimState,
  slotId: string,
  spawnPoints: Record<string, [number, number, number]>,
): boolean {
  const tower = s.placedTowers.find((t) => t.slotId === slotId);
  if (!tower) return false;
  s.unitHealthByInstanceId[tower.unitInstanceId] = {
    hp: tower.hp,
    maxHp: tower.maxHp,
    incapacitated: tower.incapacitated,
    shield: tower.shield ?? 0,
    maxShield: tower.maxShield ?? 0,
    couracaCooldown: tower.couracaCooldown ?? 0,
    passiveCooldown: tower.passiveCooldown ?? 0,
    specialCooldown: tower.specialCooldown ?? 0,
    tauntTimer: 0,
  };
  clearTauntFromUnit(s, tower.unitInstanceId);
  const def = getCharacterDef(tower.characterId);
  s.gold += Math.round(def.cost * RECALL_REFUND_RATIO);
  s.placedTowers = s.placedTowers.filter((t) => t.slotId !== slotId);
  delete spawnPoints[slotId];
  syncContractState(s);
  return true;
}

export function cycleTargetingAction(s: SimState, slotId: string): boolean {
  const order: TargetingMode[] = ['first', 'strong', 'last', 'close'];
  const tower = s.placedTowers.find((t) => t.slotId === slotId);
  if (!tower) return false;
  const nextIdx = (order.indexOf(tower.targeting) + 1) % order.length;
  tower.targeting = order[nextIdx];
  return true;
}

export function setTargetingAction(
  s: SimState,
  slotId: string,
  mode: TargetingMode,
): boolean {
  const tower = s.placedTowers.find((t) => t.slotId === slotId);
  if (!tower) return false;
  tower.targeting = mode;
  return true;
}

export function sendToTeamFromStudioAction(
  s: SimState,
  teamUnitIds: string[],
  characterId: string,
  specialTeamUnitIds?: string[],
): {
  ok: boolean;
  message: string;
  addedOwnedUnit: boolean;
  nextTeamUnitIds?: string[];
  nextSpecialTeamUnitIds?: string[];
  selectedUnitId?: string;
  sfx: 'tap' | 'place' | 'error';
} {
  const activeSpecialIds = specialTeamUnitIds ?? [];
  const def = getCharacterDef(characterId);
  const ownedCopies = s.ownedUnits.filter((u) => u.characterId === characterId);
  let unit =
    ownedCopies.find(
      (u) =>
        !teamUnitIds.includes(u.instanceId) &&
        !activeSpecialIds.includes(u.instanceId),
    ) ?? ownedCopies[0];
  let addedOwnedUnit = false;

  if (!unit) {
    if (def.isCapturableArchetype) {
      return {
        ok: false,
        message: `${def.name} só entra no elenco após captura válida (<= 25% HP) em combate.`,
        addedOwnedUnit: false,
        sfx: 'error',
      };
    }

    const newUnit: OwnedUnit = {
      instanceId: `unit-res-${s.nextUid++}`,
      characterId: def.id,
      starLevel: 1,
      xp: 0,
      xpToNext: 100,
    };
    s.ownedUnits = [...s.ownedUnits, newUnit];
    unit = newUnit;
    addedOwnedUnit = true;
  }

  if (
    teamUnitIds.includes(unit.instanceId) ||
    activeSpecialIds.includes(unit.instanceId)
  ) {
    return {
      ok: true,
      message: `${def.name} já está escalado no time ativo e pronto para posicionar.`,
      addedOwnedUnit,
      selectedUnitId: unit.instanceId,
      sfx: 'tap',
    };
  }

  const teamSpeciesCount = countSpeciesInActiveTeam(
    s.ownedUnits,
    teamUnitIds,
    activeSpecialIds,
    characterId,
  );
  if (teamSpeciesCount >= MAX_SPECIES_COPIES_IN_TEAM) {
    return {
      ok: false,
      message: `Máximo de ${MAX_SPECIES_COPIES_IN_TEAM} cópias de ${def.name} no time ativo.`,
      addedOwnedUnit,
      sfx: 'error',
    };
  }

  if (isSpecialUnitCategory(getUnitCategory(def))) {
    if (activeSpecialIds.length < MAX_SPECIAL_TEAM_SLOTS) {
      return {
        ok: true,
        message: `${def.name} entrou em um espaço especial do time! Volte para Jogar para posicioná-lo.`,
        addedOwnedUnit,
        nextSpecialTeamUnitIds: [...activeSpecialIds, unit.instanceId],
        selectedUnitId: unit.instanceId,
        sfx: 'place',
      };
    }
    return {
      ok: false,
      message: `Os ${MAX_SPECIAL_TEAM_SLOTS} espaços especiais já estão ocupados. Remova um Elemental ou Herói no Elenco para escalar ${def.name}.`,
      addedOwnedUnit,
      sfx: 'error',
    };
  }

  if (teamUnitIds.length < MAX_TEAM_SLOTS) {
    return {
      ok: true,
      message: `${def.name} entrou no time ativo! Volte para Jogar para posicioná-lo.`,
      addedOwnedUnit,
      nextTeamUnitIds: [...teamUnitIds, unit.instanceId],
      selectedUnitId: unit.instanceId,
      sfx: 'place',
    };
  }

  const unplacedIdx = [...teamUnitIds]
    .reverse()
    .findIndex((id) => !s.placedTowers.some((t) => t.unitInstanceId === id));

  if (unplacedIdx < 0) {
    return {
      ok: false,
      message:
        'Todos os 6 guardiões do time já estão no campo. Recolha um deles para trocar.',
      addedOwnedUnit,
      sfx: 'error',
    };
  }

  const replaceIndex = teamUnitIds.length - 1 - unplacedIdx;
  const replacedUnit = s.ownedUnits.find(
    (u) => u.instanceId === teamUnitIds[replaceIndex],
  );
  const replacedName = replacedUnit
    ? getCharacterDef(replacedUnit.characterId).name
    : 'aliado';

  return {
    ok: true,
    message: `${def.name} assumiu a vaga de ${replacedName} no time ativo!`,
    addedOwnedUnit,
    nextTeamUnitIds: teamUnitIds.map((id, idx) =>
      idx === replaceIndex ? unit!.instanceId : id,
    ),
    selectedUnitId: unit.instanceId,
    sfx: 'place',
  };
}
