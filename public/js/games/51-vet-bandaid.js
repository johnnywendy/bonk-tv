import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 51: DR. OLGA'S CHECKUP! ("SLAP BANDAGES!")
 * Slap cartoon adhesive bandages onto wiggly boo-boos while Banzai squirms on the exam table!
 */
const scalingSpec = {
  id: 'vet-bandaid',
  control: 'bandaid-slap',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      count: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      squirmSpeed: DS.lerpLvl(l, 2.2, 6.2),
      squirmAmpFrac: DS.lerpLvl(l, 0.04, 0.14),
      hitRRef: DS.lerpLvl(l, 62, 42),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).count * 0.24;
  },
};

export const vetBandaid = {
  id: 'vet-bandaid',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const spots = Array.from({ length: p.count }, (_, i) => ({
      id: i,
      baseNx: 0.24 + ((i + 0.5) / p.count) * 0.52,
      baseNy: 0.34 + (i % 2) * 0.26,
      phase: rng() * 6.28,
      fixed: false,
      x: 0,
      y: 0,
    }));
    let fixedCount = 0;
    let done = false;
    let won = false;
    let simT = 0;

    function updatePositions(w, h, t) {
      for (const sp of spots) {
        sp.x = (sp.baseNx + Math.sin(t * p.squirmSpeed + sp.phase) * p.squirmAmpFrac) * w;
        sp.y = (sp.baseNy + Math.cos(t * p.squirmSpeed * 0.9 + sp.phase) * p.squirmAmpFrac * 0.7) * h;
      }
    }
    updatePositions(ctx.w, ctx.h, 0);

    function slapAt(x, y) {
      if (done) return;
      const hitR = p.hitRRef * Math.max(0.75, DS.viewportScale(ctx.w, ctx.h).s);
      for (const sp of spots) {
        if (sp.fixed) continue;
        if (Math.hypot(x - sp.x, y - sp.y) <= hitR) {
          sp.fixed = true;
          fixedCount++;
          ctx.sound.slap();
          ctx.sound.combo(fixedCount * 2);
          ctx.juice.burst(sp.x, sp.y, { count: 12, shape: 'star', colors: [ctx.palette.mint, ctx.palette.yellow], speed: 220, size: 11 });
          ctx.juice.popWord('ALL BETTER!! 🩹', sp.x, sp.y - 24, ctx.palette.mint, 24);
          ctx.progress((fixedCount / p.count) * 100);
          if (fixedCount >= p.count) {
            done = true;
            won = true;
            ctx.sound.trumpetFanfare();
            ctx.juice.mangaFlash(3, ctx.palette.mint);
            ctx.complete(true, 145);
          }
          return;
        }
      }
      ctx.sound.bonk();
    }

    return {
      _debugState: () => ({ spots, fixedCount, count: p.count, done, won }),
      onPointerDown(x, y) { slapAt(x, y); },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          const next = spots.find((s) => !s.fixed);
          if (next) slapAt(next.x, next.y);
        }
      },
      update(dt, _t, w, h) {
        simT += dt;
        updatePositions(w, h, simT);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawCozyKitchen(g, w, h, t, 0);
        updatePositions(w, h, simT);

        ctx.scenes.drawComicPill(
          g,
          won ? 'CLEAN BILL OF HEALTH!!' : `PATCH BOO-BOOS: ${fixedCount} / ${p.count}`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        // Dr. Olga watching on left & squirming Banzai on exam table!
        ctx.drawPuppet(g, 'bear', won ? 'hyped' : 'happy', w * 0.14, h * 0.62, 118, { armWave: t * 8 });
        ctx.drawPuppet(g, 'shiba', won ? 'happy' : 'panic', w * 0.54 + Math.sin(t * p.squirmSpeed) * 14, h * 0.52, Math.min(220, w * 0.45), {
          rot: Math.sin(t * p.squirmSpeed) * 0.1,
        });

        for (const sp of spots) {
          if (sp.fixed) {
            ctx.drawProp(g, 'bandaid', sp.x, sp.y, 76, 44, -0.1);
          } else {
            g.save();
            g.fillStyle = ctx.palette.magenta;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4;
            g.beginPath();
            g.arc(sp.x, sp.y, 22 + Math.sin(t * 14 + sp.id) * 4, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, '💢', sp.x, sp.y + 1, 20, ctx.palette.yellow);
            g.restore();
          }
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(fixedCount >= p.count, 0);
        }
      },
      destroy() {},
    };
  },
};
