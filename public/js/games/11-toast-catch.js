import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 11: VOLCANO TOAST! ("SNAG TOAST!")
 * A red-hot rooftop toaster launches spinning buttered toast across the sunset sky!
 * Slide Banzai the Shiba left & right to catch golden slices on his breakfast plate!
 */
const scalingSpec = {
  id: 'toast-catch',
  control: 'catch',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [2, 2, 3, 3, 3, 3, 4, 4, 4, 4]),
      spawnInterval: DS.lerpLvl(l, 0.92, 0.35),
      flightSec: DS.lerpLvl(l, 1.24, 0.62),
      catchPadRef: DS.lerpLvl(l, 78, 54),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.22 + (p.goal - 1) * p.spawnInterval + p.flightSec;
  },
};

export const toastCatch = {
  id: 'toast-catch',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const goal = pCfg.goal;
    let caught = 0;
    let px = ctx.w * 0.62;
    let targetX = px;
    let done = false;
    let spawnTimer = 0.20;
    let toasterRecoil = 0;
    const toasts = [];
    const keys = { left: false, right: false };
    const plateSpring = ctx.spring(1, 320, 13);

    function getCatchPad(w, h) {
      return pCfg.catchPadRef * Math.max(0.72, DS.viewportScale(w, h).s);
    }

    function getCatchY(h) {
      const plateY = h * 0.77 - 52;
      return Math.max(h * 0.35, plateY - 10 - caught * 14);
    }

    let spawnIdx = 0;
    function launchToast(w, h) {
      toasterRecoil = 1;
      ctx.sound.boing();
      // Alternate left/right zones so zero-input standing still can never clear the stage!
      const goLeft = (spawnIdx++ % 2 === 0);
      const frac = goLeft ? (0.28 + rng() * 0.17) : (0.76 + rng() * 0.11);
      const landingX = w * frac;
      const flightSec = pCfg.flightSec;
      const sx = w * 0.13;
      const sy = h * 0.72;
      const gAcc = h * 2.15;
      const vx = (landingX - sx) / flightSec;
      const vy = -0.5 * gAcc * flightSec - h * 0.06;
      toasts.push({ x: sx, y: sy, vx, vy, landingX, gAcc, rot: 0, vrot: 6 + rng() * 5, active: true, trail: [] });
      ctx.juice.burst(sx, sy - 20, {
        count: 8,
        shape: 'star',
        colors: [ctx.palette.yellow, ctx.palette.tangerine],
        speed: 180,
        size: 9,
      });
    }

    return {
      _debugState: () => ({ toasts, px, caught, goal, done }),
      onPointerDown(x) { targetX = x; },
      onPointerMove(x, _y, _dx, _dy, down) { if (down) targetX = x; },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
        if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
      },
      update(dt, _t, w, h) {
        plateSpring.step(dt);
        if (toasterRecoil > 0) toasterRecoil = Math.max(0, toasterRecoil - dt * 4);
        if (done) return;

        if (keys.left) targetX -= w * 0.85 * dt;
        if (keys.right) targetX += w * 0.85 * dt;
        targetX = Math.max(w * 0.22, Math.min(w * 0.88, targetX));
        px += (targetX - px) * Math.min(1, dt * 18);

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          launchToast(w, h);
          spawnTimer = pCfg.spawnInterval;
        }

        const catchY = getCatchY(h);
        const catchPad = getCatchPad(w, h);
        for (let i = toasts.length - 1; i >= 0; i--) {
          const ts = toasts[i];
          ts.trail.push({ x: ts.x, y: ts.y });
          if (ts.trail.length > 10) ts.trail.shift();
          ts.vy += (ts.gAcc || h * 2.15) * dt;
          ts.x += ts.vx * dt;
          ts.y += ts.vy * dt;
          ts.rot += ts.vrot * dt;

          if (ts.vy > 0 && Math.abs(ts.y - catchY) < 46 && Math.abs(ts.x - px) < catchPad) {
            toasts.splice(i, 1);
            caught++;
            plateSpring.impulse(8);
            ctx.sound.combo(caught * 2);
            ctx.juice.hitstop(0.035);
            ctx.juice.punch(0, 8, 0.05, 8);
            ctx.juice.burst(px, catchY, {
              count: 14,
              shape: 'star',
              colors: [ctx.palette.yellow, '#F8DCA4', ctx.palette.mint],
              speed: 250,
              size: 11,
            });
            ctx.juice.popWord(caught === 1 ? 'CRUNCH!' : caught === 2 ? 'BUTTERED!!' : 'BREAKFAST!!', px, catchY - 46, ctx.palette.yellow, 28);
            ctx.progress((caught / goal) * 100);
            if (caught >= goal) {
              done = true;
              ctx.sound.airhorn();
              ctx.juice.mangaFlash(3, ctx.palette.yellow);
              ctx.complete(true, 130);
              break;
            }
          } else if (ts.y > h + 60) {
            toasts.splice(i, 1);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawNeonRooftop(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          done ? 'GOLDEN BREAKFAST!!' : `TOAST CAUGHT: ${caught} / ${goal}`,
          w * 0.5,
          30,
          done ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          15
        );

        // Volcanic Chrome Toaster on left ledge!
        const tx = w * 0.13;
        const ty = h * 0.78;
        g.save();
        g.translate(tx, ty);
        g.scale(1 + toasterRecoil * 0.18, 1 - toasterRecoil * 0.22);
        g.fillStyle = '#E2EAF4';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(-36, -34, 72, 56, 14);
        g.fill();
        g.stroke();
        // Glowing red heating coils
        g.fillStyle = ctx.palette.tangerine;
        g.fillRect(-24, -34, 48, 8);
        // Flame sticker on toaster
        ctx.scenes.drawCelText(g, '🔥', 0, -4, 24, ctx.palette.yellow);
        g.restore();

        // Bright white/cyan comic flight trails + spinning buttered toast slices!
        for (const ts of toasts) {
          if (ts.trail.length > 1) {
            g.save();
            g.lineCap = 'round';
            g.lineJoin = 'round';
            // Glowing cyan outer arc
            for (let k = 1; k < ts.trail.length; k++) {
              const frac = k / ts.trail.length;
              g.strokeStyle = `rgba(29, 233, 233, ${(frac * 0.65).toFixed(2)})`;
              g.lineWidth = 4 + frac * 16;
              g.beginPath();
              g.moveTo(ts.trail[k - 1].x, ts.trail[k - 1].y);
              g.lineTo(ts.trail[k].x, ts.trail[k].y);
              g.stroke();
            }
            // Crisp bright white core streak
            for (let k = 1; k < ts.trail.length; k++) {
              const frac = k / ts.trail.length;
              g.strokeStyle = `rgba(255, 255, 255, ${(frac * 0.92).toFixed(2)})`;
              g.lineWidth = 2 + frac * 7;
              g.beginPath();
              g.moveTo(ts.trail[k - 1].x, ts.trail[k - 1].y);
              g.lineTo(ts.trail[k].x, ts.trail[k].y);
              g.stroke();
            }
            g.restore();
          }
          // Subtle crisp halo so golden toast pops off warm sunset sky
          g.save();
          g.fillStyle = 'rgba(255, 255, 255, 0.28)';
          g.beginPath();
          g.arc(ts.x, ts.y, 34, 0, Math.PI * 2);
          g.fill();
          g.restore();
          ctx.drawProp(g, 'toast', ts.x, ts.y, 76, 76, ts.rot);
        }

        // Hyperactive Shiba Banzai holding a gleaming plate!
        const ps = plateSpring.v;
        const py = h * 0.77;
        ctx.drawPuppet(g, 'shiba', done ? 'hyped' : 'happy', px, py, Math.min(126, w * 0.28), {
          sx: 1 + (ps - 1) * 0.12,
          sy: 1 - (ps - 1) * 0.1,
          armWave: t * 10,
        });

        // Glossy ceramic catch plate scaled to exact catchPad width + stacked caught toast!
        const plateY = py - 52;
        const plateRx = getCatchPad(w, h);
        g.save();
        g.fillStyle = ctx.palette.cream;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.ellipse(px, plateY, plateRx, 15, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = ctx.palette.cyan;
        g.lineWidth = 2.5;
        g.beginPath();
        g.ellipse(px, plateY, plateRx * 0.78, 9, 0, 0, Math.PI * 2);
        g.stroke();
        g.restore();

        for (let i = 0; i < caught; i++) {
          ctx.drawProp(g, 'toast', px, plateY - 12 - i * 14, 54, 40, (i - 1) * 0.08);
        }

        if (!done) {
          ctx.scenes.drawCelText(g, 'DRAG BANZAI TO CATCH TOAST!', w * 0.5, h * 0.94, 15, ctx.palette.cream);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(caught >= goal, 0);
        }
      },
      destroy() {},
    };
  },
};
