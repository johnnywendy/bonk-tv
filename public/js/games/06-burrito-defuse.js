import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 06: BURRITO DEFUSE! ("STOP AT 01!")
 * A nuclear foil-wrapped microwave burrito counts down toward 0:00!
 * Smash STOP right when the LED hits 0:01 before it detonates!
 */
const scalingSpec = {
  id: 'burrito-defuse',
  control: 'precision',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      startSec: DS.lerpLvl(l, 3.6, 2.3),
      clockRate: DS.lerpLvl(l, 1.0, 1.75),
      stopWindow: DS.lerpLvl(l, 1.75, 0.56), // real-time window: 1.75s at LVL 1 -> 0.32s at LVL 10!
      flickerLed: l >= 9,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return Math.max(0.4, (p.startSec - p.stopWindow * 0.5) / p.clockRate);
  },
};

export const burritoDefuse = {
  id: 'burrito-defuse',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const startSec = pCfg.startSec;
    const clockRate = pCfg.clockRate;
    const stopWindow = pCfg.stopWindow;
    let clock = startSec;
    let done = false;
    let won = false;
    let early = false;
    const btnSpring = ctx.spring(1, 360, 14);

    function hitStop() {
      if (done) return;
      done = true;
      btnSpring.impulse(-8);
      if (clock <= stopWindow && clock > 0.02) {
        won = true;
        ctx.sound.slap();
        ctx.sound.airhorn();
        ctx.juice.mangaFlash(3, ctx.palette.mint);
        ctx.juice.punch(0, 12, 0.12, 14);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.48, {
          count: 26,
          shape: 'star',
          colors: [ctx.palette.mint, ctx.palette.yellow, ctx.palette.cyan],
          speed: 340,
          size: 13,
        });
        ctx.juice.popWord('DEFUSED!!', ctx.w * 0.5, ctx.h * 0.52, ctx.palette.mint, 38);
        ctx.progress(100);
        ctx.complete(true, Math.round((1 - Math.abs(clock - stopWindow * 0.45) / stopWindow) * 140));
      } else {
        early = true;
        ctx.sound.bonk();
        ctx.juice.punch(12, 8, 0.07, 14);
        ctx.juice.popWord('STILL FROZEN!', ctx.w * 0.5, ctx.h * 0.52, ctx.palette.cyan, 32);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ clock, stopWindow, inZone: !done && clock <= stopWindow && clock > 0.02, done, won }),
      onPointerDown() { hitStop(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') hitStop(); },
      update(dt) {
        btnSpring.step(dt);
        if (done) return;
        clock -= dt * clockRate;
        ctx.progress(Math.min(95, ((startSec - Math.max(0, clock)) / startSec) * 95));
        if (clock <= 0) {
          clock = 0;
          done = true;
          ctx.sound.bonk();
          ctx.sound.sneeze();
          ctx.juice.mangaFlash(3, ctx.palette.magenta);
          ctx.juice.punch(0, 18, 0.16, 22);
          ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.46, {
            count: 30,
            shape: 'circle',
            colors: ['#FF3B30', '#FFE033', '#2EE89E', '#FF5A26'],
            speed: 380,
            size: 15,
          });
          ctx.juice.popWord('SALSA BOOM!!', ctx.w * 0.5, ctx.h * 0.52, ctx.palette.magenta, 38);
          ctx.complete(false, 0);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const inZone = !done && clock <= stopWindow && clock > 0.02;
        const alert = done ? (won ? 0 : 1) : inZone ? 1 : 0.25;
        ctx.scenes.drawCozyKitchen(g, w, h, t, alert);

        const narrow = w < 520;
        const mw = Math.min(350, w - 28);
        const mh = Math.min(210, h * (narrow ? 0.36 : 0.44));
        const mx = narrow ? w * 0.5 - mw / 2 : w * 0.5 - mw / 2 + 34;
        const my = narrow ? h * 0.62 - mh / 2 : h * 0.5 - mh / 2;

        // Grandma Olga sweating beside (desktop) or peering right above (mobile) the microwave!
        const olgaSize = narrow ? 124 : Math.min(136, w * 0.22);
        const olgaX = narrow ? w * 0.5 : Math.max(olgaSize * 0.52, mx - olgaSize * 0.48);
        const olgaY = narrow ? my - olgaSize * 0.34 : h * 0.54;
        ctx.drawPuppet(
          g,
          'bear',
          done ? (won ? 'happy' : 'shocked') : inZone ? 'panic' : 'shocked',
          olgaX,
          olgaY,
          olgaSize,
          { armWave: inZone ? t * 18 : 0 }
        );

        // Chunky Cel-Shaded Retro Microwave Oven
        const shake = !done ? Math.sin(t * (inZone ? 58 : 26)) * (inZone ? 5 : 2) : 0;

        g.save();
        g.translate(shake, 0);

        // Hard shadow + chassis
        g.fillStyle = ctx.palette.ink;
        g.beginPath();
        g.roundRect(mx + 8, my + 8, mw, mh, 20);
        g.fill();

        g.fillStyle = inZone ? '#FFD1E0' : '#F4EFE6';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(mx, my, mw, mh, 20);
        g.fill();
        g.stroke();

        // Glowing amber glass door window
        const winW = mw * 0.6;
        const winH = mh - 36;
        const winX = mx + 18;
        const winY = my + 18;
        g.fillStyle = done && !won && !early ? '#FF3B30' : inZone ? '#FF8C24' : '#3A2D4F';
        g.beginPath();
        g.roundRect(winX, winY, winW, winH, 12);
        g.fill();
        g.stroke();

        // Spinning illustrated foil burrito crackling inside!
        const bx = winX + winW / 2;
        const by = winY + winH / 2 + 6;
        const spinScale = 0.85 + Math.abs(Math.cos(t * (inZone ? 9 : 4))) * 0.22;
        ctx.drawProp(g, 'burrito', bx, by, Math.min(138, winW * 0.78) * spinScale, Math.min(96, winH * 0.62), Math.sin(t * 14) * 0.14);

        // Electric foil sparks when hot!
        if (!done && clock < 2.6) {
          g.strokeStyle = ctx.palette.yellow;
          g.lineWidth = 3.5;
          for (let i = 0; i < 3; i++) {
            const ang = t * 12 + i * 2.1;
            const sx = bx + Math.cos(ang) * 44;
            const sy = by + Math.sin(ang) * 28;
            g.beginPath();
            g.moveTo(sx, sy);
            g.lineTo(sx + Math.cos(ang) * 16, sy + Math.sin(ang) * 16);
            g.stroke();
          }
        }

        // Control Panel: LED Clock + Giant STOP Button
        const px = winX + winW + 14;
        const pw = mw - winW - 44;
        g.fillStyle = '#12101A';
        g.beginPath();
        g.roundRect(px, winY, pw, 54, 10);
        g.fill();
        g.stroke();

        const disp = `0:0${Math.max(0, Math.ceil(clock))}`;
        ctx.scenes.drawCelText(
          g,
          done && won ? 'OK!' : disp,
          px + pw / 2,
          winY + 28,
          Math.min(30, pw * 0.34),
          inZone ? ctx.palette.mint : clock <= 0 ? ctx.palette.magenta : ctx.palette.yellow
        );

        // Giant Red STOP button on panel
        const bs = btnSpring.v;
        const byBtn = winY + 68;
        const bhBtn = winH - 72;
        g.save();
        g.translate(px + pw / 2, byBtn + bhBtn / 2);
        g.scale(1 + (bs - 1) * 0.08, 1 + (bs - 1) * 0.08);
        g.fillStyle = inZone ? ctx.palette.mint : ctx.palette.magenta;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(-pw / 2, -bhBtn / 2, pw, bhBtn, 14);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(
          g,
          inZone ? 'STOP!!' : 'WAIT...',
          0,
          2,
          Math.min(20, pw * 0.24),
          inZone ? ctx.palette.ink : ctx.palette.cream
        );
        g.restore();

        g.restore();

        ctx.scenes.drawComicPill(
          g,
          inZone ? '⚡ HIT STOP NOW!! (0:01) ⚡' : done ? (won ? 'CRISPY PERFECTION!' : 'KITCHEN DISASTER!') : 'WAIT FOR 0:01... THEN TAP!',
          w * 0.5,
          30,
          inZone ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );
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
