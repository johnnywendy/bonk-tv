import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 07: COOKIE HEIST! ("HOLD & FREEZE!")
 * Hold screen (or Space) to sneak cookies while Grandma Olga snores!
 * RELEASE when "!" flashes and her eyes snap open!
 * Rebalanced v4: Guaranteed ample safe sleep windows, fair human-reaction awake grace
 * (180ms LVL 1 -> 75ms LVL 10), and Kaizo fake-out twitches at LVL 8-10!
 */
const scalingSpec = {
  id: 'bear-sneak',
  control: 'hold-freeze',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      fillRate: Math.round(DS.lerpLvl(l, 56, 78)), // %/sec (LVL 1: ~1.79s hold, LVL 10: ~1.28s hold)
      sleepDur: DS.lerpLvl(l, 1.42, 0.64),
      warnDur: DS.lerpLvl(l, 0.72, 0.28),
      awakeDur: DS.lerpLvl(l, 0.68, 0.44),
      graceSec: DS.lerpLvl(l, 0.18, 0.075),
      fakeTwitchChance: l >= 8 ? DS.lerpLvl(l, 0, 0.42) : 0,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 100 / p.fillRate;
  },
};

export const bearSneak = {
  id: 'bear-sneak',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);

    let holding = false;
    let progress = 0; // 0..100
    let done = false;
    let busted = false;
    let bearState = 'sleep'; // sleep | warn | awake
    let stateTimer = p.sleepDur;
    let awakeElapsed = 0;
    let fakeTwitchTimer = 0;
    let nextFakeAt = p.fakeTwitchChance > 0 ? p.sleepDur * 0.45 : 99;
    let lastCookieMilestone = 0;
    const thiefSpring = ctx.spring(1, 300, 14);

    return {
      _debugState: () => ({ bearState, awakeElapsed, graceSec: p.graceSec, progress, done, busted, holding }),
      onPointerDown() { holding = true; },
      onPointerUp() { holding = false; },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') holding = true; },
      onKeyUp(code) { if (code === 'Space' || code === 'Enter') holding = false; },
      update(dt) {
        thiefSpring.step(dt);
        if (done) return;

        if (fakeTwitchTimer > 0) fakeTwitchTimer = Math.max(0, fakeTwitchTimer - dt);

        stateTimer -= dt;
        if (bearState === 'sleep' && nextFakeAt > 0) {
          nextFakeAt -= dt;
          if (nextFakeAt <= 0) {
            nextFakeAt = 99;
            if (rng() < p.fakeTwitchChance) {
              fakeTwitchTimer = 0.24;
              ctx.sound.pop(0.75);
            }
          }
        }

        if (stateTimer <= 0) {
          if (bearState === 'sleep') {
            bearState = 'warn';
            stateTimer = p.warnDur;
            ctx.sound.tick(true);
          } else if (bearState === 'warn') {
            bearState = 'awake';
            awakeElapsed = 0;
            stateTimer = p.awakeDur * (0.92 + rng() * 0.16);
            ctx.sound.bark('bear', true);
          } else {
            bearState = 'sleep';
            stateTimer = p.sleepDur * (0.94 + rng() * 0.14);
            nextFakeAt = p.fakeTwitchChance > 0 ? stateTimer * 0.42 : 99;
          }
        }

        if (bearState === 'awake') {
          awakeElapsed += dt;
        }

        if (holding) {
          if (bearState === 'awake') {
            // Fair human-reaction grace window after eyes snap open!
            if (awakeElapsed >= p.graceSec) {
              done = true;
              busted = true;
              ctx.sound.bonk();
              ctx.juice.mangaFlash(2, ctx.palette.magenta);
              ctx.juice.punch(0, 14, 0.12, 18);
              ctx.juice.popWord('BUSTED!!', ctx.w * 0.5, ctx.h * 0.5, ctx.palette.magenta, 40);
              ctx.complete(false, 0);
              return;
            }
            return;
          }

          progress = Math.min(100, progress + p.fillRate * dt);
          ctx.progress(progress);

          const milestone = Math.floor(progress / 33);
          if (milestone > lastCookieMilestone) {
            lastCookieMilestone = milestone;
            thiefSpring.impulse(6);
            ctx.sound.pop(1 + milestone * 0.18);
            ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.64, {
              count: 10,
              shape: 'circle',
              colors: ['#E39E54', '#4A2511', ctx.palette.yellow],
              speed: 220,
              size: 9,
            });
            ctx.juice.popWord('NOM!!', ctx.w * 0.5, ctx.h * 0.54, ctx.palette.yellow, 28);
          }

          if (progress >= 100) {
            done = true;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(3, ctx.palette.mint);
            ctx.juice.popWord('COOKIE HEIST!!', ctx.w * 0.5, ctx.h * 0.5, ctx.palette.mint, 36);
            ctx.complete(true, 130);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawCozyKitchen(g, w, h, t, bearState === 'awake' ? 0.9 : bearState === 'warn' ? 0.35 : 0);

        const inGrace = bearState === 'awake' && awakeElapsed < p.graceSec && holding;
        const pillText = busted
          ? 'CAUGHT RED-PAWED!!'
          : done
          ? 'SNACK VICTORY!!'
          : inGrace
          ? '⚡ RELEASE NOW!!'
          : bearState === 'awake'
          ? '👀 FREEZE!! DON’T MOVE!!'
          : bearState === 'warn'
          ? '⚠️ SHE’S WAKING UP!!'
          : `HOLD TO SNATCH COOKIES (${Math.round(progress)}%)`;
        ctx.scenes.drawComicPill(
          g,
          pillText,
          w * 0.5,
          30,
          bearState === 'awake' || busted ? ctx.palette.magenta : bearState === 'warn' ? ctx.palette.tangerine : ctx.palette.yellow,
          bearState === 'awake' || busted || bearState === 'warn' ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const bearX = w * 0.5;
        const bearY = h * 0.36;
        const bearSize = Math.min(185, w * 0.42, h * 0.42);
        const bearExpr = busted
          ? 'shocked'
          : bearState === 'awake'
          ? 'shocked'
          : bearState === 'warn'
          ? 'smug'
          : 'happy';

        if (bearState === 'awake') {
          g.save();
          g.fillStyle = 'rgba(255, 46, 136, 0.25)';
          g.beginPath();
          g.moveTo(bearX - 30, bearY);
          g.lineTo(bearX + 30, bearY);
          g.lineTo(w * 0.88, h);
          g.lineTo(w * 0.12, h);
          g.closePath();
          g.fill();
          g.restore();
        }

        ctx.drawPuppet(g, 'bear', bearExpr, bearX, bearY, bearSize, {
          bob: bearState === 'sleep' ? Math.sin(t * 2.5) * 4 : 0,
          rot: bearState === 'warn' ? Math.sin(t * 36) * 0.08 : fakeTwitchTimer > 0 ? Math.sin(t * 50) * 0.05 : 0,
          armWave: bearState === 'awake' ? t * 18 : 0,
        });

        if (bearState === 'sleep') {
          const zBob = Math.sin(t * 4) * 6;
          ctx.scenes.drawCelText(
            g,
            fakeTwitchTimer > 0 ? 'hmm..?' : 'Zzz...',
            bearX + bearSize * 0.44,
            bearY - bearSize * 0.26 + zBob,
            24,
            fakeTwitchTimer > 0 ? ctx.palette.yellow : ctx.palette.cyan
          );
        } else if (bearState === 'warn') {
          ctx.scenes.drawCelText(g, '❗', bearX + bearSize * 0.42, bearY - bearSize * 0.26, 36, ctx.palette.yellow);
        } else {
          ctx.drawSpeech(g, 'HANDS OFF!!', bearX + bearSize * 0.44, bearY - bearSize * 0.18, 'right');
        }

        const jarX = w * 0.72;
        const jarY = h * 0.72;
        g.save();
        g.fillStyle = 'rgba(255, 255, 255, 0.55)';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(jarX - 46, jarY - 56, 92, 92, 22);
        g.fill();
        g.stroke();
        if (progress < 95) ctx.drawProp(g, 'cookie', jarX - 14, jarY + 8, 44, 44, -0.2);
        if (progress < 66) ctx.drawProp(g, 'cookie', jarX + 14, jarY + 4, 44, 44, 0.3);
        if (progress < 33) ctx.drawProp(g, 'cookie', jarX, jarY - 22, 46, 46, 0.1);
        g.restore();

        const sneakX = w * 0.22 + (progress / 100) * (jarX - w * 0.22 - 74);
        const sneakY = h * 0.74;
        const ts = thiefSpring.v;
        ctx.drawPuppet(g, ctx.myCastId, busted ? 'panic' : holding ? 'hyped' : 'idle', sneakX, sneakY, Math.min(118, w * 0.26), {
          sx: 1 + (ts - 1) * 0.12,
          sy: 1 - (ts - 1) * 0.1,
          bob: holding ? -Math.abs(Math.sin(t * 18)) * 10 : 0,
          rot: holding ? 0.12 : 0,
        });

        const bw = Math.min(300, w - 40);
        const bx = (w - bw) / 2;
        const by = h - 30;
        g.fillStyle = ctx.palette.plum950;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(bx, by, bw, 18, 9);
        g.fill();
        g.stroke();
        g.fillStyle = ctx.palette.mint;
        g.beginPath();
        g.roundRect(bx + 3, by + 3, (bw - 6) * (progress / 100), 12, 6);
        g.fill();
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(progress >= 100, 0);
        }
      },
      destroy() {},
    };
  },
};
