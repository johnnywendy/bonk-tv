import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 16: TURNTABLE SPIN! ("SCRATCH IT!")
 * Spin DJ Nibbles' vinyl turntable to max out studio Crowd Hype!
 * Rebalanced v4: Capped per-second spin gain (no random jiggle exploit!),
 * hype decay at LVL 4+, and DJ Direction Prompts (↻ CW / ↺ REVERSE) + Needle-Skip heat at LVL 6-10!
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
    let reqDir = 1; // +1 = CW, -1 = CCW (enforced when LVL >= 5)
    let flipTimer = p.dirFlipInterval;
    let flipGrace = 0; // 0.32s grace after flip before punishing reverse spin
    let flipWarned = false;
    let needleHeat = 0; // 0..100 (overheat fails at LVL 5+)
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

      // Enforce direction prompt at LVL 5-10 (with 0.32s grace period after a flip)!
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
        if (rDist < 22) return; // Require spinning on the vinyl groove, not dead-center jiggling!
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
        // Refill spin budget strictly by real elapsed time so frame-spamming is impossible!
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
        ctx.scenes.drawPopStage(g, w, h, t);

        const pct = Math.round((hype / p.needed) * 100);
        const warningFlip = ctx.difficulty >= 5 && !done && flipTimer <= 0.45 && flipTimer > 0;
        const dirLabel = ctx.difficulty >= 5 ? (warningFlip ? (reqDir > 0 ? ' • ⚠ FLIPPING ↺' : ' • ⚠ FLIPPING ↻') : reqDir > 0 ? ' • ↻ CW!' : ' • ↺ REV!') : '';
        ctx.scenes.drawComicPill(
          g,
          skipped ? 'NEEDLE SKIP!!' : done ? 'ROOF BLOWN OFF!!' : `HYPE: ${pct}%${dirLabel}`,
          w * 0.5,
          26,
          skipped ? ctx.palette.magenta : done ? ctx.palette.mint : warningFlip ? ctx.palette.tangerine : reqDir < 0 ? ctx.palette.magenta : ctx.palette.yellow,
          skipped || reqDir < 0 || warningFlip ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // Visible Hype & Needle Heat HUD Bar strip!
        const hudW = Math.min(340, w - 28);
        const hudX = (w - hudW) / 2;
        const hudY = 48;
        const showHeat = ctx.difficulty >= 5;
        const hypeW = showHeat ? hudW * 0.58 : hudW;
        g.save();
        // Hype bar
        g.fillStyle = ctx.palette.plum950;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(hudX, hudY, hypeW, 18, 9);
        g.fill();
        g.stroke();
        g.fillStyle = hype >= p.needed ? ctx.palette.mint : ctx.palette.cyan;
        g.beginPath();
        g.roundRect(hudX + 3, hudY + 3, Math.max(0, (hypeW - 6) * (hype / p.needed)), 12, 6);
        g.fill();
        ctx.scenes.drawCelText(g, `⚡ HYPE ${pct}%`, hudX + hypeW * 0.5, hudY + 9, 10, ctx.palette.cream);

        // Needle Heat bar (always visible at LVL 5+, or glowing gauge!)
        if (showHeat) {
          const heatX = hudX + hypeW + 8;
          const heatW = hudW - hypeW - 8;
          const heatFrac = Math.min(1, needleHeat / 100);
          g.fillStyle = ctx.palette.plum950;
          g.strokeStyle = needleHeat > 60 ? ctx.palette.magenta : ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.roundRect(heatX, hudY, heatW, 18, 9);
          g.fill();
          g.stroke();
          g.fillStyle = heatFrac > 0.65 ? ctx.palette.magenta : heatFrac > 0.35 ? ctx.palette.tangerine : ctx.palette.yellow;
          g.beginPath();
          g.roundRect(heatX + 3, hudY + 3, Math.max(0, (heatW - 6) * heatFrac), 12, 6);
          g.fill();
          ctx.scenes.drawCelText(g, `🔥 HEAT ${Math.round(needleHeat)}%`, heatX + heatW * 0.5, hudY + 9, 10, ctx.palette.cream);
        }
        g.restore();

        const ds = deckSpring.v;
        ctx.drawPuppet(g, 'hamster', skipped ? 'shocked' : done ? 'hyped' : pct > 55 ? 'happy' : 'smug', w * 0.5, h * 0.28, Math.min(122, w * 0.27), {
          bob: -Math.abs(Math.sin(t * 12)) * 8,
          armWave: t * 18,
          speech: done ? '' : warningFlip ? 'GET READY TO FLIP!!' : ctx.difficulty >= 5 ? (reqDir > 0 ? 'SPIN ↻ CW!' : '↺ REVERSE!!') : 'SCRATCH IT!!',
          speechSide: 'right',
        });

        const cx = w * 0.5;
        const cy = h * 0.65;
        const deckW = Math.min(340, w - 32);
        const deckH = Math.min(246, h * 0.5);
        const vr = Math.min(deckW * 0.35, deckH * 0.43);

        g.save();
        g.translate(cx, cy);
        g.scale(1 + (ds - 1) * 0.06, 1 - (ds - 1) * 0.05);

        g.fillStyle = ctx.palette.ink;
        g.beginPath();
        g.roundRect(-deckW / 2 + 8, -deckH / 2 + 8, deckW, deckH, 20);
        g.fill();
        g.fillStyle = '#2A1D4B';
        g.strokeStyle = warningFlip && Math.sin(t * 36) > 0 ? ctx.palette.yellow : ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(-deckW / 2, -deckH / 2, deckW, deckH, 20);
        g.fill();
        g.stroke();

        g.save();
        g.translate(-14, 0);
        g.rotate(vinylAngle);
        g.fillStyle = '#151320';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.arc(0, 0, vr, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.14)';
        g.lineWidth = 2;
        for (let r = vr * 0.45; r < vr * 0.92; r += 9) {
          g.beginPath();
          g.arc(0, 0, r, 0, Math.PI * 2);
          g.stroke();
        }
        g.fillStyle = reqDir < 0 ? ctx.palette.magenta : ctx.palette.cyan;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(0, 0, vr * 0.38, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = ctx.palette.yellow;
        g.beginPath();
        g.moveTo(0, -vr * 0.28);
        g.lineTo(vr * 0.24, 0);
        g.lineTo(0, vr * 0.28);
        g.closePath();
        g.fill();
        g.fillStyle = ctx.palette.ink;
        g.beginPath();
        g.arc(0, 0, 7, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Curved Neon ↻ / ↺ Vinyl Rim Arrows!
        if (!done) {
          const arrowDir = warningFlip ? -reqDir : reqDir;
          const arrowCol = warningFlip
            ? (Math.sin(t * 32) > 0 ? ctx.palette.yellow : ctx.palette.tangerine)
            : flipGrace > 0
            ? ctx.palette.mint
            : arrowDir > 0
            ? ctx.palette.cyan
            : ctx.palette.magenta;
          const arcR = vr * 0.72;
          g.save();
          g.translate(-14, 0);
          g.rotate(t * 1.4 * arrowDir);
          for (let k = 0; k < 2; k++) {
            const baseA = k * Math.PI - Math.PI * 0.4;
            const span = 0.95;
            const startA = arrowDir > 0 ? baseA : baseA + span;
            const endA = arrowDir > 0 ? baseA + span : baseA;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 10;
            g.lineCap = 'round';
            g.beginPath();
            g.arc(0, 0, arcR, startA, endA, arrowDir < 0);
            g.stroke();
            g.strokeStyle = arrowCol;
            g.lineWidth = 5;
            g.stroke();

            // Curved arrowhead tangent at endA
            const tipX = Math.cos(endA) * arcR;
            const tipY = Math.sin(endA) * arcR;
            const tang = endA + (arrowDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
            g.fillStyle = arrowCol;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.5;
            g.beginPath();
            g.moveTo(tipX + Math.cos(tang) * 9, tipY + Math.sin(tang) * 9);
            g.lineTo(tipX + Math.cos(tang + 2.35) * 10, tipY + Math.sin(tang + 2.35) * 10);
            g.lineTo(tipX + Math.cos(tang - 2.35) * 10, tipY + Math.sin(tang - 2.35) * 10);
            g.closePath();
            g.fill();
            g.stroke();
          }
          g.restore();
        }

        // Tonearm
        g.strokeStyle = '#E2EAF4';
        g.lineWidth = 7;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(deckW * 0.36, -deckH * 0.34);
        g.lineTo(deckW * 0.26, deckH * 0.14);
        g.lineTo(vr * 0.5, deckH * 0.24);
        g.stroke();
        g.fillStyle = needleHeat > 40 ? ctx.palette.tangerine : ctx.palette.magenta;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(deckW * 0.36, -deckH * 0.34, 14, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // Circular hype meter + flip warning ring
        g.save();
        g.strokeStyle = hype >= p.needed ? ctx.palette.mint : warningFlip ? ctx.palette.tangerine : ctx.palette.yellow;
        g.lineWidth = 7;
        g.beginPath();
        g.arc(cx - 14, cy, vr + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (hype / p.needed));
        g.stroke();
        if (warningFlip) {
          ctx.scenes.drawComicPill(
            g,
            reqDir > 0 ? '⚠ FLIPPING ↺ SOON!' : '⚠ FLIPPING ↻ SOON!',
            cx,
            cy - deckH * 0.5 - 6,
            ctx.palette.tangerine,
            ctx.palette.cream,
            13
          );
        }
        g.restore();

        if (!done) {
          ctx.scenes.drawCelText(
            g,
            ctx.difficulty >= 5
              ? (reqDir > 0 ? 'SPIN ↻ CLOCKWISE!' : 'SPIN ↺ COUNTER-CLOCKWISE!')
              : 'SPIN THE VINYL ↻ IN CIRCLES!',
            w * 0.5,
            h * 0.94,
            15,
            reqDir < 0 ? ctx.palette.magenta : ctx.palette.yellow
          );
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
