/**
 * GAME 07: COOKIE HEIST! ("HOLD & FREEZE!")
 * Hold screen (or Space) to sneak cookies while Grandma Olga snores!
 * RELEASE immediately when "!" flashes and her eyes snap open!
 */
export const bearSneak = {
  id: 'bear-sneak',
  create(ctx) {
    let holding = false;
    let progress = 0; // 0..100
    let done = false;
    let busted = false;
    let bearState = 'sleep'; // sleep | warn | awake
    let stateTimer = 1.1 + (ctx.seed % 5) * 0.12;
    let lastCookieMilestone = 0;
    const thiefSpring = ctx.spring(1, 300, 14);

    return {
      onPointerDown() { holding = true; },
      onPointerUp() { holding = false; },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') holding = true; },
      onKeyUp(code) { if (code === 'Space' || code === 'Enter') holding = false; },
      update(dt) {
        thiefSpring.step(dt);
        if (done) return;

        stateTimer -= dt;
        if (stateTimer <= 0) {
          if (bearState === 'sleep') {
            bearState = 'warn';
            stateTimer = Math.max(0.32, 0.66 - (ctx.difficulty - 1) * 0.085);
            ctx.sound.tick(true);
          } else if (bearState === 'warn') {
            bearState = 'awake';
            stateTimer = Math.max(0.55, 0.9 - (ctx.difficulty - 1) * 0.07) + Math.random() * 0.25;
            ctx.sound.bark('bear', true);
          } else {
            bearState = 'sleep';
            stateTimer = Math.max(0.55, 1.15 - (ctx.difficulty - 1) * 0.14) + Math.random() * 0.35;
          }
        }

        if (holding) {
          if (bearState === 'awake') {
            done = true;
            busted = true;
            ctx.sound.bonk();
            ctx.juice.mangaFlash(2, ctx.palette.magenta);
            ctx.juice.punch(0, 14, 0.12, 18);
            ctx.juice.popWord('BUSTED!!', ctx.w * 0.5, ctx.h * 0.5, ctx.palette.magenta, 40);
            ctx.complete(false, 0);
            return;
          }
          progress = Math.min(100, progress + (34 + ctx.difficulty * 3) * dt);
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

        // Status banner
        const pillText = busted
          ? 'CAUGHT RED-PAWED!!'
          : done
          ? 'SNACK VICTORY!!'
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

        // Grandma Olga sleeping / peeking / glaring at top center!
        const bearX = w * 0.5;
        const bearY = h * 0.36;
        const bearSize = Math.min(185, w * 0.42, h * 0.42);
        const bearExpr = busted ? 'shocked' : bearState === 'awake' ? 'shocked' : bearState === 'warn' ? 'smug' : 'happy';

        // Red glare spotlights when Olga is awake!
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
          rot: bearState === 'warn' ? Math.sin(t * 36) * 0.08 : 0,
          armWave: bearState === 'awake' ? t * 18 : 0,
        });

        // Floating Zzz / "!" / "WHO'S THERE?!" cue above Olga
        if (bearState === 'sleep') {
          const zBob = Math.sin(t * 4) * 6;
          ctx.scenes.drawCelText(g, 'Zzz...', bearX + bearSize * 0.44, bearY - bearSize * 0.26 + zBob, 24, ctx.palette.cyan);
        } else if (bearState === 'warn') {
          ctx.scenes.drawCelText(g, '❗', bearX + bearSize * 0.42, bearY - bearSize * 0.26, 36, ctx.palette.yellow);
        } else {
          ctx.drawSpeech(g, 'HANDS OFF!!', bearX + bearSize * 0.44, bearY - bearSize * 0.18, 'right');
        }

        // Sparkling Cookie Jar on the counter!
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
        // Illustrated cookies inside jar!
        if (progress < 95) ctx.drawProp(g, 'cookie', jarX - 14, jarY + 8, 44, 44, -0.2);
        if (progress < 66) ctx.drawProp(g, 'cookie', jarX + 14, jarY + 4, 44, 44, 0.3);
        if (progress < 33) ctx.drawProp(g, 'cookie', jarX, jarY - 22, 46, 46, 0.1);
        g.restore();

        // Your own sneaking character creeping toward the jar!
        const sneakX = w * 0.22 + (progress / 100) * (jarX - w * 0.22 - 74);
        const sneakY = h * 0.74;
        const ts = thiefSpring.v;
        ctx.drawPuppet(g, ctx.myCastId, busted ? 'panic' : holding ? 'hyped' : 'idle', sneakX, sneakY, Math.min(118, w * 0.26), {
          sx: 1 + (ts - 1) * 0.12,
          sy: 1 - (ts - 1) * 0.1,
          bob: holding ? -Math.abs(Math.sin(t * 18)) * 10 : 0,
          rot: holding ? 0.12 : 0,
        });

        // Bottom heist progress bar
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
