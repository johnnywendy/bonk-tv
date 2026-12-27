import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 04: FROG OPERA! ("CONDUCT!")
 * Expressive Frog Opera singers sit on moonlit lily pads!
 * Tap them in exact numbered order (1 → N) as their throats puff up!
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
    // Shuffle frog order cleanly using seed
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

    // LVL 7+: Add 1 Sleeping Zzz Decoy Frog on an extra pad — waking him cracks the chandelier!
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
      batonAnim = { tx: frog.cx, ty: frog.cy, t: 0.24 };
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
          ctx.juice.popWord('ENCORE!! 🎶', w * 0.5, h * 0.5, ctx.palette.mint, 42);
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
        ctx.scenes.drawOperaPond(g, w, h, t);

        // Ornate Hanging Opera Chandelier (chain, brass arms, 3 candles & crystal drops!)
        const chSway = chandelierShake > 0 ? Math.sin(t * 58) * 0.28 : Math.sin(t * 2.2) * 0.04;
        const chDrop = mistakes >= maxMistakes ? 96 : 0;
        g.save();
        g.translate(w * 0.5, 44 + chDrop);
        g.rotate(chSway);
        if (mistakes < maxMistakes) {
          g.strokeStyle = '#C99A2E';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(0, -48);
          g.lineTo(0, 6);
          g.stroke();
        }
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(-40, 12); g.quadraticCurveTo(0, 28, 40, 12);
        g.stroke();
        g.strokeStyle = mistakes >= 2 ? '#FF85A1' : '#FFE066';
        g.lineWidth = 4;
        g.stroke();
        for (const cxOff of [-36, 0, 36]) {
          g.fillStyle = '#FFFDF5';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2;
          g.fillRect(cxOff - 3.5, 0, 7, 14);
          g.strokeRect(cxOff - 3.5, 0, 7, 14);
          if (mistakes < maxMistakes) {
            g.fillStyle = '#FFE033';
            g.beginPath();
            g.ellipse(cxOff, -4 + Math.sin(t * 16 + cxOff) * 1.5, 3.5, 6, 0, 0, Math.PI * 2);
            g.fill();
          }
        }
        const intact = Math.max(0, maxMistakes - mistakes);
        for (let c = 0; c < intact; c++) {
          const px = (c - 1) * 20;
          g.fillStyle = '#A5F3FC';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(px, 20); g.lineTo(px + 5, 29); g.lineTo(px, 37); g.lineTo(px - 5, 29);
          g.closePath();
          g.fill();
          g.stroke();
        }
        g.restore();

        ctx.scenes.drawComicPill(
          g,
          won
            ? 'STANDING OVATION!!'
            : done
            ? 'CHANDELIER SHATTERED!!'
            : `CONDUCT ${nextNum}/${count} • ${'💎'.repeat(Math.max(0, maxMistakes - mistakes))}`,
          w * 0.5,
          26,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const totalSlots = frogs.length;
        const compact = w < 560 || totalSlots >= 5;
        const positions = [];
        let rows = 1;
        if (compact) {
          const cols = totalSlots >= 5 ? 3 : 2;
          rows = Math.ceil(totalSlots / cols);
          const ySlots = rows === 1 ? [0.62] : rows === 2 ? [0.46, 0.76] : [0.36, 0.59, 0.81];
          for (let i = 0; i < totalSlots; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const rowCount = row === rows - 1 ? totalSlots - row * cols : cols;
            const xFrac = (col + 1) / (rowCount + 1);
            const yFrac = ySlots[Math.min(row, ySlots.length - 1)];
            positions.push([w * (0.1 + xFrac * 0.8), h * yFrac]);
          }
        } else {
          for (let i = 0; i < totalSlots; i++) {
            const xFrac = (i + 0.5) / totalSlots;
            const arcY = Math.sin(xFrac * Math.PI) * 0.08;
            positions.push([w * (0.08 + xFrac * 0.84), h * (0.64 - arcY)]);
          }
        }

        const frogSize = rows >= 3
          ? (w < 460 ? 72 : 88)
          : totalSlots >= 5
          ? (w < 460 ? 84 : 104)
          : compact
          ? 102
          : Math.min(134, w * 0.18);

        for (let i = 0; i < frogs.length; i++) {
          const f = frogs[i];
          const [fx, fy] = positions[i];
          f.cx = fx;
          f.cy = fy;
          const isNext = !done && !f.decoy && f.seqNum === nextNum;
          const hideCue = pCfg.hideFutureNums && !ctx.isPreRoll && !done && !f.sung;
          const sp = f.spring.v;
          const bob = Math.sin(t * (isNext && !hideCue ? 10 : 3.5) + i) * (isNext && !hideCue ? 7 : 3);

          if ((isNext && !hideCue) || f.sung) {
            g.save();
            g.fillStyle = f.sung ? 'rgba(46, 232, 158, 0.16)' : 'rgba(255, 224, 51, 0.22)';
            g.beginPath();
            g.moveTo(fx - 18, 0);
            g.lineTo(fx + 18, 0);
            g.lineTo(fx + 76, fy + 48);
            g.lineTo(fx - 76, fy + 48);
            g.closePath();
            g.fill();
            g.restore();
          }

          g.save();
          g.translate(fx, fy + frogSize * 0.38);
          g.fillStyle = f.decoy ? '#475569' : f.sung ? ctx.palette.mint : '#2BB673';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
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
          });

          // Sleeping Decoy Frog: closed sleeping eyelids, blue nightcap & pulsing snore bubble!
          if (f.decoy && f.wrongFlash <= 0) {
            g.save();
            g.fillStyle = '#38764B';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.6;
            for (const side of [-1, 1]) {
              g.beginPath();
              g.arc(fx + side * frogSize * 0.18, fy + bob - frogSize * 0.14, frogSize * 0.11, 0, Math.PI * 2);
              g.fill();
              g.stroke();
              g.beginPath();
              g.arc(fx + side * frogSize * 0.18, fy + bob - frogSize * 0.14, frogSize * 0.07, 0.15, Math.PI - 0.15);
              g.stroke();
            }
            g.fillStyle = '#3B82F6';
            g.beginPath();
            g.moveTo(fx - frogSize * 0.22, fy + bob - frogSize * 0.24);
            g.quadraticCurveTo(fx + frogSize * 0.05, fy + bob - frogSize * 0.56, fx + frogSize * 0.32, fy + bob - frogSize * 0.28);
            g.closePath();
            g.fill();
            g.stroke();
            g.fillStyle = '#FFFFFF';
            g.beginPath();
            g.arc(fx + frogSize * 0.34, fy + bob - frogSize * 0.26, frogSize * 0.07, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            const sbR = frogSize * (0.08 + 0.03 * Math.sin(t * 4));
            g.fillStyle = 'rgba(186, 230, 253, 0.72)';
            g.beginPath();
            g.arc(fx + frogSize * 0.12, fy + bob + frogSize * 0.06, sbR, 0, Math.PI * 2);
            g.fill();
            g.stroke();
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
            g.fill();
            g.stroke();
            g.restore();
          }

          const badgeY = fy - frogSize * 0.56 + bob;
          f.badgeY = badgeY;
          const hideNum = hideCue && f.seqNum > nextNum;
          g.save();
          g.fillStyle = f.decoy ? '#1E293B' : f.sung ? ctx.palette.mint : isNext ? ctx.palette.yellow : '#2E2052';
          g.strokeStyle = f.decoy ? '#EF4444' : ctx.palette.ink;
          g.lineWidth = 4;
          const br = isNext ? 21 + Math.sin(t * 12) * 2.5 : 17;
          g.beginPath();
          g.arc(fx, badgeY, br, 0, Math.PI * 2);
          g.fill();
          g.stroke();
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

        // Animated Maestro Conductor's Baton swooshing toward each tapped frog!
        if (batonAnim) {
          const pB = 1 - batonAnim.t / 0.24;
          const bx0 = w * 0.5;
          const by0 = h + 12;
          const tipX = bx0 + (batonAnim.tx - bx0) * Math.min(1, pB * 1.5);
          const tipY = by0 + (batonAnim.ty - by0) * Math.min(1, pB * 1.5) - Math.sin(pB * Math.PI) * 36;
          g.save();
          g.globalAlpha = Math.max(0.15, 1 - pB * 0.7);
          g.lineCap = 'round';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 10;
          g.beginPath(); g.moveTo(bx0, by0); g.lineTo(tipX, tipY); g.stroke();
          g.strokeStyle = '#FFFDF5';
          g.lineWidth = 5;
          g.stroke();
          g.fillStyle = ctx.palette.yellow;
          g.beginPath(); g.arc(tipX, tipY, 7, 0, Math.PI * 2); g.fill();
          g.restore();
        }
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
