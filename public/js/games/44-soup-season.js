import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 44: ONE PINCH ONLY! ("SEASON EXACT!")
 * Perspective: Hyper-Zoom Macro angled down into a steaming cast-iron ramen cauldron;
 * foreground brass pepper mill shakes spice into swirling broth that shifts from
 * pale → sparkling umami gold → crimson volcano, paired with a bolted brass thermometer!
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
    let heatSurge = 0;
    let done = false;
    let won = false;
    let erupted = false;
    const flakes = [];
    const ripples = [];

    function shake() {
      if (done) return;
      shakeAnim = 1;
      flavor += p.pinchAmt;
      for (let i = 0; i < 10; i++) {
        flakes.push({
          xFrac: 0.36 + (rng() - 0.5) * 0.10,
          yFrac: 0.36 + rng() * 0.04,
          vxFrac: 0.05 + (rng() - 0.5) * 0.14,
          vyFrac: 0.38 + rng() * 0.24,
          size: 3.5 + rng() * 4,
          color: i % 3 === 0 ? '#FFFBEB' : i % 2 === 0 ? ctx.palette.yellow : '#F97316',
          rot: rng() * Math.PI * 2,
        });
      }
      ripples.push({
        xFrac: 0.44 + (rng() - 0.5) * 0.14,
        yFrac: 0.62 + (rng() - 0.5) * 0.08,
        r: 6,
        alpha: 0.9,
      });
      ctx.sound.pop(0.9 + flavor * 0.7);
      ctx.juice.burst(ctx.w * 0.42, ctx.h * 0.52, { count: 7, shape: 'circle', colors: [ctx.palette.yellow, '#FFFFFF', ctx.palette.tangerine], speed: 150, size: 6 });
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
          fl.vyFrac += 1.05 * dt;
          fl.xFrac += fl.vxFrac * dt;
          fl.yFrac += fl.vyFrac * dt;
          fl.rot += 7 * dt;
          if (fl.yFrac >= 0.66) flakes.splice(i, 1);
        }
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += 95 * dt;
          rp.alpha -= 1.8 * dt;
          if (rp.alpha <= 0) ripples.splice(i, 1);
        }
        if (done) return;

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
        const INK = ctx.palette.ink;
        const inZone = !done && flavor >= curZoneMin && flavor <= p.zoneMax;

        // 1. Warm Cedar Ramen-Bar Macro Backdrop with Soft Amber Kitchen Bokeh
        CINE.drawMacroBokehBackdrop(g, w, h, t, {
          topColor: erupted ? '#5C0B27' : '#3E1C11',
          midColor: erupted ? '#881337' : '#6B341E',
          botColor: '#1D0F0A',
          bokehColors: [
            'rgba(255, 224, 130, 0.20)',
            'rgba(255, 145, 77, 0.16)',
            'rgba(255, 248, 231, 0.14)',
          ],
          orbCount: 11,
        });

        // Subtle warm Japanese wooden noren curtain flaps along top edge!
        g.save();
        const flapCount = 4;
        const flapW = w / flapCount;
        for (let i = 0; i < flapCount; i++) {
          const fx = i * flapW;
          const sway = Math.sin(t * 2.2 + i * 1.1) * 3;
          g.fillStyle = i % 2 === 0 ? '#7C2D12' : '#9A3412';
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
          g.beginPath();
          g.roundRect(fx + 3, -6, flapW - 6, 46 + sway, [0, 0, 8, 8]);
          g.fill();
          g.stroke();
          g.strokeStyle = 'rgba(254, 215, 170, 0.58)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(fx + flapW * 0.5, 22 + sway * 0.5, 10, 0, Math.PI * 2);
          g.stroke();
        }
        g.restore();

        // Warm cedar counter rail & Mochi the Capybara chef peeking excitedly behind cauldron (sticker: false!)
        ctx.drawPuppet(g, 'capybara', erupted ? 'shocked' : won || inZone ? 'hyped' : 'idle', w * 0.67, h * 0.30, Math.min(132, w * 0.32), {
          armWave: inZone || won ? t * 14 : 0,
          sticker: false,
        });

        // Foreground dark iron stovetop deck under cauldron + warm cedar counter rail
        const stoveY = h * 0.415;
        const stoveGrad = g.createLinearGradient(0, stoveY, 0, h);
        stoveGrad.addColorStop(0, '#2C2133');
        stoveGrad.addColorStop(0.45, '#1B1525');
        stoveGrad.addColorStop(1, '#100C18');
        g.fillStyle = stoveGrad;
        g.fillRect(0, stoveY, w, h - stoveY);

        // Beveled warm cedar counter trim separating Mochi from iron stovetop!
        g.fillStyle = '#92400E';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.fillRect(-4, stoveY - 7, w + 8, 15);
        g.strokeRect(-4, stoveY - 7, w + 8, 15);
        g.fillStyle = '#D97706';
        g.fillRect(0, stoveY - 4, w, 4);

        // Glowing cast-iron burner ring & radiating stovetop grate underneath pot
        const potX = w * 0.415;
        const potY = h * 0.635;
        const rimRx = Math.min(w * 0.38, 148);
        const rimRy = Math.min(h * 0.155, 122);
        const burnerGlow = g.createRadialGradient(potX, potY + rimRy * 0.95, 14, potX, potY + rimRy * 0.85, rimRx * 1.3);
        burnerGlow.addColorStop(0, erupted || heatSurge > 0.55 ? 'rgba(255, 46, 136, 0.72)' : 'rgba(255, 125, 30, 0.58)');
        burnerGlow.addColorStop(0.55, 'rgba(249, 115, 22, 0.24)');
        burnerGlow.addColorStop(1, 'rgba(249, 115, 22, 0)');
        g.fillStyle = burnerGlow;
        g.fillRect(0, stoveY + 8, w, h - stoveY);

        // Cast-iron stovetop grate ring & radial support spokes
        g.save();
        g.strokeStyle = '#334155';
        g.lineWidth = 6;
        g.beginPath();
        g.ellipse(potX, potY + 58, rimRx * 1.12, rimRy * 1.06, 0, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = INK;
        g.lineWidth = 2.5;
        g.stroke();
        g.restore();

        // 2. Massive Hyper-Zoom Cast-Iron Ramen Cauldron (angled down into swirling broth!)
        g.save();
        // Heavy cast-iron side ear handle on left
        g.strokeStyle = INK;
        g.lineWidth = 12;
        g.beginPath();
        g.arc(potX - rimRx - 2, potY + 8, 20, Math.PI * 0.52, Math.PI * 1.48);
        g.stroke();
        g.strokeStyle = '#64748B';
        g.lineWidth = 5;
        g.stroke();

        // Outer iron cauldron belly wall (foreshortened depth below the mouth)
        const ironGrad = g.createLinearGradient(potX - rimRx, potY, potX + rimRx, potY + rimRy + 68);
        ironGrad.addColorStop(0, '#475569');
        ironGrad.addColorStop(0.45, '#283142');
        ironGrad.addColorStop(1, '#0F172A');
        g.fillStyle = ironGrad;
        g.strokeStyle = INK;
        g.lineWidth = 6;
        g.beginPath();
        g.ellipse(potX, potY + 54, rimRx * 0.96, rimRy * 0.95, 0, 0, Math.PI, false);
        g.lineTo(potX - rimRx - 8, potY);
        g.lineTo(potX + rimRx + 8, potY);
        g.closePath();
        g.fill();
        g.stroke();

        // Lively orange/yellow gas-burner flames visibly licking OUT around bottom curve of cauldron!
        const flameBoost = 1 + heatSurge * 0.75 + (erupted ? 0.6 : 0);
        for (let f = -3; f <= 3; f++) {
          const ang = Math.PI * 0.5 + f * 0.25;
          const fx = potX + Math.cos(ang) * (rimRx * 0.92);
          const fy = potY + 56 + Math.sin(ang) * (rimRy * 0.94);
          const fh = (20 + Math.sin(t * 20 + f * 1.7) * 6) * flameBoost;
          g.fillStyle = erupted || heatSurge > 0.6 ? '#FF2E88' : '#F97316';
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(fx - 12, fy + 6);
          g.quadraticCurveTo(fx + Math.sin(t * 14 + f) * 4, fy - fh * 1.15, fx + 12, fy + 6);
          g.closePath();
          g.fill();
          g.stroke();
          g.fillStyle = ctx.palette.yellow;
          g.beginPath();
          g.moveTo(fx - 6, fy + 5);
          g.quadraticCurveTo(fx, fy - fh * 0.65, fx + 6, fy + 5);
          g.closePath();
          g.fill();
        }

        // Rolled bevelled cast-iron rim
        g.fillStyle = '#334155';
        g.strokeStyle = INK;
        g.lineWidth = 6;
        g.beginPath();
        g.ellipse(potX, potY, rimRx + 10, rimRy + 10, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        g.lineWidth = 4;
        g.beginPath();
        g.ellipse(potX, potY, rimRx + 4, rimRy + 4, 0, Math.PI * 1.08, Math.PI * 1.75);
        g.stroke();

        // Inner cauldron dark recessed rim lip
        g.fillStyle = '#1E293B';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.ellipse(potX, potY + 4, rimRx - 4, rimRy - 6, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Swirling Ramen Broth Surface (color-shifts cleanly with flavor level!)
        g.save();
        g.beginPath();
        g.ellipse(potX, potY + 10, rimRx - 8, rimRy - 12, 0, 0, Math.PI * 2);
        g.clip();

        const ratio = Math.max(0, Math.min(1, flavor / Math.max(0.01, curZoneMin)));
        const brothInner = erupted
          ? '#FF2E88'
          : inZone || won
            ? '#34D399'
            : ratio > 0.65
              ? '#FBBF24'
              : '#FDE68A';
        const brothMid = erupted
          ? '#BE123C'
          : inZone || won
            ? '#10B981'
            : ratio > 0.65
              ? '#EA580C'
              : '#D97706';
        const brothOuter = erupted ? '#4C0519' : inZone || won ? '#065F46' : '#7C2D12';

        const brothGrad = g.createRadialGradient(potX - 18, potY - 8, 12, potX, potY + 10, rimRx);
        brothGrad.addColorStop(0, brothInner);
        brothGrad.addColorStop(0.58, brothMid);
        brothGrad.addColorStop(1, brothOuter);
        g.fillStyle = brothGrad;
        g.fillRect(potX - rimRx, potY - rimRy, rimRx * 2, rimRy * 2 + 24);

        g.strokeStyle = inZone || won ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 240, 200, 0.26)';
        g.lineWidth = 4;
        g.lineCap = 'round';
        for (let sw = 0; sw < 3; sw++) {
          const sa = t * (1.2 + flavor * 1.6) + sw * 2.1;
          g.beginPath();
          g.ellipse(potX, potY + 10, rimRx * (0.28 + sw * 0.21), rimRy * (0.28 + sw * 0.21), 0, sa, sa + 1.35);
          g.stroke();
        }

        const naruA = t * 0.65;
        const nx = potX + Math.cos(naruA) * (rimRx * 0.44);
        const ny = potY + 10 + Math.sin(naruA) * (rimRy * 0.40);
        g.save();
        g.translate(nx, ny);
        g.fillStyle = '#FFFBEB';
        g.strokeStyle = INK;
        g.lineWidth = 2.5;
        g.beginPath();
        g.ellipse(0, 0, 18, 12, 0.2, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = '#FB7185';
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(0, 0, 6, 0, Math.PI * 1.65);
        g.stroke();
        g.restore();

        for (let sc = 0; sc < 4; sc++) {
          const a = -t * 0.55 + sc * 1.55;
          const sx = potX + Math.cos(a) * (rimRx * (0.34 + (sc % 2) * 0.24));
          const sy = potY + 12 + Math.sin(a) * (rimRy * (0.30 + (sc % 2) * 0.20));
          g.strokeStyle = '#4ADE80';
          g.lineWidth = 3.5;
          g.beginPath();
          g.ellipse(sx, sy, 8, 5, sc, 0, Math.PI * 2);
          g.stroke();
        }

        for (const rp of ripples) {
          g.strokeStyle = `rgba(255, 255, 255, ${Math.max(0, rp.alpha).toFixed(2)})`;
          g.lineWidth = 3;
          g.beginPath();
          g.ellipse(rp.xFrac * w, rp.yFrac * h, rp.r, rp.r * 0.65, 0, 0, Math.PI * 2);
          g.stroke();
        }

        for (let b = 0; b < 6; b++) {
          const ba = b * 1.05 + 0.4;
          const bx = potX + Math.cos(ba) * (rimRx * 0.56);
          const by = potY + 10 + Math.sin(ba) * (rimRy * 0.48);
          const br = 4 + Math.abs(Math.sin(t * (7 + heatSurge * 6) + b * 1.8)) * 6;
          g.fillStyle = 'rgba(255, 255, 255, 0.58)';
          g.beginPath();
          g.arc(bx, by, br, 0, Math.PI * 2);
          g.fill();
        }

        g.restore(); // end broth clip
        g.restore();

        // 3. Diegetic Golden Michelin Simmer-Hold Ring Glowing Around Broth Center!
        const holdFrac = Math.max(0, Math.min(1, holdT / p.holdSec));
        if (holdFrac > 0.01 || inZone || won) {
          const ringR = Math.min(44, rimRy * 0.42);
          g.save();
          g.fillStyle = 'rgba(15, 23, 42, 0.78)';
          g.strokeStyle = INK;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(potX, potY + 10, ringR + 7, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          g.strokeStyle = 'rgba(255, 255, 255, 0.22)';
          g.lineWidth = 7;
          g.beginPath();
          g.arc(potX, potY + 10, ringR, 0, Math.PI * 2);
          g.stroke();

          const startA = -Math.PI / 2;
          g.strokeStyle = won ? ctx.palette.yellow : ctx.palette.mint;
          g.lineWidth = 7.5;
          g.lineCap = 'round';
          g.beginPath();
          g.arc(potX, potY + 10, ringR, startA, startA + (won ? 1 : holdFrac) * Math.PI * 2);
          g.stroke();
          ctx.scenes.drawCelText(g, won ? '★' : `${Math.round(holdFrac * 100)}%`, potX, potY + 12, 16, ctx.palette.yellow, 'center', 0);
          g.restore();
        }

        // 4. Rising Steam Wisps Above Cauldron
        g.save();
        g.strokeStyle = 'rgba(255, 252, 240, 0.55)';
        g.lineWidth = 4.5;
        g.lineCap = 'round';
        for (let s = -1; s <= 1; s++) {
          const phase = (t * (0.7 + heatSurge * 0.5) + (s + 1) * 0.33) % 1;
          const sx = potX + s * (rimRx * 0.34);
          const sy = potY - rimRy * 0.45 - phase * 82;
          g.globalAlpha = (1 - phase) * 0.58;
          g.beginPath();
          g.moveTo(sx, sy);
          g.bezierCurveTo(sx - 12, sy - 16, sx + 12, sy - 30, sx + Math.sin(t * 5 + s) * 10, sy - 46);
          g.stroke();
        }
        g.restore();

        // Falling spice flakes cascading from pepper mill nozzle into broth
        for (const fl of flakes) {
          g.save();
          g.translate(fl.xFrac * w, fl.yFrac * h);
          g.rotate(fl.rot);
          g.fillStyle = fl.color;
          g.strokeStyle = INK;
          g.lineWidth = 1.6;
          g.fillRect(-fl.size / 2, -fl.size / 2, fl.size, fl.size);
          g.strokeRect(-fl.size / 2, -fl.size / 2, fl.size, fl.size);
          g.restore();
        }

        // 5. Foreground POV Brass-and-Walnut Pepper Mill (extending cleanly OFF top-left canvas edge!)
        g.save();
        const shakeDx = shakeAnim * 18;
        const shakeDy = shakeAnim * 24;
        const millX = w * 0.28 + shakeDx;
        const millY = h * 0.25 + shakeDy;
        g.translate(millX, millY);
        g.rotate(-0.78 + shakeAnim * 0.24 + Math.sin(t * 3) * 0.04);

        // Chef's white-jacket sleeve extending off top-left edge
        g.fillStyle = '#FFF8E7';
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(-24, -260, 48, 175, 16);
        g.fill();
        g.stroke();
        // Turned walnut pepper mill body
        const woodGrad = g.createLinearGradient(-26, 0, 26, 0);
        woodGrad.addColorStop(0, '#D97706');
        woodGrad.addColorStop(0.5, '#92400E');
        woodGrad.addColorStop(1, '#451A03');
        g.fillStyle = woodGrad;
        g.beginPath();
        g.moveTo(-22, -92);
        g.quadraticCurveTo(-30, -34, -20, 14);
        g.lineTo(-26, 56);
        g.lineTo(26, 56);
        g.lineTo(20, 14);
        g.quadraticCurveTo(30, -34, 22, -92);
        g.closePath();
        g.fill();
        g.stroke();
        // Brass collar bands
        g.fillStyle = '#FBBF24';
        g.fillRect(-25, 42, 50, 14);
        g.strokeRect(-25, 42, 50, 14);
        g.fillRect(-23, -84, 46, 12);
        g.strokeRect(-23, -84, 46, 12);
        // Chef's white-gloved fingers gripping around the upper waist of the mill!
        g.fillStyle = '#FFF8E7';
        g.beginPath();
        g.roundRect(-30, -76, 60, 34, 14);
        g.fill();
        g.stroke();
        g.strokeStyle = 'rgba(18, 16, 26, 0.35)';
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(-14, -64); g.lineTo(14, -64);
        g.moveTo(-14, -52); g.lineTo(14, -52);
        g.stroke();
        // Perforated brass shaker nozzle
        g.fillStyle = '#D97706';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.ellipse(0, 58, 24, 9, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = INK;
        for (const [hx, hy] of [[-10, 58], [0, 60], [10, 58], [-5, 55], [5, 55]]) {
          g.beginPath();
          g.arc(hx, hy, 2.2, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();

        // 6. Bolted Brass Kitchen Simmer Thermometer Gauge on Right Edge (Zero-Text Readability!)
        const mx = w * 0.895;
        const my = h * 0.24;
        const mh = h * 0.56;
        g.save();
        // Riveted brass mounting plate
        g.fillStyle = '#334155';
        g.strokeStyle = INK;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(mx - 24, my - 16, 48, mh + 48, 16);
        g.fill();
        g.stroke();
        // Brass corner rivets
        g.fillStyle = '#FBBF24';
        for (const [rx, ry] of [[-15, -7], [15, -7], [-15, mh + 22], [15, mh + 22]]) {
          g.beginPath();
          g.arc(mx + rx, my + ry, 3.2, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }

        // Glass thermometer tube interior
        g.fillStyle = '#0F172A';
        g.beginPath();
        g.roundRect(mx - 14, my + 2, 28, mh - 4, 10);
        g.fill();
        g.stroke();

        // Target green umami band
        const zTop = my + 4 + (1 - p.zoneMax) * (mh - 8);
        const zBot = my + 4 + (1 - curZoneMin) * (mh - 8);
        g.fillStyle = inZone ? 'rgba(46, 232, 158, 0.72)' : 'rgba(46, 232, 158, 0.38)';
        g.fillRect(mx - 12, zTop, 24, zBot - zTop);
        // Star emblem inside green band
        ctx.scenes.drawCelText(g, '★', mx, (zTop + zBot) * 0.5 + 1, 13, '#FFFBEB', 'center', 0);

        // Rising glowing flavor column
        const fillH = Math.min(1, flavor) * (mh - 10);
        g.fillStyle = flavor > p.zoneMax ? ctx.palette.magenta : inZone ? ctx.palette.mint : '#F97316';
        g.beginPath();
        g.roundRect(mx - 10, my + mh - 5 - fillH, 20, fillH, 6);
        g.fill();

        // Bottom thermometer glass bulb
        g.fillStyle = flavor > p.zoneMax ? ctx.palette.magenta : inZone ? ctx.palette.mint : '#EF4444';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(mx, my + mh + 10, 15, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.45)';
        g.beginPath();
        g.arc(mx - 4, my + mh + 6, 4, 0, Math.PI * 2);
        g.fill();

        // Red volcano danger line across top of target band
        g.strokeStyle = '#FF2E54';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(mx - 24, zTop);
        g.lineTo(mx + 24, zTop);
        g.stroke();
        // Mini volcano warning badge above thermometer (zero-text icon!)
        ctx.scenes.drawCelText(g, '🌋', mx, my - 26, 20, '#FF3B5C', 'center', 0);

        // Glass specular sheen stripe
        g.fillStyle = 'rgba(255, 255, 255, 0.16)';
        g.fillRect(mx - 10, my + 8, 5, mh - 18);
        g.restore();

        if (erupted) {
          CINE.drawDangerVignette(g, w, h, 0.8, '#FF2E88');
        }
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
