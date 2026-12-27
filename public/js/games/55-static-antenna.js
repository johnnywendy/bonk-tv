import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 55: FIX THE SIGNAL! ("TUNE ANTENNA!")
 * Channel 88 is fuzzing out in snow static!
 * Drag/slide the rooftop rabbit-ear antenna dial until the broadcast locks crisp 100% HD and hold!
 */
const scalingSpec = {
  id: 'static-antenna',
  control: 'antenna-tune',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      tol: DS.lerpLvl(l, 0.15, 0.068),
      driftSpeed: DS.lerpLvl(l, 0.0, 0.24),
      holdSec: DS.lerpLvl(l, 0.58, 0.42),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return 0.55 + scalingSpec.params(lvl).holdSec;
  },
};

export const staticAntenna = {
  id: 'static-antenna',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let targetPos = 0.26 + rng() * 0.48;
    let driftDir = rng() > 0.5 ? 1 : -1;
    let dialPos = targetPos > 0.5 ? 0.08 : 0.92;
    let holdT = 0;
    let done = false;
    let won = false;
    const keys = { l: false, r: false };

    function setDialFromX(x, w) {
      if (done) return;
      dialPos = Math.max(0.05, Math.min(0.95, x / Math.max(1, w)));
    }

    return {
      _debugState: () => ({ dialPos, targetPos, tol: p.tol, holdT, holdSec: p.holdSec, done, won }),
      onPointerDown(x) { setDialFromX(x, ctx.w); },
      onPointerMove(x, _y, _dx, _dy, down) { if (down) setDialFromX(x, ctx.w); },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = true;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = true;
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = false;
      },
      update(dt) {
        if (done) return;
        if (keys.l) dialPos = Math.max(0.05, dialPos - 0.85 * dt);
        if (keys.r) dialPos = Math.min(0.95, dialPos + 0.85 * dt);

        if (p.driftSpeed > 0) {
          targetPos += driftDir * p.driftSpeed * dt;
          if (targetPos > 0.76) { targetPos = 0.76; driftDir = -1; }
          if (targetPos < 0.24) { targetPos = 0.24; driftDir = 1; }
        }

        const err = Math.abs(dialPos - targetPos);
        const signal = Math.max(0, 1 - err / 0.45);
        if (err <= p.tol) {
          holdT += dt;
          ctx.progress(Math.min(99, 60 + (holdT / p.holdSec) * 40));
          if (holdT >= p.holdSec) {
            done = true;
            won = true;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(3, ctx.palette.cyan);
            ctx.juice.popWord('4K CRYSTAL HD!! 📺', ctx.w * 0.5, ctx.h * 0.45, ctx.palette.mint, 34);
            ctx.complete(true, 145);
          }
        } else {
          holdT = Math.max(0, holdT - dt * 1.4);
          ctx.progress(Math.round(signal * 55));
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawNeonRooftop(g, w, h, t);

        const err = Math.abs(dialPos - targetPos);
        const locked = !done && err <= p.tol;
        const quality = Math.max(0, Math.min(100, Math.round((1 - err / 0.5) * 100)));

        ctx.scenes.drawComicPill(
          g,
          won ? 'SIGNAL 100% HD!!' : locked ? '📡 LOCKED! HOLD IT! 📡' : `SLIDE TO TUNE SIGNAL: ${quality}%`,
          w * 0.5,
          28,
          won || locked ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        // Retro Channel 88 CRT TV with rotating Rabbit-Ear Antennas!
        const tvW = Math.min(300, w - 56);
        const tvH = Math.min(186, h * 0.42);
        const tvX = w * 0.5 - tvW / 2;
        const tvY = h * 0.36;
        const antAng = (dialPos - 0.5) * 1.4;

        g.save();
        g.strokeStyle = '#DCE6F2';
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(w * 0.5, tvY);
        g.lineTo(w * 0.5 + Math.sin(antAng - 0.45) * 76, tvY - Math.cos(antAng - 0.45) * 76);
        g.moveTo(w * 0.5, tvY);
        g.lineTo(w * 0.5 + Math.sin(antAng + 0.45) * 76, tvY - Math.cos(antAng + 0.45) * 76);
        g.stroke();

        g.fillStyle = '#2B2342';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(tvX, tvY, tvW, tvH, 18);
        g.fill();
        g.stroke();

        // TV Screen showing Alfonso clearing out of static snow!
        g.fillStyle = locked || won ? '#1B3A6B' : '#252538';
        g.beginPath();
        g.roundRect(tvX + 14, tvY + 14, tvW - 28, tvH - 28, 12);
        g.fill();
        g.stroke();

        ctx.drawPuppet(g, 'alpaca', won || locked ? 'hyped' : 'shocked', w * 0.5, tvY + tvH * 0.54, tvH * 0.72);

        // Static snow overlay inversely proportional to signal quality!
        const staticAmt = won ? 0 : Math.min(0.85, (err / 0.42) * 0.85);
        if (staticAmt > 0.05) {
          g.fillStyle = `rgba(255, 255, 255, ${staticAmt * 0.5})`;
          for (let i = 0; i < 36; i++) {
            const sx = tvX + 18 + ((i * 53 + Math.floor(t * 240)) % (tvW - 44));
            const sy = tvY + 18 + ((i * 29 + Math.floor(t * 170)) % (tvH - 44));
            g.fillRect(sx, sy, 10, 4);
          }
        }
        g.restore();

        // Bottom Slider Track with Signal Hint!
        const barW = Math.min(340, w - 44);
        const barX = (w - barW) / 2;
        const barY = h - 46;
        g.save();
        g.fillStyle = ctx.palette.plum950;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(barX, barY - 12, barW, 24, 12);
        g.fill();
        g.stroke();
        // Knob
        const kx = barX + dialPos * barW;
        g.fillStyle = locked ? ctx.palette.mint : ctx.palette.yellow;
        g.beginPath();
        g.arc(kx, barY, 18, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(Math.abs(dialPos - targetPos) <= p.tol, 0);
        }
      },
      destroy() {},
    };
  },
};
