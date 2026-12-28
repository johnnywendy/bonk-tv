import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 04: FROG OPERA! ("CONDUCT!")
 * PERSPECTIVE: FIRST-PERSON POV (Maestro Conductor's Podium Facing Moonlit Amphitheater!)
 * Stand behind your mahogany music stand & open musical score looking out across a
 * terraced moonlit lily-pad opera pond framed by velvet proscenium curtains & a swaying
 * crystal chandelier (3 crystal prisms = 3 lives!). Tap frogs 1 → N as your POV baton sweeps!
 */
const scalingSpec = {
  id: 'frog-choir',
  control: 'sequence',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      count: DS.stepLvl(l, [3, 3, 4, 4, 5, 5, 5, 6, 6, 7]),
      hideFutureNums: l >= 9,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).count * 0.25;
  },
};

export const frogChoir = {
  id: 'frog-choir',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const count = pCfg.count;
    const order = Array.from({ length: count }, (_, i) => i);
    let s = ctx.seed || 42;
    for (let i = order.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const j = s % (i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }

    const frogs = Array.from({ length: count }, (_, slot) => ({
      slot,
      seqNum: order.indexOf(slot) + 1,
      decoy: false,
      sung: false,
      wrongFlash: 0,
      spring: ctx.spring(1, 320, 11),
      cx: 0,
      cy: 0,
    }));

    if (ctx.difficulty >= 7) {
      frogs.push({
        slot: count,
        seqNum: -1,
        decoy: true,
        sung: false,
        wrongFlash: 0,
        spring: ctx.spring(1, 320, 11),
        cx: 0,
        cy: 0,
      });
    }

    let nextNum = 1;
    let mistakes = 0;
    const maxMistakes = 3;
    let chandelierShake = 0;
    let batonAnim = null;
    let done = false;
    let won = false;
    const notes = ['DO!!', 'RE!!', 'MI!!', 'FA!!', 'SOL!!', 'LA!!', 'BRAVO!!'];

    function hitFrog(frog, w, h) {
      if (done || frog.sung) return;
      batonAnim = { tx: frog.cx, ty: frog.cy, t: 0.26 };
      if (!frog.decoy && frog.seqNum === nextNum) {
        frog.sung = true;
        frog.spring.impulse(9);
        ctx.sound.combo(nextNum * 2);
        ctx.juice.hitstop(0.04);
        ctx.juice.punch(0, -10, 0.06, 9);
        ctx.juice.ring(frog.cx, frog.cy, ctx.palette.yellow, 110);
        ctx.juice.burst(frog.cx, frog.cy - 20, {
          count: 14,
          shape: 'note',
          colors: [ctx.palette.yellow, ctx.palette.cyan, ctx.palette.magenta, ctx.palette.mint],
          speed: 250,
          size: 13,
        });
        ctx.juice.popWord(notes[nextNum - 1], frog.cx, frog.cy - 54, ctx.palette.yellow, 32);
        nextNum++;
        ctx.progress(((nextNum - 1) / count) * 100);

        if (nextNum > count) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.yellow);
          ctx.juice.popWord('ENCORE!! 🎶', w * 0.5, h * 0.48, ctx.palette.mint, 42);
          ctx.complete(true, 130);
        }
      } else {
        frog.wrongFlash = 0.55;
        mistakes += 1;
        chandelierShake = 0.55;
        ctx.sound.bonk();
        ctx.juice.punch(10, 6, 0.05, 10);
        ctx.juice.popWord(
          frog.decoy ? 'SHHH!! SLEEPING!! 💤' : mistakes >= maxMistakes ? 'CRASH!! 💎' : 'FLAT!! CRACK!!',
          frog.cx,
          frog.cy - 44,
          ctx.palette.magenta,
          26
        );
        if (mistakes >= maxMistakes) {
          done = true;
          won = false;
          ctx.juice.mangaFlash(2, ctx.palette.magenta);
          ctx.complete(false, 0);
        }
      }
    }

    return {
      _debugState: () => ({ frogs, nextNum, count, mistakes, done, won }),
      onPointerDown(x, y) {
        if (done) return;
        let best = null;
        let bestD = 78;
        for (const f of frogs) {
          if (f.sung) continue;
          const dBody = Math.hypot(x - f.cx, y - f.cy);
          const dBadge = Math.hypot(x - f.cx, y - (f.badgeY ?? f.cy));
          const d = Math.min(dBody, dBadge);
          if (d < bestD) {
            bestD = d;
            best = f;
          }
        }
        if (best) hitFrog(best, ctx.w, ctx.h);
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5, Digit7: 6 };
        if (code in map && frogs[map[code]]) hitFrog(frogs[map[code]], ctx.w, ctx.h);
        else if (code === 'Space') {
          const target = frogs.find((f) => !f.decoy && f.seqNum === nextNum);
          if (target) hitFrog(target, ctx.w, ctx.h);
        }
      },
      update(dt) {
        if (chandelierShake > 0) chandelierShake = Math.max(0, chandelierShake - dt);
        if (batonAnim) {
          batonAnim.t -= dt;
          if (batonAnim.t <= 0) batonAnim = null;
        }
        for (const f of frogs) {
          f.spring.step(dt);
          if (f.wrongFlash > 0) f.wrongFlash = Math.max(0, f.wrongFlash - dt);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const pondHorizonY = Math.round(h * 0.25);

        // 1. Starry Moonlit Opera Amphitheater Night Sky + Distant Cypress & Arch Silhouettes!
        g.save();
        const skyGrad = g.createLinearGradient(0, 0, 0, pondHorizonY);
        skyGrad.addColorStop(0, '#090B21');
        skyGrad.addColorStop(1, '#1E1B4B');
        g.fillStyle = skyGrad;
        g.fillRect(0, 0, w, pondHorizonY + 12);

        // Luminous full harvest moon & soft moonbeam glow
        const moonX = w * 0.78;
        const moonY = Math.max(46, pondHorizonY * 0.45);
        const mGlow = g.createRadialGradient(moonX, moonY, 8, moonX, moonY, 68);
        mGlow.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
        mGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
        g.fillStyle = mGlow;
        g.beginPath(); g.arc(moonX, moonY, 68, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#FEF08A';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath(); g.arc(moonX, moonY, 24, 0, Math.PI * 2); g.fill(); g.stroke();

        // Twinkling fireflies/stars across sky
        for (let st = 0; st < 16; st++) {
          const sx = ((st * 97 + 23) % (w - 40)) + 20;
          const sy = ((st * 43 + 12) % Math.max(30, pondHorizonY - 26)) + 10;
          g.fillStyle = st % 3 === 0 ? '#FDE047' : '#E0F2FE';
          g.globalAlpha = 0.4 + Math.abs(Math.sin(t * 2.5 + st)) * 0.55;
          g.beginPath(); g.arc(sx, sy, 2, 0, Math.PI * 2); g.fill();
        }
        g.globalAlpha = 1;

        // Distant silhouetted stone opera garden balustrade along far pond shore
        g.fillStyle = '#151232';
        g.fillRect(0, pondHorizonY - 14, w, 18);
        g.fillStyle = '#251E4D';
        for (let bx = 14; bx < w; bx += 28) {
          g.fillRect(bx, pondHorizonY - 24, 10, 14);
        }
        g.restore();

        // 2. Deep Moonlit Emerald Opera Pond with Receding Water Reflections!
        g.save();
        const pondGrad = g.createLinearGradient(0, pondHorizonY, 0, h);
        pondGrad.addColorStop(0, '#0D293E');
        pondGrad.addColorStop(0.5, '#0F3C4C');
        pondGrad.addColorStop(1, '#082030');
        g.fillStyle = pondGrad;
        g.fillRect(0, pondHorizonY, w, h - pondHorizonY);

        // Shimmering moon reflection bands across water depth
        g.fillStyle = 'rgba(254, 240, 138, 0.14)';
        for (let r = 0; r < 6; r++) {
          const ry = pondHorizonY + 14 + r * 32;
          const rw = 30 + r * 14 + Math.sin(t * 3 + r) * 8;
          g.beginPath();
          g.ellipse(moonX - r * 10, ry, rw, 4, 0, 0, Math.PI * 2);
          g.fill();
        }
        // Subtle terraced amphitheater water depth ripples
        g.strokeStyle = 'rgba(125, 211, 252, 0.12)';
        g.lineWidth = 2;
        for (let ar = 1; ar <= 3; ar++) {
          g.beginPath();
          g.ellipse(w * 0.5, pondHorizonY + ar * (h * 0.19), w * (0.34 + ar * 0.12), 18 + ar * 8, 0, 0, Math.PI);
          g.stroke();
        }
        // Floating pink lotus blossoms & cattail reeds tucked cleanly along pond edges!
        for (const [lx, ly] of [[44, h * 0.50], [w - 46, h * 0.56], [52, h * 0.74]]) {
          g.save();
          g.translate(lx, ly + Math.sin(t * 2.5 + lx) * 2.5);
          g.fillStyle = '#15803D';
          g.beginPath(); g.ellipse(0, 4, 16, 7, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#F472B6';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2;
          for (const pa of [-0.6, 0, 0.6]) {
            g.beginPath(); g.ellipse(Math.sin(pa) * 6, -2, 5, 9, pa, 0, Math.PI * 2); g.fill(); g.stroke();
          }
          g.fillStyle = '#FEF08A';
          g.beginPath(); g.arc(0, -1, 3.5, 0, Math.PI * 2); g.fill();
          g.restore();
        }
        g.restore();

        // 3. Ornate Velvet Proscenium Side Curtains + Scalloped Top Opera Valance!
        g.save();
        for (const side of [-1, 1]) {
          const xEdge = side < 0 ? 0 : w;
          g.fillStyle = '#7F1D1D';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(xEdge, 0);
          g.lineTo(xEdge - side * 44, 0);
          g.quadraticCurveTo(xEdge - side * 18, h * 0.36, xEdge - side * 26, h * 0.72);
          g.lineTo(xEdge, h * 0.85);
          g.closePath();
          g.fill();
          g.stroke();
          g.strokeStyle = '#FACC15';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(xEdge, h * 0.34);
          g.lineTo(xEdge - side * 24, h * 0.38);
          g.stroke();
        }
        // Scalloped crimson top opera curtain valance with golden tassel fringe!
        const swags = 5;
        const swagW = w / swags;
        for (let sw = 0; sw < swags; sw++) {
          const sx = sw * swagW;
          g.fillStyle = '#991B1B';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(sx, -2);
          g.lineTo(sx + swagW, -2);
          g.quadraticCurveTo(sx + swagW * 0.5, 24, sx, -2);
          g.fill();
          g.stroke();
          g.strokeStyle = '#FACC15';
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(sx + 6, 4);
          g.quadraticCurveTo(sx + swagW * 0.5, 20, sx + swagW - 6, 4);
          g.stroke();
        }
        g.restore();

        // 4. Ornate Swinging Opera Chandelier (3 Crystal Prisms = 3 Lives — Zero Top Text Pill!)
        const chSway = chandelierShake > 0 ? Math.sin(t * 58) * 0.28 : Math.sin(t * 2.2) * 0.04;
        const chDrop = mistakes >= maxMistakes ? 96 : 0;
        g.save();
        g.translate(w * 0.5, 46 + chDrop);
        g.rotate(chSway);
        if (mistakes < maxMistakes) {
          g.strokeStyle = '#C99A2E';
          g.lineWidth = 4;
          g.beginPath(); g.moveTo(0, -48); g.lineTo(0, 6); g.stroke();
        }
        if (mistakes < maxMistakes) {
          const chGlow = g.createRadialGradient(0, 8, 6, 0, 8, 66);
          chGlow.addColorStop(0, 'rgba(255, 224, 120, 0.42)');
          chGlow.addColorStop(1, 'rgba(255, 224, 120, 0)');
          g.fillStyle = chGlow;
          g.beginPath(); g.arc(0, 8, 66, 0, Math.PI * 2); g.fill();
        }
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 9;
        g.beginPath(); g.moveTo(-48, 12); g.quadraticCurveTo(0, 30, 48, 12); g.stroke();
        g.strokeStyle = mistakes >= 2 ? '#FF85A1' : '#FFE066';
        g.lineWidth = 4.5;
        g.stroke();
        for (const cxOff of [-42, 0, 42]) {
          g.fillStyle = '#FFFDF5';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2;
          g.fillRect(cxOff - 3.5, -2, 7, 15);
          g.strokeRect(cxOff - 3.5, -2, 7, 15);
          if (mistakes < maxMistakes) {
            g.fillStyle = '#FFE033';
            g.beginPath();
            g.ellipse(cxOff, -6 + Math.sin(t * 16 + cxOff) * 1.5, 4, 7, 0, 0, Math.PI * 2);
            g.fill();
          }
        }
        const intact = Math.max(0, maxMistakes - mistakes);
        for (let c = 0; c < intact; c++) {
          const px = (c - 1) * 24;
          g.fillStyle = '#A5F3FC';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(px, 22); g.lineTo(px + 6, 32); g.lineTo(px, 42); g.lineTo(px - 6, 32);
          g.closePath();
          g.fill();
          g.stroke();
        }
        g.restore();

        // 5. Terraced Perspective Lily-Pad Frog Choir (scaled naturally by row depth!)
        const totalSlots = frogs.length;
        const compact = w < 560 || totalSlots >= 5;
        const positions = [];
        let rows = 1;
        if (compact) {
          const cols = totalSlots >= 5 ? 3 : 2;
          rows = Math.ceil(totalSlots / cols);
          const ySlots = rows === 1 ? [0.56] : rows === 2 ? [0.41, 0.68] : [0.34, 0.54, 0.74];
          for (let i = 0; i < totalSlots; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const rowCount = row === rows - 1 ? totalSlots - row * cols : cols;
            const xFrac = (col + 1) / (rowCount + 1);
            const yFrac = ySlots[Math.min(row, ySlots.length - 1)];
            positions.push([w * (0.12 + xFrac * 0.76), h * yFrac, row]);
          }
        } else {
          for (let i = 0; i < totalSlots; i++) {
            const xFrac = (i + 0.5) / totalSlots;
            const arcY = Math.sin(xFrac * Math.PI) * 0.08;
            positions.push([w * (0.10 + xFrac * 0.80), h * (0.58 - arcY), 0]);
          }
        }

        const baseFrogSize = rows >= 3
          ? (w < 460 ? 70 : 86)
          : totalSlots >= 5
          ? (w < 460 ? 82 : 102)
          : compact
          ? 100
          : Math.min(130, w * 0.18);

        for (let i = 0; i < frogs.length; i++) {
          const f = frogs[i];
          const [fx, fy, row] = positions[i];
          f.cx = fx;
          f.cy = fy;
          const depthScale = rows > 1 ? 0.88 + (row / Math.max(1, rows - 1)) * 0.22 : 1;
          const frogSize = baseFrogSize * depthScale;
          const isNext = !done && !f.decoy && f.seqNum === nextNum;
          const hideCue = pCfg.hideFutureNums && !ctx.isPreRoll && !done && !f.sung;
          const sp = f.spring.v;
          const bob = Math.sin(t * (isNext && !hideCue ? 10 : 3.5) + i) * (isNext && !hideCue ? 7 : 3);

          if ((isNext && !hideCue) || f.sung) {
            g.save();
            const spotGrad = g.createLinearGradient(fx, 12, fx, fy + 48);
            spotGrad.addColorStop(0, f.sung ? 'rgba(46, 232, 158, 0)' : 'rgba(255, 224, 51, 0)');
            spotGrad.addColorStop(1, f.sung ? 'rgba(46, 232, 158, 0.26)' : 'rgba(255, 224, 51, 0.34)');
            g.fillStyle = spotGrad;
            g.beginPath();
            g.moveTo(fx - 14, 12); g.lineTo(fx + 14, 12);
            g.lineTo(fx + frogSize * 0.72, fy + 44); g.lineTo(fx - frogSize * 0.72, fy + 44);
            g.closePath();
            g.fill();
            g.restore();
          }

          g.save();
          g.translate(fx, fy + frogSize * 0.38);
          g.strokeStyle = 'rgba(186, 230, 253, 0.32)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.ellipse(0, 4, frogSize * 0.68 + Math.sin(t * 3 + i) * 4, frogSize * 0.27, 0, 0, Math.PI * 2);
          g.stroke();

          g.fillStyle = f.decoy ? '#475569' : f.sung ? ctx.palette.mint : '#2BB673';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.ellipse(0, 0, frogSize * 0.58, frogSize * 0.22, 0, 0.22, Math.PI * 2 - 0.18);
          g.lineTo(0, 0);
          g.closePath();
          g.fill();
          g.stroke();
          g.restore();

          const expr = f.wrongFlash > 0 ? 'shocked' : f.sung ? 'hyped' : f.decoy ? 'idle' : isNext && !hideCue ? 'happy' : 'idle';
          ctx.drawPuppet(g, 'frog', expr, fx, fy + bob, frogSize, {
            sx: 1 + (sp - 1) * 0.14,
            sy: 1 - (sp - 1) * 0.1,
            armWave: f.sung ? t * 14 : isNext && !hideCue ? t * 8 : 0,
            sticker: false,
          });

          if (f.decoy && f.wrongFlash <= 0) {
            g.save();
            g.fillStyle = '#38764B';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.6;
            for (const side of [-1, 1]) {
              g.beginPath();
              g.arc(fx + side * frogSize * 0.18, fy + bob - frogSize * 0.14, frogSize * 0.11, 0, Math.PI * 2);
              g.fill(); g.stroke();
              g.beginPath();
              g.arc(fx + side * frogSize * 0.18, fy + bob - frogSize * 0.14, frogSize * 0.07, 0.15, Math.PI - 0.15);
              g.stroke();
            }
            g.fillStyle = '#3B82F6';
            g.beginPath();
            g.moveTo(fx - frogSize * 0.22, fy + bob - frogSize * 0.24);
            g.quadraticCurveTo(fx + frogSize * 0.05, fy + bob - frogSize * 0.56, fx + frogSize * 0.32, fy + bob - frogSize * 0.28);
            g.closePath();
            g.fill(); g.stroke();
            g.fillStyle = '#FFFFFF';
            g.beginPath();
            g.arc(fx + frogSize * 0.34, fy + bob - frogSize * 0.26, frogSize * 0.07, 0, Math.PI * 2);
            g.fill(); g.stroke();
            const sbR = frogSize * (0.08 + 0.03 * Math.sin(t * 4));
            g.fillStyle = 'rgba(186, 230, 253, 0.72)';
            g.beginPath();
            g.arc(fx + frogSize * 0.12, fy + bob + frogSize * 0.06, sbR, 0, Math.PI * 2);
            g.fill(); g.stroke();
            g.restore();
          }

          if (isNext && !hideCue) {
            const puffR = frogSize * 0.145 + Math.sin(t * 14) * (frogSize * 0.045);
            const sacY = fy + frogSize * 0.17 + bob;
            g.save();
            g.fillStyle = '#FF75A0';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3.2;
            g.beginPath();
            g.ellipse(fx, sacY, puffR * 1.15, puffR * 0.88, 0, 0, Math.PI * 2);
            g.fill(); g.stroke();
            g.restore();
          }

          const badgeY = fy - frogSize * 0.54 + bob;
          f.badgeY = badgeY;
          const hideNum = hideCue && f.seqNum > nextNum;
          g.save();
          g.fillStyle = f.decoy ? '#1E293B' : f.sung ? ctx.palette.mint : isNext ? ctx.palette.yellow : '#2E2052';
          g.strokeStyle = f.decoy ? '#EF4444' : ctx.palette.ink;
          g.lineWidth = 4;
          const br = isNext ? 21 + Math.sin(t * 12) * 2.5 : 17;
          g.beginPath();
          g.arc(fx, badgeY, br, 0, Math.PI * 2);
          g.fill(); g.stroke();
          ctx.scenes.drawCelText(
            g,
            f.decoy ? '💤' : f.sung ? '♪' : hideNum ? '?' : String(f.seqNum),
            fx,
            badgeY + 1,
            isNext ? 21 : 17,
            f.sung || isNext ? ctx.palette.ink : ctx.palette.cream
          );
          g.restore();
        }

        // 6. EXTREME FOREGROUND FIRST-PERSON POV: Mahogany Conductor's Music Stand & Ivory Baton!
        const standTopY = h - 78;
        g.save();
        g.fillStyle = '#4A2411';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(w * 0.14, h + 6);
        g.lineTo(w * 0.22, standTopY);
        g.lineTo(w * 0.78, standTopY);
        g.lineTo(w * 0.86, h + 6);
        g.closePath();
        g.fill();
        g.stroke();

        // Open cream parchment opera score pages bathed in warm brass lamp light!
        g.fillStyle = '#FEFCE8';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(w * 0.23, h + 2); g.lineTo(w * 0.27, standTopY + 10);
        g.lineTo(w * 0.50, standTopY + 15); g.lineTo(w * 0.73, standTopY + 10);
        g.lineTo(w * 0.77, h + 2);
        g.closePath();
        g.fill();
        g.stroke();
        // Warm golden lamp glow pool washing down across the sheet music
        const lampGlow = g.createRadialGradient(w * 0.5, standTopY + 12, 8, w * 0.5, standTopY + 26, 92);
        lampGlow.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
        lampGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
        g.fillStyle = lampGlow;
        g.fillRect(w * 0.24, standTopY + 10, w * 0.52, 68);
        // Musical staff lines + crisp drawn quarter-notes!
        g.strokeStyle = 'rgba(30, 27, 46, 0.38)';
        g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(w * 0.5, standTopY + 15); g.lineTo(w * 0.5, h); g.stroke();
        for (let ln = 0; ln < 4; ln++) {
          const ly = standTopY + 26 + ln * 11;
          g.beginPath(); g.moveTo(w * 0.28, ly); g.lineTo(w * 0.47, ly + 2); g.stroke();
          g.beginPath(); g.moveTo(w * 0.53, ly + 2); g.lineTo(w * 0.72, ly); g.stroke();
        }
        g.fillStyle = '#1E1B2E';
        for (const [nx, ny] of [[w * 0.33, standTopY + 36], [w * 0.41, standTopY + 46], [w * 0.58, standTopY + 38], [w * 0.65, standTopY + 48]]) {
          g.beginPath(); g.ellipse(nx, ny, 4.5, 3, -0.3, 0, Math.PI * 2); g.fill();
          g.fillRect(nx + 3, ny - 13, 2, 13);
        }
        // Brass music-stand reading lamp
        g.fillStyle = '#F59E0B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(w * 0.5 - 32, standTopY - 8, 64, 14, 7);
        g.fill();
        g.stroke();
        g.restore();

        // Foreground POV Maestro's Ivory Baton & Gloved Hand extending off bottom-right edge!
        const nextTarget = frogs.find((f) => !f.decoy && f.seqNum === nextNum);
        const handX = w * 0.84;
        const handY = h - 18 + Math.sin(t * 5) * 4;
        let tipX = nextTarget ? w * 0.62 + (nextTarget.cx - w * 0.5) * 0.22 : w * 0.56;
        let tipY = nextTarget ? h - 132 + Math.sin(t * 6) * 10 : h - 120;
        if (batonAnim) {
          const pB = 1 - batonAnim.t / 0.26;
          const reach = Math.sin(pB * Math.PI);
          tipX = handX + (batonAnim.tx - handX) * (0.45 + reach * 0.52);
          tipY = handY + (batonAnim.ty - handY) * (0.45 + reach * 0.52) - reach * 28;
        }
        g.save();
        g.lineCap = 'round';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 10;
        g.beginPath(); g.moveTo(handX - 6, handY - 10); g.lineTo(tipX, tipY); g.stroke();
        g.strokeStyle = '#FFFDF5';
        g.lineWidth = 5;
        g.stroke();
        g.fillStyle = ctx.palette.yellow;
        g.beginPath(); g.arc(tipX, tipY, 6.5, 0, Math.PI * 2); g.fill();
        g.restore();

        CINE.drawPOVGlove(g, handX, handY, {
          scale: 1.05,
          rot: -0.45,
          pose: 'grab',
          gloveColor: '#FFFDF7',
          cuffColor: '#FFE033',
          sleeveColor: '#1E1B2E',
        });
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(nextNum > count, 0);
        }
      },
      destroy() {},
    };
  },
};
