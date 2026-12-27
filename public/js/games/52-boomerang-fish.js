import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 52: BOOMERANG FISH! ("FLING & CATCH!")
 * Lew Zealand Tribute! Tap to fling glowing studio trout outward —
 * they loop right back like boomerangs! Tap again right as each trout enters your catch ring!
 */
const scalingSpec = {
  id: 'boomerang-fish',
  control: 'boomerang-catch',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [2, 2, 2, 3, 3, 3, 3, 4, 4, 4]),
      flightSec: DS.lerpLvl(l, 1.32, 0.58),
      catchWindowFrac: DS.lerpLvl(l, 0.24, 0.115),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.goal * p.flightSec * 0.92;
  },
};

export const boomerangFish = {
  id: 'boomerang-fish',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    let caught = 0;
    let state = 'ready'; // ready | flying
    let flightP = 0; // 0 -> 1 boomerang loop
    let done = false;
    let won = false;
    const netSpring = ctx.spring(1, 320, 12);

    function action() {
      if (done) return;
      if (state === 'ready') {
        state = 'flying';
        flightP = 0;
        ctx.sound.dash();
        ctx.juice.popWord('FLING!! 🐟', ctx.w * 0.34, ctx.h * 0.54, ctx.palette.cyan, 26);
      } else if (state === 'flying') {
        netSpring.impulse(9);
        const err = Math.abs(flightP - 0.90);
        if (err <= p.catchWindowFrac) {
          caught++;
          state = 'ready';
          flightP = 0;
          ctx.sound.splash();
          ctx.sound.combo(caught * 2);
          ctx.juice.hitstop(0.035);
          ctx.juice.burst(ctx.w * 0.24, ctx.h * 0.62, { count: 14, shape: 'star', colors: [ctx.palette.cyan, ctx.palette.yellow], speed: 240, size: 11 });
          ctx.juice.popWord('BOOMERANG!! 🐟', ctx.w * 0.32, ctx.h * 0.44, ctx.palette.mint, 28);
          ctx.progress((caught / p.goal) * 100);
          if (caught >= p.goal) {
            done = true;
            won = true;
            ctx.sound.trumpetFanfare();
            ctx.juice.mangaFlash(3, ctx.palette.cyan);
            ctx.complete(true, 145);
          }
        } else {
          ctx.sound.bonk();
          ctx.juice.popWord('TOO EARLY!', ctx.w * 0.32, ctx.h * 0.5, ctx.palette.magenta, 24);
        }
      }
    }

    return {
      _debugState: () => ({ state, flightP, inCatchWindow: state === 'flying' && Math.abs(flightP - 0.90) <= p.catchWindowFrac, caught, goal: p.goal, done, won }),
      onPointerDown() { action(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') action(); },
      update(dt) {
        netSpring.step(dt);
        if (done) return;
        if (state === 'flying') {
          flightP += dt / p.flightSec;
          if (flightP > 1.06) {
            state = 'ready';
            flightP = 0;
            ctx.sound.bonk();
            ctx.juice.popWord('MISSED FISH!', ctx.w * 0.24, ctx.h * 0.56, ctx.palette.magenta, 26);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawTheaterBalcony(g, w, h, t);

        const inCatch = state === 'flying' && Math.abs(flightP - 0.90) <= p.catchWindowFrac;
        ctx.scenes.drawComicPill(
          g,
          won ? 'FISH ACT ENCORE!!' : state === 'ready' ? `TAP TO FLING TROUT (${caught}/${p.goal})` : inCatch ? '⚡ CATCH IT NOW!! ⚡' : 'WAIT FOR BOOMERANG RETURN!',
          w * 0.5,
          28,
          won || inCatch ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        const homeX = w * 0.24;
        const homeY = h * 0.64;
        ctx.drawPuppet(g, 'frog', won ? 'hyped' : inCatch ? 'happy' : 'smug', homeX, homeY + 18, 124, {
          sx: 1 + (netSpring.v - 1) * 0.12,
          armWave: state === 'flying' ? t * 14 : 0,
        });

        // Glowing return catch ring
        g.save();
        g.strokeStyle = inCatch ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = inCatch ? 7 : 4;
        g.setLineDash([8, 8]);
        g.beginPath();
        g.arc(homeX + 42, homeY - 20, 48, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        g.restore();

        // Boomerang Trout arcing across the theater!
        if (state === 'flying') {
          const arcX = homeX + 42 + Math.sin(flightP * Math.PI) * (w * 0.56);
          const arcY = homeY - 20 - Math.sin(flightP * Math.PI * 2) * (h * 0.22);
          ctx.drawProp(g, 'trout', arcX, arcY, 108, 66, flightP * Math.PI * 6);
        } else if (!won) {
          ctx.drawProp(g, 'trout', homeX + 54, homeY - 22, 92, 56, -0.2);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(caught >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
