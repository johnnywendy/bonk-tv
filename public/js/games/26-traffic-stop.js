import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 26: CROSSWALK BOSS! ("STOP OR GO!") — Split-Decision Traffic Reflex
 * Buff Grandma Olga directs wild Tokyo crosswalk traffic!
 * Cute Rubber Duckies 🦆 = tap STOP 🛑! Screaming Ambulance 🚑 = tap GO 🟢!
 */
const scalingSpec = {
  id: 'traffic-stop',
  control: 'decision',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 3, 4, 4, 5, 5, 6, 6, 7, 7]),
      flipSides: l >= 9,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.22;
  },
};

export const trafficStop = {
  id: 'traffic-stop',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const goal = pCfg.goal;
    let cleared = 0;
    let done = false;
    let won = false;
    let current = null;
    let itemX = 0;
    const olgaSpring = ctx.spring(1, 320, 12);

    function spawnNext() {
      const isDuck = rng() > 0.5;
      current = {
        type: isDuck ? 'duck' : 'ambulance',
        correct: isDuck ? 'stop' : 'go',
        label: isDuck ? 'DUCKIES CROSSING!' : 'EMERGENCY SIREN!',
      };
      itemX = -80;
    }
    spawnNext();

    function decide(choice) {
      if (done || !current) return;
      olgaSpring.impulse(8);
      if (choice === current.correct) {
        cleared++;
        ctx.sound.combo(cleared * 2);
        ctx.juice.hitstop(0.035);
        ctx.juice.punch(0, -8, 0.05, 8);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.54, {
          count: 14,
          shape: 'star',
          colors: [choice === 'stop' ? ctx.palette.magenta : ctx.palette.mint, ctx.palette.yellow],
          speed: 260,
          size: 12,
        });
        ctx.juice.popWord(choice === 'stop' ? 'QUACK SAFE!!' : 'ZOOM THROUGH!!', ctx.w * 0.5, ctx.h * 0.44, choice === 'stop' ? ctx.palette.yellow : ctx.palette.mint, 28);
        ctx.progress((cleared / goal) * 100);
        if (cleared >= goal) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.complete(true, 145);
        } else {
          spawnNext();
        }
      } else {
        done = true;
        won = false;
        ctx.sound.bonk();
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.punch(12, 10, 0.1, 16);
        ctx.juice.popWord(current.type === 'duck' ? 'OH NO, DUCKIES!!' : 'BLOCKED SIREN!!', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 32);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ current, cleared, goal, done, won }),
      onPointerDown(x) {
        decide(x < ctx.w * 0.5 ? 'stop' : 'go');
      },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') decide('stop');
        else if (code === 'ArrowRight' || code === 'KeyD') decide('go');
      },
      update(dt, _t, w) {
        olgaSpring.step(dt);
        if (done) return;
        itemX += (w * 0.5 - itemX) * Math.min(1, dt * 12);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawCrosswalk(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'TRAFFIC LEGEND!!' : done ? 'HONK PILEUP!!' : `CALLS: ${cleared} / ${goal}  •  🦆=STOP  🚑=GO`,
          w * 0.5,
          30,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          13
        );

        // Grandma Olga on sidewalk left directing traffic!
        const os = olgaSpring.v;
        ctx.drawPuppet(g, 'bear', won ? 'hyped' : done ? 'shocked' : 'smug', w < 480 ? 74 : w * 0.16, h * 0.56, Math.min(136, w * 0.28), {
          sx: 1 + (os - 1) * 0.12,
          sy: 1 - (os - 1) * 0.1,
          armWave: t * 14,
        });

        // Approaching Rubber Ducky Parade OR Turbo Ambulance in center of crosswalk!
        if (current) {
          const cy = h * 0.6;
          if (current.type === 'duck') {
            ctx.drawProp(g, 'duck', itemX - 38, cy + Math.abs(Math.sin(t * 10)) * -10, 92, 84, Math.sin(t * 10) * 0.08);
            ctx.drawProp(g, 'duck', itemX + 42, cy + 8 + Math.abs(Math.sin(t * 10 + 1)) * -10, 74, 68, Math.sin(t * 10 + 1) * 0.08);
          } else {
            ctx.drawProp(g, 'ambulance', itemX, cy + Math.sin(t * 36) * 2.5, 194, 136, 0);
          }
          ctx.scenes.drawComicPill(g, current.label, itemX, h * 0.42, ctx.palette.cream, ctx.palette.ink, 14, -0.02);
        }

        // Giant Split Decision Buttons: 🛑 STOP (left) vs 🟢 GO (right)!
        const pad = 16;
        const bh = 68;
        const bw = (w - pad * 3) / 2;
        const by = h - bh - 12;
        for (const [bx, col, txt, tc] of [
          [pad, ctx.palette.magenta, '🛑 STOP (🦆)', ctx.palette.cream],
          [pad * 2 + bw, ctx.palette.mint, '🟢 GO!! (🚑)', ctx.palette.ink],
        ]) {
          g.save();
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(bx + 4, by + 4, bw, bh, 15);
          g.fill();
          g.fillStyle = col;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.roundRect(bx, by, bw, bh, 15);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, txt, bx + bw / 2, by + bh / 2 + 1, w < 440 ? 17 : 21, tc);
          g.restore();
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(cleared >= goal, 0);
        }
      },
      destroy() {},
    };
  },
};
