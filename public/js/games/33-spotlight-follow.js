import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 33: FOLLOW THE DIVA! ("TRACK KOKO!")
 * Drag the heavy studio spotlight beam continuously onto Diva Koko as she sprints
 * and moonwalks across the Broadway stage!
 * LVL 9-10 Twist: A mischievous decoy silhouette double crosses stage!
 */
const scalingSpec = {
  id: 'spotlight-follow',
  control: 'beam-track',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      moveSpeedFrac: DS.lerpLvl(l, 0.24, 0.62),
      beamRRef: DS.lerpLvl(l, 108, 66),
      fillRate: DS.lerpLvl(l, 42, 64),
      decayRate: DS.lerpLvl(l, 8, 22),
      hasDecoy: l >= 9,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 100 / p.fillRate;
  },
};

export const spotlightFollow = {
  id: 'spotlight-follow',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let beamX = ctx.w * 0.5;
    let beamY = ctx.h * 0.56;
    let divaX = ctx.w * 0.5;
    let divaY = ctx.h * 0.56;
    let vx = (rng() > 0.5 ? 1 : -1) * ctx.w * p.moveSpeedFrac;
    let vy = (rng() - 0.5) * ctx.h * p.moveSpeedFrac * 0.5;
    let decoyX = ctx.w * 0.24;
    let decoyDir = 1;
    let meter = 0;
    let done = false;
    let won = false;
    const keys = { l: false, r: false, u: false, d: false };

    return {
      _debugState: () => ({ divaX, divaY, beamX, beamY, meter, done, won }),
      onPointerDown(x, y) { beamX = x; beamY = y; },
      onPointerMove(x, y) { beamX = x; beamY = y; },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = true;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = true;
        if (code === 'ArrowUp' || code === 'KeyW') keys.u = true;
        if (code === 'ArrowDown' || code === 'KeyS') keys.d = true;
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = false;
        if (code === 'ArrowUp' || code === 'KeyW') keys.u = false;
        if (code === 'ArrowDown' || code === 'KeyS') keys.d = false;
      },
      update(dt, t, w, h) {
        if (done) return;
        const kSpd = w * 0.85;
        if (keys.l) beamX = Math.max(40, beamX - kSpd * dt);
        if (keys.r) beamX = Math.min(w - 40, beamX + kSpd * dt);
        if (keys.u) beamY = Math.max(60, beamY - kSpd * dt);
        if (keys.d) beamY = Math.min(h - 60, beamY + kSpd * dt);

        divaX += vx * dt;
        divaY += vy * dt + Math.sin(t * 5) * 35 * dt;
        if (divaX < w * 0.14 || divaX > w * 0.86) vx *= -1;
        if (divaY < h * 0.34 || divaY > h * 0.72) vy *= -1;
        divaX = Math.max(w * 0.14, Math.min(w * 0.86, divaX));
        divaY = Math.max(h * 0.34, Math.min(h * 0.72, divaY));

        if (p.hasDecoy) {
          decoyX += decoyDir * w * p.moveSpeedFrac * 1.05 * dt;
          if (decoyX < w * 0.16 || decoyX > w * 0.84) decoyDir *= -1;
        }

        const beamR = p.beamRRef * Math.max(0.75, DS.viewportScale(w, h).s);
        if (Math.hypot(beamX - divaX, beamY - divaY) <= beamR) {
          meter = Math.min(100, meter + p.fillRate * dt);
          if (meter >= 100) {
            done = true;
            won = true;
            ctx.sound.trumpetFanfare();
            ctx.juice.mangaFlash(3, ctx.palette.yellow);
            ctx.juice.popWord('STARLIGHT!! ✨', divaX, divaY - 40, ctx.palette.yellow, 36);
            ctx.complete(true, 145);
          }
        } else {
          meter = Math.max(0, meter - p.decayRate * dt);
        }
        ctx.progress(meter);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawTheaterBalcony(g, w, h, t);
        const beamR = p.beamRRef * Math.max(0.75, DS.viewportScale(w, h).s);
        const onDiva = Math.hypot(beamX - divaX, beamY - divaY) <= beamR;

        // Dim theater darkness outside spotlight beam
        if (!won) {
          g.save();
          const grad = g.createRadialGradient(beamX, beamY, beamR * 0.55, beamX, beamY, beamR * 1.45);
          grad.addColorStop(0, 'rgba(255, 240, 150, 0.14)');
          grad.addColorStop(0.75, 'rgba(18, 10, 32, 0.55)');
          grad.addColorStop(1, 'rgba(12, 6, 24, 0.88)');
          g.fillStyle = grad;
          g.fillRect(0, 0, w, h);
          g.restore();
        }

        // Decoy shadow double at LVL 9-10!
        if (p.hasDecoy) {
          g.save();
          g.globalAlpha = 0.52;
          ctx.drawPuppet(g, 'raccoon', 'smug', decoyX, h * 0.62, 108, { flipX: decoyDir < 0, armWave: t * 14 });
          g.restore();
        }

        // Diva Koko gliding & strutting across stage!
        ctx.drawPuppet(g, 'cockatoo', won ? 'hyped' : onDiva ? 'happy' : 'panic', divaX, divaY, Math.min(132, w * 0.28), {
          flipX: vx < 0,
          bob: -Math.abs(Math.sin(t * 10)) * 10,
          armWave: t * 14,
          speech: onDiva ? 'DARLING!!' : 'LIGHT ME!!',
          speechSide: 'right',
        });

        // Crisp Spotlight Ring
        g.save();
        g.strokeStyle = onDiva ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = onDiva ? 6 : 4;
        g.beginPath();
        g.arc(beamX, beamY, beamR, 0, Math.PI * 2);
        g.stroke();
        g.restore();

        ctx.scenes.drawComicPill(
          g,
          won ? 'BROADWAY LEGEND!!' : `SPOTLIGHT RATING: ${Math.round(meter)}%`,
          w * 0.5,
          28,
          won || onDiva ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(meter >= 100, 0);
        }
      },
      destroy() {},
    };
  },
};
