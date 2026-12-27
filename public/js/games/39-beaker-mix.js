import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 39: LAB MIX-UP! ("MIX FORMULA!")
 * Dr. Squeaks flashes a glowing 2-4 color neon potion formula on the lab board!
 * Tap the matching colored beakers in order to stabilize the concoction — wrong color = PURPLE FOAM BOOM!
 */
const scalingSpec = {
  id: 'beaker-mix',
  control: 'potion-mix',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      formulaLen: DS.stepLvl(l, [2, 3, 3, 3, 4, 4, 4, 5, 5, 6]),
      shuffleAfterPour: l >= 9,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).formulaLen * 0.24;
  },
};

const COLORS = [
  { id: 'cyan', name: 'ZAP', hex: '#1DE9E9' },
  { id: 'magenta', name: 'BOOM', hex: '#FF2E88' },
  { id: 'yellow', name: 'FIZZ', hex: '#FFE033' },
  { id: 'mint', name: 'OOZE', hex: '#2EE89E' },
];

export const beakerMix = {
  id: 'beaker-mix',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const formula = Array.from({ length: p.formulaLen }, () => Math.floor(rng() * 4));
    let order = [0, 1, 2, 3];
    let step = 0;
    let done = false;
    let won = false;
    let exploded = false;
    const flaskSpring = ctx.spring(1, 320, 12);

    function getBeakerRects(w, h) {
      const pad = 12;
      const bw = (w - pad * 5) / 4;
      const bh = 82;
      const by = h - bh - 12;
      return order.map((cIdx, slot) => ({
        cIdx,
        col: COLORS[cIdx],
        x: pad + slot * (bw + pad),
        y: by,
        w: bw,
        h: bh,
      }));
    }

    function pour(cIdx) {
      if (done) return;
      flaskSpring.impulse(9);
      if (cIdx === formula[step]) {
        step++;
        ctx.sound.pop(1.0 + step * 0.16);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.52, { count: 14, shape: 'bubble', colors: [COLORS[cIdx].hex, '#FFFFFF'], speed: 240, size: 11 });
        ctx.juice.popWord('FIZZ!! 🧪', ctx.w * 0.5, ctx.h * 0.44, COLORS[cIdx].hex, 26);
        ctx.progress((step / p.formulaLen) * 100);
        if (p.shuffleAfterPour && step < p.formulaLen) {
          order.sort(() => rng() - 0.5);
        }
        if (step >= p.formulaLen) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.sound.bark('mouse', true);
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.popWord('NOBEL PRIZE!!', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.yellow, 36);
          ctx.complete(true, 145);
        }
      } else {
        done = true;
        exploded = true;
        ctx.sound.bonk();
        ctx.sound.sneeze();
        ctx.juice.mangaFlash(3, ctx.palette.magenta);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.52, { count: 32, shape: 'bubble', colors: ['#9B5DE5', ctx.palette.magenta, '#FFFFFF'], speed: 360, size: 15 });
        ctx.juice.popWord('FOAM BLAST!! 💥', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 36);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ formula, step, rects: getBeakerRects(ctx.w, ctx.h), done, won }),
      onPointerDown(x, y) {
        if (done) return;
        for (const r of getBeakerRects(ctx.w, ctx.h)) {
          if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
            pour(r.cIdx);
            return;
          }
        }
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
        if (code in map) pour(order[map[code]]);
      },
      update(dt) { flaskSpring.step(dt); },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawChaosLab(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          exploded ? 'SCIENCE EXPLODED!!' : won ? 'PURE GENIUS!!' : `POUR FORMULA IN ORDER (${step}/${p.formulaLen})`,
          w * 0.5,
          28,
          exploded ? ctx.palette.magenta : won ? ctx.palette.mint : ctx.palette.yellow,
          exploded ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // Formula Chalkboard Recipe Bar!
        const rW = Math.min(340, w - 36);
        const rX = (w - rW) / 2;
        const rY = 56;
        g.save();
        g.fillStyle = '#12101A';
        g.strokeStyle = ctx.palette.cyan;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(rX, rY, rW, 56, 14);
        g.fill();
        g.stroke();
        const seg = rW / formula.length;
        for (let i = 0; i < formula.length; i++) {
          const cx = rX + seg * (i + 0.5);
          const cy = rY + 28;
          const col = COLORS[formula[i]];
          const isCur = !done && i === step;
          g.fillStyle = i < step ? '#2EE89E' : col.hex;
          g.strokeStyle = isCur ? '#FFFFFF' : ctx.palette.ink;
          g.lineWidth = isCur ? 4.5 : 3;
          g.beginPath();
          g.arc(cx, cy, isCur ? 20 : 15, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          if (i < step) ctx.scenes.drawCelText(g, '✔', cx, cy + 1, 16, ctx.palette.ink);
        }
        g.restore();

        // Dr. Squeaks & Giant Central Mixing Flask!
        ctx.drawPuppet(g, 'mouse', exploded ? 'shocked' : won ? 'hyped' : 'smug', w * 0.24, h * 0.52, Math.min(130, w * 0.28), {
          armWave: t * 14,
          speech: won ? 'SCIENCE!!' : 'CAREFUL!!',
        });
        const fs = flaskSpring.v;
        ctx.drawProp(g, 'beaker', w * 0.56, h * 0.52, 118 * (1 + (fs - 1) * 0.14), 130 * (1 - (fs - 1) * 0.1), Math.sin(t * 6) * 0.06);

        // 4 Interactive Neon Beaker Buttons at bottom!
        for (const r of getBeakerRects(w, h)) {
          g.save();
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(r.x + 4, r.y + 4, r.w, r.h, 14);
          g.fill();
          g.fillStyle = r.col.hex;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(r.x, r.y, r.w, r.h, 14);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, r.col.name, r.x + r.w / 2, r.y + r.h / 2 + 1, 17, ctx.palette.ink);
          g.restore();
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(step >= p.formulaLen, 0);
        }
      },
      destroy() {},
    };
  },
};
