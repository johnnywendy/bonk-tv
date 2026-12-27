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
    const rng = DS.createRng(ctx.seed);
    let flavor = 0.08;
    let holdT = 0;
    let shakeAnim = 0;
    let curZoneMin = p.zoneMin;
    let heatSurge = 0; // 0..1 visual flare on LVL 7-10 twist
    let done = false;
    let won = false;
    let erupted = false;
    const flakes = [];

    function shake() {
      if (done) return;
      shakeAnim = 1;
      flavor += p.pinchAmt;
      // Spawn falling golden spice flakes from shaker nozzle down into cauldron!
      for (let i = 0; i < 8; i++) {
        flakes.push({
          xFrac: 0.49 + (rng() - 0.5) * 0.07,
          yFrac: 0.36 + rng() * 0.03,
          vxFrac: (rng() - 0.5) * 0.09,
          vyFrac: 0.34 + rng() * 0.22,
          size: 3 + rng() * 3.5,
          color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? ctx.palette.yellow : ctx.palette.tangerine,
          rot: rng() * Math.PI * 2,
        });
      }
      ctx.sound.pop(0.9 + flavor * 0.7);
      ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.48, { count: 6, shape: 'circle', colors: [ctx.palette.yellow, '#FFFFFF', ctx.palette.tangerine], speed: 150, size: 6 });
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
      _debugState: () => ({ flavor, zoneMin: curZoneMin, zoneMax: p.zoneMax, holdT, holdSec: p.holdSec, heatSurge, done, won }),
      onPointerDown() { shake(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') shake(); },
      update(dt, t) {
        if (shakeAnim > 0) shakeAnim = Math.max(0, shakeAnim - dt * 5);
        for (let i = flakes.length - 1; i >= 0; i--) {
          const fl = flakes[i];
          fl.vyFrac += 0.95 * dt;
          fl.xFrac += fl.vxFrac * dt;
          fl.yFrac += fl.vyFrac * dt;
          fl.rot += 7 * dt;
          if (fl.yFrac >= 0.60) flakes.splice(i, 1);
        }
        if (done) return;

        // LVL 7-10 Twist: Bubbling heat surge pulses the simmer zone & stove boil!
        if (p.twist) {
          heatSurge = 0.5 + 0.5 * Math.sin(t * 4.2);
          curZoneMin = Math.min(p.zoneMax - 0.12, p.zoneMin + Math.sin(t * 3.2) * 0.035);
          const boilDelta = p.boilEvap * (1.25 - heatSurge * 0.85);
          flavor = Math.max(0.05, flavor - boilDelta * dt);
        } else {
          curZoneMin = p.zoneMin;
          heatSurge = 0;
          flavor = Math.max(0.05, flavor - p.boilEvap * dt);
        }

        const inZone = flavor >= curZoneMin && flavor <= p.zoneMax;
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
          ctx.progress(Math.min(65, (flavor / curZoneMin) * 65));
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawCozyKitchen(g, w, h, t, erupted ? 1 : heatSurge * 0.35);

        const inZone = !done && flavor >= curZoneMin && flavor <= p.zoneMax;
        ctx.scenes.drawComicPill(
          g,
          erupted ? 'TOO SPICY!!' : won ? 'UMAMI MASTERPIECE!!' : inZone ? '⭐ STOP SHAKING! SIMMER! ⭐' : p.twist ? '🔥 HEAT SURGE! SEASON INTO GREEN!' : 'TAP TO SHAKE INTO GREEN ZONE!',
          w * 0.5,
          28,
          erupted ? ctx.palette.magenta : inZone || won ? ctx.palette.mint : ctx.palette.yellow,
          erupted ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        ctx.drawPuppet(g, 'capybara', erupted ? 'shocked' : won || inZone ? 'hyped' : 'idle', w * 0.18, h * 0.62, Math.min(124, w * 0.28), {
          armWave: inZone ? t * 14 : 0,
          sticker: true,
        });

        const potX = w * 0.50;
        const potY = h * 0.58;
        const potW = Math.min(196, w * 0.38);
        const potH = h * 0.22;

        // Rising steam wisps curling above soup pot!
        g.save();
        g.strokeStyle = 'rgba(255, 255, 255, 0.58)';
        g.lineWidth = 4;
        g.lineCap = 'round';
        for (let s = -1; s <= 1; s++) {
          const phase = (t * (0.75 + heatSurge * 0.5) + (s + 1) * 0.33) % 1;
          const sx = potX + s * (potW * 0.28);
          const sy = potY - 12 - phase * 68;
          g.globalAlpha = (1 - phase) * 0.65;
          g.beginPath();
          g.moveTo(sx, sy);
          g.bezierCurveTo(sx - 10, sy - 14, sx + 10, sy - 26, sx + Math.sin(t * 5 + s) * 8, sy - 38);
          g.stroke();
        }
        g.restore();

        // Falling golden spice flakes!
        for (const fl of flakes) {
          g.save();
          g.translate(fl.xFrac * w, fl.yFrac * h);
          g.rotate(fl.rot);
          g.fillStyle = fl.color;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 1.5;
          g.fillRect(-fl.size / 2, -fl.size / 2, fl.size, fl.size);
          g.strokeRect(-fl.size / 2, -fl.size / 2, fl.size, fl.size);
          g.restore();
        }

        // Tilted Shaker above Cauldron!
        ctx.drawProp(g, 'pepperShaker', potX, h * 0.29 + shakeAnim * 16, 86, 100, 2.6 + shakeAnim * 0.35);

        // Cel-shaded Boiling Ramen Cauldron + stove flames!
        g.save();
        // Stove burner flames underneath (flare brightly during LVL 7-10 heat surge!)
        const flameBoost = 1 + heatSurge * 0.7;
        for (let f = -2; f <= 2; f++) {
          const fx = potX + f * (potW * 0.16);
          const fy = potY + potH + 4;
          const fh = (14 + Math.sin(t * 20 + f * 1.6) * 5) * flameBoost;
          g.fillStyle = heatSurge > 0.6 ? '#FF2E88' : '#FF6B1A';
          g.beginPath();
          g.moveTo(fx - 9, fy);
          g.quadraticCurveTo(fx, fy - fh * 1.4, fx + 9, fy);
          g.closePath();
          g.fill();
          g.fillStyle = ctx.palette.yellow;
          g.beginPath();
          g.moveTo(fx - 5, fy);
          g.quadraticCurveTo(fx, fy - fh * 0.85, fx + 5, fy);
          g.closePath();
          g.fill();
        }

        // Side brass pot handles
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 8;
        g.beginPath();
        g.arc(potX - potW / 2 - 4, potY + potH * 0.36, 14, Math.PI * 0.5, Math.PI * 1.5);
        g.stroke();
        g.beginPath();
        g.arc(potX + potW / 2 + 4, potY + potH * 0.36, 14, -Math.PI * 0.5, Math.PI * 0.5);
        g.stroke();
        g.strokeStyle = ctx.palette.yellow;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(potX - potW / 2 - 4, potY + potH * 0.36, 14, Math.PI * 0.5, Math.PI * 1.5);
        g.stroke();
        g.beginPath();
        g.arc(potX + potW / 2 + 4, potY + potH * 0.36, 14, -Math.PI * 0.5, Math.PI * 0.5);
        g.stroke();

        // Pot body with cel shading
        const potGrad = g.createLinearGradient(potX - potW / 2, potY, potX + potW / 2, potY);
        potGrad.addColorStop(0, '#43386B');
        potGrad.addColorStop(0.55, '#2B2342');
        potGrad.addColorStop(1, '#1A142B');
        g.fillStyle = potGrad;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(potX - potW / 2, potY, potW, potH, [10, 10, 28, 28]);
        g.fill();
        g.stroke();
        // Specular sheen bar
        g.fillStyle = 'rgba(255, 255, 255, 0.16)';
        g.beginPath();
        g.roundRect(potX - potW / 2 + 12, potY + 20, 14, potH - 36, 7);
        g.fill();

        // Bubbling soup broth surface
        g.fillStyle = erupted ? ctx.palette.magenta : inZone ? ctx.palette.mint : '#FF9F1C';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.ellipse(potX, potY, potW * 0.5, 18, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        // Animated broth bubbles
        for (let b = 0; b < 5; b++) {
          const bx = potX + (b - 2) * (potW * 0.16);
          const by = potY + Math.sin(b * 2.4) * 5;
          const br = 4 + Math.abs(Math.sin(t * (7 + heatSurge * 6) + b * 1.8)) * 5;
          g.fillStyle = 'rgba(255, 255, 255, 0.55)';
          g.beginPath();
          g.arc(bx, by, br, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();

        // Unmistakable Circular Simmer-Hold Progress Ring!
        const holdFrac = Math.max(0, Math.min(1, holdT / p.holdSec));
        if (holdFrac > 0.01 || inZone || won) {
          const ringX = potX;
          const ringY = potY + potH * 0.56;
          const ringR = 30;
          g.save();
          g.fillStyle = 'rgba(18, 12, 30, 0.82)';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(ringX, ringY, ringR + 6, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          g.strokeStyle = 'rgba(255, 255, 255, 0.22)';
          g.lineWidth = 7;
          g.beginPath();
          g.arc(ringX, ringY, ringR, 0, Math.PI * 2);
          g.stroke();

          const startA = -Math.PI / 2;
          g.strokeStyle = won ? ctx.palette.yellow : ctx.palette.mint;
          g.lineWidth = 7;
          g.lineCap = 'round';
          g.beginPath();
          g.arc(ringX, ringY, ringR, startA, startA + (won ? 1 : holdFrac) * Math.PI * 2);
          g.stroke();
          ctx.scenes.drawCelText(g, won ? '★' : `${Math.round(holdFrac * 100)}%`, ringX, ringY + 1, 14, ctx.palette.yellow);
          g.restore();
        }

        // Vertical Flavor Meter on Right with Bright Red 🌋 OVERFLOW! Threshold Line!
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
        const zBot = my + (1 - curZoneMin) * mh;
        g.fillStyle = 'rgba(46, 232, 158, 0.45)';
        g.fillRect(mx - 14, zTop, 28, zBot - zTop);

        // Current flavor level
        const fillH = Math.min(1, flavor) * (mh - 8);
        g.fillStyle = flavor > p.zoneMax ? ctx.palette.magenta : inZone ? ctx.palette.mint : ctx.palette.tangerine;
        g.fillRect(mx - 12, my + mh - 4 - fillH, 24, fillH);

        // Bright red 🌋 OVERFLOW! danger threshold line across meter top
        g.strokeStyle = '#FF2E54';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(mx - 26, zTop);
        g.lineTo(mx + 26, zTop);
        g.stroke();
        ctx.scenes.drawCelText(g, '🌋 OVERFLOW!', Math.min(w - 50, mx), zTop - 16, 11, '#FF3B5C');
        g.restore();
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(flavor >= curZoneMin && flavor <= p.zoneMax && !erupted, 0);
        }
      },
      destroy() {},
    };
  },
};
