import { PALETTE, COMIC_SFX_WORDS } from '../art/palette.js';
import { SCENES } from '../art/sceneBackdrops.js';
import { drawCastPuppet, drawComicSpeech } from '../art/castIllustrator.js';
import { drawProp } from '../art/propSprites.js';
import { JuiceEngine, createSpring } from './juice.js';
import { soundEngine } from '../audio/soundEngine.js';

/**
 * BONK TV!! Microgame Stage Host
 * Manages responsive hi-DPI canvas, pointer/touch/keyboard routing, hitstop loop,
 * dramatic last-1.5s speedlines, giant 2-word comic prompt pop-in, and win/fail stamp.
 */
export class StageHost {
  constructor(canvas, hudEls) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.hud = hudEls;
    this.juice = new JuiceEngine();
    this.raf = null;
    this.activeGame = null;
    this.activeMeta = null;
    this.running = false;
    this.completed = false;
    this.passed = false;
    this.elapsed = 0;
    this.durationSec = 5;
    this.lastTs = 0;
    this.lastTickSec = 99;
    this.onProgressCb = null;
    this.onCompleteCb = null;
    this.pointerDown = false;
    this.pointerPos = { x: 0, y: 0 };
    this.lastSentProgress = -1;
    this.myCastId = 'alpaca';
    this.otherCastIds = ['capybara', 'shiba', 'frog'];

    this._bindEvents();
  }

  setCastContext(myCastId, otherCastIds = []) {
    this.myCastId = myCastId || 'alpaca';
    this.otherCastIds = otherCastIds.length ? otherCastIds : ['capybara', 'shiba', 'frog'];
  }

  _resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(300, Math.round(rect.height));
    if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
    }
    this.w = w;
    this.h = h;
    this.dpr = dpr;
  }

  _bindEvents() {
    const toLocal = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * this.w,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * this.h,
      };
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.running || this.completed) return;
      e.preventDefault();
      soundEngine.unlock();
      this.canvas.setPointerCapture?.(e.pointerId);
      this.pointerDown = true;
      const pos = toLocal(e);
      this.pointerPos = pos;
      this.activeGame?.onPointerDown?.(pos.x, pos.y, e);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.running || this.completed) return;
      const pos = toLocal(e);
      const dx = pos.x - this.pointerPos.x;
      const dy = pos.y - this.pointerPos.y;
      this.pointerPos = pos;
      this.activeGame?.onPointerMove?.(pos.x, pos.y, dx, dy, this.pointerDown, e);
    });

    const up = (e) => {
      if (!this.pointerDown) return;
      this.pointerDown = false;
      if (!this.running || this.completed) return;
      const pos = toLocal(e);
      this.activeGame?.onPointerUp?.(pos.x, pos.y, e);
    };
    this.canvas.addEventListener('pointerup', up);
    this.canvas.addEventListener('pointercancel', up);

    window.addEventListener('keydown', (e) => {
      if (!this.running || this.completed) return;
      if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
        e.preventDefault();
      }
      soundEngine.unlock();
      this.activeGame?.onKeyDown?.(e.code, e);
    });

    window.addEventListener('keyup', (e) => {
      if (!this.running || this.completed) return;
      this.activeGame?.onKeyUp?.(e.code, e);
    });
  }

  start(moduleDef, { meta, durationMs = 5500, difficulty = 1, seed = 1, mode = 'vs', onProgress, onComplete }) {
    this.stop();
    this._resize();
    this.juice.reset();
    this.activeMeta = meta;
    this.durationSec = durationMs / 1000;
    this.elapsed = 0;
    this.completed = false;
    this.passed = false;
    this.lastSentProgress = -1;
    this.lastTickSec = 99;
    this.onProgressCb = onProgress;
    this.onCompleteCb = onComplete;
    this.running = true;

    const ctx = {
      w: this.w,
      h: this.h,
      durationSec: this.durationSec,
      difficulty,
      seed,
      mode,
      meta,
      palette: PALETTE,
      words: COMIC_SFX_WORDS,
      scenes: SCENES,
      juice: this.juice,
      sound: soundEngine,
      spring: createSpring,
      drawPuppet: drawCastPuppet,
      drawSpeech: drawComicSpeech,
      drawProp,
      myCastId: this.myCastId,
      otherCastIds: this.otherCastIds,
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
        this.hud?.promptBanner?.classList.remove('show');
        if (this.passed) {
          soundEngine.win();
          soundEngine.bark(this.myCastId, true);
          this.juice.mangaFlash(2, PALETTE.mint);
          this.juice.burst(this.w / 2, this.h / 2, {
            count: 28,
            shape: 'star',
            colors: [PALETTE.yellow, PALETTE.mint, PALETTE.cyan, PALETTE.magenta],
            speed: 340,
            size: 13,
          });
          this.juice.popWord('CLEAR!!', this.w / 2, this.h * 0.27, PALETTE.mint, 44);
        } else {
          soundEngine.fail();
          this.juice.punch(0, 14, 0.08, 16);
          this.juice.flash(PALETTE.magenta, 0.35);
          this.juice.popWord('BONKED!!', this.w / 2, this.h * 0.27, PALETTE.magenta, 40);
        }
        this.onCompleteCb?.(this.passed, Math.round(bonus));
      },
    };

    // Show giant WarioWare 2-word comic prompt banner at start!
    if (this.hud?.promptBanner) {
      this.hud.promptBanner.textContent = meta.prompt || 'GO!!';
      this.hud.promptBanner.classList.remove('show');
      void this.hud.promptBanner.offsetWidth;
      this.hud.promptBanner.classList.add('show');
    }
    soundEngine.bark(meta.star || this.myCastId, true);

    this.activeGame = moduleDef.create(ctx);
    this.lastTs = performance.now();
    this.raf = requestAnimationFrame((ts) => this._loop(ts));
  }

  stop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
    try { this.activeGame?.destroy?.(); } catch { /* ignore */ }
    this.activeGame = null;
  }

  _loop(ts) {
    if (!this.running) return;
    this._resize();
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    const simDt = this.juice.step(rawDt);

    if (!this.completed) {
      this.elapsed += rawDt;
      const remaining = Math.max(0, this.durationSec - this.elapsed);
      const frac = remaining / this.durationSec;

      if (this.hud?.timerFill) {
        this.hud.timerFill.style.width = `${(frac * 100).toFixed(1)}%`;
        this.hud.timerFill.classList.toggle('urgent', remaining < 1.8);
      }
      if (this.hud?.timerText) {
        this.hud.timerText.textContent = `${remaining.toFixed(1)}s`;
      }

      const secCeil = Math.ceil(remaining);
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
          soundEngine.fail();
          this.onCompleteCb?.(false, 0);
        }
      }
    }

    const g = this.g;
    g.save();
    g.scale(this.dpr, this.dpr);
    g.clearRect(0, 0, this.w, this.h);
    this.juice.applyCamera(g, this.w, this.h);

    this.activeGame?.render?.(g, this.w, this.h, this.elapsed);

    // Final-1.5s panic speedlines!
    const rem = Math.max(0, this.durationSec - this.elapsed);
    if (!this.completed && rem < 1.5) {
      SCENES.drawSpeedlines(g, this.w, this.h, 0.18 + (1.5 - rem) * 0.16, PALETTE.magenta);
    }

    g.restore();

    // Screen-space comic popups, particles & manga impact flash
    g.save();
    g.scale(this.dpr, this.dpr);
    this.juice.renderOverlay(g, this.w, this.h);
    g.restore();

    this.raf = requestAnimationFrame((t) => this._loop(t));
  }
}
