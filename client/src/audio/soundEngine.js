/**
 * Upgraded Stadium Sound Engine + Live Spoken Commentary (Web Audio API + Web Speech API).
 * Zero external audio files — instant high-energy FX on Android, iOS, and Desktop!
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.commentaryEnabled = true;
    this.musicEnabled = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.preferredVoice = null;
    this.initVoiceSelection();
  }

  initVoiceSelection() {
    try {
      if (typeof window === 'undefined' || !window.speechSynthesis) return;
      const pick = () => {
        const voices = window.speechSynthesis.getVoices() || [];
        if (!voices.length) return;
        const ranked = [
          voices.find((v) => /en-IN/i.test(v.lang) && /natural|google|ravi|heera|priya/i.test(v.name)),
          voices.find((v) => /en-IN/i.test(v.lang)),
          voices.find((v) => /en-GB/i.test(v.lang) && /google|daniel|natural/i.test(v.name)),
          voices.find((v) => /en-US/i.test(v.lang) && /google|samantha|natural/i.test(v.name)),
          voices.find((v) => /^en/i.test(v.lang)),
        ];
        this.preferredVoice = ranked.find(Boolean) || voices[0];
      };
      pick();
      window.speechSynthesis.onvoiceschanged = pick;
    } catch {}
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
    if (this.muted) {
      this.stopSpeech();
      this.stopMusicLoop();
    } else if (this.musicEnabled) {
      this.startMusicLoop();
    }
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = Boolean(enabled);
    if (this.musicEnabled && !this.muted) this.startMusicLoop();
    else this.stopMusicLoop();
  }

  isMusicEnabled() {
    return this.musicEnabled;
  }

  startMusicLoop() {
    if (this.musicTimer || typeof window === 'undefined') return;
    // Soft upbeat lo-fi chalkboard stadium groove (pure Web Audio!)
    const bassLine = [130.81, 130.81, 146.83, 164.81, 174.61, 174.61, 164.81, 146.83];
    const chimeLine = [523.25, 0, 659.25, 587.33, 523.25, 0, 392.0, 440.0];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.musicEnabled) return;
      const i = this.musicStep % bassLine.length;
      this.tone(bassLine[i], 0.24, 'triangle', 0.035, 0);
      if (chimeLine[i] > 0) this.tone(chimeLine[i], 0.16, 'sine', 0.022, 0.02);
      if (i % 2 === 0) this.noiseBurst(0.035, 4200, 0.015, 0, 'highpass');
      this.musicStep += 1;
    }, 310);
  }

  stopMusicLoop() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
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

  speak(text, { urgent = false, rate = 1.14, pitch = 1.12 } = {}) {
    if (this.muted || !this.commentaryEnabled || !text) return;
    try {
      if (typeof window === 'undefined' || !window.speechSynthesis) return;
      const synth = window.speechSynthesis;
      if (urgent) synth.cancel();
      if (synth.paused) synth.resume();

      const cleaned = String(text)
        .replace(/[★•🏏⚾👑🔥😮💀🎯😂]/g, ' ')
        .replace(/!{2,}/g, '!')
        .replace(/\s+/g, ' ')
        .trim();
      if (!cleaned) return;

      const utter = new SpeechSynthesisUtterance(cleaned);
      if (this.preferredVoice) {
        utter.voice = this.preferredVoice;
        utter.lang = this.preferredVoice.lang;
      } else {
        utter.lang = 'en-IN';
      }
      utter.rate = rate;
      utter.pitch = pitch;
      utter.volume = 0.96;
      synth.speak(utter);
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

  // Realistic Window Glass Shatter + tinkling shards!
  glassShatter() {
    // High-energy shatter crack
    this.noiseBurst(0.28, 3600, 0.34, 0, 'highpass');
    this.noiseBurst(0.45, 5200, 0.24, 0.05, 'bandpass');
    // Falling glass shard tinkles
    [2900, 3400, 4100, 2600, 3750, 4500, 3150].forEach((f, idx) => {
      this.tone(f, 0.08, 'triangle', 0.075, 0.08 + idx * 0.065, f * 0.78);
    });
    this.crowdCheer(0.95);
  }

  // Rapid School Bell clang (Principal Alert / Teacher / Recess!)
  schoolBell() {
    for (let i = 0; i < 6; i++) {
      this.tone(1180, 0.09, 'square', 0.11, i * 0.075, 1140);
      this.tone(2360, 0.07, 'triangle', 0.08, i * 0.075, 2300);
    }
  }

  // Power cut winding-down drone!
  powerCut() {
    this.tone(320, 0.75, 'sawtooth', 0.14, 0, 52);
    this.tone(160, 0.85, 'triangle', 0.12, 0.05, 38);
  }

  // Metallic water-bottle clang!
  bottleClang() {
    this.tone(920, 0.12, 'triangle', 0.16, 0, 620);
    this.tone(1480, 0.18, 'sine', 0.12, 0.06, 980);
    this.tone(860, 0.1, 'triangle', 0.1, 0.18, 520);
  }

  // Whistle & chaos gasp (Dog on pitch / Chalk storm / Monitor!)
  whistleAlert() {
    this.tone(2150, 0.16, 'sine', 0.12, 0, 2600);
    this.tone(2600, 0.18, 'sine', 0.1, 0.18, 1950);
    this.crowdCheer(0.65);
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

  // Dramatic entrance voice line when DOOMARKO steps in to bat or bowl!
  doomEntrance() {
    // Deep menacing sub-bass + metallic doom chord
    this.noiseBurst(0.55, 190, 0.28, 0, 'lowpass');
    this.tone(65.41, 1.35, 'sawtooth', 0.19, 0, 55);
    this.tone(98.0, 1.25, 'triangle', 0.16, 0.05, 82.41);
    this.tone(130.81, 0.9, 'square', 0.06, 0.08, 123.47);
    this.speak('I am Doom.', { urgent: true, rate: 0.78, pitch: 0.45 });
  }

  unlockChime() {
    [440, 554.37, 659.25, 880, 1108.73].forEach((n, i) => this.tone(n, 0.35, 'triangle', 0.14, i * 0.09));
  }

  thrillerBeat() {
    this.tone(72, 0.14, 'sine', 0.24, 0, 42);
    this.tone(68, 0.16, 'sine', 0.20, 0.19, 38);
    this.noiseBurst(0.05, 800, 0.07, 0.42, 'lowpass');
  }

  crateOpen() {
    this.tone(240, 0.18, 'triangle', 0.16, 0, 520);
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
      this.tone(n, 0.32, 'triangle', 0.14, 0.18 + i * 0.075);
      this.tone(n * 1.5, 0.18, 'sine', 0.06, 0.2 + i * 0.075);
    });
  }

  tauntPop() {
    this.tone(620, 0.06, 'triangle', 0.11, 0, 880);
  }

  powerUpActivate(id = 'double_score') {
    if (id === 'ultimate_power') {
      this.godarkoFanfare();
      return;
    }
    if (id === 'freeze' || id === 'time_extension') {
      [1320, 1568, 1760, 2093].forEach((f, i) => this.tone(f, 0.2, 'sine', 0.09, i * 0.055));
      return;
    }
    if (id === 'shield' || id === 'second_chance') {
      [440, 659.25, 880, 1046.5].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.12, i * 0.06));
      return;
    }
    if (id === 'critical_strike' || id === 'super_hit') {
      this.airHorn(0.02);
      [523.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.18, 'sawtooth', 0.08, i * 0.06));
      return;
    }
    // double_score, score_multiplier, lucky_boost
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.12, i * 0.055));
  }

  powerUpExpire() {
    this.tone(520, 0.16, 'sine', 0.08, 0, 240);
  }
}

export const soundEngine = new SoundEngine();
