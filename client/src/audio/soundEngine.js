/**
 * Upgraded Stadium Sound Engine + Live Spoken Commentary (Web Audio API + Web Speech API).
 * Zero external audio files — instant high-energy FX on Android, iOS, and Desktop!
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.commentaryEnabled = true;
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
    if (this.muted) this.stopSpeech();
  }

  isMuted() {
    return this.muted;
  }

  setCommentaryEnabled(enabled) {
    this.commentaryEnabled = Boolean(enabled);
    if (!this.commentaryEnabled) this.stopSpeech();
  }

  isCommentaryEnabled() {
    return this.commentaryEnabled;
  }

  stopSpeech() {
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    } catch {}
  }

  speak(text, { urgent = false, rate = 1.12, pitch = 1.1 } = {}) {
    if (this.muted || !this.commentaryEnabled || !text) return;
    try {
      if (typeof window === 'undefined' || !window.speechSynthesis) return;
      if (urgent) window.speechSynthesis.cancel();
      const cleaned = String(text).replace(/[★•]/g, ' ').replace(/\s+/g, ' ').trim();
      const utter = new SpeechSynthesisUtterance(cleaned);
      utter.lang = 'en-IN';
      utter.rate = rate;
      utter.pitch = pitch;
      utter.volume = 0.92;
      window.speechSynthesis.speak(utter);
    } catch {}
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

  // Stadium Air Horn blast!
  airHorn(delay = 0.08) {
    [440, 554.37, 659.25].forEach((f) => {
      this.tone(f, 0.24, 'sawtooth', 0.09, delay, f * 1.015);
      this.tone(f, 0.42, 'sawtooth', 0.1, delay + 0.26, f * 0.99);
    });
  }

  click() {
    this.tone(540, 0.05, 'sine', 0.09, 0, 740);
  }

  lockIn() {
    this.tone(420, 0.065, 'triangle', 0.12, 0, 580);
    this.tone(680, 0.085, 'triangle', 0.12, 0.055, 920);
  }

  coinFlip() {
    for (let i = 0; i < 6; i++) {
      this.tone(1850 + (i % 2) * 380, 0.05, 'sine', 0.08, i * 0.11, 2500);
    }
    this.tone(1420, 0.26, 'sine', 0.13, 0.72, 980);
  }

  batCrack(power = 0.7) {
    this.noiseBurst(0.085, 2000 + power * 900, 0.26 * power, 0, 'bandpass');
    this.tone(250 + power * 190, 0.085, 'triangle', 0.24 * power, 0, 92);
  }

  swingAndMiss() {
    // Crisp whoosh past the bat + groan
    this.noiseBurst(0.22, 1600, 0.22, 0, 'bandpass');
    this.tone(480, 0.2, 'sine', 0.11, 0.02, 140);
  }

  pitchBounce() {
    this.noiseBurst(0.05, 520, 0.12, 0, 'lowpass');
    this.tone(140, 0.05, 'sine', 0.09, 0, 65);
  }

  crowdCheer(intensity = 0.85) {
    this.noiseBurst(0.95 + intensity * 0.8, 1150, 0.15 * intensity, 0.04, 'bandpass');
    this.noiseBurst(0.8 + intensity * 0.6, 2400, 0.11 * intensity, 0.16, 'highpass');
    // Whistle cheer!
    this.tone(2200, 0.22, 'sine', 0.045 * intensity, 0.22, 2900);
  }

  fourCelebration() {
    this.batCrack(0.9);
    this.crowdCheer(0.8);
    [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => this.tone(n, 0.2, 'triangle', 0.13, 0.09 + idx * 0.07));
  }

  sixCelebration() {
    this.batCrack(1.0);
    this.airHorn(0.14);
    this.crowdCheer(1.0);
    // Bass boom
    this.tone(110, 0.38, 'sine', 0.26, 0.06, 38);
  }

  wicketShatter() {
    // Huge timber explosion + gasp + roar!
    this.noiseBurst(0.32, 1500, 0.32, 0, 'bandpass');
    this.tone(410, 0.11, 'square', 0.18, 0, 110);
    this.tone(310, 0.14, 'square', 0.16, 0.08, 82);
    this.tone(220, 0.24, 'sawtooth', 0.15, 0.16, 60);
    this.crowdCheer(0.92);
  }

  milestoneFanfare() {
    // Stadium air horn + triumphant brass arpeggio + massive crowd!
    this.airHorn(0.05);
    this.crowdCheer(1.0);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1046.5, 1567.98];
    notes.forEach((n, i) => {
      this.tone(n, 0.28, 'sawtooth', 0.085, 0.12 + i * 0.085);
      this.tone(n, 0.35, 'triangle', 0.12, 0.12 + i * 0.085);
    });
  }

  godarkoFanfare() {
    // Sub-bass thunder drop + royal brass chord + horn + roar!
    this.noiseBurst(0.75, 240, 0.36, 0, 'lowpass');
    this.tone(95, 0.72, 'sawtooth', 0.2, 0, 36);
    this.airHorn(0.2);
    [293.66, 369.99, 440, 587.33, 880].forEach((n, i) => {
      this.tone(n, 0.95, 'sawtooth', 0.09, 0.16 + i * 0.065);
      this.tone(n * 2, 0.65, 'sine', 0.055, 0.26 + i * 0.065);
    });
    this.crowdCheer(1.0);
  }

  victoryFanfare() {
    this.airHorn(0.04);
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    const delays = [0, 0.12, 0.24, 0.38, 0.56, 0.7, 0.86];
    notes.forEach((n, i) => this.tone(n, 0.32, 'triangle', 0.16, delays[i]));
    this.crowdCheer(1.0);
  }

  unlockChime() {
    [440, 554.37, 659.25, 880, 1108.73].forEach((n, i) => this.tone(n, 0.35, 'triangle', 0.14, i * 0.09));
  }
}

export const soundEngine = new SoundEngine();
