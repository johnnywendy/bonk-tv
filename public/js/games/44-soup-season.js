import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 44: ONE PINCH ONLY! ("SEASON EXACT!")
 * Tap to shake spice pinches into Mochi's boiling ramen cauldron to hit the exact green flavor zone!
 * Too much spice = RAMEN VOLCANO ERUPTION!
 */
const scalingSpec = {
  id: 'soup-season',
  control: 'tilt-shake',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      zoneMin: DS.lerpLvl(l, 0.58, 0.76),
      zoneMax: 0.96,
      pinchAmt: DS.lerpLvl(l, 0.13, 0.105),
      boilEvap: DS.lerpLvl(l, 0.03, 0.12),
      holdSec: DS.lerpLvl(l, 0.55, 0.42),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return 0.75 + scalingSpec.params(lvl).holdSec;
  },
};

export const soupSeason = {
  id: 'soup-season',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    let flavor = 0.08;
    let holdT = 0;
    let shakeAnim = 0;
    let done = false;
    let won = false;
    let erupted = false;

    function shake() {
      if (done) return;
      shakeAnim = 1;
      flavor += p.pinchAmt;
      ctx.sound.pop(0.9 + flavor * 0.7);
      ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.48, { count: 8, shape: 'circle', colors: [ctx.palette.yellow, '#FFFFFF', ctx.palette.tangerine], speed: 170, size: 7 });
      if (flavor > p.zoneMax) {
        done = true;
        erupted = true;
        ctx.sound.cannon();
        ctx.juice.mangaFlash(3, ctx.palette.magenta);
        ctx.juice.popWord('SOUP VOLCANO!! 🌋', ctx.w * 0.5, ctx.h * 0.45, ctx.palette.magenta, 36);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ flavor, zoneMin: p.zoneMin, zoneMax: p.zoneMax, holdT, holdSec: p.holdSec, done, won }),
      onPointerDown() { shake(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') shake(); },
      update(dt) {
        if (shakeAnim > 0) shakeAnim = Math.max(0, shakeAnim - dt * 5);
        if (done) return;
        flavor = Math.max(0.05, flavor - p.boilEvap * dt);
        const inZone = flavor >= p.zoneMin && flavor <= p.zoneMax;
        if (inZone) {
          holdT += dt;
          ctx.progress(Math.min(99, 65 + (holdT / p.holdSec) * 35));
          if (holdT >= p.holdSec) {
            done = true;
            won = true;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(3, ctx.palette.mint);
            ctx.juice.popWord('MICHELIN STAR!! ⭐', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.yellow, 36);
            ctx.complete(true, 145);
          }
        } else {
          holdT = Math.max(0, holdT - dt * 1.5);
          ctx.progress(Math.min(65, (flavor / p.zoneMin) * 65));
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawCozyKitchen(g, w, h, t, erupted ? 1 : 0);

        const inZone = !done && flavor >= p.zoneMin && flavor <= p.zoneMax;
        ctx.scenes.drawComicPill(
          g,
          erupted ? 'TOO SPICY!!' : won ? 'UMAMI MASTERPIECE!!' : inZone ? '⭐ STOP SHAKING! SIMMER! ⭐' : 'TAP TO SHAKE INTO GREEN ZONE!',
          w * 0.5,
          28,
          erupted ? ctx.palette.magenta : inZone || won ? ctx.palette.mint : ctx.palette.yellow,
          erupted ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        ctx.drawPuppet(g, 'capybara', erupted ? 'shocked' : won || inZone ? 'hyped' : 'idle', w * 0.2, h * 0.62, 128, { armWave: inZone ? t * 14 : 0 });

        // Tilted Shaker above Cauldron!
        ctx.drawProp(g, 'pepperShaker', w * 0.52, h * 0.30 + shakeAnim * 16, 86, 100, 2.6 + shakeAnim * 0.35);

        // Boiling Ramen Cauldron!
        g.save();
        g.fillStyle = '#2B2342';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(w * 0.36, h * 0.58, w * 0.32, h * 0.22, 24);
        g.fill();
        g.stroke();
        g.fillStyle = erupted ? ctx.palette.magenta : inZone ? ctx.palette.mint : '#FF9F1C';
        g.beginPath();
        g.ellipse(w * 0.52, h * 0.58, w * 0.16, 18, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // Vertical Flavor Meter on Right!
        const mx = w * 0.84;
        const my = h * 0.24;
        const mh = h * 0.54;
        g.save();
        g.fillStyle = ctx.palette.plum950;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(mx - 18, my, 36, mh, 12);
        g.fill();
        g.stroke();

        // Green target band
        const zTop = my + (1 - p.zoneMax) * mh;
        const zBot = my + (1 - p.zoneMin) * mh;
        g.fillStyle = 'rgba(46, 232, 158, 0.45)';
        g.fillRect(mx - 14, zTop, 28, zBot - zTop);

        // Current flavor level
        const fillH = Math.min(1, flavor) * (mh - 8);
        g.fillStyle = inZone ? ctx.palette.mint : ctx.palette.tangerine;
        g.fillRect(mx - 12, my + mh - 4 - fillH, 24, fillH);
        g.restore();
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(flavor >= p.zoneMin && flavor <= p.zoneMax && !erupted, 0);
        }
      },
      destroy() {},
    };
  },
};
