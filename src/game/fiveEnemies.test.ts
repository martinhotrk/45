import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ENEMY_ATTACK_PROFILES,
  STAGE_ORDER,
  STAGES,
  computeCofreloDividend,
} from './constants';
import {
  canCaptureEnemy,
  computeActiveSynergies,
  computeEffectiveUnitStats,
  computeSupportAuraForSlot,
  createEnemyForWave,
  getCharacterDef,
  getEffectiveRootDurationForEnemy,
  getEffectiveSlowForEnemy,
  isEnemyKindCapturable,
  isFrontalHitOnEnemy,
  resolveEscudecoShieldBlock,
  samplePathPosition,
} from './rules';
import { recoverGuardiansBetweenWaves } from './rules/guardianCombatRules';
import { applySpecialPowerOnHit } from './rules/powerRules';
import { createInitialSimState } from './simulation';
import { stepTowersAndProjectiles } from './simulation/stepCombat';
import { stepEnemiesAndParticles } from './simulation/stepEnemies';
import { stepEnemyAbilities } from './simulation/stepEnemyAbilities';
import { stepEnemyAttacksAndProjectiles } from './simulation/stepEnemyAttacks';
import type { OwnedUnit, PlacedTower } from '../types/game';

const noOp = () => {};

const baseSimCallbacks = {
  spawnPoints: {},
  onShot: noOp,
  onSpecial: noOp,
  onHit: noOp,
  onFaint: noOp,
  onEvolve: noOp,
  onBossAlert: noOp,
  onDamageBase: noOp,
  onLowHpCapturePrompt: noOp,
  onAutoEvolveMentor: noOp,
  onGameOver: noOp,
  onVictory: noOp,
};

function makeTestTower(
  slotId: string,
  characterId: string,
  x: number,
  z: number,
  starLevel: 1 | 2 | 3 = 1,
): { unit: OwnedUnit; tower: PlacedTower } {
  const def = getCharacterDef(characterId);
  const unit: OwnedUnit = {
    instanceId: `unit-${slotId}`,
    characterId,
    starLevel,
    xp: 0,
    xpToNext: 100,
  };
  const tower: PlacedTower = {
    slotId,
    x,
    y: 0.4,
    z,
    unitInstanceId: unit.instanceId,
    characterId,
    cooldown: 0,
    energy: 0,
    hp: 150,
    maxHp: 150,
    incapacitated: false,
    animState: 'Idle',
    animNonce: 0,
    facingYaw: 0,
    evolveAnimTimer: 0,
    targeting: 'first',
  };
  if (def.maxEnergy === 0) tower.energy = 0;
  return { unit, tower };
}

test('1. Todos os 5 novos inimigos são não capturáveis e preservam capturáveis existentes', () => {
  const newKinds = [
    'berranteiro',
    'escudeco',
    'desatador',
    'quebra_selo',
    'rastreiro',
  ] as const;

  for (const kind of newKinds) {
    assert.equal(isEnemyKindCapturable(kind), false, `${kind} não deve ser capturável`);
    const en = createEnemyForWave(kind, 1, `cap-check-${kind}`);
    en.hp = 1;
    assert.equal(canCaptureEnemy(en, 3), false, `canCaptureEnemy deve ser falso para ${kind}`);
  }

  for (const kind of ['scout', 'wisp', 'armored'] as const) {
    assert.equal(isEnemyKindCapturable(kind), true);
    const en = createEnemyForWave(kind, 1, `cap-ok-${kind}`);
    en.hp = Math.floor(en.maxHp * 0.2);
    assert.equal(canCaptureEnemy(en, 1), true);
  }
});

test('2. Berranteiro (Pulso de Ruído): atributos, raio, aviso, redução de cadência sem acúmulo e cancelamento por stun', () => {
  const b = createEnemyForWave('berranteiro', 1, 'b-1', 'kenney-valley');
  assert.equal(b.maxHp, 98);
  assert.equal(b.speed, 0.06);
  assert.equal(b.armor, 0.06);
  assert.equal(ENEMY_ATTACK_PROFILES.berranteiro.attackMode, 'support_only');
  assert.equal(ENEMY_ATTACK_PROFILES.berranteiro.damage, 0);

  const s = createInitialSimState('kenney-valley');
  const { unit: uNear, tower: tNear } = makeTestTower('slot-near', 'birutim', 1.2, 0);
  const { unit: uFar, tower: tFar } = makeTestTower('slot-far', 'zunzal', 3.5, 0);
  s.ownedUnits = [uNear, uFar];
  s.placedTowers = [tNear, tFar];

  b.x = 0;
  b.z = 0;
  b.abilityCooldown = 0;
  s.enemies = [b];

  // Entra em aviso de 0.85s quando guardião está dentro de 1.8u
  stepEnemyAbilities(s, 0.05);
  assert.equal(b.abilityPhase, 'windup');
  assert.ok((b.abilityWarningTimer ?? 0) > 0.75);

  // Antes da detonação, ainda não aplicou debuff
  assert.equal(tNear.cadenceDebuffTimer ?? 0, 0);

  // Completa os 0.85s de aviso e detona
  stepEnemyAbilities(s, 0.85);
  assert.equal(b.abilityPhase, 'idle');
  assert.ok((b.abilityCooldown ?? 0) >= 7.9);
  assert.ok(s.powerVfx.some((v) => v.kind === 'berranteiro_pulse'));
  assert.equal(tNear.cadenceDebuffAmount, 0.2);
  assert.ok(Math.abs((tNear.cadenceDebuffTimer ?? 0) - 1.75) < 0.05);
  assert.equal(tFar.cadenceDebuffTimer ?? 0, 0, 'Guardião fora de 1.8u não deve ser afetado');

  // Redução aplicada sobre a cadência final já calculada preservando bônus (Birutim / sinergias)
  const birutimDef = getCharacterDef('birutim');
  const synergies = computeActiveSynergies([tNear]);
  const cleanStats = computeEffectiveUnitStats(birutimDef, 1, synergies, 0.2, 0.25, 0);
  const debuffedStats = computeEffectiveUnitStats(birutimDef, 1, synergies, 0.2, 0.25, 0.2);
  assert.ok(debuffedStats.attackSpeed < cleanStats.attackSpeed);
  assert.equal(
    debuffedStats.attackSpeed,
    Number((birutimDef.attackSpeed * (1 + 0.2 * 0.6 + 0.25) * 0.8).toFixed(2)),
  );
  assert.equal(debuffedStats.damage, cleanStats.damage, 'Pulso de Ruído não reduz dano');
  assert.equal(debuffedStats.range, cleanStats.range, 'Pulso de Ruído não reduz alcance');

  // Não acumula nem estende uma redução já ativa
  tNear.cadenceDebuffTimer = 0.6;
  const b2 = createEnemyForWave('berranteiro', 1, 'b-2', 'kenney-valley');
  b2.x = 0.2;
  b2.z = 0;
  b2.abilityCooldown = 0;
  s.enemies = [b2];
  stepEnemyAbilities(s, 0.05);
  stepEnemyAbilities(s, 0.86);
  assert.ok(
    Math.abs((tNear.cadenceDebuffTimer ?? 0) - 0.6) < 0.01,
    'Segundo pulso não deve acumular nem estender debuff ativo',
  );

  // Atordoamento cancela preparo em andamento
  b2.abilityCooldown = 0;
  stepEnemyAbilities(s, 0.05);
  assert.equal(b2.abilityPhase, 'windup');
  b2.stunTimer = 1.0;
  b2.stunType = 'stun';
  stepEnemyAbilities(s, 0.05);
  assert.equal(b2.abilityPhase, 'idle');
});

test('3. Escudeco (Guarda Frontal): reserva 30%, cone frontal 110°, bypass pelas costas/zonas e Bumbatu intacto na reserva', () => {
  const esc = createEnemyForWave('escudeco', 1, 'esc-1', 'kenney-valley');
  assert.equal(esc.maxHp, 132);
  assert.equal(esc.speed, 0.052);
  assert.equal(esc.armor, 0.12);
  assert.equal(esc.shieldMaxHp, Math.round(132 * 0.3));
  assert.equal(esc.shieldHp, esc.shieldMaxHp);
  assert.equal(ENEMY_ATTACK_PROFILES.escudeco.damage, 18);
  assert.equal(ENEMY_ATTACK_PROFILES.escudeco.range, 1.7);
  assert.equal(ENEMY_ATTACK_PROFILES.escudeco.attackInterval, 2.4);
  assert.equal(ENEMY_ATTACK_PROFILES.escudeco.windupDuration, 0.65);

  esc.x = 0;
  esc.z = 0;
  esc.yaw = 0; // Olhando para +Z
  esc.travelYaw = 0;

  // Ataque frontal (+Z, dentro de 110°)
  assert.equal(isFrontalHitOnEnemy(esc, 0, 2), true);
  assert.equal(isFrontalHitOnEnemy(esc, 1.0, 2), true);
  // Ataque pelas costas (-Z) e flanco aberto
  assert.equal(isFrontalHitOnEnemy(esc, 0, -2), false);
  assert.equal(isFrontalHitOnEnemy(esc, 2, -0.5), false);

  // Bloqueia 40% do dano bruto frontal enquanto houver reserva
  const resFront = resolveEscudecoShieldBlock(25, esc, 0, 2, true);
  assert.equal(resFront.wasBlocked, true);
  assert.equal(resFront.blockedAmount, 10);
  assert.equal(resFront.rawAfterBlock, 15);
  assert.equal(esc.shieldHp, (esc.shieldMaxHp ?? 40) - 10);

  // Ataque pelas costas ignora escudo e não gasta reserva
  const shieldBeforeRear = esc.shieldHp;
  const resRear = resolveEscudecoShieldBlock(25, esc, 0, -2, true);
  assert.equal(resRear.wasBlocked, false);
  assert.equal(resRear.blockedAmount, 0);
  assert.equal(resRear.rawAfterBlock, 25);
  assert.equal(esc.shieldHp, shieldBeforeRear);

  // Zona de dano no chão (isDirectAttack = false) mesmo à frente ignora escudo
  const resZone = resolveEscudecoShieldBlock(25, esc, 0, 2, false);
  assert.equal(resZone.wasBlocked, false);
  assert.equal(resZone.rawAfterBlock, 25);
  assert.equal(esc.shieldHp, shieldBeforeRear);

  // Quebra de armadura de Bumbatu reduz armadura natural (armorStripTimer), sem reduzir shieldHp
  const s = createInitialSimState('kenney-valley');
  const { unit: bumbatuUnit, tower: bumbatuTower } = makeTestTower('slot-b', 'bumbatu', 0, 1.2);
  s.ownedUnits = [bumbatuUnit];
  s.placedTowers = [bumbatuTower];
  s.enemies = [esc];
  applySpecialPowerOnHit(
    s,
    bumbatuTower,
    getCharacterDef('bumbatu'),
    esc,
    10,
    baseSimCallbacks,
    noOp,
  );
  assert.ok((esc.armorStripTimer ?? 0) > 0, 'Bumbatu deve quebrar armadura natural');
  assert.equal(esc.shieldHp, shieldBeforeRear, 'Bumbatu não deve reduzir reserva do escudo');

  // Esgota a reserva em ataque frontal e confirma shattered
  const resBreak = resolveEscudecoShieldBlock(100, esc, 0, 2, true);
  assert.equal(resBreak.wasBlocked, true);
  assert.equal(resBreak.blockedAmount, shieldBeforeRear);
  assert.equal(resBreak.shattered, true);
  assert.equal(esc.shieldHp, 0);

  // Depois de esgotar, ataques frontais não bloqueiam mais
  const resPostBreak = resolveEscudecoShieldBlock(25, esc, 0, 2, true);
  assert.equal(resPostBreak.wasBlocked, false);
  assert.equal(resPostBreak.rawAfterBlock, 25);
});

test('4. Desatador (Passo Desatado): reduz lentidão em 30% e raiz em 40% em ataques diretos e zonas persistentes', () => {
  const des = createEnemyForWave('desatador', 1, 'des-1', 'kenney-valley');
  assert.equal(des.maxHp, 92);
  assert.equal(des.speed, 0.07);
  assert.equal(des.armor, 0.04);
  assert.equal(ENEMY_ATTACK_PROFILES.desatador.damage, 9);
  assert.equal(ENEMY_ATTACK_PROFILES.desatador.range, 1.55);
  assert.equal(ENEMY_ATTACK_PROFILES.desatador.attackInterval, 1.7);
  assert.equal(ENEMY_ATTACK_PROFILES.desatador.windupDuration, 0.4);

  const scout = createEnemyForWave('scout', 1, 'sc-1', 'kenney-valley');

  // Redução de fórmulas
  assert.equal(getEffectiveSlowForEnemy(des, 0.4), 0.28);
  assert.equal(getEffectiveSlowForEnemy(scout, 0.4), 0.4);
  assert.equal(getEffectiveRootDurationForEnemy(des, 2.0), 1.2);
  assert.equal(getEffectiveRootDurationForEnemy(scout, 2.0), 2.0);

  // Simulação com zona persistente (Cipoalho spore/root) + ticks consecutivos sem restaurar duração cheia
  const s = createInitialSimState('kenney-valley');
  const startPos = samplePathPosition(0, 'kenney-valley');
  des.pathProgress = 0;
  scout.pathProgress = 0;
  s.enemies = [des, scout];
  s.hazardZones = [
    {
      id: 'hz-root',
      x: startPos.x,
      y: startPos.y,
      z: startPos.z,
      radius: 2.0,
      duration: 2.5,
      age: 0,
      dps: 0,
      slowFactor: 0.4,
      kind: 'spore',
      color: '#22c55e',
      sourceCharacterId: 'cipoalho',
      rootDuration: 2.0,
      rootedEnemyIds: [],
    },
  ];

  // Tick 1: zona aplica lentidão reduzida (0.28) e raiz reduzida (1.2s) no Desatador, vs cheia no Tiquim (2.0s)
  stepEnemiesAndParticles(s, 0.1, baseSimCallbacks);
  assert.equal(des.slowFactor, 0.28);
  assert.equal(scout.slowFactor, 0.4);
  assert.equal(des.stunType, 'root');
  assert.ok(Math.abs((des.stunTimer ?? 0) - 1.2) < 0.05);
  assert.ok(Math.abs((scout.stunTimer ?? 0) - 2.0) < 0.05);

  // Avança 1.3s em múltiplos ticks dentro da zona: Desatador já se soltou antes de Tiquim
  for (let i = 0; i < 13; i++) {
    stepEnemiesAndParticles(s, 0.1, baseSimCallbacks);
  }
  assert.equal(des.stunTimer ?? 0, 0, 'Desatador deve se soltar da raiz antes dos demais');
  assert.ok((scout.stunTimer ?? 0) > 0.5, 'Tiquim ainda deve permanecer enraizado');
  assert.ok(des.pathProgress > 0, 'Desatador retoma avanço normalmente após soltar');

  // Zona de Nevoar (resonance) aplica lentidão reduzida no Desatador
  const desRes = createEnemyForWave('desatador', 1, 'des-2', 'kenney-valley');
  const midPos = samplePathPosition(0.3, 'kenney-valley');
  desRes.pathProgress = 0.3;
  desRes.x = midPos.x;
  desRes.y = midPos.y;
  desRes.z = midPos.z;
  s.enemies = [desRes];
  s.hazardZones = [
    {
      id: 'hz-veu',
      x: midPos.x,
      y: midPos.y,
      z: midPos.z,
      radius: 2.0,
      duration: 2.0,
      age: 0,
      dps: 0,
      slowFactor: 0.35,
      kind: 'resonance',
      color: '#60a5fa',
      sourceCharacterId: 'nevoar',
    },
  ];
  stepEnemiesAndParticles(s, 0.1, baseSimCallbacks);
  assert.equal(desRes.slowFactor, Number((0.35 * 0.7).toFixed(4)));

  // Atordoamento e empurrão normais não são reduzidos no Desatador
  const { unit: uLajota, tower: tLajota } = makeTestTower('slot-laj', 'lajota-cap', midPos.x, midPos.z);
  s.ownedUnits = [uLajota];
  s.placedTowers = [tLajota];
  applySpecialPowerOnHit(
    s,
    tLajota,
    getCharacterDef('lajota-cap'),
    desRes,
    10,
    baseSimCallbacks,
    noOp,
  );
  assert.equal(desRes.stunType, 'stun');
  assert.ok((desRes.stunTimer ?? 0) >= 1.9);

  const progressBeforeKb = desRes.pathProgress;
  const { unit: uCon, tower: tCon } = makeTestTower('slot-con', 'conchelo', midPos.x, midPos.z);
  applySpecialPowerOnHit(
    s,
    tCon,
    getCharacterDef('conchelo'),
    desRes,
    10,
    baseSimCallbacks,
    noOp,
  );
  assert.ok(desRes.pathProgress < progressBeforeKb, 'Empurrão de Conchelo deve funcionar normalmente no Desatador');
});

test('5. Quebra-selo (Ruptura de Aura): reduz 40% das auras passivas locais por 2s sem afetar Vento a Favor, sinergias ou Cofrelo', () => {
  const qs = createEnemyForWave('quebra_selo', 1, 'qs-1', 'kenney-valley');
  assert.equal(qs.maxHp, 110);
  assert.equal(qs.speed, 0.058);
  assert.equal(qs.armor, 0.08);
  assert.equal(ENEMY_ATTACK_PROFILES.quebra_selo.damage, 12);
  assert.equal(ENEMY_ATTACK_PROFILES.quebra_selo.range, 1.55);
  assert.equal(ENEMY_ATTACK_PROFILES.quebra_selo.attackInterval, 2.2);
  assert.equal(ENEMY_ATTACK_PROFILES.quebra_selo.windupDuration, 0.6);

  const s = createInitialSimState('kenney-valley');
  const { unit: uBirutim, tower: tBirutim } = makeTestTower('slot-bir', 'birutim', 0.8, 0);
  const { unit: uAlly, tower: tAlly } = makeTestTower('slot-ally', 'conchelo', 1.2, 0.4);
  const { unit: uCofrelo, tower: tCofrelo } = makeTestTower('slot-cof', 'cofrelo', 1.4, -0.4);
  s.ownedUnits = [uBirutim, uAlly, uCofrelo];
  s.placedTowers = [tBirutim, tAlly, tCofrelo];

  // Sem interferência: Birutim 1★ dá aura local base (0.22) para tAlly
  const rawAura = computeSupportAuraForSlot(tAlly.slotId, s.placedTowers, s.ownedUnits);
  assert.ok(rawAura > 0);

  // Ativa Vento a Favor em tAlly
  tAlly.speedBuffTimer = 3.0;
  tAlly.speedBuffAmount = 0.25;

  // Quebra-selo detona pulso dentro de 1.8u
  qs.x = 0.8;
  qs.z = 0;
  qs.abilityCooldown = 0;
  s.enemies = [qs];

  stepEnemyAbilities(s, 0.05);
  assert.equal(qs.abilityPhase, 'windup');
  stepEnemyAbilities(s, 0.92);

  assert.ok(s.powerVfx.some((v) => v.kind === 'quebra_selo_pulse'));
  assert.equal(tAlly.auraInterferenceAmount, 0.4);
  assert.ok(Math.abs((tAlly.auraInterferenceTimer ?? 0) - 2.0) < 0.05);

  // Aura passiva local cai 40%
  const reducedAura = computeSupportAuraForSlot(tAlly.slotId, s.placedTowers, s.ownedUnits);
  assert.equal(reducedAura, Number((rawAura * 0.6).toFixed(4)));

  // Vento a Favor e sinergias globais não são reduzidos!
  assert.equal(tAlly.speedBuffAmount, 0.25);
  const synCombate = computeActiveSynergies([tAlly, tCofrelo]); // Combate ou Fera conforme elenco
  const statsUnderInterference = computeEffectiveUnitStats(
    getCharacterDef('conchelo'),
    1,
    synCombate,
    reducedAura,
    tAlly.speedBuffAmount,
  );
  const statsWithoutVento = computeEffectiveUnitStats(
    getCharacterDef('conchelo'),
    1,
    synCombate,
    reducedAura,
    0,
  );
  assert.ok(statsUnderInterference.attackSpeed > statsWithoutVento.attackSpeed);

  // Dividendos de Cofrelo não são reduzidos por interferência de aura
  assert.equal(computeCofreloDividend(50, 1), 3);
  assert.equal(tCofrelo.incapacitated, false);

  // Após expirar 2s de interferência, a aura volta ao normal
  for (let i = 0; i < 22; i++) {
    stepTowersAndProjectiles(s, 0.1, baseSimCallbacks);
  }
  assert.equal(tAlly.auraInterferenceTimer ?? 0, 0);
  assert.equal(computeSupportAuraForSlot(tAlly.slotId, s.placedTowers, s.ownedUnits), rawAura);
});

test('6. Rastreiro (Mira Distante): prioriza o guardião mais distante válido, respeita provocação, teto 2, stun e Dobrim', () => {
  const ras = createEnemyForWave('rastreiro', 1, 'ras-1', 'kenney-valley');
  assert.equal(ras.maxHp, 86);
  assert.equal(ras.speed, 0.072);
  assert.equal(ras.armor, 0.04);
  assert.equal(ENEMY_ATTACK_PROFILES.rastreiro.damage, 12);
  assert.equal(ENEMY_ATTACK_PROFILES.rastreiro.range, 2.85);
  assert.equal(ENEMY_ATTACK_PROFILES.rastreiro.attackInterval, 2.8);
  assert.equal(ENEMY_ATTACK_PROFILES.rastreiro.windupDuration, 0.9);
  assert.equal(ENEMY_ATTACK_PROFILES.rastreiro.projectileSpeed, 6.5);

  const s = createInitialSimState('kenney-valley');
  const { unit: uClose, tower: tClose } = makeTestTower('slot-close', 'dobrim', 0.8, 0);
  const { unit: uFar, tower: tFar } = makeTestTower('slot-far', 'cipoalho', 2.5, 0);
  const { unit: uTooFar, tower: tTooFar } = makeTestTower('slot-toofar', 'zunzal', 3.4, 0);
  s.ownedUnits = [uClose, uFar, uTooFar];
  s.placedTowers = [tClose, tFar, tTooFar];

  ras.x = 0;
  ras.z = 0;
  s.enemies = [ras];

  // Escolhe o guardião mais distante dentro de 2.85u (slot-far em 2.5u, ignorando slot-toofar em 3.4u)
  stepEnemyAttacksAndProjectiles(s, 0.05, baseSimCallbacks);
  assert.equal(ras.attackPhase, 'windup');
  assert.equal(ras.attackTargetSlotId, 'slot-far');

  // Dispara projétil amarelo #fde047 após 0.9s de aviso + 0.15s de disparo; Dobrim próximo aciona Reflexo Elástico
  stepEnemyAttacksAndProjectiles(s, 0.92, baseSimCallbacks);
  assert.equal(ras.attackPhase, 'commit');
  stepEnemyAttacksAndProjectiles(s, 0.18, baseSimCallbacks);
  assert.equal(s.enemyProjectiles.length, 1);
  assert.equal(s.enemyProjectiles[0].color, '#fde047');
  assert.equal(s.enemyProjectiles[0].sourceEnemyKind, 'rastreiro');

  // Simula chegada do projétil no alvo -> ativa Reflexo Elástico via Dobrim aliado
  let elasticTriggered = false;
  for (let i = 0; i < 15 && s.enemyProjectiles.length > 0; i++) {
    stepEnemyAttacksAndProjectiles(s, 0.05, {
      ...baseSimCallbacks,
      onElasticReflex: () => {
        elasticTriggered = true;
      },
    });
  }
  assert.equal(elasticTriggered, true, 'Projétil de Rastreiro deve acionar Reflexo Elástico de Dobrim');
  assert.ok((tFar.evadeFlashTimer ?? 0) > 0, 'Projétil de Rastreiro deve ativar evadeFlashTimer via Dobrim');

  // Provocação de Lunálito sobrepõe mira distante
  const { unit: uLuna, tower: tLuna } = makeTestTower('slot-luna', 'lunalito', 1.1, 0);
  s.ownedUnits.push(uLuna);
  s.placedTowers.push(tLuna);
  ras.attackPhase = 'moving';
  ras.attackCooldown = 0;
  ras.attackTargetSlotId = null;
  ras.tauntedByUnitId = uLuna.instanceId;
  ras.tauntTimer = 3.0;
  stepEnemyAttacksAndProjectiles(s, 0.05, baseSimCallbacks);
  assert.equal(ras.attackTargetSlotId, 'slot-luna');

  // Teto de 2 atacantes comuns por guardião respeitado
  ras.attackPhase = 'moving';
  ras.attackTargetSlotId = null;
  ras.tauntedByUnitId = null;
  ras.tauntTimer = 0;
  const r2 = createEnemyForWave('rastreiro', 1, 'ras-2', 'kenney-valley');
  const r3 = createEnemyForWave('rastreiro', 1, 'ras-3', 'kenney-valley');
  r2.x = 0;
  r2.z = 0.2;
  r3.x = 0;
  r3.z = -0.2;
  s.enemies = [ras, r2, r3];
  stepEnemyAttacksAndProjectiles(s, 0.05, baseSimCallbacks);
  const attackersOnFar = s.enemies.filter((e) => e.attackTargetSlotId === 'slot-far').length;
  assert.equal(attackersOnFar, 2, 'Máximo de 2 atacantes comuns em slot-far');
  assert.equal(r3.attackTargetSlotId, 'slot-luna', 'Terceiro Rastreiro deve redirecionar para o próximo alvo mais distante');
});

test('7. Limpeza de debuffs entre ondas e programação de estreias nas 50 fases (e Fase 44 preservada)', () => {
  const s = createInitialSimState('kenney-valley');
  const { unit, tower } = makeTestTower('slot-1', 'cipoalho', 0, 0);
  tower.cadenceDebuffTimer = 1.5;
  tower.cadenceDebuffAmount = 0.2;
  tower.auraInterferenceTimer = 1.8;
  tower.auraInterferenceAmount = 0.4;
  s.ownedUnits = [unit];
  s.placedTowers = [tower];

  recoverGuardiansBetweenWaves(s);
  assert.equal(tower.cadenceDebuffTimer, 0);
  assert.equal(tower.cadenceDebuffAmount, 0);
  assert.equal(tower.auraInterferenceTimer, 0);
  assert.equal(tower.auraInterferenceAmount, 0);

  const stageHasKind = (mapIdx: number, kind: string) =>
    STAGES[STAGE_ORDER[mapIdx - 1]].waves.some((w) =>
      w.groups.some((g) => g.kind === kind),
    );

  // Berranteiro estreia nas Fases 5-6
  assert.equal(stageHasKind(4, 'berranteiro'), false);
  assert.equal(stageHasKind(5, 'berranteiro'), true);
  assert.equal(stageHasKind(6, 'berranteiro'), true);

  // Escudeco estreia nas Fases 14-16
  assert.equal(stageHasKind(13, 'escudeco'), false);
  assert.equal(stageHasKind(14, 'escudeco'), true);
  assert.equal(stageHasKind(16, 'escudeco'), true);

  // Desatador estreia nas Fases 18-20
  assert.equal(stageHasKind(17, 'desatador'), false);
  assert.equal(stageHasKind(18, 'desatador'), true);
  assert.equal(stageHasKind(20, 'desatador'), true);

  // Quebra-selo estreia nas Fases 24-26
  assert.equal(stageHasKind(23, 'quebra_selo'), false);
  assert.equal(stageHasKind(24, 'quebra_selo'), true);
  assert.equal(stageHasKind(26, 'quebra_selo'), true);

  // Rastreiro estreia nas Fases 30-32 e segue até a Fase 50
  assert.equal(stageHasKind(29, 'rastreiro'), false);
  assert.equal(stageHasKind(30, 'rastreiro'), true);
  assert.equal(stageHasKind(32, 'rastreiro'), true);
  assert.equal(stageHasKind(50, 'rastreiro'), true);

  // Fase 44 preserva props brasileiros
  const stage44 = STAGES[STAGE_ORDER[43]];
  assert.equal(stage44.mapIndex, 44);
  assert.ok(
    stage44.usedAssets?.some((a) => a.startsWith('brazil/')),
    'Fase 44 deve preservar cenário e props brasileiros',
  );
});
