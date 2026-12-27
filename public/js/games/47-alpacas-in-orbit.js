import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 47: ALPACAS IN ORBIT! ("DODGE ASTEROIDS!")
 * Pilot the chrome Channel 88 Starship through spinning space hazards across 3 lanes!
 * Tap/drag vertical lanes (TOP / MID / LOW) to dodge asteroid donuts & space chickens until docking!
 */
const scalingSpec = {
  id: 'alpacas-in-orbit',
  control: 'space-pilot',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      speedFrac: DS.lerpLvl(l, 0.52, 1.15),
      spawnInterval: DS.lerpLvl(l, 0.96, 0.42),
      perWave: l >= 4 ? 2 : 1,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return Math.max(2.1, DS.computeDurationSec(6000, lvl) - 0.35);
  },
};

export const alpacasInOrbit = {
  id: 'alpacas-in-orbit',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let lane = 1; // 0 = top, 1 = mid, 2 = low
    let shipYFrac = 0.52;
    let elapsed = 0;
    const goalSec = Math.max(2.1, (ctx.durationSec || 5.6) - 0.35);
    let spawnT = 0.25;
    let done = false;
    let won = false;
    let hit = false;
    const hazards = [];

    function laneYFrac(l) { return 0.28 + l * 0.24; }

    function setLaneFromY(y, h) {
      if (done) return;
      const next = y < h * 0.4 ? 0 : y > h * 0.64 ? 2 : 1;
      if (next !== lane) {
        lane = next;
        ctx.sound.pop(1.25);
      }
    }

    return {
      _debugState: () => ({ lane, hazards, elapsed, goalSec, done, won }),
      onPointerDown(_x, y) { setLaneFromY(y, ctx.h); },
      onPointerMove(_x, y, _dx, _dy, down) { if (down) setLaneFromY(y, ctx.h); },
      onKeyDown(code) {
        if (done) return;
        if ((code === 'ArrowUp' || code === 'KeyW') && lane > 0) { lane--; ctx.sound.pop(1.3); }
        if ((code === 'ArrowDown' || code === 'KeyS') && lane < 2) { lane++; ctx.sound.pop(1.1); }
      },
      update(dt) {
        if (done) return;
        elapsed += dt;
        ctx.progress(Math.min(98, (elapsed / goalSec) * 100));
        shipYFrac += (laneYFrac(lane) - shipYFrac) * Math.min(1, dt * 16);

        spawnT -= dt;
        if (spawnT <= 0 && elapsed < goalSec - 0.5) {
          const openLane = Math.floor(rng() * 3);
          const blocked = [0, 1, 2].filter((l) => l !== openLane);
          for (let i = 0; i < p.perWave; i++) {
            hazards.push({ lane: blocked[i % blocked.length], xFrac: 1.08, prop: i % 2 === 0 ? 'rubberChicken' : 'tomato' });
          }
          spawnT = p.spawnInterval;
        }

        for (let i = hazards.length - 1; i >= 0; i--) {
          const hz = hazards[i];
          hz.xFrac -= p.speedFrac * dt;
          if (Math.abs(hz.xFrac - 0.22) < 0.065 && hz.lane === lane) {
            done = true;
            hit = true;
            ctx.sound.cannon();
            ctx.juice.mangaFlash(2, ctx.palette.magenta);
            ctx.juice.popWord('HULL BREACH!! 🚀', ctx.w * 0.3, ctx.h * shipYFrac, ctx.palette.magenta, 32);
            ctx.complete(false, 0);
            return;
          }
          if (hz.xFrac < -0.1) hazards.splice(i, 1);
        }

        if (elapsed >= goalSec) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(3, ctx.palette.cyan);
          ctx.juice.popWord('DOCKED AT CH 88!!', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.mint, 34);
          ctx.complete(true, 145);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawSpaceBridge(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          hit ? 'LOST IN SPACE!!' : won ? 'ORBITAL DOCKING!!' : 'TAP TOP / MID / LOW TO STEER!',
          w * 0.5,
          28,
          hit ? ctx.palette.magenta : won ? ctx.palette.mint : ctx.palette.yellow,
          hit ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // Space lane rails
        g.save();
        g.strokeStyle = 'rgba(29, 233, 233, 0.2)';
        g.lineWidth = 2;
        g.setLineDash([10, 10]);
        for (let l = 0; l < 3; l++) {
          const ly = h * laneYFrac(l);
          g.beginPath(); g.moveTo(0, ly); g.lineTo(w, ly); g.stroke();
        }
        g.setLineDash([]);
        g.restore();

        // Chrome Channel 88 Starship with Captain Alfonso!
        const sy = h * shipYFrac;
        ctx.drawProp(g, 'starship', w * 0.22, sy, 128, 86, Math.sin(t * 9) * 0.05);
        ctx.drawPuppet(g, 'alpaca', hit ? 'shocked' : 'smug', w * 0.22, sy - 26, 54);

        // Space Chickens & Asteroid Tomatoes!
        for (const hz of hazards) {
          ctx.drawProp(g, hz.prop, hz.xFrac * w, h * laneYFrac(hz.lane), 66, 66, t * 6);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(!hit, 80);
        }
      },
      destroy() {},
    };
  },
};
