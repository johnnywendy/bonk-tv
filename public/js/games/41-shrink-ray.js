import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 41: UN-SHRINK ALFONSO! ("STOP AT 100%!")
 * Dr. Squeaks accidentally shrunk Alfonso to bug-size!
 * Tap when the pulsing Size Dial sweeps right into the green 100% zone!
 */
const scalingSpec = {
  id: 'shrink-ray',
  control: 'dial-stop',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      sweepSpeed: DS.lerpLvl(l, 1.55, 3.85),
      zoneHalfWidth: DS.lerpLvl(l, 0.16, 0.068),
      speedPulse: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return 0.7 / scalingSpec.params(lvl).sweepSpeed;
  },
};

export const shrinkRay = {
  id: 'shrink-ray',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let phase = rng() > 0.5 ? -1.1 : 1.1; // starts off-center
    let dial = 0.2; // 0..1 (target is 0.5 = 100%!)
    let done = false;
    let won = false;
    let resultKind = ''; // ant | giant | perfect

    function fireRay() {
      if (done) return;
      done = true;
      const err = Math.abs(dial - 0.5);
      if (err <= p.zoneHalfWidth) {
        won = true;
        resultKind = 'perfect';
        ctx.sound.zap();
        ctx.sound.airhorn();
        ctx.juice.mangaFlash(3, ctx.palette.mint);
        ctx.juice.popWord('100% ALFONSO!!', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.mint, 36);
        ctx.progress(100);
        ctx.complete(true, Math.round((1 - err / p.zoneHalfWidth) * 150));
      } else {
        won = false;
        resultKind = dial < 0.5 ? 'ant' : 'giant';
        ctx.sound.bonk();
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord(resultKind === 'ant' ? 'TOO TINY!! 🐜' : 'GODZILLA ALPACA!! 🦖', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.magenta, 32);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ dial, target: 0.5, halfW: p.zoneHalfWidth, inZone: !done && Math.abs(dial - 0.5) <= p.zoneHalfWidth, done, won }),
      onPointerDown() { fireRay(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') fireRay(); },
      update(dt, t) {
        if (done) return;
        const mult = p.speedPulse ? 1 + 0.28 * Math.sin(t * 6.5) : 1;
        phase += p.sweepSpeed * mult * dt;
        dial = 0.5 + Math.sin(phase) * 0.46;
        ctx.progress(Math.round((1 - Math.abs(dial - 0.5) * 2) * 80));
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawChaosLab(g, w, h, t);

        const inZone = !done && Math.abs(dial - 0.5) <= p.zoneHalfWidth;
        const pctSize = Math.round(dial * 200);
        ctx.scenes.drawComicPill(
          g,
          won ? 'NORMAL SIZE RESTORED!!' : done ? (resultKind === 'ant' ? 'MICRO-ALFONSO!!' : 'MEGA-ALFONSO!!') : inZone ? '⚡ TAP NOW! 100%! ⚡' : `SIZE DIAL: ${pctSize}%`,
          w * 0.5,
          28,
          won || inZone ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // Dr. Squeaks aiming the Shrink-O-Matic Ray from left!
        ctx.drawPuppet(g, 'mouse', won ? 'hyped' : done ? 'shocked' : 'smug', w * 0.18, h * 0.56, 120, { armWave: t * 12 });

        // Neon Shrink Ray Beam shooting at Alfonso!
        g.save();
        g.strokeStyle = inZone ? ctx.palette.mint : ctx.palette.cyan;
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(w * 0.28, h * 0.54);
        g.lineTo(w * 0.62, h * 0.54);
        g.stroke();
        g.restore();

        // Scaling Alfonso!
        const alSize = Math.max(36, Math.min(240, 36 + dial * 204));
        ctx.drawPuppet(g, 'alpaca', won ? 'happy' : done ? 'shocked' : 'panic', w * 0.62, h * 0.54, alSize, {
          armWave: t * 14,
        });

        // Horizontal Size Dial Bar at bottom!
        const bw = Math.min(340, w - 44);
        const bx = (w - bw) / 2;
        const by = h - 54;
        g.save();
        g.fillStyle = ctx.palette.plum950;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(bx, by, bw, 30, 12);
        g.fill();
        g.stroke();

        // Green 100% sweet spot
        const zx = bx + (0.5 - p.zoneHalfWidth) * bw;
        const zw = p.zoneHalfWidth * 2 * bw;
        g.fillStyle = ctx.palette.mint;
        g.fillRect(zx, by + 4, zw, 22);

        // Sweeping needle
        const nx = bx + dial * bw;
        g.fillStyle = ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(nx - 7, by - 6, 14, 42, 6);
        g.fill();
        g.stroke();
        g.restore();
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(false, 0);
        }
      },
      destroy() {},
    };
  },
};
