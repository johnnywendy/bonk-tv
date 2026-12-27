import { PALETTE } from '../art/palette.js';
import { SCENES } from '../art/sceneBackdrops.js';
import { drawCastPuppet } from '../art/castIllustrator.js';
import { JuiceEngine } from '../engine/juice.js';
import { soundEngine } from '../audio/soundEngine.js';
import {
  renderBonkPartyCanvas,
  getBonkPartyControlConfig,
  getStageBox,
} from './bonkPartyRenderers.js';
import { renderLateNightBackdrop, updateLateNightUI } from './lateNightRenderers.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}

const INTERP_SCALARS = [
  'spinAngle', 'ropeAngle', 'sinkProgress', 'slamProgress', 'flipProgress',
  'snoreSize', 'coneAngle', 'needle', 'radius', 'sneezeMeter', 'camX', 'camY',
  'scrollY', 'scrollX', 'laserSpeed', 'bossHp', 'bossMaxHp',
];

const INTERP_ENTITY_FIELDS = [
  'x', 'y', 'z', 'hopZ', 'hopY', 'fallT', 'fallSpin', 'squash',
  'progress', 'ballR', 'size', 'charge', 'coneWobble', 'tier', 'visualLane',
  'armT', 'scale', 'r', 't', 'rot', 'vy', 'vx', 'bob',
];

function lerpArrayById(prevArr, currArr, alpha, maxJump = 0.34) {
  if (!Array.isArray(currArr) || !Array.isArray(prevArr) || prevArr.length === 0) return currArr;
  const prevMap = new Map();
  for (let i = 0; i < prevArr.length; i++) {
    const item = prevArr[i];
    const key = item && (item.id !== undefined ? item.id : i);
    prevMap.set(key, item);
  }
  return currArr.map((cur, idx) => {
    if (!cur || typeof cur !== 'object') return cur;
    const key = cur.id !== undefined ? cur.id : idx;
    const prev = prevMap.get(key);
    if (!prev) return cur;

    // Teleport / respawn guard (skip smoothing if entity jumped far across the arena)
    if (typeof cur.x === 'number' && typeof prev.x === 'number' && Math.abs(cur.x - prev.x) > maxJump) {
      return cur;
    }
    if (typeof cur.y === 'number' && typeof prev.y === 'number' && Math.abs(cur.y - prev.y) > maxJump) {
      return cur;
    }

    const out = { ...cur };
    for (let f = 0; f < INTERP_ENTITY_FIELDS.length; f++) {
      const k = INTERP_ENTITY_FIELDS[f];
      if (typeof cur[k] === 'number' && typeof prev[k] === 'number') {
        out[k] = lerp(prev[k], cur[k], alpha);
      }
    }
    if (typeof cur.ang === 'number' && typeof prev.ang === 'number') {
      out.ang = lerpAngle(prev.ang, cur.ang, alpha);
    }
    return out;
  });
}

function buildInterpolatedSnap(prevSnap, currSnap, alpha) {
  if (!currSnap) return null;
  if (!prevSnap || prevSnap.kind !== currSnap.kind || alpha >= 0.999) return currSnap;
  // Snap immediately on round resets or major phase switches
  if (
    prevSnap.roundNum !== currSnap.roundNum ||
    prevSnap.shotNum !== currSnap.shotNum ||
    (prevSnap.subPhase !== currSnap.subPhase && (currSnap.subPhase === 'freeze' || currSnap.subPhase === 'gallery'))
  ) {
    return currSnap;
  }

  const out = { ...currSnap };
  for (let i = 0; i < INTERP_SCALARS.length; i++) {
    const k = INTERP_SCALARS[i];
    if (typeof currSnap[k] === 'number' && typeof prevSnap[k] === 'number') {
      if (k === 'spinAngle' || k === 'ropeAngle' || k === 'coneAngle') {
        out[k] = lerpAngle(prevSnap[k], currSnap[k], alpha);
      } else if (Math.abs(currSnap[k] - prevSnap[k]) < 0.65) {
        out[k] = lerp(prevSnap[k], currSnap[k], alpha);
      }
    }
  }

  if (Array.isArray(currSnap.players)) out.players = lerpArrayById(prevSnap.players, currSnap.players, alpha, 0.34);
  if (Array.isArray(currSnap.shells)) out.shells = lerpArrayById(prevSnap.shells, currSnap.shells, alpha, 0.45);
  if (Array.isArray(currSnap.balls)) out.balls = lerpArrayById(prevSnap.balls, currSnap.balls, alpha, 0.45);
  if (Array.isArray(currSnap.pigeons)) out.pigeons = lerpArrayById(prevSnap.pigeons, currSnap.pigeons, alpha, 0.45);
  if (Array.isArray(currSnap.items)) out.items = lerpArrayById(prevSnap.items, currSnap.items, alpha, 0.45);
  if (Array.isArray(currSnap.scoops)) out.scoops = lerpArrayById(prevSnap.scoops, currSnap.scoops, alpha, 0.45);
  if (Array.isArray(currSnap.splats)) out.splats = lerpArrayById(prevSnap.splats, currSnap.splats, alpha, 0.45);
  if (Array.isArray(currSnap.monitors)) out.monitors = lerpArrayById(prevSnap.monitors, currSnap.monitors, alpha, 0.45);
  if (Array.isArray(currSnap.balloons)) out.balloons = lerpArrayById(prevSnap.balloons, currSnap.balloons, alpha, 0.55);
  if (Array.isArray(currSnap.runners)) out.runners = lerpArrayById(prevSnap.runners, currSnap.runners, alpha, 0.45);
  if (Array.isArray(currSnap.impacts)) out.impacts = lerpArrayById(prevSnap.impacts, currSnap.impacts, alpha, 0.5);
  if (Array.isArray(currSnap.grabs)) out.grabs = lerpArrayById(prevSnap.grabs, currSnap.grabs, alpha, 0.5);
  if (Array.isArray(currSnap.chickens)) out.chickens = lerpArrayById(prevSnap.chickens, currSnap.chickens, alpha, 0.55);

  return out;
}

/**
 * BONK TV!! v4.2 — Silky 60/120 FPS Phone-Native Client Orchestrator
 * Drives ALL 35 Medium Party Games (25 SUPER BONK PARTY!! + 10 LATE NIGHT BONK!!).
 * Features:
 *   - 60/120Hz client-side snapshot interpolation over 30Hz authoritative server ticks
 *   - Aspect-ratio-safe square stage projection (zero hitbox/visual drift on portrait phones!)
 *   - First-class phone-native gestures: slingshot pull-back, full-screen hold, tap-to-leap,
 *     rail slide + flick-up, swipe-dir, lane-swipe, tap-columns, direct scratch, & haptics!
 */
export class PartyHost {
  constructor(canvas, els, sendActionFn, skipIntroFn) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d', { alpha: false });
    this.els = els; // { timerFill, timerText, controlsLayer, lateNightLayer, skipIntroBtn }
    this.sendAction = sendActionFn;
    this.skipIntroFn = skipIntroFn;
    this.juice = new JuiceEngine();

    this.active = false;
    this.raf = null;
    this.phase = 'idle'; // intro | play | outro
    this.meta = null;
    this.snap = null;
    this.prevSnap = null;
    this.snapReceivedAt = 0;
    this.snapIntervalMs = 36;
    this.room = null;
    this.myPlayerId = null;
    this.isTvHost = false;
    this.isHost = false;

    this.introMs = 3600;
    this.introElapsed = 0;
    this.lastCdStep = 99;
    this.durationMs = 35000;
    this.remainingSec = 35;

    this.outroElapsed = 0;
    this.outroData = null;

    this.lastTs = 0;
    this.w = 640;
    this.h = 420;
    this.dpr = 1;

    // Input & local 60fps feedback state
    this.keys = new Set();
    this.pointer = {
      down: false,
      pid: null,
      downAt: 0,
      startScreenX: 0,
      startScreenY: 0,
      screenX: 0,
      screenY: 0,
      startX: 0.5,
      startY: 0.5,
      x: 0.5,
      y: 0.5,
      swiped: false,
      holdDown: false,
      slingshotActive: false,
      slingshotPower: 0,
      slingshotDx: 0,
      slingshotDy: 0,
    };
    this.touchFx = []; // { kind: 'ring'|'trail'|'burst', x, y, x2, y2, color, t, maxT }
    this.lastSentAt = 0;
    this.lastSentDx = 0;
    this.lastSentDy = 0;
    this.lastRailX = -1;
    this.ctrlKey = '';
    this.lateNightUiState = { lastKey: '' };
    this.faceDrag = { activePin: -1 };
    this._needsResize = true;

    window.addEventListener('resize', () => { this._needsResize = true; });
    if (typeof ResizeObserver !== 'undefined') {
      try {
        new ResizeObserver(() => { this._needsResize = true; }).observe(this.canvas);
      } catch { /* ignore */ }
    }
    this._bindInputs();
  }

  _vibrate(pattern = 10) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch { /* ignore */ }
  }

  _addTouchRing(px, py, color = PALETTE.cyan) {
    this.touchFx.push({ kind: 'ring', x: px, y: py, color, t: 0, maxT: 0.28 });
    if (this.touchFx.length > 24) this.touchFx.shift();
  }

  _addSwipeTrail(x1, y1, x2, y2, color = PALETTE.yellow) {
    this.touchFx.push({ kind: 'trail', x: x1, y: y1, x2, y2, color, t: 0, maxT: 0.25 });
    if (this.touchFx.length > 24) this.touchFx.shift();
  }

  _resize(force = false) {
    if (!force && !this._needsResize && this.w > 0 && this.h > 0) return;
    this._needsResize = false;
    const rect = this.canvas.getBoundingClientRect();
    const rawDpr = window.devicePixelRatio || 1;
    // Cap DPR slightly on narrow phone screens to guarantee locked 60 FPS!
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

  _toNorm(clientX, clientY, cfg) {
    const r = this.canvas.getBoundingClientRect();
    const px = clientX - r.left;
    const py = clientY - r.top;
    const w = Math.max(1, r.width);
    const h = Math.max(1, r.height);
    const screenX = Math.max(0, Math.min(1, px / w));
    const screenY = Math.max(0, Math.min(1, py / h));
    if (cfg?.coordSpace === 'square') {
      const box = getStageBox(w, h, cfg);
      const x = Math.max(0, Math.min(1, (px - box.left) / Math.max(1, box.size)));
      const y = Math.max(0, Math.min(1, (py - box.top) / Math.max(1, box.size)));
      return { x, y, px, py, screenX, screenY, box };
    }
    return { x: screenX, y: screenY, px, py, screenX, screenY, box: null };
  }

  _getFaceLayout() {
    const isPortrait = this.h > this.w * 1.02;
    if (isPortrait) {
      return {
        cx: this.w * 0.5,
        cy: this.h * 0.64,
        rad: Math.min(this.w * 0.35, this.h * 0.25),
      };
    }
    return {
      cx: this.w * 0.72,
      cy: this.h * 0.53,
      rad: Math.min(this.w * 0.22, this.h * 0.34),
    };
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      if (!this.active || this.phase !== 'play' || this.isTvHost) return;
      if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      soundEngine.unlock();
      const firstPress = !this.keys.has(e.code);
      this.keys.add(e.code);

      const id = this.meta?.id;
      if (id === 'bonk-attack' && e.code === 'Space') {
        if (firstPress && !this.snap?.myLocked && !this.snap?.claimedBy) {
          soundEngine.ydkjBuzzer();
          this.sendAction({ kind: 'buzz' });
        }
        return;
      }
      if (id === 'dis-or-dat') {
        if (firstPress) {
          if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.sendAction({ kind: 'sort', side: 0 });
          if (e.code === 'ArrowRight' || e.code === 'KeyD') this.sendAction({ kind: 'sort', side: 1 });
        }
        return;
      }

      const cfg = getBonkPartyControlConfig(id, this.snap, this.myPlayerId);
      if (cfg.holdAnywhere && cfg.actionBtn && e.code === 'Space') {
        if (firstPress) this.sendAction({ kind: 'btn', id: cfg.actionBtn.id });
        return;
      }
      if (cfg.holdAnywhere && (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW')) {
        if (firstPress) {
          this.pointer.holdDown = true;
          this.sendAction({ kind: 'hold', down: true });
        }
        return;
      }
      if (cfg.tapAnywhereBtn && (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW')) {
        if (firstPress) this.sendAction({ kind: 'btn', id: cfg.tapAnywhereBtn.id });
        return;
      }
      if (cfg.laneSwipe && firstPress) {
        if (e.code === 'ArrowUp' || e.code === 'KeyW') { this.sendAction({ kind: 'lane', dir: -1 }); return; }
        if (e.code === 'ArrowDown' || e.code === 'KeyS') { this.sendAction({ kind: 'lane', dir: 1 }); return; }
        if (e.code === 'Space' || e.code === 'ArrowRight') { this.sendAction({ kind: 'btn', id: 'jump' }); return; }
      }
      if (cfg.tapColumn2 && firstPress) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') { this.sendAction({ kind: 'btn', id: '0' }); return; }
        if (e.code === 'ArrowRight' || e.code === 'KeyD') { this.sendAction({ kind: 'btn', id: '1' }); return; }
      }
      if (cfg.tapColumn3 && firstPress) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') { this.sendAction({ kind: 'btn', id: '0' }); return; }
        if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') { this.sendAction({ kind: 'btn', id: '1' }); return; }
        if (e.code === 'ArrowRight' || e.code === 'KeyD') { this.sendAction({ kind: 'btn', id: '2' }); return; }
      }
      if (id === 'mikan-says' || id === 'piranha-rhythm-jam') {
        const m = { Digit1: '0', Digit2: '1', Digit3: '2', Digit4: '3', ArrowUp: '0', ArrowRight: '1', ArrowDown: '2', ArrowLeft: '3' };
        if (e.code in m && firstPress) this.sendAction({ kind: 'btn', id: m[e.code] });
        return;
      }
      if (id === 'look-away-camera') {
        const m = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
        if (e.code in m && firstPress) this.sendAction({ kind: 'btn', id: m[e.code] });
        return;
      }
      if (cfg.flickUpBtn && (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && firstPress) {
        this.sendAction({ kind: 'btn', id: cfg.flickUpBtn.id });
        return;
      }
      if (e.code === 'Space' && firstPress) {
        if (cfg.slingshot) {
          // Keyboard Space triggers a forward dash/fire in slingshot games
          const kx = (this.keys.has('ArrowRight') || this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('ArrowLeft') || this.keys.has('KeyA') ? 1 : 0);
          const ky = (this.keys.has('ArrowDown') || this.keys.has('KeyS') ? 1 : 0) - (this.keys.has('ArrowUp') || this.keys.has('KeyW') ? 1 : 0);
          const len = Math.hypot(kx, ky) || 1;
          this.sendAction({ kind: 'launch', dx: kx ? kx / len : 0, dy: ky ? ky / len : -1, power: 0.9 });
        } else if (cfg.actionBtn) {
          this.sendAction({ kind: 'btn', id: cfg.actionBtn.id });
        } else if (cfg.bigTapBtn) {
          this.sendAction({ kind: 'btn', id: cfg.bigTapBtn.id });
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (this.active && this.phase === 'play' && this.meta?.id === 'sneak-n-snore-olga') {
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          this.pointer.holdDown = false;
          this.sendAction({ kind: 'hold', down: false });
        }
      }
    });

    // =========================================================================
    // PHONE-NATIVE FULL-CANVAS POINTER / TOUCH GESTURES
    // =========================================================================
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.active || this.phase !== 'play' || this.isTvHost) return;
      if (this.meta?.mode !== 'bonkparty') return;
      e.preventDefault();
      soundEngine.unlock();

      const cfg = getBonkPartyControlConfig(this.meta.id, this.snap, this.myPlayerId);
      const pt = this._toNorm(e.clientX, e.clientY, cfg);

      this.canvas.setPointerCapture?.(e.pointerId);
      this.pointer.down = true;
      this.pointer.pid = e.pointerId;
      this.pointer.downAt = performance.now();
      this.pointer.startScreenX = pt.px;
      this.pointer.startScreenY = pt.py;
      this.pointer.screenX = pt.px;
      this.pointer.screenY = pt.py;
      this.pointer.startX = pt.x;
      this.pointer.startY = pt.y;
      this.pointer.x = pt.x;
      this.pointer.y = pt.y;
      this.pointer.swiped = false;
      this.pointer.slingshotActive = false;
      this.pointer.slingshotPower = 0;

      // 1. Face Warp Live — generous 54px touch pin grabbing!
      if (cfg.faceDrag && this.snap) {
        const lay = this._getFaceLayout();
        const me = (this.snap.players || []).find((p) => p.id === this.myPlayerId);
        let bestIdx = -1;
        let bestD = 54;
        (this.snap.basePins || []).forEach((bp, i) => {
          const off = me?.offsets?.[i] || { dx: 0, dy: 0 };
          const bx = lay.cx + (bp.x - 0.5 + off.dx) * lay.rad * 2;
          const by = lay.cy + (bp.y - 0.5 + off.dy) * lay.rad * 2;
          const d = Math.hypot(pt.px - bx, pt.py - by);
          if (d < bestD) { bestD = d; bestIdx = i; }
        });
        this.faceDrag.activePin = bestIdx;
        if (bestIdx >= 0) {
          this._vibrate(8);
          this._addTouchRing(pt.px, pt.py, PALETTE.yellow);
        }
        return;
      }

      // 2. Full-screen Hold Anywhere (Grandma's Cookie Vault — tap rival to squeak-sabotage without standing up!)
      if (cfg.holdAnywhere) {
        if (cfg.tapRivalOnHold && this.snap?.players) {
          const me = this.snap.players.find((p) => p.id === this.myPlayerId);
          if (me?.chickenReady) {
            const rivalHit = this.snap.players.find(
              (o) => o.id !== this.myPlayerId && !o.finished && Math.abs(o.laneX - pt.x) < 0.12 && Math.abs((0.85 - o.progress * 0.62) - pt.y) < 0.17
            );
            if (rivalHit) {
              this._vibrate(14);
              this._addTouchRing(pt.px, pt.py, PALETTE.yellow);
              this.sendAction({ kind: 'tap', x: +pt.x.toFixed(3), y: +pt.y.toFixed(3) });
              return;
            }
          }
        }
        this.pointer.holdDown = true;
        this._vibrate(10);
        this._addTouchRing(pt.px, pt.py, PALETTE.mint);
        this.sendAction({ kind: 'hold', down: true });
        return;
      }

      // 3. Full-screen Tap Anywhere (Hot Laser Jump!)
      if (cfg.tapAnywhereBtn) {
        this._vibrate(12);
        this._addTouchRing(pt.px, pt.py, PALETTE.magenta);
        this.sendAction({ kind: 'btn', id: cfg.tapAnywhereBtn.id });
        return;
      }

      // 4. Direct 2-Column Tap (Glass Bridge Blitz!)
      if (cfg.tapColumn2) {
        const col = pt.screenX < 0.5 ? '0' : '1';
        this._vibrate(12);
        this._addTouchRing(pt.px, pt.py, col === '0' ? PALETTE.cyan : PALETTE.magenta);
        this.sendAction({ kind: 'btn', id: col });
        return;
      }

      // 5. Direct 3-Column Tap (Studio Tower Hop!)
      if (cfg.tapColumn3) {
        const col = pt.screenX < 0.333 ? '0' : pt.screenX < 0.667 ? '1' : '2';
        this._vibrate(10);
        this._addTouchRing(pt.px, pt.py, col === '0' ? PALETTE.cyan : col === '1' ? PALETTE.yellow : PALETTE.mint);
        this.sendAction({ kind: 'btn', id: col });
        return;
      }

      // 6. Direct Bongo Drum / Cable Wire Tap on Canvas!
      if (cfg.canvasTapHit) {
        this._vibrate(12);
        this._addTouchRing(pt.px, pt.py, PALETTE.yellow);
        this.sendAction({ kind: 'tap', x: pt.x, y: pt.y, screenX: pt.screenX, screenY: pt.screenY });
        return;
      }

      // 7. Slingshot / Charge-Aim (Bumper Studio, Meatball Bowl, Bank-Shot Tanks!)
      if (cfg.slingshot) {
        this.pointer.slingshotActive = true;
        this.pointer.slingshotPower = 0;
        this.pointer.slingshotDx = 0;
        this.pointer.slingshotDy = -1;
        this._addTouchRing(pt.px, pt.py, PALETTE.cyan);
        if (cfg.slingshotCharge) {
          this.sendAction({ kind: 'charge', down: true, x: pt.x, y: pt.y });
        }
        return;
      }

      // 8. Rail Slide + Flick Up (Sundae Scramble, Pigeon Dodgeball!)
      if (cfg.railSlide) {
        this.lastRailX = pt.screenX;
        this.sendAction({ kind: 'rail', x: +pt.screenX.toFixed(3) });
        return;
      }

      // 9. Direct Scratch / Trace Nodes (Neon Scratch-Off!)
      if (cfg.directScratch) {
        this._addTouchRing(pt.px, pt.py, PALETTE.cyan);
        this.sendAction({ kind: 'scratch', x: +pt.x.toFixed(3), y: +pt.y.toFixed(3) });
        return;
      }

      // 10. Tap-Target Arena (Hex-Hop, Book-Squirm, Slaparazzi, Broth-Hop, Paint Balloons, Mega-Pizza, Sushi Snatch, Whack-a-Gremlin!)
      if (cfg.tapTarget) {
        this._vibrate(10);
        this._addTouchRing(pt.px, pt.py, PALETTE.yellow);
        if (!cfg.waitSwipeBeforeTap) {
          this.sendAction({ kind: 'tap', x: +pt.x.toFixed(3), y: +pt.y.toFixed(3), screenX: +pt.screenX.toFixed(3), screenY: +pt.screenY.toFixed(3) });
        }
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.active || this.phase !== 'play' || this.isTvHost) return;
      if (!this.pointer.down || this.pointer.pid !== e.pointerId) return;
      const cfg = getBonkPartyControlConfig(this.meta?.id, this.snap, this.myPlayerId);
      const pt = this._toNorm(e.clientX, e.clientY, cfg);
      const prevPx = this.pointer.screenX;
      const prevPy = this.pointer.screenY;
      this.pointer.screenX = pt.px;
      this.pointer.screenY = pt.py;
      this.pointer.x = pt.x;
      this.pointer.y = pt.y;

      // Face Warp pin drag
      if (cfg.faceDrag && this.faceDrag.activePin >= 0 && this.snap) {
        const lay = this._getFaceLayout();
        const bp = this.snap.basePins?.[this.faceDrag.activePin];
        if (!bp) return;
        const dx = (pt.px - lay.cx) / (lay.rad * 2) - (bp.x - 0.5);
        const dy = (pt.py - lay.cy) / (lay.rad * 2) - (bp.y - 0.5);
        this.sendAction({ kind: 'pin', idx: this.faceDrag.activePin, dx, dy });
        return;
      }

      // Slingshot pull-back vector (pull back -> launch opposite direction!)
      if (cfg.slingshot && this.pointer.slingshotActive) {
        const pullX = this.pointer.startScreenX - pt.px;
        const pullY = this.pointer.startScreenY - pt.py;
        const pullDist = Math.hypot(pullX, pullY);
        const maxPull = Math.min(130, Math.min(this.w, this.h) * 0.28);
        if (pullDist > 8) {
          this.pointer.slingshotPower = Math.min(1, pullDist / Math.max(40, maxPull));
          this.pointer.slingshotDx = pullX / pullDist;
          this.pointer.slingshotDy = pullY / pullDist;
          // Send live aim update at 25Hz for bots/visual cannon barrel rotation
          const now = performance.now();
          if (now - this.lastSentAt > 40) {
            this.lastSentAt = now;
            this.sendAction({
              kind: 'aim',
              dx: +this.pointer.slingshotDx.toFixed(2),
              dy: +this.pointer.slingshotDy.toFixed(2),
              power: +this.pointer.slingshotPower.toFixed(2),
            });
          }
        }
        return;
      }

      // Rail Slide + Flick Up
      if (cfg.railSlide) {
        const now = performance.now();
        if (Math.abs(pt.screenX - this.lastRailX) > 0.008 && now - this.lastSentAt > 24) {
          this.lastSentAt = now;
          this.lastRailX = pt.screenX;
          this.sendAction({ kind: 'rail', x: +pt.screenX.toFixed(3) });
        }
        const dyUp = this.pointer.startScreenY - pt.py;
        if (!this.pointer.swiped && cfg.flickUpBtn && dyUp > 44 && performance.now() - this.pointer.downAt < 260) {
          this.pointer.swiped = true;
          this._vibrate(14);
          this._addSwipeTrail(this.pointer.startScreenX, this.pointer.startScreenY, pt.px, pt.py, PALETTE.cyan);
          this.sendAction({ kind: 'btn', id: cfg.flickUpBtn.id });
        }
        return;
      }

      // 3-Lane Swipe Runner (Studio Drop Dash!)
      if (cfg.laneSwipe && !this.pointer.swiped) {
        const dy = pt.py - this.pointer.startScreenY;
        if (Math.abs(dy) >= 28) {
          this.pointer.swiped = true;
          this._vibrate(10);
          this._addSwipeTrail(this.pointer.startScreenX, this.pointer.startScreenY, pt.px, pt.py, PALETTE.cyan);
          this.sendAction({ kind: 'lane', dir: dy < 0 ? -1 : 1 });
        }
        return;
      }

      // 4-Way Swipe (Look Away / Mikan Says!)
      if (cfg.swipeDir && !this.pointer.swiped) {
        const dx = pt.px - this.pointer.startScreenX;
        const dy = pt.py - this.pointer.startScreenY;
        if (Math.hypot(dx, dy) >= 34) {
          this.pointer.swiped = true;
          this._vibrate(12);
          this._addSwipeTrail(this.pointer.startScreenX, this.pointer.startScreenY, pt.px, pt.py, PALETTE.yellow);
          let dirId;
          if (Math.abs(dx) > Math.abs(dy)) dirId = dx > 0 ? cfg.swipeDir.right : cfg.swipeDir.left;
          else dirId = dy > 0 ? cfg.swipeDir.down : cfg.swipeDir.up;
          if (dirId !== undefined) this.sendAction({ kind: 'btn', id: String(dirId) });
        }
        return;
      }

      // Direct Scratch-Off continuous finger trail!
      if (cfg.directScratch) {
        this._addSwipeTrail(prevPx, prevPy, pt.px, pt.py, PALETTE.cyan);
        const now = performance.now();
        if (now - this.lastSentAt > 26) {
          this.lastSentAt = now;
          this.sendAction({ kind: 'scratch', x: +pt.x.toFixed(3), y: +pt.y.toFixed(3) });
        }
        return;
      }

      // Swipe-Slap / Swipe-Shove in tapTarget arenas (Slaparazzi, Book-Squirm, Hex-Hop, etc.)
      if (cfg.tapTarget && cfg.swipeShove && !this.pointer.swiped) {
        const dx = pt.px - this.pointer.startScreenX;
        const dy = pt.py - this.pointer.startScreenY;
        const dist = Math.hypot(dx, dy);
        if (dist >= 34 && performance.now() - this.pointer.downAt <= 240) {
          this.pointer.swiped = true;
          this._vibrate(16);
          this._addSwipeTrail(this.pointer.startScreenX, this.pointer.startScreenY, pt.px, pt.py, PALETTE.magenta);
          this.sendAction({
            kind: 'swipe',
            x: +pt.x.toFixed(3),
            y: +pt.y.toFixed(3),
            dx: +(dx / dist).toFixed(2),
            dy: +(dy / dist).toFixed(2),
          });
        }
      }
    });

    const releasePointer = (e) => {
      this.faceDrag.activePin = -1;
      if (!this.pointer.down || (e && this.pointer.pid !== e.pointerId)) return;

      const cfg = getBonkPartyControlConfig(this.meta?.id, this.snap, this.myPlayerId);
      const elapsedMs = performance.now() - this.pointer.downAt;
      const movePx = Math.hypot(this.pointer.screenX - this.pointer.startScreenX, this.pointer.screenY - this.pointer.startScreenY);

      if (cfg.holdAnywhere && this.pointer.holdDown) {
        this.pointer.holdDown = false;
        this.sendAction({ kind: 'hold', down: false });
      } else if (cfg.slingshot && this.pointer.slingshotActive) {
        if (this.pointer.slingshotPower >= 0.14) {
          this._vibrate(16);
          this._addSwipeTrail(
            this.pointer.screenX,
            this.pointer.screenY,
            this.pointer.startScreenX + this.pointer.slingshotDx * 48,
            this.pointer.startScreenY + this.pointer.slingshotDy * 48,
            PALETTE.yellow
          );
          this.sendAction({
            kind: 'launch',
            dx: +this.pointer.slingshotDx.toFixed(3),
            dy: +this.pointer.slingshotDy.toFixed(3),
            power: +Math.max(0.25, this.pointer.slingshotPower).toFixed(2),
          });
        } else if (cfg.slingshotTapHop && movePx < 22 && elapsedMs < 260) {
          // Quick tap on open arena = hop/dodge to that spot! Always release charge if active.
          this._vibrate(10);
          if (cfg.slingshotCharge) this.sendAction({ kind: 'charge', down: false });
          this.sendAction({ kind: 'tap', x: +this.pointer.x.toFixed(3), y: +this.pointer.y.toFixed(3) });
        } else if (cfg.slingshotCharge) {
          this.sendAction({ kind: 'charge', down: false });
        }
        this.pointer.slingshotActive = false;
        this.pointer.slingshotPower = 0;
      } else if (cfg.laneSwipe && !this.pointer.swiped && movePx < 26 && elapsedMs < 280) {
        // Quick tap anywhere in 3-lane runner jumps!
        this._vibrate(12);
        this._addTouchRing(this.pointer.screenX, this.pointer.screenY, PALETTE.yellow);
        this.sendAction({ kind: 'btn', id: 'jump' });
      } else if (cfg.tapTarget && cfg.waitSwipeBeforeTap && !this.pointer.swiped) {
        this.sendAction({
          kind: 'tap',
          x: +this.pointer.x.toFixed(3),
          y: +this.pointer.y.toFixed(3),
          screenX: +this.pointer.screenX.toFixed(3),
          screenY: +this.pointer.screenY.toFixed(3),
        });
      }

      this.pointer.down = false;
      this.pointer.pid = null;
      this.pointer.swiped = false;
    };

    this.canvas.addEventListener('pointerup', releasePointer);
    this.canvas.addEventListener('pointercancel', releasePointer);
  }

  startIntro({ room, meta, snap, introMs, durationMs, myPlayerId, isTvHost, isHost }) {
    this.stop();
    this.active = true;
    this.phase = 'intro';
    this.room = room;
    this.meta = meta;
    this.snap = snap;
    this.prevSnap = snap;
    this.snapReceivedAt = performance.now();
    this.snapIntervalMs = 36;
    this.myPlayerId = myPlayerId;
    this.isTvHost = Boolean(isTvHost);
    this.isHost = Boolean(isHost);
    this.introMs = introMs || 3600;
    this.introElapsed = 0;
    this.lastCdStep = 99;
    this.durationMs = durationMs || 35000;
    this.remainingSec = this.durationMs / 1000;
    this.outroData = null;
    this.ctrlKey = '';
    this.lateNightUiState = { lastKey: '' };
    this.juice.reset();
    this.keys.clear();
    this.touchFx = [];
    this.pointer.down = false;
    this.pointer.holdDown = false;
    this.pointer.slingshotActive = false;

    this.els.controlsLayer.innerHTML = '';
    this.els.controlsLayer.classList.add('hidden');
    this.els.lateNightLayer.innerHTML = '';
    this.els.lateNightLayer.classList.add('hidden');

    if (this.els.timerFill) {
      this.els.timerFill.style.width = '100%';
      this.els.timerFill.classList.remove('urgent');
    }
    if (this.els.timerText) {
      this.els.timerText.textContent = `${Math.ceil(this.remainingSec)}s`;
    }
    if (this.isHost && this.els.skipIntroBtn) {
      this.els.skipIntroBtn.classList.remove('hidden');
    }

    soundEngine.bark(meta.star || 'alpaca', true);
    if (meta.id === 'bonk-attack') soundEngine.startFinaleGroove();
    else {
      const startIntensity = meta.id === 'bomb-roulette' || meta.id === 'bumper-studio' ? 1 : 0;
      soundEngine.startGameGroove(meta.id, meta, 1.0, startIntensity);
    }

    this._resize(true);
    this.lastTs = performance.now();
    this.raf = requestAnimationFrame((ts) => this._loop(ts));
  }

  startPlay({ meta, snap, durationMs }) {
    if (!this.active) return;
    this.phase = 'play';
    this.meta = meta || this.meta;
    if (snap) {
      this.prevSnap = snap;
      this.snap = snap;
      this.snapReceivedAt = performance.now();
    }
    if (durationMs) this.durationMs = durationMs;
    this.els.skipIntroBtn?.classList.add('hidden');
    soundEngine.countdownTick(0);
    this.juice.punch(0, -6, 0.05, 6);
    this._syncControlsUI();
  }

  onTick({ snap, events, remainingSec }) {
    if (!this.active) return;
    const now = performance.now();
    if (this.snap && snap) {
      const measured = now - this.snapReceivedAt;
      if (measured > 14 && measured < 160) {
        this.snapIntervalMs = this.snapIntervalMs * 0.72 + measured * 0.28;
      }
      this.prevSnap = this.snap;
    } else if (snap) {
      this.prevSnap = snap;
    }
    this.snap = snap;
    this.snapReceivedAt = now;

    if (typeof remainingSec === 'number') {
      this.remainingSec = remainingSec;
      const frac = Math.max(0, Math.min(1, (remainingSec * 1000) / Math.max(1000, this.durationMs)));
      if (this.els.timerFill) {
        this.els.timerFill.style.width = `${(frac * 100).toFixed(1)}%`;
        this.els.timerFill.classList.toggle('urgent', remainingSec < 6);
      }
      if (this.els.timerText) this.els.timerText.textContent = `${remainingSec.toFixed(1)}s`;
    }

    // Adaptive soundtrack intensity lift during Fever, 2x Finales, Panic, or Final 10s!
    if (this.phase === 'play' && this.meta?.id !== 'bonk-attack') {
      const rem = typeof remainingSec === 'number' ? remainingSec : this.remainingSec;
      const hotFinale = Boolean(
        snap?.fever ||
        snap?.isDouble ||
        snap?.isFinal ||
        snap?.isLightning ||
        snap?.inPanic ||
        snap?.doublePoints ||
        snap?.suddenDeath
      );
      if (hotFinale || rem <= 10) soundEngine.setGrooveIntensity(2);
      else if (rem <= 18) soundEngine.setGrooveIntensity(1);
      else soundEngine.setGrooveIntensity(0);
    }

    this._processEvents(events || []);
    if (this.phase === 'play') this._syncControlsUI();
  }

  startOutro({ room, snap, winners, headline, deltas, outroMs }) {
    if (!this.active) return;
    this.phase = 'outro';
    this.room = room || this.room;
    if (snap) {
      this.prevSnap = snap;
      this.snap = snap;
    }
    this.outroElapsed = 0;
    this.outroData = { winners: winners || [], headline: headline || 'FINISH!!', deltas: deltas || {}, outroMs: outroMs || 3200 };
    this.els.skipIntroBtn?.classList.add('hidden');
    this.els.controlsLayer.innerHTML = '';
    this.els.controlsLayer.classList.add('hidden');
    this.els.lateNightLayer.innerHTML = '';
    this.els.lateNightLayer.classList.add('hidden');

    soundEngine.finishBuzzer();
    soundEngine.win(soundEngine.activeTheme?.id);
    soundEngine.crowdCheer();
    this._vibrate([20, 30, 20]);
    this.juice.punch(0, -10, 0.08, 12);
    this.juice.burst(this.w * 0.5, this.h * 0.35, {
      count: 42,
      shape: 'confetti',
      colors: [PALETTE.yellow, PALETTE.cyan, PALETTE.magenta, PALETTE.mint],
      speed: 420,
      size: 13,
    });
  }

  stop() {
    this.active = false;
    this.phase = 'idle';
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
    this.keys.clear();
    this.touchFx = [];
    this.pointer.down = false;
    this.pointer.holdDown = false;
    this.pointer.slingshotActive = false;
    this.els.skipIntroBtn?.classList.add('hidden');
    if (this.els.controlsLayer) {
      this.els.controlsLayer.innerHTML = '';
      this.els.controlsLayer.classList.add('hidden');
    }
    if (this.els.lateNightLayer) {
      this.els.lateNightLayer.innerHTML = '';
      this.els.lateNightLayer.classList.add('hidden');
    }
  }

  _processEvents(events) {
    const cfg = getBonkPartyControlConfig(this.meta?.id, this.snap, this.myPlayerId);
    const box = cfg?.coordSpace === 'square' ? getStageBox(this.w, this.h, cfg) : null;
    for (const ev of events) {
      const rawPx = typeof ev.x === 'number'
        ? (box ? box.left + ev.x * box.size : ev.x * this.w)
        : this.w * 0.5;
      const padX = Math.min(84, this.w * 0.24);
      const px = Math.max(padX, Math.min(this.w - padX, rawPx));
      const py = typeof ev.y === 'number'
        ? (box ? box.top + ev.y * box.size : ev.y * this.h)
        : this.h * 0.34;
      if (ev.word) {
        const isBad = ev.kind === 'ko' || ev.kind === 'screw' || ev.kind === 'wrong';
        const col = isBad ? PALETTE.magenta : PALETTE.yellow;
        if (this.meta?.mode === 'latenight' && this.els.lateNightLayer) {
          const toast = document.createElement('div');
          toast.className = `ln-toast-word${isBad ? ' bad' : ''}`;
          toast.textContent = ev.word;
          this.els.lateNightLayer.appendChild(toast);
          setTimeout(() => toast.remove(), 1100);
        } else {
          this.juice.popWord(ev.word, px, py, col, Math.min(24, Math.max(16, this.w * 0.052)));
        }
      }
      switch (ev.kind) {
        case 'dash': soundEngine.dash(); this.juice.ring(px, py, PALETTE.cyan, 65); break;
        case 'cannon': soundEngine.cannon(); break;
        case 'jump': soundEngine.jump(); break;
        case 'slap':
          soundEngine.slap();
          this._vibrate(18);
          this.juice.hitstop(0.035);
          this.juice.punch(0, 9, 0.055, 11);
          this.juice.burst(px, py, { count: 16, shape: 'star', colors: [PALETTE.yellow, PALETTE.magenta, '#FFFFFF'] });
          this.juice.ring(px, py, PALETTE.yellow, 86);
          break;
        case 'bonk': soundEngine.bonk(); this._vibrate(14); this.juice.punch(0, 6, 0.03, 7); break;
        case 'ko':
          soundEngine.slap();
          soundEngine.fail();
          this._vibrate([22, 24, 24]);
          this.juice.hitstop(0.055);
          this.juice.mangaFlash(2, PALETTE.yellow);
          this.juice.punch(0, 14, 0.08, 16);
          this.juice.burst(px, py, { count: 22, shape: 'star', colors: [PALETTE.yellow, PALETTE.magenta, PALETTE.cyan, '#FFFFFF'] });
          break;
        case 'shutter': soundEngine.shutter(); this.juice.flash('#FFFFFF', 0.65); this.juice.punch(0, 8, 0.04, 8); break;
        case 'splat': soundEngine.paintSplat(); this.juice.burst(px, py, { count: 14, shape: 'circle', colors: [ev.color || PALETTE.cyan] }); break;
        case 'mallet':
          soundEngine.mallet();
          this._vibrate(14);
          this.juice.hitstop(0.035);
          this.juice.punch(0, 10, 0.05, 10);
          break;
        case 'splash': soundEngine.splash(); break;
        case 'drum': soundEngine.drumPad(ev.padId || 0); break;
        case 'sneeze':
          soundEngine.sneeze();
          this._vibrate([30, 20, 40]);
          this.juice.hitstop(0.05);
          this.juice.mangaFlash(2, PALETTE.magenta);
          this.juice.punch(0, 16, 0.1, 18);
          break;
        case 'yank': soundEngine.yank(); break;
        case 'drumroll': soundEngine.drumroll(); break;
        case 'reveal': soundEngine.revealChord(); break;
        case 'buzzer': soundEngine.ydkjBuzzer(); break;
        case 'wrong': soundEngine.wrongHorn(); break;
        case 'rimshot': soundEngine.rimshot(); break;
        case 'screw':
          soundEngine.screwSiren();
          this.juice.punch(0, 14, 0.09, 16);
          this.juice.flash(PALETTE.magenta, 0.35);
          break;
        case 'cash': soundEngine.cashRegister(); break;
        case 'whistle': soundEngine.slideWhistle(ev.up !== false); break;
        case 'cheer': soundEngine.crowdCheer(); break;
        case 'laser': soundEngine.laserZap(); break;
        case 'fizz': soundEngine.bubbleFizz(); break;
        case 'static': soundEngine.radioStatic(); break;
        case 'quack': soundEngine.quack(); break;
        case 'ding': soundEngine.microwaveDing(); break;
        case 'fuse': soundEngine.fuseTick(); break;
        case 'alarm': soundEngine.alarmSiren(); break;
        case 'pop': soundEngine.pop(1.15); break;
        default: break;
      }
    }
  }

  _syncControlsUI() {
    if (!this.meta || !this.snap) return;

    if (this.meta.mode === 'latenight') {
      this.els.controlsLayer.classList.add('hidden');
      this.els.lateNightLayer.classList.remove('hidden');
      updateLateNightUI(this.els.lateNightLayer, this.snap, {
        myPlayerId: this.myPlayerId,
        isTvHost: this.isTvHost,
        sendAction: (a) => this.sendAction(a),
        uiState: this.lateNightUiState,
      });
      return;
    }

    this.els.lateNightLayer.classList.add('hidden');
    if (this.isTvHost) {
      this.els.controlsLayer.classList.add('hidden');
      return;
    }

    // Never wipe DOM mid-hold!
    if (this.pointer.holdDown) return;

    const cfg = getBonkPartyControlConfig(this.meta.id, this.snap, this.myPlayerId);
    const uiCfg = {
      statusNote: cfg.statusNote || '',
      hintText: cfg.hintText || '',
      actionBtn: cfg.actionBtn || null,
      gridBtns: cfg.gridBtns || null,
      gridLayout: cfg.gridLayout || '',
      powerBtns: cfg.powerBtns || null,
    };
    const key = JSON.stringify(uiCfg);
    if (this.ctrlKey === key) return;
    this.ctrlKey = key;

    const layer = this.els.controlsLayer;
    layer.classList.remove('hidden');
    layer.innerHTML = '';

    if (uiCfg.statusNote) {
      layer.innerHTML = `<div class="bp-status-pill">${uiCfg.statusNote}</div>`;
      return;
    }

    if (uiCfg.gridBtns && uiCfg.gridBtns.length) {
      const cls = uiCfg.gridLayout === '2x2' ? 'bp-btn-grid bp-grid-2x2' : 'bp-btn-grid';
      layer.innerHTML = `<div class="${cls}">${uiCfg.gridBtns.map((b) => `<button class="btn bp-grid-btn" data-bid="${b.id}" style="background:${b.bg};color:#12101A">${b.label}</button>`).join('')}</div>`;
      layer.querySelectorAll('.bp-grid-btn').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          soundEngine.unlock();
          this._vibrate(12);
          btn.classList.add('pressed');
          setTimeout(() => btn.classList.remove('pressed'), 120);
          this.sendAction({ kind: 'btn', id: btn.dataset.bid });
        });
      });
      return;
    }

    if (uiCfg.powerBtns && uiCfg.powerBtns.length) {
      layer.innerHTML = `
        <div class="bp-pad-row">
          ${uiCfg.hintText ? `<div class="bp-touch-hint">${uiCfg.hintText}</div>` : '<span></span>'}
          <div class="bp-power-row">
            ${uiCfg.powerBtns.map((b) => `<button class="btn bp-power-btn" data-bid="${b.id}" style="background:${b.bg};color:#12101A">${b.label}</button>`).join('')}
          </div>
        </div>`;
      layer.querySelectorAll('.bp-power-btn').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          soundEngine.unlock();
          this._vibrate(14);
          this.sendAction({ kind: 'btn', id: btn.dataset.bid });
        });
      });
      return;
    }

    // Ultra-compact hint pill + optional power button (keeps 90%+ of phone screen unobstructed!)
    if (uiCfg.hintText || uiCfg.actionBtn) {
      layer.innerHTML = `
        <div class="bp-pad-row ${uiCfg.actionBtn ? '' : 'bp-pad-center'}">
          ${uiCfg.hintText ? `<div class="bp-touch-hint">${uiCfg.hintText}</div>` : ''}
          ${uiCfg.actionBtn ? `<button class="btn btn-${uiCfg.actionBtn.color} bp-act-btn">${uiCfg.actionBtn.label}</button>` : ''}
        </div>`;
      layer.querySelector('.bp-act-btn')?.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        soundEngine.unlock();
        this._vibrate(14);
        this.sendAction({ kind: 'btn', id: uiCfg.actionBtn.id });
      });
    }
  }

  _pumpKeyboard(now) {
    if (this.phase !== 'play' || this.isTvHost || this.meta?.mode !== 'bonkparty') return;
    if (now - this.lastSentAt < 38) return;

    const kx = (this.keys.has('ArrowRight') || this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('ArrowLeft') || this.keys.has('KeyA') ? 1 : 0);
    const ky = (this.keys.has('ArrowDown') || this.keys.has('KeyS') ? 1 : 0) - (this.keys.has('ArrowUp') || this.keys.has('KeyW') ? 1 : 0);
    if (kx === 0 && ky === 0 && this.lastSentDx === 0 && this.lastSentDy === 0) return;

    const cfg = getBonkPartyControlConfig(this.meta.id, this.snap, this.myPlayerId);
    if (cfg.railSlide) {
      if (kx !== 0) {
        this.lastSentAt = now;
        const me = (this.snap?.players || []).find((p) => p.id === this.myPlayerId);
        const curX = me?.x ?? 0.5;
        this.sendAction({ kind: 'rail', x: +Math.max(0.06, Math.min(0.94, curX + kx * 0.055)).toFixed(3) });
      }
      return;
    }
    if (cfg.tapTarget || cfg.slingshot || cfg.directScratch) {
      this.lastSentAt = now;
      this.lastSentDx = kx;
      this.lastSentDy = ky;
      this.sendAction({ kind: 'move', dx: kx, dy: ky });
    }
  }

  _renderLocalTouchOverlay(g, renderSnap, t) {
    // 1. Touch ripples & swipe slash trails at locked 60/120 FPS!
    for (let i = this.touchFx.length - 1; i >= 0; i--) {
      const fx = this.touchFx[i];
      const p = fx.t / fx.maxT;
      if (p >= 1) { this.touchFx.splice(i, 1); continue; }
      g.save();
      g.globalAlpha = Math.max(0, 1 - p);
      if (fx.kind === 'ring') {
        g.strokeStyle = fx.color;
        g.lineWidth = 4.5 * (1 - p);
        g.beginPath();
        g.arc(fx.x, fx.y, 12 + p * 42, 0, Math.PI * 2);
        g.stroke();
      } else if (fx.kind === 'trail') {
        g.strokeStyle = fx.color;
        g.lineWidth = 7 * (1 - p);
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(fx.x, fx.y);
        g.lineTo(fx.x2, fx.y2);
        g.stroke();
      }
      g.restore();
    }

    if (this.phase !== 'play' || this.isTvHost || this.meta?.mode !== 'bonkparty') return;
    const cfg = getBonkPartyControlConfig(this.meta?.id, renderSnap, this.myPlayerId);

    // 2. Live 60 FPS Slingshot Elastic Rubber Band + Aim Arrow (drawn right from your character!)
    if (cfg.slingshot && this.pointer.slingshotActive && this.pointer.slingshotPower > 0.08 && renderSnap) {
      const me = (renderSnap.players || []).find((p) => p.id === this.myPlayerId);
      if (me && me.alive !== false) {
        const box = getStageBox(this.w, this.h, cfg);
        const mx = box.left + me.x * box.size;
        const my = box.top + me.y * box.size;
        const pwr = this.pointer.slingshotPower;
        const dx = this.pointer.slingshotDx;
        const dy = this.pointer.slingshotDy;
        const arrowLen = 36 + pwr * (box.size * 0.28);

        g.save();
        // Pull-back anchor line at thumb
        g.strokeStyle = 'rgba(255,255,255,0.28)';
        g.lineWidth = 3;
        g.setLineDash([5, 5]);
        g.beginPath();
        g.moveTo(this.pointer.startScreenX, this.pointer.startScreenY);
        g.lineTo(this.pointer.screenX, this.pointer.screenY);
        g.stroke();
        g.setLineDash([]);

        // Glowing forward launch trajectory from character (never covered by finger!)
        const col = pwr > 0.75 ? PALETTE.magenta : pwr > 0.42 ? PALETTE.yellow : PALETTE.cyan;
        g.strokeStyle = PALETTE.ink;
        g.lineWidth = 11;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(mx, my);
        g.lineTo(mx + dx * arrowLen, my + dy * arrowLen);
        g.stroke();

        g.strokeStyle = col;
        g.lineWidth = 6.5;
        g.beginPath();
        g.moveTo(mx, my);
        g.lineTo(mx + dx * arrowLen, my + dy * arrowLen);
        g.stroke();

        // Arrowhead
        const tx = mx + dx * (arrowLen + 10);
        const ty = my + dy * (arrowLen + 10);
        const ang = Math.atan2(dy, dx);
        g.fillStyle = col;
        g.strokeStyle = PALETTE.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(tx, ty);
        g.lineTo(tx - Math.cos(ang - 0.5) * 18, ty - Math.sin(ang - 0.5) * 18);
        g.lineTo(tx - Math.cos(ang + 0.5) * 18, ty - Math.sin(ang + 0.5) * 18);
        g.closePath();
        g.fill();
        g.stroke();

        // Bank-shot ricochet preview for Bank-Shot Tanks (bounces off BOTH outer walls AND wooden crates!)
        if (cfg.ricochetPreview) {
          let rx = mx;
          let ry = my;
          let vx = dx;
          let vy = dy;
          const minX = box.left + box.size * 0.05;
          const maxX = box.left + box.size * 0.95;
          const minY = box.top + box.size * 0.05;
          const maxY = box.top + box.size * 0.95;
          const pad = box.size * 0.02;
          const crateBoxes = (renderSnap.crates || []).map((c) => ({
            x0: box.left + c.x * box.size - pad,
            y0: box.top + c.y * box.size - pad,
            x1: box.left + (c.x + c.w) * box.size + pad,
            y1: box.top + (c.y + c.h) * box.size + pad,
          }));

          g.strokeStyle = 'rgba(29,233,233,0.92)';
          g.lineWidth = 3.5;
          g.setLineDash([8, 6]);
          g.beginPath();
          g.moveTo(rx, ry);
          for (let bounce = 0; bounce < 2; bounce++) {
            let bestT = box.size * 1.15;
            let hitAxis = 'x';
            // Outer arena walls
            if (vx > 0.001) {
              const tw = (maxX - rx) / vx;
              if (tw > 1 && tw < bestT) { bestT = tw; hitAxis = 'x'; }
            } else if (vx < -0.001) {
              const tw = (minX - rx) / vx;
              if (tw > 1 && tw < bestT) { bestT = tw; hitAxis = 'x'; }
            }
            if (vy > 0.001) {
              const tw = (maxY - ry) / vy;
              if (tw > 1 && tw < bestT) { bestT = tw; hitAxis = 'y'; }
            } else if (vy < -0.001) {
              const tw = (minY - ry) / vy;
              if (tw > 1 && tw < bestT) { bestT = tw; hitAxis = 'y'; }
            }
            // Crate AABB slab intersections
            for (const cb of crateBoxes) {
              const invX = Math.abs(vx) > 0.0001 ? 1 / vx : 1e9;
              const invY = Math.abs(vy) > 0.0001 ? 1 / vy : 1e9;
              const t1 = (cb.x0 - rx) * invX;
              const t2 = (cb.x1 - rx) * invX;
              const t3 = (cb.y0 - ry) * invY;
              const t4 = (cb.y1 - ry) * invY;
              const tminX = Math.min(t1, t2);
              const tmaxX = Math.max(t1, t2);
              const tminY = Math.min(t3, t4);
              const tmaxY = Math.max(t3, t4);
              const tEnter = Math.max(tminX, tminY);
              const tExit = Math.min(tmaxX, tmaxY);
              if (tExit >= Math.max(2, tEnter) && tEnter > 2 && tEnter < bestT) {
                bestT = tEnter;
                hitAxis = tminX > tminY ? 'x' : 'y';
              }
            }
            rx += vx * bestT;
            ry += vy * bestT;
            g.lineTo(rx, ry);
            // Draw bounce spark dot!
            if (bounce === 0 && bestT < box.size * 1.1) {
              g.stroke();
              g.setLineDash([]);
              g.fillStyle = PALETTE.magenta;
              g.beginPath();
              g.arc(rx, ry, 5.5, 0, Math.PI * 2);
              g.fill();
              g.strokeStyle = 'rgba(255,46,136,0.9)';
              g.setLineDash([8, 6]);
              g.beginPath();
              g.moveTo(rx, ry);
            }
            if (hitAxis === 'x') vx = -vx;
            else vy = -vy;
          }
          g.stroke();
          g.setLineDash([]);
        }
        g.restore();
      }
    }

    // 3. Full-Screen Hold Press Glow (Cookie Vault!)
    if (cfg.holdAnywhere && this.pointer.holdDown) {
      g.save();
      g.strokeStyle = PALETTE.mint;
      g.lineWidth = 5;
      g.beginPath();
      g.arc(this.pointer.screenX, this.pointer.screenY, 26 + Math.sin(t * 16) * 4, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
  }

  _loop(ts) {
    if (!this.active) return;
    this._resize();
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    const t = ts * 0.001;
    this.juice.step(rawDt);

    for (let i = 0; i < this.touchFx.length; i++) {
      this.touchFx[i].t += rawDt;
    }

    if (this.phase === 'intro') {
      this.introElapsed += rawDt * 1000;
      const remMs = Math.max(0, this.introMs - this.introElapsed);
      if (remMs <= 1800) {
        const step = remMs > 1200 ? 3 : remMs > 600 ? 2 : 1;
        if (step < this.lastCdStep) {
          this.lastCdStep = step;
          soundEngine.countdownTick(step);
        }
      }
    } else if (this.phase === 'play') {
      this._pumpKeyboard(ts);
    } else if (this.phase === 'outro') {
      this.outroElapsed += rawDt;
    }

    // Compute smooth 60/120 FPS interpolated snapshot!
    const alpha = Math.max(0, Math.min(1.08, (ts - this.snapReceivedAt) / Math.max(20, this.snapIntervalMs)));
    const renderSnap = this.phase === 'play'
      ? buildInterpolatedSnap(this.prevSnap, this.snap, alpha)
      : this.snap;

    const g = this.g;
    g.save();
    g.scale(this.dpr, this.dpr);
    g.fillStyle = '#120C22';
    g.fillRect(0, 0, this.w, this.h);

    if (this.phase === 'intro') {
      const p = Math.min(1, this.introElapsed / Math.max(1, this.introMs));
      const zoom = 1.06 - p * 0.06;
      g.translate(this.w / 2, this.h / 2);
      g.scale(zoom, zoom);
      g.translate(-this.w / 2, -this.h / 2);
    }

    this.juice.applyCamera(g, this.w, this.h);

    if (this.meta?.mode === 'bonkparty') {
      renderBonkPartyCanvas(g, this.w, this.h, t, renderSnap, this.meta, this.myPlayerId, {
        faceDrag: this.faceDrag,
        holdDown: this.pointer.holdDown,
        slingshotDown: this.pointer.slingshotActive,
        slingshotPower: this.pointer.slingshotActive ? this.pointer.slingshotPower : 0,
      });
      this._renderLocalTouchOverlay(g, renderSnap, t);
    } else {
      renderLateNightBackdrop(g, this.w, this.h, t, renderSnap, this.meta);
    }

    g.restore();

    // Screen-space Theatrical Intro / Outro & Juice overlays
    g.save();
    g.scale(this.dpr, this.dpr);
    if (this.phase === 'intro') this._renderTheatricalIntro(g, this.w, this.h, t);
    else if (this.phase === 'outro') this._renderTheatricalOutro(g, this.w, this.h, t);
    this.juice.renderOverlay(g, this.w, this.h);
    g.restore();

    this.raf = requestAnimationFrame((now) => this._loop(now));
  }

  _renderTheatricalIntro(g, w, h, t) {
    const meta = this.meta || {};
    const remMs = Math.max(0, this.introMs - this.introElapsed);

    const cardH = Math.min(138, h * 0.34);
    const cardY = h - cardH - 12;
    g.save();
    g.fillStyle = 'rgba(22, 16, 38, 0.94)';
    g.strokeStyle = PALETTE.yellow;
    g.lineWidth = 4.5;
    g.beginPath();
    g.roundRect(12, cardY, w - 24, cardH, 18);
    g.fill();
    g.stroke();

    const isParty = meta.mode === 'bonkparty';
    SCENES.drawComicPill(
      g,
      isParty ? '🎲 SUPER BONK PARTY!!' : '🎙️ LATE NIGHT BONK!!',
      w * 0.5 + (w < 440 ? 28 : 0),
      cardY + 4,
      isParty ? PALETTE.mint : PALETTE.magenta,
      isParty ? PALETTE.ink : PALETTE.cream,
      11,
      -0.015
    );

    const maxTxtW = Math.max(180, w - 44);
    SCENES.drawCelText(g, meta.title || 'SHOWTIME!!', w * 0.5, cardY + 36, Math.min(23, w * 0.054), PALETTE.yellow, PALETTE.ink, maxTxtW);
    SCENES.drawCelText(g, meta.objective || meta.tagline || '', w * 0.5, cardY + 68, Math.min(13, w * 0.031), PALETTE.cream, PALETTE.ink, maxTxtW);
    const ctrlTxt = meta.controlsIcon || '👆 TAP TO PLAY!';
    const ctrlSize = Math.min(11.5, Math.max(8.5, (w - 56) / Math.max(14, ctrlTxt.length * 0.68)));
    SCENES.drawComicPill(g, ctrlTxt, w * 0.5, cardY + cardH - 22, PALETTE.cyan, PALETTE.ink, ctrlSize, 0);

    const hostCast = isParty ? 'calico' : 'alpaca';
    drawCastPuppet(g, hostCast, 'hyped', 46, cardY - 12, Math.min(82, w * 0.18), {
      sticker: true,
      armWave: t * 12,
      speech: meta.hostQuip || 'GET READY!!',
      speechSide: 'right',
    });

    if (remMs <= 1800) {
      const step = remMs > 1200 ? 3 : remMs > 600 ? 2 : 1;
      const localP = ((1800 - remMs) % 600) / 600;
      const sc = localP < 0.25 ? 2.0 - localP * 3.4 : 1.15 - localP * 0.15;
      const cols = { 3: PALETTE.cyan, 2: PALETTE.yellow, 1: PALETTE.tangerine };
      g.save();
      g.translate(w * 0.5, h * 0.34);
      g.scale(sc, sc);
      g.rotate(step % 2 === 0 ? 0.07 : -0.07);
      SCENES.drawCelText(g, String(step), 0, 0, Math.min(110, Math.min(w, h) * 0.28), cols[step] || PALETTE.yellow);
      g.restore();
    }
    g.restore();
  }

  _renderTheatricalOutro(g, w, h, t) {
    const out = this.outroData;
    if (!out) return;
    const pls = this.room?.players || [];
    const winners = new Set(out.winners || []);

    g.save();
    g.fillStyle = 'rgba(18, 12, 34, 0.58)';
    g.fillRect(0, 0, w, h);
    SCENES.drawSpeedlines(g, w, h, 0.25, PALETTE.yellow);

    g.fillStyle = 'rgba(255, 224, 51, 0.18)';
    g.beginPath();
    g.moveTo(w * 0.42, 0);
    g.lineTo(w * 0.58, 0);
    g.lineTo(w * 0.85, h);
    g.lineTo(w * 0.15, h);
    g.closePath();
    g.fill();

    SCENES.drawCelText(g, 'FINISH!!', w * 0.5, h * 0.15, Math.min(52, w * 0.12), PALETTE.yellow);
    SCENES.drawComicPill(g, (out.headline || 'ROUND COMPLETE!!').slice(0, 42), w * 0.5, h * 0.27, PALETTE.cyan, PALETTE.ink, Math.min(15, w * 0.038), -0.015);

    const count = Math.max(1, pls.length);
    pls.forEach((p, idx) => {
      const isWin = winners.has(p.id);
      const px = w * ((idx + 0.5) / count);
      const bounce = isWin ? Math.abs(Math.sin(t * 10)) * 20 : 0;
      const py = h * (isWin ? 0.58 : 0.68) - bounce;
      const sz = Math.min(isWin ? 108 : 80, (w / Math.max(3, count)) * 0.78);

      drawCastPuppet(g, p.castId, isWin ? 'hyped' : 'shocked', px, py, sz, {
        sticker: true,
        armWave: isWin ? t * 14 : 0,
        rot: isWin ? 0 : Math.sin(t * 16 + idx) * 0.08,
        label: p.name.slice(0, 10),
      });

      if (isWin) {
        SCENES.drawComicPill(g, '👑 WINNER!!', px, py - sz * 0.62, PALETTE.yellow, PALETTE.ink, 11, -0.04);
      }

      const dRec = out.deltas?.[p.id];
      if (dRec) {
        const deltaStr = dRec.total >= 0 ? `+${dRec.total} PTS` : `${dRec.total} PTS`;
        const floatY = py + sz * 0.62 - Math.min(14, this.outroElapsed * 12);
        SCENES.drawCelText(g, deltaStr, px, floatY, 15, dRec.total >= 0 ? PALETTE.mint : PALETTE.magenta);
        if (dRec.tags?.[0]) {
          SCENES.drawCelText(g, dRec.tags[0].slice(0, 16), px, floatY + 19, 10.5, PALETTE.yellow);
        }
      }
    });
    g.restore();
  }
}
