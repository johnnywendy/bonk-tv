import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * BOSS 03 (STAGE 19): RATINGS EXPLOSION! ("BOSS: FINALE!")
 * Channel 88 Grand Finale Showdown!
 *   Phase 1: Slap mischievous TV Gremlins chewing the studio cables!
 *   Phase 2: Mash with the entire cast cheering on stage to hit 1000% RATINGS!!
 */
const scalingSpec = {
  id: 'boss-ratings-finale',
  control: 'boss',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      gremlinCount: DS.stepLvl(l, [4, 5, 5, 6, 6, 7, 7, 8, 8, 9]),
      ratingsGain: Math.round(DS.lerpLvl(l, 58, 32)),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.gremlinCount * 0.22 + (500 / p.ratingsGain) * 0.14;
  },
};

export const bossRatingsFinale = {
  id: 'boss-ratings-finale',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    let phase = 1; // 1 | 2
    let done = false;
    let won = false;

    const presets = [
      [0.22, 0.34], [0.78, 0.34], [0.5, 0.42], [0.26, 0.64], [0.74, 0.64],
      [0.36, 0.28], [0.64, 0.28], [0.18, 0.52], [0.82, 0.52],
    ];
    const gremlins = presets.slice(0, pCfg.gremlinCount).map(([nx, ny], i) => ({
      nx,
      ny,
      alive: true,
      phase: i * 1.15,
    }));
    let gremlinsLeft = gremlins.length;

    let ratings = 500; // Phase 2: 500% -> 1000%!
    const finaleSpring = ctx.spring(1, 340, 12);

    function overallPct() {
      const p1 = ((gremlins.length - gremlinsLeft) / gremlins.length) * 50;
      const p2 = ((ratings - 500) / 500) * 50;
      return Math.min(100, Math.round(p1 + p2));
    }

    function slapGremlin(x, y) {
      if (phase !== 1 || done) return;
      for (const gr of gremlins) {
        if (!gr.alive) continue;
        const gx = gr.nx * ctx.w;
        const gy = gr.ny * ctx.h;
        if (Math.hypot(x - gx, y - gy) < 76) {
          gr.alive = false;
          gremlinsLeft--;
          ctx.sound.slap();
          ctx.juice.hitstop(0.04);
          ctx.juice.punch((Math.random() - 0.5) * 14, -10, 0.07, 12);
          ctx.juice.burst(gx, gy, {
            count: 16,
            shape: 'star',
            colors: [ctx.palette.magenta, ctx.palette.yellow, ctx.palette.cyan],
            speed: 300,
            size: 13,
          });
          ctx.juice.popWord(ctx.words.slap[gremlinsLeft % ctx.words.slap.length], gx, gy - 20, ctx.palette.yellow, 32);
          ctx.progress(overallPct());

          if (gremlinsLeft <= 0) {
            phase = 2;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(3, ctx.palette.yellow);
            ctx.juice.popWord('FINAL PHASE: MASH!!', ctx.w * 0.5, ctx.h * 0.34, ctx.palette.yellow, 34);
          }
          return;
        }
      }
    }

    function pumpRatings() {
      if (phase !== 2 || done) return;
      const gain = pCfg.ratingsGain;
      ratings = Math.min(1000, ratings + gain);
      finaleSpring.impulse(8);
      ctx.sound.combo(Math.min(12, Math.floor((ratings - 500) / 42)));
      ctx.juice.punch(0, 8, 0.05, 8);
      ctx.juice.burst(ctx.w * 0.5 + (Math.random() - 0.5) * 200, ctx.h * 0.5, {
        count: 10,
        shape: 'confetti',
        colors: [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan, ctx.palette.mint],
        speed: 280,
        size: 12,
      });
      ctx.progress(overallPct());

      if (ratings >= 1000) {
        done = true;
        won = true;
        ctx.sound.airhorn();
        ctx.juice.mangaFlash(4, ctx.palette.yellow);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.45, {
          count: 42,
          shape: 'confetti',
          colors: [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan, ctx.palette.mint],
          speed: 440,
          size: 15,
        });
        ctx.juice.popWord('SEASON 99 RENEWED!!', ctx.w * 0.5, ctx.h * 0.58, ctx.palette.yellow, 32);
        ctx.complete(true, 250);
      } else {
        ctx.juice.popWord(`${ratings}%!!`, ctx.w * 0.5 + (Math.random() - 0.5) * 130, ctx.h * 0.45, ctx.palette.yellow, 30);
      }
    }

    return {
      _debugState: () => ({ phase, gremlins, ratings, done, won }),
      onPointerDown(x, y) {
        if (phase === 1) slapGremlin(x, y);
        else pumpRatings();
      },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          if (phase === 1) {
            const next = gremlins.find((g) => g.alive);
            if (next) slapGremlin(next.nx * ctx.w, next.ny * ctx.h);
          } else {
            pumpRatings();
          }
        }
      },
      update(dt) {
        finaleSpring.step(dt);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawVarietyStudio(g, w, h, t, { fever: phase === 2 });

        // Top Ratings Finale Bar (always crisp cream-outlined text over dark track & rich accent fill!)
        const hpW = Math.min(360, w - 32);
        const hpX = (w - hpW) / 2;
        g.fillStyle = ctx.palette.plum950;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(hpX, 14, hpW, 28, 12);
        g.fill();
        g.stroke();
        const pct = overallPct();
        g.fillStyle = won ? ctx.palette.mintDark : phase === 2 ? ctx.palette.tangerine : ctx.palette.magenta;
        g.beginPath();
        g.roundRect(hpX + 4, 18, (hpW - 8) * (pct / 100), 20, 8);
        g.fill();
        ctx.scenes.drawCelText(
          g,
          phase === 1 ? `SLAP TV GREMLINS! (${gremlins.length - gremlinsLeft}/${gremlins.length})` : `RATINGS: ${ratings}% / 1000%`,
          w * 0.5,
          29,
          13,
          ctx.palette.cream
        );

        if (phase === 1) {
          // Studio Director Mikan panicking at bottom center
          ctx.drawPuppet(g, 'calico', 'panic', w * 0.5, h * 0.78, Math.min(130, w * 0.28), {
            armWave: t * 18,
            speech: 'GET THOSE GREMLINS!!',
            speechSide: 'center',
          });

          // Mischievous bobbing TV Gremlins to slap!
          for (const gr of gremlins) {
            if (!gr.alive) continue;
            const gx = gr.nx * w + Math.sin(t * 4.5 + gr.phase) * 22;
            const gy = gr.ny * h + Math.cos(t * 5.2 + gr.phase) * 14;
            ctx.drawProp(g, 'tvGremlin', gx, gy, 98, 98, Math.sin(t * 9 + gr.phase) * 0.16);
          }
          ctx.scenes.drawCelText(g, 'TAP EVERY TV GREMLIN!', w * 0.5, h * 0.94, 16, ctx.palette.yellow);
        } else {
          ctx.scenes.drawSpeedlines(g, w, h, 0.28, ctx.palette.yellow);

          // Full Variety Cast cheering wildly on stage!!
          const castLineup = ['alpaca', 'cockatoo', 'calico', 'shiba'];
          const cSize = w < 480 ? 84 : 118;
          castLineup.forEach((cid, i) => {
            const cx = w * (0.15 + i * 0.233);
            const cy = h * 0.48 - Math.abs(Math.sin(t * 11 + i)) * 22;
            ctx.drawPuppet(g, cid, 'hyped', cx, cy, cSize, { armWave: t * 18 });
          });

          // Giant Mashable Ratings Button!
          if (!won) {
            const fs = finaleSpring.v;
            const bw = Math.min(310, w - 36);
            const bh = 78;
            const bx = (w - bw) / 2;
            const by = h - bh - 18;
            g.save();
            g.translate(w * 0.5, by + bh / 2);
            g.scale(1 + (fs - 1) * 0.08, 1 - (fs - 1) * 0.06);
            g.fillStyle = ctx.palette.ink;
            g.beginPath();
            g.roundRect(-bw / 2 + 5, -bh / 2 + 5, bw, bh, 18);
            g.fill();
            g.fillStyle = ctx.palette.yellow;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 5;
            g.beginPath();
            g.roundRect(-bw / 2, -bh / 2, bw, bh, 18);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, `📺 MASH FOR 1000%!!`, 0, 1, w < 440 ? 18 : 22, ctx.palette.ink);
            g.restore();
          }
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(ratings >= 1000, 0);
        }
      },
      destroy() {},
    };
  },
};
