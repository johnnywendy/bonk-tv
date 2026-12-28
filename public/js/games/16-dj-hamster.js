import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 16: TURNTABLE SPIN! ("SCRATCH IT!")
 * PERSPECTIVE: FIRST-PERSON POV (Tilted Foreshortened DJ Turntable Deck Over Neon Club Floor!)
 * Stand right behind a foreshortened brushed-metal Technics turntable deck overlooking a
 * glowing midnight dancefloor with twin bouncing LED speaker equalizer stacks, analog backlit
 * HYPE VU meter, glowing-hot tonearm cartridge on overheat, and DJ Nibbles hyping the crowd!
 */
const scalingSpec = {
  id: 'dj-hamster',
  control: 'spin',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      needed: Math.round(DS.lerpLvl(l, 70, 128)),
      maxGainPerSec: DS.lerpLvl(l, 52, 74),
      decayPerSec: l >= 4 ? DS.lerpLvl(l, 0, 20) : 0,
      dirFlipInterval: l >= 5 ? DS.lerpLvl(l, 2.3, 0.95) : 99,
      wrongDirPenalty: l >= 5 ? DS.lerpLvl(l, 20, 44) : 0,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.needed / Math.max(10, p.maxGainPerSec - p.decayPerSec * 0.1);
  },
};

export const djHamster = {
  id: 'dj-hamster',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    let vinylAngle = 0;
    let hype = 0;
    let reqDir = 1;
    let flipTimer = p.dirFlipInterval;
    let flipGrace = 0;
    let flipWarned = false;
    let needleHeat = 0;
    let spinBudget = p.maxGainPerSec * 0.16;
    let lastAngle = null;
    let lastScratchSfx = 0;
    let lastWrongSfx = 0;
    let done = false;
    let skipped = false;
    const deckSpring = ctx.spring(1, 320, 12);

    function applySpin(signedRad, w, h) {
      if (done) return;
      const mag = Math.min(0.55, Math.abs(signedRad));
      if (mag < 0.025) return;
      const dir = signedRad >= 0 ? 1 : -1;
      vinylAngle += signedRad;

      if (ctx.difficulty >= 5 && dir !== reqDir) {
        if (flipGrace > 0) return;
        needleHeat = Math.min(100, needleHeat + mag * p.wrongDirPenalty * 1.35);
        hype = Math.max(0, hype - mag * 15);
        if (simTime - lastWrongSfx > 0.22) {
          lastWrongSfx = simTime;
          ctx.sound.bonk();
          ctx.juice.popWord('WRONG WAY!!', w * 0.5, h * 0.46, ctx.palette.magenta, 24);
        }
        if (needleHeat >= 100) {
          done = true;
          skipped = true;
          ctx.sound.fail();
          ctx.juice.mangaFlash(2, ctx.palette.magenta);
          ctx.juice.popWord('NEEDLE SKIP!!', w * 0.5, h * 0.5, ctx.palette.magenta, 38);
          ctx.complete(false, 0);
        }
        return;
      }

      const rawGain = mag * 14.5;
      const allowed = Math.min(rawGain, spinBudget);
      if (allowed <= 0.01) return;
      spinBudget -= allowed;
      needleHeat = Math.max(0, needleHeat - allowed * 0.35);

      hype = Math.min(p.needed, hype + allowed);
      ctx.progress((hype / p.needed) * 100);
      deckSpring.impulse(2.0);

      if (simTime - lastScratchSfx > 0.105) {
        lastScratchSfx = simTime;
        ctx.sound.scratch();
        ctx.juice.burst(w * 0.5, h * 0.62, {
          count: 5,
          shape: 'note',
          colors: [ctx.palette.cyan, ctx.palette.magenta, ctx.palette.yellow],
          speed: 220,
          size: 11,
        });
      }

      if (hype >= p.needed) {
        done = true;
        ctx.sound.airhorn();
        ctx.juice.mangaFlash(3, ctx.palette.cyan);
        ctx.juice.popWord('FULL HOUSE!!', w * 0.5, h * 0.48, ctx.palette.yellow, 40);
        ctx.complete(true, 135);
      }
    }

    let simTime = 0;

    return {
      _debugState: () => ({ hype, needed: p.needed, reqDir, needleHeat, flipTimer, flipGrace, done, skipped }),
      onPointerDown(x, y) {
        const cx = ctx.w * 0.5 - 14;
        const cy = ctx.h * 0.65;
        lastAngle = Math.atan2(y - cy, x - cx);
      },
      onPointerMove(x, y, dx, dy, down) {
        if (!down || done) return;
        const cx = ctx.w * 0.5 - 14;
        const cy = ctx.h * 0.65;
        const rDist = Math.hypot(x - cx, y - cy);
        if (rDist < 22) return;
        const a = Math.atan2(y - cy, x - cx);
        if (lastAngle !== null) {
          let da = a - lastAngle;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          const cross = (x - cx) * dy - (y - cy) * dx;
          if (Math.abs(da) < 0.025 && Math.abs(cross) < 6) {
            lastAngle = a;
            return;
          }
          const linSigned = cross !== 0 ? Math.sign(cross) * Math.hypot(dx, dy) * 0.0075 : 0;
          const signed = Math.abs(da) >= Math.abs(linSigned) ? da : linSigned;
          applySpin(signed, ctx.w, ctx.h);
        }
        lastAngle = a;
      },
      onPointerUp() { lastAngle = null; },
      onKeyDown(code) {
        if (code === 'ArrowRight' || code === 'KeyD') applySpin(0.38, ctx.w, ctx.h);
        else if (code === 'ArrowLeft' || code === 'KeyA') applySpin(-0.38, ctx.w, ctx.h);
        else if (code === 'Space' || code === 'Enter') applySpin(0.36, ctx.w, ctx.h);
      },
      update(dt) {
        simTime += dt;
        deckSpring.step(dt);
        if (done) return;
        vinylAngle += dt * 1.2 * reqDir;
        spinBudget = Math.min(p.maxGainPerSec * 0.22, spinBudget + p.maxGainPerSec * dt);
        if (p.decayPerSec > 0 && hype > 0) {
          hype = Math.max(0, hype - p.decayPerSec * dt);
          ctx.progress((hype / p.needed) * 100);
        }
        if (needleHeat > 0) needleHeat = Math.max(0, needleHeat - 22 * dt);
        if (flipGrace > 0) flipGrace = Math.max(0, flipGrace - dt);

        if (ctx.difficulty >= 5) {
          flipTimer -= dt;
          if (!flipWarned && flipTimer <= 0.45 && flipTimer > 0) {
            flipWarned = true;
            ctx.sound.tick(false);
          }
          if (flipTimer <= 0) {
            reqDir = -reqDir;
            flipTimer = p.dirFlipInterval;
            flipGrace = 0.32;
            flipWarned = false;
            ctx.sound.tick(true);
            ctx.juice.popWord(reqDir > 0 ? '↻ CLOCKWISE!' : '↺ REVERSE!!', ctx.w * 0.5, ctx.h * 0.42, reqDir > 0 ? ctx.palette.cyan : ctx.palette.magenta, 28);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const hypeFrac = Math.max(0, Math.min(1, hype / p.needed));
        const pct = Math.round(hypeFrac * 100);
        const warningFlip = ctx.difficulty >= 5 && !done && flipTimer <= 0.45 && flipTimer > 0;
        const boothTopY = Math.round(h * 0.39);

        // 1. RECEDING NEON NIGHTCLUB DANCEFLOOR, OVERHEAD TRUSS & TOWERING LED VU SPEAKER STACKS!
        g.save();
        const clubGrad = g.createLinearGradient(0, 0, 0, boothTopY);
        clubGrad.addColorStop(0, '#090617');
        clubGrad.addColorStop(1, '#261047');
        g.fillStyle = clubGrad;
        g.fillRect(0, 0, w, boothTopY + 14);

        // Overhead steel club lighting truss + sweeping volumetric disco spotlight cones!
        g.fillStyle = '#1E293B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.fillRect(0, 8, w, 12);
        g.strokeRect(0, 8, w, 12);
        for (let b = 0; b < 3; b++) {
          const lx = w * (0.2 + b * 0.3);
          const ang = Math.sin(t * (2.4 + hypeFrac * 3) + b * 2) * 0.42;
          g.save();
          g.translate(lx, 20);
          g.rotate(ang);
          const cone = g.createLinearGradient(0, 0, 0, boothTopY);
          cone.addColorStop(0, b === 1 ? 'rgba(255, 224, 51, 0.28)' : b === 0 ? 'rgba(29, 233, 233, 0.26)' : 'rgba(255, 46, 136, 0.26)');
          cone.addColorStop(1, 'rgba(255, 255, 255, 0)');
          g.fillStyle = cone;
          g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.lineTo(54, boothTopY); g.lineTo(-54, boothTopY); g.closePath(); g.fill();
          g.fillStyle = '#0F172A';
          g.beginPath(); g.roundRect(-10, -4, 20, 12, 4); g.fill(); g.stroke();
          g.restore();
        }

        // Twin Flanking Towering Club Speaker & Bouncing LED Equalizer Stacks (Diegetic Hype Meters!)
        for (const side of [-1, 1]) {
          const stackW = Math.min(78, w * 0.21);
          const sx = side < 0 ? 12 : w - stackW - 12;
          const sy = 36;
          const sh = boothTopY - 34;
          g.fillStyle = '#141126';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath(); g.roundRect(sx, sy, stackW, sh, 10); g.fill(); g.stroke();
          // Pulsing subwoofer cone at top of speaker stack
          const subR = stackW * 0.30 + Math.sin(t * 16) * (2 + hypeFrac * 4);
          g.fillStyle = '#2A1D4B';
          g.beginPath(); g.arc(sx + stackW * 0.5, sy + 32, subR, 0, Math.PI * 2); g.fill(); g.stroke();
          g.fillStyle = '#FACC15';
          g.beginPath(); g.arc(sx + stackW * 0.5, sy + 32, subR * 0.34, 0, Math.PI * 2); g.fill();

          // 8-segment vertical LED hype equalizer bars rising with live hype!
          const segs = 8;
          const eqTop = sy + 64;
          const eqBot = sy + sh - 12;
          const segH = Math.max(6, (eqBot - eqTop) / segs - 3);
          const litSegs = Math.round(hypeFrac * segs);
          for (let k = 0; k < segs; k++) {
            const segY = eqBot - (k + 1) * (segH + 3);
            const lit = k < litSegs || (k === litSegs && Math.sin(t * 20 + k) > 0.25 && hypeFrac > 0.05);
            g.fillStyle = lit
              ? (k >= 6 ? '#FF2E88' : k >= 4 ? '#FFE033' : '#2EE89E')
              : 'rgba(255, 255, 255, 0.09)';
            g.fillRect(sx + 10, segY, stackW - 20, segH);
          }
        }

        // Bobbing Crowd Silhouettes bouncing in the dark club pit behind DJ Nibbles
        g.fillStyle = '#1E113A';
        for (let c = 0; c < 9; c++) {
          const cxC = w * 0.22 + (c / 8) * (w * 0.56);
          const bounce = Math.abs(Math.sin(t * (6 + hypeFrac * 6) + c * 0.9)) * (4 + hypeFrac * 10);
          g.beginPath(); g.arc(cxC, boothTopY - 8 - bounce, 14, 0, Math.PI * 2); g.fill();
        }

        // DJ Nibbles rocking out across the DJ booth rail (sticker: false!)
        const ds = deckSpring.v;
        ctx.drawPuppet(g, 'hamster', skipped ? 'shocked' : done ? 'hyped' : pct > 55 ? 'happy' : 'smug', w * 0.5, boothTopY - 46, Math.min(134, w * 0.31), {
          bob: -Math.abs(Math.sin(t * 12)) * 8,
          armWave: t * 18,
          sticker: false,
        });
        g.restore();

        // 2. FOREGROUND POV: TILTED FORESHORTENED TECHNICS DJ CONSOLE & TURNTABLE DECK!
        g.save();
        // Brushed-metal & plum DJ console chassis filling lower 61% in perspective trapezoid!
        const deckTopInset = 18;
        const deckGrad = g.createLinearGradient(0, boothTopY, 0, h);
        deckGrad.addColorStop(0, '#3B2863');
        deckGrad.addColorStop(0.5, '#251742');
        deckGrad.addColorStop(1, '#150D29');
        g.fillStyle = deckGrad;
        g.strokeStyle = warningFlip && Math.sin(t * 36) > 0 ? ctx.palette.yellow : ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(deckTopInset, boothTopY);
        g.lineTo(w - deckTopInset, boothTopY);
        g.lineTo(w + 6, h + 4);
        g.lineTo(-6, h + 4);
        g.closePath();
        g.fill();
        g.stroke();

        // Top brushed-aluminum console faceplate bevel housing backlit VU meters!
        g.fillStyle = '#1E293B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath(); g.roundRect(22, boothTopY + 10, w - 44, 52, 10); g.fill(); g.stroke();

        // Backlit Analog HYPE VU Meter recessed into left half of console header!
        const showHeat = ctx.difficulty >= 5;
        const vuW = showHeat ? (w - 68) * 0.54 : (w - 60);
        CINE.drawAnalogVUMeter(g, 30, boothTopY + 15, vuW, 42, hypeFrac, {
          label: `HYPE ${pct}%`,
          accent: hypeFrac >= 0.99 ? ctx.palette.mint : ctx.palette.cyan,
        });

        // Analog Needle-Heat Thermal Bar recessed into right half of header at LVL 5+
        if (showHeat) {
          const hx = 38 + vuW;
          const hw = w - 30 - hx;
          const heatFrac = Math.min(1, needleHeat / 100);
          g.fillStyle = '#0F172A';
          g.strokeStyle = needleHeat > 60 ? '#FF2E88' : '#475569';
          g.lineWidth = 2.5;
          g.beginPath(); g.roundRect(hx, boothTopY + 15, hw, 42, 7); g.fill(); g.stroke();
          g.fillStyle = heatFrac > 0.65 ? '#FF2E88' : heatFrac > 0.35 ? '#F97316' : '#FACC15';
          g.beginPath(); g.roundRect(hx + 6, boothTopY + 34, Math.max(0, (hw - 12) * heatFrac), 16, 4); g.fill();
          ctx.scenes.drawCelText(g, `🔥 ${Math.round(needleHeat)}%`, hx + hw * 0.5, boothTopY + 25, 10.5, '#FEF08A');
        }

        // 3. GIANT FOREGROUND SPINNING 12" VINYL PLATTER (Centered at exact touch center w*0.5-14, h*0.65!)
        const platterX = w * 0.5 - 14;
        const platterY = h * 0.68;
        const vr = Math.min(w * 0.35, h * 0.21, 134);
        const tiltY = 0.88; // Crisp 3/4 foreshortening!

        g.save();
        g.translate(platterX, platterY);
        g.scale(1 + (ds - 1) * 0.05, (1 - (ds - 1) * 0.04) * tiltY);

        // Recessed brushed-aluminum Technics platter lip + illuminated strobe dots!
        g.fillStyle = '#0F172A';
        g.beginPath(); g.arc(0, 8, vr + 10, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#94A3B8';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath(); g.arc(0, 0, vr + 9, 0, Math.PI * 2); g.fill(); g.stroke();
        // Illuminated Technics rim strobe dots spinning with vinyl
        g.fillStyle = reqDir < 0 ? '#FF2E88' : '#22D3EE';
        for (let d = 0; d < 24; d++) {
          const da = vinylAngle + (d / 24) * Math.PI * 2;
          g.beginPath(); g.arc(Math.cos(da) * (vr + 4), Math.sin(da) * (vr + 4), 2.3, 0, Math.PI * 2); g.fill();
        }

        // Glossy 12" Black Vinyl Record + Concentric Grooves + Rotating Center Label!
        g.save();
        g.rotate(vinylAngle);
        g.fillStyle = '#110E1C';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath(); g.arc(0, 0, vr, 0, Math.PI * 2); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        g.lineWidth = 1.8;
        for (let r = vr * 0.44; r < vr * 0.94; r += 8) {
          g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
        }
        // Center neon vinyl record label + bold scratch marker wedge!
        g.fillStyle = reqDir < 0 ? ctx.palette.magenta : ctx.palette.cyan;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath(); g.arc(0, 0, vr * 0.36, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = ctx.palette.yellow;
        g.beginPath(); g.moveTo(0, -vr * 0.28); g.lineTo(vr * 0.25, 0); g.lineTo(0, vr * 0.28); g.closePath(); g.fill();
        g.fillStyle = '#E2E8F0';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.5;
        g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.fill(); g.stroke();
        g.restore();

        // Stationary Specular Vinyl Light-Wedge Reflections!
        g.fillStyle = 'rgba(255, 255, 255, 0.09)';
        g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, vr - 2, -0.75, -0.35); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, vr - 2, Math.PI - 0.75, Math.PI - 0.35); g.closePath(); g.fill();

        // Neon Curved ↻ CW / ↺ REV Diegetic Spin Arrows right on the vinyl surface!
        if (!done) {
          const arrowDir = warningFlip ? -reqDir : reqDir;
          const arrowCol = warningFlip
            ? (Math.sin(t * 32) > 0 ? ctx.palette.yellow : ctx.palette.tangerine)
            : flipGrace > 0
            ? ctx.palette.mint
            : arrowDir > 0
            ? ctx.palette.cyan
            : ctx.palette.magenta;
          const arcR = vr * 0.70;
          g.save();
          g.rotate(t * 1.45 * arrowDir);
          for (let k = 0; k < 2; k++) {
            const baseA = k * Math.PI - Math.PI * 0.4;
            const span = 0.95;
            const startA = arrowDir > 0 ? baseA : baseA + span;
            const endA = arrowDir > 0 ? baseA + span : baseA;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 10;
            g.lineCap = 'round';
            g.beginPath(); g.arc(0, 0, arcR, startA, endA, arrowDir < 0); g.stroke();
            g.strokeStyle = arrowCol;
            g.lineWidth = 5;
            g.stroke();

            const tipX = Math.cos(endA) * arcR;
            const tipY = Math.sin(endA) * arcR;
            const tang = endA + (arrowDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
            g.fillStyle = arrowCol;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.5;
            g.beginPath();
            g.moveTo(tipX + Math.cos(tang) * 10, tipY + Math.sin(tang) * 10);
            g.lineTo(tipX + Math.cos(tang + 2.35) * 10, tipY + Math.sin(tang + 2.35) * 10);
            g.lineTo(tipX + Math.cos(tang - 2.35) * 10, tipY + Math.sin(tang - 2.35) * 10);
            g.closePath();
            g.fill(); g.stroke();
          }
          g.restore();
        }

        // Circular Glowing Rim Hype Progress Arc!
        g.strokeStyle = hype >= p.needed ? ctx.palette.mint : warningFlip ? ctx.palette.tangerine : ctx.palette.yellow;
        g.lineWidth = 7.5;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(0, 0, vr + 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hypeFrac);
        g.stroke();
        g.restore();

        // 4. SCULPTED S-CURVE CHROME TONEARM (Glows Orange-Hot on Overheat!) & PITCH FADER!
        const armBaseX = w - 42;
        const armBaseY = boothTopY + 94;
        const tipX = platterX + vr * 0.52;
        const tipY = platterY + vr * 0.34;
        g.save();
        // Gimbal pivot base
        g.fillStyle = '#334155';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath(); g.arc(armBaseX, armBaseY, 20, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#94A3B8';
        g.beginPath(); g.arc(armBaseX, armBaseY, 10, 0, Math.PI * 2); g.fill(); g.stroke();
        // Curved chrome S-tonearm tube
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 12;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(armBaseX, armBaseY);
        g.bezierCurveTo(armBaseX - 6, armBaseY + 62, tipX + 44, tipY + 12, tipX, tipY);
        g.stroke();
        g.strokeStyle = needleHeat > 55 ? '#FB923C' : '#E2E8F0';
        g.lineWidth = 6;
        g.stroke();
        // Headshell cartridge glowing hot when needleHeat rises!
        g.fillStyle = needleHeat > 45 ? '#EF4444' : '#FF2E88';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.save();
        g.translate(tipX, tipY);
        g.rotate(0.55);
        g.beginPath(); g.roundRect(-14, -7, 22, 14, 4); g.fill(); g.stroke();
        g.restore();

        // Tactile Pitch Fader Slider & Illuminated START/STOP Pad along right console rail!
        const fadX = w - 28;
        const fadTop = h - 140;
        const fadH = 88;
        g.fillStyle = '#0F172A';
        g.fillRect(fadX - 4, fadTop, 8, fadH);
        const knobY = fadTop + fadH * (1 - hypeFrac);
        g.fillStyle = '#E2E8F0';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath(); g.roundRect(fadX - 13, knobY - 7, 26, 14, 4); g.fill(); g.stroke();

        // Classic illuminated turquoise Technics START/STOP square button bottom-left!
        g.fillStyle = done ? '#2EE89E' : '#22D3EE';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath(); g.roundRect(16, h - 52, 46, 34, 6); g.fill(); g.stroke();
        ctx.scenes.drawCelText(g, reqDir > 0 ? '↻' : '↺', 39, h - 34, 18, ctx.palette.ink);
        g.restore();
        g.restore(); // Close Section 2 DJ Console save!

        if (needleHeat > 50 || skipped) {
          CINE.drawDangerVignette(g, w, h, skipped ? 0.8 : (needleHeat / 100) * 0.55);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(hype >= p.needed, 0);
        }
      },
      destroy() {},
    };
  },
};
