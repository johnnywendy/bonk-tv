import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 38: TIGHTROPE GOAT! ("BALANCE WIRE!")
 * Balance Rocco the Daredevil Goat on a unicycle across a studio high-wire!
 * Tap LEFT or RIGHT side of the screen (or Arrow keys) to counter-tilt against swaying spotlights!
 */
const scalingSpec = {
  id: 'unicycle-wire',
  control: 'wire-balance',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      swayForce: DS.lerpLvl(l, 1.0, 2.35),
      gravity: DS.lerpLvl(l, 2.4, 4.4),
      counterForce: DS.lerpLvl(l, 5.4, 7.2),
      maxTilt: DS.lerpLvl(l, 1.05, 0.76),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return Math.max(2.1, DS.computeDurationSec(6000, lvl) - 0.35);
  },
};

export const unicycleWire = {
  id: 'unicycle-wire',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const biasDir = rng() > 0.5 ? 1 : -1;
    let tilt = biasDir * DS.lerpLvl(ctx.difficulty, 0.18, 0.34);
    let tiltVel = biasDir * DS.lerpLvl(ctx.difficulty, 0.15, 0.42);
    let holdDir = 0; // -1 left, +1 right
    let progressX = 0; // 0..1 across wire
    let survived = 0;
    const goalSec = Math.max(2.1, (ctx.durationSec || 5.6) - 0.35);
    let done = false;
    let won = false;
    let fell = false;
    const keys = { l: false, r: false };

    return {
      _debugState: () => ({ tilt, tiltVel, maxTilt: p.maxTilt, survived, goalSec, done, won }),
      onPointerDown(x) { holdDir = x < ctx.w * 0.5 ? -1 : 1; },
      onPointerMove(x, _y, _dx, _dy, down) { if (down) holdDir = x < ctx.w * 0.5 ? -1 : 1; },
      onPointerUp() { holdDir = 0; },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = true;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = true;
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = false;
      },
      update(dt, t) {
        if (done) return;
        const input = keys.l ? -1 : keys.r ? 1 : holdDir;
        const sway = biasDir * 0.55 + Math.sin(t * (2.6 + ctx.difficulty * 0.28) + ctx.seed) * p.swayForce;
        tiltVel += (Math.sin(tilt) * p.gravity + sway + input * p.counterForce) * dt;
        tiltVel *= Math.exp(-2.1 * dt);
        tilt += tiltVel * dt;

        survived += dt;
        progressX = Math.min(1, survived / goalSec);
        ctx.progress(Math.min(98, progressX * 100));

        if (Math.abs(tilt) > p.maxTilt) {
          done = true;
          fell = true;
          ctx.sound.bonk();
          ctx.juice.mangaFlash(2, ctx.palette.magenta);
          ctx.juice.popWord('WHOAAA!! 🐐', ctx.w * 0.5, ctx.h * 0.52, ctx.palette.magenta, 36);
          ctx.complete(false, 0);
          return;
        }
        if (survived >= goalSec) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.popWord('HIGH-WIRE HERO!!', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.yellow, 36);
          ctx.complete(true, 145);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawStuntArena(g, w, h, t);

        const hint = tilt > 0.2 ? '◀ TAP LEFT TO LEVEL!' : tilt < -0.2 ? 'TAP RIGHT TO LEVEL! ▶' : 'TAP LEFT / RIGHT TO BALANCE!';
        ctx.scenes.drawComicPill(
          g,
          fell ? 'SAFETY NET!!' : won ? 'CIRCUS LEGEND!!' : hint,
          w * 0.5,
          28,
          fell ? ctx.palette.magenta : won ? ctx.palette.mint : ctx.palette.yellow,
          fell ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // High-wire steel cable stretching across arena!
        const wy = h * 0.72;
        g.save();
        g.strokeStyle = '#DCE6F2';
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(0, wy);
        g.quadraticCurveTo(w * 0.5, wy + 16, w, wy);
        g.stroke();
        g.restore();

        // Rocco on a bright neon unicycle + long balance pole!
        const rx = w * (0.2 + progressX * 0.6);
        const ry = wy - 4;
        g.save();
        g.translate(rx, ry);
        // Unicycle wheel
        g.fillStyle = ctx.palette.tangerine;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.arc(0, -18, 22, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = ctx.palette.yellow;
        g.beginPath();
        g.arc(0, -18, 8, 0, Math.PI * 2);
        g.fill();

        g.rotate(tilt);
        // Balance pole with flaming tips
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 10;
        g.beginPath();
        g.moveTo(-110, -70);
        g.lineTo(110, -70);
        g.stroke();
        g.strokeStyle = ctx.palette.cyan;
        g.lineWidth = 4;
        g.stroke();
        ctx.drawPuppet(g, 'goat', fell ? 'shocked' : won ? 'hyped' : Math.abs(tilt) > 0.45 ? 'panic' : 'smug', 0, -78, 108, { armWave: t * 14 });
        g.restore();

        // Left / Right tactile tap zone hints
        if (!done) {
          ctx.scenes.drawComicPill(g, '◀ TILT L', 78, h - 30, ctx.palette.cyan, ctx.palette.ink, 13, 0);
          ctx.scenes.drawComicPill(g, 'TILT R ▶', w - 78, h - 30, ctx.palette.yellow, ctx.palette.ink, 13, 0);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(!fell, 80);
        }
      },
      destroy() {},
    };
  },
};
