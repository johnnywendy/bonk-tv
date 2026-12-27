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
      const next = x < w * 0.36 ? 0 : x > w * 0.64 ? 2 : 1;
      if (next !== lane) {
        lane = next;
        cartSpring.impulse(5);
        ctx.sound.pop(1.2);
      }
    }

    return {
      _debugState: () => ({ lane, hazards, elapsed, goalSec, done, crashed }),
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
          if (hz.depth >= 0.82 && hz.depth <= 1.04 && hz.lane === lane) {
            done = true;
            crashed = true;
            ctx.sound.bonk();
            ctx.juice.mangaFlash(2, ctx.palette.magenta);
            ctx.juice.punch(0, 16, 0.12, 20);
            ctx.juice.burst(cartX, ctx.h * 0.78, {
              count: 24,
              shape: 'star',
              colors: ['#24B558', ctx.palette.yellow, ctx.palette.magenta],
              speed: 350,
              size: 13,
            });
            ctx.juice.popWord('CLEANUP AISLE 8!', w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 30);
            ctx.complete(false, 0);
            return;
          }
          if (!hz.dodged && hz.depth > 1.04) {
            hz.dodged = true;
            ctx.sound.combo(2);
            ctx.juice.popWord('SWERVE!!', cartX, ctx.h * 0.64, ctx.palette.cyan, 22);
          }
          if (hz.depth > 1.3) hazards.splice(i, 1);
        }

        if (elapsed >= goalSec) {
          done = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(2, ctx.palette.mint);
          ctx.juice.popWord('CHECKOUT!!', w * 0.5, ctx.h * 0.48, ctx.palette.mint, 38);
          ctx.complete(true, 130);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawSupermarketAisle(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          crashed ? 'AISLE WIPEOUT!!' : done ? 'TURBO CHECKOUT!!' : 'TAP / DRAG LANES TO DODGE!',
          w * 0.5,
          30,
          crashed ? ctx.palette.magenta : done ? ctx.palette.mint : ctx.palette.yellow,
          crashed ? ctx.palette.cream : ctx.palette.ink,
          14
        );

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
        const cy = h * 0.79;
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

        // Subtle tap-lane arrows at bottom corners
        if (!done) {
          ctx.scenes.drawCelText(g, '◀', w * 0.14, h * 0.9, 26, ctx.palette.tangerine);
          ctx.scenes.drawCelText(g, '▶', w * 0.86, h * 0.9, 26, ctx.palette.tangerine);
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
