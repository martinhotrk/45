import { registerKenneyUiAudio } from './kenneyUiAudio';
import {
  synthesizeCaptureSound,
  synthesizeHitSound,
  synthesizeSequence,
  synthesizeShotSound,
  synthesizeSpecialSound,
  type AudioEnvelopeOptions,
  type HitEffectiveness,
  type SynthDrivers,
} from './soundPresets';

export type { HitEffectiveness } from './soundPresets';

const MASTER_VOLUME = 0.72;
const SHOT_THROTTLE_MS = 70;
const HIT_THROTTLE_MS = 65;
const FAINT_THROTTLE_MS = 85;
const UI_THROTTLE_MS = 28;

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  private readonly registeredKeys = new Set<string>();
  private readonly rawBuffers = new Map<string, ArrayBuffer>();
  private readonly decodedBuffers = new Map<string, AudioBuffer>();
  private readonly decodingKeys = new Set<string>();

  private lastShotMs = -Infinity;
  private lastHitMs = -Infinity;
  private lastFaintMs = -Infinity;
  private lastUiMs = -Infinity;

  constructor(autoRegisterKenney = true) {
    if (autoRegisterKenney) {
      registerKenneyUiAudio((key, url) => this.registerCustomAudio(key, url));
    }
  }

  public registerCustomAudio(key: string, url: string): void {
    this.registeredKeys.add(key);
    if (typeof fetch !== 'function') return;

    void fetch(url)
      .then((res) => {
        if (!res || !res.ok) return null;
        return res.arrayBuffer();
      })
      .then((buffer) => {
        if (!buffer) return;
        this.rawBuffers.set(key, buffer);
        if (this.ctx) {
          this.decodeEntry(key, buffer);
        }
      })
      .catch(() => {
        // Fallback procedural synth covers failed fetches
      });
  }

  public getRegisteredCustomKeys(): string[] {
    return Array.from(this.registeredKeys);
  }

  public getLoadedCustomKeys(): string[] {
    return Array.from(this.decodedBuffers.keys());
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(muted ? 0 : MASTER_VOLUME, now, 0.015);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private nowMs(): number {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
      return performance.now();
    }
    return Date.now();
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      try {
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(14, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.12, this.ctx.currentTime);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(
          this.muted ? 0 : MASTER_VOLUME,
          this.ctx.currentTime,
        );

        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    this.decodeAllPending();
    return this.ctx;
  }

  private decodeAllPending(): void {
    if (!this.ctx) return;
    for (const [key, bytes] of this.rawBuffers.entries()) {
      if (!this.decodedBuffers.has(key) && !this.decodingKeys.has(key)) {
        this.decodeEntry(key, bytes);
      }
    }
  }

  private decodeEntry(key: string, bytes: ArrayBuffer): void {
    const ctx = this.ctx;
    if (!ctx || this.decodingKeys.has(key)) return;
    this.decodingKeys.add(key);

    try {
      const copy = bytes.slice(0);
      const promise = ctx.decodeAudioData(
        copy,
        (decoded) => {
          this.decodingKeys.delete(key);
          if (decoded) this.decodedBuffers.set(key, decoded);
        },
        () => {
          this.decodingKeys.delete(key);
        },
      );
      if (promise && typeof promise.then === 'function') {
        void promise
          .then((decoded) => {
            this.decodingKeys.delete(key);
            if (decoded) this.decodedBuffers.set(key, decoded);
          })
          .catch(() => {
            this.decodingKeys.delete(key);
          });
      }
    } catch {
      this.decodingKeys.delete(key);
    }
  }

  private getOutputNode(ctx: AudioContext): AudioNode {
    return this.compressor ?? this.masterGain ?? ctx.destination;
  }

  private playCustomBuffer(key: string, volume = 0.55): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    const buffer = this.decodedBuffers.get(key);
    if (!buffer) return false;

    try {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      source.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      source.start(ctx.currentTime);
      return true;
    } catch {
      return false;
    }
  }

  private readonly drivers: SynthDrivers = {
    playTone: (opts: AudioEnvelopeOptions) => this.playTone(opts),
    playNoiseBurst: (duration, cutoffFreq, filterType, gainLevel, delay) =>
      this.playNoiseBurst(duration, cutoffFreq, filterType, gainLevel, delay),
  };

  private playTone({
    freqStart,
    freqEnd,
    duration,
    type = 'triangle',
    gainLevel = 0.06,
    delay = 0,
    filterFreq,
    slideMode = 'exp',
  }: AudioEnvelopeOptions): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delay;
      const safeStart = Math.max(20, freqStart);
      const safeEnd = Math.max(20, freqEnd);
      const safeDur = Math.max(0.015, duration);

      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(safeStart, now);
      if (slideMode === 'linear') {
        osc.frequency.linearRampToValueAtTime(safeEnd, now + safeDur);
      } else {
        osc.frequency.exponentialRampToValueAtTime(safeEnd, now + safeDur);
      }

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainLevel, now + Math.min(0.01, safeDur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

      if (filterFreq && filterFreq > 0) {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(filterFreq, now);
        osc.connect(filter);
        filter.connect(gain);
      } else {
        osc.connect(gain);
      }

      gain.connect(this.getOutputNode(ctx));
      osc.start(now);
      osc.stop(now + safeDur + 0.02);
    } catch {
      // Ignore Web Audio errors under headless / strict policies
    }
  }

  private playNoiseBurst(
    duration: number,
    cutoffFreq: number,
    filterType: BiquadFilterType = 'bandpass',
    gainLevel = 0.045,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      if (!this.noiseBuffer) {
        const length = Math.max(1024, Math.floor(ctx.sampleRate * 0.35));
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }

      const now = ctx.currentTime + delay;
      const safeDur = Math.max(0.02, duration);

      const source = ctx.createBufferSource();
      source.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(Math.max(60, cutoffFreq), now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainLevel, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      source.start(now);
      source.stop(now + safeDur + 0.02);
    } catch {
      // Ignore Web Audio noise failures
    }
  }

  public playTap(): void {
    if (this.muted) return;
    if (this.playCustomBuffer('tap', 0.5)) return;
    this.playTone({
      freqStart: 540,
      freqEnd: 780,
      duration: 0.045,
      type: 'triangle',
      gainLevel: 0.06,
    });
  }

  public playPlace(): void {
    if (this.muted) return;
    if (this.playCustomBuffer('place', 0.6)) return;
    this.playTone({
      freqStart: 280,
      freqEnd: 520,
      duration: 0.08,
      type: 'triangle',
      gainLevel: 0.075,
    });
  }

  public playRecall(): void {
    if (this.muted) return;
    if (this.playCustomBuffer('recall', 0.5)) return;
    this.playTone({
      freqStart: 460,
      freqEnd: 240,
      duration: 0.075,
      type: 'sine',
      gainLevel: 0.06,
    });
  }

  public playError(): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastUiMs < UI_THROTTLE_MS) return;
    this.lastUiMs = now;
    if (this.playCustomBuffer('error', 0.55)) return;
    this.playTone({
      freqStart: 210,
      freqEnd: 130,
      duration: 0.11,
      type: 'sawtooth',
      gainLevel: 0.055,
      filterFreq: 900,
    });
  }

  public playShot(elementOrKind: string, _characterId?: string): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastShotMs < SHOT_THROTTLE_MS) return;
    this.lastShotMs = now;
    synthesizeShotSound(this.drivers, elementOrKind);
  }

  public playSpecial(elementOrKind: string, characterId?: string): void {
    if (this.muted) return;
    synthesizeSpecialSound(this.drivers, characterId || elementOrKind);
  }

  public playHit(effectiveness: HitEffectiveness): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastHitMs < HIT_THROTTLE_MS) return;
    this.lastHitMs = now;
    synthesizeHitSound(this.drivers, effectiveness);
  }

  public playFaint(): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastFaintMs < FAINT_THROTTLE_MS) return;
    this.lastFaintMs = now;
    this.playTone({
      freqStart: 360,
      freqEnd: 110,
      duration: 0.14,
      type: 'triangle',
      gainLevel: 0.05,
    });
  }

  public playDamageBase(): void {
    if (this.muted) return;
    this.playNoiseBurst(0.14, 420, 'lowpass', 0.075);
    this.playTone({
      freqStart: 170,
      freqEnd: 62,
      duration: 0.18,
      type: 'sawtooth',
      gainLevel: 0.08,
      filterFreq: 680,
    });
  }

  public playEvolve(): void {
    if (this.muted) return;
    synthesizeSequence(
      this.drivers,
      [523.25, 659.25, 783.99, 1046.5],
      0.08,
      0.24,
      0.065,
      0.065,
    );
  }

  public playWaveStart(): void {
    if (this.muted) return;
    synthesizeSequence(this.drivers, [392, 523.25, 659.25], 0.075, 0.18, 0.06, 0.065);
  }

  public playVictory(): void {
    if (this.muted) return;
    synthesizeSequence(
      this.drivers,
      [523.25, 659.25, 783.99, 1046.5, 1318.51],
      0.09,
      0.34,
      0.085,
      0.07,
    );
  }

  public playBossAlert(): void {
    if (this.muted) return;
    synthesizeSequence(this.drivers, [220, 196, 174.61], 0.12, 0.28, 0.11, 0.075);
  }

  public playCaptureAttempt(success: boolean): void {
    if (this.muted) return;
    synthesizeCaptureSound(this.drivers, success);
  }

  public playCaptureSuccess(): void {
    this.playCaptureAttempt(true);
  }

  public playCaptureFail(): void {
    this.playCaptureAttempt(false);
  }

  public play(soundKey: string): void {
    switch (soundKey) {
      case 'tap':
      case 'click':
        this.playTap();
        break;
      case 'place':
        this.playPlace();
        break;
      case 'recall':
        this.playRecall();
        break;
      case 'error':
        this.playError();
        break;
      case 'evolve':
        this.playEvolve();
        break;
      case 'capture_success':
        this.playCaptureAttempt(true);
        break;
      case 'capture_fail':
        this.playCaptureAttempt(false);
        break;
      case 'boss_alert':
        this.playBossAlert();
        break;
      case 'wave_start':
        this.playWaveStart();
        break;
      case 'victory':
        this.playVictory();
        break;
      default:
        this.playTap();
        break;
    }
  }
}

export const soundEngine = new SoundEngine(true);
