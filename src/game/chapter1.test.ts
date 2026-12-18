import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STAGE_ORDER,
  STAGES,
} from './constants';
import { getStageUnlockReward } from './rules';
import { createEnemyForWave } from './rules/combatRules';
import { buildWaveSpawnQueue, createInitialSimState } from './simulation';
import { stepEnemiesAndParticles } from './simulation/stepEnemies';

test('1. Capítulo 1 aplica curva de ondas C2 rigorosamente (Fases 1-2: 4, Fases 3-4: 5, Fases 5-6: 6, Fases 7-10: 8)', () => {
  const expectedLengths: Record<number, number> = {
    1: 4,
    2: 4,
    3: 5,
    4: 5,
    5: 6,
    6: 6,
    7: 8,
    8: 8,
    9: 8,
    10: 8,
  };

  for (let mapIdx = 1; mapIdx <= 10; mapIdx++) {
    const stageId = STAGE_ORDER[mapIdx - 1];
    const stage = STAGES[stageId];
    assert.ok(stage, `Fase ${mapIdx} (${stageId}) deve existir`);
    assert.equal(
      stage.waves.length,
      expectedLengths[mapIdx],
      `Fase ${mapIdx} (${stageId}) esperava ${expectedLengths[mapIdx]} ondas, obteve ${stage.waves.length}`,
    );
  }
});

test('2. Composição de inimigos do Capítulo 1 respeita introdução gradual e ausência de healer/splitter', () => {
  for (let mapIdx = 1; mapIdx <= 10; mapIdx++) {
    const stageId = STAGE_ORDER[mapIdx - 1];
    const stage = STAGES[stageId];

    for (const wave of stage.waves) {
      const kinds = new Set(wave.groups.map((g) => g.kind));

      // Sem curandeiro e sem divisor em nenhuma das 10 fases
      assert.equal(kinds.has('healer'), false, `Fase ${mapIdx} não deve ter healer`);
      assert.equal(kinds.has('splitter'), false, `Fase ${mapIdx} não deve ter splitter`);

      // Fases 1 a 3: apenas batedor (scout)
      if (mapIdx <= 3) {
        assert.equal(kinds.has('wisp'), false, `Fase ${mapIdx} não deve ter wisp`);
        assert.equal(kinds.has('armored'), false, `Fase ${mapIdx} não deve ter armored`);
        assert.equal(kinds.has('boss'), false, `Fase ${mapIdx} não deve ter boss`);
        assert.ok(kinds.has('scout'), `Fase ${mapIdx} deve ter scout`);
      }

      // Fases 4 a 6: apenas batedor e espectro (wisp)
      if (mapIdx >= 4 && mapIdx <= 6) {
        assert.equal(kinds.has('armored'), false, `Fase ${mapIdx} não deve ter armored`);
        assert.equal(kinds.has('boss'), false, `Fase ${mapIdx} não deve ter boss`);
      }

      // Chefe só aparece na fase 10
      if (mapIdx < 10) {
        assert.equal(kinds.has('boss'), false, `Fase ${mapIdx} não deve ter boss`);
      }
    }
  }

  // Fases 4+ introduzem wisp
  const stage4HasWisp = STAGES[STAGE_ORDER[3]].waves.some((w) =>
    w.groups.some((g) => g.kind === 'wisp'),
  );
  assert.equal(stage4HasWisp, true, 'Fase 4 deve introduzir Assovio (wisp)');

  // Lajota antecipada na Fase 7
  const stage7HasArmored = STAGES[STAGE_ORDER[6]].waves.some((w) =>
    w.groups.some((g) => g.kind === 'armored'),
  );
  assert.equal(stage7HasArmored, true, 'Fase 7 deve introduzir Lajota (armored)');

  // Chefe Bordão apenas na fase 10 onda final
  const stage10 = STAGES[STAGE_ORDER[9]];
  const lastWave = stage10.waves[stage10.waves.length - 1];
  const bossGroup = lastWave.groups.find((g) => g.kind === 'boss');
  assert.ok(bossGroup, 'Fase 10 onda final deve ter grupo de chefe (boss)');
  assert.equal(bossGroup.count, 1);
  assert.equal(lastWave.isBossWave, true);
});

test('3. Estilhaços de Cascalho (splitter_fragment) não contam como nova invasão em leakedCount', () => {
  const s = createInitialSimState('kenney-valley');
  assert.equal(s.leakedCount, 0);

  // 1. Estilhaço vaza até o final da rota
  const frag = createEnemyForWave('splitter_fragment', 1, 'frag-leak', s.stageId);
  frag.pathProgress = 0.999;
  s.enemies = [frag];
  const initialLives = s.lives;

  stepEnemiesAndParticles(s, 0.05, {});

  // Reduz 1 vida ao Farol
  assert.equal(s.lives, initialLives - 1);
  // leakedCount NÃO deve ser incrementado por estilhaços (mantém estrelas)
  assert.equal(s.leakedCount, 0, 'splitter_fragment não deve incrementar leakedCount');

  // 2. Inimigo regular (scout) vaza -> incrementa leakedCount
  const scout = createEnemyForWave('scout', 1, 'scout-leak', s.stageId);
  scout.pathProgress = 0.999;
  s.enemies = [scout];

  stepEnemiesAndParticles(s, 0.05, {});
  assert.equal(s.leakedCount, 1, 'Inimigo regular deve incrementar leakedCount');
});

test('4. Recompensas de liberação de guardiões: Dobrim na Fase 3 e somente Lamparim na Fase 10', () => {
  // Fase 3 libera Dobrim
  const reward3 = getStageUnlockReward(3);
  assert.ok(reward3);
  assert.equal(reward3.characterId, 'dobrim');

  // Fase 10 libera somente Lamparim
  const reward10 = getStageUnlockReward(10);
  assert.ok(reward10);
  assert.equal(reward10.characterId, 'lamparim');

  // Fases intermediárias não concedem guardiões
  assert.equal(getStageUnlockReward(1), null);
  assert.equal(getStageUnlockReward(2), null);
  assert.equal(getStageUnlockReward(4), null);
  assert.equal(getStageUnlockReward(5), null);
  assert.equal(getStageUnlockReward(7), null);
});

test('5. Fases 11 a 50 mantêm 8 ondas base e introduzem os novos inimigos nas faixas progressivas', () => {
  const hasKindInStage = (stageId: string, kind: string) =>
    STAGES[stageId].waves.some((w) => w.groups.some((g) => g.kind === kind));

  for (let idx = 10; idx < STAGE_ORDER.length; idx++) {
    const mapIdx = idx + 1;
    const stageId = STAGE_ORDER[idx];
    const stage = STAGES[stageId];
    assert.equal(stage.waves.length, 8, `Fase ${mapIdx} (${stageId}) deve ter 8 ondas`);

    if (mapIdx < 14) assert.equal(hasKindInStage(stageId, 'escudeco'), false);
    if (mapIdx >= 14) assert.equal(hasKindInStage(stageId, 'escudeco'), true);

    if (mapIdx < 18) assert.equal(hasKindInStage(stageId, 'desatador'), false);
    if (mapIdx >= 18) assert.equal(hasKindInStage(stageId, 'desatador'), true);

    if (mapIdx < 24) assert.equal(hasKindInStage(stageId, 'quebra_selo'), false);
    if (mapIdx >= 24) assert.equal(hasKindInStage(stageId, 'quebra_selo'), true);

    if (mapIdx < 30) assert.equal(hasKindInStage(stageId, 'rastreiro'), false);
    if (mapIdx >= 30) assert.equal(hasKindInStage(stageId, 'rastreiro'), true);
  }
});

test('6. Ornamentos visuais das Fases 2 a 10 usam apenas células blocked planas e mantêm borda sul baixa', () => {
  for (let mapIdx = 2; mapIdx <= 10; mapIdx++) {
    const stageId = STAGE_ORDER[mapIdx - 1];
    const stage = STAGES[stageId];
    const layout = stage.gridLayout;
    const customProps = layout.cells.filter(
      (c) =>
        c.propModel?.startsWith('v2:') ||
        c.propModel?.startsWith('kenney/castle:'),
    );
    assert.ok(
      customProps.length >= 6,
      `Fase ${mapIdx} (${stageId}) deve ter >= 6 ornamentos visuais, obteve ${customProps.length}`,
    );

    for (const cell of customProps) {
      assert.equal(
        cell.kind,
        'blocked',
        `Fase ${mapIdx}: ornamento em (${cell.col},${cell.row}) deve ficar em célula blocked`,
      );
      assert.equal(
        cell.model,
        'tile',
        `Fase ${mapIdx}: ornamento em (${cell.col},${cell.row}) deve usar base plana 'tile' sem sobrepor árvore/rocha`,
      );
      if (cell.row === layout.rows - 1) {
        assert.equal(
          cell.propModel?.includes('Tree') || cell.propModel?.includes('tower'),
          false,
          `Fase ${mapIdx}: borda sul (${cell.col},${cell.row}) não deve ter árvore/torre alta (${cell.propModel})`,
        );
      }
    }
  }

  const stage10Assets = STAGES['v1-valley-citadel'].usedAssets ?? [];
  assert.ok(stage10Assets.includes('kenney/castle:tower-square'));
  assert.ok(stage10Assets.includes('kenney/castle:gate'));
  assert.ok(stage10Assets.includes('kenney/castle:flag-banner-long'));
});

test('7. Fase 3 reflete suas 3 pontes no título e Fase 10 Onda 8 posiciona Bordão na retaguarda da fila', () => {
  const stage3 = STAGES['v1-river-crossings'];
  assert.equal(stage3.name, 'Três Pontes do Vale');
  const stage3Bridges = stage3.gridLayout.cells.filter((c) =>
    c.model.includes('bridge'),
  );
  assert.equal(stage3Bridges.length, 3);

  const queue = buildWaveSpawnQueue('v1-valley-citadel', 7);
  assert.equal(queue.length, 17);
  assert.equal(queue[0].kind, 'scout');
  assert.equal(
    queue[queue.length - 1].kind,
    'boss',
    'Bordão deve entrar por último na fila de spawn, na retaguarda da onda',
  );
});
