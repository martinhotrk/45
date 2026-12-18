import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateGravityCallAction,
  captureEnemyAction,
  placeTowerAtAction,
  recruitAllyCopyAction,
  removeTowerAction,
  resolveCaptureChoiceAction,
  sendToTeamFromStudioAction,
} from './actions/matchActions';
import {
  CHARACTER_ROSTER,
  DUPLICATE_CAPTURE_GOLD,
  DUPLICATE_CAPTURE_XP,
  LUNALITO_GRAVITY_CALL,
  LUNALITO_PASSIVE_TRAIT,
  MAX_COMMON_ATTACKERS_PER_TOWER,
  MAX_SPECIES_COPIES_IN_COLLECTION,
  MAX_SPECIES_COPIES_IN_TEAM,
  STAGE_ORDER,
  STAGES,
  gridCellToWorld,
} from './constants';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  SAVE_STORAGE_KEY,
  loadProgressSave,
  migrateRawSaveData,
} from './persistence';
import {
  applyDamageToGuardian,
  canAddUnitToTeam,
  canRecruitSpeciesCopy,
  computeActiveSynergies,
  computeGuardianMaxHp,
  createEnemyForWave,
  getCharacterDef,
  getUnitCategory,
  samplePathPosition,
} from './rules';
import { createInitialSimState, stepSimulation } from './simulation';
import { stepEnemyAttacksAndProjectiles } from './simulation/stepEnemyAttacks';
import type { PlacedTower } from '../types/game';

function placeUnitAtCell(
  s: ReturnType<typeof createInitialSimState>,
  unitInstanceId: string,
  teamIds: string[],
  col: number,
  row: number,
): PlacedTower {
  const layout = STAGES[s.stageId].gridLayout;
  const [wx, wz] = gridCellToWorld(col, row, layout);
  const res = placeTowerAtAction(s, unitInstanceId, teamIds, wx, wz, true);
  assert.equal(res.placed, true, `Failed placing ${unitInstanceId} at (${col},${row})`);
  const tower = s.placedTowers.find((t) => t.slotId === res.towerId);
  assert.ok(tower);
  return tower;
}

test('1. Preservação de classes existentes, 50 fases e dados de Lunálito na categoria Elementares', () => {
  assert.ok(STAGE_ORDER.length >= 50);
  const lunalito = getCharacterDef('lunalito');
  assert.equal(lunalito.name, 'Lunálito');
  assert.equal(getUnitCategory(lunalito), 'Elementares');
  assert.equal(lunalito.roleLabel, 'Tanque protetor');
  assert.equal(lunalito.elementLabel, 'Lunar');
  assert.equal(lunalito.faction, 'Aço');
  assert.equal(lunalito.unitClass, 'Caçador de Pesados');
  assert.equal(lunalito.cost, 125);
  assert.equal(lunalito.passiveTrait?.kind, 'couraca_cratera');
  assert.equal(lunalito.specialPower?.kind, 'gravity_call');

  // Classes existentes permanecem intactas
  const cipo = getCharacterDef('cipoalho');
  assert.equal(getUnitCategory(cipo), 'Padrão');
  assert.equal(cipo.unitClass, 'Ataque em Área');
  assert.ok(CHARACTER_ROSTER.some((c) => c.unitCategory === 'Elementares'));
});

test('2. Couraça de Cratera ativa em golpe direto >= 20% HP máx, ignora golpe fraco e ignora DoT', () => {
  const s = createInitialSimState('kenney-valley');
  const lunaUnit = s.ownedUnits.find((u) => u.characterId === 'lunalito')!;
  const tower = placeUnitAtCell(s, lunaUnit.instanceId, [lunaUnit.instanceId], 1, 2);

  const maxHp = computeGuardianMaxHp(getCharacterDef('lunalito'), 1);
  assert.equal(tower.maxHp, maxHp);
  assert.equal(tower.shield ?? 0, 0);

  // Golpe contínuo / DoT (isDirectHit = false) NÃO ativa Couraça mesmo com dano alto
  const heavyDmg = Math.ceil(maxHp * 0.25);
  applyDamageToGuardian(s, lunaUnit.instanceId, heavyDmg, {}, { isDirectHit: false });
  assert.equal(tower.shield ?? 0, 0, 'DoT não deve ativar Couraça de Cratera');

  // Golpe direto fraco (< 20% maxHp) NÃO ativa Couraça
  const weakDmg = Math.floor(maxHp * 0.15);
  applyDamageToGuardian(s, lunaUnit.instanceId, weakDmg, {}, { isDirectHit: true });
  assert.equal(tower.shield ?? 0, 0, 'Golpe abaixo de 20% HP máx não ativa Couraça');

  // Golpe direto forte (>= 20% maxHp) ativa Couraça e respeita cooldown
  let triggered = 0;
  applyDamageToGuardian(
    s,
    lunaUnit.instanceId,
    heavyDmg,
    { onShieldTriggered: () => { triggered += 1; } },
    { isDirectHit: true },
  );
  assert.equal(triggered, 1);
  const expectedShield = Math.round(maxHp * LUNALITO_PASSIVE_TRAIT.shieldGainRatio!);
  assert.equal(tower.shield, expectedShield);
  assert.equal(tower.couracaCooldown, LUNALITO_PASSIVE_TRAIT.cooldownSeconds);
});

test('3. Couraça de Cratera respeita cooldown de 8s, teto de 40% e não impede incapacitação fatal', () => {
  const s = createInitialSimState('kenney-valley');
  const lunaUnit = s.ownedUnits.find((u) => u.characterId === 'lunalito')!;
  const tower = placeUnitAtCell(s, lunaUnit.instanceId, [lunaUnit.instanceId], 1, 2);
  const maxHp = tower.maxHp;
  const capShield = Math.round(maxHp * LUNALITO_PASSIVE_TRAIT.maxShieldRatio!);

  // 1º golpe forte -> ativa escudo
  applyDamageToGuardian(s, lunaUnit.instanceId, Math.ceil(maxHp * 0.22), {}, { isDirectHit: true });
  assert.ok((tower.shield ?? 0) > 0);

  // Escudo absorve o próximo golpe antes do HP, e cooldown bloqueia reativação imediata
  const hpBefore = tower.hp;
  const shieldBefore = tower.shield ?? 0;
  const absorbedHit = 30;
  applyDamageToGuardian(s, lunaUnit.instanceId, absorbedHit, {}, { isDirectHit: true });
  assert.equal(tower.hp, hpBefore, 'Escudo deve absorver dano antes do HP');
  assert.equal(tower.shield, shieldBefore - absorbedHit);

  // Mesmo após reduzir parte do escudo com golpe forte durante cooldown, não reativa antes de 8s
  applyDamageToGuardian(s, lunaUnit.instanceId, Math.ceil(maxHp * 0.25), {}, { isDirectHit: true });
  assert.ok((tower.couracaCooldown ?? 0) > 0);

  // Avança 8s -> cooldown zera -> próximo golpe forte reativa e respeita teto máximo (40%)
  stepEnemyAttacksAndProjectiles(s, 8.1, {});
  assert.equal(tower.couracaCooldown, 0);
  // Simula escudo quase cheio e reativação para validar teto
  s.unitHealthByInstanceId[lunaUnit.instanceId].shield = capShield - 5;
  tower.shield = capShield - 5;
  applyDamageToGuardian(s, lunaUnit.instanceId, Math.ceil(maxHp * 0.22), {}, { isDirectHit: true });
  assert.ok((tower.shield ?? 0) <= capShield, 'Escudo nunca pode passar do teto máximo');

  // Golpe letal que excede escudo + HP incapacita normalmente
  applyDamageToGuardian(s, lunaUnit.instanceId, maxHp * 3, {}, { isDirectHit: true });
  assert.equal(tower.incapacitated, true);
  assert.equal(tower.hp, 0);
  assert.equal(tower.shield, 0);
});

test('4. Energia especial de Lunálito fica separada da vida/escudo e dispara Chamado da Gravidade manualmente', () => {
  const s = createInitialSimState('kenney-valley');
  const lunaUnit = s.ownedUnits.find((u) => u.characterId === 'lunalito')!;
  const tower = placeUnitAtCell(s, lunaUnit.instanceId, [lunaUnit.instanceId], 1, 2);

  // Coloca inimigo no alcance de ataque do Lunálito e verifica que ataque básico enche energia mas NÃO gasta sozinho
  const enemy = createEnemyForWave('scout', 1, 'en-e', s.stageId);
  const pos = samplePathPosition(0.01, s.stageId);
  enemy.pathProgress = 0.01;
  enemy.x = pos.x;
  enemy.y = pos.y;
  enemy.z = pos.z;
  s.enemies = [enemy];

  // Sem energia cheia -> não ativa Chamado da Gravidade
  const failEarly = activateGravityCallAction(s, tower.slotId);
  assert.equal(failEarly.activated, false);

  // Simula ataques básicos até completar energia máxima
  tower.energy = getCharacterDef('lunalito').maxEnergy;
  tower.cooldown = 0;
  stepSimulation(s, 0.02, {});
  assert.equal(
    tower.energy,
    getCharacterDef('lunalito').maxEnergy,
    'Energia especial de Chamado da Gravidade deve aguardar ativação manual',
  );
  assert.ok(tower.hp > 0);
  assert.equal(tower.shield, 0);

  // Ativa manualmente Chamado da Gravidade
  const hpBefore = tower.hp;
  const act = activateGravityCallAction(s, tower.slotId);
  assert.equal(act.activated, true);
  assert.equal(act.affectedCount, 1);
  assert.equal(tower.energy, 0);
  assert.equal(tower.hp, hpBefore, 'Especial não altera vida');
  assert.equal(enemy.tauntedByUnitId, tower.unitInstanceId);
  assert.equal(tower.specialCooldown, LUNALITO_GRAVITY_CALL.cooldownSeconds);

  // Durante recarga, não pode reativar mesmo com energia cheia
  tower.energy = getCharacterDef('lunalito').maxEnergy;
  const blockedCd = activateGravityCallAction(s, tower.slotId);
  assert.equal(blockedCd.activated, false);
});

test('5. Chamado da Gravidade prioriza Lunálito respeitando rota, alcance, cap de atacantes e golpe comprometido; recolher/KO limpa taunt', () => {
  const s = createInitialSimState('kenney-valley');
  const lunaUnit = s.ownedUnits.find((u) => u.characterId === 'lunalito')!;
  const allyUnit = s.ownedUnits.find((u) => u.characterId === 'cipoalho')!;
  s.gold += 300;
  const allyTower = placeUnitAtCell(s, allyUnit.instanceId, [allyUnit.instanceId], 1, 2);
  const lunaTower = placeUnitAtCell(s, lunaUnit.instanceId, [lunaUnit.instanceId], 2, 2);

  // Inimigos perto do Lunálito e do Cipoalho (mas ambos no alcance da rota)
  const pos = samplePathPosition(0.06, s.stageId);
  const enemies = [1, 2, 3].map((i) => {
    const en = createEnemyForWave('scout', 1, `taunt-${i}`, s.stageId);
    en.pathProgress = 0.06;
    en.x = pos.x;
    en.y = pos.y;
    en.z = pos.z;
    return en;
  });
  // Inimigo 3 já comprometido no Cipoalho -> não deve cancelar golpe comprometido!
  enemies[2].attackPhase = 'commit';
  enemies[2].attackTargetSlotId = allyTower.slotId;
  enemies[2].attackTargetUnitId = allyTower.unitInstanceId;
  enemies[2].attackTimer = 0.1;
  s.enemies = enemies;

  lunaTower.energy = getCharacterDef('lunalito').maxEnergy;
  const callRes = activateGravityCallAction(s, lunaTower.slotId);
  assert.equal(callRes.activated, true);

  // Inimigo 3 continua no commit sem ser cancelado
  stepEnemyAttacksAndProjectiles(s, 0.02, {});
  assert.equal(enemies[2].attackPhase, 'commit');
  assert.equal(enemies[2].attackTargetSlotId, allyTower.slotId);

  // No máximo MAX_COMMON_ATTACKERS_PER_TOWER (2) atacam o Lunálito simultaneamente
  const onLuna = s.enemies.filter((e) => e.attackTargetSlotId === lunaTower.slotId);
  assert.ok(onLuna.length <= MAX_COMMON_ATTACKERS_PER_TOWER);

  // Recolher Lunálito limpa provocação nos inimigos
  removeTowerAction(s, lunaTower.slotId, {});
  assert.equal(s.enemies.some((e) => e.tauntedByUnitId === lunaTower.unitInstanceId), false);
});

test('6. Múltiplas cópias na equipe (até 2), bloqueio na 3ª, estados independentes e sinergia sem inflar', () => {
  const s = createInitialSimState('kenney-valley');
  const firstLuna = s.ownedUnits.find((u) => u.characterId === 'lunalito')!;

  // Recruta 2ª cópia do Lunálito para o Banco
  const rec2 = recruitAllyCopyAction(s, 'lunalito');
  assert.equal(rec2.recruited, true);
  assert.ok(rec2.unit);
  const secondLuna = rec2.unit;
  assert.notEqual(secondLuna.instanceId, firstLuna.instanceId);

  // 3ª cópia na coleção deve ser bloqueada
  const rec3 = recruitAllyCopyAction(s, 'lunalito');
  assert.equal(rec3.recruited, false);
  assert.equal(canRecruitSpeciesCopy(s.ownedUnits, 'lunalito').allowed, false);

  // Espécies capturáveis nunca podem ser recrutadas pelo botão de cópia fora de combate
  const capBlock = recruitAllyCopyAction(s, 'tiquim-cap');
  assert.equal(capBlock.recruited, false);

  // Equipe aceita até 2 cópias da mesma espécie e bloqueia a 3ª
  const team = [firstLuna.instanceId, secondLuna.instanceId];
  const fakeThirdId = 'unit-fake-3';
  const sWithFake = [...s.ownedUnits, { ...firstLuna, instanceId: fakeThirdId }];
  const blockTeam = canAddUnitToTeam(sWithFake, team, fakeThirdId);
  assert.equal(blockTeam.allowed, false);

  const studioBlock = sendToTeamFromStudioAction(
    { ...s, ownedUnits: sWithFake },
    team,
    'lunalito',
  );
  assert.equal(studioBlock.ok, false);

  // Cada cópia tem vida/escudo/XP/posicionamento independentes e NÃO infla sinergia de Aço
  s.gold += 300;
  const t1 = placeUnitAtCell(s, firstLuna.instanceId, team, 1, 2);
  const t2 = placeUnitAtCell(s, secondLuna.instanceId, team, 2, 2);

  // Sinergia de Aço conta espécies distintas: 2 Lunálito contam como 1 (tier 0), não 2!
  const steelSyn = computeActiveSynergies([t1, t2]).find((sy) => sy.faction === 'Aço');
  assert.equal(steelSyn?.count, 1);
  assert.equal(steelSyn?.tier, 0);

  // Dano na cópia #1 não altera HP/escudo da cópia #2
  applyDamageToGuardian(s, t1.unitInstanceId, 85, {}, { isDirectHit: true });
  assert.ok(t1.hp < t2.hp);
  assert.ok((t1.shield ?? 0) > 0);
  assert.equal(t2.shield ?? 0, 0);
});

test('7. Captura repetida abre escolha entre recrutar nova cópia (até 2) ou fortalecer cópia selecionada', () => {
  const s = createInitialSimState('kenney-valley');

  // 1ª captura de Tiquim recruta normalmente
  const e1 = createEnemyForWave('scout', 1, 'cap-1', s.stageId);
  e1.hp = Math.floor(e1.maxHp * 0.2);
  const e2 = createEnemyForWave('scout', 1, 'cap-2', s.stageId);
  e2.hp = Math.floor(e2.maxHp * 0.2);
  const e3 = createEnemyForWave('scout', 1, 'cap-3', s.stageId);
  e3.hp = Math.floor(e3.maxHp * 0.2);
  s.enemies = [e1, e2, e3];

  const firstCap = captureEnemyAction(s, e1.id, true);
  assert.equal(firstCap.captured, true);
  assert.equal(firstCap.pendingChoice, undefined);
  assert.equal(s.ownedUnits.filter((u) => u.characterId === 'tiquim-cap').length, 1);

  // 2ª captura abre pendingChoice com canRecruitCopy = true
  const secondCap = captureEnemyAction(s, e2.id, true);
  assert.equal(secondCap.captured, true);
  assert.ok(secondCap.pendingChoice);
  assert.equal(secondCap.pendingChoice.canRecruitCopy, true);

  // Enquanto modal está aberto, clique duplicado é ignorado
  const blockedWhileOpen = captureEnemyAction(s, e3.id, true);
  assert.equal(blockedWhileOpen.captured, false);

  // Escolhe recrutar a 2ª cópia
  const recruitChoice = resolveCaptureChoiceAction(
    s,
    secondCap.pendingChoice.token,
    'recruit',
  );
  assert.equal(recruitChoice.resolved, true);
  assert.equal(s.pendingCaptureChoice, null);
  const tiquimCopies = s.ownedUnits.filter((u) => u.characterId === 'tiquim-cap');
  assert.equal(tiquimCopies.length, MAX_SPECIES_COPIES_IN_COLLECTION);

  // 3ª captura: limite de 2 cópias impede recrutar, mas permite fortalecer a cópia #2 escolhida!
  const thirdCap = captureEnemyAction(s, e3.id, true);
  assert.equal(thirdCap.captured, true);
  assert.ok(thirdCap.pendingChoice);
  assert.equal(thirdCap.pendingChoice.canRecruitCopy, false);

  const blockedRecruit = resolveCaptureChoiceAction(
    s,
    thirdCap.pendingChoice.token,
    'recruit',
  );
  assert.equal(blockedRecruit.resolved, false);
  assert.ok(s.pendingCaptureChoice, 'Escolha deve continuar aberta se recrutar falhou');

  const goldBefore = s.gold;
  const strengthenRes = resolveCaptureChoiceAction(
    s,
    thirdCap.pendingChoice.token,
    'strengthen',
    tiquimCopies[1].instanceId,
  );
  assert.equal(strengthenRes.resolved, true);
  assert.equal(s.gold - goldBefore, DUPLICATE_CAPTURE_GOLD);
  assert.equal(
    s.ownedUnits.find((u) => u.instanceId === tiquimCopies[1].instanceId)?.xp,
    DUPLICATE_CAPTURE_XP,
  );
  assert.equal(
    s.ownedUnits.find((u) => u.instanceId === tiquimCopies[0].instanceId)?.xp,
    0,
  );
  assert.equal(MAX_SPECIES_COPIES_IN_TEAM, 2);
});

test('8. Migração de save v1 -> v2 e sanitização de coleção salva com múltiplas cópias', () => {
  const v1Raw = JSON.stringify({
    schemaVersion: 1,
    maxUnlockedIndex: 12,
    selectedStageId: STAGE_ORDER[4],
    updatedAt: 999,
  });
  const migrated = migrateRawSaveData(v1Raw, null);
  assert.equal(migrated.schemaVersion, CURRENT_SAVE_SCHEMA_VERSION);
  assert.equal(migrated.maxUnlockedIndex, 12);
  assert.equal(migrated.selectedStageId, STAGE_ORDER[4]);

  // Save com coleção antiga contendo 3 cópias da mesma espécie e IDs duplicados é sanitizado
  const storageDump: Record<string, string> = {
    [SAVE_STORAGE_KEY]: JSON.stringify({
      schemaVersion: 1,
      maxUnlockedIndex: 3,
      savedCollection: {
        ownedUnits: [
          { instanceId: 'dup', characterId: 'lunalito', starLevel: 2, xp: 35 },
          { instanceId: 'dup', characterId: 'lunalito', starLevel: 1, xp: 10 },
          { instanceId: 'luna-3', characterId: 'lunalito', starLevel: 1, xp: 0 },
          { instanceId: 'invalida', characterId: 'nao-existe', starLevel: 1, xp: 0 },
        ],
        teamUnitIds: ['dup', 'dup', 'luna-3', 'inexistente'],
      },
    }),
  };
  const loaded = loadProgressSave({
    getItem: (k) => storageDump[k] ?? null,
    setItem: (k, v) => {
      storageDump[k] = v;
    },
  });
  assert.equal(loaded.schemaVersion, CURRENT_SAVE_SCHEMA_VERSION);
  assert.ok(loaded.savedCollection);
  assert.equal(loaded.savedCollection.ownedUnits.length, 2);
  assert.notEqual(
    loaded.savedCollection.ownedUnits[0].instanceId,
    loaded.savedCollection.ownedUnits[1].instanceId,
  );
  assert.equal(loaded.savedCollection.teamUnitIds.length, 0);
  assert.deepEqual(loaded.savedCollection.specialTeamUnitIds, ['dup']);
});
