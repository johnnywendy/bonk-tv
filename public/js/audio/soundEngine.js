import { getCastMember } from '../art/castData.js';

/**
 * BONK TV!! Cartoon Foley, Character Voice-Bark & Variety Show Funk Audio Engine (v3).
 * Zero external audio files — 100% Web Audio synthesized comic foley, game-show brass,
 * Mario Party action SFX, Jackbox/YDKJ stings, and adaptive BPM grooves.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.grooveTimer = null;
    this.step = 0;
    this.tempoScale = 1.0;
    this.grooveMode = 'normal'; // normal | party | latenight | finale
    this.musicActive = false;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  haptic(pattern = 14) {
    if (this.muted || typeof navigator === 'undefined') return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try { navigator.vibrate?.(pattern); } catch { /* ignore */ }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopGroove();
    else if (this.musicActive) this._scheduleGroove();
    return !this.muted;
  }

  _tone(freq, dur, { type = 'triangle', gain = 0.16, slideTo = null, delay = 0 } = {}) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, freq), now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.025);
  }

  _noise(dur, { gain = 0.14, filterFreq = 1800, delay = 0 } = {}) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start(now);
  }

  /**
   * Synthesizes each character's Animal-Crossing / BONK BLITZ gibberish voice bark!
   */
  bark(castId, excited = false) {
    this.unlock();
    const c = getCastMember(castId);
    const v = c.voice || { pitch: 320, type: 'triangle', wobble: 20, syllables: 3 };
    const count = excited ? v.syllables : Math.min(2, v.syllables);
    for (let i = 0; i < count; i++) {
      const p = v.pitch * (excited ? 1.15 : 1) * (0.9 + Math.random() * 0.25);
      this._tone(p, 0.075, {
        type: v.type,
        gain: 0.12,
        slideTo: p + (i % 2 === 0 ? v.wobble * 2.5 : -v.wobble * 2),
        delay: i * 0.075,
      });
    }
  }

  /**
   * Universal 3-2-1-GO! Countdown Stabs (step = 3, 2, 1, or 0 for GO/BONK!)
   */
  countdownTick(step) {
    this.unlock();
    if (step === 3) {
      this._tone(440, 0.12, { type: 'triangle', gain: 0.17, slideTo: 460 });
      this._tone(220, 0.11, { type: 'square', gain: 0.06 });
      this.haptic(10);
    } else if (step === 2) {
      this._tone(554.37, 0.12, { type: 'triangle', gain: 0.18, slideTo: 580 });
      this._tone(277.18, 0.11, { type: 'square', gain: 0.07 });
      this.haptic(12);
    } else if (step === 1) {
      this._tone(659.25, 0.14, { type: 'triangle', gain: 0.2, slideTo: 698 });
      this._tone(329.63, 0.12, { type: 'square', gain: 0.08 });
      this.haptic(16);
    } else {
      // GO!! / BONK!! brass chord drop
      [523.25, 659.25, 783.99, 1046.5].forEach((f) => {
        this._tone(f, 0.28, { type: 'sawtooth', gain: 0.08, slideTo: f * 1.02 });
      });
      this._noise(0.08, { gain: 0.18, filterFreq: 2600 });
      this.haptic([20, 14, 30]);
    }
  }

  finishBuzzer() {
    this.unlock();
    this._tone(293.66, 0.42, { type: 'sawtooth', gain: 0.15, slideTo: 280 });
    this._tone(369.99, 0.42, { type: 'sawtooth', gain: 0.12, slideTo: 355 });
    this._noise(0.18, { gain: 0.16, filterFreq: 1400 });
    this.haptic([40, 20, 40]);
  }

  // Super BONK Party Action Foley
  dash() {
    this.unlock();
    this._noise(0.12, { gain: 0.22, filterFreq: 2200 });
    this._tone(220, 0.14, { type: 'sawtooth', gain: 0.16, slideTo: 680 });
    this.haptic(16);
  }

  cannon() {
    this.unlock();
    this._noise(0.16, { gain: 0.28, filterFreq: 650 });
    this._tone(180, 0.18, { type: 'triangle', gain: 0.24, slideTo: 55 });
    this.haptic(26);
  }

  jump() {
    this.unlock();
    this._tone(240, 0.16, { type: 'sine', gain: 0.18, slideTo: 660 });
    this.haptic(10);
  }

  paintSplat() {
    this.unlock();
    this._noise(0.08, { gain: 0.2, filterFreq: 1100 });
    this._tone(320, 0.09, { type: 'triangle', gain: 0.14, slideTo: 140 });
    this.haptic(10);
  }

  shutter() {
    this.unlock();
    this._noise(0.05, { gain: 0.26, filterFreq: 4800 });
    this._tone(1200, 0.04, { type: 'square', gain: 0.08, delay: 0.03 });
    this.haptic([12, 10, 12]);
  }

  mallet() {
    this.unlock();
    this._tone(420, 0.12, { type: 'triangle', gain: 0.22, slideTo: 110 });
    this._tone(860, 0.09, { type: 'sine', gain: 0.12, slideTo: 320, delay: 0.02 });
    this._noise(0.07, { gain: 0.2, filterFreq: 1900 });
    this.haptic(22);
  }

  splash() {
    this.unlock();
    this._noise(0.24, { gain: 0.22, filterFreq: 950 });
    this._tone(380, 0.22, { type: 'sine', gain: 0.14, slideTo: 120 });
    this.haptic(18);
  }

  drumPad(idx = 0) {
    this.unlock();
    const notes = [261.63, 329.63, 392.0, 523.25];
    const f = notes[idx % notes.length];
    this._tone(f, 0.22, { type: 'triangle', gain: 0.22, slideTo: f * 1.03 });
    this._tone(f * 2, 0.12, { type: 'sine', gain: 0.09 });
    this.haptic(14);
  }

  // Late Night BONK (Jackbox / YDKJ) Stings
  drumroll() {
    this.unlock();
    for (let i = 0; i < 10; i++) {
      this._noise(0.045, { gain: 0.08 + i * 0.012, filterFreq: 2200 + i * 120, delay: i * 0.065 });
    }
  }

  revealChord() {
    this.unlock();
    [392.0, 493.88, 587.33, 783.99].forEach((f, i) => {
      this._tone(f, 0.34, { type: 'triangle', gain: 0.14, delay: i * 0.03 });
    });
    this.haptic([18, 12, 24]);
  }

  ydkjBuzzer() {
    this.unlock();
    this._tone(740, 0.14, { type: 'sawtooth', gain: 0.16, slideTo: 880 });
    this._tone(1108, 0.16, { type: 'triangle', gain: 0.14, delay: 0.04 });
    this.haptic(20);
  }

  wrongHorn() {
    this.unlock();
    this._tone(196, 0.22, { type: 'sawtooth', gain: 0.18, slideTo: 185 });
    this._tone(146.8, 0.36, { type: 'sawtooth', gain: 0.2, slideTo: 110, delay: 0.18 });
    this.haptic([40, 20, 50]);
  }

  rimshot() {
    this.unlock();
    this._tone(150, 0.08, { type: 'triangle', gain: 0.18, slideTo: 80 });
    this._noise(0.06, { gain: 0.16, filterFreq: 1800, delay: 0.1 });
    this._noise(0.28, { gain: 0.14, filterFreq: 6500, delay: 0.22 });
  }

  screwSiren() {
    this.unlock();
    for (let i = 0; i < 4; i++) {
      this._tone(520, 0.14, { type: 'sawtooth', gain: 0.16, slideTo: 980, delay: i * 0.15 });
    }
    this.haptic([40, 25, 40, 25, 60]);
  }

  bonusStar() {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      this._tone(f, 0.22, { type: 'triangle', gain: 0.16, delay: i * 0.08 });
    });
    this.haptic([20, 20, 40]);
  }

  // Existing Classic Micro-Game Foley
  slap() {
    this.unlock();
    this._noise(0.09, { gain: 0.28, filterFreq: 2400 });
    this._tone(210, 0.11, { type: 'sawtooth', gain: 0.2, slideTo: 65 });
    this.haptic([24, 15, 24]);
  }

  bonk() {
    this.unlock();
    this._tone(340, 0.14, { type: 'triangle', gain: 0.22, slideTo: 95 });
    this._tone(680, 0.06, { type: 'sine', gain: 0.12, slideTo: 240 });
    this.haptic(26);
  }

  snip() {
    this.unlock();
    this._noise(0.045, { gain: 0.18, filterFreq: 4200 });
    this._tone(920, 0.04, { type: 'square', gain: 0.06, slideTo: 1350 });
    this.haptic(8);
  }

  pop(pitchBoost = 1) {
    this.unlock();
    this._tone(280 * pitchBoost, 0.09, { type: 'sine', gain: 0.18, slideTo: 690 * pitchBoost });
    this.haptic(12);
  }

  boing() {
    this.unlock();
    this._tone(160, 0.28, { type: 'sine', gain: 0.2, slideTo: 520 });
    this._tone(320, 0.22, { type: 'triangle', gain: 0.12, slideTo: 680, delay: 0.06 });
    this.haptic(16);
  }

  yank() {
    this.unlock();
    this._tone(190, 0.15, { type: 'sawtooth', gain: 0.16, slideTo: 620 });
    this._noise(0.06, { gain: 0.16, filterFreq: 1600, delay: 0.08 });
    this.haptic([18, 12, 22]);
  }

  sneeze() {
    this.unlock();
    this._tone(300, 0.12, { type: 'triangle', gain: 0.14, slideTo: 580 });
    this._noise(0.24, { gain: 0.28, filterFreq: 1900, delay: 0.13 });
    this.haptic([35, 18, 45]);
  }

  airhorn() {
    this.unlock();
    [392, 493.88, 587.33].forEach((f) => {
      this._tone(f, 0.36, { type: 'sawtooth', gain: 0.1, slideTo: f * 0.98 });
    });
    this.haptic([30, 20, 50]);
  }

  scratch() {
    this.unlock();
    this._noise(0.07, { gain: 0.16, filterFreq: 2800 });
    this._tone(540, 0.07, { type: 'sawtooth', gain: 0.09, slideTo: 240 });
    this.haptic(8);
  }

  combo(n = 1) {
    this.unlock();
    const base = 330 * Math.pow(1.09, Math.min(12, n));
    this._tone(base, 0.11, { type: 'triangle', gain: 0.16, slideTo: base * 1.25 });
    this.haptic(10);
  }

  win() {
    this.unlock();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._tone(f, 0.16, { type: 'triangle', gain: 0.16, delay: i * 0.065 });
    });
    this.haptic([18, 22, 30]);
  }

  fail() {
    this.unlock();
    this._tone(240, 0.18, { type: 'sawtooth', gain: 0.16, slideTo: 185 });
    this._tone(175, 0.32, { type: 'sawtooth', gain: 0.18, slideTo: 92, delay: 0.14 });
    this.haptic([45, 25, 45]);
  }

  bossAlarm() {
    this.unlock();
    for (let i = 0; i < 3; i++) {
      this._tone(440, 0.18, { type: 'sawtooth', gain: 0.14, slideTo: 780, delay: i * 0.24 });
    }
    this.haptic([40, 30, 40, 30, 60]);
  }

  tick(urgent = false) {
    this._tone(urgent ? 980 : 620, 0.04, { type: 'square', gain: urgent ? 0.09 : 0.05 });
  }

  // v4 Muppet-Chaos Variety Foley Stings!
  gong() {
    this.unlock();
    [130.8, 196.0, 246.9, 311.1, 415.3].forEach((f, i) => {
      this._tone(f, 0.85 - i * 0.08, { type: i % 2 === 0 ? 'triangle' : 'sawtooth', gain: 0.11 - i * 0.014, slideTo: f * 0.96 });
    });
    this._noise(0.45, { gain: 0.22, filterFreq: 1600 });
    this.haptic([40, 20, 60]);
  }

  rubberChicken(pitch = 1) {
    this.unlock();
    this._tone(420 * pitch, 0.14, { type: 'sawtooth', gain: 0.15, slideTo: 690 * pitch });
    this._tone(680 * pitch, 0.22, { type: 'sawtooth', gain: 0.14, slideTo: 310 * pitch, delay: 0.12 });
    this.haptic(14);
  }

  zap() {
    this.unlock();
    this._noise(0.11, { gain: 0.2, filterFreq: 3800 });
    this._tone(920, 0.1, { type: 'sawtooth', gain: 0.14, slideTo: 240 });
    this.haptic(16);
  }

  phoneRing() {
    this.unlock();
    for (let i = 0; i < 3; i++) {
      this._tone(880, 0.05, { type: 'square', gain: 0.09, delay: i * 0.07 });
      this._tone(1108, 0.05, { type: 'square', gain: 0.09, delay: i * 0.07 + 0.03 });
    }
  }

  pieSplat() {
    this.unlock();
    this._noise(0.14, { gain: 0.26, filterFreq: 900 });
    this._tone(240, 0.13, { type: 'triangle', gain: 0.18, slideTo: 85 });
    this.haptic(20);
  }

  crowdBoo() {
    this.unlock();
    this._tone(185, 0.26, { type: 'sawtooth', gain: 0.12, slideTo: 130 });
    this._tone(233, 0.26, { type: 'sawtooth', gain: 0.1, slideTo: 164 });
  }

  trumpetFanfare() {
    this.unlock();
    const notes = [392.0, 523.25, 659.25, 783.99];
    notes.forEach((f, i) => {
      this._tone(f, i === 3 ? 0.35 : 0.11, { type: 'sawtooth', gain: 0.12, delay: i * 0.09 });
    });
    this.haptic([16, 12, 26]);
  }

  startGroove(tempoScale = 1.0, mode = 'normal') {
    this.tempoScale = tempoScale;
    this.grooveMode = mode;
    this.musicActive = true;
    if (this.muted) return;
    this._scheduleGroove();
  }

  startFinaleGroove() {
    this.startGroove(1.55, 'finale');
  }

  stopGroove() {
    this.musicActive = false;
    if (this.grooveTimer) {
      clearInterval(this.grooveTimer);
      this.grooveTimer = null;
    }
  }

  _scheduleGroove() {
    if (this.grooveTimer) {
      clearInterval(this.grooveTimer);
      this.grooveTimer = null;
    }
    const baseMs = this.grooveMode === 'finale' ? 140 : this.grooveMode === 'latenight' ? 235 : 205;
    const stepMs = Math.max(105, Math.round(baseMs / this.tempoScale));
    const bassMap = {
      normal: [130.8, 0, 146.8, 164.8, 196.0, 0, 164.8, 146.8],
      party: [146.8, 146.8, 196.0, 0, 220.0, 196.0, 164.8, 146.8],
      latenight: [110.0, 0, 130.8, 0, 146.8, 130.8, 123.5, 0],
      finale: [164.8, 196.0, 220.0, 196.0, 246.9, 220.0, 196.0, 164.8],
    };
    const leadMap = {
      normal: [523.2, 659.2, 0, 784.0, 0, 659.2, 587.3, 659.2],
      party: [587.3, 739.9, 880.0, 0, 783.9, 659.2, 587.3, 0],
      latenight: [440.0, 0, 523.2, 493.8, 0, 392.0, 440.0, 0],
      finale: [659.2, 783.9, 987.7, 1046.5, 987.7, 783.9, 880.0, 1046.5],
    };
    const bass = bassMap[this.grooveMode] || bassMap.normal;
    const lead = leadMap[this.grooveMode] || leadMap.normal;

    this.grooveTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.step % bass.length;
      if (bass[idx]) this._tone(bass[idx], 0.13, { type: this.grooveMode === 'finale' ? 'sawtooth' : 'triangle', gain: this.grooveMode === 'latenight' ? 0.05 : 0.07 });
      if (idx % 2 === 0) this._noise(0.035, { gain: 0.032, filterFreq: idx % 4 === 2 ? 3200 : 180 });
      if (lead[idx] && (this.grooveMode === 'finale' || this.step % 2 === 0)) {
        this._tone(lead[idx], 0.09, { type: this.grooveMode === 'latenight' ? 'triangle' : 'square', gain: this.grooveMode === 'finale' ? 0.04 : 0.028 });
      }
      this.step++;
    }, stepMs);
  }
}

export const soundEngine = new SoundEngine();
