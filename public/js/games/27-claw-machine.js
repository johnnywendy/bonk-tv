import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 27: PLUSHIE CRANE! ("AIM & DROP!") — Two-Step Japanese UFO Catcher
 * Slide the chrome arcade crane directly above the Golden Alfonso Plushie
 * (avoiding stinky rubber boot decoys!), then tap DROP CLAW to hoist it up!
 */
const scalingSpec = {
  id: 'claw-machine',
  control: 'crane',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      slideSpeedFrac: l >= 2 ? DS.lerpLvl(l, 0.14, 0.56) : 0,
      tolRef: DS.lerpLvl(l, 68, 36),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec() {
    return 1.05;
  },
};

export const clawMachine = {
  id: 'claw-machine',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    let clawX = ctx.w * 0.24;
    let targetX = clawX;
    let clawY = 76;
    let phase = 'aim'; // aim | drop | lift | done
    let plushX = ctx.w * (0.32 + ((ctx.seed % 5) * 0.09));
    let shelfDir = 1;
    let grabbedPlush = false;
    let grabbedBoot = false;
    let grabbedBootSide = -1; // 0 = left boot, 1 = right boot
    let done = false;
    let won = false;
    const keys = { l: false, r: false };

    function getDropBtn(w, h) {
      const bw = Math.min(230, w - 48);
      return { x: (w - bw) / 2, y: h - 70, w: bw, h: 56 };
    }

    function currentTol(w, h) {
      return pCfg.tolRef * Math.max(0.75, DS.viewportScale(w, h).s);
    }

    function triggerDrop() {
      if (phase !== 'aim' || done) return;
      phase = 'drop';
      ctx.sound.pop(0.9);
    }

    return {
      _debugState: () => {
        const dropSpd = Math.max(540, ctx.h * 1.6);
        const dropSec = Math.max(0.05, (ctx.h * 0.68 - clawY) / dropSpd);
        const dropSlide = ctx.difficulty >= 4 ? pCfg.slideSpeedFrac * 0.52 : 0;
        const leadPlushX = Math.max(ctx.w * 0.26, Math.min(ctx.w * 0.74, plushX + shelfDir * ctx.w * dropSlide * dropSec));
        return {
          phase,
          clawX,
          plushX,
          leadPlushX,
          grabbedPlush,
          aligned: phase === 'aim' && Math.abs(clawX - leadPlushX) <= currentTol(ctx.w, ctx.h),
          dropBtn: getDropBtn(ctx.w, ctx.h),
          done,
          won,
        };
      },
      onPointerDown(x, y) {
        if (phase !== 'aim' || done) return;
        const btn = getDropBtn(ctx.w, ctx.h);
        if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
          triggerDrop();
        } else {
          targetX = x;
        }
      },
      onPointerMove(x, _y, _dx, _dy, down) {
        if (down && phase === 'aim' && !done) targetX = x;
      },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = true;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = true;
        if (code === 'Space' || code === 'Enter' || code === 'ArrowDown') triggerDrop();
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = false;
      },
      update(dt, _t, w, h) {
        if (done) return;
        if (phase === 'aim') {
          if (keys.l) targetX -= 460 * dt;
          if (keys.r) targetX += 460 * dt;
          targetX = Math.max(w * 0.14, Math.min(w * 0.86, targetX));
          clawX += (targetX - clawX) * Math.min(1, dt * 16);

          if (pCfg.slideSpeedFrac > 0) {
            plushX += shelfDir * (w * pCfg.slideSpeedFrac) * dt;
            if (plushX > w * 0.74) { plushX = w * 0.74; shelfDir = -1; }
            if (plushX < w * 0.26) { plushX = w * 0.26; shelfDir = 1; }
          }
          ctx.progress(25);
        } else if (phase === 'drop') {
          // LVL 4+: Alfonso keeps sliding during the drop so real UFO-catcher lead-shot timing matters!
          if (ctx.difficulty >= 4 && pCfg.slideSpeedFrac > 0) {
            plushX += shelfDir * (w * pCfg.slideSpeedFrac * 0.52) * dt;
            if (plushX > w * 0.74) { plushX = w * 0.74; shelfDir = -1; }
            if (plushX < w * 0.26) { plushX = w * 0.26; shelfDir = 1; }
          }
          clawY += Math.max(540, h * 1.6) * dt;
          const prizeY = h * 0.68;
          ctx.progress(60);
          if (clawY >= prizeY) {
            clawY = prizeY;
            phase = 'lift';
            const tol = currentTol(w, h);
            if (Math.abs(clawX - plushX) <= tol) {
              grabbedPlush = true;
              ctx.sound.yank();
              ctx.juice.hitstop(0.05);
              ctx.juice.popWord('GOTCHA!! ✨', clawX, prizeY - 40, ctx.palette.yellow, 32);
            } else {
              grabbedBoot = true;
              grabbedBootSide = clawX < w * 0.5 ? 0 : 1;
              ctx.sound.bonk();
              ctx.juice.popWord(ctx.difficulty >= 6 ? 'PINCHED!! 🦀' : 'STINKY BOOT!!', clawX, prizeY - 40, ctx.palette.magenta, 28);
            }
          }
        } else if (phase === 'lift') {
          clawY -= Math.max(460, h * 1.45) * dt;
          if (grabbedPlush) plushX = clawX;
          if (clawY <= 110) {
            done = true;
            won = grabbedPlush;
            phase = 'done';
            if (won) {
              ctx.sound.airhorn();
              ctx.juice.mangaFlash(3, ctx.palette.yellow);
              ctx.progress(100);
              ctx.complete(true, 150);
            } else {
              ctx.complete(false, 0);
            }
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawArcadeClaw(g, w, h, t);

        const tol = currentTol(w, h);
        // Only show the glowing green auto-tell on beginner LVL 1-3; LVL 4+ relies on true eye & lead-shot skill!
        const showGreenTell = ctx.difficulty <= 3;
        const aligned = showGreenTell && phase === 'aim' && Math.abs(clawX - plushX) <= tol;

        ctx.scenes.drawComicPill(
          g,
          won
            ? 'RARE PLUSHIE WON!!'
            : done
            ? (ctx.difficulty >= 6 ? 'OUCH!! PINCHY CRAB!! 🦀' : 'EW... OLD BOOT!')
            : aligned
            ? 'LOCKED ON!! DROP NOW!!'
            : phase === 'aim'
            ? (ctx.difficulty >= 4 ? 'LEAD THE SHOT & DROP!!' : 'SLIDE OVER ALFONSO, THEN DROP!')
            : 'HOISTING!!',
          w * 0.5,
          26,
          won || aligned ? '#2EE89E' : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          13
        );

        const prizeY = h * 0.72;
        const leftBootX = w * 0.14;
        const rightBootX = w * 0.86;
        if (!(grabbedBoot && grabbedBootSide === 0)) {
          ctx.drawProp(g, 'boot', leftBootX, prizeY + 2, 74, 74, -0.15);
        }
        if (!(grabbedBoot && grabbedBootSide === 1)) {
          if (ctx.difficulty >= 6) {
            ctx.scenes.drawCelText(g, '🦀', rightBootX, prizeY + 4, 42, ctx.palette.magenta);
          } else {
            ctx.drawProp(g, 'boot', rightBootX, prizeY + 2, 74, 74, 0.15);
          }
        }
        if (grabbedBoot) {
          if (ctx.difficulty >= 6 && grabbedBootSide === 1) {
            ctx.scenes.drawCelText(g, '🦀', clawX + Math.sin(t * 28) * 6, clawY + 42, 46, ctx.palette.magenta);
          } else {
            ctx.drawProp(g, 'boot', clawX, clawY + 42, 80, 80, Math.sin(t * 14) * 0.2);
          }
        }

        const py = grabbedPlush ? clawY + 46 : prizeY;
        g.save();
        g.fillStyle = aligned ? 'rgba(46, 232, 158, 0.36)' : 'rgba(255, 224, 51, 0.28)';
        g.beginPath();
        g.arc(plushX, py, 56 + Math.sin(t * 8) * 6, 0, Math.PI * 2);
        g.fill();
        if (aligned) {
          g.strokeStyle = '#2EE89E';
          g.lineWidth = 4;
          g.beginPath();
          g.arc(plushX, py, 60 + Math.sin(t * 14) * 4, 0, Math.PI * 2);
          g.stroke();
        }
        g.restore();
        ctx.drawPuppet(g, 'alpaca', grabbedPlush ? 'hyped' : 'happy', plushX, py, 108, {
          rot: grabbedPlush ? Math.sin(t * 12) * 0.15 : 0,
        });

        if (phase === 'aim') {
          g.save();
          g.strokeStyle = aligned ? '#2EE89E' : 'rgba(29, 233, 233, 0.55)';
          g.lineWidth = aligned ? 5.5 : 3.5;
          g.setLineDash([8, 8]);
          g.beginPath();
          g.moveTo(clawX, clawY + 34);
          g.lineTo(clawX, prizeY);
          g.stroke();
          g.setLineDash([]);
          g.restore();
        }

        g.save();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(clawX, 56);
        g.lineTo(clawX, clawY);
        g.stroke();
        g.strokeStyle = '#DCE6F2';
        g.lineWidth = 3;
        g.stroke();

        g.fillStyle = aligned ? '#2EE89E' : ctx.palette.cyan;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(clawX - 24, 42, 48, 26, 8);
        g.fill();
        g.stroke();
        if (phase === 'aim') {
          const slidePulse = Math.sin(t * 10) * 3;
          ctx.scenes.drawCelText(g, '◀', clawX - 36 - slidePulse, 56, 15, ctx.palette.yellow);
          ctx.scenes.drawCelText(g, '▶', clawX + 36 + slidePulse, 56, 15, ctx.palette.yellow);
        }

        const spread = phase === 'lift' ? 18 : 38;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 10;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(clawX - 8, clawY);
        g.lineTo(clawX - spread, clawY + 26);
        g.lineTo(clawX - spread * 0.65, clawY + 50);
        g.moveTo(clawX + 8, clawY);
        g.lineTo(clawX + spread, clawY + 26);
        g.lineTo(clawX + spread * 0.65, clawY + 50);
        g.stroke();
        g.strokeStyle = '#E8F0F8';
        g.lineWidth = 4.5;
        g.stroke();

        g.fillStyle = aligned ? '#2EE89E' : ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(clawX, clawY, 15, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        if (phase === 'aim') {
          const b = getDropBtn(w, h);
          const pulse = aligned ? 1 + Math.sin(t * 16) * 0.035 : 1;
          g.save();
          g.translate(b.x + b.w / 2, b.y + b.h / 2);
          g.scale(pulse, pulse);
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(-b.w / 2 + 4, -b.h / 2 + 4, b.w, b.h, 15);
          g.fill();
          g.fillStyle = aligned ? '#2EE89E' : ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 15);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, aligned ? '✨ DROP NOW!! ✨' : '⬇ DROP CLAW!!', 0, 1, 20, ctx.palette.ink);
          g.restore();
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          const secured = won || grabbedPlush;
          won = secured;
          if (secured) ctx.progress(100);
          ctx.complete(secured, secured ? 110 : 0);
        }
      },
      destroy() {},
    };
  },
};
