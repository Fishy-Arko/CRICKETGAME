/**
 * Procedural Web Audio API sound engine for ARKO Cricket: Classroom Edition.
 * Zero external audio files needed — crisp synthesized bat cracks, stump shatters,
 * classroom cheers, coin spins, and GODARKO legendary thunder fanfare.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(mute) {
    this.muted = Boolean(mute);
  }

  isMuted() {
    return this.muted;
  }

  tone(freq, duration = 0.14, type = 'triangle', volume = 0.18, delay = 0, slideTo = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  noiseBurst(duration = 0.18, filterFreq = 1200, volume = 0.15, delay = 0, type = 'bandpass') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime + delay);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(ctx.currentTime + delay);
  }

  click() {
    this.tone(540, 0.055, 'sine', 0.09, 0, 720);
  }

  lockIn() {
    this.tone(420, 0.07, 'triangle', 0.12, 0, 560);
    this.tone(660, 0.09, 'triangle', 0.12, 0.06, 880);
  }

  coinFlip() {
    for (let i = 0; i < 6; i++) {
      this.tone(1800 + (i % 2) * 350, 0.05, 'sine', 0.08, i * 0.12, 2400);
    }
    this.tone(1400, 0.25, 'sine', 0.13, 0.78, 1000);
  }

  batCrack(power = 0.7) {
    this.noiseBurst(0.08, 1900 + power * 900, 0.24 * power, 0, 'bandpass');
    this.tone(240 + power * 180, 0.08, 'triangle', 0.22 * power, 0, 95);
  }

  pitchBounce() {
    this.noiseBurst(0.05, 500, 0.12, 0, 'lowpass');
    this.tone(140, 0.05, 'sine', 0.09, 0, 65);
  }

  crowdCheer(intensity = 0.7) {
    this.noiseBurst(0.7 + intensity * 0.6, 1100, 0.12 * intensity, 0.05, 'bandpass');
    this.noiseBurst(0.6 + intensity * 0.5, 2200, 0.08 * intensity, 0.18, 'highpass');
  }

  fourCelebration() {
    this.batCrack(0.85);
    this.crowdCheer(0.75);
    [523.25, 659.25, 783.99].forEach((n, idx) => this.tone(n, 0.22, 'triangle', 0.13, 0.1 + idx * 0.08));
  }

  sixCelebration() {
    this.batCrack(1.0);
    this.crowdCheer(1.0);
    [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => this.tone(n, 0.34, 'sawtooth', 0.09, 0.08 + idx * 0.09));
  }

  wicketShatter() {
    // Timber rattle + gasp
    this.noiseBurst(0.28, 1400, 0.28, 0, 'bandpass');
    this.tone(360, 0.12, 'square', 0.16, 0, 120);
    this.tone(290, 0.14, 'square', 0.14, 0.09, 90);
    this.tone(210, 0.22, 'sawtooth', 0.12, 0.18, 70);
    this.crowdCheer(0.6);
  }

  godarkoFanfare() {
    // Deep thunder + royal gold brass chord + shimmer
    this.noiseBurst(0.65, 260, 0.32, 0, 'lowpass');
    this.tone(110, 0.65, 'sawtooth', 0.16, 0, 55);
    [293.66, 369.99, 440, 587.33, 880].forEach((n, i) => {
      this.tone(n, 0.9, 'sawtooth', 0.08, 0.15 + i * 0.07);
      this.tone(n * 2, 0.6, 'sine', 0.05, 0.25 + i * 0.07);
    });
    this.crowdCheer(1.0);
  }

  victoryFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const delays = [0, 0.12, 0.24, 0.38, 0.56, 0.72];
    notes.forEach((n, i) => this.tone(n, 0.28, 'triangle', 0.15, delays[i]));
    this.crowdCheer(1.0);
  }

  unlockChime() {
    [440, 554.37, 659.25, 880, 1108.73].forEach((n, i) => this.tone(n, 0.35, 'triangle', 0.14, i * 0.09));
  }
}

export const soundEngine = new SoundEngine();
