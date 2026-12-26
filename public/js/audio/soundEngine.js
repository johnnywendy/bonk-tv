import { getCastMember } from '../art/castData.js';

/**
 * BONK TV!! Cartoon Foley, Character Voice-Bark & Variety Show Funk Audio Engine.
 * Zero external audio files — 100% Web Audio synthesized comic foley & adaptive BPM music.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.grooveTimer = null;
    this.step = 0;
    this.tempoScale = 1.0;
    this.musicActive = false;
  }

  unlock() {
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
    if (this.muted) return;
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
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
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
   * Synthesizes each character's Animal-Crossing / WarioWare gibberish voice bark!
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

  startGroove(tempoScale = 1.0) {
    this.tempoScale = tempoScale;
    this.musicActive = true;
    if (this.muted) return;
    this._scheduleGroove();
  }

  stopGroove() {
    if (this.grooveTimer) {
      clearInterval(this.grooveTimer);
      this.grooveTimer = null;
    }
  }

  _scheduleGroove() {
    this.stopGroove();
    const stepMs = Math.max(115, Math.round(205 / this.tempoScale));
    const bass = [130.8, 0, 146.8, 164.8, 196.0, 0, 164.8, 146.8];
    const lead = [523.2, 659.2, 0, 784.0, 0, 659.2, 587.3, 659.2];
    this.grooveTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.step % bass.length;
      if (bass[idx]) this._tone(bass[idx], 0.13, { type: 'triangle', gain: 0.07 });
      if (idx % 2 === 0) this._noise(0.035, { gain: 0.035, filterFreq: idx % 4 === 2 ? 3200 : 180 });
      if (lead[idx] && this.step % 2 === 0) this._tone(lead[idx], 0.09, { type: 'square', gain: 0.03 });
      this.step++;
    }, stepMs);
  }
}

export const soundEngine = new SoundEngine();
