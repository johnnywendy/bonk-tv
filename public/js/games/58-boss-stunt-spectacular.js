import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * BOSS 06 (STAGE 58): ROCCO'S MEGA STUNT!! ("BOSS: MEGA STUNT!")
 *   Phase 1: Tap when aligned to blast Rocco through 3 moving rings of fire!
 *   Phase 2: Mid-air steer Rocco across 3 lanes past flying rubber chickens!
 *   Phase 3: Tap to nail the precision parachute bullseye into the giant custard pie!
 */
const scalingSpec = {
  id: 'boss-stunt-spectacular',
  control: 'boss',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      ringGoal: DS.stepLvl(l, [2, 2, 3, 3, 3, 3, 4, 4, 4, 4]),
      ringSpeed: DS.lerpLvl(l, 2.2, 4.8),
      dodgeGoal: DS.stepLvl(l, [3, 3, 4, 4, 4, 4, 5, 5, 5, 5]),
      chickenInterval: DS.lerpLvl(l, 0.82, 0.40),
      chuteSpeed: DS.lerpLvl(l, 2.2, 4.8),
      chuteTol: DS.lerpLvl(l, 0.22, 0.11),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.ringGoal * 0.55 + p.dodgeGoal * p.chickenInterval + 1.1;
  },
};

export const bossStuntSpectacular = {
  id: 'boss-stunt-spectacular',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let phase = 1; // 1 | 2 | 3
    let done = false;
    let won = false;

    let ringsCleared = 0;
    let ringPhase = 0;

    let lane = 1;
    let roccoX = ctx.w * 0.5;
    let dodged = 0;
    let chickenT = 0.2;
    const chickens = [];

    let chutePhase = 0;
    let chuteXFrac = 0.5;

    function laneX(l, w) { return w * (0.24 + l * 0.26); }
    function overallPct() {
      return Math.min(100, Math.round((ringsCleared / p.ringGoal) * 34 + (dodged / p.dodgeGoal) * 33 + (won ? 33 : 0)));
    }

    function tapAction(x) {
      if (done) return;
      if (phase === 1) {
        const offset = Math.abs(Math.sin(ringPhase));
        if (offset <= 0.45) {
          ringsCleared++;
          ctx.sound.cannon();
          ctx.sound.combo(ringsCleared * 2);
          ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.48, { count: 16, shape: 'star', colors: [ctx.palette.tangerine, ctx.palette.yellow], speed: 280, size: 12 });
          ctx.juice.popWord('RING CLEAR!! 🔥', ctx.w * 0.5, ctx.h * 0.36, ctx.palette.yellow, 28);
          ctx.progress(overallPct());
          if (ringsCleared >= p.ringGoal) {
            phase = 2;
            ctx.sound.bossAlarm();
            ctx.juice.mangaFlash(2, ctx.palette.cyan);
            ctx.juice.popWord('PHASE 2: SKY DODGE!', ctx.w * 0.5, ctx.h * 0.36, ctx.palette.yellow, 30);
          }
        } else {
          ctx.sound.bonk();
          ctx.juice.popWord('WAIT FOR CENTER!', ctx.w * 0.5, ctx.h * 0.42, ctx.palette.magenta, 24);
        }
      } else if (phase === 2) {
        lane = x < ctx.w * 0.36 ? 0 : x > ctx.w * 0.64 ? 2 : 1;
        ctx.sound.pop(1.2);
      } else if (phase === 3) {
        const err = Math.abs(chuteXFrac - 0.5);
        if (err <= p.chuteTol) {
          done = true;
          won = true;
          ctx.sound.pieSplat();
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(4, ctx.palette.yellow);
          ctx.juice.popWord('BULLSEYE PIE!! 🥧🐐', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.mint, 36);
          ctx.progress(100);
          ctx.complete(true, 260);
        } else {
          ctx.sound.bonk();
          ctx.juice.popWord('WAIT FOR PIE!!', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.magenta, 26);
        }
      }
    }

    return {
      _debugState: () => ({ phase, ringOffset: Math.abs(Math.sin(ringPhase)), lane, chickens, chuteXFrac, chuteTol: p.chuteTol, done, won }),
      onPointerDown(x) { tapAction(x); },
      onKeyDown(code) {
        if (done) return;
        if (phase === 2) {
          if ((code === 'ArrowLeft' || code === 'KeyA') && lane > 0) lane--;
          if ((code === 'ArrowRight' || code === 'KeyD') && lane < 2) lane++;
        } else if (code === 'Space' || code === 'Enter') {
          tapAction(ctx.w * 0.5);
        }
      },
      update(dt, _t, w, h) {
        if (done) return;
        if (phase === 1) {
          ringPhase += p.ringSpeed * dt;
        } else if (phase === 2) {
          roccoX += (laneX(lane, w) - roccoX) * Math.min(1, dt * 18);
          chickenT -= dt;
          if (chickenT <= 0 && dodged + chickens.length < p.dodgeGoal) {
            const tl = rng() < 0.65 ? lane : Math.floor(rng() * 3);
            chickens.push({ lane: tl, y: h * 0.16, vy: h * 0.95 });
            chickenT = p.chickenInterval;
          }
          for (let i = chickens.length - 1; i >= 0; i--) {
            const ch = chickens[i];
            ch.y += ch.vy * dt;
            if (ch.y >= h * 0.68 && ch.y <= h * 0.86 && ch.lane === lane) {
              done = true;
              ctx.sound.rubberChicken(1.0);
              ctx.juice.mangaFlash(2, ctx.palette.magenta);
              ctx.juice.popWord('CHICKEN COLLISION!!', roccoX, h * 0.56, ctx.palette.magenta, 30);
              ctx.complete(false, 0);
              return;
            }
            if (ch.y > h + 30) {
              chickens.splice(i, 1);
              dodged++;
              ctx.sound.combo(dodged);
              ctx.progress(overallPct());
              if (dodged >= p.dodgeGoal) {
                phase = 3;
                ctx.sound.airhorn();
                ctx.juice.mangaFlash(2, ctx.palette.yellow);
                ctx.juice.popWord('PHASE 3: PARACHUTE PIE!', w * 0.5, h * 0.36, ctx.palette.yellow, 28);
              }
            }
          }
        } else if (phase === 3) {
          chutePhase += p.chuteSpeed * dt;
          chuteXFrac = 0.5 + Math.sin(chutePhase) * 0.34;
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawStuntArena(g, w, h, t);

        const hpW = Math.min(360, w - 32);
        const hpX = (w - hpW) / 2;
        g.fillStyle = ctx.palette.plum950; g.strokeStyle = ctx.palette.ink; g.lineWidth = 4;
        g.beginPath(); g.roundRect(hpX, 14, hpW, 28, 12); g.fill(); g.stroke();
        g.fillStyle = won ? ctx.palette.mintDark : ctx.palette.tangerine;
        g.beginPath(); g.roundRect(hpX + 4, 18, (hpW - 8) * (overallPct() / 100), 20, 8); g.fill();
        ctx.scenes.drawCelText(g, `ROCCO'S MEGA STUNT • PHASE ${phase}/3`, w * 0.5, 29, 13, ctx.palette.cream);

        if (phase === 1) {
          const rx = w * 0.5 + Math.sin(ringPhase) * w * 0.3;
          const aligned = Math.abs(Math.sin(ringPhase)) <= 0.45;
          g.save();
          g.strokeStyle = aligned ? ctx.palette.mint : ctx.palette.tangerine;
          g.lineWidth = 10;
          g.beginPath(); g.arc(rx, h * 0.48, 66, 0, Math.PI * 2); g.stroke();
          g.restore();
          ctx.drawPuppet(g, 'goat', aligned ? 'hyped' : 'smug', w * 0.5, h * 0.78, 114, { armWave: t * 14 });
          ctx.scenes.drawComicPill(g, aligned ? '🔥 BLAST THROUGH RING!! 🔥' : `TAP WHEN RING CENTERS (${ringsCleared}/${p.ringGoal})`, w * 0.5, h - 32, aligned ? ctx.palette.mint : ctx.palette.yellow, ctx.palette.ink, 14, 0);
        } else if (phase === 2) {
          for (const ch of chickens) {
            ctx.drawProp(g, 'rubberChicken', laneX(ch.lane, w), ch.y, 58, 82, t * 8);
          }
          ctx.drawPuppet(g, 'goat', 'panic', roccoX, h * 0.78, 108, { armWave: t * 20 });
          ctx.scenes.drawCelText(g, `PHASE 2: DODGE CHICKENS! (${dodged}/${p.dodgeGoal})`, w * 0.5, h * 0.94, 15, ctx.palette.yellow);
        } else {
          const hot = Math.abs(chuteXFrac - 0.5) <= p.chuteTol;
          ctx.drawProp(g, 'creamPie', w * 0.5, h * 0.78, 168, 116, 0);
          const gx = w * chuteXFrac;
          g.save();
          g.fillStyle = ctx.palette.magenta; g.strokeStyle = ctx.palette.ink; g.lineWidth = 4;
          g.beginPath(); g.arc(gx, h * 0.28, 52, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
          g.restore();
          ctx.drawPuppet(g, 'goat', won ? 'hyped' : 'happy', gx, h * 0.40, 92);
          ctx.scenes.drawComicPill(g, hot ? '⚡ DROP INTO PIE NOW!! ⚡' : 'TAP WHEN OVER GIANT PIE!', w * 0.5, h - 30, hot ? ctx.palette.mint : ctx.palette.yellow, ctx.palette.ink, 15, 0);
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
