import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 38: TIGHTROPE GOAT! ("BALANCE WIRE!")
 * PERSPECTIVE: THIRD-PERSON / VANISHING-POINT CHASE (Vertigo Circus High-Wire!)
 * Camera tracks directly behind Rocco riding FORWARD down a taut steel high-wire
 * converging toward a spotlighted circus finish perch far ahead. Crosswind gusts
 * physically bow his flaming balance pole left/right so L/R counter-steering is instinctual!
 */
const scalingSpec = {
  id: 'unicycle-wire',
  control: 'wire-balance',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      swayForce: DS.lerpLvl(l, 1.0, 2.35),
      gravity: DS.lerpLvl(l, 2.4, 4.4),
      counterForce: DS.lerpLvl(l, 5.4, 7.2),
      maxTilt: DS.lerpLvl(l, 1.05, 0.76),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return Math.max(2.1, DS.computeDurationSec(6000, lvl) - 0.35);
  },
};

export const unicycleWire = {
  id: 'unicycle-wire',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const biasDir = rng() > 0.5 ? 1 : -1;
    let tilt = biasDir * DS.lerpLvl(ctx.difficulty, 0.18, 0.34);
    let tiltVel = biasDir * DS.lerpLvl(ctx.difficulty, 0.15, 0.42);
    let holdDir = 0; // -1 left, +1 right
    let lastSway = biasDir * 0.55;
    let progressX = 0; // 0..1 forward down the wire
    let survived = 0;
    const goalSec = Math.max(2.1, (ctx.durationSec || 5.6) - 0.35);
    let done = false;
    let won = false;
    let fell = false;
    let fallY = 0;
    let fallVy = 0;
    let zenTime = 0;
    const keys = { l: false, r: false };

    function applyTapImpulse(dir) {
      if (done) return;
      tiltVel += dir * p.counterForce * 0.22;
      ctx.sound.pop(dir < 0 ? 0.96 : 1.14);
    }

    return {
      _debugState: () => ({ tilt, tiltVel, maxTilt: p.maxTilt, survived, goalSec, zenTime, done, won }),
      onPointerDown(x) {
        const dir = x < ctx.w * 0.5 ? -1 : 1;
        holdDir = dir;
        applyTapImpulse(dir);
      },
      onPointerMove(x, _y, _dx, _dy, down) {
        if (down) holdDir = x < ctx.w * 0.5 ? -1 : 1;
      },
      onPointerUp() { holdDir = 0; },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') {
          if (!keys.l) applyTapImpulse(-1);
          keys.l = true;
        }
        if (code === 'ArrowRight' || code === 'KeyD') {
          if (!keys.r) applyTapImpulse(1);
          keys.r = true;
        }
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = false;
      },
      update(dt, t) {
        if (fell) {
          fallVy += 920 * dt;
          fallY += fallVy * dt;
          tilt += (tilt >= 0 ? 1 : -1) * 7.5 * dt;
          return;
        }
        if (done) return;
        const input = keys.l ? -1 : keys.r ? 1 : holdDir;
        const sway = biasDir * 0.55 + Math.sin(t * (2.6 + ctx.difficulty * 0.28) + ctx.seed) * p.swayForce;
        lastSway = sway;
        tiltVel += (Math.sin(tilt) * p.gravity + sway + input * p.counterForce) * dt;
        tiltVel *= Math.exp(-2.1 * dt);
        tilt += tiltVel * dt;

        if (Math.abs(tilt) <= p.maxTilt * 0.35) {
          zenTime += dt;
        }

        survived += dt;
        progressX = Math.min(1, survived / goalSec);
        ctx.progress(Math.min(98, progressX * 100));

        if (Math.abs(tilt) > p.maxTilt) {
          done = true;
          fell = true;
          fallVy = -180;
          ctx.sound.slideWhistle(false);
          ctx.sound.bonk();
          ctx.juice.hitstop(0.055);
          ctx.juice.mangaFlash(2, ctx.palette.magenta);
          ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.65, { count: 18, shape: 'star', colors: [ctx.palette.magenta, ctx.palette.yellow], speed: 260, size: 11 });
          ctx.juice.popWord('WHOAAA!! 🐐', ctx.w * 0.5, ctx.h * 0.5, ctx.palette.magenta, 36);
          ctx.complete(false, 0);
          return;
        }
        if (survived >= goalSec) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.sound.crowdCheer();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.32, { count: 26, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.mint, ctx.palette.cyan], speed: 320, size: 13 });
          ctx.juice.popWord(zenTime > goalSec * 0.5 ? 'FLAWLESS!! 🌟' : 'HIGH-WIRE HERO!!', ctx.w * 0.5, ctx.h * 0.42, ctx.palette.yellow, 34);
          ctx.complete(true, zenTime > goalSec * 0.5 ? 165 : 145);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const vpX = w * 0.5;
        const vpY = h * 0.25;
        const dangerFrac = Math.min(1, Math.abs(tilt) / Math.max(0.1, p.maxTilt));
        const inZen = !done && dangerFrac <= 0.35;
        const activeDir = keys.l ? -1 : keys.r ? 1 : holdDir;

        // Slight vertigo Dutch-angle camera roll tied gently to Rocco's lean!
        g.save();
        g.translate(w * 0.5, h * 0.5);
        g.rotate(fell ? 0 : tilt * 0.08);
        g.translate(-w * 0.5, -h * 0.5);

        // 1. Deep Big-Top Circus Dome & Vertigo Arena Abyss Below!
        const bgGrad = g.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, '#1B0E33');
        bgGrad.addColorStop(0.32, '#351654');
        bgGrad.addColorStop(0.65, '#1D1438');
        bgGrad.addColorStop(1, '#0F0A1F');
        g.fillStyle = bgGrad;
        g.fillRect(-40, -40, w + 80, h + 80);

        // Converging red-and-gold circus big-top tent ceiling ribs radiating from (vpX, vpY)!
        g.save();
        const tentRibs = 12;
        for (let i = 0; i < tentRibs; i++) {
          const a0 = -Math.PI + (i / tentRibs) * Math.PI;
          const a1 = -Math.PI + ((i + 1) / tentRibs) * Math.PI;
          g.fillStyle = i % 2 === 0 ? 'rgba(190, 18, 60, 0.44)' : 'rgba(255, 224, 51, 0.16)';
          g.beginPath();
          g.moveTo(vpX, vpY - 12);
          g.lineTo(vpX + Math.cos(a0) * Math.max(w, h), vpY - 12 + Math.sin(a0) * Math.max(w, h));
          g.lineTo(vpX + Math.cos(a1) * Math.max(w, h), vpY - 12 + Math.sin(a1) * Math.max(w, h));
          g.closePath();
          g.fill();
        }
        // Scalloped red-and-gold tent valance & hanging pennant garlands bridging the horizon seam!
        const valY = vpY - 10;
        const scallops = 9;
        const scW = (w + 80) / scallops;
        for (let s = 0; s < scallops; s++) {
          const sx = -40 + s * scW;
          g.fillStyle = s % 2 === 0 ? '#9F1239' : '#B45309';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(sx, valY - 6);
          g.lineTo(sx + scW, valY - 6);
          g.quadraticCurveTo(sx + scW * 0.5, valY + 18, sx, valY - 6);
          g.fill();
          g.stroke();
        }
        // Twin swooping bunting strings with colorful circus pennants framing top corners!
        for (const side of [-1, 1]) {
          g.strokeStyle = 'rgba(255, 246, 229, 0.45)';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(side < 0 ? -10 : w + 10, valY + 14);
          g.quadraticCurveTo(vpX + side * w * 0.28, valY + 46, vpX + side * 48, valY + 8);
          g.stroke();
          for (let pIdx = 0; pIdx < 4; pIdx++) {
            const u = (pIdx + 0.5) / 4;
            const px = (side < 0 ? -10 : w + 10) * (1 - u) + (vpX + side * 48) * u;
            const py = valY + 12 + Math.sin(u * Math.PI) * 20;
            g.fillStyle = pIdx % 2 === 0 ? ctx.palette.yellow : ctx.palette.cyan;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(px - 7, py);
            g.lineTo(px + 7, py);
            g.lineTo(px, py + 13);
            g.closePath();
            g.fill();
            g.stroke();
          }
        }
        g.restore();

        // Distant Vertigo Circus Arena Floor, Safety Net & Sawdust Ring FAR below the wire!
        const ringY = h * 0.58 + progressX * 26;
        g.save();
        // Tiered dark bleachers curves
        g.strokeStyle = 'rgba(255, 246, 229, 0.09)';
        g.lineWidth = 10;
        for (let tier = 0; tier < 4; tier++) {
          g.beginPath();
          g.ellipse(vpX, ringY + 28, w * (0.52 + tier * 0.15), 76 + tier * 26, 0, 0, Math.PI * 2);
          g.stroke();
        }
        // Subtle radial guy-wires anchoring the high-wire down to the arena stands
        g.strokeStyle = 'rgba(255, 246, 229, 0.11)';
        g.lineWidth = 2;
        for (const side of [-1, 1]) {
          for (let gIdx = 0; gIdx < 3; gIdx++) {
            g.beginPath();
            g.moveTo(vpX, vpY + 16 + gIdx * 90);
            g.lineTo(side < 0 ? -30 : w + 30, ringY + 10 + gIdx * 65);
            g.stroke();
          }
        }
        // Tiny glowing crowd light dots in bleachers
        for (let c = 0; c < 22; c++) {
          const ca = (c / 22) * Math.PI * 2 + 0.2;
          const cx = vpX + Math.cos(ca) * w * 0.55;
          const cy = ringY + 28 + Math.sin(ca) * 90;
          g.fillStyle = c % 3 === 0 ? 'rgba(255, 224, 51, 0.5)' : c % 3 === 1 ? 'rgba(29, 233, 233, 0.4)' : 'rgba(255, 46, 136, 0.4)';
          g.beginPath();
          g.arc(cx, cy, 3, 0, Math.PI * 2);
          g.fill();
        }
        // Far-below golden sawdust circus ring (sells massive drop height!)
        g.fillStyle = 'rgba(180, 114, 58, 0.46)';
        g.strokeStyle = 'rgba(255, 46, 136, 0.62)';
        g.lineWidth = 5;
        g.beginPath();
        g.ellipse(vpX, ringY + 26, w * 0.34, 48, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        // Inner golden ring curb + subtle safety net crosshatch
        g.strokeStyle = 'rgba(255, 224, 51, 0.25)';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(vpX, ringY + 26, w * 0.24, 32, 0, 0, Math.PI * 2);
        g.stroke();

        // Sweeping crossing spotlights illuminating the abyss!
        for (const side of [-1, 1]) {
          const sw = Math.sin(t * 2.1 + side) * 0.28;
          g.save();
          g.translate(vpX + side * w * 0.42, 0);
          g.rotate(side * -0.45 + sw);
          const sGrad = g.createLinearGradient(0, 0, 0, h * 0.8);
          sGrad.addColorStop(0, 'rgba(255, 240, 160, 0.24)');
          sGrad.addColorStop(1, 'rgba(255, 240, 160, 0)');
          g.fillStyle = sGrad;
          g.beginPath();
          g.moveTo(-12, 0); g.lineTo(12, 0); g.lineTo(74, h * 0.85); g.lineTo(-74, h * 0.85);
          g.closePath();
          g.fill();
          g.restore();
        }
        g.restore();

        // 2. Distant Spotlighted Finish Platform Tower (physically zooms CLOSER & LARGER down the wire!)
        const perchScale = 0.52 + Math.pow(progressX, 1.3) * 0.84;
        const perchY = vpY + 12 + Math.pow(progressX, 1.45) * 84;
        const perchW = 112 * perchScale;
        const perchH = 28 * perchScale;
        g.save();
        // Overhead golden victory spotlight cone on finish perch
        const pBeam = g.createLinearGradient(vpX, 0, vpX, perchY + 26);
        pBeam.addColorStop(0, 'rgba(46, 232, 158, 0.34)');
        pBeam.addColorStop(1, 'rgba(255, 224, 51, 0.04)');
        g.fillStyle = pBeam;
        g.beginPath();
        g.moveTo(vpX - 24 * perchScale, 0);
        g.lineTo(vpX + 24 * perchScale, 0);
        g.lineTo(vpX + perchW * 0.9, perchY + 16);
        g.lineTo(vpX - perchW * 0.9, perchY + 16);
        g.closePath();
        g.fill();

        // Truss tower pole beneath far perch
        g.fillStyle = '#334155';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.fillRect(vpX - 8 * perchScale, perchY, 16 * perchScale, h - perchY);
        g.strokeRect(vpX - 8 * perchScale, perchY, 16 * perchScale, h - perchY);

        // Red-and-gold circus finish perch deck with checkered front apron
        g.fillStyle = '#FFE033';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(vpX - perchW * 0.5, perchY - perchH * 0.5, perchW, perchH, 8 * perchScale);
        g.fill();
        g.stroke();
        // Checkered finish trim stripes on deck apron
        const sq = perchW / 6;
        for (let k = 0; k < 6; k++) {
          g.fillStyle = k % 2 === 0 ? '#12101A' : '#FFFFFF';
          g.fillRect(vpX - perchW * 0.46 + k * (sq * 0.92), perchY - perchH * 0.12, sq * 0.92, perchH * 0.42);
        }
        // Twin fluttering checkered finish flags on perch corners
        for (const side of [-1, 1]) {
          const fx = vpX + side * (perchW * 0.44);
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(fx, perchY - perchH * 0.4);
          g.lineTo(fx, perchY - perchH * 0.4 - 40 * perchScale);
          g.stroke();
          g.fillStyle = side < 0 ? ctx.palette.mint : ctx.palette.magenta;
          g.beginPath();
          g.moveTo(fx, perchY - perchH * 0.4 - 40 * perchScale);
          g.lineTo(fx + side * 28 * perchScale, perchY - perchH * 0.4 - 31 * perchScale + Math.sin(t * 14 + side) * 3);
          g.lineTo(fx, perchY - perchH * 0.4 - 20 * perchScale);
          g.closePath();
          g.fill();
          g.stroke();
        }
        g.restore();

        // 3. Converging Taut Steel High-Wire Cable (thick at bottom foreground -> vanishing to far perch!)
        g.save();
        g.fillStyle = ctx.palette.ink;
        g.beginPath();
        g.moveTo(vpX - 3, perchY + perchH * 0.35);
        g.lineTo(vpX + 3, perchY + perchH * 0.35);
        g.lineTo(vpX + 11, h + 30);
        g.lineTo(vpX - 11, h + 30);
        g.closePath();
        g.fill();

        g.fillStyle = '#E2E8F0';
        g.beginPath();
        g.moveTo(vpX - 1.5, perchY + perchH * 0.35);
        g.lineTo(vpX + 1.5, perchY + perchH * 0.35);
        g.lineTo(vpX + 6, h + 30);
        g.lineTo(vpX - 6, h + 30);
        g.closePath();
        g.fill();

        // Moving steel cable texture ticks rushing past underneath to sell forward speed!
        for (let k = 0; k < 7; k++) {
          const u = ((k / 7) + progressX * 4.0) % 1;
          const depth = Math.pow(u, 1.8);
          const cy = perchY + perchH * 0.35 + (h - perchY) * depth;
          const halfW = 2 + depth * 6;
          g.strokeStyle = 'rgba(18, 16, 26, 0.5)';
          g.lineWidth = 2.2;
          g.beginPath();
          g.moveTo(vpX - halfW, cy);
          g.lineTo(vpX + halfW, cy);
          g.stroke();
        }
        g.restore();

        // 4. Sweeping Crosswind Gust Ribbons visibly pushing Rocco left or right!
        g.save();
        const windDir = lastSway >= 0 ? 1 : -1;
        const windAlpha = Math.min(0.7, 0.25 + Math.abs(lastSway) * 0.2);
        g.strokeStyle = `rgba(186, 244, 255, ${windAlpha.toFixed(2)})`;
        g.lineWidth = 3.5;
        g.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const speed = 240 + (i % 3) * 90;
          const rawX = ((t * speed * windDir + i * 173) % (w + 180) + (w + 180)) % (w + 180) - 90;
          const sy = h * (0.28 + i * 0.085);
          const len = 54 + (i % 3) * 28;
          g.beginPath();
          g.moveTo(rawX, sy);
          g.quadraticCurveTo(rawX + len * 0.5 * windDir, sy - 7, rawX + len * windDir, sy);
          g.stroke();
        }
        g.restore();

        // 5. FOREGROUND CHASE CAM: Rocco & Unicycle Riding Away Down the Wire!
        const riderX = vpX;
        const riderY = h * 0.80 + fallY;

        // Clean diegetic ±maxTilt horizon arc gauge framing Rocco's shoulders (zero text!)
        g.save();
        g.translate(riderX, riderY - 122);
        const arcR = Math.min(106, w * 0.28);
        const baseA = -Math.PI * 0.5;
        g.strokeStyle = 'rgba(18, 12, 30, 0.65)';
        g.lineWidth = 10;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(0, 0, arcR, baseA - p.maxTilt, baseA + p.maxTilt);
        g.stroke();

        g.strokeStyle = inZen ? '#2EE89E' : 'rgba(46, 232, 158, 0.65)';
        g.lineWidth = 6;
        g.beginPath();
        g.arc(0, 0, arcR, baseA - p.maxTilt * 0.38, baseA + p.maxTilt * 0.38);
        g.stroke();

        g.strokeStyle = '#FF2E88';
        g.lineWidth = 7;
        g.beginPath();
        g.arc(0, 0, arcR, baseA - p.maxTilt, baseA - p.maxTilt * 0.68);
        g.stroke();
        g.beginPath();
        g.arc(0, 0, arcR, baseA + p.maxTilt * 0.68, baseA + p.maxTilt);
        g.stroke();

        const clampedTilt = Math.max(-p.maxTilt, Math.min(p.maxTilt, tilt));
        const px = Math.cos(baseA + clampedTilt) * arcR;
        const py = Math.sin(baseA + clampedTilt) * arcR;
        g.fillStyle = dangerFrac > 0.68 ? ctx.palette.magenta : ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(px, py, 9, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // Rear-view Unicycle + Tilting Rocco + Giant Flaming Balance Pole!
        g.save();
        g.translate(riderX, riderY);
        g.rotate(tilt);

        // Rear-view foreshortened vertical rubber unicycle tire gripping the steel cable!
        const treadShift = (t * 80) % 16;
        g.fillStyle = '#1E1B2E';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(-13, -64, 26, 66, 12);
        g.fill();
        g.stroke();
        // Moving tire treads rushing vertically to sell forward rolling!
        g.strokeStyle = '#64748B';
        g.lineWidth = 3;
        for (let ty = -54 + treadShift; ty < -4; ty += 16) {
          g.beginPath();
          g.moveTo(-9, ty); g.lineTo(9, ty);
          g.stroke();
        }
        // Chrome unicycle fork & spinning left/right pedals!
        const pedOff = Math.sin(t * 14) * 10;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(-22, -32 + pedOff); g.lineTo(22, -32 - pedOff);
        g.stroke();
        g.fillStyle = ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.fillRect(-30, -37 + pedOff, 14, 10); g.strokeRect(-30, -37 + pedOff, 14, 10);
        g.fillRect(16, -37 - pedOff, 14, 10); g.strokeRect(16, -37 - pedOff, 14, 10);

        // Seat post + bright cyan circus fork
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 9;
        g.beginPath(); g.moveTo(0, -64); g.lineTo(0, -96); g.stroke();
        g.strokeStyle = ctx.palette.cyan;
        g.lineWidth = 4.5;
        g.stroke();

        // GIANT WIDE FLAMING BALANCE POLE (bows dramatically under crosswind!)
        const poleHalf = Math.min(158, w * 0.41);
        const poleY = -114;
        const bow = Math.sin(t * 10) * 4 + tilt * 12;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 11;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-poleHalf, poleY + bow);
        g.quadraticCurveTo(0, poleY - 8, poleHalf, poleY - bow);
        g.stroke();
        g.strokeStyle = ctx.palette.cyan;
        g.lineWidth = 4.5;
        g.stroke();

        // Roaring cartoon flames + rising ember sparks at both balance pole tips!
        for (const [tipX, tipY] of [[-poleHalf, poleY + bow], [poleHalf, poleY - bow]]) {
          const flick = 18 + Math.sin(t * 26 + tipX) * 6;
          g.fillStyle = '#FF5E1A';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(tipX - 10, tipY);
          g.quadraticCurveTo(tipX - 13, tipY - flick, tipX, tipY - flick * 1.6);
          g.quadraticCurveTo(tipX + 13, tipY - flick, tipX + 10, tipY);
          g.closePath();
          g.fill();
          g.stroke();
          g.fillStyle = ctx.palette.yellow;
          g.beginPath();
          g.moveTo(tipX - 5, tipY - 1);
          g.quadraticCurveTo(tipX, tipY - flick * 0.95, tipX + 5, tipY - 1);
          g.closePath();
          g.fill();
          // Trailing ember sparks drifting with wind!
          for (let em = 0; em < 2; em++) {
            const ph = (t * 2.8 + em * 0.5) % 1;
            g.fillStyle = em === 0 ? '#FFE033' : '#FF5E1A';
            g.globalAlpha = 1 - ph;
            g.beginPath();
            g.arc(tipX + windDir * ph * 16, tipY - flick - ph * 22, 3.5 * (1 - ph * 0.5), 0, Math.PI * 2);
            g.fill();
            g.globalAlpha = 1;
          }
        }

        // Fluttering daredevil red cape behind Rocco!
        g.fillStyle = '#EF4444';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(-26, -120);
        g.lineTo(26, -120);
        g.quadraticCurveTo(34 + Math.sin(t * 18) * 6 + windDir * 5, -86, 24 + Math.cos(t * 15) * 5 + windDir * 6, -72);
        g.lineTo(-24 + Math.sin(t * 15) * 5 + windDir * 6, -72);
        g.quadraticCurveTo(-34 + Math.cos(t * 18) * 6 + windDir * 5, -86, -26, -120);
        g.closePath();
        g.fill();
        g.stroke();

        // Rocco the Daredevil Goat gripping the pole (sticker: false so he sits naturally in 3D!)
        ctx.drawPuppet(g, 'goat', fell ? 'shocked' : won ? 'hyped' : dangerFrac > 0.55 ? 'panic' : 'smug', 0, -138, 108, {
          armWave: 0,
          sticker: false,
        });

        // Cartoon gloved hands visibly gripping the cyan balance pole on both sides!
        for (const side of [-1, 1]) {
          const gx = side * 38;
          const gy = poleY - 3 + (side < 0 ? bow * 0.12 : -bow * 0.12);
          g.fillStyle = '#FFFDF7';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(gx, gy, 10, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();

        g.restore(); // end vertigo camera roll

        // 6. Diegetic Left / Right Tactile Edge Lean Chevrons (zero text pills!)
        if (!done) {
          const needLeft = tilt > 0.22;
          const needRight = tilt < -0.22;
          for (const [side, active, urged, col] of [
            [-1, activeDir < 0, needLeft, ctx.palette.cyan],
            [1, activeDir > 0, needRight, ctx.palette.yellow],
          ]) {
            const cx = side < 0 ? 44 : w - 44;
            const cy = h - 46;
            const pulse = urged ? 1.12 + Math.sin(t * 18) * 0.1 : active ? 0.94 : 1;
            g.save();
            g.translate(cx, cy);
            g.scale(pulse, pulse);
            g.fillStyle = active ? ctx.palette.mint : urged ? col : 'rgba(18, 16, 26, 0.72)';
            g.strokeStyle = active || urged ? ctx.palette.ink : col;
            g.lineWidth = 4;
            g.beginPath();
            g.arc(0, 0, 26, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, side < 0 ? '◀' : '▶', side < 0 ? -2 : 2, 1, 22, active || urged ? ctx.palette.ink : col);
            g.restore();
          }
        }

        // Peripheral crimson danger vignette when near tipping off the high-wire!
        if (dangerFrac > 0.65 || fell) {
          CINE.drawDangerVignette(g, w, h, fell ? 0.85 : (dangerFrac - 0.6) * 1.9);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(!fell, 80);
        }
      },
      destroy() {},
    };
  },
};
