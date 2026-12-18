import {
  CONTRACT_ARCHETYPES,
  CONTRACT_ECONOMY,
  PACTARIO_ID,
  computeAvailableBets,
  computeContractBonus,
  type ContractType,
} from '../data/pactarioConfig';
import { STAGES } from '../constants';
import { isEnemyKindCapturable } from '../rules/combatRules';
import { isPactarioContractEnabled } from '../rules/evolvedPowerRules';
import type {
  ActiveContract,
  ContractOffer,
  ContractResolutionResult,
  OwnedUnit,
  PactarioFieldStatus,
} from '../../types/game';
import type { SimState } from '../simulation/types';

/**
 * Verifica se Pactário está escalado em um dos espaços especiais (ou time ativo).
 */
export function isPactarioSelectedInSpecialTeam(
  ownedUnits: OwnedUnit[],
  specialTeamUnitIds: string[],
  teamUnitIds: string[] = [],
): boolean {
  const combined = [...specialTeamUnitIds, ...teamUnitIds];
  if (combined.length === 0) return false;
  return combined.some((id) => {
    const u = ownedUnits.find((unit) => unit.instanceId === id);
    return u?.characterId === PACTARIO_ID && isPactarioContractEnabled(u);
  });
}

/**
 * Retorna o estado real do Pactário para habilitar ou suspender contratos:
 * equipado no time, posicionado no mapa, vivo e não recolhido.
 */
export function getPactarioFieldStatus(
  sim: Pick<SimState, 'ownedUnits' | 'placedTowers' | 'unitHealthByInstanceId'>,
  teamUnitIds?: string[],
  specialTeamUnitIds?: string[],
): PactarioFieldStatus {
  const hasTeamFilter =
    teamUnitIds !== undefined || specialTeamUnitIds !== undefined;
  const equippedSet = new Set([
    ...(teamUnitIds ?? []),
    ...(specialTeamUnitIds ?? []),
  ]);

  if (hasTeamFilter) {
    const equippedPactario = sim.ownedUnits.some(
      (u) =>
        u.characterId === PACTARIO_ID &&
        isPactarioContractEnabled(u) &&
        equippedSet.has(u.instanceId),
    );
    if (!equippedPactario) {
      return 'not_equipped';
    }
  }

  const placedPactarios = sim.placedTowers.filter((t) => {
    if (t.characterId !== PACTARIO_ID) return false;
    const unit = sim.ownedUnits.find((u) => u.instanceId === t.unitInstanceId);
    if (!isPactarioContractEnabled(unit)) return false;
    return !hasTeamFilter || equippedSet.has(t.unitInstanceId);
  });

  if (placedPactarios.length === 0) {
    return 'not_placed';
  }

  const hasAlivePactario = placedPactarios.some((t) => {
    const rec = sim.unitHealthByInstanceId[t.unitInstanceId];
    const isAliveOnTower = !t.incapacitated && t.hp > 0;
    const isAliveInRecord = rec ? !rec.incapacitated && rec.hp > 0 : true;
    return isAliveOnTower && isAliveInRecord;
  });

  return hasAlivePactario ? 'active' : 'incapacitated';
}

/**
 * Conta o total de inimigos previstos para a onda.
 */
export function countEnemiesInWave(stageId: string, waveIndex: number): number {
  const stage = STAGES[stageId];
  if (!stage || !stage.waves[waveIndex]) return 0;
  return stage.waves[waveIndex].groups.reduce(
    (acc, group) => acc + group.count,
    0,
  );
}

/**
 * Gera deterministicamente a oferta disponível de contrato para a onda atual.
 * Exige Pactário equipado, posicionado no mapa, vivo e não recolhido.
 * Não permite rerrolar e funciona em tempo real (antes ou durante a onda).
 */
export function generateContractOffer(
  sim: SimState,
  specialTeamUnitIds: string[] = [],
  teamUnitIds: string[] = [],
): ContractOffer | null {
  const status = getPactarioFieldStatus(
    sim,
    teamUnitIds.length > 0 || specialTeamUnitIds.length > 0
      ? teamUnitIds
      : undefined,
    teamUnitIds.length > 0 || specialTeamUnitIds.length > 0
      ? specialTeamUnitIds
      : undefined,
  );
  if (status !== 'active') {
    return null;
  }

  const stage = STAGES[sim.stageId];
  if (!stage || sim.waveIndex >= stage.waves.length) {
    return null;
  }

  if (sim.activeContract && !sim.activeContract.resolved) {
    return null;
  }

  const availableBets = computeAvailableBets(sim.gold);
  if (availableBets.length === 0) {
    return null;
  }

  const waveDef = stage.waves[sim.waveIndex];
  const waveNumber = sim.waveIndex + 1;
  const totalEnemies = countEnemiesInWave(sim.stageId, sim.waveIndex);

  const hasCapturableEnemy = waveDef.groups.some(
    (g) => isEnemyKindCapturable(g.kind) && g.count > 0,
  );
  const canCapture =
    hasCapturableEnemy && sim.captureCharges >= 1 && !sim.pendingCaptureChoice;
  const hasActivePlacedGuardian = sim.placedTowers.some(
    (t) => !t.incapacitated && t.hp > 0,
  );

  const rotation: ContractType[] = [
    'farol_sob_controle',
    'equipe_de_pe',
    'captura_oportuna',
  ];
  let selectedType: ContractType = 'farol_sob_controle';

  for (let i = 0; i < rotation.length; i++) {
    const candidate = rotation[(sim.waveIndex + i) % rotation.length];
    if (candidate === 'captura_oportuna') {
      if (canCapture) {
        selectedType = candidate;
        break;
      }
    } else if (candidate === 'equipe_de_pe') {
      if (hasActivePlacedGuardian) {
        selectedType = candidate;
        break;
      }
    } else if (candidate === 'farol_sob_controle') {
      selectedType = candidate;
      break;
    }
  }

  const targetMaxLeaks = totalEnemies > 12 ? 1 : 0;
  let conditionDescription = '';

  if (selectedType === 'farol_sob_controle') {
    conditionDescription =
      targetMaxLeaks === 0
        ? 'Nenhum inimigo pode alcançar o fim da rota durante esta onda.'
        : `No máximo ${targetMaxLeaks} inimigo(s) podem alcançar o fim da rota durante esta onda.`;
  } else if (selectedType === 'equipe_de_pe') {
    conditionDescription =
      'Nenhum guardião ativo pode ficar incapacitado durante esta onda.';
  } else if (selectedType === 'captura_oportuna') {
    conditionDescription =
      'Capture pelo menos um inimigo elegível durante esta onda.';
  }

  const selectedBet = availableBets[0];
  const bonusAmount = computeContractBonus(selectedBet);
  const potentialReward = selectedBet + bonusAmount;
  const meta = CONTRACT_ARCHETYPES[selectedType];

  return {
    id: `contract-s${sim.stageId}-w${waveNumber}-${selectedType}`,
    waveNumber,
    type: selectedType,
    title: meta.title,
    conditionDescription,
    availableBets,
    selectedBet,
    potentialReward,
    bonusAmount,
    maxLoss: selectedBet,
    targetMaxLeaks:
      selectedType === 'farol_sob_controle' ? targetMaxLeaks : undefined,
  };
}

/**
 * Sincroniza em tempo real suspensão/reativação do contrato ativo e oferta disponível.
 * - Se Pactário sair de campo ou cair, suspende imediatamente sem perder o contrato.
 * - Se voltar ao campo na mesma onda, reativa automaticamente sem abrir janelas.
 */
export function syncContractState(
  sim: SimState,
  teamUnitIds?: string[],
  specialTeamUnitIds?: string[],
): PactarioFieldStatus {
  const status = getPactarioFieldStatus(sim, teamUnitIds, specialTeamUnitIds);

  if (sim.activeContract && !sim.activeContract.resolved) {
    sim.availableContractOffer = null;
    if (status === 'active') {
      sim.activeContract.suspended = false;
      sim.activeContract.suspensionReason = undefined;
    } else {
      sim.activeContract.suspended = true;
      sim.activeContract.suspensionReason = status;
    }
    return status;
  }

  const stage = STAGES[sim.stageId];
  if (
    status !== 'active' ||
    !stage ||
    sim.waveIndex >= stage.waves.length ||
    sim.lives <= 0
  ) {
    sim.availableContractOffer = null;
    return status;
  }

  const waveNumber = sim.waveIndex + 1;
  const existing = sim.availableContractOffer;
  if (existing && existing.waveNumber === waveNumber) {
    const availableBets = computeAvailableBets(sim.gold);
    if (availableBets.length === 0) {
      sim.availableContractOffer = null;
      return status;
    }
    const selectedBet = availableBets.includes(existing.selectedBet)
      ? existing.selectedBet
      : availableBets[0];
    const bonusAmount = computeContractBonus(selectedBet);
    sim.availableContractOffer = {
      ...existing,
      availableBets,
      selectedBet,
      bonusAmount,
      potentialReward: selectedBet + bonusAmount,
      maxLoss: selectedBet,
    };
    return status;
  }

  sim.availableContractOffer = generateContractOffer(
    sim,
    specialTeamUnitIds ?? [],
    teamUnitIds ?? [],
  );
  return status;
}

/**
 * Ativação em tempo real do contrato na onda atual sem pausar nem interromper a partida.
 * Debita a aposta uma única vez e exige Pactário vivo em campo.
 */
export function activateContractAction(
  sim: SimState,
  offer: ContractOffer,
  chosenBet: number,
  teamUnitIds?: string[],
  specialTeamUnitIds?: string[],
): {
  activated: boolean;
  contract: ActiveContract | null;
} {
  const fieldStatus = getPactarioFieldStatus(
    sim,
    teamUnitIds,
    specialTeamUnitIds,
  );
  if (fieldStatus !== 'active') {
    return { activated: false, contract: null };
  }
  if (sim.activeContract && !sim.activeContract.resolved) {
    return { activated: false, contract: null };
  }
  const stage = STAGES[sim.stageId];
  if (
    !stage ||
    sim.waveIndex >= stage.waves.length ||
    offer.waveNumber !== sim.waveIndex + 1
  ) {
    return { activated: false, contract: null };
  }
  if (
    !offer.availableBets.includes(chosenBet) ||
    chosenBet < CONTRACT_ECONOMY.MIN_BET_GOLD ||
    sim.gold < chosenBet
  ) {
    return { activated: false, contract: null };
  }

  sim.gold -= chosenBet;
  const bonus = computeContractBonus(chosenBet);

  const activeContract: ActiveContract = {
    id: offer.id,
    waveNumber: offer.waveNumber,
    type: offer.type,
    title: offer.title,
    conditionDescription: offer.conditionDescription,
    bet: chosenBet,
    bonusAmount: bonus,
    potentialReward: chosenBet + bonus,
    resolved: false,
    suspended: false,
    targetMaxLeaks: offer.targetMaxLeaks,
    waveLeaks: 0,
    waveIncapacitations: 0,
    waveCaptures: 0,
  };

  sim.activeContract = activeContract;
  sim.availableContractOffer = null;
  sim.lastContractResult = null;

  return {
    activated: true,
    contract: activeContract,
  };
}

/**
 * Registra evento de vazamento de inimigo apenas se o contrato estiver ativo (não suspenso).
 */
export function recordContractLeak(sim: SimState): void {
  if (
    sim.activeContract &&
    !sim.activeContract.resolved &&
    !sim.activeContract.suspended &&
    getPactarioFieldStatus(sim) === 'active'
  ) {
    sim.activeContract.waveLeaks += 1;
  }
}

/**
 * Registra incapacitação de guardião apenas se o contrato estiver ativo (não suspenso).
 */
export function recordContractIncapacitation(sim: SimState): void {
  if (
    sim.activeContract &&
    !sim.activeContract.resolved &&
    !sim.activeContract.suspended &&
    getPactarioFieldStatus(sim) === 'active'
  ) {
    sim.activeContract.waveIncapacitations += 1;
  }
}

/**
 * Registra captura bem-sucedida apenas se o contrato estiver ativo (não suspenso).
 */
export function recordContractCapture(sim: SimState): void {
  if (
    sim.activeContract &&
    !sim.activeContract.resolved &&
    !sim.activeContract.suspended &&
    getPactarioFieldStatus(sim) === 'active'
  ) {
    sim.activeContract.waveCaptures += 1;
  }
}

/**
 * Resolução atômica do contrato ao término da onda (ou derrota).
 * Contratos que terminarem a onda ainda suspensos expiram normalmente sem atravessar ondas.
 */
export function resolveContractOnWaveEnd(
  sim: SimState,
  isWaveCleared: boolean,
): ContractResolutionResult | null {
  sim.availableContractOffer = null;
  const contract = sim.activeContract;
  if (!contract || contract.resolved) {
    return null;
  }

  const stillSuspended =
    Boolean(contract.suspended) || getPactarioFieldStatus(sim) !== 'active';

  contract.resolved = true;
  let success = false;
  let expired = false;
  let failureReason = '';

  if (stillSuspended) {
    contract.suspended = true;
    contract.expired = true;
    expired = true;
    success = false;
    failureReason = isWaveCleared
      ? 'Pactário permaneceu indisponível até o fim da onda.'
      : 'Farol foi derrotado enquanto o contrato estava suspenso.';
  } else if (!isWaveCleared) {
    success = false;
    failureReason = 'Farol foi derrotado antes do fim da onda.';
  } else if (contract.type === 'farol_sob_controle') {
    const limit = contract.targetMaxLeaks ?? 0;
    if (contract.waveLeaks <= limit) {
      success = true;
    } else {
      failureReason = `${contract.waveLeaks} inimigo(s) alcançaram o Farol (limite máximo era ${limit}).`;
    }
  } else if (contract.type === 'equipe_de_pe') {
    if (contract.waveIncapacitations === 0) {
      success = true;
    } else {
      failureReason = `${contract.waveIncapacitations} guardião(ões) ficaram incapacitados nesta onda.`;
    }
  } else if (contract.type === 'captura_oportuna') {
    if (contract.waveCaptures >= 1) {
      success = true;
    } else {
      failureReason =
        'Nenhum inimigo elegível foi capturado durante esta onda.';
    }
  }

  contract.success = success;

  let betReturned = 0;
  let bonusPaid = 0;
  let totalPayout = 0;
  let netGain = -contract.bet;
  let summaryText = '';

  if (success) {
    betReturned = contract.bet;
    bonusPaid = contract.bonusAmount;
    totalPayout = contract.potentialReward;
    netGain = bonusPaid;
    sim.gold += totalPayout;
    summaryText = `Contrato Cumprido! +${bonusPaid} Ouro de lucro (+${totalPayout} Ouro recebidos no total).`;
  } else if (expired) {
    summaryText = `Contrato Expirado! ${failureReason}`;
  } else {
    summaryText = `Contrato Falhou! Perda da aposta de ${contract.bet} Ouro. ${failureReason}`;
  }

  const result: ContractResolutionResult = {
    contract: { ...contract },
    success,
    expired,
    betReturned,
    bonusPaid,
    totalPayout,
    netGain,
    failureReason: success ? undefined : failureReason,
    summaryText,
  };

  sim.lastContractResult = result;
  return result;
}
