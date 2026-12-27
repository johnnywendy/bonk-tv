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
    let reqDir = 1; // +1 = CW, -1 = CCW (enforced when LVL >= 6)
    let flipTimer = p.dirFlipInterval;
    let needleHeat = 0; // 0..100 (overheat fails at LVL 6+)
    let spinBudget = p.maxGainPerSec * 0.16;
    let lastAngle = null;
    let lastScratchSfx = 0;
    let done = false;
    let skipped = false;
    const deckSpring = ctx.spring(1, 320, 12);

    function applySpin(signedRad, w, h) {
      if (done) return;
      const mag = Math.min(0.55, Math.abs(signedRad));
      if (mag < 0.025) return;
      const dir = signedRad >= 0 ? 1 : -1;
      vinylAngle += signedRad;

      // Enforce direction prompt at LVL 5-10!
      if (ctx.difficulty >= 5 && dir !== reqDir) {
        needleHeat = Math.min(100, needleHeat + mag * p.wrongDirPenalty);
        hype = Math.max(0, hype - mag * 6);
        ctx.sound.bonk();
        ctx.juice.popWord('WRONG WAY!!', w * 0.5, h * 0.46, ctx.palette.magenta, 24);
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
      needleHeat = Math.max(0, needleHeat - allowed * 1.4);

      hype = Math.min(p.needed, hype + allowed);
      ctx.progress((hype / p.needed) * 100);
      deckSpring.impulse(2.0);

      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (now - lastScratchSfx > 105) {
        lastScratchSfx = now;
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

    return {
      _debugState: () => ({ hype, needed: p.needed, reqDir, needleHeat, done, skipped }),
      onPointerDown(x, y) {
        const cx = ctx.w * 0.5 - 14;
        const cy = ctx.h * 0.64;
        lastAngle = Math.atan2(y - cy, x - cx);
      },
      onPointerMove(x, y, dx, dy, down) {
        if (!down || done) return;
        const cx = ctx.w * 0.5 - 14;
        const cy = ctx.h * 0.64;
        const rDist = Math.hypot(x - cx, y - cy);
        if (rDist < 16) return; // Require spinning on the vinyl groove, not dead-center jiggling!
        const a = Math.atan2(y - cy, x - cx);
        if (lastAngle !== null) {
          let da = a - lastAngle;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          const cross = (x - cx) * dy - (y - cy) * dx;
          const linSigned = Math.sign(cross || dx || reqDir) * Math.hypot(dx, dy) * 0.008;
          const signed = Math.abs(da) >= Math.abs(linSigned) ? da : linSigned;
          applySpin(signed, ctx.w, ctx.h);
        }
        lastAngle = a;
      },
      onPointerUp() { lastAngle = null; },
      onKeyDown(code) {
        if (code === 'ArrowRight' || code === 'KeyD') applySpin(0.38, ctx.w, ctx.h);
        else if (code === 'ArrowLeft' || code === 'KeyA') applySpin(-0.38, ctx.w, ctx.h);
        else if (code === 'Space' || code === 'Enter') applySpin(reqDir * 0.36, ctx.w, ctx.h);
      },
      update(dt) {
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

        if (ctx.difficulty >= 5) {
          flipTimer -= dt;
          if (flipTimer <= 0) {
            reqDir = -reqDir;
            flipTimer = p.dirFlipInterval;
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
        const dirLabel = ctx.difficulty >= 5 ? (reqDir > 0 ? ' • ↻ CW!' : ' • ↺ REVERSE!') : '';
        ctx.scenes.drawComicPill(
          g,
          skipped ? 'NEEDLE SKIP!!' : done ? 'ROOF BLOWN OFF!!' : `HYPE: ${pct}%${dirLabel}`,
          w * 0.5,
          30,
          skipped ? ctx.palette.magenta : done ? ctx.palette.mint : reqDir < 0 ? ctx.palette.magenta : ctx.palette.yellow,
          skipped || reqDir < 0 ? ctx.palette.cream : ctx.palette.ink,
          15
        );

        const ds = deckSpring.v;
        ctx.drawPuppet(g, 'hamster', skipped ? 'shocked' : done ? 'hyped' : pct > 55 ? 'happy' : 'smug', w * 0.5, h * 0.27, Math.min(130, w * 0.28), {
          bob: -Math.abs(Math.sin(t * 12)) * 10,
          armWave: t * 18,
          speech: done ? '' : ctx.difficulty >= 5 ? (reqDir > 0 ? 'SPIN ↻ CW!' : '↺ REVERSE!!') : 'SCRATCH IT!!',
          speechSide: 'right',
        });

        const cx = w * 0.5;
        const cy = h * 0.64;
        const deckW = Math.min(340, w - 32);
        const deckH = Math.min(250, h * 0.52);
        const vr = Math.min(deckW * 0.36, deckH * 0.44);

        g.save();
        g.translate(cx, cy);
        g.scale(1 + (ds - 1) * 0.06, 1 - (ds - 1) * 0.05);

        g.fillStyle = ctx.palette.ink;
        g.beginPath();
        g.roundRect(-deckW / 2 + 8, -deckH / 2 + 8, deckW, deckH, 20);
        g.fill();
        g.fillStyle = '#2A1D4B';
        g.strokeStyle = ctx.palette.ink;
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

        // Circular hype meter
        g.save();
        g.strokeStyle = hype >= p.needed ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = 7;
        g.beginPath();
        g.arc(cx - 14, cy, vr + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (hype / p.needed));
        g.stroke();
        g.restore();

        if (!done) {
          ctx.scenes.drawCelText(
            g,
            ctx.difficulty >= 5 ? (reqDir > 0 ? 'SPIN ↻ CLOCKWISE!' : 'SPIN ↺ COUNTER-CLOCKWISE!') : 'SPIN THE VINYL IN CIRCLES!',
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
