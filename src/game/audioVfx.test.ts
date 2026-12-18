import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KENNEY_UI_AUDIO_ASSETS,
  registerKenneyUiAudio,
} from '../audio/kenneyUiAudio';
import { SoundEngine } from '../audio/soundEngine';
import { stepSimulation } from './simulation';
import { createInitialSimState } from './simulation/initState';
import { MAX_ACTIVE_PARTICLES, pushParticleBurst } from './simulation/particles';
import { stepEnemiesAndParticles } from './simulation/stepEnemies';
import { createEnemyForWave } from './rules';

test('selected Kenney CC0 audio, particle PNGs, and LICENSE.txt credits exist in public/assets/kenney', () => {
  const rootDir = process.cwd();

  assert.equal(KENNEY_UI_AUDIO_ASSETS.length, 4);
  assert.equal(
    fs.existsSync(path.join(rootDir, 'public/assets/kenney/ui-audio/LICENSE.txt')),
    true,
  );
  for (const entry of KENNEY_UI_AUDIO_ASSETS) {
    const filePath = path.join(rootDir, 'public', entry.relativePath);
    assert.equal(fs.existsSync(filePath), true, `Missing UI audio: ${filePath}`);
  }

  const particleFiles = [
    'LICENSE.txt',
    'flare_01.png',
    'circle_05.png',
    'star_07.png',
    'magic_04.png',
    'smoke_04.png',
  ];
  for (const fn of particleFiles) {
    const filePath = path.join(rootDir, 'public/assets/kenney/particles', fn);
    assert.equal(fs.existsSync(filePath), true, `Missing particle asset: ${filePath}`);
  }
});

test('SoundEngine preloads raw WAV bytes, decodes on unlock, falls back cleanly, respects mute, and throttles combat spam', async () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const prevDocument = (globalThis as { document?: unknown }).document;
  const prevFetch = globalThis.fetch;

  let oscCount = 0;
  let customBufferPlays = 0;
  let audioCtxCreations = 0;
  const decodedTag = { duration: 0.05, sampleRate: 44100 } as AudioBuffer;

  class MockAudioContext {
    currentTime = 0;
    sampleRate = 44100;
    state = 'running';
    destination = {};
    constructor() {
      audioCtxCreations += 1;
    }
    resume() {
      return Promise.resolve();
    }
    createDynamicsCompressor() {
      return {
        threshold: { setValueAtTime() {} },
        knee: { setValueAtTime() {} },
        ratio: { setValueAtTime() {} },
        attack: { setValueAtTime() {} },
        release: { setValueAtTime() {} },
        connect() {},
      };
    }
    createGain() {
      return {
        gain: {
          setValueAtTime() {},
          setTargetAtTime() {},
          linearRampToValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
      };
    }
    createOscillator() {
      oscCount += 1;
      const node = {
        type: 'square',
        frequency: {
          setValueAtTime() {},
          linearRampToValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
        onended: null as null | (() => void),
        start() {},
        stop() {},
      };
      return node;
    }
    createBiquadFilter() {
      return {
        type: 'lowpass',
        frequency: { setValueAtTime() {} },
        connect() {},
      };
    }
    createBuffer(channels: number, length: number) {
      return {
        numberOfChannels: channels,
        length,
        getChannelData: () => new Float32Array(length),
      };
    }
    createBufferSource() {
      const node = {
        buffer: null as unknown,
        connect() {},
        onended: null as null | (() => void),
        start() {
          if (node.buffer === decodedTag) {
            customBufferPlays += 1;
          }
        },
        stop() {},
      };
      return node;
    }
    decodeAudioData() {
      return Promise.resolve(decodedTag);
    }
  }

  const fetchedUrls: string[] = [];
  (globalThis as { window?: unknown }).window = {
    AudioContext: MockAudioContext,
    addEventListener() {},
    removeEventListener() {},
  };
  (globalThis as { document?: unknown }).document = {
    visibilityState: 'visible',
    addEventListener() {},
  };
  globalThis.fetch = ((url: string) => {
    fetchedUrls.push(url);
    return Promise.resolve({
      ok: true,
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(16)),
    } as Response);
  }) as unknown as typeof fetch;

  try {
    const engine = new SoundEngine(false);
    registerKenneyUiAudio((k, u) => engine.registerCustomAudio(k, u));
    assert.deepEqual(engine.getRegisteredCustomKeys(), [
      'tap',
      'place',
      'recall',
      'error',
    ]);
    assert.equal(fetchedUrls.length, 4);
    assert.equal(audioCtxCreations, 0);

    await new Promise((r) => setTimeout(r, 10));
    assert.equal(audioCtxCreations, 0);

    engine.playTap();
    assert.equal(audioCtxCreations, 1);
    assert.equal(oscCount, 1);
    assert.equal(customBufferPlays, 0);

    await new Promise((r) => setTimeout(r, 10));
    assert.equal(engine.getLoadedCustomKeys().length, 4);

    engine.playTap();
    engine.playPlace();
    engine.playRecall();
    engine.playError();
    assert.equal(customBufferPlays, 4);
    assert.equal(oscCount, 1);

    engine.setMuted(true);
    engine.playTap();
    engine.playShot('Fogo');
    assert.equal(customBufferPlays, 4);
    assert.equal(oscCount, 1);

    engine.setMuted(false);
    const oscBeforeSpam = oscCount;
    for (let i = 0; i < 20; i++) {
      engine.playShot('Fogo');
      engine.playHit('normal');
      engine.playFaint();
    }
    assert.ok(oscCount - oscBeforeSpam <= 4);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
    (globalThis as { document?: unknown }).document = prevDocument;
    globalThis.fetch = prevFetch;
  }
});

test('pushParticleBurst enforces MAX_ACTIVE_PARTICLES cap and preserves priority events', () => {
  const sim = createInitialSimState('kenney-valley');

  for (let i = 0; i < MAX_ACTIVE_PARTICLES + 15; i++) {
    pushParticleBurst(sim, {
      x: i * 0.1,
      y: 0.5,
      z: 0,
      color: '#ffffff',
      duration: 0.4,
      scale: 1,
      kind: 'hit',
    });
  }
  assert.equal(sim.particles.length, MAX_ACTIVE_PARTICLES);

  pushParticleBurst(sim, {
    x: 0,
    y: 0.8,
    z: 0,
    color: '#facc15',
    duration: 0.9,
    scale: 1.5,
    kind: 'capture',
  });
  assert.equal(sim.particles.length, MAX_ACTIVE_PARTICLES);
  assert.equal(
    sim.particles.some((p) => p.kind === 'capture'),
    true,
  );
});

test('boss spawn and victory waves emit boss/victory particle bursts without changing rewards', () => {
  const sim = createInitialSimState('kenney-valley');
  sim.waveActive = true;
  sim.waveIndex = 0;
  sim.spawnTimer = 0;
  sim.spawnQueue = [{ kind: 'boss', delay: 0.5 }];

  let bossAlerts = 0;
  stepSimulation(sim, 0.016, {
    onBossAlert: () => {
      bossAlerts += 1;
    },
  });
  assert.equal(bossAlerts, 1);
  assert.equal(
    sim.particles.some((p) => p.kind === 'boss'),
    true,
  );

  const bossSim = createInitialSimState('kenney-valley');
  bossSim.waveActive = true;
  bossSim.waveIndex = 7;
  bossSim.spawnQueue = [];
  bossSim.enemies = [];
  const goldBefore = bossSim.gold;
  const b = createEnemyForWave('boss', 8, 'b-1', bossSim.stageId);
  assert.equal(b.rewardGold, 40);
  bossSim.placedTowers.push({
    slotId: 'tw-1',
    x: 0,
    y: 0.27,
    z: 0,
    unitInstanceId: bossSim.ownedUnits[0].instanceId,
    characterId: bossSim.ownedUnits[0].characterId,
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
  });
  const stepRes = stepEnemiesAndParticles(bossSim, 0.016, {});
  assert.equal(stepRes.victory, true);
  assert.equal(bossSim.gold - goldBefore, 26);
  assert.equal(
    bossSim.particles.some((p) => p.kind === 'victory'),
    true,
  );
});
