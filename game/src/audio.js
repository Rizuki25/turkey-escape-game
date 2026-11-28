// Gobble Bolt — procedural WebAudio synthesizer for all sound effects and chase rhythm.
// Zero external audio files; gracefully handles muted or locked browser audio contexts.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
    this.beatTimer = 0;
    this.beatStep = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.34;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.34, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) this.playButton();
    return this.muted;
  }

  _ready() {
    if (this.muted || !this.ctx || !this.masterGain) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx.state === 'running';
  }

  _tone(freqStart, freqEnd, duration, type = 'triangle', gainPeak = 0.28, delay = 0) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration, filterFreq = 1200, filterType = 'bandpass', gainPeak = 0.22, delay = 0) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playButton() {
    this._tone(520, 740, 0.07, 'triangle', 0.22);
    this._tone(780, 960, 0.06, 'sine', 0.14, 0.03);
  }

  playJump() {
    // Wing flap whoosh + playful turkey chirp
    this._noise(0.11, 900, 'bandpass', 0.18);
    this._tone(310, 620, 0.12, 'triangle', 0.24);
    this._tone(470, 390, 0.07, 'sine', 0.16, 0.07);
  }

  playDash() {
    // Rapid gobble warble + brisk wind burst
    this._noise(0.24, 1500, 'highpass', 0.2);
    this._tone(440, 680, 0.06, 'sawtooth', 0.14, 0.0);
    this._tone(560, 420, 0.06, 'sawtooth', 0.14, 0.055);
    this._tone(620, 880, 0.08, 'triangle', 0.18, 0.11);
  }

  playCorn(combo = 1) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const base = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
    this._tone(base, base * 1.12, 0.09, 'triangle', 0.24);
    this._tone(base * 1.5, base * 1.52, 0.11, 'sine', 0.18, 0.045);
  }

  playAcorn() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, idx) => {
      this._tone(n, n * 1.03, 0.13, 'triangle', 0.2, idx * 0.05);
    });
  }

  playNearMiss() {
    this._tone(720, 980, 0.08, 'sine', 0.15);
  }

  playKnifeWhoosh() {
    this._noise(0.16, 2600, 'bandpass', 0.18);
    this._tone(1350, 520, 0.12, 'sawtooth', 0.08);
  }

  playOvenRoar() {
    this._noise(0.22, 260, 'lowpass', 0.24);
    this._tone(130, 82, 0.18, 'sawtooth', 0.11);
  }

  playHide() {
    this._noise(0.18, 1300, 'bandpass', 0.16);
    // Farmer confused "huh?" upward inflection
    this._tone(180, 290, 0.16, 'triangle', 0.18, 0.08);
  }

  playFarmerLunge() {
    this._tone(190, 115, 0.2, 'sawtooth', 0.22);
    this._tone(240, 140, 0.15, 'square', 0.12, 0.05);
  }

  playHit() {
    // Comic turkey squawk + impact thud
    this._tone(140, 52, 0.22, 'sawtooth', 0.3);
    this._noise(0.2, 620, 'bandpass', 0.28);
    this._tone(680, 320, 0.14, 'square', 0.18, 0.02);
    this._tone(520, 240, 0.18, 'sawtooth', 0.18, 0.1);
  }

  playStageClear() {
    const chord = [392.0, 493.88, 587.33, 783.99];
    chord.forEach((n, idx) => {
      this._tone(n, n, 0.18, 'triangle', 0.22, idx * 0.065);
    });
  }

  playCaught() {
    // Comical wah-wah-waaah + kitchen oven timer ding
    this._tone(349.23, 330.0, 0.22, 'sawtooth', 0.2, 0.0);
    this._tone(311.13, 293.66, 0.22, 'sawtooth', 0.2, 0.24);
    this._tone(277.18, 220.0, 0.45, 'sawtooth', 0.22, 0.48);
    this._tone(1760, 1740, 0.35, 'sine', 0.24, 0.92);
  }

  playEscaped() {
    // Joyful autumn victory melody
    const melody = [
      [523.25, 0.0],
      [659.25, 0.11],
      [783.99, 0.22],
      [1046.5, 0.34],
      [880.0, 0.48],
      [1046.5, 0.6],
    ];
    for (const [freq, delay] of melody) {
      this._tone(freq, freq * 1.01, 0.22, 'triangle', 0.24, delay);
      this._tone(freq * 0.5, freq * 0.5, 0.2, 'sine', 0.14, delay);
    }
  }

  // Lightweight rhythmic bluegrass-inspired chase pulse during active play
  updateMusic(dt, speedRatio, dangerRatio) {
    if (!this._ready()) return;
    const stepLen = 0.22 - speedRatio * 0.065 - dangerRatio * 0.025;
    this.beatTimer += dt;
    if (this.beatTimer < stepLen) return;
    this.beatTimer -= stepLen;

    const bassPattern = [146.83, 146.83, 220.0, 164.81, 146.83, 196.0, 220.0, 164.81];
    const pluckPattern = [293.66, 369.99, 440.0, 369.99, 329.63, 440.0, 587.33, 440.0];
    const idx = this.beatStep % bassPattern.length;
    this.beatStep++;

    if (idx % 2 === 0) {
      this._tone(bassPattern[idx], bassPattern[idx] * 0.92, 0.09, 'triangle', 0.1);
    } else {
      this._noise(0.035, 2200, 'highpass', 0.045);
    }
    if (idx % 2 === 1 || dangerRatio > 0.55) {
      this._tone(pluckPattern[idx], pluckPattern[idx], 0.075, 'triangle', 0.065);
    }
  }
}
