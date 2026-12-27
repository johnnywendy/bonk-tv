import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 08: TURBO CART! ("DODGE!")
 * Grandma Olga tears down Aisle 88 in a rocket-boosted shopping cart!
 * Tap Left / Right (or drag) across 3 lanes to dodge flying watermelons & banana peels!
 */
const scalingSpec = {
  id: 'granny-cart',
  control: 'dodge',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      hazardSpeed: DS.lerpLvl(l, 0.92, 2.05),
      spawnInterval: DS.lerpLvl(l, 1.05, 0.44),
      hazardsPerWave: l >= 3 ? 2 : 1,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return Math.max(2.1, DS.computeDurationSec(6000, lvl) - 0.35);
  },
};

export const grannyCart = {
  id: 'granny-cart',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let lane = 1; // 0, 1, 2
    let cartX = ctx.w * 0.5;
    let done = false;
    let crashed = false;
    let elapsed = 0;
    let driftStreak = 0;
    let spawnTimer = 0.25;
    const hazards = [];
    const cartSpring = ctx.spring(1, 320, 14);
    const goalSec = Math.max(2.1, (ctx.durationSec || 5.5) - 0.35);

    function laneX(l, w, depth = 1) {
      const spread = (w * 0.28) * (0.35 + depth * 0.65);
      return w * 0.5 + (l - 1) * spread;
    }

    function setLaneFromX(x, w) {
      if (done) return;
      const next = x < w / 3 ? 0 : x > (w * 2) / 3 ? 2 : 1;
      if (next !== lane) {
        lane = next;
        cartSpring.impulse(5);
        ctx.sound.pop(1.2);
      }
    }

    return {
      _debugState: () => ({ lane, hazards, driftStreak, elapsed, goalSec, done, crashed }),
      onPointerDown(x) { setLaneFromX(x, ctx.w); },
      onPointerMove(x, _y, _dx, _dy, down) { if (down) setLaneFromX(x, ctx.w); },
      onKeyDown(code) {
        if (done) return;
        if ((code === 'ArrowLeft' || code === 'KeyA') && lane > 0) {
          lane--;
          cartSpring.impulse(5);
          ctx.sound.pop(1.2);
        } else if ((code === 'ArrowRight' || code === 'KeyD') && lane < 2) {
          lane++;
          cartSpring.impulse(5);
          ctx.sound.pop(1.2);
        }
      },
      update(dt, _t, w) {
        cartSpring.step(dt);
        if (done) return;
        elapsed += dt;
        ctx.progress(Math.min(98, (elapsed / goalSec) * 100));

        const targetX = laneX(lane, w, 1);
        cartX += (targetX - cartX) * Math.min(1, dt * 18);

        spawnTimer -= dt;
        if (spawnTimer <= 0 && elapsed < goalSec - 0.5) {
          const openLane = Math.floor(rng() * 3);
          const count = pCfg.hazardsPerWave;
          const lanes = [0, 1, 2].filter((l) => l !== openLane);
          for (let i = 0; i < count; i++) {
            const hl = lanes[i % lanes.length];
            hazards.push({
              lane: hl,
              depth: 0,
              prop: (hazards.length + i) % 2 === 0 ? 'watermelon' : 'bananaPeel',
              dodged: false,
            });
          }
          spawnTimer = pCfg.spawnInterval;
        }

        const speed = pCfg.hazardSpeed;
        for (let i = hazards.length - 1; i >= 0; i--) {
          const hz = hazards[i];
          hz.depth += speed * dt;
          if (hz.depth >= 0.76 && hz.depth <= 0.90 && hz.lane === lane) {
            done = true;
            crashed = true;
            ctx.sound.bonk();
            ctx.juice.hitstop(0.06);
            ctx.juice.mangaFlash(2, ctx.palette.magenta);
            ctx.juice.punch(0, 16, 0.12, 20);
            ctx.juice.burst(cartX, ctx.h * 0.76, {
              count: 28,
              shape: 'star',
              colors: ['#24B558', ctx.palette.yellow, ctx.palette.magenta],
              speed: 360,
              size: 13,
            });
            ctx.juice.popWord('CLEANUP AISLE 8! 🍉', w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 30);
            ctx.complete(false, 0);
            return;
          }
          if (!hz.dodged && hz.depth > 0.90) {
            hz.dodged = true;
            driftStreak++;
            ctx.sound.combo(Math.min(10, driftStreak * 2));
            ctx.juice.burst(cartX, ctx.h * 0.78, { count: 8, shape: 'star', colors: [ctx.palette.cyan, ctx.palette.yellow], speed: 190, size: 9 });
            ctx.juice.popWord(driftStreak >= 3 ? `TURBO DRIFT ×${driftStreak}!! 🔥` : 'SWERVE!!', cartX, ctx.h * 0.62, driftStreak >= 3 ? ctx.palette.yellow : ctx.palette.cyan, driftStreak >= 3 ? 25 : 22);
          }
          if (hz.depth > 1.3) hazards.splice(i, 1);
        }

        if (elapsed >= goalSec) {
          done = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.burst(cartX, ctx.h * 0.68, { count: 24, shape: 'star', colors: [ctx.palette.mint, ctx.palette.yellow, '#FFFFFF'], speed: 320, size: 12 });
          ctx.juice.popWord('TURBO CHECKOUT!! 🏁', w * 0.5, ctx.h * 0.48, ctx.palette.mint, 36);
          ctx.complete(true, driftStreak >= 3 ? 150 : 130);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawSupermarketAisle(g, w, h, t);
        if (driftStreak >= 3 && !crashed) {
          ctx.scenes.drawSpeedlines(g, w, h, 0.18, ctx.palette.cyan);
        }

        ctx.scenes.drawComicPill(
          g,
          crashed ? 'AISLE WIPEOUT!! 🍉' : done ? 'TURBO CHECKOUT!! 🏁' : driftStreak >= 3 ? `🔥 DRIFT STREAK ×${driftStreak}!` : 'TAP L / C / R LANE TO DODGE!',
          w * 0.5,
          30,
          crashed ? ctx.palette.magenta : done ? ctx.palette.mint : driftStreak >= 3 ? ctx.palette.cyan : ctx.palette.yellow,
          crashed ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // Rushing Checkered Checkout Finish Tape in the final 0.85s!
        if (!crashed && elapsed > goalSec - 0.85) {
          const finT = Math.min(1, (elapsed - (goalSec - 0.85)) / 0.85);
          const finY = h * (0.38 + finT * finT * 0.42);
          const finHalf = w * (0.20 + finT * 0.28);
          g.save();
          g.fillStyle = ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.fillRect(w * 0.5 - finHalf, finY - 10, finHalf * 2, 20);
          g.strokeRect(w * 0.5 - finHalf, finY - 10, finHalf * 2, 20);
          ctx.scenes.drawCelText(g, '🏁 EXPRESS CHECKOUT 🏁', w * 0.5, finY + 1, 12 + finT * 4, ctx.palette.ink);
          g.restore();
        }

        // Floor danger lane warning stripes for lanes with active incoming hazards!
        const dangerLanes = [false, false, false];
        for (const hz of hazards) {
          if (hz.depth >= 0.04 && hz.depth <= 0.90) dangerLanes[hz.lane] = true;
        }
        for (let l = 0; l < 3; l++) {
          if (!dangerLanes[l]) continue;
          const topX = laneX(l, w, 0.08);
          const botX = laneX(l, w, 1.0);
          const topHalf = w * 0.055;
          const botHalf = w * 0.135;
          const yTop = h * 0.37;
          const yBot = h * 0.88;
          const pulseAlpha = 0.20 + Math.abs(Math.sin(t * 14)) * 0.16;
          g.save();
          g.fillStyle = `rgba(255, 46, 136, ${pulseAlpha.toFixed(2)})`;
          g.beginPath();
          g.moveTo(topX - topHalf, yTop);
          g.lineTo(topX + topHalf, yTop);
          g.lineTo(botX + botHalf, yBot);
          g.lineTo(botX - botHalf, yBot);
          g.closePath();
          g.fill();
          // Pulsing yellow hazard chevron bars across floor lane
          g.strokeStyle = `rgba(255, 224, 51, ${(pulseAlpha * 2.1).toFixed(2)})`;
          g.lineWidth = 4;
          for (let s = 0; s < 3; s++) {
            const sd = 0.28 + s * 0.24;
            const sy = h * 0.36 + h * 0.52 * (sd * sd);
            const sx = laneX(l, w, sd);
            const sh = w * (0.05 + sd * 0.065);
            g.beginPath();
            g.moveTo(sx - sh, sy);
            g.lineTo(sx, sy + 10);
            g.lineTo(sx + sh, sy);
            g.stroke();
          }
          g.restore();
        }

        // Render incoming rolling watermelons & banana peels with perspective scaling!
        const sorted = [...hazards].sort((a, b) => a.depth - b.depth);
        for (const hz of sorted) {
          const d = Math.max(0.05, hz.depth);
          const hx = laneX(hz.lane, w, d);
          const hy = h * 0.36 + (h * 0.52) * (d * d);
          const sz = 28 + d * 68;
          // Ground shadow
          g.fillStyle = 'rgba(18,16,26,0.28)';
          g.beginPath();
          g.ellipse(hx, hy + sz * 0.35, sz * 0.42, sz * 0.14, 0, 0, Math.PI * 2);
          g.fill();
          ctx.drawProp(g, hz.prop, hx, hy, sz, sz, hz.prop === 'watermelon' ? t * 10 : Math.sin(t * 8) * 0.2);
        }

        // Rocket-Boosted Shopping Cart with Grandma Olga inside!
        const cy = h * 0.76;
        const cs = cartSpring.v;
        g.save();
        g.translate(cartX, cy);
        g.scale(1 + (cs - 1) * 0.12, 1 - (cs - 1) * 0.08);

        // Twin neon rocket exhaust flames!
        for (const ex of [-28, 28]) {
          const fl = 22 + Math.sin(t * 44 + ex) * 10;
          g.fillStyle = ctx.palette.tangerine;
          g.beginPath();
          g.moveTo(ex - 9, 26);
          g.lineTo(ex + 9, 26);
          g.lineTo(ex, 26 + fl);
          g.closePath();
          g.fill();
          g.fillStyle = ctx.palette.yellow;
          g.beginPath();
          g.moveTo(ex - 5, 26);
          g.lineTo(ex + 5, 26);
          g.lineTo(ex, 26 + fl * 0.6);
          g.closePath();
          g.fill();
        }

        // Olga sitting proudly in cart!
        ctx.drawPuppet(g, 'bear', crashed ? 'shocked' : 'hyped', 0, -28, 108, {
          armWave: t * 16,
        });

        // Chrome wire shopping cart basket in front
        g.fillStyle = 'rgba(220, 232, 245, 0.78)';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(-48, -12);
        g.lineTo(48, -12);
        g.lineTo(38, 30);
        g.lineTo(-38, 30);
        g.closePath();
        g.fill();
        g.stroke();
        // Wire grid bars
        g.strokeStyle = '#53627A';
        g.lineWidth = 3;
        for (let bx = -24; bx <= 24; bx += 16) {
          g.beginPath();
          g.moveTo(bx, -10);
          g.lineTo(bx * 0.85, 28);
          g.stroke();
        }
        // Red cart handle bar
        g.fillStyle = ctx.palette.magenta;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(-50, -18, 100, 12, 6);
        g.fill();
        g.stroke();
        g.restore();

        // 3 clear clickable L | C | R lane tap-pads at bottom!
        if (!done) {
          const padGap = 10;
          const padW = (w - padGap * 4) / 3;
          const padH = 44;
          const padY = h - padH - 8;
          const labels = ['◀ L', 'C', 'R ▶'];
          for (let l = 0; l < 3; l++) {
            const px = padGap + l * (padW + padGap);
            const active = lane === l;
            const warn = dangerLanes[l];
            g.save();
            g.fillStyle = ctx.palette.ink;
            g.beginPath();
            g.roundRect(px + 3, padY + 3, padW, padH, 12);
            g.fill();
            g.fillStyle = active
              ? (warn ? ctx.palette.tangerine : ctx.palette.yellow)
              : warn
              ? '#5A1B3D'
              : '#251C3D';
            g.strokeStyle = warn ? ctx.palette.magenta : ctx.palette.ink;
            g.lineWidth = 3.5;
            g.beginPath();
            g.roundRect(px, padY, padW, padH, 12);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(
              g,
              warn && !active ? `⚠ ${labels[l]}` : labels[l],
              px + padW / 2,
              padY + padH / 2 + 1,
              w < 420 ? 15 : 17,
              active ? ctx.palette.ink : ctx.palette.cream
            );
            g.restore();
          }
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(!crashed, 80);
        }
      },
      destroy() {},
    };
  },
};
