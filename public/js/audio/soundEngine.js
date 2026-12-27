import { getCastMember } from '../art/castData.js';
import { MUSIC_THEMES, getThemeForGame, midiToHz } from './musicThemes.js';

/**
 * BONK TV!! v5 — Studio Multi-Bus Procedural Music & Cartoon Foley Engine.
 * Zero external audio files — 100% Web Audio synthesized:
 *   • Broadcast Master Bus (DynamicsCompressor + Slapback Room Reverb Send)
 *   • 14 Unique 32-Step Multi-Track Game Soundtracks with DAW-grade Lookahead Scheduling
 *   • Dynamic Intensity Escalation (Fever / Final-10s Key-Lift + Double-Time Percussion)
 *   • 16 Bespoke Anthropomorphic Character Voice Synthesizers
 *   • 45+ Multi-Layered Cartoon Foley & Game-Show SFX
 */

const CAST_VOICE_PROFILES = {
  alpaca:    { style: 'warble',  base: 315, type: 'triangle', vibRate: 14, vibAmt: 26, formFreq: 1100, syl: 3 },
  capybara:  { style: 'zenhum',  base: 162, type: 'sine',     vibRate: 4,  vibAmt: 5,  formFreq: 620,  syl: 2 },
  shiba:     { style: 'arf',     base: 430, type: 'sawtooth', vibRate: 18, vibAmt: 35, formFreq: 1450, syl: 3 },
  frog:      { style: 'ribbit',  base: 185, type: 'sawtooth', vibRate: 28, vibAmt: 42, formFreq: 760,  syl: 2 },
  cockatoo:  { style: 'trill',   base: 620, type: 'triangle', vibRate: 24, vibAmt: 65, formFreq: 2100, syl: 4 },
  bear:      { style: 'grumble', base: 118, type: 'sawtooth', vibRate: 9,  vibAmt: 10, formFreq: 420,  syl: 2 },
  octopus:   { style: 'bloop',   base: 260, type: 'sine',     vibRate: 16, vibAmt: 48, formFreq: 950,  syl: 3 },
  raccoon:   { style: 'chitter', base: 510, type: 'square',   vibRate: 30, vibAmt: 40, formFreq: 1800, syl: 4 },
  owl:       { style: 'hoot',    base: 290, type: 'sine',     vibRate: 5,  vibAmt: 14, formFreq: 720,  syl: 2 },
  goat:      { style: 'bleat',   base: 365, type: 'sawtooth', vibRate: 22, vibAmt: 52, formFreq: 1350, syl: 3 },
  mouse:     { style: 'squeak',  base: 840, type: 'triangle', vibRate: 26, vibAmt: 70, formFreq: 2500, syl: 4 },
  hippo:     { style: 'opera',   base: 245, type: 'sawtooth', vibRate: 6.5,vibAmt: 22, formFreq: 980,  syl: 3 },
  calico:    { style: 'meow',    base: 540, type: 'triangle', vibRate: 9,  vibAmt: 38, formFreq: 1750, syl: 2 },
  chameleon: { style: 'chirp',   base: 470, type: 'sine',     vibRate: 20, vibAmt: 32, formFreq: 1550, syl: 2 },
  pigeon:    { style: 'coo',     base: 340, type: 'sine',     vibRate: 19, vibAmt: 24, formFreq: 860,  syl: 3 },
  hamster:   { style: 'hyper',   base: 760, type: 'square',   vibRate: 32, vibAmt: 55, formFreq: 2250, syl: 4 },
};

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.reverbSend = null;
    this._noiseBuf = null;

    this.muted = false;
    this.grooveTimer = null;
    this.step = 0;
    this.nextStepTime = 0;
    this.tempoScale = 1.0;
    this.intensity = 0; // 0 = base, 1 = hot (+1 semi), 2 = fever/final10s (+2 semi & double hats)
    this.grooveMode = 'normal';
    this.activeTheme = MUSIC_THEMES.lobby;
    this.musicActive = false;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._initStudioBus();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _initStudioBus() {
    if (!this.ctx || this.masterGain) return;
    const c = this.ctx;
    try {
      const comp = c.createDynamicsCompressor ? c.createDynamicsCompressor() : null;
      if (comp) {
        comp.threshold.setValueAtTime(-14, c.currentTime);
        comp.knee.setValueAtTime(18, c.currentTime);
        comp.ratio.setValueAtTime(5, c.currentTime);
        comp.attack.setValueAtTime(0.004, c.currentTime);
        comp.release.setValueAtTime(0.14, c.currentTime);
        comp.connect(c.destination);
      }
      const outTarget = comp || c.destination;

      this.masterGain = c.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0.0001 : 0.88, c.currentTime);
      this.masterGain.connect(outTarget);

      this.musicBus = c.createGain();
      this.musicBus.gain.setValueAtTime(0.76, c.currentTime);
      this.musicBus.connect(this.masterGain);

      this.sfxBus = c.createGain();
      this.sfxBus.gain.setValueAtTime(0.95, c.currentTime);
      this.sfxBus.connect(this.masterGain);

      // Warm TV-studio slapback room delay send
      if (c.createDelay && c.createBiquadFilter) {
        this.reverbSend = c.createGain();
        this.reverbSend.gain.setValueAtTime(0.24, c.currentTime);
        const d1 = c.createDelay(0.5);
        d1.delayTime.setValueAtTime(0.068, c.currentTime);
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2400, c.currentTime);
        const fb = c.createGain();
        fb.gain.setValueAtTime(0.26, c.currentTime);
        this.reverbSend.connect(d1);
        d1.connect(lp);
        lp.connect(fb);
        fb.connect(d1);
        lp.connect(this.masterGain);
      }

      // Pre-allocate reusable 1.0s white noise buffer (zero per-hit GC)
      const len = Math.max(1, Math.floor((c.sampleRate || 44100) * 1.0));
      const buf = c.createBuffer(1, len, c.sampleRate || 44100);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      this._noiseBuf = buf;
    } catch {
      this.masterGain = null;
      this.musicBus = null;
      this.sfxBus = null;
      this.reverbSend = null;
    }
  }

  _canPlay() {
    return !this.muted && Boolean(this.ctx) && this.ctx.state === 'running';
  }

  _sfxOut() {
    return this.sfxBus || this.ctx.destination;
  }

  _musicOut() {
    return this.musicBus || this.ctx.destination;
  }

  haptic(pattern = 14) {
    if (this.muted || typeof navigator === 'undefined') return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try { navigator.vibrate?.(pattern); } catch { /* ignore */ }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0.0001 : 0.88, this.ctx.currentTime);
    }
    if (this.muted) {
      if (this.grooveTimer) {
        clearInterval(this.grooveTimer);
        this.grooveTimer = null;
      }
    } else if (this.musicActive) {
      this._scheduleGroove();
    }
    return !this.muted;
  }

  // ===========================================================================
  // CORE SYNTHESIS PRIMITIVES (Supports exact lookahead `at` timestamps)
  // ===========================================================================

  _tone(freq, dur, {
    type = 'triangle',
    gain = 0.16,
    slideTo = null,
    delay = 0,
    at = null,
    attack = 0.008,
    filterFreq = null,
    filterType = 'lowpass',
    filterQ = 1,
    filterEnd = null,
    detune = 0,
    bus = 'sfx',
    reverb = 0,
    vibRate = 0,
    vibAmt = 0,
  } = {}) {
    if (!this._canPlay()) return;
    const c = this.ctx;
    const now = (at !== null ? at : c.currentTime) + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, freq), now);
    if (detune && osc.detune) osc.detune.setValueAtTime(detune, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), now + dur);

    if (vibRate > 0 && vibAmt > 0) {
      const lfo = c.createOscillator();
      const lfoG = c.createGain();
      lfo.frequency.setValueAtTime(vibRate, now);
      lfoG.gain.setValueAtTime(vibAmt, now);
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);
      lfo.start(now);
      lfo.stop(now + dur + 0.04);
    }

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, gain), now + Math.min(attack, dur * 0.45));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    let tail = osc;
    if (filterFreq && c.createBiquadFilter) {
      const flt = c.createBiquadFilter();
      flt.type = filterType;
      flt.frequency.setValueAtTime(filterFreq, now);
      if (filterQ && flt.Q) flt.Q.setValueAtTime(filterQ, now);
      if (filterEnd) flt.frequency.exponentialRampToValueAtTime(Math.max(40, filterEnd), now + dur);
      tail.connect(flt);
      tail = flt;
    }
    tail.connect(g);
    const dest = bus === 'music' ? this._musicOut() : this._sfxOut();
    g.connect(dest);
    if (reverb > 0 && this.reverbSend) {
      const sendG = c.createGain();
      sendG.gain.setValueAtTime(reverb, now);
      g.connect(sendG);
      sendG.connect(this.reverbSend);
    }
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  _noise(dur, {
    gain = 0.14,
    filterFreq = 1800,
    filterEnd = null,
    filterType = 'bandpass',
    filterQ = 1.2,
    delay = 0,
    at = null,
    bus = 'sfx',
    reverb = 0,
  } = {}) {
    if (!this._canPlay()) return;
    const c = this.ctx;
    const now = (at !== null ? at : c.currentTime) + delay;
    if (!this._noiseBuf) {
      const len = Math.max(1, Math.floor((c.sampleRate || 44100) * 1.0));
      const buf = c.createBuffer(1, len, c.sampleRate || 44100);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      this._noiseBuf = buf;
    }
    const src = c.createBufferSource();
    src.buffer = this._noiseBuf;
    src.loop = dur > 0.9;
    const filter = c.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    if (filter.Q) filter.Q.setValueAtTime(filterQ, now);
    if (filterEnd) filter.frequency.exponentialRampToValueAtTime(Math.max(60, filterEnd), now + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(Math.max(0.0002, gain), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(g);
    const dest = bus === 'music' ? this._musicOut() : this._sfxOut();
    g.connect(dest);
    if (reverb > 0 && this.reverbSend) {
      const sendG = c.createGain();
      sendG.gain.setValueAtTime(reverb, now);
      g.connect(sendG);
      sendG.connect(this.reverbSend);
    }
    src.start(now, Math.random() * 0.25, dur + 0.02);
  }

  // ===========================================================================
  // MUSICAL INSTRUMENTS & DRUM KIT (Used by 14 Themes + Music Micro-Games)
  // ===========================================================================

  _playBass(freq, dur, style = 'slap', gain = 0.15, at = null) {
    if (!freq) return;
    if (style === 'slap') {
      this._tone(freq, dur, { type: 'triangle', gain: gain * 1.05, filterFreq: 1600, filterEnd: 340, bus: 'music', at });
      this._tone(freq * 2, dur * 0.45, { type: 'sawtooth', gain: gain * 0.34, filterFreq: 2400, filterEnd: 520, bus: 'music', at });
    } else if (style === 'upright') {
      this._tone(freq, dur * 1.15, { type: 'triangle', gain: gain * 1.0, slideTo: freq * 0.992, filterFreq: 680, filterEnd: 260, bus: 'music', at });
      this._tone(freq * 0.5, dur * 0.7, { type: 'sine', gain: gain * 0.45, bus: 'music', at });
    } else if (style === 'acid') {
      this._tone(freq, dur, { type: 'sawtooth', gain: gain * 0.78, filterFreq: 2100, filterEnd: 240, filterQ: 5.5, bus: 'music', at });
    } else if (style === 'tuba') {
      this._tone(freq, dur * 1.05, { type: 'sawtooth', gain: gain * 0.72, filterFreq: 480, filterEnd: 240, attack: 0.018, bus: 'music', reverb: 0.18, at });
      this._tone(freq * 0.5, dur, { type: 'triangle', gain: gain * 0.55, bus: 'music', at });
    } else if (style === 'rock') {
      this._tone(freq, dur, { type: 'sawtooth', gain: gain * 0.72, filterFreq: 1150, filterEnd: 380, detune: -6, bus: 'music', at });
      this._tone(freq, dur, { type: 'square', gain: gain * 0.38, filterFreq: 850, detune: 6, bus: 'music', at });
    } else {
      // warm sub
      this._tone(freq, dur * 1.25, { type: 'sine', gain: gain * 1.05, bus: 'music', at });
      this._tone(freq * 2, dur * 0.6, { type: 'triangle', gain: gain * 0.25, bus: 'music', at });
    }
  }

  _playLead(freq, dur, style = 'brass', gain = 0.11, at = null) {
    if (!freq) return;
    if (style === 'brass') {
      this._tone(freq, dur, { type: 'sawtooth', gain: gain * 0.55, attack: 0.016, filterFreq: 900, filterEnd: 2600, detune: -7, bus: 'music', reverb: 0.32, at });
      this._tone(freq, dur, { type: 'sawtooth', gain: gain * 0.5, attack: 0.016, filterFreq: 1100, filterEnd: 2400, detune: 7, bus: 'music', reverb: 0.28, at });
    } else if (style === 'marimba') {
      this._tone(freq, dur * 0.85, { type: 'sine', gain: gain * 1.05, attack: 0.004, bus: 'music', reverb: 0.28, at });
      this._tone(freq * 4, Math.min(0.055, dur * 0.35), { type: 'sine', gain: gain * 0.36, attack: 0.002, bus: 'music', at });
    } else if (style === 'koto') {
      this._tone(freq * 1.015, dur * 1.15, { type: 'sawtooth', gain: gain * 0.65, slideTo: freq, attack: 0.004, filterFreq: 3800, filterEnd: 620, bus: 'music', reverb: 0.34, at });
    } else if (style === 'theremin') {
      this._tone(freq, dur * 1.2, { type: 'sine', gain: gain * 0.9, attack: 0.025, vibRate: 7.5, vibAmt: freq * 0.028, bus: 'music', reverb: 0.4, at });
      this._tone(freq * 2, dur * 0.9, { type: 'triangle', gain: gain * 0.2, attack: 0.03, bus: 'music', at });
    } else if (style === 'pizzicato') {
      this._tone(freq, Math.min(0.16, dur * 0.72), { type: 'triangle', gain: gain * 1.0, attack: 0.003, filterFreq: 2600, filterEnd: 650, filterQ: 3, bus: 'music', reverb: 0.26, at });
    } else if (style === 'harpsichord') {
      this._tone(freq, dur * 0.9, { type: 'sawtooth', gain: gain * 0.48, attack: 0.003, filterFreq: 4200, filterEnd: 1100, bus: 'music', reverb: 0.26, at });
      this._tone(freq * 2, dur * 0.45, { type: 'square', gain: gain * 0.24, attack: 0.003, bus: 'music', at });
    } else if (style === 'sax') {
      this._tone(freq, dur * 1.05, { type: 'sawtooth', gain: gain * 0.68, attack: 0.02, filterFreq: 1450, filterType: 'bandpass', filterQ: 2.2, vibRate: 5.5, vibAmt: freq * 0.014, bus: 'music', reverb: 0.36, at });
    } else if (style === 'rhodes') {
      this._tone(freq, dur * 1.35, { type: 'sine', gain: gain * 0.9, attack: 0.006, bus: 'music', reverb: 0.35, at });
      this._tone(freq * 3, Math.min(0.11, dur * 0.5), { type: 'sine', gain: gain * 0.24, attack: 0.003, bus: 'music', at });
    } else {
      // punchy chiptune square
      this._tone(freq, dur * 0.82, { type: 'square', gain: gain * 0.48, attack: 0.004, filterFreq: 2900, bus: 'music', reverb: 0.16, at });
    }
  }

  _playChord(midis, dur, style = 'rhodes', gain = 0.06, transpose = 0, at = null) {
    if (!midis || !midis.length) return;
    const perNote = gain / Math.sqrt(midis.length);
    for (let i = 0; i < midis.length; i++) {
      const hz = midiToHz(midis[i], transpose);
      if (!hz) continue;
      const strum = style === 'koto' || style === 'harpsichord' ? i * 0.014 : 0;
      if (style === 'rhodes') {
        this._tone(hz, dur, { type: 'sine', gain: perNote * 1.15, attack: 0.012, bus: 'music', reverb: 0.32, delay: strum, at });
        this._tone(hz * 2, dur * 0.4, { type: 'triangle', gain: perNote * 0.26, attack: 0.006, bus: 'music', delay: strum, at });
      } else if (style === 'organ') {
        this._tone(hz, dur, { type: 'triangle', gain: perNote * 0.9, attack: 0.01, bus: 'music', reverb: 0.24, at });
        this._tone(hz * 2, dur * 0.9, { type: 'sine', gain: perNote * 0.42, attack: 0.01, bus: 'music', at });
      } else if (style === 'clav') {
        this._tone(hz, Math.min(0.15, dur * 0.55), { type: 'sawtooth', gain: perNote * 0.72, attack: 0.003, filterFreq: 2600, filterEnd: 650, filterQ: 2.5, bus: 'music', at });
      } else {
        this._playLead(hz, dur * 0.8, style, perNote * 1.0, at !== null ? at + strum : null);
      }
    }
  }

  _playDrum(code, gain = 0.14, at = null, bus = 'music') {
    if (!code) return;
    switch (code) {
      case 'K': // Punchy Kick
        this._tone(148, 0.14, { type: 'sine', gain: gain * 1.45, slideTo: 42, attack: 0.003, bus, at });
        this._noise(0.022, { gain: gain * 0.42, filterFreq: 1800, filterType: 'bandpass', bus, at });
        break;
      case 'S': // Crisp Snare
        this._tone(195, 0.09, { type: 'triangle', gain: gain * 0.85, slideTo: 118, attack: 0.003, bus, at });
        this._noise(0.12, { gain: gain * 0.95, filterFreq: 2400, filterType: 'highpass', bus, reverb: 0.16, at });
        break;
      case 'H': // Closed Hi-Hat
        this._noise(0.036, { gain: gain * 0.44, filterFreq: 8200, filterType: 'highpass', filterQ: 1.4, bus, at });
        break;
      case 'O': // Open Hi-Hat
        this._noise(0.15, { gain: gain * 0.48, filterFreq: 7400, filterType: 'highpass', filterQ: 1.2, bus, reverb: 0.12, at });
        break;
      case 'C': // Studio Handclap (triple-tap burst)
        this._noise(0.032, { gain: gain * 0.72, filterFreq: 1850, filterType: 'bandpass', filterQ: 1.5, bus, at });
        this._noise(0.035, { gain: gain * 0.65, filterFreq: 2100, filterType: 'bandpass', delay: 0.013, bus, at });
        this._noise(0.09, { gain: gain * 0.78, filterFreq: 1950, filterType: 'bandpass', delay: 0.026, bus, reverb: 0.25, at });
        break;
      case 'W': // Hollow Woodblock
        this._tone(920, 0.055, { type: 'sine', gain: gain * 0.78, slideTo: 820, attack: 0.002, bus, reverb: 0.15, at });
        this._tone(1380, 0.03, { type: 'triangle', gain: gain * 0.36, attack: 0.002, bus, at });
        break;
      case 'B': // 808 Metallic Cowbell
        this._tone(545, 0.095, { type: 'square', gain: gain * 0.42, filterFreq: 1100, filterType: 'bandpass', filterQ: 3.5, bus, at });
        this._tone(815, 0.085, { type: 'square', gain: gain * 0.36, filterFreq: 1100, filterType: 'bandpass', filterQ: 3.5, bus, at });
        break;
      case 'R': // Jazz Ride Cymbal
        this._noise(0.12, { gain: gain * 0.38, filterFreq: 6600, filterType: 'bandpass', filterQ: 2.2, bus, reverb: 0.2, at });
        this._tone(4200, 0.07, { type: 'triangle', gain: gain * 0.12, bus, at });
        break;
      case 'T': // Resonant Studio Tom
        this._tone(235, 0.15, { type: 'triangle', gain: gain * 1.15, slideTo: 108, attack: 0.004, bus, reverb: 0.15, at });
        break;
      case 'X': // Crash Cymbal Wash
        this._noise(0.46, { gain: gain * 0.68, filterFreq: 4800, filterType: 'highpass', bus, reverb: 0.35, at });
        break;
      default:
        break;
    }
  }

  // ===========================================================================
  // 16 BESPOKE CHARACTER VOICE SYNTHESIZERS
  // ===========================================================================

  bark(castId, excited = false) {
    this.unlock();
    const prof = CAST_VOICE_PROFILES[castId];
    const c = getCastMember(castId);
    const v = prof || {
      style: 'warble',
      base: c?.voice?.pitch || 320,
      type: c?.voice?.type || 'triangle',
      vibRate: 14,
      vibAmt: (c?.voice?.wobble || 20) * 1.2,
      formFreq: 1200,
      syl: c?.voice?.syllables || 3,
    };
    const count = excited ? v.syl : Math.min(2, v.syl);
    const boost = excited ? 1.16 : 1.0;

    for (let i = 0; i < count; i++) {
      const f0 = v.base * boost * (0.93 + Math.random() * 0.16);
      const dur = v.style === 'opera' || v.style === 'hoot' ? 0.14 : v.style === 'meow' ? 0.16 : 0.082;
      const slideTo =
        v.style === 'ribbit' ? f0 * 1.65 :
        v.style === 'bloop' ? f0 * 1.85 :
        v.style === 'meow' ? (i === 0 ? f0 * 1.28 : f0 * 0.74) :
        v.style === 'hoot' ? f0 * 0.82 :
        v.style === 'arf' ? f0 * 0.72 :
        v.style === 'trill' ? f0 * (i % 2 === 0 ? 1.25 : 0.92) :
        f0 * (i % 2 === 0 ? 1.16 : 0.88);

      this._tone(f0, dur, {
        type: v.type,
        gain: 0.135,
        slideTo,
        delay: i * (dur * 0.95),
        filterFreq: v.formFreq,
        filterType: 'bandpass',
        filterQ: 1.8,
        vibRate: v.vibRate,
        vibAmt: v.vibAmt,
        reverb: v.style === 'opera' ? 0.45 : 0.18,
      });
      // Soft fundamental body so voice always reads warmly on phone speakers
      this._tone(f0 * 0.5, dur * 0.85, {
        type: 'sine',
        gain: 0.06,
        slideTo: slideTo * 0.5,
        delay: i * (dur * 0.95),
      });
    }
  }

  // ===========================================================================
  // BROADCAST COUNTDOWNS, VICTORY & FAIL STINGS
  // ===========================================================================

  countdownTick(step) {
    this.unlock();
    if (step === 3 || step === 2 || step === 1) {
      const freqs = { 3: 440, 2: 523.25, 1: 659.25 };
      const f = freqs[step];
      this._playDrum('K', 0.15, null, 'sfx');
      this._playDrum('W', 0.14, null, 'sfx');
      this._tone(f, 0.14, { type: 'sawtooth', gain: 0.11, filterFreq: 1800, filterEnd: 900, reverb: 0.25 });
      this._tone(f * 0.5, 0.13, { type: 'triangle', gain: 0.14 });
      this.haptic(step === 1 ? 18 : 11);
    } else {
      // GO!! — Big Broadcast Brass Chord + Crash Cymbal!
      this._playDrum('K', 0.22, null, 'sfx');
      this._playDrum('X', 0.14, null, 'sfx');
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this._tone(f, 0.34, { type: 'sawtooth', gain: 0.075, filterFreq: 1200, filterEnd: 3200, detune: idx % 2 ? 6 : -6, reverb: 0.35 });
      });
      this.haptic([20, 14, 30]);
    }
  }

  finishBuzzer() {
    this.unlock();
    // Classic TV Game-Show Double Horn + Bell Finish
    [293.66, 369.99, 440.0].forEach((f) => {
      this._tone(f, 0.44, { type: 'sawtooth', gain: 0.09, slideTo: f * 0.97, filterFreq: 1600, reverb: 0.3 });
    });
    this._playDrum('X', 0.14, null, 'sfx');
    this.haptic([40, 20, 40]);
  }

  win(themeId = null) {
    this.unlock();
    const id = themeId || this.activeTheme?.id;
    if (id === 'spa-zen') {
      // Pentatonic Koto/Chime Zen Victory
      [587.33, 659.25, 783.99, 880.0, 1174.66].forEach((f, i) => {
        this._tone(f, 0.32, { type: 'triangle', gain: 0.13, delay: i * 0.055, reverb: 0.42 });
      });
    } else if (id === 'boss-kaiju') {
      // Epic Kaiju Boss KO Brass Victory!
      this._playDrum('X', 0.2, null, 'sfx');
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        this._tone(f, i === 4 ? 0.46 : 0.14, { type: 'sawtooth', gain: 0.1, filterFreq: 2800, delay: i * 0.06, reverb: 0.38 });
      });
    } else {
      // Punchy WarioWare/Variety Brass+Chime Win Jingle!
      this._playDrum('C', 0.14, null, 'sfx');
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._tone(f, i === 3 ? 0.34 : 0.13, { type: 'triangle', gain: 0.15, delay: i * 0.06, reverb: 0.3 });
        this._tone(f * 2, 0.09, { type: 'sine', gain: 0.055, delay: i * 0.06 });
      });
    }
    this.haptic([18, 22, 30]);
  }

  fail() {
    this.unlock();
    // Authentic Cartoon "Wah-Wah-Waaah" Muted Trombone Slide!
    const notes = [
      { f: 311.13, end: 298, d: 0.16, t: 0 },
      { f: 293.66, end: 279, d: 0.16, t: 0.16 },
      { f: 277.18, end: 262, d: 0.16, t: 0.32 },
      { f: 261.63, end: 185, d: 0.42, t: 0.48 },
    ];
    for (const n of notes) {
      this._tone(n.f, n.d, {
        type: 'sawtooth',
        gain: 0.125,
        slideTo: n.end,
        delay: n.t,
        filterFreq: 1350,
        filterEnd: 460,
        filterQ: 3.2,
        vibRate: n.d > 0.3 ? 7 : 0,
        vibAmt: n.d > 0.3 ? 10 : 0,
        reverb: 0.25,
      });
    }
    this.haptic([45, 25, 45]);
  }

  // ===========================================================================
  // SUPER BONK PARTY & LATE NIGHT FOLEY
  // ===========================================================================

  dash() {
    this.unlock();
    this._noise(0.15, { gain: 0.22, filterFreq: 850, filterEnd: 3400, filterType: 'bandpass', filterQ: 2 });
    this._tone(210, 0.14, { type: 'sawtooth', gain: 0.14, slideTo: 740, filterFreq: 2000 });
    this.haptic(16);
  }

  cannon() {
    this.unlock();
    // Heavy studio cannon thump + gunpowder crack + low rumble
    this._tone(160, 0.24, { type: 'sine', gain: 0.28, slideTo: 36, attack: 0.003 });
    this._tone(95, 0.22, { type: 'triangle', gain: 0.18, slideTo: 32 });
    this._noise(0.24, { gain: 0.28, filterFreq: 950, filterEnd: 180, filterType: 'lowpass', reverb: 0.32 });
    this.haptic(26);
  }

  jump() {
    this.unlock();
    // Classic bouncy spring-hop chirp
    this._tone(230, 0.17, { type: 'triangle', gain: 0.18, slideTo: 690 });
    this._tone(345, 0.13, { type: 'sine', gain: 0.09, slideTo: 920, delay: 0.025 });
    this.haptic(10);
  }

  paintSplat() {
    this.unlock();
    this._noise(0.11, { gain: 0.22, filterFreq: 1450, filterEnd: 420, filterType: 'bandpass', filterQ: 2.5 });
    this._tone(360, 0.11, { type: 'sine', gain: 0.16, slideTo: 115 });
    this._tone(520, 0.07, { type: 'triangle', gain: 0.09, slideTo: 240, delay: 0.03 });
    this.haptic(10);
  }

  shutter() {
    this.unlock();
    // Realistic DSLR mirror slap + shutter click + flash capacitor whine!
    this._noise(0.035, { gain: 0.28, filterFreq: 4800, filterType: 'highpass' });
    this._tone(1400, 0.025, { type: 'square', gain: 0.08, slideTo: 620 });
    this._noise(0.04, { gain: 0.24, filterFreq: 3600, filterType: 'bandpass', delay: 0.055 });
    this._tone(1800, 0.18, { type: 'sine', gain: 0.045, slideTo: 4200, delay: 0.08 });
    this.haptic([12, 10, 12]);
  }

  mallet() {
    this.unlock();
    // Giant squeaky cartoon rubber mallet BONK!
    this._tone(460, 0.14, { type: 'triangle', gain: 0.24, slideTo: 96 });
    this._tone(980, 0.11, { type: 'sine', gain: 0.14, slideTo: 1420, delay: 0.015 });
    this._noise(0.065, { gain: 0.22, filterFreq: 2100 });
    this.haptic(22);
  }

  splash() {
    this.unlock();
    // Water plunge + bubbling bloop-bloop!
    this._noise(0.32, { gain: 0.24, filterFreq: 1600, filterEnd: 480, filterType: 'bandpass', reverb: 0.3 });
    this._tone(420, 0.14, { type: 'sine', gain: 0.15, slideTo: 130 });
    this._tone(240, 0.08, { type: 'sine', gain: 0.1, slideTo: 560, delay: 0.11 });
    this._tone(310, 0.08, { type: 'sine', gain: 0.09, slideTo: 680, delay: 0.19 });
    this.haptic(18);
  }

  drumPad(idx = 0) {
    this.unlock();
    // Real 4-piece studio drum kit for Animal Drums & Party percussion!
    const kit = ['K', 'S', 'T', 'X'];
    const code = kit[Math.abs(idx) % kit.length];
    this._playDrum(code, 0.24, null, 'sfx');
    // Subtle pitched harmonic accent so each pad also feels musical
    const notes = [130.81, 261.63, 329.63, 523.25];
    this._tone(notes[Math.abs(idx) % notes.length], 0.14, { type: 'triangle', gain: 0.08, slideTo: notes[Math.abs(idx) % notes.length] * 0.9 });
    this.haptic(14);
  }

  // Late Night BONK (Jackbox / YDKJ) Stings
  drumroll() {
    this.unlock();
    for (let i = 0; i < 12; i++) {
      this._noise(0.042, {
        gain: 0.07 + i * 0.013,
        filterFreq: 2000 + i * 140,
        filterType: 'highpass',
        delay: i * 0.054,
        reverb: 0.18,
      });
      this._tone(185 + i * 4, 0.035, { type: 'triangle', gain: 0.04 + i * 0.005, delay: i * 0.054 });
    }
  }

  revealChord() {
    this.unlock();
    // Lush Jazz Big-Band 9th Chord Stab + Shimmer!
    this._playDrum('X', 0.15, null, 'sfx');
    [293.66, 369.99, 440.0, 523.25, 659.25].forEach((f, i) => {
      this._tone(f, 0.48, { type: 'sawtooth', gain: 0.075, filterFreq: 1400, filterEnd: 2800, delay: i * 0.022, reverb: 0.4 });
    });
    this.haptic([18, 12, 24]);
  }

  ydkjBuzzer() {
    this.unlock();
    // Crisp Game-Show Double-Bell Lock-In Ding!
    this._tone(880, 0.14, { type: 'triangle', gain: 0.18, reverb: 0.3 });
    this._tone(1318.5, 0.22, { type: 'triangle', gain: 0.16, delay: 0.045, reverb: 0.35 });
    this._tone(1760, 0.12, { type: 'sine', gain: 0.08, delay: 0.045 });
    this.haptic(20);
  }

  wrongHorn() {
    this.unlock();
    // Game-Show Double-Buzzer "ERRR-ERRR!!"
    for (const d of [0, 0.17]) {
      this._tone(155, 0.15, { type: 'sawtooth', gain: 0.16, slideTo: 138, delay: d, filterFreq: 1100 });
      this._tone(164, 0.15, { type: 'square', gain: 0.11, slideTo: 144, delay: d, filterFreq: 950 });
    }
    this.haptic([40, 20, 50]);
  }

  rimshot() {
    this.unlock();
    // Classic Comedy Club "Ba-Dum-TSS!!"
    this._playDrum('S', 0.2, null, 'sfx');
    this._playDrum('T', 0.22, this.ctx ? this.ctx.currentTime + 0.13 : null, 'sfx');
    this._playDrum('X', 0.2, this.ctx ? this.ctx.currentTime + 0.26 : null, 'sfx');
  }

  screwSiren() {
    this.unlock();
    for (let i = 0; i < 4; i++) {
      this._tone(480, 0.14, { type: 'sawtooth', gain: 0.14, slideTo: 1080, delay: i * 0.145, filterFreq: 2600, reverb: 0.28 });
      this._tone(720, 0.14, { type: 'square', gain: 0.06, slideTo: 1440, delay: i * 0.145 });
    }
    this.haptic([40, 25, 40, 25, 60]);
  }

  bonusStar() {
    this.unlock();
    // Sparkling Mario-Party Harp & Bell Glissando!
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, i) => {
      this._tone(f, 0.34, { type: 'triangle', gain: 0.14, delay: i * 0.055, reverb: 0.42 });
      this._tone(f * 2, 0.18, { type: 'sine', gain: 0.06, delay: i * 0.055, reverb: 0.38 });
    });
    this.haptic([20, 20, 40]);
  }

  // ===========================================================================
  // CLASSIC & NEW GAME-SPECIFIC CARTOON FOLEY
  // ===========================================================================

  slap() {
    this.unlock();
    // Whip-crack transient + meaty comic slap + body thump!
    this._noise(0.085, { gain: 0.3, filterFreq: 2800, filterEnd: 900, filterType: 'bandpass', filterQ: 1.4 });
    this._tone(260, 0.11, { type: 'sawtooth', gain: 0.2, slideTo: 58 });
    this._tone(1100, 0.04, { type: 'triangle', gain: 0.14, slideTo: 320 });
    this.haptic([24, 15, 24]);
  }

  bonk() {
    this.unlock();
    // Hollow coconut / cartoon wood-skull BONK!
    this._tone(390, 0.14, { type: 'triangle', gain: 0.24, slideTo: 105 });
    this._tone(780, 0.075, { type: 'sine', gain: 0.16, slideTo: 290 });
    this._tone(195, 0.12, { type: 'sine', gain: 0.16, slideTo: 82 });
    this.haptic(26);
  }

  snip() {
    this.unlock();
    // Crisp barber shears metallic snip-click!
    this._noise(0.04, { gain: 0.2, filterFreq: 5200, filterType: 'highpass' });
    this._tone(1180, 0.038, { type: 'triangle', gain: 0.09, slideTo: 1920 });
    this._tone(2400, 0.025, { type: 'sine', gain: 0.06, delay: 0.015 });
    this.haptic(8);
  }

  pop(pitchBoost = 1) {
    this.unlock();
    const p = Math.max(0.5, Math.min(2.2, pitchBoost));
    this._tone(260 * p, 0.085, { type: 'sine', gain: 0.2, slideTo: 740 * p });
    this._tone(520 * p, 0.045, { type: 'triangle', gain: 0.07, slideTo: 1080 * p, delay: 0.01 });
    this.haptic(12);
  }

  boing() {
    this.unlock();
    // Classic wobbling cartoon coil-spring BOIOIOING!!
    this._tone(145, 0.36, { type: 'triangle', gain: 0.22, slideTo: 540, vibRate: 24, vibAmt: 48, reverb: 0.22 });
    this._tone(290, 0.28, { type: 'sine', gain: 0.11, slideTo: 760, vibRate: 24, vibAmt: 35, delay: 0.04 });
    this.haptic(16);
  }

  yank() {
    this.unlock();
    // Stretchy rubber snap + suction-cup POP!
    this._tone(175, 0.16, { type: 'sawtooth', gain: 0.15, slideTo: 690, filterFreq: 1900 });
    this._tone(340, 0.07, { type: 'sine', gain: 0.18, slideTo: 920, delay: 0.09 });
    this._noise(0.06, { gain: 0.16, filterFreq: 2200, delay: 0.09 });
    this.haptic([18, 12, 22]);
  }

  sneeze() {
    this.unlock();
    // Comedic "ah-AH-CHOOO!!" inhale whistle + explosive blast!
    this._tone(320, 0.11, { type: 'triangle', gain: 0.14, slideTo: 680 });
    this._noise(0.28, { gain: 0.3, filterFreq: 2600, filterEnd: 520, filterType: 'bandpass', filterQ: 1.5, delay: 0.12, reverb: 0.26 });
    this._tone(420, 0.16, { type: 'sawtooth', gain: 0.12, slideTo: 145, delay: 0.13, filterFreq: 1400 });
    this.haptic([35, 18, 45]);
  }

  airhorn() {
    this.unlock();
    // Classic Stadium / MLG Triple-Stab Detuned Brass Airhorn!
    const chord = [392.0, 493.88, 587.33, 783.99];
    [0, 0.11].forEach((d, hit) => {
      const dur = hit === 0 ? 0.09 : 0.38;
      chord.forEach((f, idx) => {
        this._tone(f, dur, {
          type: 'sawtooth',
          gain: 0.072,
          slideTo: hit === 1 ? f * 0.985 : f * 1.01,
          detune: (idx - 1.5) * 9,
          delay: d,
          filterFreq: 2600,
          reverb: 0.36,
        });
      });
    });
    this.haptic([30, 20, 50]);
  }

  scratch() {
    this.unlock();
    // Authentic Turntable Vinyl Wika-Wika Scratch!
    this._noise(0.06, { gain: 0.16, filterFreq: 3200, filterEnd: 1200, filterType: 'bandpass', filterQ: 3 });
    this._tone(620, 0.065, { type: 'sawtooth', gain: 0.1, slideTo: 240, filterFreq: 2200 });
    this._tone(260, 0.06, { type: 'sawtooth', gain: 0.09, slideTo: 720, delay: 0.065, filterFreq: 2400 });
    this.haptic(8);
  }

  combo(n = 1) {
    this.unlock();
    // Musical pentatonic ascending bell/marimba combo chime!
    const pentatonic = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
    const semi = pentatonic[Math.min(pentatonic.length - 1, Math.max(0, Math.floor(n)))];
    const f = midiToHz(64 + semi);
    this._tone(f, 0.15, { type: 'triangle', gain: 0.16, slideTo: f * 1.04, reverb: 0.25 });
    this._tone(f * 2, 0.09, { type: 'sine', gain: 0.07, delay: 0.01 });
    this.haptic(10);
  }

  bossAlarm() {
    this.unlock();
    // Red-Alert Kaiju Siren + Timpani Boom!
    for (let i = 0; i < 3; i++) {
      this._playDrum('K', 0.2, this.ctx ? this.ctx.currentTime + i * 0.22 : null, 'sfx');
      this._tone(420, 0.19, { type: 'sawtooth', gain: 0.13, slideTo: 860, delay: i * 0.22, filterFreq: 2400, reverb: 0.3 });
    }
    this.haptic([40, 30, 40, 30, 60]);
  }

  tick(urgent = false) {
    this._playDrum('W', urgent ? 0.16 : 0.09, null, 'sfx');
    if (urgent) {
      this._tone(1180, 0.045, { type: 'triangle', gain: 0.1 });
    }
  }

  gong() {
    this.unlock();
    // Rich Inharmonic Orchestral Tam-Tam Gong Wash!
    const partials = [110.0, 164.8, 233.1, 311.1, 415.3, 554.4];
    partials.forEach((f, i) => {
      this._tone(f, 1.15 - i * 0.1, {
        type: i % 2 === 0 ? 'triangle' : 'sawtooth',
        gain: 0.11 - i * 0.013,
        slideTo: f * 0.965,
        filterFreq: 2200 - i * 200,
        reverb: 0.45,
      });
    });
    this._noise(0.55, { gain: 0.22, filterFreq: 1800, filterEnd: 600, filterType: 'bandpass', reverb: 0.45 });
    this.haptic([40, 20, 60]);
  }

  rubberChicken(pitch = 1) {
    this.unlock();
    const p = Math.max(0.6, Math.min(1.8, pitch));
    this._tone(410 * p, 0.14, { type: 'sawtooth', gain: 0.15, slideTo: 740 * p, filterFreq: 1650, filterType: 'bandpass', filterQ: 3 });
    this._tone(730 * p, 0.28, { type: 'sawtooth', gain: 0.14, slideTo: 270 * p, delay: 0.12, vibRate: 18, vibAmt: 28, filterFreq: 1400, filterType: 'bandpass', filterQ: 2.8 });
    this.haptic(14);
  }

  zap() {
    this.unlock();
    // Crackling Tesla Coil Electric Arc!
    this._noise(0.12, { gain: 0.22, filterFreq: 4200, filterEnd: 1200, filterType: 'bandpass', filterQ: 2.5 });
    this._tone(1150, 0.11, { type: 'sawtooth', gain: 0.14, slideTo: 210, vibRate: 48, vibAmt: 90 });
    this.haptic(16);
  }

  phoneRing() {
    this.unlock();
    // Classic Dual-Hammer Brass Rotary Telethon Ring!
    for (let i = 0; i < 4; i++) {
      this._tone(940, 0.045, { type: 'triangle', gain: 0.1, delay: i * 0.055, reverb: 0.2 });
      this._tone(1240, 0.045, { type: 'triangle', gain: 0.1, delay: i * 0.055 + 0.022, reverb: 0.2 });
    }
  }

  pieSplat() {
    this.unlock();
    // Wet whipped-cream slapstick squelch + comical plop!
    this._noise(0.18, { gain: 0.28, filterFreq: 1300, filterEnd: 320, filterType: 'bandpass', filterQ: 2.4 });
    this._tone(270, 0.14, { type: 'triangle', gain: 0.18, slideTo: 78 });
    this._tone(420, 0.08, { type: 'sine', gain: 0.11, slideTo: 180, delay: 0.05 });
    this.haptic(20);
  }

  crowdBoo() {
    this.unlock();
    // Multi-Voice Formant Theater Crowd "BOOOOO!!"
    [165, 196, 228, 255].forEach((f, idx) => {
      this._tone(f, 0.42, {
        type: 'sawtooth',
        gain: 0.065,
        slideTo: f * 0.74,
        delay: idx * 0.015,
        filterFreq: 720,
        filterType: 'bandpass',
        filterQ: 2.8,
        reverb: 0.35,
      });
    });
  }

  trumpetFanfare() {
    this.unlock();
    // Bright 3-Voice Vaudeville Brass Fanfare!
    const notes = [392.0, 523.25, 659.25, 783.99];
    notes.forEach((f, i) => {
      const dur = i === 3 ? 0.42 : 0.11;
      const d = i * 0.085;
      this._tone(f, dur, { type: 'sawtooth', gain: 0.095, filterFreq: 1300, filterEnd: 2900, detune: -6, delay: d, reverb: 0.35 });
      this._tone(f * 1.25, dur * 0.9, { type: 'sawtooth', gain: 0.045, filterFreq: 1800, detune: 6, delay: d, reverb: 0.3 });
    });
    this.haptic([16, 12, 26]);
  }

  // === 12 Brand-New Game-Matched Thematic Foley SFX ===

  cashRegister() {
    this.unlock();
    // Classic "KA-CHING!!" Telethon / Auction / Jackpot Bell!
    this._noise(0.05, { gain: 0.16, filterFreq: 3400, filterType: 'bandpass' });
    this._tone(1568, 0.28, { type: 'triangle', gain: 0.16, delay: 0.055, reverb: 0.42 });
    this._tone(2093, 0.34, { type: 'sine', gain: 0.14, delay: 0.09, reverb: 0.45 });
    this._tone(3136, 0.22, { type: 'sine', gain: 0.07, delay: 0.09 });
    this.haptic([12, 18]);
  }

  microwaveDing() {
    this.unlock();
    // Crisp metallic "DING!!" kitchen bell for Burrito Defuse!
    this._tone(1760, 0.45, { type: 'sine', gain: 0.18, reverb: 0.45 });
    this._tone(3520, 0.25, { type: 'sine', gain: 0.08, reverb: 0.4 });
    this._tone(5280, 0.12, { type: 'triangle', gain: 0.04 });
    this.haptic(14);
  }

  radioStatic() {
    this.unlock();
    // Short CRT channel-change snow crackle!
    this._noise(0.09, { gain: 0.14, filterFreq: 2800, filterType: 'bandpass', filterQ: 0.8 });
    this._tone(120, 0.06, { type: 'sawtooth', gain: 0.04 });
  }

  slideWhistle(up = true) {
    this.unlock();
    // Classic Vaudeville Slide Whistle (Hook Yank / Fall)!
    const f0 = up ? 480 : 1480;
    const f1 = up ? 1620 : 390;
    this._tone(f0, 0.26, { type: 'sine', gain: 0.16, slideTo: f1, vibRate: 12, vibAmt: 16, reverb: 0.28 });
    this._tone(f0 * 2, 0.2, { type: 'sine', gain: 0.04, slideTo: f1 * 2 });
  }

  bubbleFizz() {
    this.unlock();
    // Effervescent Lab Potion Beaker Fizz!
    this._noise(0.16, { gain: 0.14, filterFreq: 4600, filterEnd: 2400, filterType: 'highpass' });
    [0, 0.045, 0.09].forEach((d, i) => {
      const f = 360 + i * 160 + Math.random() * 90;
      this._tone(f, 0.065, { type: 'sine', gain: 0.12, slideTo: f * 1.9, delay: d });
    });
  }

  laserZap() {
    this.unlock();
    // Sci-Fi Vault Laser Pew!
    this._tone(1680, 0.14, { type: 'sawtooth', gain: 0.14, slideTo: 240, filterFreq: 3200, filterEnd: 400, reverb: 0.2 });
    this._tone(840, 0.1, { type: 'square', gain: 0.07, slideTo: 180 });
    this.haptic(14);
  }

  crowdCheer() {
    this.unlock();
    // Warm Studio Audience Applause & Cheer Swell!
    this._noise(0.65, { gain: 0.16, filterFreq: 1650, filterEnd: 2400, filterType: 'bandpass', filterQ: 0.9, reverb: 0.45 });
    [523.25, 659.25, 783.99].forEach((f, i) => {
      this._tone(f, 0.35, { type: 'triangle', gain: 0.075, slideTo: f * 1.06, delay: i * 0.04, reverb: 0.4 });
    });
  }

  fuseTick() {
    this.unlock();
    this._noise(0.05, { gain: 0.12, filterFreq: 5200, filterType: 'highpass' });
    this._playDrum('W', 0.13, null, 'sfx');
  }

  alarmSiren() {
    this.unlock();
    this._tone(640, 0.18, { type: 'sawtooth', gain: 0.13, slideTo: 980, filterFreq: 2200 });
    this._tone(980, 0.18, { type: 'sawtooth', gain: 0.13, slideTo: 620, delay: 0.18, filterFreq: 2200 });
  }

  buzzer() {
    this.unlock();
    this._tone(145, 0.22, { type: 'sawtooth', gain: 0.16, slideTo: 132, filterFreq: 1050 });
    this._tone(154, 0.22, { type: 'square', gain: 0.09, slideTo: 140, filterFreq: 950 });
    this.haptic(22);
  }

  quack() {
    this.unlock();
    // Cheeky Rubber Ducky Quack!
    this._tone(580, 0.08, { type: 'sawtooth', gain: 0.15, slideTo: 420, filterFreq: 1450, filterType: 'bandpass', filterQ: 3.5 });
    this._tone(560, 0.11, { type: 'sawtooth', gain: 0.14, slideTo: 360, delay: 0.09, filterFreq: 1350, filterType: 'bandpass', filterQ: 3.5 });
  }

  catMeow() {
    this.unlock();
    this._tone(520, 0.18, { type: 'triangle', gain: 0.15, slideTo: 740, filterFreq: 1800, filterType: 'bandpass', filterQ: 2 });
    this._tone(740, 0.18, { type: 'triangle', gain: 0.13, slideTo: 420, delay: 0.15, filterFreq: 1400, filterType: 'bandpass', filterQ: 2 });
  }

  // ===========================================================================
  // ADAPTIVE LOOKAHEAD MUSIC ENGINE (14 BESPOKE THEMES)
  // ===========================================================================

  startGameGroove(gameId, meta = null, tempoScale = 1.0, intensity = 0) {
    const theme = getThemeForGame(gameId, meta);
    this.activeTheme = theme;
    this.grooveMode = theme.id;
    this.tempoScale = Math.max(0.7, Math.min(1.85, tempoScale || 1.0));
    this.intensity = Math.max(0, Math.min(2, intensity || 0));
    this.musicActive = true;
    if (this.muted) return;
    this._scheduleGroove();
  }

  startLobbyGroove() {
    this.activeTheme = MUSIC_THEMES.lobby;
    this.grooveMode = 'lobby';
    this.tempoScale = 1.0;
    this.intensity = 0;
    this.musicActive = true;
    if (this.muted) return;
    this._scheduleGroove();
  }

  startGroove(tempoScale = 1.0, mode = 'normal') {
    const legacyMap = {
      normal: 'circus-stunt',
      party: 'party-island',
      latenight: 'latenight-talk',
      finale: 'boss-kaiju',
    };
    const resolvedId = MUSIC_THEMES[mode] ? mode : (legacyMap[mode] || 'circus-stunt');
    this.activeTheme = MUSIC_THEMES[resolvedId];
    this.grooveMode = mode;
    this.tempoScale = Math.max(0.7, Math.min(1.85, tempoScale || 1.0));
    this.intensity = mode === 'finale' ? 2 : 0;
    this.musicActive = true;
    if (this.muted) return;
    this._scheduleGroove();
  }

  startFinaleGroove() {
    this.activeTheme = MUSIC_THEMES['latenight-quiz'];
    this.grooveMode = 'finale';
    this.tempoScale = 1.24;
    this.intensity = 2;
    this.musicActive = true;
    if (this.muted) return;
    this._scheduleGroove();
  }

  setGrooveIntensity(intensity = 0) {
    this.intensity = Math.max(0, Math.min(2, intensity));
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
    this.step = 0;
    this.nextStepTime = this.ctx ? this.ctx.currentTime + 0.04 : 0;

    // 25ms lookahead tick queues exact AudioContext timestamps 110ms ahead (rock-solid timing!)
    this.grooveTimer = setInterval(() => {
      if (!this._canPlay() || !this.musicActive) return;
      const now = this.ctx.currentTime;
      if (this.nextStepTime < now - 0.15) {
        this.nextStepTime = now + 0.03;
      }
      const theme = this.activeTheme || MUSIC_THEMES.lobby;
      const intensityTempo = this.intensity >= 2 ? 1.14 : this.intensity === 1 ? 1.06 : 1.0;
      const effectiveBpm = Math.min(220, theme.bpm * this.tempoScale * intensityTempo);
      const sixteenthSec = 60 / effectiveBpm / 4;

      while (this.nextStepTime < now + 0.11) {
        const s = this.step % 32;
        const swingOffset = (s % 2 === 1 && theme.swing) ? sixteenthSec * theme.swing : 0;
        const playAt = this.nextStepTime + swingOffset;
        this._triggerMusicStep(theme, s, sixteenthSec, playAt);
        this.nextStepTime += sixteenthSec;
        this.step++;
      }
    }, 25);
  }

  _triggerMusicStep(theme, s, stepSec, at) {
    // Fever / Final-10s dynamic key-change lift!
    const transpose = this.intensity >= 2 ? 2 : this.intensity === 1 ? 1 : 0;
    const isLobby = theme.id === 'lobby';
    const levelScale = isLobby ? 0.62 : 1.0;

    // 1. Chord Comping
    const chord = theme.chords?.[s];
    if (chord) {
      this._playChord(chord, stepSec * 3.8, theme.chordInst || 'rhodes', (theme.chordGain || 0.06) * levelScale, transpose, at);
    }

    // 2. Bassline
    const bassMidi = theme.bass?.[s] || 0;
    if (bassMidi) {
      this._playBass(midiToHz(bassMidi, transpose), stepSec * 1.85, theme.bassInst || 'slap', (theme.bassGain || 0.15) * levelScale, at);
    }

    // 3. Lead Melody (subtle octave sparkle on second pass when intensity >= 1)
    const leadMidi = theme.lead?.[s] || 0;
    if (leadMidi) {
      const octLift = this.intensity >= 2 && this.step % 64 >= 32 ? 12 : 0;
      this._playLead(midiToHz(leadMidi, transpose + octLift), stepSec * 1.75, theme.leadInst || 'brass', (theme.leadGain || 0.1) * levelScale, at);
    }

    // 4. Counter-Arpeggio (always on in intense modes, or every 2nd bar in chill themes)
    const arpMidi = theme.arp?.[s] || 0;
    if (arpMidi && (this.intensity >= 1 || this.step % 64 >= 32 || theme.id === 'lab' || theme.id === 'boss-kaiju')) {
      this._playLead(midiToHz(arpMidi, transpose), stepSec * 0.95, theme.arpInst || 'marimba', (theme.leadGain || 0.1) * 0.58 * levelScale, at);
    }

    // 5. Full Synthesized Drum Groove (+ double-time hype hats during intensity === 2!)
    const drum = theme.drums?.[s];
    if (drum) {
      this._playDrum(drum, (theme.drumGain || 0.13) * levelScale, at, 'music');
    } else if (this.intensity >= 2 && s % 2 === 1) {
      this._playDrum('H', (theme.drumGain || 0.13) * 0.52 * levelScale, at, 'music');
    }
  }
}

export const soundEngine = new SoundEngine();
