import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 05: WOBBLE CONE! ("BALANCE!")
 * PERSPECTIVE: TRUE WORM'S-EYE FIRST-PERSON POV (Looking Steeply Up the Sundae Tower!)
 * You ARE Banzai gripping a giant foreground waffle cone with both paws extending cleanly off
 * the bottom edge, staring steeply UPWARD into a converging retro ice-cream parlor ceiling
 * while a towering, foreshortened scoop stack sways beneath roaring HVAC ceiling vents!
 */
const scalingSpec = {
  id: 'scoop-tower',
  control: 'balance',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      scoopCount: DS.stepLvl(l, [5, 5, 6, 6, 7, 7, 8, 8, 9, 9]),
      gravity: DS.lerpLvl(l, 2.35, 4.65),
      windStrength: DS.lerpLvl(l, 0.75, 2.05),
      gustInterval: DS.lerpLvl(l, 1.55, 0.58),
      damping: DS.lerpLvl(l, 2.7, 1.45),
      maxAngle: DS.lerpLvl(l, 1.12, 0.78),
      controlGain: DS.lerpLvl(l, 6.8, 8.6),
      doubleGust: l >= 9,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return Math.max(2.1, DS.computeDurationSec(6000, lvl) - 0.35);
  },
};

const ALL_SCOOPS = [
  { color: '#FF85B3', shade: '#D9558A', sprinkles: ['#FEF08A', '#72EFDD', '#FFFFFF'] },
  { color: '#7BF1A8', shade: '#38B86B', sprinkles: ['#FF5D8F', '#5C2C16', '#FEF08A'] },
  { color: '#FFE066', shade: '#E5A817', sprinkles: ['#FF2E88', '#38BDF8', '#FFFFFF'] },
  { color: '#72EFDD', shade: '#2AB5A3', sprinkles: ['#FFE033', '#FF5D8F', '#FFFFFF'] },
  { color: '#C77DFF', shade: '#8E3ED1', sprinkles: ['#FEF08A', '#7BF1A8', '#FFFFFF'] },
  { color: '#FFB38A', shade: '#DB7344', sprinkles: ['#FFF6E5', '#FF2E88', '#38BDF8'] },
  { color: '#FFF6E5', shade: '#DECBA8', sprinkles: ['#FF2E88', '#FFE033', '#22D3EE'] },
  { color: '#56C8FF', shade: '#1E88E5', sprinkles: ['#FEF08A', '#FFFFFF', '#FF85B3'] },
  { color: '#FF5A26', shade: '#C6340C', sprinkles: ['#FEF08A', '#FFFFFF', '#72EFDD'] },
];

export const scoopTower = {
  id: 'scoop-tower',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const scoops = ALL_SCOOPS.slice(0, p.scoopCount);

    let handX = ctx.w * 0.5;
    let targetX = handX;
    let prevHandX = handX;
    let gustDir = rng() > 0.5 ? 1 : -1;
    let angle = gustDir * DS.lerpLvl(ctx.difficulty, 0.16, 0.34);
    let angVel = gustDir * DS.lerpLvl(ctx.difficulty, 0.12, 0.38);
    let overLimitSec = 0;
    let done = false;
    let fallen = false;
    let gustTimer = p.gustInterval;
    let burstTimer = 0;
    let survived = 0;
    const goalSec = Math.max(2.1, (ctx.durationSec || 5.5) - 0.35);
    const keys = { left: false, right: false };

    return {
      _debugState: () => ({ angle, angVel, handX, gustDir, survived, goalSec, done, fallen }),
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
      update(dt, _t, w) {
        if (done) return;
        const moveRange = Math.max(200, w * 0.72);
        const keySpeed = moveRange * 1.15;
        if (keys.left) targetX -= keySpeed * dt;
        if (keys.right) targetX += keySpeed * dt;
        targetX = Math.max(w * 0.12, Math.min(w * 0.88, targetX));

        prevHandX = handX;
        handX += (targetX - handX) * Math.min(1, dt * 16);

        const velNorm = (handX - prevHandX) / Math.max(0.008, dt * moveRange);
        const posNorm = (handX - w * 0.5) / (moveRange * 0.5);

        gustTimer -= dt;
        if (gustTimer <= 0) {
          gustDir = -gustDir;
          gustTimer = p.gustInterval * (0.85 + rng() * 0.3);
          if (p.doubleGust && rng() < 0.45) burstTimer = 0.25;
          ctx.sound.pop(0.8);
          ctx.juice.popWord(gustDir > 0 ? 'GUST ➔' : '⬅ GUST', w * 0.5, ctx.h * 0.24, ctx.palette.cyan, 24);
        }
        if (burstTimer > 0) burstTimer = Math.max(0, burstTimer - dt);

        const wind = gustDir * p.windStrength * (burstTimer > 0 ? 1.38 : 1.0);
        const velocityTorque = -velNorm * p.controlGain;
        const sameSideLean = posNorm * angle > 0 ? Math.min(1, Math.abs(angle) / 0.24) : 0;
        const holdAssistTorque = -posNorm * 3.4 * sameSideLean;
        const centerDamp = Math.abs(angle) < 0.14 ? -angle * 1.1 - angVel * 0.55 : 0;

        angVel += (Math.sin(angle) * p.gravity + wind + velocityTorque + holdAssistTorque + centerDamp) * dt;
        angVel *= Math.exp(-p.damping * dt);
        angle += angVel * dt;

        survived += dt;
        ctx.progress(Math.min(98, (survived / goalSec) * 100));

        if (Math.abs(angle) > p.maxAngle) {
          overLimitSec += dt;
          if (overLimitSec >= 0.15) {
            done = true;
            fallen = true;
            ctx.sound.bonk();
            ctx.juice.punch(angle > 0 ? 16 : -16, 10, 0.09, 16);
            ctx.juice.burst(handX + Math.sin(angle) * 120, ctx.h * 0.45, {
              count: 24,
              shape: 'circle',
              colors: scoops.map((s) => s.color),
              speed: 310,
              size: 14,
            });
            ctx.juice.popWord('SPLAT!!', handX, ctx.h * 0.48, ctx.palette.magenta, 38);
            ctx.complete(false, 0);
            return;
          }
        } else {
          overLimitSec = Math.max(0, overLimitSec - dt * 2);
        }

        if (survived >= goalSec) {
          done = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(2, ctx.palette.mint);
          ctx.juice.popWord('SWEET!!', w * 0.5, ctx.h * 0.45, ctx.palette.yellow, 40);
          ctx.complete(true, Math.round(Math.max(0, 1 - Math.abs(angle) / p.maxAngle) * 140));
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const danger = Math.abs(angle) > p.maxAngle * 0.58;
        const baseY = h * 0.84;
        const camShiftX = (handX - w * 0.5) * 0.14;
        const vpX = w * 0.5 - camShiftX;
        const vpY = h * 0.16;

        // 1. TRUE WORM'S-EYE ICE-CREAM PARLOR CEILING & CONVERGING WALLS!
        g.save();
        // Overhead parlor ceiling panel recessed at the top vanishing point
        const ceilGrad = g.createRadialGradient(vpX, vpY, 16, vpX, vpY, Math.max(w, h) * 0.85);
        ceilGrad.addColorStop(0, '#FFFBEB');
        ceilGrad.addColorStop(0.45, '#FCE7F3');
        ceilGrad.addColorStop(1, '#FBCFE8');
        g.fillStyle = ceilGrad;
        g.fillRect(0, 0, w, h);

        // Converging 1-point ceiling molding ribs & pastel parlor tile bays looking UP!
        const ceilBoxW = w * 0.44;
        const ceilBoxH = h * 0.16;
        const cx0 = vpX - ceilBoxW * 0.5;
        const cy0 = vpY - ceilBoxH * 0.5;
        const cx1 = vpX + ceilBoxW * 0.5;
        const cy1 = vpY + ceilBoxH * 0.5;

        // Left & right steeply angled soda-fountain parlor side walls converging UP toward ceiling!
        for (const side of [-1, 1]) {
          const wallEdgeX = side < 0 ? 0 : w;
          const ceilCornerX = side < 0 ? cx0 : cx1;
          const wallGrad = g.createLinearGradient(wallEdgeX, h * 0.5, ceilCornerX, vpY);
          wallGrad.addColorStop(0, '#F472B6');
          wallGrad.addColorStop(0.55, '#F9A8D4');
          wallGrad.addColorStop(1, '#FDE6F0');
          g.fillStyle = wallGrad;
          g.beginPath();
          g.moveTo(wallEdgeX, 0);
          g.lineTo(ceilCornerX, cy0);
          g.lineTo(ceilCornerX, cy1);
          g.lineTo(wallEdgeX, h);
          g.closePath();
          g.fill();

          // Perspective wallpaper candy stripes converging up the side walls!
          g.fillStyle = 'rgba(255, 255, 255, 0.24)';
          for (let st = 0; st < 4; st++) {
            const f0 = st / 4;
            const f1 = f0 + 0.12;
            const yOut0 = h * (0.12 + f0 * 0.88);
            const yOut1 = h * (0.12 + f1 * 0.88);
            const yIn0 = cy0 + (cy1 - cy0) * f0;
            const yIn1 = cy0 + (cy1 - cy0) * f1;
            g.beginPath();
            g.moveTo(wallEdgeX, yOut0);
            g.lineTo(ceilCornerX, yIn0);
            g.lineTo(ceilCornerX, yIn1);
            g.lineTo(wallEdgeX, yOut1);
            g.closePath();
            g.fill();
          }

          // Angled chrome parlor molding cornice line
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(wallEdgeX, h * 0.04);
          g.lineTo(ceilCornerX, cy0);
          g.moveTo(wallEdgeX, h * 0.94);
          g.lineTo(ceilCornerX, cy1);
          g.stroke();

          // Perspective parlor menu plaque / neon ice-cream sign mounted on side wall!
          const mx0 = wallEdgeX + (ceilCornerX - wallEdgeX) * 0.14;
          const mx1 = wallEdgeX + (ceilCornerX - wallEdgeX) * 0.62;
          const myTop0 = h * 0.56;
          const myBot0 = h * 0.74;
          const myTop1 = cy1 + (myTop0 - cy1) * 0.42;
          const myBot1 = cy1 + (myBot0 - cy1) * 0.42;
          g.fillStyle = side < 0 ? '#0E7490' : '#BE185D';
          g.strokeStyle = '#FEF08A';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(mx0, myTop0);
          g.lineTo(mx1, myTop1);
          g.lineTo(mx1, myBot1);
          g.lineTo(mx0, myBot0);
          g.closePath();
          g.fill();
          g.stroke();
        }

        // Far Back Parlor Wall with Sunburst Wainscoting & Framed Checker Ceiling Box!
        g.fillStyle = '#FFFDF7';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.rect(cx0, cy0, ceilBoxW, ceilBoxH);
        g.fill();
        g.stroke();

        // Checkered mint & cream overhead ceiling coffer grid!
        const cCols = 4;
        const cRows = 2;
        for (let r = 0; r < cRows; r++) {
          for (let c = 0; c < cCols; c++) {
            g.fillStyle = (r + c) % 2 === 0 ? '#CCFBF1' : '#FFF1F2';
            g.fillRect(
              cx0 + (c * ceilBoxW) / cCols + 2,
              cy0 + (r * ceilBoxH) / cRows + 2,
              ceilBoxW / cCols - 4,
              ceilBoxH / cRows - 4
            );
          }
        }

        // Overhead Spinning Brass Soda-Parlor Ceiling Fan centered at vanishing point!
        g.save();
        g.translate(vpX, vpY);
        g.rotate(t * 2.2);
        for (let b = 0; b < 4; b++) {
          g.rotate(Math.PI * 0.5);
          g.fillStyle = '#B45309';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.roundRect(8, -7, ceilBoxW * 0.34, 14, 6);
          g.fill();
          g.stroke();
        }
        g.fillStyle = '#FACC15';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(0, 0, 14, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // Twin Hanging Pastel Glass Parlor Pendant Lamps dropping from upper corners!
        for (const side of [-1, 1]) {
          const lx = vpX + side * (w * 0.34);
          const ly = h * 0.14;
          const lGlow = g.createRadialGradient(lx, ly + 8, 6, lx, ly + 8, 52);
          lGlow.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
          lGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
          g.fillStyle = lGlow;
          g.beginPath(); g.arc(lx, ly + 8, 52, 0, Math.PI * 2); g.fill();
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, ly - 10); g.stroke();
          g.fillStyle = '#FEF08A';
          g.beginPath(); g.arc(lx, ly + 4, 15, 0, Math.PI * 2); g.fill(); g.stroke();
          g.fillStyle = '#06B6D4';
          g.beginPath(); g.arc(lx, ly - 2, 20, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
        }
        g.restore();

        // 2. Heavy Chrome Wall-Mounted Parlor AC Wind Vent blowing visible gusts!
        const fanSide = gustDir > 0 ? -1 : 1;
        const fanX = fanSide < 0 ? 32 : w - 32;
        const fanY = h * 0.34;
        g.save();
        g.translate(fanX, fanY);
        g.scale(-fanSide, 1);
        g.fillStyle = '#334155';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath(); g.roundRect(-34, -18, 24, 36, 6); g.fill(); g.stroke();
        g.fillStyle = burstTimer > 0 ? '#FFE0E9' : '#E2EAF4';
        g.beginPath(); g.roundRect(-14, -44, 38, 88, 12); g.fill(); g.stroke();
        const bladeSpin = t * (burstTimer > 0 ? 48 : 28);
        g.fillStyle = burstTimer > 0 ? ctx.palette.magenta : ctx.palette.cyan;
        for (let b = 0; b < 3; b++) {
          const by = Math.sin(bladeSpin + b * 2.09) * 25;
          g.beginPath(); g.ellipse(19, by, 7, 13, 0, 0, Math.PI * 2); g.fill();
        }
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        for (let gy = -28; gy <= 28; gy += 14) {
          g.beginPath(); g.moveTo(10, gy); g.lineTo(27, gy); g.stroke();
        }
        g.fillStyle = burstTimer > 0 ? ctx.palette.magenta : ctx.palette.mint;
        g.beginPath(); g.arc(-2, -28, 5.5, 0, Math.PI * 2); g.fill(); g.stroke();
        g.restore();

        // Curling Icy Wind Ribbons streaming from the active AC vent across the scoops!
        g.save();
        g.strokeStyle = burstTimer > 0 ? 'rgba(255, 46, 136, 0.78)' : 'rgba(6, 182, 212, 0.62)';
        g.lineWidth = burstTimer > 0 ? 6 : 4.5;
        g.lineCap = 'round';
        for (let i = 0; i < 5; i++) {
          const wy = h * (0.20 + i * 0.11);
          const wx = (((t * 360 * gustDir + i * 165) % (w + 180)) + (w + 180)) % (w + 180) - 90;
          g.beginPath();
          g.moveTo(wx - gustDir * 68, wy);
          g.quadraticCurveTo(wx - gustDir * 30, wy - 12, wx, wy);
          g.stroke();
        }
        g.restore();

        // 3. Lower Diegetic Brass Spirit-Level Balance Arc & Recessed Soda-Counter Rail!
        const railY = h - 30;
        g.save();
        // Glossy cherry-red soda-fountain foreground rim at very bottom edge
        g.fillStyle = '#0F172A';
        g.fillRect(0, h - 54, w, 54);
        const rimGrad = g.createLinearGradient(0, h - 54, 0, h);
        rimGrad.addColorStop(0, '#0891B2');
        rimGrad.addColorStop(1, '#164E63');
        g.fillStyle = rimGrad;
        g.fillRect(0, h - 50, w, 50);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath(); g.moveTo(0, h - 50); g.lineTo(w, h - 50); g.stroke();

        // Recessed chrome slide track + glowing brass puck showing live handX
        const trackL = w * 0.12;
        const trackR = w * 0.88;
        g.strokeStyle = '#0F172A';
        g.lineWidth = 12;
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(trackL, railY); g.lineTo(trackR, railY); g.stroke();
        g.strokeStyle = danger ? ctx.palette.magenta : '#FEF08A';
        g.lineWidth = 4.5;
        g.stroke();
        g.fillStyle = ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath(); g.arc(handX, railY, 10, 0, Math.PI * 2); g.fill(); g.stroke();
        g.restore();

        // Curved diegetic brass balance spirit-level arc behind the cone!
        if (!fallen) {
          g.save();
          g.translate(handX, baseY - 12);
          const arcR = Math.min(138, w * 0.34);
          // Danger wedge zones left/right
          g.strokeStyle = danger ? 'rgba(255, 46, 136, 0.85)' : 'rgba(255, 46, 136, 0.38)';
          g.lineWidth = 9;
          g.lineCap = 'round';
          g.beginPath();
          g.arc(0, 0, arcR, -Math.PI * 0.5 - p.maxAngle, -Math.PI * 0.5 - p.maxAngle * 0.58);
          g.stroke();
          g.beginPath();
          g.arc(0, 0, arcR, -Math.PI * 0.5 + p.maxAngle * 0.58, -Math.PI * 0.5 + p.maxAngle);
          g.stroke();
          // Safe mint center arc
          g.strokeStyle = 'rgba(46, 232, 158, 0.55)';
          g.beginPath();
          g.arc(0, 0, arcR, -Math.PI * 0.5 - p.maxAngle * 0.52, -Math.PI * 0.5 + p.maxAngle * 0.52);
          g.stroke();
          g.restore();
        }

        // 4. MASSIVE WORM'S-EYE FOREGROUND WAFFLE CONE + TOWERING FORESHORTENED SCOOPS!
        if (!fallen) {
          g.save();
          g.translate(handX, baseY - 10);
          g.rotate(angle);

          // Huge close-up golden-brown waffle cone right in front of the lens!
          const coneGrad = g.createLinearGradient(-44, -90, 44, 10);
          coneGrad.addColorStop(0, '#F5B863');
          coneGrad.addColorStop(0.55, '#DF9236');
          coneGrad.addColorStop(1, '#A65D14');
          g.fillStyle = coneGrad;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(-42, -88);
          g.quadraticCurveTo(0, -76, 42, -88);
          g.lineTo(14, 16);
          g.lineTo(-14, 16);
          g.closePath();
          g.fill();
          g.stroke();

          // Crisp diamond waffle-iron texture across the huge foreground cone!
          g.save();
          g.clip();
          g.strokeStyle = 'rgba(110, 56, 12, 0.45)';
          g.lineWidth = 2.6;
          for (let wx = -60; wx <= 60; wx += 14) {
            g.beginPath(); g.moveTo(wx, -96); g.lineTo(wx + 42, 24); g.stroke();
            g.beginPath(); g.moveTo(wx + 42, -96); g.lineTo(wx, 24); g.stroke();
          }
          // Paper cone sleeve wrapper at lower grip!
          g.fillStyle = '#FFFDF7';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(-29, -34); g.lineTo(29, -34); g.lineTo(18, 22); g.lineTo(-18, 22);
          g.closePath();
          g.fill(); g.stroke();
          g.fillStyle = '#FF2E88';
          g.fillRect(-26, -24, 52, 8);
          g.restore();

          // Dramatic worm's-eye foreshortened ice-cream scoops towering snugly toward the ceiling!
          const vs = DS.viewportScale(w, h).s;
          let curX = 0;
          let curY = -98;
          let prevR = 0;
          for (let i = 0; i < scoops.length; i++) {
            const sc = scoops[i];
            const frac = i / Math.max(1, scoops.length - 1);
            // Perspective taper: giant 40px foreground scoop tapering cleanly upward to ~20px!
            const r = Math.max(18, (40 - frac * 19) * Math.min(1.06, vs * 1.15));
            if (i > 0) {
              curY -= (prevR + r) * 0.72;
            }
            curX += Math.sin(angle) * (i * 2.1) + Math.sin(t * 8 + i) * 0.9;
            prevR = r;

            g.save();
            g.translate(curX, curY);
            // Fluffy scoop skirt: draw outer ink contour FIRST so zero internal lobe seams show!
            g.fillStyle = ctx.palette.ink;
            g.beginPath(); g.arc(0, 0, r + 4, 0, Math.PI * 2); g.fill();
            for (const lx of [-0.62, -0.22, 0.22, 0.62]) {
              g.beginPath(); g.arc(lx * r, r * 0.56, r * 0.34 + 3.5, 0, Math.PI * 2); g.fill();
            }
            // Inner colored scoop + shaded ruffled base
            g.fillStyle = sc.color;
            g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
            g.fillStyle = sc.shade;
            for (const lx of [-0.62, -0.22, 0.22, 0.62]) {
              g.beginPath(); g.arc(lx * r, r * 0.56, r * 0.34, 0, Math.PI * 2); g.fill();
            }
            // Glossy cream highlight arc
            g.fillStyle = 'rgba(255, 255, 255, 0.52)';
            g.beginPath();
            g.ellipse(-r * 0.32, -r * 0.30, r * 0.26, r * 0.14, -0.55, 0, Math.PI * 2);
            g.fill();
            // Colorful rainbow sprinkles!
            for (let sp = 0; sp < 4; sp++) {
              const sx = ((sp - 1.5) * r * 0.36);
              const sy = ((sp % 2) * 2 - 1) * r * 0.18;
              g.save();
              g.translate(sx, sy);
              g.rotate(sp * 1.1 + i);
              g.fillStyle = sc.sprinkles[sp % sc.sprinkles.length];
              g.fillRect(-r * 0.11, -2, r * 0.22, 4);
              g.restore();
            }
            g.restore();
          }

          // Shiny stemmed maraschino cherry perched snugly on top of the highest scoop!
          ctx.drawProp(g, 'cherry', curX, curY - prevR - 10, 40, 40, angle * 0.4);
          g.restore();

          // 5. TRUE FOREGROUND POV SHIBA ARMS & PAWS EXTENDING CLEANLY OFF BOTTOM EDGE!
          g.save();
          for (const side of [-1, 1]) {
            const pawX = handX + side * 30;
            const pawY = baseY - 26;
            const edgeX = handX + side * 88;
            const edgeY = h + 32;
            // Furry Shiba forearm extending cleanly past canvas bottom
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 42;
            g.lineCap = 'round';
            g.beginPath(); g.moveTo(edgeX, edgeY); g.lineTo(pawX, pawY + 14); g.stroke();
            g.strokeStyle = '#E89D4D';
            g.lineWidth = 32;
            g.beginPath(); g.moveTo(edgeX, edgeY); g.lineTo(pawX, pawY + 14); g.stroke();
            // Cream Shiba wrist cuff stripe
            g.strokeStyle = '#FFF6E5';
            g.lineWidth = 14;
            g.beginPath();
            g.moveTo(pawX + side * 14, pawY + 26);
            g.lineTo(pawX + side * 26, pawY + 46);
            g.stroke();
            // Chunky cel-shaded Shiba paw gripping the waffle cone paper wrapper!
            g.fillStyle = '#F2AA5A';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4.5;
            g.beginPath();
            g.ellipse(pawX, pawY, 24, 18, side * 0.22, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            // Cute pink knuckle crease lines
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.8;
            g.beginPath();
            g.moveTo(pawX - side * 8, pawY - 6); g.lineTo(pawX - side * 18, pawY - 4);
            g.moveTo(pawX - side * 8, pawY + 4); g.lineTo(pawX - side * 18, pawY + 6);
            g.stroke();
          }
          g.restore();

          // TRUE Slide-Direction Arrow beside cone! (Cone leans RIGHT -> slide RIGHT to get under it!)
          if (!done && Math.abs(angle) > 0.20) {
            const slideDir = angle > 0 ? 1 : -1;
            const pulse = 1 + Math.sin(t * 18) * 0.14;
            const arrowX = Math.max(46, Math.min(w - 46, handX + slideDir * 82));
            const arrowY = baseY - 36;
            g.save();
            g.translate(arrowX, arrowY);
            g.scale(pulse, pulse);
            g.fillStyle = danger ? ctx.palette.yellow : ctx.palette.mint;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4.5;
            g.lineJoin = 'round';
            g.beginPath();
            g.moveTo(slideDir * 26, 0);
            g.lineTo(-slideDir * 4, -22);
            g.lineTo(-slideDir * 4, -10);
            g.lineTo(-slideDir * 26, -10);
            g.lineTo(-slideDir * 26, 10);
            g.lineTo(-slideDir * 4, 10);
            g.lineTo(-slideDir * 4, 22);
            g.closePath();
            g.fill();
            g.stroke();
            g.restore();
          }
        }

        if (danger || fallen) {
          CINE.drawDangerVignette(g, w, h, fallen ? 0.78 : 0.42);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(!fallen, 80);
        }
      },
      destroy() {},
    };
  },
};
