import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 38: TIGHTROPE GOAT! ("BALANCE WIRE!")
 * Balance Rocco the Daredevil Goat on a unicycle across a studio high-wire!
 * Tap LEFT or RIGHT side of the screen (or Arrow keys) to counter-tilt against swaying spotlights!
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
    let progressX = 0; // 0..1 across wire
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
          ctx.juice.burst(ctx.w * (0.2 + progressX * 0.6), ctx.h * 0.65, { count: 18, shape: 'star', colors: [ctx.palette.magenta, ctx.palette.yellow], speed: 260, size: 11 });
          ctx.juice.popWord('WHOAAA!! 🐐', ctx.w * 0.5, ctx.h * 0.52, ctx.palette.magenta, 36);
          ctx.complete(false, 0);
          return;
        }
        if (survived >= goalSec) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.sound.crowdCheer();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.burst(ctx.w * 0.8, ctx.h * 0.62, { count: 26, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.mint, ctx.palette.cyan], speed: 320, size: 13 });
          ctx.juice.popWord(zenTime > goalSec * 0.5 ? 'FLAWLESS BALANCE!! 🌟' : 'HIGH-WIRE HERO!! 🐐', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.yellow, 34);
          ctx.complete(true, zenTime > goalSec * 0.5 ? 165 : 145);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawStuntArena(g, w, h, t);

        const activeDir = keys.l ? -1 : keys.r ? 1 : holdDir;
        const inZen = !done && Math.abs(tilt) <= p.maxTilt * 0.35;
        const hint = tilt > 0.2 ? '◀ HOLD / TAP LEFT!' : tilt < -0.2 ? 'HOLD / TAP RIGHT! ▶' : inZen ? '✨ STEADY ZEN BALANCE! ✨' : 'HOLD OR TAP L / R TO BALANCE!';
        ctx.scenes.drawComicPill(
          g,
          fell ? 'SAFETY NET!! 🐐' : won ? 'CIRCUS LEGEND!! 🌟' : hint,
          w * 0.5,
          28,
          fell ? ctx.palette.magenta : won || inZen ? ctx.palette.mint : ctx.palette.yellow,
          fell ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // Sweeping wind streaks visualizing studio gusts!
        g.save();
        const windDir = lastSway >= 0 ? 1 : -1;
        const windAlpha = Math.min(0.55, 0.16 + Math.abs(lastSway) * 0.16);
        g.strokeStyle = `rgba(220, 244, 255, ${windAlpha.toFixed(2)})`;
        g.lineWidth = 3;
        g.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const speed = 220 + (i % 3) * 85;
          const rawX = ((t * speed * windDir + i * 173) % (w + 180) + (w + 180)) % (w + 180) - 90;
          const sy = h * (0.20 + i * 0.09);
          const len = 48 + (i % 3) * 26;
          g.beginPath();
          g.moveTo(rawX, sy);
          g.quadraticCurveTo(rawX + len * 0.5 * windDir, sy - 6, rawX + len * windDir, sy);
          g.stroke();
        }
        g.restore();

        // High-wire steel cable stretching across arena + Right Finish Platform!
        const wy = h * 0.72;
        g.save();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 10;
        g.beginPath();
        g.moveTo(0, wy);
        g.quadraticCurveTo(w * 0.5, wy + 18, w, wy);
        g.stroke();
        g.strokeStyle = '#DCE6F2';
        g.lineWidth = 5;
        g.stroke();
        // Right-side checkered circus finish perch
        g.fillStyle = ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(w * 0.80, wy - 6, w * 0.18, 22, 8);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(g, '🏁', w * 0.89, wy - 20, 18, ctx.palette.yellow);
        g.restore();

        // Rocco on a bright spoked unicycle + flaming balance pole!
        const rx = w * (0.2 + progressX * 0.6);
        const sag = Math.sin(progressX * Math.PI) * 9;
        const ry = wy + sag - 2 + fallY;

        // Visual ±maxTilt danger arc gauge floating above Rocco!
        g.save();
        g.translate(rx, ry - 86);
        const arcR = 86;
        const baseA = -Math.PI / 2;
        // Background track
        g.strokeStyle = 'rgba(18, 12, 30, 0.72)';
        g.lineWidth = 10;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(0, 0, arcR, baseA - p.maxTilt, baseA + p.maxTilt);
        g.stroke();
        // Green center safe zone
        g.strokeStyle = ctx.palette.mint;
        g.lineWidth = 6;
        g.beginPath();
        g.arc(0, 0, arcR, baseA - p.maxTilt * 0.45, baseA + p.maxTilt * 0.45);
        g.stroke();
        // Red danger shoulders at ±maxTilt
        g.strokeStyle = ctx.palette.magenta;
        g.lineWidth = 7;
        g.beginPath();
        g.arc(0, 0, arcR, baseA - p.maxTilt, baseA - p.maxTilt * 0.68);
        g.stroke();
        g.beginPath();
        g.arc(0, 0, arcR, baseA + p.maxTilt * 0.68, baseA + p.maxTilt);
        g.stroke();
        // Live tilt pointer dot on the arc
        const clampedTilt = Math.max(-p.maxTilt, Math.min(p.maxTilt, tilt));
        const px = Math.cos(baseA + clampedTilt) * arcR;
        const py = Math.sin(baseA + clampedTilt) * arcR;
        g.fillStyle = Math.abs(tilt) > p.maxTilt * 0.68 ? ctx.palette.magenta : ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(px, py, 8, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        g.save();
        g.translate(rx, ry);

        // Real spoked rotating unicycle wheel!
        const wheelSpin = progressX * 22 + t * 4;
        g.save();
        g.translate(0, -22);
        // Outer rubber tire
        g.fillStyle = '#1E1B2E';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(0, 0, 24, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        // Bright neon rim
        g.fillStyle = ctx.palette.tangerine;
        g.beginPath();
        g.arc(0, 0, 18, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#2B213A';
        g.beginPath();
        g.arc(0, 0, 14, 0, Math.PI * 2);
        g.fill();
        // Rotating metallic spokes
        g.strokeStyle = '#E2E8F0';
        g.lineWidth = 2;
        for (let s = 0; s < 6; s++) {
          const a = wheelSpin + (s * Math.PI) / 3;
          g.beginPath();
          g.moveTo(Math.cos(a) * -14, Math.sin(a) * -14);
          g.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
          g.stroke();
        }
        // Hub + spinning pedal crank
        g.fillStyle = ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(0, 0, 5.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // Tilting unicycle fork, Rocco, and flaming balance pole!
        g.rotate(tilt);
        // Unicycle seat post & fork
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(0, -22);
        g.lineTo(0, -48);
        g.stroke();
        g.strokeStyle = ctx.palette.cyan;
        g.lineWidth = 4;
        g.stroke();

        // Balance pole
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 10;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-110, -70);
        g.lineTo(110, -70);
        g.stroke();
        g.strokeStyle = ctx.palette.cyan;
        g.lineWidth = 4;
        g.stroke();

        // Animated flaming balance-pole tips!
        for (const tipX of [-110, 110]) {
          const flick = 14 + Math.sin(t * 24 + tipX) * 5;
          g.fillStyle = '#FF5E1A';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(tipX - 9, -70);
          g.quadraticCurveTo(tipX - 11, -70 - flick, tipX, -70 - flick * 1.5);
          g.quadraticCurveTo(tipX + 11, -70 - flick, tipX + 9, -70);
          g.closePath();
          g.fill();
          g.stroke();
          g.fillStyle = ctx.palette.yellow;
          g.beginPath();
          g.moveTo(tipX - 5, -71);
          g.quadraticCurveTo(tipX, -71 - flick * 0.9, tipX + 5, -71);
          g.closePath();
          g.fill();
        }

        ctx.drawPuppet(g, 'goat', fell ? 'shocked' : won ? 'hyped' : Math.abs(tilt) > 0.45 ? 'panic' : 'smug', 0, -82, 108, {
          armWave: t * 14,
          sticker: true,
        });
        g.restore();

        // Glowing active Left / Right tactile HOLD/TAP zone buttons
        if (!done) {
          const lActive = activeDir < 0;
          const rActive = activeDir > 0;
          if (lActive) {
            g.save();
            g.fillStyle = 'rgba(29, 233, 233, 0.22)';
            g.fillRect(0, h - 72, w * 0.48, 72);
            g.restore();
          }
          if (rActive) {
            g.save();
            g.fillStyle = 'rgba(255, 224, 51, 0.22)';
            g.fillRect(w * 0.52, h - 72, w * 0.48, 72);
            g.restore();
          }
          ctx.scenes.drawComicPill(g, '◀ HOLD L', 78, h - 30, lActive ? ctx.palette.mint : ctx.palette.cyan, ctx.palette.ink, lActive ? 15 : 13, 0);
          ctx.scenes.drawComicPill(g, 'HOLD R ▶', w - 78, h - 30, rActive ? ctx.palette.mint : ctx.palette.yellow, ctx.palette.ink, rActive ? 15 : 13, 0);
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
