import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 37: PLATE SPIN PANIC! ("SPIN PLATES!")
 * 3-6 wobbling porcelain plates spin on tall bamboo poles!
 * Tap or scrub any pole turning red before its plate crashes to the floor!
 */
const scalingSpec = {
  id: 'plate-spinner',
  control: 'plate-spin',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      plateCount: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      drainRate: DS.lerpLvl(l, 0.24, 0.56),
      boostAmt: DS.lerpLvl(l, 0.55, 0.44),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return Math.max(2.1, DS.computeDurationSec(6200, lvl) - 0.35);
  },
};

export const plateSpinner = {
  id: 'plate-spinner',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const plates = Array.from({ length: p.plateCount }, (_, i) => ({
      id: i,
      nx: (i + 0.5) / p.plateCount,
      spin: 0.55 + rng() * 0.35, // 0 = smash!, 1 = full speed
      drainMul: 0.85 + rng() * 0.38,
      spring: ctx.spring(1, 320, 12),
    }));
    let survived = 0;
    const goalSec = Math.max(2.1, (ctx.durationSec || 5.8) - 0.35);
    let done = false;
    let won = false;
    let broken = false;

    function spinPole(idx) {
      if (done || !plates[idx]) return;
      const pl = plates[idx];
      pl.spin = Math.min(1, pl.spin + p.boostAmt);
      pl.spring.impulse(8);
      ctx.sound.pop(1.0 + pl.spin * 0.4);
      ctx.juice.burst(pl.nx * ctx.w, ctx.h * 0.32, { count: 8, shape: 'star', colors: [ctx.palette.cyan, ctx.palette.yellow], speed: 180, size: 9 });
    }

    return {
      _debugState: () => ({ plates, survived, goalSec, done, won }),
      onPointerDown(x) {
        if (done) return;
        let best = 0;
        let bestD = Infinity;
        for (let i = 0; i < plates.length; i++) {
          const d = Math.abs(x - plates[i].nx * ctx.w);
          if (d < bestD) { bestD = d; best = i; }
        }
        spinPole(best);
      },
      onPointerMove(x, _y, _dx, _dy, down) {
        if (!down || done) return;
        for (let i = 0; i < plates.length; i++) {
          if (Math.abs(x - plates[i].nx * ctx.w) < ctx.w / (plates.length * 2.4)) {
            if (plates[i].spin < 0.85) spinPole(i);
          }
        }
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5 };
        if (code in map && plates[map[code]]) spinPole(map[code]);
        else if (code === 'Space') {
          let low = 0;
          for (let i = 1; i < plates.length; i++) if (plates[i].spin < plates[low].spin) low = i;
          spinPole(low);
        }
      },
      update(dt) {
        for (const pl of plates) pl.spring.step(dt);
        if (done) return;
        survived += dt;
        ctx.progress(Math.min(98, (survived / goalSec) * 100));

        for (const pl of plates) {
          pl.spin -= p.drainRate * pl.drainMul * dt;
          if (pl.spin <= 0) {
            pl.spin = 0;
            done = true;
            broken = true;
            ctx.sound.bonk();
            ctx.juice.mangaFlash(2, ctx.palette.magenta);
            ctx.juice.popWord('CRASH!! 🍽️', pl.nx * ctx.w, ctx.h * 0.5, ctx.palette.magenta, 36);
            ctx.complete(false, 0);
            return;
          }
        }

        if (survived >= goalSec) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.popWord('VAUDEVILLE PRO!!', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.yellow, 36);
          ctx.complete(true, 145);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawTheaterBalcony(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          broken ? 'PLATE SHATTERED!!' : won ? 'ZERO CRASHES!!' : 'TAP / SCRUB WOBBLING RED PLATES!',
          w * 0.5,
          28,
          broken ? ctx.palette.magenta : won ? ctx.palette.mint : ctx.palette.yellow,
          broken ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const poleTop = h * 0.34;
        const poleBot = h * 0.82;
        for (const pl of plates) {
          const px = w * (0.08 + pl.nx * 0.84);
          const danger = pl.spin < 0.35;
          const wobble = (1 - pl.spin) * 0.52 * Math.sin(t * (14 + (1 - pl.spin) * 18) + pl.id);

          // Bamboo pole
          g.save();
          g.strokeStyle = danger ? ctx.palette.magenta : '#D9A760';
          g.lineWidth = 8;
          g.beginPath();
          g.moveTo(px, poleBot);
          g.quadraticCurveTo(px + wobble * 26, (poleTop + poleBot) / 2, px + wobble * 42, poleTop);
          g.stroke();
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.stroke();
          g.restore();

          // Spinning porcelain plate!
          const plateW = Math.min(104, (w / plates.length) * 0.92);
          ctx.drawProp(g, 'plate', px + wobble * 42, poleTop - 8, plateW, plateW * 0.5, wobble);

          // Spin meter pill below pole
          const mw = Math.min(54, w / plates.length - 14);
          g.fillStyle = ctx.palette.plum950;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.fillRect(px - mw / 2, poleBot + 6, mw, 12);
          g.strokeRect(px - mw / 2, poleBot + 6, mw, 12);
          g.fillStyle = danger ? ctx.palette.magenta : ctx.palette.mint;
          g.fillRect(px - mw / 2 + 2, poleBot + 8, (mw - 4) * pl.spin, 8);
        }

        ctx.drawPuppet(g, 'raccoon', broken ? 'shocked' : won ? 'hyped' : 'panic', w * 0.5, h * 0.78, 96, { armWave: t * 14 });
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(!broken, 80);
        }
      },
      destroy() {},
    };
  },
};
