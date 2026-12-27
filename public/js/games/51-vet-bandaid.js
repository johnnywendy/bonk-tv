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
      squirmAmpFrac: DS.lerpLvl(l, 0.04, 0.12),
      hitRRef: DS.lerpLvl(l, 62, 44),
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
    // Anchor every boo-boo cleanly inside Banzai's body radius using polar coordinates
    const spots = Array.from({ length: p.count }, (_, i) => {
      const baseAng = (i / p.count) * Math.PI * 2 + 0.35 + (rng() - 0.5) * 0.35;
      const radFrac = i === 0 && p.count >= 5 ? 0.14 : 0.34 + (i % 2) * 0.24;
      return {
        id: i,
        ang: baseAng,
        radFrac,
        phase: rng() * 6.28,
        fixed: false,
        x: 0,
        y: 0,
      };
    });
    let fixedCount = 0;
    let done = false;
    let won = false;
    let simT = 0;
    let flinchT = 0;
    const banzaiSpring = ctx.spring(1, 340, 11);

    function getBanzaiFrame(w, h, t) {
      const squirmAmpX = Math.min(48, w * p.squirmAmpFrac);
      const squirmAmpY = p.twist >= 1 ? Math.min(22, h * 0.045) : Math.min(10, h * 0.02);
      const cx = w * 0.57 + Math.sin(t * p.squirmSpeed) * squirmAmpX;
      const cy = h * 0.57 + Math.cos(t * p.squirmSpeed * 1.15) * squirmAmpY;
      const size = Math.min(220, w * 0.48, h * 0.52);
      const bodyR = size * 0.36;
      const rot = Math.sin(t * p.squirmSpeed) * (p.twist >= 2 ? 0.16 : 0.1);
      return { cx, cy, size, bodyR, rot };
    }

    function updatePositions(w, h, t) {
      const bf = getBanzaiFrame(w, h, t);
      const spinOff = p.twist >= 2 ? Math.sin(t * 2.4) * 0.35 : 0;
      for (const sp of spots) {
        const a = sp.ang + bf.rot + spinOff;
        const r = bf.bodyR * sp.radFrac;
        sp.x = bf.cx + Math.cos(a) * r + Math.sin(t * p.squirmSpeed * 1.3 + sp.phase) * 4;
        sp.y = bf.cy + Math.sin(a) * r * 0.88 + Math.cos(t * p.squirmSpeed + sp.phase) * 3;
      }
    }
    updatePositions(ctx.w, ctx.h, 0);

    function slapAt(x, y) {
      if (done) return;
      const hitR = p.hitRRef * Math.max(0.75, DS.viewportScale(ctx.w, ctx.h).s);
      // Nearest unfixed boo-boo hit detection
      let bestSp = null;
      let bestD = Infinity;
      for (const sp of spots) {
        if (sp.fixed) continue;
        const d = Math.hypot(x - sp.x, y - sp.y);
        if (d <= hitR && d < bestD) {
          bestD = d;
          bestSp = sp;
        }
      }
      if (bestSp) {
        bestSp.fixed = true;
        fixedCount++;
        banzaiSpring.impulse(12);
        flinchT = 0.2;
        ctx.sound.slap();
        ctx.sound.combo(fixedCount * 2);
        ctx.juice.burst(bestSp.x, bestSp.y, { count: 12, shape: 'star', colors: [ctx.palette.mint, ctx.palette.yellow], speed: 220, size: 11 });
        ctx.juice.popWord('ALL BETTER!! 🩹', bestSp.x, bestSp.y - 24, ctx.palette.mint, 24);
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
        banzaiSpring.step(dt);
        if (flinchT > 0) flinchT = Math.max(0, flinchT - dt);
        updatePositions(w, h, simT);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        // Bright pastel mint Vet Clinic backdrop!
        ctx.scenes.drawVetClinic(g, w, h, t);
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

        // Dr. Olga scaled cleanly clear of left edge on 390px!
        const olgaSize = Math.min(112, w * 0.25);
        const olgaX = Math.max(olgaSize * 0.52 + 8, w * 0.16);
        ctx.drawPuppet(g, 'bear', won ? 'hyped' : 'happy', olgaX, h * 0.67, olgaSize, {
          sticker: true,
          armWave: t * 8,
        });

        // Squirming Banzai on the exam table with cute flinch squash spring!
        const bf = getBanzaiFrame(w, h, simT);
        const sp = banzaiSpring.v;
        ctx.drawPuppet(g, 'shiba', won ? 'happy' : flinchT > 0 ? 'shocked' : 'panic', bf.cx, bf.cy, bf.size, {
          sticker: true,
          rot: bf.rot + (flinchT > 0 ? Math.sin(t * 60) * 0.08 : 0),
          sx: 1 + (sp - 1) * 0.16,
          sy: 1 - (sp - 1) * 0.13,
        });

        for (const spot of spots) {
          if (spot.fixed) {
            ctx.drawProp(g, 'bandaid', spot.x, spot.y, 70, 40, bf.rot - 0.12);
          } else {
            g.save();
            // Pulsing red ouchie halo
            g.fillStyle = 'rgba(255, 46, 136, 0.28)';
            g.beginPath();
            g.arc(spot.x, spot.y, 26 + Math.sin(t * 14 + spot.id) * 4, 0, Math.PI * 2);
            g.fill();

            g.fillStyle = ctx.palette.magenta;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4;
            g.beginPath();
            g.arc(spot.x, spot.y, 19 + Math.sin(t * 14 + spot.id) * 3, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, '💢', spot.x, spot.y + 1, 18, ctx.palette.yellow);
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
