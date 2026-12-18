import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STAGES,
  WAVE_COMPLETION_BASE_GOLD,
  gridCellToWorld,
} from './constants';
import {
  computeAvailableBets,
  computeContractBonus,
  PACTARIO_ID,
} from './data/pactarioConfig';
import {
  activateContractAction,
  generateContractOffer,
  getPactarioFieldStatus,
  isPactarioSelectedInSpecialTeam,
  recordContractCapture,
  recordContractIncapacitation,
  recordContractLeak,
  resolveContractOnWaveEnd,
  syncContractState,
} from './actions/contractActions';
import {
  captureEnemyAction,
  placeTowerAtAction,
  removeTowerAction,
  startWaveAction,
} from './actions/matchActions';
import { resetSimForStage } from './actions/matchLifecycle';
import {
  applyDamageToGuardian,
  canAddUnitToSpecialTeam,
  createEnemyForWave,
  getCharacterDef,
  getEnemyLeakLives,
  getUnitCategory,
  samplePathPosition,
} from './rules';
import { createInitialSimState, stepSimulation } from './simulation';

function getBuildWorldPos(stageId: string, index = 0): [number, number] {
  const layout = STAGES[stageId].gridLayout;
  const cells = layout.cells.filter((c) => c.kind === 'build');
  const cell = cells[index] ?? cells[0];
  return gridCellToWorld(cell.col, cell.row, layout);
}

test('1. Pactário pertence à categoria Heróis, tem ataque básico Selo de Tinta sem energia especial e sem status', () => {
  const def = getCharacterDef(PACTARIO_ID);
  assert.equal(getUnitCategory(def), 'Heróis');
  assert.equal(def.unitClass, 'Atirador');
  assert.equal(def.maxEnergy, 0);
  assert.equal(def.specialPower, undefined);

  const s = createInitialSimState('kenney-valley');
  const pactUnit = s.ownedUnits.find((u) => u.characterId === PACTARIO_ID);
  assert.ok(pactUnit);
  assert.equal(canAddUnitToSpecialTeam(s.ownedUnits, [], [], pactUnit.instanceId).allowed, true);

  const [wx, wz] = getBuildWorldPos(s.stageId, 0);
  const placeRes = placeTowerAtAction(s, pactUnit.instanceId, [pactUnit.instanceId], wx, wz, true);
  assert.equal(placeRes.placed, true);

  const enemy = createEnemyForWave('armored', 2, 'pact-target', s.stageId);
  const pos = samplePathPosition(0.03, s.stageId);
  enemy.pathProgress = 0.03;
  enemy.x = pos.x;
  enemy.y = pos.y;
  enemy.z = pos.z;
  s.enemies = [enemy];
  s.waveActive = true;

  let specialFired = false;
  for (let i = 0; i < 90; i++) {
    stepSimulation(s, 1 / 60, {
      onSpecial: () => {
        specialFired = true;
      },
    });
  }

  const tower = s.placedTowers.find((t) => t.unitInstanceId === pactUnit.instanceId)!;
  assert.equal(specialFired, false, 'Pactário não deve disparar Ataque Especial');
  assert.equal(tower.energy, 0);
  assert.ok(enemy.hp < enemy.maxHp, 'Selo de Tinta deve causar dano básico');
  assert.equal(enemy.slowTimer, 0);
  assert.equal(enemy.poisonTimer, 0);
  assert.equal(enemy.stunTimer ?? 0, 0);
});

test('2. Oferta exige Pactário equipado, posicionado no mapa, vivo e com ouro mínimo', () => {
  const s = createInitialSimState('kenney-valley');
  const pactUnit = s.ownedUnits.find((u) => u.characterId === PACTARIO_ID)!;

  assert.equal(isPactarioSelectedInSpecialTeam(s.ownedUnits, []), false);
  assert.equal(getPactarioFieldStatus(s, [], []), 'not_equipped');
  assert.equal(generateContractOffer(s, []), null);

  // Equipado no espaço especial, mas fora do mapa -> não gera oferta
  assert.equal(isPactarioSelectedInSpecialTeam(s.ownedUnits, [pactUnit.instanceId]), true);
  assert.equal(getPactarioFieldStatus(s, [], [pactUnit.instanceId]), 'not_placed');
  assert.equal(generateContractOffer(s, [pactUnit.instanceId]), null);

  // Posiciona Pactário no mapa -> libera oferta em tempo real
  const [wx, wz] = getBuildWorldPos(s.stageId, 0);
  const placeRes = placeTowerAtAction(s, pactUnit.instanceId, [pactUnit.instanceId], wx, wz, true);
  assert.equal(placeRes.placed, true);
  assert.equal(getPactarioFieldStatus(s, [], [pactUnit.instanceId]), 'active');
  const offer = generateContractOffer(s, [pactUnit.instanceId]);
  assert.ok(offer, 'Deve gerar oferta quando Pactário está ativo em campo');
  assert.ok(s.availableContractOffer, 'syncContractState deve disponibilizar oferta ao posicionar');

  // Ouro insuficiente impede oferta
  s.gold = 5;
  assert.equal(generateContractOffer(s, [pactUnit.instanceId]), null);
});

test('3. Economia das apostas: tiers 5%/10%/15% arredondados de 5 em 5, entre 10 e 40, e bônus máximo de 30', () => {
  assert.deepEqual(computeAvailableBets(5), []);
  assert.deepEqual(computeAvailableBets(10), [10]);
  assert.deepEqual(computeAvailableBets(180), [10, 20, 25]);
  assert.deepEqual(computeAvailableBets(500), [25, 40]);

  assert.equal(computeContractBonus(10), 8);
  assert.equal(computeContractBonus(20), 15);
  assert.equal(computeContractBonus(40), 30);
  assert.equal(computeContractBonus(100), 30, 'Bônus nunca deve passar de 30 moedas');
});

test('4. Fluxo em tempo real: iniciar onda não bloqueia e ativação funciona antes ou durante a onda sem reroll', () => {
  const s = createInitialSimState('kenney-valley');
  const pactUnit = s.ownedUnits.find((u) => u.characterId === PACTARIO_ID)!;
  const [wx, wz] = getBuildWorldPos(s.stageId, 0);
  placeTowerAtAction(s, pactUnit.instanceId, [pactUnit.instanceId], wx, wz, true);

  const offer1 = generateContractOffer(s, [pactUnit.instanceId])!;
  const offer2 = generateContractOffer(s, [pactUnit.instanceId])!;
  assert.equal(offer1.id, offer2.id);
  assert.equal(offer1.type, offer2.type);

  // Iniciar onda sem clicar no contrato inicia normalmente sem cobrança nem punição
  const goldBeforeWave = s.gold;
  const startRes = startWaveAction(s, new Set());
  assert.equal(startRes.started, true);
  assert.equal(s.waveActive, true);
  assert.equal(s.gold, goldBeforeWave);
  assert.equal(s.activeContract, null);
  assert.ok(s.availableContractOffer, 'Oferta permanece disponível durante a onda caso ignorada antes');

  // Jogador pode ativar o contrato em tempo real durante a onda ativa
  const bet = offer1.availableBets[offer1.availableBets.length - 1];
  const actRes = activateContractAction(s, offer1, bet, [], [pactUnit.instanceId]);
  assert.equal(actRes.activated, true);
  assert.equal(s.gold, goldBeforeWave - bet);
  assert.equal(actRes.contract?.bet, bet);
  assert.equal(s.availableContractOffer, null);

  // Ativar segundo contrato na mesma onda falha sem debitar ouro
  const actAgain = activateContractAction(s, offer1, bet, [], [pactUnit.instanceId]);
  assert.equal(actAgain.activated, false);
  assert.equal(s.gold, goldBeforeWave - bet);
});

test('5. Contrato Farol sob Controle aprova dentro do limite, reprova em vazamento e não altera vidas perdidas', () => {
  assert.equal(getEnemyLeakLives('scout', 0, 8), 1);
  assert.equal(getEnemyLeakLives('boss', 7, 8), 5);

  const s = createInitialSimState('kenney-valley');
  const pactUnit = s.ownedUnits.find((u) => u.characterId === PACTARIO_ID)!;
  const [wx, wz] = getBuildWorldPos(s.stageId, 0);
  placeTowerAtAction(s, pactUnit.instanceId, [pactUnit.instanceId], wx, wz, true);

  s.waveIndex = 0; // waveIndex 0 -> farol_sob_controle
  const offer = generateContractOffer(s, [pactUnit.instanceId])!;
  assert.equal(offer.type, 'farol_sob_controle');

  const bet = offer.availableBets[0];
  const goldStart = s.gold;
  assert.equal(activateContractAction(s, offer, bet, [], [pactUnit.instanceId]).activated, true);
  startWaveAction(s, new Set());
  s.spawnQueue = [];
  s.enemies = [];

  // Sem vazamentos -> vence e recebe aposta + bônus
  stepSimulation(s, 1 / 60, {});
  assert.equal(s.lastContractResult?.success, true);
  assert.equal(s.lastContractResult?.totalPayout, bet + offer.bonusAmount);
  assert.ok(s.gold >= goldStart + offer.bonusAmount);

  // Com vazamento acima do limite -> falha e não recebe retorno
  const sFail = createInitialSimState('kenney-valley');
  const pactFail = sFail.ownedUnits.find((u) => u.characterId === PACTARIO_ID)!;
  placeTowerAtAction(sFail, pactFail.instanceId, [pactFail.instanceId], wx, wz, true);
  sFail.waveIndex = 0;
  const offerFail = generateContractOffer(sFail, [pactFail.instanceId])!;
  const betFail = offerFail.availableBets[0];
  const goldBeforeFail = sFail.gold;
  assert.equal(activateContractAction(sFail, offerFail, betFail, [], [pactFail.instanceId]).activated, true);
  startWaveAction(sFail, new Set());
  sFail.spawnQueue = [];
  const leaker = createEnemyForWave('scout', 1, 'leak-1', sFail.stageId);
  leaker.pathProgress = 0.999;
  sFail.enemies = [leaker];

  stepSimulation(sFail, 0.2, {});
  assert.equal(sFail.lastContractResult?.success, false);
  assert.equal(sFail.lastContractResult?.totalPayout, 0);
  assert.equal(
    sFail.gold,
    goldBeforeFail - betFail + WAVE_COMPLETION_BASE_GOLD,
  );
});

test('6. Contrato Equipe de Pé exige guardião ativo, ignora queda prévia e falha com incapacitação de aliado na onda', () => {
  const s = createInitialSimState('kenney-valley');
  s.gold = 500;
  const pactUnit = s.ownedUnits.find((u) => u.characterId === PACTARIO_ID)!;
  const cipoUnit = s.ownedUnits.find((u) => u.characterId === 'cipoalho')!;
  const [wx0, wz0] = getBuildWorldPos(s.stageId, 0);
  const [wx1, wz1] = getBuildWorldPos(s.stageId, 1);

  placeTowerAtAction(s, pactUnit.instanceId, [pactUnit.instanceId], wx0, wz0, true);
  placeTowerAtAction(s, cipoUnit.instanceId, [cipoUnit.instanceId], wx1, wz1, true);
  s.waveIndex = 1; // rotação -> equipe_de_pe

  const offer = generateContractOffer(s, [pactUnit.instanceId], [cipoUnit.instanceId])!;
  assert.equal(offer.type, 'equipe_de_pe');

  const cipoTower = s.placedTowers.find((t) => t.unitInstanceId === cipoUnit.instanceId)!;
  // Incapacitação ocorrida ANTES da ativação não contamina contrato futuro
  cipoTower.incapacitated = true;
  cipoTower.hp = 0;
  cipoTower.incapacitated = false;
  cipoTower.hp = cipoTower.maxHp;

  assert.equal(
    activateContractAction(s, offer, offer.availableBets[0], [cipoUnit.instanceId], [pactUnit.instanceId]).activated,
    true,
  );
  startWaveAction(s, new Set());
  assert.equal(s.activeContract?.waveIncapacitations, 0);

  applyDamageToGuardian(s, cipoUnit.instanceId, cipoTower.maxHp + 50, {});
  assert.equal(s.activeContract?.waveIncapacitations, 1);

  s.spawnQueue = [];
  s.enemies = [];
  stepSimulation(s, 1 / 60, {});
  assert.equal(s.lastContractResult?.success, false);
});

test('7. Contrato Captura Oportuna pula sem cargas ou em onda sem capturáveis, e aprova via captureEnemyAction', () => {
  const s = createInitialSimState('kenney-valley');
  const pactUnit = s.ownedUnits.find((u) => u.characterId === PACTARIO_ID)!;
  const [wx0, wz0] = getBuildWorldPos(s.stageId, 0);
  placeTowerAtAction(s, pactUnit.instanceId, [pactUnit.instanceId], wx0, wz0, true);
  s.waveIndex = 2; // rotação -> captura_oportuna

  s.captureCharges = 0;
  const offerNoCharges = generateContractOffer(s, [pactUnit.instanceId])!;
  assert.notEqual(offerNoCharges.type, 'captura_oportuna');

  s.captureCharges = 2;
  const offer = generateContractOffer(s, [pactUnit.instanceId])!;
  assert.equal(offer.type, 'captura_oportuna');

  assert.equal(activateContractAction(s, offer, offer.availableBets[0], [], [pactUnit.instanceId]).activated, true);
  startWaveAction(s, new Set());
  s.spawnQueue = [];
  const capTarget = createEnemyForWave('scout', 1, 'cap-contract-1', s.stageId);
  capTarget.hp = Math.floor(capTarget.maxHp * 0.2);
  s.enemies = [capTarget];

  const capRes = captureEnemyAction(s, capTarget.id, true);
  assert.equal(capRes.captured, true);
  assert.equal(s.activeContract?.waveCaptures, 1);

  s.enemies = [];
  stepSimulation(s, 1 / 60, {});
  assert.equal(s.lastContractResult?.success, true);

  // Derrota / duplicação / reset
  const sDefeat = createInitialSimState('kenney-valley');
  const pactDefeat = sDefeat.ownedUnits.find((u) => u.characterId === PACTARIO_ID)!;
  placeTowerAtAction(sDefeat, pactDefeat.instanceId, [pactDefeat.instanceId], wx0, wz0, true);
  sDefeat.waveIndex = 0;
  const offDefeat = generateContractOffer(sDefeat, [pactDefeat.instanceId])!;
  activateContractAction(sDefeat, offDefeat, offDefeat.availableBets[0], [], [pactDefeat.instanceId]);
  startWaveAction(sDefeat, new Set());
  const goldAfterBet = sDefeat.gold;
  sDefeat.lives = 1;
  sDefeat.spawnQueue = [];
  const fatal = createEnemyForWave('armored', 1, 'fatal-1', sDefeat.stageId);
  fatal.pathProgress = 0.999;
  sDefeat.enemies = [fatal];
  stepSimulation(sDefeat, 0.2, {});
  assert.equal(sDefeat.lastContractResult?.success, false);
  assert.equal(sDefeat.gold, goldAfterBet);

  const duplicateResolve = resolveContractOnWaveEnd(sDefeat, true);
  assert.equal(duplicateResolve, null);

  const reset = resetSimForStage('kenney-valley');
  assert.equal(reset.sim.activeContract, null);
  assert.equal(reset.sim.availableContractOffer, null);
  assert.equal(reset.sim.lastContractResult, null);

  recordContractIncapacitation(reset.sim);
  assert.equal(reset.sim.activeContract, null);

  const normalStart = startWaveAction(reset.sim, new Set());
  assert.equal(normalStart.started, true);
});

test('8. Recolher Pactário suspende contrato imediatamente, congela progresso e reativa ao reposicionar na mesma onda', () => {
  const s = createInitialSimState('kenney-valley');
  const pactUnit = s.ownedUnits.find((u) => u.characterId === PACTARIO_ID)!;
  const [wx0, wz0] = getBuildWorldPos(s.stageId, 0);
  const place1 = placeTowerAtAction(s, pactUnit.instanceId, [pactUnit.instanceId], wx0, wz0, true);
  assert.equal(place1.placed, true);

  s.waveIndex = 0; // farol_sob_controle
  const offer = generateContractOffer(s, [pactUnit.instanceId])!;
  const bet = offer.availableBets[0];
  activateContractAction(s, offer, bet, [], [pactUnit.instanceId]);
  startWaveAction(s, new Set());
  assert.equal(s.activeContract?.suspended, false);

  // Recolhe o Pactário -> suspensão imediata e oferta bloqueada
  const removed = removeTowerAction(s, place1.towerId!, {});
  assert.equal(removed, true);
  assert.equal(s.activeContract?.suspended, true);
  assert.equal(s.activeContract?.suspensionReason, 'not_placed');
  assert.equal(s.availableContractOffer, null);

  // Enquanto suspenso, nenhum evento é registrado
  recordContractLeak(s);
  recordContractIncapacitation(s);
  recordContractCapture(s);
  assert.equal(s.activeContract?.waveLeaks, 0);
  assert.equal(s.activeContract?.waveIncapacitations, 0);
  assert.equal(s.activeContract?.waveCaptures, 0);

  // Reposiciona na mesma onda -> reativa automaticamente sem perder o contrato
  const [wx1, wz1] = getBuildWorldPos(s.stageId, 1);
  const place2 = placeTowerAtAction(s, pactUnit.instanceId, [pactUnit.instanceId], wx1, wz1, true);
  assert.equal(place2.placed, true);
  assert.equal(s.activeContract?.suspended, false);
  assert.equal(s.activeContract?.suspensionReason, undefined);

  // Conclui a onda ativo -> contrato resolve e paga normalmente
  s.spawnQueue = [];
  s.enemies = [];
  stepSimulation(s, 1 / 60, {});
  assert.equal(s.lastContractResult?.success, true);
  assert.equal(s.lastContractResult?.totalPayout, bet + offer.bonusAmount);
});

test('9. Morte do Pactário suspende antes de contar incapacitação (equipe_de_pe) e contrato suspenso expira ao fim da onda sem atravessar ondas', () => {
  const s = createInitialSimState('kenney-valley');
  s.gold = 500;
  const pactUnit = s.ownedUnits.find((u) => u.characterId === PACTARIO_ID)!;
  const cipoUnit = s.ownedUnits.find((u) => u.characterId === 'cipoalho')!;
  const [wx0, wz0] = getBuildWorldPos(s.stageId, 0);
  const [wx1, wz1] = getBuildWorldPos(s.stageId, 1);

  placeTowerAtAction(s, pactUnit.instanceId, [pactUnit.instanceId], wx0, wz0, true);
  placeTowerAtAction(s, cipoUnit.instanceId, [cipoUnit.instanceId], wx1, wz1, true);
  s.waveIndex = 1; // equipe_de_pe

  const offer = generateContractOffer(s, [pactUnit.instanceId], [cipoUnit.instanceId])!;
  assert.equal(offer.type, 'equipe_de_pe');
  const bet = offer.availableBets[0];
  activateContractAction(s, offer, bet, [cipoUnit.instanceId], [pactUnit.instanceId]);
  startWaveAction(s, new Set());

  const pactTower = s.placedTowers.find((t) => t.unitInstanceId === pactUnit.instanceId)!;
  const cipoTower = s.placedTowers.find((t) => t.unitInstanceId === cipoUnit.instanceId)!;

  // Queda do próprio Pactário: suspende imediatamente e NÃO conta falha para equipe_de_pe
  applyDamageToGuardian(s, pactUnit.instanceId, pactTower.maxHp + 50, {});
  assert.equal(s.activeContract?.suspended, true);
  assert.equal(s.activeContract?.suspensionReason, 'incapacitated');
  assert.equal(s.activeContract?.waveIncapacitations, 0);

  // Queda de aliado enquanto Pactário está morto também fica congelada
  applyDamageToGuardian(s, cipoUnit.instanceId, cipoTower.maxHp + 50, {});
  assert.equal(s.activeContract?.waveIncapacitations, 0);

  // Onda termina enquanto contrato ainda está suspenso -> expira na onda atual, sem atravessar para a próxima
  s.spawnQueue = [];
  s.enemies = [];
  stepSimulation(s, 1 / 60, {});
  assert.equal(s.waveIndex, 2);
  assert.equal(s.activeContract?.resolved, true);
  assert.equal(s.activeContract?.expired, true);
  assert.equal(s.lastContractResult?.expired, true);
  assert.equal(s.lastContractResult?.success, false);
  assert.equal(s.lastContractResult?.totalPayout, 0);

  // Entre ondas o Pactário reviveu e a onda 3 (waveIndex 2) já oferece contrato novo independente
  assert.equal(getPactarioFieldStatus(s), 'active');
  assert.ok(s.availableContractOffer);
  assert.equal(s.availableContractOffer?.waveNumber, 3);
  syncContractState(s, [cipoUnit.instanceId], [pactUnit.instanceId]);
  assert.equal(s.activeContract?.resolved, true);
});
