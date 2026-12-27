import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * BOSS 05 (STAGE 57): HECKLER MECHA-BOX!! ("BOSS: ROAST BOX!")
 * Grump & Hoot bolt rocket thrusters onto Box Seat #88!
 *   Phase 1: Tap/deflect giant comic insults back at the flying balcony!
 *   Phase 2: Dodge falling opera glasses & rotten tomatoes across 3 lanes!
 *   Phase 3: Mash-fire the Golden Applause Cannon to make them finally laugh!
 */
const scalingSpec = {
  id: 'boss-balcony-roast',
  control: 'boss',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      insultGoal: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      dodgeGoal: DS.stepLvl(l, [3, 3, 4, 4, 4, 4, 5, 5, 5, 5]),
      dropInterval: DS.lerpLvl(l, 0.85, 0.42),
      dropSpeedFrac: DS.lerpLvl(l, 0.72, 1.32),
      applauseGoal: DS.stepLvl(l, [5, 6, 7, 8, 9, 10, 11, 12, 13, 14]),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.insultGoal * 0.35 + p.dodgeGoal * p.dropInterval + 0.8 + p.applauseGoal * 0.14;
  },
};

export const bossBalconyRoast = {
  id: 'boss-balcony-roast',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let phase = 1; // 1 | 2 | 3
    let done = false;
    let won = false;

    let deflected = 0;
    const insults = [];
    let insSpawn = 0.12;

    let lane = 1;
    let heroX = ctx.w * 0.5;
    let dodged = 0;
    const drops = [];
    let dropSpawn = 0.2;

    let applause = 0;
    const boxSpring = ctx.spring(1, 300, 11);

    function laneX(l, w) { return w * (0.24 + l * 0.26); }
    function overallPct() {
      return Math.min(100, Math.round((deflected / p.insultGoal) * 34 + (dodged / p.dodgeGoal) * 33 + (applause / p.applauseGoal) * 33));
    }

    function tapInsult(x, y) {
      for (let i = insults.length - 1; i >= 0; i--) {
        const ins = insults[i];
        if (Math.hypot(x - ins.x, y - ins.y) < 82) {
          insults.splice(i, 1);
          deflected++;
          boxSpring.impulse(9);
          ctx.sound.slap();
          ctx.sound.combo(deflected * 2);
          ctx.juice.burst(ins.x, ins.y, { count: 14, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.cyan], speed: 280, size: 12 });
          ctx.juice.popWord('NO U!!', ins.x, ins.y - 20, ctx.palette.yellow, 28);
          ctx.progress(overallPct());
          if (deflected >= p.insultGoal) {
            phase = 2;
            insults.length = 0;
            ctx.sound.bossAlarm();
            ctx.juice.mangaFlash(2, ctx.palette.cyan);
            ctx.juice.popWord('PHASE 2: DODGE!!', ctx.w * 0.5, ctx.h * 0.36, ctx.palette.yellow, 32);
          }
          return;
        }
      }
    }

    function fireApplause() {
      applause++;
      boxSpring.impulse(10);
      ctx.sound.combo(Math.min(12, applause * 2));
      ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.36, { count: 14, shape: 'confetti', colors: [ctx.palette.yellow, ctx.palette.mint, ctx.palette.cyan], speed: 300, size: 12 });
      ctx.progress(overallPct());
      if (applause >= p.applauseGoal) {
        done = true;
        won = true;
        ctx.sound.trumpetFanfare();
        ctx.juice.mangaFlash(4, ctx.palette.yellow);
        ctx.juice.popWord('DOHOHOHO!! 🦉★', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.yellow, 38);
        ctx.complete(true, 260);
      } else {
        ctx.juice.popWord(`HA! ${applause}/${p.applauseGoal}`, ctx.w * 0.5 + (rng() - 0.5) * 90, ctx.h * 0.44, ctx.palette.yellow, 26);
      }
    }

    return {
      _debugState: () => ({ phase, insults, lane, drops, deflected, dodged, applause, p, done, won }),
      onPointerDown(x, y) {
        if (done) return;
        if (phase === 1) tapInsult(x, y);
        else if (phase === 2) { lane = x < ctx.w * 0.36 ? 0 : x > ctx.w * 0.64 ? 2 : 1; ctx.sound.pop(1.2); }
        else fireApplause();
      },
      onKeyDown(code) {
        if (done) return;
        if (phase === 1 && (code === 'Space' || code === 'Enter') && insults[0]) tapInsult(insults[0].x, insults[0].y);
        else if (phase === 2) {
          if ((code === 'ArrowLeft' || code === 'KeyA') && lane > 0) lane--;
          if ((code === 'ArrowRight' || code === 'KeyD') && lane < 2) lane++;
        } else if (phase === 3 && (code === 'Space' || code === 'Enter')) fireApplause();
      },
      update(dt, _t, w, h) {
        boxSpring.step(dt);
        if (done) return;
        if (phase === 1) {
          insSpawn -= dt;
          if (insSpawn <= 0 && deflected + insults.length < p.insultGoal) {
            insults.push({
              x: w * (0.22 + rng() * 0.56),
              y: h * 0.36,
              vx: (rng() - 0.5) * 140,
              vy: h * 0.34,
              text: rng() > 0.5 ? 'BOO!!' : 'BORING!',
            });
            insSpawn = Math.max(0.28, 0.55 - ctx.difficulty * 0.025);
          }
          for (const ins of insults) {
            ins.x += ins.vx * dt;
            ins.y += ins.vy * dt;
            if (ins.x < 64 || ins.x > w - 64) ins.vx *= -1;
            if (ins.y > h * 0.86) ins.y = h * 0.36;
          }
        } else if (phase === 2) {
          heroX += (laneX(lane, w) - heroX) * Math.min(1, dt * 18);
          dropSpawn -= dt;
          if (dropSpawn <= 0 && dodged + drops.length < p.dodgeGoal) {
            const targetLane = rng() < 0.65 ? lane : Math.floor(rng() * 3);
            drops.push({ lane: targetLane, y: h * 0.24, vy: h * p.dropSpeedFrac, prop: rng() > 0.5 ? 'operaGlasses' : 'tomato' });
            dropSpawn = p.dropInterval;
          }
          for (let i = drops.length - 1; i >= 0; i--) {
            const dr = drops[i];
            dr.y += dr.vy * dt;
            if (dr.y >= h * 0.72 && dr.y <= h * 0.88 && dr.lane === lane) {
              done = true;
              ctx.sound.bonk();
              ctx.juice.mangaFlash(2, ctx.palette.magenta);
              ctx.juice.popWord('TOMATO SPLAT!!', heroX, h * 0.6, ctx.palette.magenta, 32);
              ctx.complete(false, 0);
              return;
            }
            if (dr.y > h + 30) {
              drops.splice(i, 1);
              dodged++;
              ctx.sound.combo(dodged);
              ctx.progress(overallPct());
              if (dodged >= p.dodgeGoal) {
                phase = 3;
                ctx.sound.airhorn();
                ctx.juice.mangaFlash(2, ctx.palette.yellow);
                ctx.juice.popWord('PHASE 3: APPLAUSE CANNON!!', w * 0.5, h * 0.36, ctx.palette.yellow, 28);
              }
            }
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawTheaterBalcony(g, w, h, t);

        const hpW = Math.min(360, w - 32);
        const hpX = (w - hpW) / 2;
        g.fillStyle = ctx.palette.plum950; g.strokeStyle = ctx.palette.ink; g.lineWidth = 4;
        g.beginPath(); g.roundRect(hpX, 14, hpW, 28, 12); g.fill(); g.stroke();
        g.fillStyle = won ? ctx.palette.mintDark : ctx.palette.magenta;
        g.beginPath(); g.roundRect(hpX + 4, 18, (hpW - 8) * (overallPct() / 100), 20, 8); g.fill();
        ctx.scenes.drawCelText(g, `HECKLER MECHA-BOX • PHASE ${phase}/3`, w * 0.5, 29, 13, ctx.palette.cream);

        // Rocket-Powered Mecha Balcony Box #88!
        const bs = boxSpring.v;
        const bx = w * 0.5 + Math.sin(t * 2.5) * 26;
        const by = h * 0.28;
        g.save();
        g.translate(bx, by);
        g.scale(1 + (bs - 1) * 0.1, 1 - (bs - 1) * 0.08);
        ctx.drawPuppet(g, 'owl', won ? 'happy' : phase === 3 ? 'shocked' : 'smug', 0, -14, 126, { armWave: t * 14 });
        g.fillStyle = '#7A1233'; g.strokeStyle = ctx.palette.ink; g.lineWidth = 5;
        g.beginPath(); g.roundRect(-92, 18, 184, 48, 12); g.fill(); g.stroke();
        ctx.scenes.drawCelText(g, 'MECHA BOX #88', 0, 42, 15, ctx.palette.yellow);
        g.restore();

        if (phase === 1) {
          for (const ins of insults) {
            ctx.scenes.drawComicPill(g, ins.text, ins.x, ins.y, ctx.palette.magenta, ctx.palette.cream, 18, 0.06);
          }
          ctx.scenes.drawCelText(g, `PHASE 1: SLAP HECKLES BACK! (${deflected}/${p.insultGoal})`, w * 0.5, h * 0.93, 15, ctx.palette.yellow);
        } else if (phase === 2) {
          for (const dr of drops) {
            ctx.drawProp(g, dr.prop, laneX(dr.lane, w), dr.y, 76, 66, t * 7);
          }
          ctx.drawPuppet(g, ctx.myCastId, 'panic', heroX, h * 0.8, 102, { armWave: t * 18 });
          ctx.scenes.drawCelText(g, `PHASE 2: TAP LANES TO DODGE! (${dodged}/${p.dodgeGoal})`, w * 0.5, h * 0.94, 15, ctx.palette.yellow);
        } else {
          ctx.drawProp(g, 'applauseHeart', w * 0.5, h * 0.62, 118, 118, Math.sin(t * 10) * 0.14);
          if (!won) {
            ctx.scenes.drawComicPill(g, `🔥 MASH APPLAUSE CANNON! (${applause}/${p.applauseGoal})`, w * 0.5, h - 42, ctx.palette.yellow, ctx.palette.ink, 17, 0);
          }
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(false, 0);
        }
      },
      destroy() {},
    };
  },
};
