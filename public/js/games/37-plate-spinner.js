import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 37: PLATE SPIN PANIC! ("SPIN PLATES!")
 * 3-6 wobbling porcelain plates spin on tall bamboo poles!
 * Tap or scrub any pole turning red before its plate crashes to the floor!
 */
const scalingSpec = {
  id: 'plate-spinner',
  control: 'plate-spin',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      plateCount: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      drainRate: DS.lerpLvl(l, 0.24, 0.56),
      boostAmt: DS.lerpLvl(l, 0.55, 0.44),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return Math.max(2.1, DS.computeDurationSec(6200, lvl) - 0.35);
  },
};

export const plateSpinner = {
  id: 'plate-spinner',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const plates = Array.from({ length: p.plateCount }, (_, i) => ({
      id: i,
      nx: (i + 0.5) / p.plateCount,
      spin: 0.55 + rng() * 0.35, // 0 = smash!, 1 = full speed
      drainMul: 0.85 + rng() * 0.38,
      scrubCd: 0,
      spring: ctx.spring(1, 320, 12),
    }));
    let survived = 0;
    const goalSec = Math.max(2.1, (ctx.durationSec || 5.8) - 0.35);
    let gustTimer = goalSec * 0.52;
    let gustActiveT = 0;
    let done = false;
    let won = false;
    let broken = false;
    let ufoLaunched = false;
    let raccoonNx = 0.5;
    let targetRaccoonNx = 0.5;
    let raccoonFacingLeft = false;

    function poleX(i, w) {
      return w * (0.08 + plates[i].nx * 0.84);
    }

    function spinPole(idx, fromScrub = false) {
      if (done || !plates[idx]) return;
      const pl = plates[idx];
      if (fromScrub && pl.scrubCd > 0) return;
      pl.spin += p.boostAmt;
      pl.scrubCd = 0.22;
      pl.spring.impulse(9);
      const nextTarget = 0.08 + pl.nx * 0.84;
      raccoonFacingLeft = nextTarget < raccoonNx;
      targetRaccoonNx = nextTarget;

      // OVER-SPIN UFO LAUNCH!! Kills mindless scribble-spam & gives a clear ⚠️ warning before orbiting!
      if (pl.spin > 1.38) {
        done = true;
        broken = true;
        ufoLaunched = true;
        ctx.sound.boing();
        ctx.juice.mangaFlash(2, ctx.palette.cyan);
        ctx.juice.popWord('OVER-SPIN UFO!! 🛸', poleX(idx, ctx.w), ctx.h * 0.34, ctx.palette.magenta, 34);
        ctx.complete(false, 0);
        return;
      }

      ctx.sound.pop(1.0 + Math.min(1, pl.spin) * 0.4);
      ctx.juice.burst(poleX(idx, ctx.w), ctx.h * 0.32, {
        count: 8,
        shape: 'star',
        colors: [pl.spin > 0.95 ? ctx.palette.yellow : ctx.palette.cyan, ctx.palette.yellow],
        speed: 180,
        size: 9,
      });
    }

    return {
      _debugState: () => ({
        plates: plates.map((pl, i) => ({ ...pl, x: poleX(i, ctx.w) })),
        survived,
        goalSec,
        ufoLaunched,
        done,
        won,
      }),
      onPointerDown(x) {
        if (done) return;
        let best = 0;
        let bestD = Infinity;
        for (let i = 0; i < plates.length; i++) {
          const d = Math.abs(x - poleX(i, ctx.w));
          if (d < bestD) { bestD = d; best = i; }
        }
        spinPole(best, false);
      },
      onPointerMove(x, _y, _dx, _dy, down) {
        if (!down || done) return;
        const halfSlot = (ctx.w * 0.84) / (plates.length * 2.2);
        for (let i = 0; i < plates.length; i++) {
          if (Math.abs(x - poleX(i, ctx.w)) < halfSlot) {
            if (plates[i].scrubCd <= 0 && (ctx.difficulty >= 4 || plates[i].spin < 0.88)) {
              spinPole(i, true);
            }
          }
        }
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5 };
        if (code in map && plates[map[code]]) spinPole(map[code], false);
        else if (code === 'Space') {
          let low = 0;
          for (let i = 1; i < plates.length; i++) if (plates[i].spin < plates[low].spin) low = i;
          spinPole(low, false);
        }
      },
      update(dt) {
        for (const pl of plates) {
          pl.spring.step(dt);
          if (pl.scrubCd > 0) pl.scrubCd = Math.max(0, pl.scrubCd - dt);
        }
        raccoonNx += (targetRaccoonNx - raccoonNx) * Math.min(1, dt * 9);
        if (done) return;
        survived += dt;
        ctx.progress(Math.min(98, (survived / goalSec) * 100));

        // Mid-round Studio AC Gust nudges all plates briefly!
        if (gustTimer > 0) {
          gustTimer -= dt;
          if (gustTimer <= 0) {
            gustActiveT = 0.65;
            ctx.juice.popWord('💨 STUDIO AC GUST!!', ctx.w * 0.5, ctx.h * 0.24, ctx.palette.cyan, 24);
          }
        } else if (gustActiveT > 0) {
          gustActiveT = Math.max(0, gustActiveT - dt);
        }

        const gustMul = gustActiveT > 0 ? 1.38 : 1.0;
        let lowestIdx = 0;
        for (let i = 0; i < plates.length; i++) {
          const pl = plates[i];
          pl.spin -= p.drainRate * pl.drainMul * gustMul * dt;
          if (pl.spin < plates[lowestIdx].spin) lowestIdx = i;
          if (pl.spin <= 0) {
            pl.spin = 0;
            done = true;
            broken = true;
            ctx.sound.bonk();
            ctx.juice.burst(poleX(i, ctx.w), ctx.h * 0.55, { count: 16, shape: 'star', colors: ['#FFFFFF', '#E2E8F0', ctx.palette.cyan], speed: 260, size: 10 });
            ctx.juice.mangaFlash(2, ctx.palette.magenta);
            ctx.juice.popWord('CRASH!! 🍽️', poleX(i, ctx.w), ctx.h * 0.5, ctx.palette.magenta, 36);
            ctx.complete(false, 0);
            return;
          }
        }
        if (plates[lowestIdx].spin < 0.42) {
          const panicTarget = 0.08 + plates[lowestIdx].nx * 0.84;
          if (Math.abs(panicTarget - raccoonNx) > 0.02) raccoonFacingLeft = panicTarget < raccoonNx;
          targetRaccoonNx = panicTarget;
        }

        if (survived >= goalSec) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.popWord('VAUDEVILLE PRO!!', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.yellow, 36);
          ctx.complete(true, 145);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawTheaterBalcony(g, w, h, t);

        // Visible comic wind lines during Studio AC Gust!
        if (gustActiveT > 0) {
          g.save();
          g.strokeStyle = 'rgba(29, 233, 233, 0.55)';
          g.lineWidth = 4;
          for (let k = 0; k < 5; k++) {
            const wy = h * (0.24 + k * 0.11);
            const wx = ((t * 520 + k * 140) % (w + 120)) - 60;
            g.beginPath();
            g.moveTo(wx, wy);
            g.lineTo(wx + 72, wy);
            g.stroke();
          }
          g.restore();
        }

        ctx.scenes.drawComicPill(
          g,
          ufoLaunched
            ? 'OVER-SPUN INTO ORBIT!! 🛸'
            : broken
            ? 'PLATE SHATTERED!!'
            : won
            ? 'ZERO CRASHES!!'
            : 'SPIN RED PLATES — DON’T OVER-SPIN!',
          w * 0.5,
          28,
          broken ? ctx.palette.magenta : won ? ctx.palette.mint : ctx.palette.yellow,
          broken ? ctx.palette.cream : ctx.palette.ink,
          13.5
        );

        const racX = w * raccoonNx;
        const racBob = -Math.abs(Math.sin(t * 14)) * 7;
        ctx.drawPuppet(g, 'raccoon', broken ? 'shocked' : won ? 'hyped' : 'panic', racX, h * 0.72 + racBob, Math.min(104, w * 0.24), {
          flipX: raccoonFacingLeft,
          armWave: t * 18,
          sticker: true,
        });

        const poleTop = h * 0.34;
        const poleBot = h * 0.82;
        for (let i = 0; i < plates.length; i++) {
          const pl = plates[i];
          const px = poleX(i, w);
          const sp = pl.spring.v;
          const spDelta = sp - 1;
          const danger = pl.spin < 0.35;
          const overWarn = pl.spin > 0.92;
          const isCrashed = broken && !ufoLaunched && pl.spin <= 0;
          const isUfoPlate = ufoLaunched && pl.spin > 1.2;
          const wobble = (1 - Math.min(1, pl.spin)) * 0.45 * Math.sin(t * (14 + (1 - Math.min(1, pl.spin)) * 18) + pl.id) + (gustActiveT > 0 ? 0.12 : 0);
          const maxSway = plates.length >= 5 && w < 440 ? 14 : 34;
          const tipX = px + Math.max(-maxSway, Math.min(maxSway, wobble * 40));
          const tipY = poleTop - spDelta * 12 - (overWarn ? 12 : 0);

          // Pole color: Crimson for LOW SPIN (TAP!), Electric Cyan/Yellow for OVER-SPIN (STOP!), Bamboo for healthy
          g.save();
          g.strokeStyle = danger ? '#FF2E88' : overWarn ? '#FFE033' : '#D9A760';
          g.lineWidth = 8;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(px, poleBot);
          g.quadraticCurveTo(px + Math.max(-maxSway * 0.6, Math.min(maxSway * 0.6, wobble * 24)), (tipY + poleBot) / 2, tipX, tipY);
          g.stroke();
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.stroke();
          g.restore();

          // UFO Tractor-Beam Glow rising beneath an over-spinning plate!
          if (overWarn || isUfoPlate) {
            g.save();
            const beamGrad = g.createLinearGradient(tipX, tipY - 30, tipX, poleBot);
            beamGrad.addColorStop(0, 'rgba(29, 233, 233, 0.52)');
            beamGrad.addColorStop(1, 'rgba(29, 233, 233, 0.0)');
            g.fillStyle = beamGrad;
            g.beginPath();
            g.moveTo(tipX - 18, tipY - 8);
            g.lineTo(tipX + 18, tipY - 8);
            g.lineTo(px + 32, poleBot);
            g.lineTo(px - 32, poleBot);
            g.closePath();
            g.fill();
            g.restore();
          }

          const baseW = Math.min(86, ((w * 0.86) / plates.length) * 0.88);
          const safeSpDelta = Math.max(-0.55, Math.min(0.65, spDelta));
          const plateW = Math.max(16, baseW * (1 + safeSpDelta * 0.16));
          const plateH = Math.max(10, baseW * 0.48 * (1 - safeSpDelta * 0.12));

          // Animate crashed plate dropping to floor OR over-spun UFO plate blasting upward!
          const drawY = isCrashed
            ? Math.min(poleBot - 10, tipY + 130)
            : isUfoPlate
              ? Math.max(46, tipY - 96 - Math.sin(t * 20) * 6)
              : tipY - 8;
          const drawRot = isCrashed ? 0.65 : isUfoPlate ? Math.sin(t * 28) * 0.14 : wobble;

          ctx.drawProp(g, 'plate', tipX, drawY, plateW, plateH, drawRot);

          g.save();
          g.translate(tipX, drawY);
          g.rotate(drawRot);
          g.strokeStyle = overWarn ? '#FFE033' : danger ? '#FF2E88' : 'rgba(255, 255, 255, 0.85)';
          g.lineWidth = 3;
          g.lineCap = 'round';
          const gleamA = (t * (4 + pl.spin * 14) + pl.id) % (Math.PI * 2);
          g.beginPath();
          g.ellipse(0, -plateH * 0.08, Math.max(4, plateW * 0.38), Math.max(3, plateH * 0.24), 0, gleamA, gleamA + 1.15);
          g.stroke();
          if (pl.spin > 0.55) {
            g.strokeStyle = overWarn ? 'rgba(29, 233, 233, 0.9)' : 'rgba(29, 233, 233, 0.72)';
            g.lineWidth = 2.5;
            g.beginPath();
            g.ellipse(0, -plateH * 0.05, Math.max(5, plateW * 0.52), Math.max(3, plateH * 0.3), 0, gleamA + Math.PI, gleamA + Math.PI + 0.9);
            g.stroke();
          }
          g.restore();

          // Distinct unmistakable overhead cue: "TAP! ↓" for low spin vs "✋ STOP!" for over-spin!
          if (!done) {
            if (overWarn) {
              ctx.scenes.drawCelText(g, '✋ STOP!', px, tipY - 34, 12, '#FFE033');
            } else if (danger) {
              const pulseY = Math.sin(t * 18) * 4;
              ctx.scenes.drawCelText(g, 'TAP! ↓', px, tipY - 32 + pulseY, 12, '#FF2E88');
            }
          }

          // Meter bar with explicit overheat extension cap so LOW vs OVER-SPIN never look alike!
          const mw = Math.min(52, (w * 0.84) / plates.length - 8);
          g.fillStyle = ctx.palette.plum950;
          g.strokeStyle = overWarn ? '#FFE033' : ctx.palette.ink;
          g.lineWidth = 3;
          g.fillRect(px - mw / 2, poleBot + 6, mw, 12);
          g.strokeRect(px - mw / 2, poleBot + 6, mw, 12);
          g.fillStyle = danger ? '#FF2E88' : overWarn ? '#FFE033' : ctx.palette.mint;
          g.fillRect(px - mw / 2 + 2, poleBot + 8, (mw - 4) * Math.min(1, pl.spin), 8);
          if (overWarn) {
            const overFrac = Math.min(1, (pl.spin - 0.92) / 0.46);
            g.fillStyle = '#1DE9E9';
            g.fillRect(px - mw / 2 + 2, poleBot + 2, (mw - 4) * overFrac, 4);
          }
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(!broken, 80);
        }
      },
      destroy() {},
    };
  },
};
