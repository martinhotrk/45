export type HitEffectiveness = 'super' | 'resist' | 'normal';

export interface AudioEnvelopeOptions {
  freqStart: number;
  freqEnd: number;
  duration: number;
  type?: OscillatorType;
  gainLevel?: number;
  delay?: number;
  filterFreq?: number;
  slideMode?: 'exp' | 'linear';
}

export interface SynthDrivers {
  playTone: (options: AudioEnvelopeOptions) => void;
  playNoiseBurst: (
    duration: number,
    cutoffFreq: number,
    filterType?: BiquadFilterType,
    gainLevel?: number,
    delay?: number,
  ) => void;
}

export function synthesizeShotSound(
  drivers: SynthDrivers,
  elementOrKind: string,
): void {
  const jitter = 0.94 + Math.random() * 0.12;
  const el = elementOrKind.toLowerCase();

  if (el.includes('fogo')) {
    drivers.playNoiseBurst(0.08, 1250 * jitter, 'bandpass', 0.048);
    drivers.playTone({
      freqStart: 420 * jitter,
      freqEnd: 190 * jitter,
      duration: 0.085,
      type: 'sawtooth',
      gainLevel: 0.036,
      filterFreq: 1800,
    });
  } else if (el.includes('elétrico') || el.includes('eletrico')) {
    drivers.playTone({
      freqStart: 1180 * jitter,
      freqEnd: 620 * jitter,
      duration: 0.045,
      type: 'square',
      gainLevel: 0.038,
      filterFreq: 3800,
    });
    drivers.playTone({
      freqStart: 960 * jitter,
      freqEnd: 1420 * jitter,
      duration: 0.055,
      type: 'square',
      gainLevel: 0.035,
      delay: 0.038,
      filterFreq: 4000,
    });
  } else if (el.includes('água') || el.includes('agua')) {
    drivers.playTone({
      freqStart: 420 * jitter,
      freqEnd: 790 * jitter,
      duration: 0.095,
      type: 'sine',
      gainLevel: 0.055,
    });
  } else if (el.includes('planta') || el === 'seed') {
    drivers.playTone({
      freqStart: 540 * jitter,
      freqEnd: 810 * jitter,
      duration: 0.06,
      type: 'triangle',
      gainLevel: 0.055,
    });
  } else if (
    el.includes('místico') ||
    el.includes('mistico') ||
    el === 'plasma'
  ) {
    drivers.playTone({
      freqStart: 660 * jitter,
      freqEnd: 990 * jitter,
      duration: 0.085,
      type: 'sine',
      gainLevel: 0.048,
    });
    drivers.playTone({
      freqStart: 880 * jitter,
      freqEnd: 660 * jitter,
      duration: 0.075,
      type: 'triangle',
      gainLevel: 0.032,
      delay: 0.03,
    });
  } else if (el.includes('elástico') || el.includes('elastico') || el.includes('dobrim')) {
    drivers.playNoiseBurst(0.045, 1600, 'bandpass', 0.045);
    drivers.playTone({
      freqStart: 420 * jitter,
      freqEnd: 980 * jitter,
      duration: 0.065,
      type: 'triangle',
      gainLevel: 0.052,
    });
    drivers.playTone({
      freqStart: 920 * jitter,
      freqEnd: 560 * jitter,
      duration: 0.05,
      type: 'sine',
      gainLevel: 0.03,
      delay: 0.032,
    });
  } else if (el.includes('combate') || el === 'slash') {
    drivers.playNoiseBurst(0.05, 900, 'highpass', 0.04);
    drivers.playTone({
      freqStart: 310 * jitter,
      freqEnd: 110 * jitter,
      duration: 0.07,
      type: 'sawtooth',
      gainLevel: 0.042,
      filterFreq: 1400,
    });
  } else if (el.includes('lunar') || el.includes('lunalito')) {
    drivers.playTone({
      freqStart: 340 * jitter,
      freqEnd: 210 * jitter,
      duration: 0.1,
      type: 'triangle',
      gainLevel: 0.055,
      filterFreq: 1200,
    });
    drivers.playTone({
      freqStart: 680 * jitter,
      freqEnd: 510 * jitter,
      duration: 0.075,
      type: 'sine',
      gainLevel: 0.032,
      delay: 0.025,
    });
  } else if (el.includes('aço') || el.includes('aco')) {
    drivers.playTone({
      freqStart: 840 * jitter,
      freqEnd: 460 * jitter,
      duration: 0.075,
      type: 'triangle',
      gainLevel: 0.05,
    });
  } else if (el.includes('flecha') || el.includes('potira')) {
    drivers.playNoiseBurst(0.055, 2200 * jitter, 'bandpass', 0.042);
    drivers.playTone({
      freqStart: 520 * jitter,
      freqEnd: 240 * jitter,
      duration: 0.08,
      type: 'triangle',
      gainLevel: 0.052,
    });
  } else {
    drivers.playTone({
      freqStart: 620 * jitter,
      freqEnd: 340 * jitter,
      duration: 0.075,
      type: 'triangle',
      gainLevel: 0.048,
    });
  }
}

export function synthesizeSpecialSound(
  drivers: SynthDrivers,
  elementOrKind: string,
): void {
  const el = elementOrKind.toLowerCase();

  // Motivo Caderno de Campo: Vento a Favor / Nota Suspensa / Véu (Birutim, Assovio, Nevoar)
  if (
    el.includes('vento') ||
    el.includes('nota') ||
    el.includes('véu') ||
    el.includes('veu') ||
    el.includes('birutim') ||
    el.includes('assovio')
  ) {
    drivers.playTone({
      freqStart: 440,
      freqEnd: 440,
      duration: 0.38,
      type: 'sine',
      gainLevel: 0.075,
    });
    drivers.playTone({
      freqStart: 659.25,
      freqEnd: 659.25,
      duration: 0.32,
      type: 'sine',
      gainLevel: 0.065,
      delay: 0.04,
    });
    drivers.playTone({
      freqStart: 880,
      freqEnd: 880,
      duration: 0.28,
      type: 'triangle',
      gainLevel: 0.035,
      delay: 0.08,
    });
    return;
  }

  // Laço de Resgate (Dobrim / Elástico)
  if (el.includes('dobrim') || el.includes('rescue') || el.includes('elástico') || el.includes('elastico')) {
    [392, 523.25, 659.25, 783.99].forEach((freq, idx) => {
      drivers.playTone({
        freqStart: freq,
        freqEnd: freq * 1.12,
        duration: 0.12,
        type: idx % 2 === 0 ? 'triangle' : 'sine',
        gainLevel: 0.052,
        delay: idx * 0.04,
      });
    });
    return;
  }

  // Chamado da Gravidade (Lunálito / Lunar)
  if (el.includes('lunar') || el.includes('lunalito') || el.includes('gravity')) {
    drivers.playNoiseBurst(0.14, 340, 'lowpass', 0.055);
    [220, 329.63, 440, 659.25].forEach((freq, idx) => {
      drivers.playTone({
        freqStart: freq,
        freqEnd: freq * 0.92,
        duration: 0.24,
        type: idx === 0 ? 'triangle' : 'sine',
        gainLevel: idx === 0 ? 0.068 : 0.042,
        delay: idx * 0.04,
      });
    });
    return;
  }

  // Neblina / Orvalho (Nevoar)
  if (el.includes('nevoar') || el.includes('orvalho')) {
    [2093, 2637, 3136, 4186].forEach((f, idx) => {
      drivers.playTone({
        freqStart: f,
        freqEnd: f * 0.98,
        duration: 0.12,
        type: 'sine',
        gainLevel: 0.042,
        delay: idx * 0.035,
      });
    });
    return;
  }

  // Flecha de Travessia (Potira)
  if (el.includes('flecha') || el.includes('potira') || el.includes('travessia')) {
    drivers.playNoiseBurst(0.09, 3200, 'highpass', 0.055);
    [523.25, 783.99, 1046.5].forEach((freq, idx) => {
      drivers.playTone({
        freqStart: freq,
        freqEnd: freq * 1.15,
        duration: idx === 2 ? 0.22 : 0.12,
        type: idx === 0 ? 'triangle' : 'sine',
        gainLevel: idx === 2 ? 0.058 : 0.046,
        delay: idx * 0.032,
      });
    });
    return;
  }

  // Rufar / Foco Prisma / Desabar (Bumbatu / Quartzico / Lajota)
  if (
    el.includes('rufar') ||
    el.includes('foco') ||
    el.includes('bumbatu') ||
    el.includes('quartzico') ||
    el.includes('lajota')
  ) {
    drivers.playNoiseBurst(0.065, 2800, 'bandpass', 0.055);
    drivers.playTone({
      freqStart: 980,
      freqEnd: 240,
      duration: 0.11,
      type: 'sawtooth',
      gainLevel: 0.052,
      filterFreq: 3200,
    });
    return;
  }

  if (el.includes('fogo')) {
    drivers.playNoiseBurst(0.18, 1100, 'bandpass', 0.06);
    drivers.playTone({
      freqStart: 280,
      freqEnd: 640,
      duration: 0.18,
      type: 'sawtooth',
      gainLevel: 0.05,
      filterFreq: 2100,
    });
  } else if (el.includes('elétrico') || el.includes('eletrico')) {
    [880, 1175, 1480, 1760].forEach((freq, idx) => {
      drivers.playTone({
        freqStart: freq,
        freqEnd: freq * 1.05,
        duration: 0.055,
        type: 'square',
        gainLevel: 0.04,
        delay: idx * 0.036,
        filterFreq: 4200,
      });
    });
  } else if (el.includes('água') || el.includes('agua')) {
    // Jato e repulsão aquática
    drivers.playNoiseBurst(0.12, 600, 'lowpass', 0.045);
    drivers.playTone({
      freqStart: 240,
      freqEnd: 880,
      duration: 0.16,
      type: 'sine',
      gainLevel: 0.065,
    });
    drivers.playTone({
      freqStart: 420,
      freqEnd: 1040,
      duration: 0.16,
      type: 'triangle',
      gainLevel: 0.05,
      delay: 0.05,
    });
  } else {
    drivers.playTone({
      freqStart: 440,
      freqEnd: 880,
      duration: 0.14,
      type: 'square',
      gainLevel: 0.045,
      filterFreq: 3000,
    });
    drivers.playTone({
      freqStart: 659,
      freqEnd: 1318,
      duration: 0.18,
      type: 'triangle',
      gainLevel: 0.05,
      delay: 0.065,
    });
  }
}

export function synthesizeHitSound(
  drivers: SynthDrivers,
  effectiveness: HitEffectiveness,
): void {
  const jitter = 0.94 + Math.random() * 0.12;
  if (effectiveness === 'super') {
    [987.77, 1318.5, 1567.98].forEach((n, idx) => {
      drivers.playTone({
        freqStart: n * jitter,
        freqEnd: n * 1.03 * jitter,
        duration: 0.055,
        type: 'square',
        gainLevel: 0.036,
        delay: idx * 0.032,
        filterFreq: 3800,
      });
    });
  } else if (effectiveness === 'resist') {
    drivers.playTone({
      freqStart: 145 * jitter,
      freqEnd: 68,
      duration: 0.075,
      type: 'triangle',
      gainLevel: 0.042,
      filterFreq: 380,
    });
  } else {
    drivers.playTone({
      freqStart: 220 * jitter,
      freqEnd: 95,
      duration: 0.06,
      type: 'square',
      gainLevel: 0.03,
      filterFreq: 1100,
    });
  }
}

export function synthesizeCaptureSound(
  drivers: SynthDrivers,
  success: boolean,
): void {
  [0, 0.14].forEach((delay, idx) => {
    drivers.playTone({
      freqStart: 320 + idx * 45,
      freqEnd: 480 + idx * 55,
      duration: 0.07,
      type: 'triangle',
      gainLevel: 0.055,
      delay,
    });
  });

  if (success) {
    [587.33, 739.99, 880, 1174.66].forEach((n, i) => {
      drivers.playTone({
        freqStart: n,
        freqEnd: n * 1.02,
        duration: i === 3 ? 0.26 : 0.09,
        type: 'square',
        gainLevel: 0.048,
        delay: 0.28 + i * 0.085,
        filterFreq: 3800,
      });
    });
  } else {
    drivers.playTone({
      freqStart: 240,
      freqEnd: 110,
      duration: 0.18,
      type: 'sawtooth',
      gainLevel: 0.05,
      delay: 0.28,
      filterFreq: 900,
    });
  }
}

export function synthesizeSequence(
  drivers: SynthDrivers,
  notes: readonly number[],
  durationStep: number,
  lastDuration: number,
  stepDelay: number,
  gainLevel: number,
  finalTriangleOnly = false,
): void {
  notes.forEach((n, i) => {
    const isLast = i === notes.length - 1;
    drivers.playTone({
      freqStart: n,
      freqEnd: n * 1.01,
      duration: isLast ? lastDuration : durationStep,
      type: finalTriangleOnly
        ? 'triangle'
        : isLast
          ? 'triangle'
          : 'square',
      gainLevel,
      delay: i * stepDelay,
      filterFreq: finalTriangleOnly ? undefined : 3600,
    });
  });
}
