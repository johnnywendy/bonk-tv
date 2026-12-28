import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 41: UN-SHRINK ALFONSO! ("STOP AT 100%!")
 * Perspective: Diegetic Hardware Frame — Looking straight down the riveted Brass Shrink-O-Matic
 * Optical Sighting Scope at Alfonso scaling on a lab turntable inside the etched 100% reticle ring!
 */
const scalingSpec = {
  id: 'shrink-ray',
  control: 'dial-stop',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      sweepSpeed: DS.lerpLvl(l, 1.55, 3.15),
      zoneHalfWidth: DS.lerpLvl(l, 0.17, 0.098),
      speedPulse: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return 0.7 / scalingSpec.params(lvl).sweepSpeed;
  },
};

export const shrinkRay = {
  id: 'shrink-ray',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let phase = rng() > 0.5 ? -1.1 : 1.1;
    let dial = 0.5 + Math.sin(phase) * 0.46; // 0..1 (target is 0.5 = 100%!)
    let done = false;
    let won = false;
    let resultKind = ''; // ant | giant | perfect
    let exactBullseye = false;

    function fireRay() {
      if (done) return;
      done = true;
      const err = Math.abs(dial - 0.5);
      if (err <= p.zoneHalfWidth) {
        won = true;
        resultKind = 'perfect';
        exactBullseye = err <= p.zoneHalfWidth * 0.36;
        ctx.sound.zap();
        ctx.sound.airhorn();
        ctx.juice.hitstop(exactBullseye ? 0.075 : 0.045);
        ctx.juice.mangaFlash(exactBullseye ? 4 : 3, exactBullseye ? ctx.palette.yellow : ctx.palette.mint);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.48, {
          count: exactBullseye ? 30 : 20,
          shape: 'star',
          colors: [ctx.palette.mint, ctx.palette.yellow, ctx.palette.cyan],
          speed: 320,
          size: 13,
        });
        ctx.juice.popWord(exactBullseye ? 'EXACT 100.0%!! 🌟' : '100% ALFONSO!!', ctx.w * 0.5, ctx.h * 0.40, exactBullseye ? ctx.palette.yellow : ctx.palette.mint, 34);
        ctx.progress(100);
        ctx.complete(true, Math.round((1 - err / p.zoneHalfWidth) * 150) + (exactBullseye ? 35 : 0));
      } else {
        won = false;
        resultKind = dial < 0.5 ? 'ant' : 'giant';
        ctx.sound.bonk();
        ctx.juice.hitstop(0.06);
        ctx.juice.punch(0, resultKind === 'giant' ? 18 : 8, 0.1, resultKind === 'giant' ? 20 : 10);
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord(resultKind === 'ant' ? 'TOO TINY!! 🐜' : 'GODZILLA ALPACA!! 🦖', ctx.w * 0.5, ctx.h * 0.42, ctx.palette.magenta, 30);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ dial, target: 0.5, halfW: p.zoneHalfWidth, inZone: !done && Math.abs(dial - 0.5) <= p.zoneHalfWidth, done, won, exactBullseye }),
      onPointerDown() { fireRay(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') fireRay(); },
      update(dt, t) {
        if (done) return;
        const mult = p.speedPulse ? 1 + 0.18 * Math.sin(t * 5.8) : 1;
        phase += p.sweepSpeed * mult * dt;
        dial = 0.5 + Math.sin(phase) * 0.46;
        ctx.progress(Math.round((1 - Math.abs(dial - 0.5) * 2) * 80));
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;
        const inZone = !done && Math.abs(dial - 0.5) <= p.zoneHalfWidth;
        const pctSize = Math.round(dial * 200);

        const scopeCX = w * 0.5;
        const scopeCY = h * 0.48;
        const scopeR = Math.min(w * 0.44, h * 0.34);

        // 1. FULL-BLEED BRASS & GUNMETAL SHRINK-O-MATIC OPTICAL HOUSING CHASSIS!
        g.save();
        const chGrad = g.createLinearGradient(0, 0, w, h);
        chGrad.addColorStop(0, '#27233A');
        chGrad.addColorStop(0.5, '#191628');
        chGrad.addColorStop(1, '#100E1B');
        g.fillStyle = chGrad;
        g.fillRect(0, 0, w, h);

        // Riveted copper corner plates & brass piping flanking the central optical scope
        g.strokeStyle = '#B45309';
        g.lineWidth = 10;
        g.beginPath();
        g.moveTo(0, h * 0.20); g.lineTo(w, h * 0.20);
        g.moveTo(0, h * 0.78); g.lineTo(w, h * 0.78);
        g.stroke();
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.stroke();
        // Corner hex rivets (top corners + mid-lower chassis flanks, clear of vernier console)
        g.fillStyle = '#D97706';
        for (const [rx, ry] of [[20, 22], [w - 20, 22], [20, h * 0.81], [w - 20, h * 0.81]]) {
          g.beginPath();
          g.arc(rx, ry, 6.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();

        // 2. CLIPPED CIRCULAR OPTICAL SCOPE VIEWPORT LOOKING AT ALFONSO ON LAB TURNTABLE!
        g.save();
        g.beginPath();
        g.arc(scopeCX, scopeCY, scopeR, 0, Math.PI * 2);
        g.clip();

        // Tinted optical laboratory chamber backdrop inside scope lens
        const labGrad = g.createRadialGradient(scopeCX, scopeCY, 20, scopeCX, scopeCY, scopeR);
        labGrad.addColorStop(0, inZone || won ? '#103B38' : '#122940');
        labGrad.addColorStop(0.75, '#0B1A2E');
        labGrad.addColorStop(1, '#060E1A');
        g.fillStyle = labGrad;
        g.fillRect(scopeCX - scopeR, scopeCY - scopeR, scopeR * 2, scopeR * 2);

        // Perspective lab measurement grid & glowing circular calibration turntable floor!
        CINE.drawPerspectiveFloor(g, {
          x0: scopeCX - scopeR - 30,
          x1: scopeCX + scopeR + 30,
          topY: scopeCY + scopeR * 0.28,
          botY: scopeCY + scopeR + 10,
          topInset: 40,
          cols: 6,
          rows: 4,
          topColor: '#1E3A5F',
          botColor: '#0F172A',
          seamColor: 'rgba(56, 189, 248, 0.26)',
        });
        // Illuminated calibration turntable ring under Alfonso
        g.fillStyle = 'rgba(29, 233, 233, 0.16)';
        g.strokeStyle = inZone || won ? ctx.palette.mint : '#38BDF8';
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(scopeCX, scopeCY + scopeR * 0.56, scopeR * 0.56, scopeR * 0.16, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Oscillating shrink-ray energy rings radiating straight down the scope barrel toward Alfonso!
        for (let r = 0; r < 3; r++) {
          const u = ((t * 1.9 + r / 3) % 1);
          const ringR = scopeR * (1.05 - u * 0.72);
          g.strokeStyle = inZone || won ? `rgba(46, 232, 158, ${(1 - u) * 0.55})` : `rgba(29, 233, 233, ${(1 - u) * 0.45})`;
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(scopeCX, scopeCY, ringR, 0, Math.PI * 2);
          g.stroke();
        }

        // Dynamic Scaling Alfonso inside Optical Scope (scales cleanly from ant to lens-filling giant!)
        const minSize = 32;
        const maxSize = scopeR * 1.62;
        const idealSize = minSize + 0.5 * (maxSize - minSize);
        const alSize = Math.max(minSize, Math.min(maxSize, minSize + dial * (maxSize - minSize)));
        const idealR = idealSize * 0.46;

        CINE.drawGroundedShadow(g, scopeCX, scopeCY + scopeR * 0.54, Math.min(scopeR * 0.48, alSize * 0.34), 10, 0.44);
        ctx.drawPuppet(g, 'alpaca', won ? 'happy' : done ? 'shocked' : 'panic', scopeCX, scopeCY + 6, alSize, {
          armWave: t * 14,
          sticker: false,
          speech: won ? 'FITS GREAT!!' : resultKind === 'ant' ? 'squeak...' : resultKind === 'giant' ? 'ROAAAR!!' : undefined,
        });

        // Etched Optical Glass Calibration Reticle: Dashed 100% Target Ring + Hairlines!
        g.strokeStyle = inZone || won ? ctx.palette.mint : 'rgba(253, 224, 71, 0.92)';
        g.lineWidth = inZone || won ? 5 : 3.5;
        g.setLineDash([10, 7]);
        g.lineDashOffset = -t * 28;
        g.beginPath();
        g.arc(scopeCX, scopeCY, idealR, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);

        // Etched compass crosshairs with millimeter calibration ticks
        g.strokeStyle = 'rgba(255, 255, 255, 0.34)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(scopeCX - scopeR, scopeCY); g.lineTo(scopeCX - idealR - 8, scopeCY);
        g.moveTo(scopeCX + idealR + 8, scopeCY); g.lineTo(scopeCX + scopeR, scopeCY);
        g.moveTo(scopeCX, scopeCY - scopeR); g.lineTo(scopeCX, scopeCY - idealR - 8);
        g.moveTo(scopeCX, scopeCY + idealR + 8); g.lineTo(scopeCX, scopeCY + scopeR);
        g.stroke();
        ctx.scenes.drawCelText(g, '100%', scopeCX, scopeCY - idealR - 14, 13, inZone || won ? '#6EE7B7' : '#FDE047', 'center');

        // Convex lens specular glass glare & rim vignette
        g.fillStyle = 'rgba(255, 255, 255, 0.14)';
        g.beginPath();
        g.ellipse(scopeCX - scopeR * 0.42, scopeCY - scopeR * 0.46, scopeR * 0.28, scopeR * 0.12, -0.65, 0, Math.PI * 2);
        g.fill();
        const lensVig = g.createRadialGradient(scopeCX, scopeCY, scopeR * 0.66, scopeCX, scopeCY, scopeR);
        lensVig.addColorStop(0, 'rgba(0,0,0,0)');
        lensVig.addColorStop(1, 'rgba(4, 8, 18, 0.65)');
        g.fillStyle = lensVig;
        g.fillRect(scopeCX - scopeR, scopeCY - scopeR, scopeR * 2, scopeR * 2);
        g.restore();

        // 3. HEAVY RIVETED BRASS SCOPE BEZEL RING + TOP TELEMETRY READOUT + SQUEAKS OCULAR CAM!
        g.save();
        g.strokeStyle = INK;
        g.lineWidth = 18;
        g.beginPath();
        g.arc(scopeCX, scopeCY, scopeR + 4, 0, Math.PI * 2);
        g.stroke();
        const brassGrad = g.createLinearGradient(scopeCX - scopeR, scopeCY - scopeR, scopeCX + scopeR, scopeCY + scopeR);
        brassGrad.addColorStop(0, '#FDE047');
        brassGrad.addColorStop(0.5, '#D97706');
        brassGrad.addColorStop(1, '#78350F');
        g.strokeStyle = brassGrad;
        g.lineWidth = 11;
        g.stroke();
        // 12 machined brass bezel screws around the circular optical barrel!
        for (let sc = 0; sc < 12; sc++) {
          const sa = (sc * Math.PI) / 6;
          const sx = scopeCX + Math.cos(sa) * (scopeR + 4);
          const sy = scopeCY + Math.sin(sa) * (scopeR + 4);
          g.fillStyle = '#FEF08A';
          g.strokeStyle = INK;
          g.lineWidth = 1.5;
          g.beginPath();
          g.arc(sx, sy, 3.2, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }

        // Top Brass Turret Readout Display (replaces top floating comic pill!)
        const rdW = Math.min(204, w * 0.56);
        const rdH = 38;
        const rdX = scopeCX - rdW * 0.5;
        const rdY = 12;
        g.fillStyle = '#0B1120';
        g.strokeStyle = inZone || won ? ctx.palette.mint : done ? ctx.palette.magenta : '#FACC15';
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(rdX, rdY, rdW, rdH, 10);
        g.fill();
        g.stroke();
        const rdTxt = won ? '★ 100% LOCK ★' : done ? (resultKind === 'ant' ? 'TINY!! 🐜' : 'GIANT!! 🦖') : inZone ? `⚡ ${pctSize}% FIRE! ⚡` : `SCALE: ${pctSize}%`;
        ctx.scenes.drawCelText(g, rdTxt, scopeCX, rdY + rdH * 0.5 + 1, 14, inZone || won ? '#6EE7B7' : done ? '#FB7185' : '#FDE047', 'center');

        // Upper-left secondary brass ocular pip showing Dr. Squeaks operating the Shrink-O-Matic!
        const ocX = 48;
        const ocY = 82;
        const ocR = 32;
        g.save();
        g.beginPath();
        g.arc(ocX, ocY, ocR, 0, Math.PI * 2);
        g.fillStyle = '#111827';
        g.fill();
        g.clip();
        ctx.drawPuppet(g, 'mouse', won ? 'hyped' : done ? 'shocked' : 'smug', ocX, ocY + 8, 58, {
          armWave: t * 12,
          sticker: false,
        });
        g.restore();
        g.strokeStyle = '#D97706';
        g.lineWidth = 4;
        g.beginPath();
        g.arc(ocX, ocY, ocR, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = INK;
        g.lineWidth = 2;
        g.stroke();

        // Decorative brass focus knob on upper-right
        CINE.drawRotaryKnob(g, w - 42, 82, 22, phase * 0.6, { bodyColor: '#78350F', capColor: '#FDE047', accentColor: '#EF4444' });
        g.restore();

        // 4. LOWER BRASS VERNIER CALIBRATION SLIDE-RULE CONSOLE (GREEN 100% ZONE + SWEEPING NEEDLE!)
        const bw = Math.min(340, w - 36);
        const bx = (w - bw) * 0.5;
        const by = h - 68;
        g.save();
        // Bolted lower brass instrument housing
        g.fillStyle = '#1E1B2E';
        g.strokeStyle = '#D97706';
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(bx - 8, by - 12, bw + 16, 60, 14);
        g.fill();
        g.stroke();

        // Recessed scale track
        g.fillStyle = '#090D16';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(bx, by, bw, 32, 10);
        g.fill();
        g.stroke();

        // Green 100% sweet spot
        const zx = bx + (0.5 - p.zoneHalfWidth) * bw;
        const zw = p.zoneHalfWidth * 2 * bw;
        g.fillStyle = inZone || won ? '#34D399' : '#10B981';
        g.fillRect(zx, by + 4, zw, 24);

        // Vernier tick marks + center 100% hairline
        g.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        g.lineWidth = 1.5;
        for (let tk = 1; tk < 10; tk++) {
          const tx = bx + (tk / 10) * bw;
          g.beginPath();
          g.moveTo(tx, by + 20);
          g.lineTo(tx, by + 30);
          g.stroke();
        }
        g.fillStyle = '#FFFFFF';
        g.fillRect(bx + bw * 0.5 - 1.5, by + 2, 3, 28);

        // Chunky backlit sweeping brass needle
        const nx = bx + dial * bw;
        g.fillStyle = inZone ? '#FFFFFF' : ctx.palette.yellow;
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(nx - 7, by - 6, 14, 44, 6);
        g.fill();
        g.stroke();

        // Mini scale labels etched onto brass console
        ctx.scenes.drawCelText(g, '10%', bx + 20, by + 40, 9.5, '#94A3B8', 'center');
        ctx.scenes.drawCelText(g, '100%', bx + bw * 0.5, by + 40, 10.5, '#6EE7B7', 'center');
        ctx.scenes.drawCelText(g, '200%', bx + bw - 22, by + 40, 9.5, '#94A3B8', 'center');
        g.restore();

        if (done && !won) {
          CINE.drawDangerVignette(g, w, h, 0.65, '255, 46, 136');
        }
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
