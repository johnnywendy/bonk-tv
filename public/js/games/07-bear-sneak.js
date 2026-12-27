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
        const bearY = h * 0.34;
        const bearSize = Math.min(182, w * 0.42, h * 0.40);
        const bearExpr = busted
          ? 'shocked'
          : bearState === 'awake'
          ? 'shocked'
          : bearState === 'warn'
          ? 'smug'
          : 'idle';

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

        const bearBob = bearState === 'sleep' ? Math.sin(t * 2.5) * 4 : 0;
        const bearRot = bearState === 'warn' ? Math.sin(t * 36) * 0.08 : fakeTwitchTimer > 0 ? Math.sin(t * 50) * 0.05 : 0;
        ctx.drawPuppet(g, 'bear', bearExpr, bearX, bearY, bearSize, {
          bob: bearBob,
          rot: bearRot,
          armWave: bearState === 'awake' ? t * 18 : 0,
        });

        // Unmistakable closed sleeping eyelids + puffing snore bubble + floating Zzz when asleep!
        if (bearState === 'sleep') {
          const sc = bearSize / 200;
          g.save();
          g.translate(bearX, bearY + bearBob);
          g.rotate(bearRot);
          const eyeY = -14 * sc;
          const eyeSpan = 26 * sc;
          const lidR = 14.5 * sc;
          // Opaque bear-fur eyelids covering open eyes inside her gold glasses
          for (const ex of [-eyeSpan, eyeSpan]) {
            g.fillStyle = '#9C6644';
            g.beginPath();
            g.arc(ex, eyeY, lidR, 0, Math.PI * 2);
            g.fill();
            // Thick downward-curved sleeping lid & lashes
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = Math.max(3, 4.6 * sc);
            g.lineCap = 'round';
            g.beginPath();
            g.arc(ex, eyeY - 2 * sc, lidR * 0.78, 0.22, Math.PI - 0.22);
            g.stroke();
            // Re-draw gold glasses rim crisp on top
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = Math.max(2.5, 3.8 * sc);
            g.beginPath();
            g.arc(ex, eyeY, 17 * sc, 0, Math.PI * 2);
            g.stroke();
          }
          // Expanding & shrinking translucent cartoon snore bubble at her nose/mouth!
          const bubbleR = (10 + Math.sin(t * 2.6) * 5.5) * sc;
          const bbx = 16 * sc;
          const bby = 15 * sc;
          g.fillStyle = 'rgba(186, 244, 255, 0.62)';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = Math.max(2.2, 3 * sc);
          g.beginPath();
          g.arc(bbx, bby, Math.max(5, bubbleR), 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.fillStyle = 'rgba(255, 255, 255, 0.85)';
          g.beginPath();
          g.arc(bbx - bubbleR * 0.3, bby - bubbleR * 0.3, Math.max(2, bubbleR * 0.28), 0, Math.PI * 2);
          g.fill();
          g.restore();

          // Floating multi-size Zzz letters drifting upward
          if (fakeTwitchTimer > 0) {
            ctx.scenes.drawCelText(
              g,
              'hmm..?',
              bearX + bearSize * 0.44,
              bearY - bearSize * 0.26 + Math.sin(t * 16) * 3,
              22,
              ctx.palette.yellow
            );
          } else {
            const zChars = ['z', 'z', 'Z'];
            for (let i = 0; i < 3; i++) {
              const phase = (t * 0.75 + i * 0.33) % 1;
              const zx = bearX + bearSize * 0.34 + phase * 36 + Math.sin(t * 3 + i) * 5;
              const zy = bearY - bearSize * 0.12 - phase * 48;
              g.save();
              g.globalAlpha = Math.sin(phase * Math.PI);
              ctx.scenes.drawCelText(g, zChars[i], zx, zy, 16 + i * 5, ctx.palette.cyan);
              g.restore();
            }
          }
        } else if (bearState === 'warn') {
          ctx.scenes.drawCelText(g, '❗', bearX + bearSize * 0.42, bearY - bearSize * 0.26, 36, ctx.palette.yellow);
        } else {
          ctx.drawSpeech(g, 'HANDS OFF!!', bearX + bearSize * 0.44, bearY - bearSize * 0.18, 'right');
        }

        const jarX = w * 0.72;
        const jarY = h * 0.67;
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
        const sneakY = h * 0.69;
        const ts = thiefSpring.v;
        ctx.drawPuppet(g, ctx.myCastId, busted ? 'panic' : holding ? 'hyped' : 'idle', sneakX, sneakY, Math.min(114, w * 0.25), {
          sx: 1 + (ts - 1) * 0.12,
          sy: 1 - (ts - 1) * 0.1,
          bob: holding ? -Math.abs(Math.sin(t * 18)) * 10 : 0,
          rot: holding ? 0.12 : 0,
        });

        // Cookie progress meter
        const bw = Math.min(300, w - 40);
        const bx = (w - bw) / 2;
        const by = h - 78;
        g.fillStyle = ctx.palette.plum950;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(bx, by, bw, 16, 8);
        g.fill();
        g.stroke();
        g.fillStyle = ctx.palette.mint;
        g.beginPath();
        g.roundRect(bx + 3, by + 3, Math.max(0, (bw - 6) * (progress / 100)), 10, 5);
        g.fill();

        // Tactile bottom "✋ HOLD" pad indicator
        if (!done) {
          const padW = Math.min(260, w - 44);
          const padH = 44;
          const padX = (w - padW) / 2;
          const padY = h - padH - 10;
          const pressOff = holding ? 3 : 0;
          const dangerHold = bearState === 'awake' || bearState === 'warn';
          g.save();
          // Hard comic button shadow
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(padX + 4, padY + 4, padW, padH, 14);
          g.fill();
          // Pad body
          g.fillStyle = dangerHold
            ? (holding ? ctx.palette.magenta : '#3A2148')
            : holding
            ? ctx.palette.mint
            : ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(padX + pressOff, padY + pressOff, padW, padH, 14);
          g.fill();
          g.stroke();
          const padLabel = dangerHold
            ? (bearState === 'awake' ? '✋ LET GO!! FREEZE!' : '⚠️ HANDS OFF SOON!')
            : holding
            ? '✋ HOLDING — SNEAKING!!'
            : '✋ HOLD TO SNEAK';
          ctx.scenes.drawCelText(
            g,
            padLabel,
            padX + padW / 2 + pressOff,
            padY + padH / 2 + 1 + pressOff,
            w < 420 ? 15 : 17,
            dangerHold ? ctx.palette.cream : ctx.palette.ink
          );
          g.restore();
        }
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
