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

    // Cleanly spread 9 gremlin anchor slots inside [0.12..0.88w] for 390px phones & desktop
    const presets = [
      [0.20, 0.24], [0.80, 0.24],
      [0.50, 0.36],
      [0.20, 0.54], [0.80, 0.54],
      [0.50, 0.20], [0.50, 0.56],
      [0.18, 0.39], [0.82, 0.39],
    ];
    const gremlins = presets.slice(0, pCfg.gremlinCount).map(([nx, ny], i) => ({
      nx,
      ny,
      x: nx * ctx.w,
      y: ny * ctx.h,
      alive: true,
      phase: i * 1.15,
    }));
    let gremlinsLeft = gremlins.length;
    let lastT = 0;

    let ratings = 500; // Phase 2: 500% -> 1000%!
    let saboteur = null; // Phase 2 sabotage gremlin draining ratings until zapped!
    let saboteursSpawned = 0;
    const finaleSpring = ctx.spring(1, 340, 12);

    function gremlinCoords(gr, w, h, t) {
      const ampX = Math.min(18, w * 0.042);
      const ampY = Math.min(13, h * 0.024);
      const rawX = gr.nx * w + Math.sin(t * 4.5 + gr.phase) * ampX;
      const gx = Math.max(w * 0.12, Math.min(w * 0.88, rawX));
      const gy = gr.ny * h + Math.cos(t * 5.2 + gr.phase) * ampY;
      return { gx, gy };
    }

    function syncGremlins(w, h, t) {
      lastT = t;
      for (const gr of gremlins) {
        const { gx, gy } = gremlinCoords(gr, w, h, t);
        gr.x = gx;
        gr.y = gy;
      }
    }

    function overallPct() {
      const p1 = ((gremlins.length - gremlinsLeft) / gremlins.length) * 50;
      const p2 = ((ratings - 500) / 500) * 50;
      return Math.min(100, Math.round(p1 + p2));
    }

    function slapGremlin(x, y) {
      if (phase !== 1 || done) return;
      syncGremlins(ctx.w, ctx.h, lastT);
      for (const gr of gremlins) {
        if (!gr.alive) continue;
        const gx = gr.x;
        const gy = gr.y;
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

    function zapSaboteur() {
      if (!saboteur || !saboteur.alive) return false;
      const sx = saboteur.x;
      const sy = saboteur.y;
      saboteur.alive = false;
      saboteur = null;
      ratings = Math.min(1000, ratings + 80);
      finaleSpring.impulse(12);
      ctx.sound.slap();
      ctx.sound.combo(10);
      ctx.juice.hitstop(0.045);
      ctx.juice.punch(0, -10, 0.06, 12);
      ctx.juice.burst(sx, sy, {
        count: 20,
        shape: 'star',
        colors: [ctx.palette.cyan, ctx.palette.yellow, ctx.palette.magenta],
        speed: 320,
        size: 13,
      });
      ctx.juice.popWord('SABOTAGE STOPPED! +80%', ctx.w * 0.5, sy, ctx.palette.mint, 24);
      ctx.progress(overallPct());
      if (ratings >= 1000) finishWin();
      return true;
    }

    function finishWin() {
      if (done) return;
      done = true;
      won = true;
      saboteur = null;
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
    }

    function pumpRatings(tapX, tapY) {
      if (phase !== 2 || done) return;
      // Check if player tapped the P2 sabotage gremlin directly first!
      if (saboteur && saboteur.alive && typeof tapX === 'number' && Math.hypot(tapX - saboteur.x, tapY - saboteur.y) < 78) {
        zapSaboteur();
        return;
      }
      const gain = pCfg.ratingsGain;
      ratings = Math.min(1000, ratings + gain);
      finaleSpring.impulse(8);
      ctx.sound.combo(Math.min(12, Math.floor((ratings - 500) / 42)));
      ctx.juice.punch(0, 8, 0.05, 8);
      ctx.juice.burst(ctx.w * 0.45 + (Math.random() - 0.5) * 180, ctx.h * 0.5, {
        count: 10,
        shape: 'confetti',
        colors: [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan, ctx.palette.mint],
        speed: 280,
        size: 12,
      });
      ctx.progress(overallPct());

      // Trigger Phase 2 sabotage gremlin twist!
      const maxSab = ctx.difficulty >= 7 ? 2 : 1;
      const threshold = saboteursSpawned === 0 ? 690 : 855;
      if (!saboteur && saboteursSpawned < maxSab && ratings >= threshold && ratings < 985) {
        saboteursSpawned++;
        saboteur = {
          alive: true,
          x: ctx.w * 0.52,
          y: ctx.h * 0.27,
          phase: saboteursSpawned * 2.1,
        };
        ctx.sound.bossAlarm();
        ctx.juice.popWord('⚡ GREMLIN SABOTAGE!!', ctx.w * 0.5, ctx.h * 0.23, ctx.palette.magenta, 24);
      }

      if (ratings >= 1000) {
        finishWin();
      } else {
        ctx.juice.popWord(`${Math.round(ratings)}%!!`, ctx.w * 0.44 + (Math.random() - 0.5) * 120, ctx.h * 0.45, ctx.palette.yellow, 30);
      }
    }

    return {
      _debugState: () => ({ phase, gremlins, saboteur, ratings, done, won }),
      onPointerDown(x, y) {
        if (phase === 1) slapGremlin(x, y);
        else pumpRatings(x, y);
      },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          if (phase === 1) {
            syncGremlins(ctx.w, ctx.h, lastT);
            const next = gremlins.find((g) => g.alive);
            if (next) slapGremlin(next.x, next.y);
          } else if (saboteur && saboteur.alive && code === 'Enter') {
            zapSaboteur();
          } else {
            pumpRatings();
          }
        }
      },
      update(dt, t, w, h) {
        finaleSpring.step(dt);
        if (done) return;
        syncGremlins(w, h, t);
        if (phase === 2 && saboteur && saboteur.alive) {
          const drain = ctx.difficulty >= 6 ? 48 : 26;
          ratings = Math.max(500, ratings - drain * dt);
          saboteur.x = w * 0.46 + Math.sin(t * 5.2 + saboteur.phase) * Math.min(48, w * 0.12);
          saboteur.y = h * 0.26 + Math.cos(t * 6.5 + saboteur.phase) * 10;
          ctx.progress(overallPct());
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        syncGremlins(w, h, t);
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
          phase === 1 ? `SLAP TV GREMLINS! (${gremlins.length - gremlinsLeft}/${gremlins.length})` : `RATINGS: ${Math.round(ratings)}% / 1000%`,
          w * 0.5,
          29,
          13,
          ctx.palette.cream
        );

        if (phase === 1) {
          // Studio Director Mikan panicking at bottom center
          ctx.drawPuppet(g, 'calico', 'panic', w * 0.5, h * 0.80, Math.min(124, w * 0.26), {
            armWave: t * 18,
            speech: 'GET THOSE GREMLINS!!',
            speechSide: 'center',
          });

          // Mischievous bobbing TV Gremlins to slap (rendered strictly at synced gr.x, gr.y!)
          const gSz = Math.min(92, w * 0.21);
          for (const gr of gremlins) {
            if (!gr.alive) continue;
            ctx.drawProp(g, 'tvGremlin', gr.x, gr.y, gSz, gSz, Math.sin(t * 9 + gr.phase) * 0.16);
          }
          ctx.scenes.drawCelText(g, 'TAP EVERY TV GREMLIN!', w * 0.5, h * 0.94, 16, ctx.palette.yellow);
        } else {
          ctx.scenes.drawSpeedlines(g, w, h, 0.28, ctx.palette.yellow);

          // Full Variety Cast cheering wildly on stage (left-shifted slightly to showcase Applause-O-Meter!)
          const castLineup = ['alpaca', 'cockatoo', 'calico', 'shiba'];
          const cSize = w < 480 ? 74 : 110;
          const stageSpan = w < 480 ? 0.72 : 0.76;
          castLineup.forEach((cid, i) => {
            const cx = w * (0.12 + (i / 3) * (stageSpan - 0.14));
            const cy = h * 0.53 - Math.abs(Math.sin(t * 11 + i)) * 20;
            ctx.drawPuppet(g, cid, 'hyped', cx, cy, cSize, { armWave: t * 18 });
          });

          // Towering Studio APPLAUSE-O-METER on right edge!
          const meterW = w < 440 ? 44 : 56;
          const meterX = w - meterW - 14;
          const meterTop = h * 0.13;
          const meterBot = h - 108;
          const meterH = Math.max(120, meterBot - meterTop);
          const fillRatio = Math.max(0, Math.min(1, (ratings - 500) / 500));

          g.save();
          // Housing shadow + frame
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(meterX + 4, meterTop + 4, meterW, meterH, 16);
          g.fill();
          g.fillStyle = '#1D1236';
          g.strokeStyle = ctx.palette.yellow;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(meterX, meterTop, meterW, meterH, 16);
          g.fill();
          g.stroke();

          // Illuminated VU segments from bottom up
          const segCount = 10;
          const segGap = 4;
          const innerPad = 7;
          const segH = (meterH - innerPad * 2 - segGap * (segCount - 1)) / segCount;
          const litCount = Math.ceil(fillRatio * segCount);
          for (let s = 0; s < segCount; s++) {
            const sy = meterBot - innerPad - (s + 1) * segH - s * segGap;
            const isLit = s < litCount;
            const segCol = s >= 8 ? ctx.palette.magenta : s >= 5 ? ctx.palette.tangerine : s >= 2 ? ctx.palette.yellow : ctx.palette.cyan;
            g.fillStyle = isLit ? segCol : 'rgba(255,255,255,0.1)';
            g.beginPath();
            g.roundRect(meterX + innerPad, sy, meterW - innerPad * 2, segH, 4);
            g.fill();
          }

          // Top crown bulb ("1000%")
          const bulbPulse = fillRatio > 0.85 ? 4 + Math.sin(t * 24) * 3 : 0;
          g.fillStyle = fillRatio >= 1 ? ctx.palette.mint : fillRatio > 0.75 ? ctx.palette.yellow : '#3D2C66';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(meterX + meterW / 2, meterTop - 2, 16 + bulbPulse * 0.4, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, '★', meterX + meterW / 2, meterTop - 1, 16, ctx.palette.ink);
          ctx.scenes.drawCelText(g, `${Math.round(ratings)}%`, meterX + meterW / 2, meterBot + 14, 11, ctx.palette.yellow);
          g.restore();

          // P2 Sabotage Gremlin Twist!
          if (saboteur && saboteur.alive && !won) {
            g.save();
            // Electric drain beam to Applause-O-Meter
            g.strokeStyle = Math.sin(t * 40) > 0 ? ctx.palette.magenta : ctx.palette.yellow;
            g.lineWidth = 5;
            g.setLineDash([8, 6]);
            g.beginPath();
            g.moveTo(saboteur.x, saboteur.y);
            g.lineTo(meterX, meterTop + meterH * 0.35);
            g.stroke();
            g.setLineDash([]);
            // Glowing target halo around sabotage gremlin
            g.strokeStyle = ctx.palette.magenta;
            g.lineWidth = 4;
            g.beginPath();
            g.arc(saboteur.x, saboteur.y, 48 + Math.sin(t * 16) * 5, 0, Math.PI * 2);
            g.stroke();
            g.restore();
            ctx.drawProp(g, 'tvGremlin', saboteur.x, saboteur.y, 88, 88, Math.sin(t * 16) * 0.22);
            ctx.scenes.drawComicPill(g, '⚡ TAP GREMLIN! (-RATINGS)', saboteur.x, saboteur.y - 52, ctx.palette.magenta, ctx.palette.cream, 12);
          }

          // Giant Mashable Ratings Button!
          if (!won) {
            const fs = finaleSpring.v;
            const bw = Math.min(310, w - 36);
            const bh = 74;
            const by = h - bh - 14;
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
