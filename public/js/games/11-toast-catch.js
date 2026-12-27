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
    let burntCooldown = 0;
    let yuckFlash = 0;
    function launchToast(w, h) {
      toasterRecoil = 1;
      ctx.sound.boing();
      const idx = spawnIdx++;
      // Varied landing zones clear of idle spawn (0.62) so standing still never clears!
      const zones = [0.27, 0.41, 0.81];
      const baseZone = zones[(idx + Math.floor(rng() * 2)) % zones.length];
      const frac = Math.max(0.25, Math.min(0.86, baseZone + (rng() - 0.5) * 0.08));
      const landingX = w * frac;
      const flightSec = pCfg.flightSec;
      const sx = w * 0.13;
      const sy = h * 0.72;
      const gAcc = h * 2.15;
      const vx = (landingX - sx) / flightSec;
      const vy = -0.5 * gAcc * flightSec - h * 0.06;
      const isGolden = caught === goal - 1;
      toasts.push({ x: sx, y: sy, vx, vy, landingX, gAcc, rot: 0, vrot: 6 + rng() * 5, active: true, burnt: false, golden: isGolden, trail: [] });

      // Launch a bonus Burnt Charcoal Toast decoy cleanly separated on the opposite side!
      if (ctx.difficulty >= 3 && burntCooldown <= 0 && toasts.length <= 2 && rng() < 0.5) {
        burntCooldown = 2;
        const bFrac = frac > 0.55 ? (0.26 + rng() * 0.12) : (0.78 + rng() * 0.08);
        const bLandX = w * bFrac;
        const bFlight = flightSec * 1.15;
        toasts.push({
          x: sx, y: sy,
          vx: (bLandX - sx) / bFlight,
          vy: -0.5 * gAcc * bFlight - h * 0.04,
          landingX: bLandX, gAcc,
          rot: 0, vrot: -7,
          active: true, burnt: true, golden: false, trail: [],
        });
      } else {
        burntCooldown = Math.max(0, burntCooldown - 1);
      }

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
        if (yuckFlash > 0) yuckFlash = Math.max(0, yuckFlash - dt);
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

          const effPad = ts.burnt ? catchPad * 0.58 : catchPad;
          if (ts.vy > 0 && Math.abs(ts.y - catchY) < 46 && Math.abs(ts.x - px) < effPad) {
            toasts.splice(i, 1);
            if (ts.burnt) {
              // Caught burnt charcoal toast! Knock 1 off stack + cough gag!
              caught = Math.max(0, caught - 1);
              yuckFlash = 0.55;
              plateSpring.impulse(-8);
              ctx.sound.bonk();
              ctx.juice.punch(10, 6, 0.05, 9);
              ctx.juice.popWord('BURNT!! COUGH!! 💨', px, catchY - 46, ctx.palette.magenta, 26);
              ctx.progress((caught / goal) * 100);
              continue;
            }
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
            ctx.juice.popWord(
              ts.golden ? '👑 KING TOAST!!' : caught === 1 ? 'CRUNCH!' : caught === 2 ? 'BUTTERED!!' : 'BREAKFAST!!',
              px,
              catchY - 46,
              ctx.palette.yellow,
              28
            );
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
          done ? 'ROYAL BREAKFAST!! 👑' : `TOAST: ${caught} / ${goal} • DODGE BURNT!`,
          w * 0.5,
          30,
          done ? ctx.palette.mint : yuckFlash > 0 ? ctx.palette.magenta : ctx.palette.yellow,
          yuckFlash > 0 ? ctx.palette.cream : ctx.palette.ink,
          14.5
        );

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
        g.fillStyle = ctx.palette.tangerine;
        g.fillRect(-24, -34, 48, 8);
        ctx.scenes.drawCelText(g, '🔥', 0, -4, 24, ctx.palette.yellow);
        g.restore();

        for (const ts of toasts) {
          if (ts.trail.length > 1) {
            g.save();
            g.lineCap = 'round';
            g.lineJoin = 'round';
            for (let k = 1; k < ts.trail.length; k++) {
              const frac = k / ts.trail.length;
              g.strokeStyle = ts.burnt
                ? `rgba(239, 68, 68, ${(frac * 0.65).toFixed(2)})`
                : ts.golden
                ? `rgba(255, 224, 51, ${(frac * 0.85).toFixed(2)})`
                : `rgba(29, 233, 233, ${(frac * 0.65).toFixed(2)})`;
              g.lineWidth = 4 + frac * 16;
              g.beginPath();
              g.moveTo(ts.trail[k - 1].x, ts.trail[k - 1].y);
              g.lineTo(ts.trail[k].x, ts.trail[k].y);
              g.stroke();
            }
            g.restore();
          }
          if (ts.burnt) {
            g.save();
            g.translate(ts.x, ts.y);
            g.rotate(ts.rot);
            g.fillStyle = '#1E1B2E';
            g.strokeStyle = '#EF4444';
            g.lineWidth = 4;
            g.beginPath();
            g.roundRect(-26, -24, 52, 48, 10);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, '☠️', 0, 2, 22, '#FFFFFF');
            g.restore();
          } else {
            g.save();
            g.fillStyle = ts.golden ? 'rgba(255, 224, 51, 0.45)' : 'rgba(255, 255, 255, 0.28)';
            g.beginPath();
            g.arc(ts.x, ts.y, ts.golden ? 40 : 34, 0, Math.PI * 2);
            g.fill();
            g.restore();
            ctx.drawProp(g, 'toast', ts.x, ts.y, ts.golden ? 84 : 76, ts.golden ? 84 : 76, ts.rot);
            if (ts.golden) ctx.scenes.drawCelText(g, '👑', ts.x, ts.y - 36, 22, ctx.palette.yellow);
          }
        }

        const ps = plateSpring.v;
        const py = h * 0.77;
        ctx.drawPuppet(g, 'shiba', done ? 'hyped' : yuckFlash > 0 ? 'shocked' : 'happy', px, py, Math.min(126, w * 0.28), {
          sx: 1 + (ps - 1) * 0.12,
          sy: 1 - (ps - 1) * 0.1,
          armWave: t * 10,
        });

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
          ctx.scenes.drawCelText(g, 'CATCH GOLDEN TOAST — DODGE ☠️ CHARCOAL!', w * 0.5, h * 0.94, 14.5, ctx.palette.cream);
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
