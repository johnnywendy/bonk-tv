import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 56: CHICKEN CHOIR! ("SQUEEZE NOTES!")
 * Perspective: Isometric / 3/4 Diorama — Pitched 3/4 neon rhythm highway descending
 * from Maestra Bella's distant spotlighted podium straight onto 4 chunky foreground
 * brass-trimmed rubber-chicken choir pedestals along the concert stage rail!
 */
const scalingSpec = {
  id: 'rubber-chicken',
  control: 'chicken-choir',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 4, 4, 4, 5, 5, 5, 6, 6, 6]),
      fallSpeedFrac: DS.lerpLvl(l, 0.44, 0.96),
      spawnInterval: DS.lerpLvl(l, 0.72, 0.28),
      hitWindowFrac: DS.lerpLvl(l, 0.16, 0.095),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.12 + (p.goal - 1) * p.spawnInterval + 0.58 / p.fallSpeedFrac;
  },
};

const PITCHES = [
  { name: 'DO', pitch: 0.85, col: '#FF2E88', scaleW: 1.10, scaleH: 1.05, darkText: false },
  { name: 'RE', pitch: 1.0, col: '#FFE033', scaleW: 1.02, scaleH: 1.0, darkText: true },
  { name: 'MI', pitch: 1.15, col: '#1DE9E9', scaleW: 0.94, scaleH: 0.96, darkText: true },
  { name: 'SOL', pitch: 1.35, col: '#2EE89E', scaleW: 0.88, scaleH: 0.91, darkText: true },
];

export const rubberChicken = {
  id: 'rubber-chicken',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let hits = 0;
    let spawnT = 0.12;
    let lastLane = -1;
    let lockoutT = 0;
    const missFlashes = [0, 0, 0, 0];
    let done = false;
    let won = false;
    const notes = [];
    const springs = PITCHES.map(() => ctx.spring(1, 340, 12));
    const strikeFrac = 0.70;

    function laneXAtY(lane, yFrac, w) {
      // Converging 3/4 perspective highway: narrower at Bella's distant podium (yFrac=0.22), full-width at strike bar (yFrac=0.70)!
      const u = Math.max(0, Math.min(1.25, (yFrac - 0.22) / (strikeFrac - 0.22)));
      const topSpan = w * 0.34;
      const botSpan = w * 0.76;
      const span = topSpan + (botSpan - topSpan) * u;
      return w * 0.5 - span * 0.5 + (lane / 3) * span;
    }

    function laneX(i, w) {
      return laneXAtY(i, strikeFrac, w);
    }

    function squeeze(lane) {
      if (done || lockoutT > 0) return;
      springs[lane].impulse(10);
      ctx.sound.rubberChicken(PITCHES[lane].pitch);

      let bestIdx = -1;
      let bestErr = Infinity;
      for (let i = 0; i < notes.length; i++) {
        const nt = notes[i];
        if (!nt.hit && nt.lane === lane) {
          const err = Math.abs(nt.yFrac - strikeFrac);
          if (err <= p.hitWindowFrac && err < bestErr) {
            bestErr = err;
            bestIdx = i;
          }
        }
      }

      if (bestIdx >= 0) {
        notes[bestIdx].hit = true;
        notes.splice(bestIdx, 1);
        hits++;
        ctx.juice.burst(laneX(lane, ctx.w), ctx.h * strikeFrac, { count: 12, shape: 'note', colors: [PITCHES[lane].col, '#FFFFFF'], speed: 220, size: 12 });
        ctx.juice.popWord('BWAAK!! ♪', laneX(lane, ctx.w), ctx.h * 0.56, PITCHES[lane].col, 26);
        ctx.progress((hits / p.goal) * 100);
        if (hits >= p.goal) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(3, ctx.palette.yellow);
          ctx.complete(true, 145);
        }
        return;
      }

      lockoutT = 0.22;
      missFlashes[lane] = 0.28;
      ctx.sound.bonk();
      ctx.juice.punch(5, 4, 0.03, 7);
      ctx.juice.popWord('MISS!', laneX(lane, ctx.w), ctx.h * 0.62, ctx.palette.magenta, 22);
    }

    return {
      _debugState: () => ({ notes, strikeFrac, hitWindowFrac: p.hitWindowFrac, lockoutT, hits, goal: p.goal, done, won }),
      onPointerDown(x) {
        if (done || lockoutT > 0) return;
        const lane = Math.max(0, Math.min(3, Math.floor((x / Math.max(1, ctx.w)) * 4)));
        squeeze(lane);
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3 };
        if (code in map) squeeze(map[code]);
      },
      update(dt) {
        for (const s of springs) s.step(dt);
        if (lockoutT > 0) lockoutT = Math.max(0, lockoutT - dt);
        for (let i = 0; i < 4; i++) {
          if (missFlashes[i] > 0) missFlashes[i] = Math.max(0, missFlashes[i] - dt);
        }
        if (done) return;

        spawnT -= dt;
        if (spawnT <= 0) {
          let lane = Math.floor(rng() * 4);
          if (p.twist >= 1 && lane === lastLane) {
            lane = (lane + 1 + Math.floor(rng() * 3)) % 4;
          }
          lastLane = lane;
          notes.push({ lane, yFrac: 0.22, hit: false, missed: false });
          const syncopate = p.twist >= 2 && rng() < 0.35 ? 0.78 : 1.0;
          spawnT = p.spawnInterval * syncopate;
        }

        for (let i = notes.length - 1; i >= 0; i--) {
          const nt = notes[i];
          nt.yFrac += p.fallSpeedFrac * dt;
          if (!nt.hit && !nt.missed && nt.yFrac > strikeFrac + p.hitWindowFrac) {
            nt.missed = true;
            missFlashes[nt.lane] = 0.25;
            ctx.juice.popWord('OOPS!', laneX(nt.lane, ctx.w), ctx.h * (strikeFrac + 0.04), ctx.palette.magenta, 18);
          }
          if (nt.yFrac > 0.96) notes.splice(i, 1);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;

        // 1. Grand Symphony Concert Hall Backdrop + Overhead Chandelier Beams
        const hallGrad = g.createLinearGradient(0, 0, 0, h);
        hallGrad.addColorStop(0, '#140826');
        hallGrad.addColorStop(0.45, '#2C124A');
        hallGrad.addColorStop(1, '#120820');
        g.fillStyle = hallGrad;
        g.fillRect(0, 0, w, h);

        // Overhead velvet theater valance & diegetic golden note-pip scoreboard (Zero-Text!)
        g.save();
        g.fillStyle = '#5B112B';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.fillRect(-4, -4, w + 8, 48);
        g.strokeRect(-4, -4, w + 8, 48);
        g.fillStyle = '#F59E0B';
        g.fillRect(0, 40, w, 5);
        const pipGap = Math.min(28, (w - 80) / Math.max(1, p.goal));
        const pStart = w * 0.5 - ((p.goal - 1) * pipGap) * 0.5;
        for (let k = 0; k < p.goal; k++) {
          const px = pStart + k * pipGap;
          const ok = k < hits;
          g.fillStyle = ok ? (won ? ctx.palette.mint : ctx.palette.yellow) : '#26143D';
          g.strokeStyle = ok ? INK : 'rgba(255, 224, 150, 0.30)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(px, 21, ok ? 9.5 : 7.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          if (ok) ctx.scenes.drawCelText(g, '♪', px, 22, 11, INK, 'center', 0);
        }
        g.restore();

        // Flanking gilded concert-hall pipe-organ tubes & crimson side drapes framing the highway!
        g.save();
        for (const side of [-1, 1]) {
          for (let tIdx = 0; tIdx < 3; tIdx++) {
            const px = side < 0 ? 14 + tIdx * 16 : w - 26 - tIdx * 16;
            const ph = h * (0.44 - tIdx * 0.06);
            g.fillStyle = tIdx % 2 === 0 ? '#B45309' : '#D97706';
            g.strokeStyle = INK;
            g.lineWidth = 3;
            g.beginPath();
            g.roundRect(px, 46, 12, ph, [0, 0, 6, 6]);
            g.fill();
            g.stroke();
          }
          // Crimson theater wing curtain along far outer edge
          g.fillStyle = '#6B122A';
          g.beginPath();
          g.moveTo(side < 0 ? 0 : w, 46);
          g.lineTo(side < 0 ? 34 : w - 34, 46);
          g.quadraticCurveTo(side < 0 ? 18 : w - 18, h * 0.36, side < 0 ? 0 : w, h * 0.64);
          g.closePath();
          g.fill();
          g.stroke();
        }
        g.restore();

        // Warm spotlight cone illuminating Maestra Bella at the distant podium
        g.save();
        const beamGrad = g.createLinearGradient(w * 0.5, 44, w * 0.5, h * 0.34);
        beamGrad.addColorStop(0, 'rgba(255, 224, 51, 0.38)');
        beamGrad.addColorStop(1, 'rgba(255, 224, 51, 0)');
        g.fillStyle = beamGrad;
        g.beginPath();
        g.moveTo(w * 0.40, 44);
        g.lineTo(w * 0.60, 44);
        g.lineTo(w * 0.72, h * 0.34);
        g.lineTo(w * 0.28, h * 0.34);
        g.closePath();
        g.fill();
        g.restore();

        // Maestra Bella conducting eagerly at top of the 3/4 rhythm highway (sticker: false!)
        ctx.drawPuppet(g, 'hippo', won ? 'hyped' : lockoutT > 0 ? 'shocked' : 'happy', w * 0.5, h * 0.165, Math.min(96, w * 0.24), {
          sticker: false,
          armWave: t * 14,
        });

        // Brass-trimmed mahogany conductor podium rail separating Bella from the highway head
        g.save();
        g.fillStyle = '#5C1F14';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(w * 0.5 - 64, h * 0.205, 128, 16, 6);
        g.fill();
        g.stroke();
        g.fillStyle = '#F59E0B';
        g.fillRect(w * 0.5 - 58, h * 0.205 + 3, 116, 4);
        g.restore();

        // 2. Pitched 3/4 Perspective Neon Rhythm Highway Descending Toward Foreground Pedestals!
        const hwTopY = h * 0.22;
        const strikeY = h * strikeFrac;
        const hwBotY = h * 0.79;
        const topLeft = laneXAtY(0, 0.22, w) - 24;
        const topRight = laneXAtY(3, 0.22, w) + 24;
        const botLeft = laneXAtY(0, 0.79, w) - 46;
        const botRight = laneXAtY(3, 0.79, w) + 46;

        g.save();
        // Extruded dark stage-highway deck trapezoid
        const deckGrad = g.createLinearGradient(0, hwTopY, 0, hwBotY);
        deckGrad.addColorStop(0, '#1B1136');
        deckGrad.addColorStop(0.55, '#2A1852');
        deckGrad.addColorStop(1, '#180E30');
        g.fillStyle = deckGrad;
        g.strokeStyle = INK;
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(topLeft, hwTopY);
        g.lineTo(topRight, hwTopY);
        g.lineTo(botRight, hwBotY);
        g.lineTo(botLeft, hwBotY);
        g.closePath();
        g.fill();
        g.stroke();

        // Glowing golden outer side rails on the 3/4 highway
        g.strokeStyle = '#F59E0B';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(topLeft, hwTopY); g.lineTo(botLeft, hwBotY);
        g.moveTo(topRight, hwTopY); g.lineTo(botRight, hwBotY);
        g.stroke();

        // Perspective receding horizontal fret bars along highway
        g.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        g.lineWidth = 2;
        for (let r = 1; r <= 6; r++) {
          const frac = Math.pow(r / 6, 1.45);
          const ry = hwTopY + (hwBotY - hwTopY) * frac;
          const lx = topLeft + (botLeft - topLeft) * frac;
          const rx = topRight + (botRight - topRight) * frac;
          g.beginPath();
          g.moveTo(lx, ry);
          g.lineTo(rx, ry);
          g.stroke();
        }

        // 4 Color-Coded Converging Lane Guides & Glowing Foreshortened Strike Receptors!
        for (let i = 0; i < 4; i++) {
          const col = PITCHES[i].col;
          const topX = laneXAtY(i, 0.22, w);
          const botX = laneXAtY(i, strikeFrac, w);
          const hasHotNote = notes.some((n) => !n.hit && n.lane === i && Math.abs(n.yFrac - strikeFrac) <= p.hitWindowFrac);
          const missed = missFlashes[i] > 0;

          // Subtle lane glow strip when hot or missed
          if (hasHotNote || missed) {
            g.fillStyle = missed ? 'rgba(255, 46, 136, 0.24)' : 'rgba(255, 255, 255, 0.14)';
            g.beginPath();
            g.moveTo(topX - 12, hwTopY);
            g.lineTo(topX + 12, hwTopY);
            g.lineTo(botX + 32, strikeY + 14);
            g.lineTo(botX - 32, strikeY + 14);
            g.closePath();
            g.fill();
          }

          // Converging dashed lane string
          g.strokeStyle = col;
          g.globalAlpha = 0.52;
          g.lineWidth = 3;
          g.setLineDash([7, 8]);
          g.beginPath();
          g.moveTo(topX, hwTopY + 4);
          g.lineTo(botX, strikeY);
          g.stroke();
          g.setLineDash([]);
          g.globalAlpha = 1;

          // Foreshortened elliptical strike receptor pad!
          const recR = Math.min(28, w * 0.068);
          if (hasHotNote) {
            g.fillStyle = col;
            g.globalAlpha = 0.34;
            g.beginPath();
            g.ellipse(botX, strikeY, recR + 10 + Math.sin(t * 24) * 3, (recR + 10) * 0.62, 0, 0, Math.PI * 2);
            g.fill();
            g.globalAlpha = 1;
          }
          g.fillStyle = missed ? ctx.palette.magenta : hasHotNote ? col : '#1E1633';
          g.strokeStyle = hasHotNote ? '#FFFFFF' : col;
          g.lineWidth = hasHotNote ? 4.5 : 3.5;
          g.beginPath();
          g.ellipse(botX, strikeY, recR, recR * 0.62, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, missed ? '✖' : '♪', botX, strikeY + 1, 15, hasHotNote && PITCHES[i].darkText ? INK : ctx.palette.cream, 'center', 0);
        }

        // Glowing brass strike threshold bar across highway
        g.strokeStyle = ctx.palette.yellow;
        g.lineWidth = 3.5;
        g.setLineDash([10, 8]);
        g.beginPath();
        g.moveTo(laneXAtY(0, strikeFrac, w) - 38, strikeY);
        g.lineTo(laneXAtY(3, strikeFrac, w) + 38, strikeY);
        g.stroke();
        g.setLineDash([]);
        g.restore();

        // 3. Falling Musical Notes Scaling UP in Z-Depth Down the 3/4 Highway!
        for (const nt of notes) {
          const u = Math.max(0, Math.min(1.2, (nt.yFrac - 0.22) / (strikeFrac - 0.22)));
          const nx = laneXAtY(nt.lane, nt.yFrac, w);
          const ny = h * nt.yFrac;
          const noteR = 13 + u * 11;
          const pitch = PITCHES[nt.lane];
          const inZone = Math.abs(nt.yFrac - strikeFrac) <= p.hitWindowFrac;
          g.save();
          if (inZone) {
            g.strokeStyle = '#FFFFFF';
            g.lineWidth = 4;
            g.beginPath();
            g.arc(nx, ny, noteR + 5, 0, Math.PI * 2);
            g.stroke();
          }
          g.fillStyle = nt.missed ? '#6B5A7A' : pitch.col;
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(nx, ny, noteR, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, nt.lane % 2 === 0 ? '♪' : '♫', nx, ny + 1, Math.round(noteR * 0.95), pitch.darkText ? INK : ctx.palette.cream, 'center', 0);
          g.restore();
        }

        // 4. Foreground Velvet-and-Brass Choir Pedestal Rail & 4 Squeezable Rubber Chickens!
        const railY = h * 0.87;
        g.save();
        g.fillStyle = '#3B1024';
        g.strokeStyle = INK;
        g.lineWidth = 4.5;
        g.fillRect(-4, railY, w + 8, h - railY + 8);
        g.strokeRect(-4, railY, w + 8, h - railY + 8);
        g.fillStyle = '#F59E0B';
        g.fillRect(0, railY + 2, w, 5);
        g.restore();

        for (let i = 0; i < 4; i++) {
          const cx = laneX(i, w);
          const sp = springs[i].v;
          const pt = PITCHES[i];
          const cw = Math.min(68, w * 0.16) * pt.scaleW * (1 + (sp - 1) * 0.18);
          const ch = Math.min(92, w * 0.22) * pt.scaleH * (1 - (sp - 1) * 0.15);

          // 3D Extruded Brass-Trimmed Choir Pedestal Cylinder!
          g.save();
          const pedW = Math.min(72, w * 0.185);
          g.fillStyle = '#251442';
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
          g.beginPath();
          g.roundRect(cx - pedW * 0.5, railY - 4, pedW, h - railY + 4, [10, 10, 0, 0]);
          g.fill();
          g.stroke();
          // Color-coded pedestal top cap ellipse
          g.fillStyle = pt.col;
          g.beginPath();
          g.ellipse(cx, railY - 2, pedW * 0.5, 11, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          // Engraved brass pitch nameplate directly on front skirt of pedestal (no floating comic pill!)
          g.fillStyle = pt.col;
          g.beginPath();
          g.roundRect(cx - 24, h - 30, 48, 22, 6);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, pt.name, cx, h - 18, 12, pt.darkText ? INK : ctx.palette.cream, 'center', 0);
          g.restore();

          // Squeezable Rubber Chicken grounded on pedestal
          ctx.drawProp(g, 'rubberChicken', cx, railY - ch * 0.44, cw, ch, (sp - 1) * 0.12);

          // Matching choir bow-tie collar on chicken neck
          g.save();
          g.fillStyle = pt.col;
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath();
          g.roundRect(cx - 13, railY - ch * 0.38, 26, 9, 4);
          g.fill();
          g.stroke();
          g.restore();
        }

        if (lockoutT > 0) {
          CINE.drawDangerVignette(g, w, h, 0.5, '#FF2E88');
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
