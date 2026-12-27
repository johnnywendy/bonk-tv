import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 43: BORK! MEATBALL VOLLEY! ("SWAT MEATBALLS!")
 * Chef Tako's rebellious meatballs leap out of the pot!
 * Tap/swat them back into the pasta bowl while avoiding smoking spicy bombs!
 */
const scalingSpec = {
  id: 'flying-meatballs',
  control: 'slice-swat',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 4, 4, 5, 5, 6, 6, 7, 7, 8]),
      spawnInterval: DS.lerpLvl(l, 0.72, 0.28),
      bombChance: l >= 3 ? DS.lerpLvl(l, 0.16, 0.34) : 0,
      gravFrac: DS.lerpLvl(l, 1.35, 2.2),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.15 + p.goal * p.spawnInterval * 0.9;
  },
};

export const flyingMeatballs = {
  id: 'flying-meatballs',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let swatted = 0;
    let spawnT = 0.12;
    let done = false;
    let won = false;
    const items = [];

    function spawnItem(w, h) {
      const isBomb = rng() < p.bombChance && items.filter((it) => !it.isBomb).length >= 1;
      items.push({
        x: w * (0.24 + rng() * 0.52),
        y: h * 0.78,
        vx: (rng() - 0.5) * w * 0.45,
        vy: -(h * (0.95 + rng() * 0.25)),
        isBomb,
        rot: 0,
      });
      ctx.sound.pop(isBomb ? 0.7 : 1.2);
    }

    function swat(x, y) {
      if (done) return;
      const hitR = 64 * Math.max(0.75, DS.viewportScale(ctx.w, ctx.h).s);
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (Math.hypot(x - it.x, y - it.y) <= hitR) {
          items.splice(i, 1);
          if (it.isBomb) {
            done = true;
            won = false;
            ctx.sound.cannon();
            ctx.juice.mangaFlash(2, ctx.palette.magenta);
            ctx.juice.popWord('SPICY BOOM!! 🌶️', it.x, it.y, ctx.palette.magenta, 34);
            ctx.complete(false, 0);
            return;
          }
          swatted++;
          ctx.sound.slap();
          ctx.sound.combo(swatted);
          ctx.juice.burst(it.x, it.y, { count: 12, shape: 'star', colors: ['#FF4757', ctx.palette.yellow, '#8C3B2B'], speed: 240, size: 11 });
          ctx.juice.popWord('BORK!! 🍝', it.x, it.y - 16, ctx.palette.yellow, 28);
          ctx.progress((swatted / p.goal) * 100);
          if (swatted >= p.goal) {
            done = true;
            won = true;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(3, ctx.palette.mint);
            ctx.complete(true, 145);
          }
          return;
        }
      }
    }

    return {
      _debugState: () => ({ items, swatted, goal: p.goal, done, won }),
      onPointerDown(x, y) { swat(x, y); },
      onPointerMove(x, y, _dx, _dy, down) { if (down) swat(x, y); },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          const target = items.find((it) => !it.isBomb);
          if (target) swat(target.x, target.y);
        }
      },
      update(dt, _t, w, h) {
        if (done) return;
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnItem(w, h);
          spawnT = p.spawnInterval;
        }
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.vy += h * p.gravFrac * dt;
          it.x += it.vx * dt;
          it.y += it.vy * dt;
          it.rot += 5 * dt;
          if (it.x < 40 || it.x > w - 40) it.vx *= -1;
          if (it.y > h + 70) items.splice(i, 1);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawSushiKitchen(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'PASTA PERFECTION!!' : done ? 'KITCHEN KABOOM!!' : `SWAT MEATBALLS: ${swatted}/${p.goal} (SKIP 💣)`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        ctx.drawPuppet(g, 'octopus', won ? 'hyped' : done ? 'shocked' : 'panic', w * 0.16, h * 0.72, 118, { armWave: t * 18 });

        // Giant steaming pasta cauldron center-bottom
        g.save();
        g.fillStyle = '#334155';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(w * 0.5, h * 0.86, 86, 0, Math.PI, true);
        g.fill();
        g.stroke();
        g.restore();

        for (const it of items) {
          ctx.drawProp(g, it.isBomb ? 'spiceBomb' : 'meatball', it.x, it.y, 76, 76, it.rot);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(swatted >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
