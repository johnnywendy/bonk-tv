import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 42: BOING-BOOTS TEST! ("BOUNCE & GRAB!")
 * Rocco's prototype spring boots bounce automatically!
 * Steer Rocco left & right mid-air to smash floating golden ratings stars!
 */
const scalingSpec = {
  id: 'spring-shoes',
  control: 'air-bounce',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      starGoal: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      gravFrac: DS.lerpLvl(l, 2.2, 3.6),
      movingStars: l >= 7,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).starGoal * 0.34;
  },
};

export const springShoes = {
  id: 'spring-shoes',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let rx = ctx.w * 0.5;
    let targetX = rx;
    let ryFrac = 0.72;
    let vyFrac = -1.25;
    let collected = 0;
    let done = false;
    let won = false;
    const keys = { l: false, r: false };

    const stars = Array.from({ length: p.starGoal }, (_, i) => ({
      id: i,
      nx: 0.16 + ((i + 0.5) / p.starGoal) * 0.68,
      ny: 0.24 + (i % 2) * 0.18,
      vx: (rng() > 0.5 ? 1 : -1) * (p.movingStars ? 0.18 : 0),
      got: false,
    }));

    return {
      _debugState: () => ({ rx, ryFrac, stars, collected, starGoal: p.starGoal, done, won }),
      onPointerDown(x) { targetX = x; },
      onPointerMove(x, _y, _dx, _dy, down) { if (down) targetX = x; },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = true;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = true;
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = false;
      },
      update(dt, _t, w, h) {
        if (done) return;
        if (keys.l) targetX -= w * 0.9 * dt;
        if (keys.r) targetX += w * 0.9 * dt;
        targetX = Math.max(w * 0.1, Math.min(w * 0.9, targetX));
        rx += (targetX - rx) * Math.min(1, dt * 15);

        vyFrac += p.gravFrac * dt;
        ryFrac += vyFrac * dt;
        if (ryFrac >= 0.76) {
          ryFrac = 0.76;
          vyFrac = -Math.sqrt(2 * p.gravFrac * 0.58);
          ctx.sound.boing();
          ctx.juice.burst(rx, h * 0.78, { count: 6, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.cyan], speed: 150, size: 8 });
        }

        const hitR = 54 * Math.max(0.75, DS.viewportScale(w, h).s);
        for (const st of stars) {
          if (st.got) continue;
          if (st.vx) {
            st.nx += st.vx * dt;
            if (st.nx < 0.14 || st.nx > 0.86) st.vx *= -1;
          }
          if (Math.hypot(rx - st.nx * w, ryFrac * h - st.ny * h) <= hitR) {
            st.got = true;
            collected++;
            ctx.sound.combo(collected * 2);
            ctx.juice.burst(st.nx * w, st.ny * h, { count: 14, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.mint], speed: 260, size: 12 });
            ctx.juice.popWord('BOING!! ★', st.nx * w, st.ny * h - 18, ctx.palette.yellow, 26);
            ctx.progress((collected / p.starGoal) * 100);
            if (collected >= p.starGoal) {
              done = true;
              won = true;
              ctx.sound.trumpetFanfare();
              ctx.juice.mangaFlash(3, ctx.palette.yellow);
              ctx.complete(true, 145);
            }
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawStuntArena(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'SPRING-BOOT CHAMPION!!' : `STEER MID-AIR! STARS: ${collected} / ${p.starGoal}`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        // Floating Golden Ratings Stars!
        for (const st of stars) {
          if (st.got) continue;
          const sx = st.nx * w;
          const sy = st.ny * h + Math.sin(t * 6 + st.id) * 6;
          ctx.scenes.drawCelText(g, '★', sx, sy, 44, ctx.palette.yellow);
        }

        // Bouncing Rocco with spring coils under boots!
        const ry = ryFrac * h;
        g.save();
        g.strokeStyle = ctx.palette.cyan;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(rx - 14, ry + 36);
        g.lineTo(rx + 14, ry + 44);
        g.lineTo(rx - 14, ry + 52);
        g.lineTo(rx + 14, ry + 60);
        g.stroke();
        g.restore();
        ctx.drawPuppet(g, 'goat', won ? 'hyped' : 'happy', rx, ry, 96, { rot: (targetX - rx) * 0.004, armWave: t * 18 });
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(collected >= p.starGoal, 0);
        }
      },
      destroy() {},
    };
  },
};
