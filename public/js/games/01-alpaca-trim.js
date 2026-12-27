import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 01: ALPACA TRIM! ("SHAVE IT!")
 * Scrub buzzing barber clippers across panicked Alfonso's giant exploding wool afro
 * before the live TV camera switches ON AIR!
 */
const scalingSpec = {
  id: 'alpaca-trim',
  control: 'scrub',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      puffCount: DS.stepLvl(l, [10, 12, 14, 16, 18, 20, 22, 24, 26, 28]),
      brushExtra: DS.lerpLvl(l, 42, 24),
      movingPuffs: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return DS.lerpLvl(lvl, 0.7, 1.35);
  },
};

export const alpacaTrim = {
  id: 'alpaca-trim',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const w0 = ctx.w;
    const h0 = ctx.h;
    const puffCount = pCfg.puffCount;
    const puffs = [];
    const headCx = 0.5;
    const headCy = 0.34;
    const spreadX = Math.min(0.24, 128 / Math.max(320, w0));
    const spreadY = Math.min(0.18, 92 / Math.max(320, h0));

    for (let i = 0; i < puffCount; i++) {
      const ang = (i / puffCount) * Math.PI * 2 + (i % 2) * 0.25;
      const dist = 0.25 + (i % 3) * 0.36;
      puffs.push({
        nx: headCx + Math.cos(ang) * spreadX * dist,
        ny: headCy + Math.sin(ang) * spreadY * dist,
        r: 28 + (i % 4) * 5,
        shaved: false,
        wobble: rng() * 6.28,
      });
    }

    let shavedCount = 0;
    let clipperX = w0 * 0.72;
    let clipperY = h0 * 0.52;
    let buzzing = false;
    let done = false;
    const bounce = ctx.spring(1, 320, 14);
    let lastSnipAt = 0;

    function trimAt(x, y, w, h) {
      if (done) return;
      clipperX = x;
      clipperY = y;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const hitPad = pCfg.brushExtra * DS.viewportScale(w, h).s;
      for (const p of puffs) {
        if (p.shaved) continue;
        const px = p.nx * w;
        const py = p.ny * h;
        if (Math.hypot(x - px, y - py) < p.r + hitPad) {
          p.shaved = true;
          shavedCount++;
          bounce.impulse(4.8);
          ctx.juice.burst(px, py, {
            count: 7,
            shape: 'wool',
            colors: ['#FFFFFF', '#FFF2D6', '#E8D9C0'],
            speed: 240,
            size: 13,
          });
          if (now - lastSnipAt > 75) {
            lastSnipAt = now;
            ctx.sound.snip();
            const word = ctx.words.snip[shavedCount % ctx.words.snip.length];
            ctx.juice.popWord(word, px, py - 14, ctx.palette.yellow, 24);
            ctx.juice.punch((Math.random() - 0.5) * 8, -4, 0.02, 5);
          }
          const pct = (shavedCount / puffCount) * 100;
          ctx.progress(pct);
          if (shavedCount >= puffCount) {
            done = true;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(3, ctx.palette.yellow);
            ctx.juice.popWord('FABULOUS!!', w * 0.5, h * 0.25, ctx.palette.mint, 38);
            ctx.complete(true, 120);
          }
        }
      }
    }

    return {
      _debugState: () => ({ puffs, shavedCount, puffCount, done }),
      onPointerDown(x, y) {
        buzzing = true;
        trimAt(x, y, ctx.w, ctx.h);
      },
      onPointerMove(x, y, _dx, _dy, down) {
        clipperX = x;
        clipperY = y;
        buzzing = down;
        if (down) trimAt(x, y, ctx.w, ctx.h);
      },
      onPointerUp() {
        buzzing = false;
      },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          const next = puffs.find((p) => !p.shaved);
          if (next) trimAt(next.nx * ctx.w, next.ny * ctx.h, ctx.w, ctx.h);
        }
      },
      update(dt, t) {
        bounce.step(dt);
        if (pCfg.movingPuffs && !done) {
          for (const p of puffs) {
            if (!p.shaved) p.nx += Math.sin(t * 6 + p.wobble) * 0.04 * dt;
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawNewsroom(g, w, h, t);

        // Flashing REC ● LIVE tally top-left
        const recBlink = Math.sin(t * 9) > 0;
        ctx.scenes.drawComicPill(
          g,
          done ? '● ON AIR!!' : recBlink ? '● LIVE IN 3s!' : '○ STAND BY',
          w < 460 ? 96 : 114,
          30,
          done ? ctx.palette.mint : ctx.palette.magenta,
          done ? ctx.palette.ink : ctx.palette.cream,
          13
        );

        // Progress badge top-right
        const left = puffCount - shavedCount;
        ctx.scenes.drawComicPill(
          g,
          done ? 'SPARKLING!' : `WOOL LEFT: ${left}`,
          w - (w < 460 ? 92 : 108),
          30,
          ctx.palette.yellow,
          ctx.palette.ink,
          13,
          0.03
        );

        // Giant Alfonso the Alpaca starring center stage!
        const b = bounce.v;
        const puppetSize = Math.min(w * 0.56, h * 0.58, 250);
        const expr = done ? 'smug' : left <= 4 ? 'shocked' : 'panic';
        const shakeX = done ? 0 : Math.sin(t * 36) * (buzzing ? 4 : 1.5);
        ctx.drawPuppet(g, 'alpaca', expr, w * 0.5 + shakeX, h * 0.62, puppetSize, {
          sx: 1 + (b - 1) * 0.14,
          sy: 1 - (b - 1) * 0.12,
          armWave: done ? t * 6 : t * 18,
        });

        // Sculpted cel-shaded wool afro clouds covering Alfonso's head!
        for (const p of puffs) {
          if (p.shaved) continue;
          const px = p.nx * w + Math.sin(t * 5 + p.wobble) * 3;
          const py = p.ny * h + Math.cos(t * 4.2 + p.wobble) * 2.5;
          g.save();
          g.translate(px, py);
          g.fillStyle = '#FFFDF7';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.2;
          g.beginPath();
          g.arc(-p.r * 0.34, 4, p.r * 0.68, 0, Math.PI * 2);
          g.arc(p.r * 0.34, 4, p.r * 0.66, 0, Math.PI * 2);
          g.arc(0, -p.r * 0.25, p.r * 0.76, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          // Soft wool cel highlight
          g.fillStyle = '#EDE0CE';
          g.beginPath();
          g.arc(p.r * 0.16, p.r * 0.14, p.r * 0.38, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }

        // Draw Alfonso's speech bubble ON TOP of wool so it's 100% readable & unclipped!
        const speechText = done ? 'LOOKING SHARP!!' : left < puffCount / 2 ? 'MY POMPADOUR!!' : 'BUZZ IT OFF!!';
        ctx.drawSpeech(g, speechText, w * 0.5, h * 0.84, 'center');

        // Sparkle crown when completely shaved!
        if (done) {
          for (let i = 0; i < 4; i++) {
            const sx = w * 0.5 + Math.cos(t * 4 + i * 1.57) * 76;
            const sy = h * 0.34 + Math.sin(t * 4 + i * 1.57) * 26;
            ctx.scenes.drawCelText(g, '✦', sx, sy, 28, ctx.palette.yellow);
          }
        }

        // Buzzing illustrated chrome barber clippers!
        const jx = buzzing ? (Math.random() - 0.5) * 6 : 0;
        const jy = buzzing ? (Math.random() - 0.5) * 6 : 0;
        ctx.drawProp(g, 'clippers', clipperX + jx, clipperY + jy, 92, 92, buzzing ? -0.22 : 0.08);

        if (!done && shavedCount === 0) {
          ctx.scenes.drawCelText(g, 'RUB / SCRUB THE WOOL!', w * 0.5, h * 0.91, 18, ctx.palette.yellow);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(shavedCount >= Math.ceil(puffCount * 0.85), 0);
        }
      },
      destroy() {},
    };
  },
};
