import { PALETTE } from '../art/palette.js';
import { SCENES } from '../art/sceneBackdrops.js';
import { drawCastPuppet } from '../art/castIllustrator.js';
import { JuiceEngine } from '../engine/juice.js';
import { soundEngine } from '../audio/soundEngine.js';
import { renderBonkPartyCanvas, getBonkPartyControlConfig } from './bonkPartyRenderers.js';
import { renderLateNightBackdrop, updateLateNightUI } from './lateNightRenderers.js';

/**
 * BONK TV!! v3 — Unified Client Orchestrator for ALL 35 Medium Party Games
 * (25 SUPER BONK PARTY!! + 10 LATE NIGHT BONK!!)
 * Manages the 4-beat theatrical broadcast lifecycle:
 *   intro (live-scene pre-roll + Game Card + 3-2-1-GO!) -> play -> outro (spotlight + point deltas) -> scoreboard/bonus stars
 */
export class PartyHost {
  constructor(canvas, els, sendActionFn, skipIntroFn) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.els = els; // { timerFill, timerText, controlsLayer, lateNightLayer }
    this.sendAction = sendActionFn;
    this.skipIntroFn = skipIntroFn;
    this.juice = new JuiceEngine();

    this.active = false;
    this.raf = null;
    this.phase = 'idle'; // intro | play | outro
    this.meta = null;
    this.snap = null;
    this.room = null;
    this.myPlayerId = null;
    this.isTvHost = false;
    this.isHost = false;

    this.introMs = 3800;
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

    // Input state for Super BONK Party games
    this.keys = new Set();
    this.stickVec = { dx: 0, dy: 0 };
    this.lastMoveSentAt = 0;
    this.lastSentDx = 0;
    this.lastSentDy = 0;
    this.ctrlKey = '';
    this.lateNightUiState = { lastKey: '' };
    this.faceDrag = { activePin: -1 };

    this._bindInputs();
  }

  _resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(260, Math.round(rect.height));
    if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
    }
    this.w = w;
    this.h = h;
    this.dpr = dpr;
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      if (!this.active || this.phase !== 'play' || this.isTvHost) return;
      if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      soundEngine.unlock();
      this.keys.add(e.code);

      const id = this.meta?.id;
      if (id === 'bonk-attack' && e.code === 'Space') {
        soundEngine.ydkjBuzzer();
        this.sendAction({ kind: 'buzz' });
        return;
      }
      if (id === 'dis-or-dat') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.sendAction({ kind: 'sort', side: 0 });
        if (e.code === 'ArrowRight' || e.code === 'KeyD') this.sendAction({ kind: 'sort', side: 1 });
        return;
      }
      if (id === 'sneak-n-snore-olga' && (e.code === 'Space' || e.code === 'ArrowRight')) {
        this.sendAction({ kind: 'hold', down: true });
        return;
      }
      if (id === 'mikan-says' || id === 'piranha-rhythm-jam') {
        const m = { Digit1: '0', Digit2: '1', Digit3: '2', Digit4: '3' };
        if (e.code in m) this.sendAction({ kind: 'btn', id: m[e.code] });
        return;
      }
      if (id === 'look-away-camera') {
        const m = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
        if (e.code in m) this.sendAction({ kind: 'btn', id: m[e.code] });
        return;
      }
      if (id === 'beanstalk-bounce') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.sendAction({ kind: 'btn', id: '0' });
        else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') this.sendAction({ kind: 'btn', id: '1' });
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.sendAction({ kind: 'btn', id: '2' });
        return;
      }
      if (e.code === 'Space') {
        const cfg = getBonkPartyControlConfig(id, this.snap, this.myPlayerId);
        if (cfg.actionBtn) this.sendAction({ kind: 'btn', id: cfg.actionBtn.id });
        else if (cfg.bigTapBtn) this.sendAction({ kind: 'btn', id: cfg.bigTapBtn.id });
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (this.active && this.phase === 'play' && this.meta?.id === 'sneak-n-snore-olga') {
        if (e.code === 'Space' || e.code === 'ArrowRight') {
          this.sendAction({ kind: 'hold', down: false });
        }
      }
    });

    // Direct Canvas Tap / Drag (Aiming, Trace, Face-Warp pins!)
    const toNorm = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))),
        y: Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height))),
      };
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.active || this.phase !== 'play' || this.isTvHost) return;
      if (this.meta?.mode !== 'bonkparty') return;
      soundEngine.unlock();
      const pt = toNorm(e);

      if (this.meta.id === 'face-warp-live' && this.snap) {
        const rad = Math.min(this.w * 0.22, this.h * 0.34);
        const cx = this.w * 0.74;
        const cy = this.h * 0.52;
        const px = pt.x * this.w;
        const py = pt.y * this.h;
        const me = (this.snap.players || []).find((p) => p.id === this.myPlayerId);
        let bestIdx = -1;
        let bestD = 34;
        (this.snap.basePins || []).forEach((bp, i) => {
          const off = me?.offsets?.[i] || { dx: 0, dy: 0 };
          const bx = cx + (bp.x - 0.5 + off.dx) * rad * 2;
          const by = cy + (bp.y - 0.5 + off.dy) * rad * 2;
          const d = Math.hypot(px - bx, py - by);
          if (d < bestD) { bestD = d; bestIdx = i; }
        });
        this.faceDrag.activePin = bestIdx;
        return;
      }

      const cfg = getBonkPartyControlConfig(this.meta.id, this.snap, this.myPlayerId);
      if (cfg.tapAim || cfg.tapMove || cfg.bigTapBtn) {
        this.sendAction({ kind: 'tap', x: pt.x, y: pt.y });
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.active || this.phase !== 'play' || this.isTvHost) return;
      if (this.meta?.id === 'face-warp-live' && this.faceDrag.activePin >= 0 && this.snap) {
        const pt = toNorm(e);
        const rad = Math.min(this.w * 0.22, this.h * 0.34);
        const cx = this.w * 0.74;
        const cy = this.h * 0.52;
        const bp = this.snap.basePins?.[this.faceDrag.activePin];
        if (!bp) return;
        const dx = (pt.x * this.w - cx) / (rad * 2) - (bp.x - 0.5);
        const dy = (pt.y * this.h - cy) / (rad * 2) - (bp.y - 0.5);
        this.sendAction({ kind: 'pin', idx: this.faceDrag.activePin, dx, dy });
      }
    });

    const releasePin = () => { this.faceDrag.activePin = -1; };
    this.canvas.addEventListener('pointerup', releasePin);
    this.canvas.addEventListener('pointercancel', releasePin);
  }

  startIntro({ room, meta, snap, introMs, durationMs, myPlayerId, isTvHost, isHost }) {
    this.stop();
    this.active = true;
    this.phase = 'intro';
    this.room = room;
    this.meta = meta;
    this.snap = snap;
    this.myPlayerId = myPlayerId;
    this.isTvHost = Boolean(isTvHost);
    this.isHost = Boolean(isHost);
    this.introMs = introMs || 3800;
    this.introElapsed = 0;
    this.lastCdStep = 99;
    this.durationMs = durationMs || 35000;
    this.remainingSec = this.durationMs / 1000;
    this.outroData = null;
    this.ctrlKey = '';
    this.lateNightUiState = { lastKey: '' };
    this.juice.reset();
    this.keys.clear();
    this.stickVec = { dx: 0, dy: 0 };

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

    // Show Host Skip Intro button cleanly during intro
    if (this.isHost && this.els.skipIntroBtn) {
      this.els.skipIntroBtn.classList.remove('hidden');
    }

    soundEngine.bark(meta.star || 'alpaca', true);
    if (meta.id === 'bonk-attack') soundEngine.startFinaleGroove();
    else soundEngine.startGroove(1.05, meta.mode === 'latenight' ? 'latenight' : 'party');

    this._resize();
    this.lastTs = performance.now();
    this.raf = requestAnimationFrame((ts) => this._loop(ts));
  }

  startPlay({ meta, snap, durationMs }) {
    if (!this.active) return;
    this.phase = 'play';
    this.meta = meta || this.meta;
    if (snap) this.snap = snap;
    if (durationMs) this.durationMs = durationMs;
    this.els.skipIntroBtn?.classList.add('hidden');
    soundEngine.countdownTick(0);
    this.juice.punch(0, -6, 0.05, 6);
    this._syncControlsUI();
  }

  onTick({ snap, events, remainingSec }) {
    if (!this.active) return;
    this.snap = snap;
    if (typeof remainingSec === 'number') {
      this.remainingSec = remainingSec;
      const frac = Math.max(0, Math.min(1, (remainingSec * 1000) / Math.max(1000, this.durationMs)));
      if (this.els.timerFill) {
        this.els.timerFill.style.width = `${(frac * 100).toFixed(1)}%`;
        this.els.timerFill.classList.toggle('urgent', remainingSec < 6);
      }
      if (this.els.timerText) this.els.timerText.textContent = `${remainingSec.toFixed(1)}s`;
    }
    this._processEvents(events || []);
    if (this.phase === 'play') this._syncControlsUI();
  }

  startOutro({ room, snap, winners, headline, deltas, outroMs }) {
    if (!this.active) return;
    this.phase = 'outro';
    this.room = room || this.room;
    if (snap) this.snap = snap;
    this.outroElapsed = 0;
    this.outroData = { winners: winners || [], headline: headline || 'FINISH!!', deltas: deltas || {}, outroMs: outroMs || 3200 };
    this.els.skipIntroBtn?.classList.add('hidden');
    this.els.controlsLayer.innerHTML = '';
    this.els.controlsLayer.classList.add('hidden');
    this.els.lateNightLayer.innerHTML = '';
    this.els.lateNightLayer.classList.add('hidden');

    soundEngine.finishBuzzer();
    soundEngine.win();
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
    this.stickVec = { dx: 0, dy: 0 };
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
    for (const ev of events) {
      const px = typeof ev.x === 'number' ? ev.x * this.w : this.w * 0.5;
      const py = typeof ev.y === 'number' ? ev.y * this.h : this.h * 0.34;
      if (ev.word) {
        const col = ev.kind === 'ko' || ev.kind === 'screw' || ev.kind === 'wrong' ? PALETTE.magenta : PALETTE.yellow;
        this.juice.popWord(ev.word, px, py, col, 28);
      }
      switch (ev.kind) {
        case 'dash': soundEngine.dash(); this.juice.ring(px, py, PALETTE.cyan, 65); break;
        case 'cannon': soundEngine.cannon(); break;
        case 'jump': soundEngine.jump(); break;
        case 'bonk': soundEngine.bonk(); this.juice.punch(0, 6, 0.03, 7); break;
        case 'ko': soundEngine.slap(); soundEngine.fail(); this.juice.punch(0, 12, 0.07, 14); this.juice.burst(px, py, { count: 16, shape: 'star' }); break;
        case 'shutter': soundEngine.shutter(); this.juice.flash('#FFFFFF', 0.55); break;
        case 'splat': soundEngine.paintSplat(); this.juice.burst(px, py, { count: 14, shape: 'circle', colors: [ev.color || PALETTE.cyan] }); break;
        case 'mallet': soundEngine.mallet(); this.juice.punch(0, 10, 0.05, 10); break;
        case 'splash': soundEngine.splash(); break;
        case 'drum': soundEngine.drumPad(ev.padId || 0); break;
        case 'sneeze': soundEngine.sneeze(); this.juice.punch(0, 16, 0.1, 18); break;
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

    // SUPER BONK PARTY!! zero-typing tactile controls!
    this.els.lateNightLayer.classList.add('hidden');
    if (this.isTvHost) {
      this.els.controlsLayer.classList.add('hidden');
      return;
    }

    const cfg = getBonkPartyControlConfig(this.meta.id, this.snap, this.myPlayerId);
    const key = JSON.stringify(cfg);
    if (this.ctrlKey === key) return;
    this.ctrlKey = key;

    const layer = this.els.controlsLayer;
    layer.classList.remove('hidden');
    layer.innerHTML = '';

    if (cfg.statusNote) {
      layer.innerHTML = `<div class="bp-status-pill">${cfg.statusNote}</div>`;
      return;
    }

    if (cfg.bigTapBtn) {
      layer.innerHTML = `<button class="btn btn-big btn-${cfg.bigTapBtn.color} bp-giant-btn">${cfg.bigTapBtn.label}</button>`;
      layer.querySelector('.bp-giant-btn').addEventListener('pointerdown', (e) => {
        e.preventDefault();
        soundEngine.unlock();
        this.sendAction({ kind: 'btn', id: cfg.bigTapBtn.id });
      });
      return;
    }

    if (cfg.holdBtn) {
      layer.innerHTML = `<button class="btn btn-big btn-yellow bp-giant-btn">${cfg.holdBtn.label}</button>`;
      const btn = layer.querySelector('.bp-giant-btn');
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); soundEngine.unlock(); btn.classList.add('holding'); this.sendAction({ kind: 'hold', down: true }); });
      const end = () => { btn.classList.remove('holding'); this.sendAction({ kind: 'hold', down: false }); };
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointercancel', end);
      btn.addEventListener('pointerleave', end);
      return;
    }

    if (cfg.gridBtns) {
      layer.innerHTML = `<div class="bp-btn-grid">${cfg.gridBtns.map((b) => `<button class="btn bp-grid-btn" data-bid="${b.id}" style="background:${b.bg};color:#12101A">${b.label}</button>`).join('')}</div>`;
      layer.querySelectorAll('.bp-grid-btn').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          soundEngine.unlock();
          this.sendAction({ kind: 'btn', id: btn.dataset.bid });
        });
      });
      return;
    }

    if (cfg.stick) {
      layer.innerHTML = `
        <div class="bp-pad-row">
          <div class="bp-stick-zone" id="bp-stick">
            <div class="bp-stick-knob" id="bp-knob">🕹️</div>
          </div>
          ${cfg.actionBtn ? `<button class="btn btn-big btn-${cfg.actionBtn.color} bp-act-btn">${cfg.actionBtn.label}</button>` : '<div class="bp-key-hint">WASD / ARROWS / DRAG</div>'}
        </div>`;

      const stick = layer.querySelector('#bp-stick');
      const knob = layer.querySelector('#bp-knob');
      let activePid = null;
      const updateStick = (e) => {
        const r = stick.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const maxR = r.width * 0.36;
        let dx = (e.clientX - cx) / maxR;
        let dy = (e.clientY - cy) / maxR;
        const len = Math.hypot(dx, dy);
        if (len > 1) { dx /= len; dy /= len; }
        this.stickVec = { dx, dy };
        knob.style.transform = `translate(${(dx * maxR).toFixed(1)}px, ${(dy * maxR).toFixed(1)}px)`;
      };
      stick.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        soundEngine.unlock();
        activePid = e.pointerId;
        stick.setPointerCapture?.(e.pointerId);
        updateStick(e);
      });
      stick.addEventListener('pointermove', (e) => { if (activePid === e.pointerId) updateStick(e); });
      const endStick = () => {
        activePid = null;
        this.stickVec = { dx: 0, dy: 0 };
        knob.style.transform = 'translate(0px, 0px)';
      };
      stick.addEventListener('pointerup', endStick);
      stick.addEventListener('pointercancel', endStick);

      layer.querySelector('.bp-act-btn')?.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        soundEngine.unlock();
        this.sendAction({ kind: 'btn', id: cfg.actionBtn.id });
      });
    }
  }

  _pumpMovement(now) {
    if (this.phase !== 'play' || this.isTvHost || this.meta?.mode !== 'bonkparty') return;
    if (now - this.lastMoveSentAt < 50) return;

    let kx = 0;
    let ky = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) kx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) kx += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) ky -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) ky += 1;

    const dx = Math.abs(this.stickVec.dx) > 0.05 ? this.stickVec.dx : kx;
    const dy = Math.abs(this.stickVec.dy) > 0.05 ? this.stickVec.dy : ky;
    if (Math.abs(dx - this.lastSentDx) > 0.03 || Math.abs(dy - this.lastSentDy) > 0.03 || Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
      this.lastMoveSentAt = now;
      this.lastSentDx = dx;
      this.lastSentDy = dy;
      this.sendAction({ kind: 'move', dx: +dx.toFixed(2), dy: +dy.toFixed(2) });
    }
  }

  _loop(ts) {
    if (!this.active) return;
    this._resize();
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    const t = ts * 0.001;
    this.juice.step(rawDt);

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
      this._pumpMovement(ts);
    } else if (this.phase === 'outro') {
      this.outroElapsed += rawDt;
    }

    const g = this.g;
    g.save();
    g.scale(this.dpr, this.dpr);
    g.clearRect(0, 0, this.w, this.h);

    // Smooth establishing camera zoom during live-scene pre-roll intro!
    if (this.phase === 'intro') {
      const p = Math.min(1, this.introElapsed / Math.max(1, this.introMs));
      const zoom = 1.07 - p * 0.07;
      g.translate(this.w / 2, this.h / 2);
      g.scale(zoom, zoom);
      g.translate(-this.w / 2, -this.h / 2);
    }

    this.juice.applyCamera(g, this.w, this.h);

    if (this.meta?.mode === 'bonkparty') {
      renderBonkPartyCanvas(g, this.w, this.h, t, this.snap, this.meta, this.myPlayerId, this.faceDrag);
    } else {
      renderLateNightBackdrop(g, this.w, this.h, t, this.snap, this.meta);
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

    // Channel 88 Lower-Third Broadcast Game Card!
    const cardH = Math.min(144, h * 0.36);
    const cardY = h - cardH - 12;
    g.save();
    g.fillStyle = 'rgba(22, 16, 38, 0.92)';
    g.strokeStyle = PALETTE.yellow;
    g.lineWidth = 4.5;
    g.beginPath();
    g.roundRect(14, cardY, w - 28, cardH, 18);
    g.fill();
    g.stroke();

    // Mode Badge + Title + Visual Objective + Controls Strip
    const isParty = meta.mode === 'bonkparty';
    SCENES.drawComicPill(
      g,
      isParty ? '🎲 SUPER BONK PARTY!!' : '🎙️ LATE NIGHT BONK!!',
      138,
      cardY + 4,
      isParty ? PALETTE.mint : PALETTE.magenta,
      isParty ? PALETTE.ink : PALETTE.cream,
      12,
      -0.02
    );

    SCENES.drawCelText(g, meta.title || 'SHOWTIME!!', w * 0.5, cardY + 38, Math.min(28, w * 0.055), PALETTE.yellow);
    SCENES.drawCelText(g, (meta.objective || meta.tagline || '').slice(0, 62), w * 0.5, cardY + 72, Math.min(14, w * 0.03), PALETTE.cream);
    SCENES.drawComicPill(g, meta.controlsIcon || '🎮 GET READY!', w * 0.5, cardY + cardH - 24, PALETTE.cyan, PALETTE.ink, Math.min(13, w * 0.03), 0);

    // Co-host Alfonso or Mikan popping in with hype quip!
    const hostCast = isParty ? 'calico' : 'alpaca';
    drawCastPuppet(g, hostCast, 'hyped', 62, cardY - 12, Math.min(104, w * 0.2), {
      sticker: true,
      armWave: t * 12,
      speech: (meta.hostQuip || 'GET READY!!').slice(0, 42),
      speechSide: 'right',
    });

    // Final 1.8s kinetic 3... 2... 1... center countdown!
    if (remMs <= 1800) {
      const step = remMs > 1200 ? 3 : remMs > 600 ? 2 : 1;
      const localP = ((1800 - remMs) % 600) / 600;
      const sc = localP < 0.25 ? 2.0 - localP * 3.4 : 1.15 - localP * 0.15;
      const cols = { 3: PALETTE.cyan, 2: PALETTE.yellow, 1: PALETTE.tangerine };
      g.save();
      g.translate(w * 0.5, h * 0.36);
      g.scale(sc, sc);
      g.rotate(step % 2 === 0 ? 0.07 : -0.07);
      SCENES.drawCelText(g, String(step), 0, 0, Math.min(116, Math.min(w, h) * 0.28), cols[step] || PALETTE.yellow);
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

    // Golden Studio Spotlight cone behind winner!
    g.fillStyle = 'rgba(255, 224, 51, 0.18)';
    g.beginPath();
    g.moveTo(w * 0.42, 0);
    g.lineTo(w * 0.58, 0);
    g.lineTo(w * 0.85, h);
    g.lineTo(w * 0.15, h);
    g.closePath();
    g.fill();

    // Big FINISH!! / Headline Banner
    SCENES.drawCelText(g, 'FINISH!!', w * 0.5, h * 0.15, Math.min(54, w * 0.11), PALETTE.yellow);
    SCENES.drawComicPill(g, (out.headline || 'ROUND COMPLETE!!').slice(0, 46), w * 0.5, h * 0.27, PALETTE.cyan, PALETTE.ink, Math.min(16, w * 0.036), -0.015);

    // Cast puppets reacting right in the live outro scene with floating point-delta badges!
    const count = Math.max(1, pls.length);
    pls.forEach((p, idx) => {
      const isWin = winners.has(p.id);
      const px = w * ((idx + 0.5) / count);
      const bounce = isWin ? Math.abs(Math.sin(t * 10)) * 22 : 0;
      const py = h * (isWin ? 0.58 : 0.68) - bounce;
      const sz = Math.min(isWin ? 114 : 84, (w / Math.max(3, count)) * 0.78);

      drawCastPuppet(g, p.castId, isWin ? 'hyped' : 'shocked', px, py, sz, {
        sticker: true,
        armWave: isWin ? t * 14 : 0,
        rot: isWin ? 0 : Math.sin(t * 16 + idx) * 0.08,
        label: p.name.slice(0, 10),
      });

      if (isWin) {
        SCENES.drawComicPill(g, '👑 WINNER!!', px, py - sz * 0.62, PALETTE.yellow, PALETTE.ink, 12, -0.04);
      }

      const dRec = out.deltas?.[p.id];
      if (dRec) {
        const deltaStr = dRec.total >= 0 ? `+${dRec.total} PTS` : `${dRec.total} PTS`;
        const floatY = py + sz * 0.62 - Math.min(14, this.outroElapsed * 12);
        SCENES.drawCelText(g, deltaStr, px, floatY, 16, dRec.total >= 0 ? PALETTE.mint : PALETTE.magenta);
        if (dRec.tags?.[0]) {
          SCENES.drawCelText(g, dRec.tags[0].slice(0, 18), px, floatY + 20, 11, PALETTE.yellow);
        }
      }
    });
    g.restore();
  }
}
