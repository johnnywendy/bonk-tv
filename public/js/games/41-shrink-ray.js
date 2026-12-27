import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 41: UN-SHRINK ALFONSO! ("STOP AT 100%!")
 * Dr. Squeaks accidentally shrunk Alfonso to bug-size!
 * Tap when the pulsing Size Dial sweeps right into the green 100% zone!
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
    let phase = rng() > 0.5 ? -1.1 : 1.1; // starts off-center
    // Compute initial dial directly from phase to prevent frame-1 teleport!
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
        ctx.juice.burst(ctx.w * 0.65, ctx.h * 0.53, {
          count: exactBullseye ? 30 : 20,
          shape: 'star',
          colors: [ctx.palette.mint, ctx.palette.yellow, ctx.palette.cyan],
          speed: 320,
          size: 13,
        });
        ctx.juice.popWord(exactBullseye ? 'EXACT 100.0%!! 🌟' : '100% ALFONSO!!', ctx.w * 0.5, ctx.h * 0.44, exactBullseye ? ctx.palette.yellow : ctx.palette.mint, 36);
        ctx.progress(100);
        ctx.complete(true, Math.round((1 - err / p.zoneHalfWidth) * 150) + (exactBullseye ? 35 : 0));
      } else {
        won = false;
        resultKind = dial < 0.5 ? 'ant' : 'giant';
        ctx.sound.bonk();
        ctx.juice.hitstop(0.06);
        ctx.juice.punch(0, resultKind === 'giant' ? 18 : 8, 0.1, resultKind === 'giant' ? 20 : 10);
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord(resultKind === 'ant' ? 'TOO TINY!! 🐜' : 'GODZILLA ALPACA!! 🦖', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.magenta, 32);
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
        ctx.scenes.drawChaosLab(g, w, h, t);

        const inZone = !done && Math.abs(dial - 0.5) <= p.zoneHalfWidth;
        const pctSize = Math.round(dial * 200);
        ctx.scenes.drawComicPill(
          g,
          won ? (exactBullseye ? 'EXACT 100.0% LAB GENIUS!! 🌟' : 'NORMAL SIZE RESTORED!!') : done ? (resultKind === 'ant' ? 'MICRO-ALFONSO!! 🐜' : 'MEGA-ALFONSO!! 🦖') : inZone ? '⚡ TAP NOW! 100%! ⚡' : `SIZE DIAL: ${pctSize}%`,
          w * 0.5,
          28,
          won || inZone ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const squeaksX = w * 0.18;
        const alfonsoX = w * 0.65;
        const beamY = h * 0.53;

        // Neon Shrink Ray Beam shooting at Alfonso (with oscillating energy rings)!
        g.save();
        g.strokeStyle = inZone ? ctx.palette.mint : ctx.palette.cyan;
        g.lineWidth = inZone ? 11 : 8;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(squeaksX + 36, beamY);
        g.lineTo(alfonsoX, beamY);
        g.stroke();
        g.strokeStyle = '#FFFFFF';
        g.lineWidth = 3;
        g.stroke();
        for (let r = 0; r < 3; r++) {
          const u = ((t * 2.2 + r / 3) % 1);
          const rx = squeaksX + 42 + (alfonsoX - squeaksX - 60) * u;
          g.strokeStyle = inZone ? ctx.palette.mint : ctx.palette.yellow;
          g.lineWidth = 3;
          g.beginPath();
          g.ellipse(rx, beamY, 6, 15 + u * 10, 0, 0, Math.PI * 2);
          g.stroke();
        }
        g.restore();

        // Dr. Squeaks holding a chunky retro Shrink-O-Matic Ray Gun on the left!
        ctx.drawPuppet(g, 'mouse', won ? 'hyped' : done ? 'shocked' : 'smug', squeaksX, h * 0.56, Math.min(118, w * 0.26), {
          armWave: t * 12,
          sticker: true,
        });
        g.save();
        g.translate(squeaksX + 26, beamY);
        g.fillStyle = '#94A3B8';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath(); g.roundRect(-8, -11, 34, 22, 6); g.fill(); g.stroke();
        // Brass cooling coils + glowing dish nozzle
        g.fillStyle = '#FFE033';
        g.fillRect(6, -13, 6, 26); g.strokeRect(6, -13, 6, 26);
        g.fillStyle = inZone ? ctx.palette.mint : ctx.palette.cyan;
        g.beginPath(); g.ellipse(28, 0, 7, 15, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.restore();

        // Cap Alfonso's max scale on 390px so he never covers Dr. Squeaks!
        const minSize = 36;
        const maxSize = Math.min(220, w * 0.44, h * 0.52);
        const idealSize = minSize + 0.5 * (maxSize - minSize);
        const alSize = Math.max(minSize, Math.min(maxSize, minSize + dial * (maxSize - minSize)));

        // Crisp dashed 100% ideal silhouette target ring around Alfonso!
        g.save();
        const idealR = idealSize * 0.54;
        g.strokeStyle = inZone || won ? ctx.palette.mint : 'rgba(255, 224, 51, 0.85)';
        g.lineWidth = inZone ? 5 : 3.5;
        g.setLineDash([10, 7]);
        g.lineDashOffset = -t * 28;
        g.beginPath();
        g.arc(alfonsoX, beamY, idealR, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        ctx.scenes.drawCelText(g, '100% TARGET', alfonsoX, beamY - idealR - 14, 13, inZone || won ? ctx.palette.mint : ctx.palette.yellow);
        g.restore();

        // Scaling Alfonso with white sticker pop!
        ctx.drawPuppet(g, 'alpaca', won ? 'happy' : done ? 'shocked' : 'panic', alfonsoX, beamY, alSize, {
          armWave: t * 14,
          sticker: true,
          speech: won ? 'FITS GREAT!!' : resultKind === 'ant' ? 'squeak...' : resultKind === 'giant' ? 'ROAAAR!!' : undefined,
        });

        // Comedic magnifying glass around tiny ant-Alfonso OR floor crack lines under Godzilla-Alfonso!
        if (resultKind === 'ant') {
          g.save();
          g.strokeStyle = '#DCE6F2';
          g.lineWidth = 6;
          g.beginPath(); g.arc(alfonsoX, beamY, 44, 0, Math.PI * 2); g.stroke();
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 10;
          g.beginPath(); g.moveTo(alfonsoX + 32, beamY + 32); g.lineTo(alfonsoX + 68, beamY + 68); g.stroke();
          g.restore();
        } else if (resultKind === 'giant') {
          g.save();
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          for (let k = -2; k <= 2; k++) {
            g.beginPath();
            g.moveTo(alfonsoX + k * 24, beamY + alSize * 0.42);
            g.lineTo(alfonsoX + k * 42, beamY + alSize * 0.56);
            g.stroke();
          }
          g.restore();
        }

        // Horizontal Size Dial Bar at bottom!
        const bw = Math.min(340, w - 44);
        const bx = (w - bw) / 2;
        const by = h - 54;
        g.save();
        g.fillStyle = ctx.palette.plum950;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(bx, by, bw, 30, 12);
        g.fill();
        g.stroke();

        // Green 100% sweet spot
        const zx = bx + (0.5 - p.zoneHalfWidth) * bw;
        const zw = p.zoneHalfWidth * 2 * bw;
        g.fillStyle = ctx.palette.mint;
        g.fillRect(zx, by + 4, zw, 22);

        // Center 100% tick mark
        g.fillStyle = '#FFFFFF';
        g.fillRect(bx + bw * 0.5 - 1.5, by + 2, 3, 26);

        // Sweeping needle
        const nx = bx + dial * bw;
        g.fillStyle = ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(nx - 7, by - 6, 14, 42, 6);
        g.fill();
        g.stroke();
        g.restore();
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
