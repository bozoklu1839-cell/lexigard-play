import { SpecialType } from './types';

// Studio-grade procedural Web Audio API sound effects engine
// Features: Master DynamicsCompressor, synthetic hall ConvolverNode reverb,
// filtered noise synthesis for stone/ice/explosions, and harmonic bell/marimba timbres.
class KromaxAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private volume = 0.85;
  private lastHoverTime = 0;

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Master compressor to keep big combos/explosions punchy and clip-free
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.004;
      comp.release.value = 0.15;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.volume;

      const dry = ctx.createGain();
      dry.gain.value = 0.88;

      const wet = ctx.createGain();
      wet.gain.value = 0.24;

      // Synthetic crystalline hall impulse response (0.95s)
      const irLen = Math.floor(ctx.sampleRate * 0.95);
      const irBuf = ctx.createBuffer(2, irLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = irBuf.getChannelData(ch);
        for (let i = 0; i < irLen; i++) {
          const decay = Math.pow(1 - i / irLen, 2.7);
          data[i] = (Math.random() * 2 - 1) * decay * 0.55;
        }
      }
      const convolver = ctx.createConvolver();
      convolver.buffer = irBuf;

      dry.connect(comp);
      wet.connect(convolver);
      convolver.connect(comp);
      comp.connect(master);
      master.connect(ctx.destination);

      this.masterGain = master;
      this.dryGain = dry;
      this.wetGain = wet;

      // Reusable 1.2s white noise buffer for tactile clicks, ice cracks, and explosions
      const nLen = Math.floor(ctx.sampleRate * 1.2);
      const nBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      const nData = nBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) {
        nData[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = nBuf;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private route(node: AudioNode, sendReverb = 0.4) {
    if (!this.dryGain || !this.wetGain) return;
    node.connect(this.dryGain);
    if (sendReverb > 0 && this.ctx) {
      const send = this.ctx.createGain();
      send.gain.value = sendReverb;
      node.connect(send);
      send.connect(this.wetGain);
    }
  }

  private playNoiseBurst(params: {
    startTime: number;
    duration: number;
    filterType: BiquadFilterType;
    freqStart: number;
    freqEnd?: number;
    q?: number;
    peakGain: number;
    reverb?: number;
  }) {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = params.filterType;
    filter.frequency.setValueAtTime(params.freqStart, params.startTime);
    if (params.freqEnd) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(30, params.freqEnd),
        params.startTime + params.duration
      );
    }
    if (params.q) filter.Q.value = params.q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, params.startTime);
    gain.gain.linearRampToValueAtTime(params.peakGain, params.startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, params.startTime + params.duration);

    src.connect(filter);
    filter.connect(gain);
    this.route(gain, params.reverb ?? 0.25);

    src.start(params.startTime);
    src.stop(params.startTime + params.duration + 0.02);
  }

  private playBellTone(params: {
    startTime: number;
    freq: number;
    duration: number;
    gain: number;
    type?: OscillatorType;
    detuneCents?: number;
    overtoneRatio?: number;
    reverb?: number;
  }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const { startTime, freq, duration, gain: peak, type = 'sine', detuneCents = 5, overtoneRatio = 2, reverb = 0.55 } = params;

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, startTime);
    out.gain.linearRampToValueAtTime(peak, startTime + 0.008);
    out.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const osc1 = ctx.createOscillator();
    osc1.type = type;
    osc1.frequency.setValueAtTime(freq, startTime);
    osc1.connect(out);

    // Subtle shimmer overtone
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * overtoneRatio, startTime);
    osc2.detune.value = detuneCents;
    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.28, startTime);
    overGain.gain.exponentialRampToValueAtTime(0.01, startTime + duration * 0.55);
    osc2.connect(overGain);
    overGain.connect(out);

    this.route(out, reverb);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.03);
    osc2.stop(startTime + duration + 0.03);
  }

  public playHoverTick() {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverTime < 42) return;
    this.lastHoverTime = nowMs;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoiseBurst({
      startTime: now,
      duration: 0.018,
      filterType: 'bandpass',
      freqStart: 2400,
      q: 3,
      peakGain: 0.035,
      reverb: 0.05,
    });
  }

  public playPick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playBellTone({
      startTime: now,
      freq: 440,
      duration: 0.14,
      gain: 0.14,
      type: 'triangle',
      overtoneRatio: 3,
      reverb: 0.35,
    });
    this.playNoiseBurst({
      startTime: now,
      duration: 0.025,
      filterType: 'highpass',
      freqStart: 1800,
      peakGain: 0.05,
      reverb: 0.1,
    });
  }

  public playRotate() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crisp mechanical brass ratchet click-clack
    this.playBellTone({
      startTime: now,
      freq: 520,
      duration: 0.07,
      gain: 0.1,
      type: 'triangle',
      reverb: 0.25,
    });
    this.playBellTone({
      startTime: now + 0.045,
      freq: 780,
      duration: 0.11,
      gain: 0.12,
      type: 'sine',
      reverb: 0.35,
    });
    this.playNoiseBurst({
      startTime: now,
      duration: 0.03,
      filterType: 'bandpass',
      freqStart: 3200,
      q: 4,
      peakGain: 0.07,
      reverb: 0.1,
    });
  }

  public playHold() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoiseBurst({
      startTime: now,
      duration: 0.12,
      filterType: 'bandpass',
      freqStart: 900,
      freqEnd: 2200,
      q: 2.5,
      peakGain: 0.07,
      reverb: 0.3,
    });
    this.playBellTone({
      startTime: now + 0.05,
      freq: 392,
      duration: 0.16,
      gain: 0.12,
      type: 'triangle',
      reverb: 0.4,
    });
  }

  // Deep basalt stone weight + crisp ceramic tile snap
  public playPlace(tileCount = 3) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Sub basalt weight thud (deeper for larger pieces)
    const baseFreq = Math.max(125, 200 - tileCount * 11);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.11);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(gain);
    this.route(gain, 0.2);
    osc.start(now);
    osc.stop(now + 0.14);

    // 2. Tactile ceramic click transient
    this.playNoiseBurst({
      startTime: now,
      duration: 0.042,
      filterType: 'bandpass',
      freqStart: 2200,
      freqEnd: 950,
      q: 1.8,
      peakGain: 0.16,
      reverb: 0.18,
    });

    // 3. Subtle marimba resonance
    this.playBellTone({
      startTime: now + 0.005,
      freq: 320 + tileCount * 22,
      duration: 0.13,
      gain: 0.09,
      type: 'triangle',
      overtoneRatio: 2,
      reverb: 0.3,
    });
  }

  public playInvalid() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [175, 138].forEach((f, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 480;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(lp);
      lp.connect(gain);
      this.route(gain, 0.1);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  public playIceCrack() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoiseBurst({
      startTime: now,
      duration: 0.14,
      filterType: 'highpass',
      freqStart: 3200,
      freqEnd: 1600,
      peakGain: 0.22,
      reverb: 0.45,
    });
    this.playBellTone({
      startTime: now,
      freq: 1760,
      duration: 0.18,
      gain: 0.09,
      type: 'sine',
      overtoneRatio: 2.75,
      reverb: 0.55,
    });
  }

  public playHammer() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Heavy sub impact
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    subGain.gain.setValueAtTime(0.38, now);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    sub.connect(subGain);
    this.route(subGain, 0.35);
    sub.start(now);
    sub.stop(now + 0.28);

    // Shattering stone crack
    this.playNoiseBurst({
      startTime: now,
      duration: 0.22,
      filterType: 'bandpass',
      freqStart: 1900,
      freqEnd: 420,
      q: 1.2,
      peakGain: 0.28,
      reverb: 0.5,
    });
    // Metallic anvil ring
    this.playBellTone({
      startTime: now,
      freq: 920,
      duration: 0.32,
      gain: 0.12,
      type: 'triangle',
      overtoneRatio: 2.41,
      reverb: 0.65,
    });
  }

  // Main clear + combo + special detonations orchestra!
  public playClear(lines: number, combo: number, specials: SpecialType[] = [], hadIce = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Extended Lydian-Pentatonic crystal scale (climbs dramatically with combo streak!)
    const scale = [
      261.63, 293.66, 329.63, 392.0, 440.0,
      523.25, 587.33, 659.25, 783.99, 880.0,
      1046.5, 1174.66, 1318.51, 1567.98,
    ];
    const startIdx = Math.min(scale.length - 5, Math.max(0, combo - 1));
    const notesCount = Math.min(6, Math.max(3, lines + 2));

    for (let i = 0; i < notesCount; i++) {
      const freq = scale[Math.min(scale.length - 1, startIdx + i)];
      const t = now + i * 0.048;
      this.playBellTone({
        startTime: t,
        freq,
        duration: 0.45 + lines * 0.08,
        gain: 0.14 + Math.min(0.06, lines * 0.015),
        type: i % 2 === 0 ? 'sine' : 'triangle',
        overtoneRatio: 2,
        reverb: 0.65,
      });
    }

    // Crisp sweep whoosh on multi-line clears
    if (lines >= 2) {
      this.playNoiseBurst({
        startTime: now,
        duration: 0.28,
        filterType: 'bandpass',
        freqStart: 600,
        freqEnd: 3400,
        q: 1.5,
        peakGain: 0.14,
        reverb: 0.55,
      });
      // Power bass root chord
      this.playBellTone({
        startTime: now,
        freq: scale[startIdx] / 2,
        duration: 0.62,
        gain: 0.18,
        type: 'triangle',
        overtoneRatio: 1.5,
        reverb: 0.5,
      });
    }

    if (hadIce) {
      this.playIceCrack();
    }

    // Specific cinematic FX per special tile type!
    if (specials.includes('bomb')) {
      const boom = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(145, now);
      boom.frequency.exponentialRampToValueAtTime(28, now + 0.42);
      boomGain.gain.setValueAtTime(0.45, now);
      boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
      boom.connect(boomGain);
      this.route(boomGain, 0.45);
      boom.start(now);
      boom.stop(now + 0.48);

      this.playNoiseBurst({
        startTime: now,
        duration: 0.38,
        filterType: 'lowpass',
        freqStart: 1400,
        freqEnd: 180,
        peakGain: 0.34,
        reverb: 0.65,
      });
    }

    if (specials.includes('laser_h') || specials.includes('laser_v')) {
      const laser = ctx.createOscillator();
      const laserGain = ctx.createGain();
      laser.type = 'sawtooth';
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 4;
      bp.frequency.setValueAtTime(2800, now);
      bp.frequency.exponentialRampToValueAtTime(340, now + 0.28);
      laser.frequency.setValueAtTime(1200, now);
      laser.frequency.exponentialRampToValueAtTime(240, now + 0.28);
      laserGain.gain.setValueAtTime(0.18, now);
      laserGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      laser.connect(bp);
      bp.connect(laserGain);
      this.route(laserGain, 0.55);
      laser.start(now);
      laser.stop(now + 0.32);
    }

    if (specials.includes('prism')) {
      // Shimmering ethereal glass-harp cascade!
      const prismNotes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98, 2093.0];
      prismNotes.forEach((f, idx) => {
        this.playBellTone({
          startTime: now + idx * 0.036,
          freq: f,
          duration: 0.65,
          gain: 0.11,
          type: 'sine',
          overtoneRatio: 3,
          reverb: 0.85,
        });
      });
    }
  }

  public playForgeSpecial() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, i) => {
      this.playBellTone({
        startTime: now + i * 0.048,
        freq,
        duration: 0.42,
        gain: 0.12,
        type: 'triangle',
        overtoneRatio: 2,
        reverb: 0.7,
      });
    });
  }

  // Balatro-inspired escalating multiplier ping per triggered relic!
  public playRelicTrigger(index: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + 0.08 + index * 0.085;
    const semitoneFactor = Math.pow(2, (index * 2) / 12);
    this.playBellTone({
      startTime: now,
      freq: 660 * semitoneFactor,
      duration: 0.24,
      gain: 0.12,
      type: 'sine',
      overtoneRatio: 2.5,
      reverb: 0.6,
    });
  }

  public playBuy() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Double golden coin clink
    this.playBellTone({
      startTime: now,
      freq: 1174.66,
      duration: 0.16,
      gain: 0.11,
      type: 'sine',
      overtoneRatio: 2.8,
      reverb: 0.45,
    });
    this.playBellTone({
      startTime: now + 0.065,
      freq: 1567.98,
      duration: 0.28,
      gain: 0.13,
      type: 'sine',
      overtoneRatio: 2.8,
      reverb: 0.55,
    });
  }

  public playStageVictory() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const fanfare = [392.0, 493.88, 587.33, 783.99, 987.77];
    fanfare.forEach((f, idx) => {
      this.playBellTone({
        startTime: now + idx * 0.075,
        freq: f,
        duration: 0.85,
        gain: idx === fanfare.length - 1 ? 0.16 : 0.12,
        type: 'triangle',
        overtoneRatio: 2,
        reverb: 0.8,
      });
    });
    // Warm bass foundation
    this.playBellTone({
      startTime: now,
      freq: 196.0,
      duration: 1.0,
      gain: 0.16,
      type: 'sine',
      overtoneRatio: 1.5,
      reverb: 0.6,
    });
  }

  public playGameOver() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((f, idx) => {
      this.playBellTone({
        startTime: now + idx * 0.14,
        freq: f,
        duration: 0.55,
        gain: 0.12,
        type: 'triangle',
        overtoneRatio: 1.5,
        reverb: 0.65,
      });
    });
  }
}

export const audioEngine = new KromaxAudioEngine();
