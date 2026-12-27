import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 13: GLITTER PUMP! ("PUMP TO STAR!")
 * Mash-pump Diva Koko's giant glitter stage balloon into the GOLDEN STAR ZONE
 * and hold it steady without over-inflating and popping it!
 */
const scalingSpec = {
  id: 'balloon-popstar',
  control: 'pump',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      zoneMin: DS.lerpLvl(l, 0.64, 0.80),
      pumpStep: DS.lerpLvl(l, 0.115, 0.095),
      leakRate: DS.lerpLvl(l, 0.04, 0.16),
      holdSec: DS.lerpLvl(l, 0.58, 0.44),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.7 + p.holdSec;
  },
};

export const balloonPopstar = {
  id: 'balloon-popstar',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    let size = 0.14; // 0..1.18
    const zoneMin = pCfg.zoneMin;
    const pumpStep = pCfg.pumpStep;
    const holdNeed = pCfg.holdSec;
    let holdInZone = 0;
    let pumpPress = 0;
    let popped = false;
    let done = false;
    let won = false;
    const balloonSpring = ctx.spring(1, 320, 11);

    function pump() {
      if (done) return;
      pumpPress = 1;
      size += pumpStep;
      balloonSpring.impulse(7);
      ctx.sound.pop(0.85 + size * 0.8);
      ctx.juice.punch(0, 6, 0.03, 5);
      ctx.juice.popWord(size > zoneMin ? 'CAREFUL!!' : 'PUMP!', ctx.w * 0.5 + (Math.random() - 0.5) * 80, ctx.h * 0.44, size > zoneMin ? ctx.palette.yellow : ctx.palette.cyan, 24);
      ctx.progress(Math.min(95, (size / zoneMin) * 85));

      if (size > 1.02) {
        popped = true;
        done = true;
        ctx.sound.bonk();
        ctx.sound.sneeze();
        ctx.juice.mangaFlash(3, ctx.palette.magenta);
        ctx.juice.punch(0, 16, 0.14, 20);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.48, {
          count: 34,
          shape: 'confetti',
          colors: [ctx.palette.magenta, ctx.palette.yellow, ctx.palette.cyan, '#FFFFFF'],
          speed: 420,
          size: 14,
        });
        ctx.juice.popWord('KABOOM!!', ctx.w * 0.5, ctx.h * 0.5, ctx.palette.magenta, 44);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ size, zoneMin, maxSize: 1.02, holdInZone, holdNeed, popped, done, won }),
      onPointerDown() { pump(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') pump(); },
      update(dt) {
        balloonSpring.step(dt);
        if (pumpPress > 0) pumpPress = Math.max(0, pumpPress - dt * 5.5);
        if (done) return;

        size = Math.max(0.14, size - dt * pCfg.leakRate);
        if (size >= zoneMin && size <= 1.02) {
          holdInZone += dt;
          ctx.progress(85 + Math.min(15, (holdInZone / holdNeed) * 15));
          if (holdInZone >= holdNeed) {
            done = true;
            won = true;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(3, ctx.palette.yellow);
            ctx.juice.popWord('STAR POWER!!', ctx.w * 0.5, ctx.h * 0.5, ctx.palette.mint, 38);
            ctx.complete(true, 140);
          }
        } else {
          holdInZone = Math.max(0, holdInZone - dt * 2);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawPopStage(g, w, h, t);

        const inZone = !done && size >= zoneMin && size <= 1.02;
        ctx.scenes.drawComicPill(
          g,
          popped
            ? 'OVER-PUMPED!!'
            : won
            ? 'GLAM PERFECTION!!'
            : inZone
            ? '⭐ HOLD IT!! DON’T POP!! ⭐'
            : 'TAP FAST TO FILL GOLD RING!',
          w * 0.5,
          30,
          popped ? ctx.palette.magenta : inZone || won ? ctx.palette.mint : ctx.palette.yellow,
          popped ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const bx = w * 0.5;
        const by = h * 0.48;
        const maxR = Math.min(w * 0.32, h * 0.27, 138);

        // Diva Cockatoo Koko striking a pose on left!
        const kokoX = w < 480 ? w * 0.16 : w * 0.18;
        ctx.drawPuppet(g, 'cockatoo', popped ? 'shocked' : won || inZone ? 'hyped' : 'smug', kokoX, h * 0.68, Math.min(138, w * 0.28), {
          armWave: won ? t * 14 : t * 6,
          speech: popped ? 'MY HAIR!!' : inZone ? 'PERFECTION!' : 'BIGGER!!',
          speechSide: 'right',
        });

        // Curved hose connecting air pump to balloon
        const pumpX = w < 480 ? w * 0.84 : w * 0.82;
        const pumpY = h * 0.74;
        g.save();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 12;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(pumpX - 18, pumpY + 18);
        g.quadraticCurveTo(bx + 70, h * 0.82, bx, by + maxR * size * 0.9);
        g.stroke();
        g.strokeStyle = ctx.palette.cyan;
        g.lineWidth = 5;
        g.stroke();
        g.restore();

        // Illustrated Chrome Air Pump on right!
        g.save();
        g.translate(pumpX, pumpY);
        const handleY = -44 + pumpPress * 26;
        // T-handle
        g.fillStyle = ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(-26, handleY - 8, 52, 14, 7);
        g.fill();
        g.stroke();
        g.strokeStyle = '#DCE6F2';
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(0, handleY + 6);
        g.lineTo(0, -10);
        g.stroke();
        // Pump cylinder
        g.fillStyle = ctx.palette.magenta;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(-18, -12, 36, 56, 8);
        g.fill();
        g.stroke();
        g.restore();

        // Target Golden Star Ring & Red Danger Ring
        g.save();
        g.strokeStyle = inZone ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = inZone ? 6 : 4;
        g.setLineDash([10, 8]);
        g.beginPath();
        g.arc(bx, by, maxR * zoneMin, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = ctx.palette.magenta;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(bx, by, maxR * 1.02, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        g.restore();

        // Giant Shiny Glitter Stage Balloon!
        if (!popped) {
          const bs = balloonSpring.v;
          const curR = Math.max(24, maxR * size);
          const jitter = size > 0.85 ? Math.sin(t * 50) * 3 : 0;
          g.save();
          g.translate(bx + jitter, by);
          g.scale(1 + (bs - 1) * 0.14, 1 - (bs - 1) * 0.12);

          const grad = g.createRadialGradient(-curR * 0.3, -curR * 0.3, 6, 0, 0, curR);
          grad.addColorStop(0, '#FF99CE');
          grad.addColorStop(0.6, inZone ? '#FFE033' : '#FF2E88');
          grad.addColorStop(1, inZone ? '#E5A910' : '#A60E52');
          g.fillStyle = grad;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 5;
          g.beginPath();
          g.arc(0, 0, curR, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          // Glossy balloon highlight + star emblem
          g.fillStyle = 'rgba(255,255,255,0.65)';
          g.beginPath();
          g.ellipse(-curR * 0.34, -curR * 0.32, curR * 0.24, curR * 0.13, -0.6, 0, Math.PI * 2);
          g.fill();
          ctx.scenes.drawCelText(g, '★', 0, 4, Math.max(20, curR * 0.55), ctx.palette.cream);
          g.restore();

          // Hold-lock ring indicator when inside golden zone!
          if (inZone && !won) {
            g.save();
            g.strokeStyle = ctx.palette.mint;
            g.lineWidth = 8;
            g.beginPath();
            g.arc(bx, by, curR + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (holdInZone / holdNeed));
            g.stroke();
            g.restore();
          }
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(size >= zoneMin && !popped, 0);
        }
      },
      destroy() {},
    };
  },
};
