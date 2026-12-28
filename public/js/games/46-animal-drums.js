import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 46: SOLO DRUM FURY! ("SMASH DRUMS!")
 * Perspective: First-Person Drummer POV seated behind a foreshortened 4-piece
 * chrome-lugged neon drum kit facing wild Shiba Banzai on the concert riser,
 * with twin foreground wooden drumsticks extending off bottom canvas edge!
 */
const scalingSpec = {
  id: 'animal-drums',
  control: 'drum-solo',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [4, 5, 6, 6, 7, 8, 8, 9, 10, 11]),
      doubleBeat: l >= 7,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.2;
  },
};

const DRUMS = [
  { label: 'BOOM', color: '#FF2E88', shell: '#9D174D' },
  { label: 'BAP', color: '#FFE033', shell: '#B45309' },
  { label: 'TOM', color: '#1DE9E9', shell: '#0E7490' },
  { label: 'CRASH', color: '#2EE89E', shell: '#047857' },
];

export const animalDrums = {
  id: 'animal-drums',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let hits = 0;
    let streak = 0;
    let sinceLastHit = 1;
    let litIdx = Math.floor(rng() * 4);
    let isRepeat = false;
    let stunT = 0;
    let wrongIdx = -1;
    let done = false;
    let won = false;
    let snappedStick = null;
    let lastLeftIdx = 0;
    let lastRightIdx = 3;
    const springs = DRUMS.map(() => ctx.spring(1, 360, 12));
    const stickHitT = [0, 0, 0, 0];

    function getDrumPos(i, w, h) {
      const span = Math.min(w * 0.72, 460);
      const x = w * 0.5 - span * 0.5 + (i / 3) * span;
      const y = h * (i === 1 || i === 2 ? 0.63 : 0.72);
      const r = Math.min(50, Math.max(32, w * 0.095));
      return { x, y, r };
    }

    function hitDrum(idx) {
      if (done || stunT > 0) return;
      springs[idx].impulse(10);
      stickHitT[idx] = 0.24;
      if (idx < 2) lastLeftIdx = idx;
      else lastRightIdx = idx;

      if (idx === litIdx) {
        const fastFill = hits > 0 && sinceLastHit < 0.36;
        sinceLastHit = 0;
        hits++;
        streak++;
        ctx.sound.drumPad(idx);
        const pos = getDrumPos(idx, ctx.w, ctx.h);
        ctx.juice.hitstop(streak >= 4 ? 0.03 : 0.02);
        ctx.juice.burst(pos.x, pos.y, { count: streak >= 4 ? 18 : 12, shape: 'note', colors: [DRUMS[idx].color, ctx.palette.yellow, '#FFFFFF'], speed: 250, size: 12 });
        ctx.juice.popWord(
          streak >= 5 ? `🔥 FEVER ×${streak}!!` : fastFill ? 'SPEED FILL!! ⚡' : DRUMS[idx].label + '!!',
          pos.x,
          pos.y - 40,
          streak >= 5 ? ctx.palette.yellow : DRUMS[idx].color,
          streak >= 5 ? 28 : 25
        );
        ctx.progress((hits / p.goal) * 100);
        if (hits >= p.goal) {
          done = true;
          won = true;
          isRepeat = false;
          ctx.sound.gong();
          ctx.juice.mangaFlash(3, ctx.palette.yellow);
          ctx.juice.popWord('DRUM GOD!! 🥁🔥', ctx.w * 0.5, ctx.h * 0.42, ctx.palette.yellow, 38);
          ctx.complete(true, streak >= p.goal ? 160 : 145);
        } else {
          let next = Math.floor(rng() * 4);
          if (p.twist >= 2 && rng() < 0.34) {
            next = litIdx;
          } else if (!p.doubleBeat && next === litIdx) {
            next = (next + 1) % 4;
          }
          isRepeat = next === litIdx;
          litIdx = next;
        }
      } else {
        streak = 0;
        stunT = 0.22;
        wrongIdx = idx;
        const pos = getDrumPos(idx, ctx.w, ctx.h);
        snappedStick = { x: pos.x, y: pos.y, vx: (idx < 2 ? -1 : 1) * 180, vy: -320, rot: 0, vrot: 16 };
        ctx.sound.bonk();
        ctx.juice.punch(8, 6, 0.05, 9);
        ctx.juice.popWord('STICK SNAP!! 🥁', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 25);
      }
    }

    return {
      _debugState: () => ({ litIdx, isRepeat, stunT, streak, drums: DRUMS.map((_, i) => getDrumPos(i, ctx.w, ctx.h)), hits, goal: p.goal, done, won }),
      onPointerDown(x, y) {
        if (done || stunT > 0) return;
        let bestIdx = -1;
        let bestD = Infinity;
        for (let i = 0; i < 4; i++) {
          const pos = getDrumPos(i, ctx.w, ctx.h);
          const d = Math.hypot(x - pos.x, y - pos.y);
          if (d <= pos.r + 24 && d < bestD) {
            bestD = d;
            bestIdx = i;
          }
        }
        if (bestIdx >= 0) hitDrum(bestIdx);
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3 };
        if (code in map) hitDrum(map[code]);
      },
      update(dt) {
        sinceLastHit += dt;
        for (const sp of springs) sp.step(dt);
        for (let i = 0; i < 4; i++) {
          if (stickHitT[i] > 0) stickHitT[i] = Math.max(0, stickHitT[i] - dt);
        }
        if (snappedStick) {
          snappedStick.vy += 880 * dt;
          snappedStick.x += snappedStick.vx * dt;
          snappedStick.y += snappedStick.vy * dt;
          snappedStick.rot += snappedStick.vrot * dt;
          if (snappedStick.y > (ctx.h || 600) + 60) snappedStick = null;
        }
        if (stunT > 0) {
          stunT = Math.max(0, stunT - dt);
          if (stunT <= 0) wrongIdx = -1;
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;

        // 1. Electric Rock-Arena Stage Backdrop (trusses + sweeping concert beams)
        const arenaGrad = g.createLinearGradient(0, 0, 0, h * 0.56);
        arenaGrad.addColorStop(0, '#0D071E');
        arenaGrad.addColorStop(0.55, '#210F42');
        arenaGrad.addColorStop(1, '#311450');
        g.fillStyle = arenaGrad;
        g.fillRect(0, 0, w, h);

        // Overhead aluminum lighting truss bar with glowing par-cans
        g.save();
        g.fillStyle = '#1E293B';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.fillRect(0, 12, w, 24);
        g.strokeRect(-2, 12, w + 4, 24);
        // Truss cross-bracing
        g.strokeStyle = '#64748B';
        g.lineWidth = 2.5;
        for (let tx = 0; tx < w; tx += 28) {
          g.beginPath();
          g.moveTo(tx, 14);
          g.lineTo(tx + 14, 34);
          g.lineTo(tx + 28, 14);
          g.stroke();
        }

        // Smooth sweeping concert spotlight beams from overhead truss!
        const beamCols = ['rgba(255, 46, 136, 0.24)', 'rgba(29, 233, 233, 0.24)', 'rgba(255, 224, 51, 0.26)'];
        for (let b = 0; b < 3; b++) {
          const bx = w * (0.2 + b * 0.3);
          const sway = Math.sin(t * (2.2 + b * 0.5) + b * 1.7) * w * 0.18;
          const bGrad = g.createLinearGradient(bx, 34, bx + sway, h * 0.60);
          bGrad.addColorStop(0, beamCols[b]);
          bGrad.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = bGrad;
          g.beginPath();
          g.moveTo(bx - 12, 34);
          g.lineTo(bx + 12, 34);
          g.lineTo(bx + sway + 78, h * 0.60);
          g.lineTo(bx + sway - 78, h * 0.60);
          g.closePath();
          g.fill();
          // Lamp housing on truss
          g.fillStyle = b === 0 ? '#FF2E88' : b === 1 ? '#1DE9E9' : '#FFE033';
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(bx, 38, 7, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();

        // Twin giant Marshall-style concert speaker stacks flanking stage edges
        for (const side of [-1, 1]) {
          const sx = side < 0 ? 4 : w - 58;
          g.save();
          g.fillStyle = '#1E1B2E';
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
          g.beginPath();
          g.roundRect(sx, h * 0.16, 54, h * 0.34, 6);
          g.fill();
          g.stroke();
          // Pulsing bass speaker cones
          const thump = 1 + Math.abs(Math.sin(t * 10)) * 0.08;
          for (let spk = 0; spk < 2; spk++) {
            const cy = h * 0.24 + spk * (h * 0.14);
            g.fillStyle = '#0F172A';
            g.beginPath();
            g.arc(sx + 27, cy, 17 * thump, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.fillStyle = '#475569';
            g.beginPath();
            g.arc(sx + 27, cy, 6 * thump, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
        }

        if (streak >= 4 || won) {
          ctx.scenes.drawSpeedlines(g, w, h, won ? 0.24 : 0.16, ctx.palette.yellow);
        }

        // 2. Perspective Neon-Lit Rock Stage Deck Converging Toward Riser
        const floorTop = h * 0.43;
        g.fillStyle = '#140B29';
        g.fillRect(0, floorTop, w, h - floorTop);
        CINE.drawPerspectiveFloor(g, {
          vx: w * 0.5,
          vy: h * 0.18,
          topY: floorTop,
          botY: h + 16,
          topInset: 0,
          x0: -70,
          x1: w + 70,
          cols: 8,
          rows: 6,
          topColor: '#2B1650',
          botColor: '#140A2B',
          seamColor: 'rgba(29, 233, 233, 0.24)',
        });

        // 3. Elevated Illuminated Concert Riser & Wild Shiba Banzai (sticker: false!)
        g.save();
        g.fillStyle = '#1E1B3A';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(w * 0.5 - 76, floorTop - 10, 152, 26, 8);
        g.fill();
        g.stroke();
        g.fillStyle = streak >= 4 || won ? ctx.palette.yellow : ctx.palette.cyan;
        g.fillRect(w * 0.5 - 66, floorTop - 3, 132, 5);
        g.restore();

        ctx.drawPuppet(g, 'shiba', won || streak >= 4 ? 'hyped' : stunT > 0 ? 'shocked' : 'panic', w * 0.5, h * 0.34, Math.min(138, w * 0.33), {
          sticker: false,
          armWave: t * (won || streak >= 4 ? 32 : 24),
          bob: Math.abs(Math.sin(t * 16)) * -10,
          rot: stunT > 0 ? Math.sin(t * 55) * 0.14 : 0,
        });

        // 4. Diegetic Chrome Bass-Drum Bridge & LED Beat-Counter Strip (Zero-Text!)
        g.save();
        const barW = Math.min(w * 0.72, 274);
        const barX = w * 0.5 - barW * 0.5;
        const barY = h * 0.468;
        g.fillStyle = '#0F172A';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(barX, barY, barW, 28, 10);
        g.fill();
        g.stroke();
        g.fillStyle = '#CBD5E1';
        g.beginPath();
        g.arc(barX + 10, barY + 14, 3, 0, Math.PI * 2);
        g.arc(barX + barW - 10, barY + 14, 3, 0, Math.PI * 2);
        g.fill();
        const pipGap = Math.min(22, (barW - 36) / Math.max(1, p.goal));
        const pipStart = w * 0.5 - ((p.goal - 1) * pipGap) * 0.5;
        for (let k = 0; k < p.goal; k++) {
          const px = pipStart + k * pipGap;
          const on = k < hits;
          g.fillStyle = on ? (won ? ctx.palette.mint : streak >= 4 ? ctx.palette.cyan : ctx.palette.yellow) : '#1E293B';
          g.strokeStyle = on ? INK : 'rgba(255,255,255,0.2)';
          g.lineWidth = 2;
          g.beginPath();
          g.arc(px, barY + 14, on ? 7.5 : 5.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();

        // Curved foreground chrome drum-rack crossbar tying all 4 shells together!
        g.save();
        g.strokeStyle = INK;
        g.lineWidth = 12;
        g.beginPath();
        g.moveTo(w * 0.08, h * 0.78);
        g.quadraticCurveTo(w * 0.5, h * 0.64, w * 0.92, h * 0.78);
        g.stroke();
        g.strokeStyle = '#CBD5E1';
        g.lineWidth = 5;
        g.stroke();
        g.restore();

        // Twin brass crash cymbals framing left/right edges behind outer drums
        for (const side of [-1, 1]) {
          const cx = w * 0.5 + side * Math.min(w * 0.43, 185);
          const cy = h * 0.54;
          const vib = Math.sin(t * 28) * (stickHitT[side < 0 ? 0 : 3] > 0 ? 0.14 : 0.015);
          g.save();
          g.strokeStyle = '#94A3B8';
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(cx, cy);
          g.lineTo(cx, h * 0.88);
          g.stroke();
          g.translate(cx, cy);
          g.rotate(side * 0.16 + vib);
          const cymGrad = g.createLinearGradient(-46, 0, 46, 0);
          cymGrad.addColorStop(0, '#B45309');
          cymGrad.addColorStop(0.5, '#FEF08A');
          cymGrad.addColorStop(1, '#92400E');
          g.fillStyle = cymGrad;
          g.strokeStyle = INK;
          g.lineWidth = 4;
          g.beginPath();
          g.ellipse(0, 0, 46, 15, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.fillStyle = '#F59E0B';
          g.beginPath();
          g.ellipse(0, -3, 12, 6, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }

        // Snapped drumstick flying comically on miss
        if (snappedStick) {
          g.save();
          g.translate(snappedStick.x, snappedStick.y);
          g.rotate(snappedStick.rot);
          g.strokeStyle = INK;
          g.lineWidth = 10;
          g.lineCap = 'round';
          g.beginPath(); g.moveTo(-20, 0); g.lineTo(20, 0); g.stroke();
          g.strokeStyle = '#F7C97E';
          g.lineWidth = 5;
          g.stroke();
          g.restore();
        }

        // 5. Foreshortened 4-Piece Chrome-Lugged Neon Drum Kit (back-to-front depth sort: 1,2 then 0,3!)
        const drawOrder = [1, 2, 0, 3];
        for (const i of drawOrder) {
          const pos = getDrumPos(i, w, h);
          const hot = !done && i === litIdx;
          const isWrong = stunT > 0 && i === wrongIdx;
          const sp = springs[i].v;
          const shellH = pos.r * 0.62;
          const perspY = 0.78;

          g.save();
          g.translate(pos.x, pos.y);
          g.scale(1 + (sp - 1) * 0.14, 1 - (sp - 1) * 0.10);

          CINE.drawGroundedShadow(g, 0, pos.r * perspY + shellH * 0.72, pos.r * 0.96, pos.r * 0.28, 0.48);

          g.fillStyle = hot ? DRUMS[i].shell : '#1E1538';
          g.strokeStyle = INK;
          g.lineWidth = 4.5;
          g.beginPath();
          g.moveTo(-pos.r * 0.96, 0);
          g.lineTo(-pos.r * 0.96, shellH);
          g.ellipse(0, shellH, pos.r * 0.96, pos.r * perspY * 0.72, 0, Math.PI, 0, true);
          g.lineTo(pos.r * 0.96, 0);
          g.closePath();
          g.fill();
          g.stroke();

          for (let l = 0; l < 5; l++) {
            const frac = (l + 0.5) / 5;
            const ang = Math.PI * (0.14 + frac * 0.72);
            const lx = Math.cos(ang) * pos.r * 0.88;
            const ly = Math.sin(ang) * pos.r * perspY * 0.56 + shellH * 0.42;
            g.fillStyle = '#E2E8F0';
            g.strokeStyle = INK;
            g.lineWidth = 2;
            g.beginPath();
            g.roundRect(lx - 3.5, ly - 8, 7, 16, 3);
            g.fill();
            g.stroke();
          }

          if (hot) {
            const pulseFreq = p.twist >= 2 ? 24 : 18;
            const pulse = Math.sin(t * pulseFreq) * 4;
            g.strokeStyle = isRepeat ? ctx.palette.cyan : ctx.palette.yellow;
            g.lineWidth = 6.5;
            g.beginPath();
            g.ellipse(0, 0, pos.r + 10 + pulse, (pos.r + 10 + pulse) * perspY, 0, 0, Math.PI * 2);
            g.stroke();
            if (isRepeat) {
              g.strokeStyle = '#FFFFFF';
              g.lineWidth = 3;
              g.beginPath();
              g.ellipse(0, 0, pos.r + 17 + pulse, (pos.r + 17 + pulse) * perspY, 0, 0, Math.PI * 2);
              g.stroke();
            }
          }

          g.fillStyle = '#E2E8F0';
          g.strokeStyle = INK;
          g.lineWidth = 4.5;
          g.beginPath();
          g.ellipse(0, 0, pos.r, pos.r * perspY, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          g.fillStyle = isWrong ? ctx.palette.magenta : hot ? DRUMS[i].color : '#2A1D4B';
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
          g.beginPath();
          g.ellipse(0, 0, pos.r * 0.86, pos.r * 0.86 * perspY, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          g.fillStyle = 'rgba(255, 255, 255, 0.25)';
          g.beginPath();
          g.ellipse(-pos.r * 0.22, -pos.r * 0.20, pos.r * 0.42, pos.r * 0.14, -0.3, 0, Math.PI * 2);
          g.fill();

          const txtCol = hot ? (i === 0 ? ctx.palette.cream : INK) : ctx.palette.cream;
          ctx.scenes.drawCelText(g, hot ? (isRepeat ? '×2!' : 'HIT!') : DRUMS[i].label, 0, 1, w < 420 ? 13 : 15, txtCol, 'center', 0);

          if (stickHitT[i] > 0) {
            const u = stickHitT[i] / 0.24;
            g.strokeStyle = '#FFFFFF';
            g.globalAlpha = u * 0.9;
            g.lineWidth = 4;
            g.beginPath();
            g.ellipse(0, 0, pos.r * (0.35 + (1 - u) * 0.72), pos.r * perspY * (0.35 + (1 - u) * 0.72), 0, 0, Math.PI * 2);
            g.stroke();
            g.globalAlpha = 1;
          }

          g.restore();
        }

        // Foreground curved kick-drum bass hoop peeking at bottom-center from drummer's POV!
        g.save();
        const kickPulse = Math.abs(Math.sin(t * 9)) * 2.5;
        g.fillStyle = '#3B185F';
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.beginPath();
        g.ellipse(w * 0.5, h + 16, w * 0.26 + kickPulse, 52 + kickPulse, 0, Math.PI, 0, false);
        g.closePath();
        g.fill();
        g.stroke();
        g.strokeStyle = '#E2E8F0';
        g.lineWidth = 6;
        g.beginPath();
        g.ellipse(w * 0.5, h + 16, w * 0.24 + kickPulse, 44 + kickPulse, 0, Math.PI * 1.06, Math.PI * 1.94, false);
        g.stroke();
        g.restore();

        // 6. Twin Foreground POV Wooden Drumsticks Extending Cleanly OFF Bottom Canvas Edge!
        function drawPOVStick(side, targetIdx) {
          const hitT = stickHitT[targetIdx] || 0;
          const strike = Math.sin(Math.min(1, hitT / 0.24) * Math.PI);
          const pos = getDrumPos(targetIdx, w, h);
          const anchorX = side < 0 ? w * 0.12 - 22 : w * 0.88 + 22;
          const anchorY = h + 32;
          const idleX = side < 0 ? w * 0.28 : w * 0.72;
          const idleY = h * 0.83 + Math.sin(t * 7 + side) * 6;
          const tipX = idleX + (pos.x - idleX) * strike;
          const tipY = idleY + (pos.y - idleY) * strike;

          g.save();
          g.strokeStyle = INK;
          g.lineWidth = 17;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(anchorX, anchorY);
          g.lineTo(tipX, tipY);
          g.stroke();
          g.strokeStyle = '#F7C97E';
          g.lineWidth = 9.5;
          g.stroke();
          g.strokeStyle = '#FEF3C7';
          g.lineWidth = 3;
          g.stroke();
          g.fillStyle = '#FFFBEB';
          g.strokeStyle = INK;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(tipX, tipY, 7.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          // Rock drummer studded wristband & glove fingers gripping near bottom edge
          const gx = anchorX + (tipX - anchorX) * 0.28;
          const gy = anchorY + (tipY - anchorY) * 0.28;
          g.fillStyle = '#FFF8E7';
          g.strokeStyle = INK;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(gx, gy, 18, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }
        drawPOVStick(-1, lastLeftIdx);
        drawPOVStick(1, lastRightIdx);

        if (stunT > 0) {
          CINE.drawDangerVignette(g, w, h, 0.55, '#FF2E88');
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(hits >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
