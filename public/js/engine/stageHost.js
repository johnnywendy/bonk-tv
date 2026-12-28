import { PALETTE, COMIC_SFX_WORDS } from '../art/palette.js';
import { SCENES } from '../art/sceneBackdrops.js';
import { CINE } from '../art/cinematography.js';
import { drawCastPuppet, drawComicSpeech } from '../art/castIllustrator.js';
import { drawProp } from '../art/propSprites.js';
import { JuiceEngine, createSpring } from './juice.js';
import { DifficultyScaler } from './difficultyScaler.js';
import { soundEngine } from '../audio/soundEngine.js';

const CONTROL_BADGES = {
  scrub: '👆 SCRUB',
  timing: '✋ TIMED TAP',
  pull: '👇 YANK IT',
  sequence: '🎵 TAP ORDER',
  balance: '⚖️ BALANCE',
  precision: '⏱️ EXACT STOP',
  'hold-freeze': '✋ HOLD & FREEZE',
  dodge: '↔️ SWERVE',
  drop: '🎯 AIM & DROP',
  track: '👀 TRACK & TAP',
  catch: '↔️ SLIDE CATCH',
  flick: '👆 FLICK UP',
  pump: '💨 PUMP TAP',
  'tug-mash': '👈👉 ALTERNATE',
  'color-match': '🎨 MATCH COLOR',
  spin: '💿 SPIN DECK',
  'rhythm-toss': '🍕 RHYTHM TAP',
  'feint-pose': '📸 POSE FLASH',
  'duck-jump': '⬆️⬇️ JUMP / DUCK',
  pendulum: '🏏 SWING TIMING',
  memory: '🧠 MEMORY',
  spotlight: '🔦 DRAG LIGHT',
  decision: '🛑 STOP OR GO',
  crane: '🕹️ AIM & DROP',
  swat: '👋 SWAT IT',
  'rope-pull': '🪢 PULL & LOCK',
  'card-pick': '🃏 PICK CARD',
  'lane-duck': '↕️ DODGE & DUCK',
  'beam-track': '💡 FOLLOW STAR',
  'rhythm-knock': '🚪 KNOCK BEAT',
  'trap-close': '🕳️ SHUT TRAPS',
  'aim-charge': '🎯 AIM & LAUNCH',
  'plate-spin': '🍽️ SPIN PLATES',
  'wire-balance': '🎪 TIGHTROPE',
  'potion-mix': '🧪 MIX FORMULA',
  'wire-connect': '⚡ CONNECT WIRES',
  'dial-stop': '🔬 SIZE DIAL',
  'air-bounce': '🥾 BOUNCE STEER',
  'slice-swat': '🍝 SWAT MEATBALLS',
  'tilt-shake': '🧂 SEASON EXACT',
  'gong-wait': '🥁 WAIT & GONG',
  'drum-solo': '🥁 DRUM SOLO',
  'space-pilot': '🚀 STEER LANES',
  'symbol-match': '👽 TRANSLATE',
  'hook-yank': '🪝 HOOK BAD ACT',
  'phone-pick': '📞 ANSWER PLEDGE',
  'bandaid-slap': '🩹 SLAP BANDAGE',
  'boomerang-catch': '🐟 FLING & CATCH',
  'kickline-sync': '💃 KICK ON BEAT',
  'pie-aim': '🥧 CATAPULT PIE',
  'antenna-tune': '📡 TUNE SIGNAL',
  'chicken-choir': '🐔 SQUEEZE NOTES',
  boss: '👑 MULTI-PHASE BOSS',
};

/**
 * BONK TV!! Microgame Stage Host (v3)
 * Universal Live-Scene Pre-Roll Intro (3-2-1-GO!), responsive hi-DPI canvas,
 * pointer/touch/keyboard routing, hitstop loop, last-1.5s panic speedlines,
 * and expressive Live-Scene Outro beat before studio results!
 */
export class StageHost {
  constructor(canvas, hudEls) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d', { alpha: false });
    this.hud = hudEls;
    this.juice = new JuiceEngine();
    this.raf = null;
    this.activeGame = null;
    this.activeMeta = null;
    this.running = false;
    this.phase = 'idle'; // idle | intro | playing | outro
    this.completed = false;
    this.passed = false;
    this.elapsed = 0;
    this.introElapsed = 0;
    this.introSec = 1.45;
    this.outroElapsed = 0;
    this.outroSec = 1.05;
    this.durationSec = 5;
    this.lastTs = 0;
    this.lastTickSec = 99;
    this.lastCountdownStep = 99;
    this.lastTimerText = '';
    this.speedBanner = '';
    this.overclock = 0;
    this.simSpeed = 1;
    this.mutator = null;
    this.onProgressCb = null;
    this.onCompleteCb = null;
    this.onOutroEndCb = null;
    this.outroNotified = false;
    this.pointerDown = false;
    this.pointerPos = { x: 0, y: 0 };
    this._preRollPointer = { down: false, x: 0, y: 0, pointerType: 'touch' };
    this.lastSentProgress = -1;
    this.myCastId = 'alpaca';
    this.otherCastIds = ['capybara', 'shiba', 'frog'];
    this._needsResize = true;

    window.addEventListener('resize', () => { this._needsResize = true; });
    if (typeof ResizeObserver !== 'undefined') {
      try {
        new ResizeObserver(() => { this._needsResize = true; }).observe(this.canvas);
      } catch { /* ignore */ }
    }
    this._bindEvents();
  }

  _getMutatorCamera(t = this.elapsed) {
    if (this.mutator?.id !== 'drunk_cam' || this.phase !== 'playing' || this.completed) {
      return null;
    }
    return {
      rot: Math.sin(t * 2.15) * 0.09,
      scale: 1 + Math.sin(t * 1.7) * 0.045,
      tx: Math.sin(t * 1.45) * 10,
      ty: Math.cos(t * 1.95) * 8,
    };
  }

  _vibrate(pattern = 10) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch { /* ignore */ }
  }

  setCastContext(myCastId, otherCastIds = []) {
    this.myCastId = myCastId || 'alpaca';
    this.otherCastIds = otherCastIds.length ? otherCastIds : ['capybara', 'shiba', 'frog'];
  }

  _resize(force = false) {
    if (!force && !this._needsResize && this.w > 0 && this.h > 0) return;
    this._needsResize = false;
    const rect = this.canvas.getBoundingClientRect();
    const rawDpr = window.devicePixelRatio || 1;
    const dpr = rect.width <= 820 ? Math.min(1.75, rawDpr) : Math.min(2, rawDpr);
    const w = Math.max(300, Math.round(rect.width));
    const h = Math.max(260, Math.round(rect.height));
    const tw = Math.round(w * dpr);
    const th = Math.round(h * dpr);
    if (this.canvas.width !== tw || this.canvas.height !== th) {
      this.canvas.width = tw;
      this.canvas.height = th;
    }
    this.w = w;
    this.h = h;
    this.dpr = dpr;
  }

  _inputsUnlocked() {
    return this.running && this.phase === 'playing' && !this.completed;
  }

  _bindEvents() {
    const toLocal = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      let x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * this.w;
      let y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * this.h;
      const cam = this._getMutatorCamera(this.elapsed);
      if (cam) {
        const cx = this.w * 0.5;
        const cy = this.h * 0.5;
        const dx = x - (cx + cam.tx);
        const dy = y - (cy + cam.ty);
        const cos = Math.cos(-cam.rot);
        const sin = Math.sin(-cam.rot);
        x = (dx * cos - dy * sin) / cam.scale + cx;
        y = (dx * sin + dy * cos) / cam.scale + cy;
      }
      return { x, y };
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      const pos = toLocal(e);
      if (this.running && this.phase === 'intro') {
        e.preventDefault();
        soundEngine.unlock();
        this.canvas.setPointerCapture?.(e.pointerId);
        this._preRollPointer = { down: true, x: pos.x, y: pos.y, pointerType: e.pointerType || 'touch' };
        return;
      }
      if (!this._inputsUnlocked()) return;
      e.preventDefault();
      soundEngine.unlock();
      this.canvas.setPointerCapture?.(e.pointerId);
      this.pointerDown = true;
      this.pointerPos = pos;
      this.activeGame?.onPointerDown?.(pos.x, pos.y, e);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const pos = toLocal(e);
      if (this.running && this.phase === 'intro' && this._preRollPointer.down) {
        this._preRollPointer.x = pos.x;
        this._preRollPointer.y = pos.y;
        return;
      }
      if (!this._inputsUnlocked()) return;
      const dx = pos.x - this.pointerPos.x;
      const dy = pos.y - this.pointerPos.y;
      this.pointerPos = pos;
      this.activeGame?.onPointerMove?.(pos.x, pos.y, dx, dy, this.pointerDown, e);
    });

    const up = (e) => {
      this._preRollPointer.down = false;
      if (!this.pointerDown) return;
      this.pointerDown = false;
      if (!this._inputsUnlocked()) return;
      const pos = toLocal(e);
      this.activeGame?.onPointerUp?.(pos.x, pos.y, e);
    };
    this.canvas.addEventListener('pointerup', up);
    this.canvas.addEventListener('pointercancel', up);

    window.addEventListener('keydown', (e) => {
      if (!this._inputsUnlocked()) return;
      if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
        e.preventDefault();
      }
      soundEngine.unlock();
      this.activeGame?.onKeyDown?.(e.code, e);
    });

    window.addEventListener('keyup', (e) => {
      if (!this._inputsUnlocked()) return;
      this.activeGame?.onKeyUp?.(e.code, e);
    });
  }

  start(
    moduleDef,
    {
      meta,
      durationMs = 5500,
      gameDurationMs = null,
      simSpeed = 1,
      overclock = 0,
      mutator = null,
      introMs = null,
      outroMs = 1050,
      difficulty = 1,
      seed = 1,
      mode = 'vs',
      speedBanner = '',
      onProgress,
      onComplete,
      onOutroEnd,
    }
  ) {
    this.stop();
    this._resize(true);
    this.juice.reset();
    this.activeMeta = meta;
    const clampedDiff = DifficultyScaler.clampLvl(difficulty);
    this.difficulty = clampedDiff;
    this.overclock = Math.max(0, Math.min(6, Math.round(Number(overclock) || 0)));
    this.mutator = mutator || null;
    this.simSpeed = Math.max(0.8, Math.min(1.65, Number(simSpeed) || 1));
    // Game-seconds remain fair for wait/memory games while simSpeed scales wall-clock & simDt together!
    this.durationSec = (gameDurationMs || Math.round(durationMs * this.simSpeed)) / 1000;
    const tierInfo = DifficultyScaler.getTier(clampedDiff);
    const defaultIntro = meta?.isBoss ? Math.max(1150, 1780 - (clampedDiff - 1) * 55) : tierInfo.introMs;
    this.introSec = Math.max(0, (introMs ?? defaultIntro) / 1000);
    this.outroSec = Math.max(0.6, outroMs / 1000);
    this.elapsed = 0;
    this.introElapsed = 0;
    this.outroElapsed = 0;
    this.completed = false;
    this.passed = false;
    this.outroNotified = false;
    this.lastSentProgress = -1;
    this.lastTickSec = 99;
    this.lastCountdownStep = 99;
    this.lastTimerText = '';
    this.speedBanner = speedBanner || '';
    this.onProgressCb = onProgress;
    this.onCompleteCb = onComplete;
    this.onOutroEndCb = onOutroEnd;
    this.running = true;
    this.phase = this.introSec > 0 ? 'intro' : 'playing';
    this.pointerPos = { x: this.w * 0.5, y: this.h * 0.5 };

    const hideClockInit = this.mutator?.id === 'hidden_clock';
    if (this.hud?.timerFill) {
      this.hud.timerFill.style.width = hideClockInit ? '48%' : '100%';
      this.hud.timerFill.classList.toggle('urgent', hideClockInit);
    }
    if (this.hud?.timerText) {
      const initTxt = hideClockInit ? '???' : `${(this.durationSec / this.simSpeed).toFixed(1)}s`;
      this.lastTimerText = initTxt;
      this.hud.timerText.textContent = initTxt;
    }
    this.hud?.promptBanner?.classList.remove('show');

    const self = this;
    const ctx = {
      w: this.w,
      h: this.h,
      durationSec: this.durationSec,
      difficulty: clampedDiff,
      mutator: this.mutator,
      ds: DifficultyScaler,
      seed,
      mode,
      meta,
      palette: PALETTE,
      words: COMIC_SFX_WORDS,
      scenes: SCENES,
      cine: CINE,
      juice: this.juice,
      sound: soundEngine,
      spring: createSpring,
      drawPuppet: drawCastPuppet,
      drawSpeech: drawComicSpeech,
      drawProp,
      myCastId: this.myCastId,
      otherCastIds: this.otherCastIds,
      get isPreRoll() {
        return self.phase === 'intro';
      },
      touchYOffset: (e, px = 44) => (e && e.pointerType === 'touch' ? -px : 0),
      progress: (pct) => {
        const clamped = Math.max(0, Math.min(100, Math.round(pct)));
        if (Math.abs(clamped - this.lastSentProgress) >= 5 || clamped === 100) {
          this.lastSentProgress = clamped;
          this.onProgressCb?.(clamped);
        }
      },
      complete: (won, bonus = 0) => {
        if (this.completed) return;
        this.completed = true;
        this.passed = Boolean(won);
        this.phase = 'outro';
        this.outroElapsed = 0;
        this.pointerDown = false;
        this._preRollPointer.down = false;
        this.hud?.promptBanner?.classList.remove('show');
        if (this.passed) {
          soundEngine.win(soundEngine.activeTheme?.id);
          soundEngine.bark(meta.star || this.myCastId, true);
          this._vibrate([14, 24, 18]);
          this.juice.mangaFlash(2, PALETTE.mint);
          this.juice.burst(this.w / 2, this.h / 2, {
            count: 34,
            shape: 'confetti',
            colors: [PALETTE.yellow, PALETTE.mint, PALETTE.cyan, PALETTE.magenta],
            speed: 380,
            size: 13,
          });
          this.juice.burst(this.w / 2, this.h / 2, {
            count: 16,
            shape: 'star',
            colors: [PALETTE.yellow, PALETTE.cream],
            speed: 310,
            size: 14,
          });
        } else {
          soundEngine.fail();
          soundEngine.bonk();
          this._vibrate([26, 20, 26]);
          this.juice.punch(0, 14, 0.09, 18);
          this.juice.flash(PALETTE.magenta, 0.38);
        }
        this.onCompleteCb?.(this.passed, Math.round(bonus));
      },
    };

    this._preRollPointer.down = false;
    this.activeGame = moduleDef.create(ctx);
    this.lastTs = performance.now();
    this.raf = requestAnimationFrame((ts) => this._loop(ts));
  }

  forceOutro() {
    if (!this.running || this.phase === 'outro') return;
    if (!this.completed) {
      this.activeGame?.onTimeout?.();
      if (!this.completed) {
        this.completed = true;
        this.passed = false;
        this.phase = 'outro';
        this.outroElapsed = 0;
        soundEngine.fail();
      }
    }
  }

  stop() {
    this.running = false;
    this.phase = 'idle';
    this.pointerDown = false;
    this._preRollPointer.down = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
    try { this.activeGame?.destroy?.(); } catch { /* ignore */ }
    this.activeGame = null;
  }

  _beginPlayPhase() {
    this.phase = 'playing';
    soundEngine.countdownTick(0);
    if (this.hud?.promptBanner) {
      this.hud.promptBanner.textContent = this.activeMeta?.prompt || 'GO!!';
      this.hud.promptBanner.classList.remove('show');
      void this.hud.promptBanner.offsetWidth;
      this.hud.promptBanner.classList.add('show');
    }
    this.juice.punch(0, -6, 0.05, 6);
    // Handoff finger already held down during 3-2-1 pre-roll!
    if (this._preRollPointer.down && !this.completed) {
      this.pointerDown = true;
      this.pointerPos = { x: this._preRollPointer.x, y: this._preRollPointer.y };
      const syntheticEvt = { pointerType: this._preRollPointer.pointerType || 'touch', synthetic: true };
      this._preRollPointer.down = false;
      this.activeGame?.onPointerDown?.(this.pointerPos.x, this.pointerPos.y, syntheticEvt);
    }
  }

  _loop(ts) {
    if (!this.running) return;
    this._resize();
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    const scaledDt = this.phase === 'playing' && !this.completed ? rawDt * this.simSpeed : rawDt;
    const simDt = this.juice.step(scaledDt);
    const hideClock = this.mutator?.id === 'hidden_clock';

    if (this.phase === 'intro') {
      this.introElapsed += rawDt;
      const frac = Math.min(1, this.introElapsed / Math.max(0.01, this.introSec));
      // 3 -> 2 -> 1 synced ticks across pre-roll window!
      const step = frac < 0.34 ? 3 : frac < 0.67 ? 2 : 1;
      if (step < this.lastCountdownStep) {
        this.lastCountdownStep = step;
        soundEngine.countdownTick(step);
        if (step === 3 && this.activeMeta?.star) {
          soundEngine.bark(this.activeMeta.star, true);
        }
      }
      if (this.hud?.timerFill) {
        this.hud.timerFill.style.width = '100%';
        this.hud.timerFill.classList.remove('urgent');
      }
      if (this.hud?.timerText) {
        const wallDur = this.durationSec / this.simSpeed;
        const txt = hideClock ? '???' : `${wallDur.toFixed(1)}s`;
        if (txt !== this.lastTimerText) { this.lastTimerText = txt; this.hud.timerText.textContent = txt; }
      }
      if (this.introElapsed >= this.introSec) {
        this._beginPlayPhase();
      }
    } else if (this.phase === 'playing' && !this.completed) {
      this.elapsed += scaledDt;
      const remainingGame = Math.max(0, this.durationSec - this.elapsed);
      const remainingWall = remainingGame / this.simSpeed;
      const frac = remainingGame / this.durationSec;

      if (this.hud?.timerFill) {
        if (hideClock) {
          const glitchPct = 42 + Math.sin(this.elapsed * 9) * 18;
          this.hud.timerFill.style.width = `${glitchPct.toFixed(1)}%`;
          this.hud.timerFill.classList.add('urgent');
        } else {
          this.hud.timerFill.style.width = `${(frac * 100).toFixed(1)}%`;
          this.hud.timerFill.classList.toggle('urgent', remainingWall < 1.6);
        }
      }
      if (this.hud?.timerText) {
        const txt = hideClock ? '???' : `${remainingWall.toFixed(1)}s`;
        if (txt !== this.lastTimerText) { this.lastTimerText = txt; this.hud.timerText.textContent = txt; }
      }

      const secCeil = Math.ceil(remainingWall);
      if (secCeil <= 3 && secCeil < this.lastTickSec && secCeil > 0) {
        this.lastTickSec = secCeil;
        soundEngine.tick(secCeil <= 1);
      }

      if (simDt > 0) {
        this.activeGame?.update?.(simDt, this.elapsed, this.w, this.h);
      }

      if (this.elapsed >= this.durationSec) {
        this.activeGame?.onTimeout?.();
        if (!this.completed) {
          this.completed = true;
          this.passed = false;
          this.phase = 'outro';
          this.outroElapsed = 0;
          soundEngine.fail();
          soundEngine.bonk();
          this.juice.punch(0, 14, 0.09, 18);
          this.juice.flash(PALETTE.magenta, 0.38);
          this.onCompleteCb?.(false, 0);
        }
      }
    } else if (this.phase === 'outro') {
      this.outroElapsed += rawDt;
      if (this.outroElapsed >= this.outroSec && !this.outroNotified) {
        this.outroNotified = true;
        this.onOutroEndCb?.(this.passed);
      }
    }

    const g = this.g;
    g.save();
    g.scale(this.dpr, this.dpr);
    g.fillStyle = '#120C21';
    g.fillRect(0, 0, this.w, this.h);

    // Smooth camera zoom-in during pre-roll (1.08x -> 1.0x)
    if (this.phase === 'intro') {
      const p = Math.min(1, this.introElapsed / Math.max(0.01, this.introSec));
      const ease = 1 - Math.pow(1 - p, 3);
      const zoom = 1.08 - ease * 0.08;
      g.translate(this.w / 2, this.h / 2);
      g.scale(zoom, zoom);
      g.translate(-this.w / 2, -this.h / 2);
    }

    // DRUNK CAMERAMAN mutator live camera lens sway (paired with exact inverse touch transform!)
    const mutCam = this._getMutatorCamera(this.elapsed);
    if (mutCam) {
      g.translate(this.w * 0.5 + mutCam.tx, this.h * 0.5 + mutCam.ty);
      g.rotate(mutCam.rot);
      g.scale(mutCam.scale, mutCam.scale);
      g.translate(-this.w * 0.5, -this.h * 0.5);
    }

    this.juice.applyCamera(g, this.w, this.h);

    const renderTime = this.phase === 'intro' ? this.introElapsed : this.elapsed + this.outroElapsed;
    this.activeGame?.render?.(g, this.w, this.h, renderTime);

    // STUDIO BLACKOUT mutator: sweeping + touch-tracked spotlight cone!
    // Stages that already draw their own full-screen dark spotlight (ghost-flashlight, spotlight-follow)
    // get a dramatic power-flicker surge instead of a misaligned second darkness mask.
    if (this.mutator?.id === 'blackout' && this.phase === 'playing' && !this.completed) {
      const hasBuiltInSpotlight =
        this.activeMeta?.id === 'ghost-flashlight' || this.activeMeta?.id === 'spotlight-follow';
      if (hasBuiltInSpotlight) {
        const flicker = Math.sin(this.elapsed * 22) > 0.72 ? 0.42 : 0.08;
        g.save();
        g.fillStyle = `rgba(10, 6, 22, ${flicker})`;
        g.fillRect(-40, -40, this.w + 80, this.h + 80);
        g.restore();
      } else {
        const sweepX = this.w * (0.5 + Math.sin(this.elapsed * 1.9) * 0.24);
        const sweepY = this.h * (0.54 + Math.cos(this.elapsed * 1.5) * 0.16);
        const lx = this.pointerDown ? this.pointerPos.x : sweepX;
        const ly = this.pointerDown ? this.pointerPos.y : sweepY;
        const spotR = Math.max(125, Math.min(this.w, this.h) * 0.36);
        g.save();
        const grad = g.createRadialGradient(lx, ly, spotR * 0.42, lx, ly, spotR * 1.35);
        grad.addColorStop(0, 'rgba(10, 6, 22, 0)');
        grad.addColorStop(0.65, 'rgba(10, 6, 22, 0.34)');
        grad.addColorStop(1, 'rgba(10, 6, 22, 0.78)');
        g.fillStyle = grad;
        g.fillRect(-40, -40, this.w + 80, this.h + 80);
        g.strokeStyle = 'rgba(255, 224, 51, 0.65)';
        g.lineWidth = 3.5;
        g.setLineDash([10, 8]);
        g.beginPath();
        g.arc(lx, ly, spotR * 0.62, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        g.restore();
      }
    }

    // LVL 9-10 Kaizo / Overclock / Sudden Death Electric Studio Frame Aura!
    if ((this.difficulty >= 9 || this.overclock > 0 || this.mutator?.id === 'sudden_death' || this.mutator?.id === 'turbo') && this.phase === 'playing' && !this.completed) {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 14);
      const auraCol = this.mutator?.id === 'sudden_death'
        ? '#FF2E2E'
        : this.overclock > 0 || this.mutator?.id === 'turbo'
          ? PALETTE.cyan
          : this.difficulty === 10 ? PALETTE.yellow : PALETTE.magenta;
      g.save();
      g.strokeStyle = auraCol;
      g.lineWidth = 6 + pulse * 4;
      g.globalAlpha = 0.48 + pulse * 0.28;
      g.strokeRect(3, 3, this.w - 6, this.h - 6);
      SCENES.drawSpeedlines(g, this.w, this.h, 0.10 + pulse * 0.08, auraCol);
      g.restore();
    }

    // Final-1.5s panic speedlines during active play!
    const remWall = Math.max(0, (this.durationSec - this.elapsed) / this.simSpeed);
    if (this.phase === 'playing' && !this.completed && remWall < 1.5) {
      SCENES.drawSpeedlines(g, this.w, this.h, 0.18 + (1.5 - remWall) * 0.16, PALETTE.magenta);
    }

    g.restore();

    // Screen-space pre-roll / outro overlays + comic juice FX
    g.save();
    g.scale(this.dpr, this.dpr);
    if (this.phase === 'intro') {
      this._renderPreRollOverlay(g, this.w, this.h);
    } else if (this.phase === 'outro') {
      this._renderOutroOverlay(g, this.w, this.h);
    }
    this.juice.renderOverlay(g, this.w, this.h);
    g.restore();

    this.raf = requestAnimationFrame((t) => this._loop(t));
  }

  _renderPreRollOverlay(g, w, h) {
    const p = Math.min(1, this.introElapsed / Math.max(0.01, this.introSec));
    const meta = this.activeMeta || {};
    const step = p < 0.34 ? 3 : p < 0.67 ? 2 : 1;
    const localP = step === 3 ? p / 0.34 : step === 2 ? (p - 0.34) / 0.33 : (p - 0.67) / 0.33;
    const isBlind = this.mutator?.id === 'blind_intro';

    // Subtle broadcast scrim + clean top header band so game pills never clash with pre-roll title
    g.save();
    g.fillStyle = isBlind ? 'rgba(18, 12, 34, 0.14)' : 'rgba(18, 12, 34, 0.28)';
    g.fillRect(0, 0, w, h);
    const topBand = g.createLinearGradient(0, 0, 0, isBlind ? 84 : 122);
    topBand.addColorStop(0, 'rgba(18, 12, 34, 0.86)');
    topBand.addColorStop(0.78, 'rgba(18, 12, 34, 0.62)');
    topBand.addColorStop(1, 'rgba(18, 12, 34, 0)');
    g.fillStyle = topBand;
    g.fillRect(0, 0, w, isBlind ? 84 : 122);

    // Priority banner: Active Mutator or Speed-Up / Overclock / Boss ribbon!
    const topRibbon = this.mutator?.banner || this.speedBanner;
    if (topRibbon) {
      const ribbonBg = this.mutator?.color === 'cyan'
        ? PALETTE.cyan
        : this.mutator?.color === 'yellow' || this.mutator?.color === 'gold'
          ? PALETTE.yellow
          : PALETTE.magenta;
      const ribbonTxt = ribbonBg === PALETTE.magenta ? PALETTE.cream : PALETTE.ink;
      SCENES.drawComicPill(g, topRibbon, w * 0.5, 24, ribbonBg, ribbonTxt, Math.min(13.5, w * 0.034), -0.015);
    }

    if (isBlind) {
      SCENES.drawComicPill(g, '🙈 READ THE LIVE STUDIO!!', w * 0.5, 60, PALETTE.yellow, PALETTE.ink, Math.min(15, w * 0.038), 0.01);
    } else {
      // Stage Title + Control Icon Badge floating cleanly near top
      const titleY = topRibbon ? 60 : 36;
      SCENES.drawComicPill(
        g,
        `${meta.title || 'BONK TV!!'}`,
        w * 0.5,
        titleY,
        meta.isBoss ? PALETTE.magenta : PALETTE.yellow,
        meta.isBoss ? PALETTE.cream : PALETTE.ink,
        Math.min(18, w * 0.044),
        -0.015
      );

      const ctrlLabel = CONTROL_BADGES[meta.control] || '👆 PLAY';
      SCENES.drawComicPill(
        g,
        `${ctrlLabel}  •  ${meta.prompt || 'GO!!'}`,
        w * 0.5,
        titleY + 38,
        PALETTE.cyan,
        PALETTE.ink,
        Math.min(13, w * 0.033),
        0.012
      );

      // Peeking star puppet waving from bottom-left corner
      const peekX = Math.max(54, w * 0.12);
      const peekY = h - 46 + Math.sin(this.introElapsed * 14) * 5;
      drawCastPuppet(g, meta.star || this.myCastId, meta.isBoss ? 'shocked' : 'hyped', peekX, peekY, Math.min(100, w * 0.21), {
        sticker: true,
        armWave: this.introElapsed * 14,
        rot: -0.08,
      });
    }

    // Kinetic 3 -> 2 -> 1 center stamp!
    const popScale = localP < 0.25 ? 2.0 - (localP / 0.25) * 0.85 : 1.15 - (localP - 0.25) * 0.15;
    const stepColors = { 3: PALETTE.cyan, 2: PALETTE.yellow, 1: PALETTE.tangerine };
    g.save();
    g.translate(w * 0.5, h * 0.54);
    g.scale(popScale, popScale);
    g.rotate(step % 2 === 0 ? 0.08 : -0.08);
    SCENES.drawCelText(g, String(step), 0, 0, Math.min(110, Math.min(w, h) * 0.28), stepColors[step] || PALETTE.yellow);
    g.restore();

    // Auto-fitted full subtitle pill at bottom (hidden during Blind Pre-Roll!)
    if (!isBlind && meta.subtitle) {
      SCENES.drawComicPill(
        g,
        meta.subtitle,
        w * 0.5,
        h - 24,
        PALETTE.plum950,
        PALETTE.cream,
        Math.min(12.5, w * 0.03),
        0
      );
    }
    g.restore();
  }

  _renderOutroOverlay(g, w, h) {
    const p = Math.min(1, this.outroElapsed / Math.max(0.01, this.outroSec));
    const pop = p < 0.18 ? 0.45 + (p / 0.18) * 0.72 : 1.17 - Math.min(0.17, (p - 0.18) * 0.35);
    const starId = this.activeMeta?.star || this.myCastId;

    g.save();
    if (this.passed) {
      // Golden starburst glow behind celebration!
      SCENES.drawSpeedlines(g, w, h, 0.28, PALETTE.mint);
      const bounceY = Math.abs(Math.sin(this.outroElapsed * 12)) * 22;
      drawCastPuppet(g, starId, 'hyped', w * 0.5, h * 0.64 - bounceY, Math.min(156, Math.min(w, h) * 0.38), {
        sticker: true,
        armWave: this.outroElapsed * 16,
      });

      g.save();
      g.translate(w * 0.5, h * 0.27);
      g.scale(pop, pop);
      g.rotate(-0.05);
      SCENES.drawCelText(g, 'CLEAR!!', 0, 0, Math.min(62, w * 0.13), PALETTE.mint);
      SCENES.drawCelText(g, '最高!!', 0, 44, Math.min(28, w * 0.06), PALETTE.yellow);
      g.restore();
    } else {
      // Slapstick dizzy wobble + BONKED!! stamp
      SCENES.drawSpeedlines(g, w, h, 0.25, PALETTE.magenta);
      const wobble = Math.sin(this.outroElapsed * 24) * 0.18;
      const cx = w * 0.5;
      const cy = h * 0.64;
      drawCastPuppet(g, starId, 'shocked', cx, cy, Math.min(150, Math.min(w, h) * 0.36), {
        sticker: true,
        rot: wobble,
      });

      // Spinning dizzy stars orbiting head
      for (let i = 0; i < 3; i++) {
        const a = this.outroElapsed * 6 + (i * Math.PI * 2) / 3;
        const sx = cx + Math.cos(a) * 58;
        const sy = cy - 64 + Math.sin(a) * 16;
        SCENES.drawCelText(g, '★', sx, sy, 22, PALETTE.yellow);
      }

      g.save();
      g.translate(w * 0.5, h * 0.27);
      g.scale(pop, pop);
      g.rotate(0.05);
      SCENES.drawCelText(g, 'BONKED!!', 0, 0, Math.min(58, w * 0.12), PALETTE.magenta);
      SCENES.drawCelText(g, 'ドーン!', 0, 44, Math.min(28, w * 0.06), PALETTE.tangerine);
      g.restore();
    }
    g.restore();
  }
}
