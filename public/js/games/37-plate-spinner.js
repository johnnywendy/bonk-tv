import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 37: PLATE SPIN PANIC! ("SPIN PLATES!")
 * Perspective: 3/4 Vaudeville Stage Apron Diorama — pleated crimson stage curtains, overhead AC vent,
 * perspective wooden stage planks with recessed brass pole sockets & wobbling porcelain plates.
 * Tap or scrub poles turning red before they crash — DON'T over-spin them into UFO orbit!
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
      spin: 0.55 + rng() * 0.35,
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
        const INK = ctx.palette.ink;
        const stageTop = h * 0.65;
        const apronY = h * 0.88;

        // 1. VAUDEVILLE VELVET CURTAIN BACKDROP + OVERHEAD STUDIO AC VENT + CHASE VALANCE!
        g.save();
        const curtBg = g.createLinearGradient(0, 0, 0, stageTop);
        curtBg.addColorStop(0, '#38091E');
        curtBg.addColorStop(0.55, '#6B1234');
        curtBg.addColorStop(1, '#3D0B20');
        g.fillStyle = curtBg;
        g.fillRect(0, 0, w, h);

        // Soft vertical pleated velvet folds
        for (let i = 0; i < 9; i++) {
          const fx = (w / 9) * i;
          g.fillStyle = i % 2 === 0 ? 'rgba(255, 100, 145, 0.14)' : 'rgba(18, 4, 14, 0.24)';
          g.fillRect(fx, 0, w / 9, stageTop);
        }
        // Warm overhead spotlight cone pool onto stage center
        const spot = g.createLinearGradient(w * 0.5, 0, w * 0.5, stageTop + 80);
        spot.addColorStop(0, 'rgba(255, 244, 175, 0.26)');
        spot.addColorStop(1, 'rgba(255, 244, 175, 0)');
        g.fillStyle = spot;
        g.beginPath();
        g.moveTo(w * 0.24, 0);
        g.lineTo(w * 0.76, 0);
        g.lineTo(w * 0.96, stageTop + 80);
        g.lineTo(w * 0.04, stageTop + 80);
        g.closePath();
        g.fill();

        // Gilded scalloped theater valance along very top edge + gold tassel border + CH 88 medallion!
        g.fillStyle = '#881337';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(-4, 0);
        g.lineTo(w + 4, 0);
        g.lineTo(w + 4, 28);
        for (let s = 4; s >= 0; s--) {
          const x1 = (w / 5) * (s + 1);
          const x0 = (w / 5) * s;
          g.quadraticCurveTo((x0 + x1) * 0.5, 42, x0, 28);
        }
        g.closePath();
        g.fill();
        g.stroke();
        // Gold scallop edge trim
        g.strokeStyle = '#FACC15';
        g.lineWidth = 3;
        g.beginPath();
        for (let s = 0; s < 5; s++) {
          const x0 = (w / 5) * s;
          const x1 = (w / 5) * (s + 1);
          if (s === 0) g.moveTo(x0, 27);
          g.quadraticCurveTo((x0 + x1) * 0.5, 41, x1, 27);
        }
        g.stroke();
        // Ornate brass CH 88 Vaudeville Valance Crest centered at top
        g.fillStyle = '#240B22';
        g.strokeStyle = '#FACC15';
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(w * 0.5 - 52, 6, 104, 24, 12);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(g, '★ STAGE 88 ★', w * 0.5, 18.5, 10.5, '#FDE047', 'center');

        // Glowing brass wall sconces flanking upper curtain wings
        for (const sx of [w - 30, 30]) {
          if (sx === 30) continue; // AC vent occupies upper-left
          g.fillStyle = 'rgba(253, 224, 71, 0.22)';
          g.beginPath();
          g.arc(sx, 64, 20, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#FEF08A';
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(sx, 64, 7, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }

        // Diegetic Mounted Studio AC Duct Vent on upper-left wall (rattles during Studio AC Gust!)
        const acX = 16 + (gustActiveT > 0 ? Math.sin(t * 50) * 3 : 0);
        const acY = 50;
        g.fillStyle = gustActiveT > 0 ? '#38BDF8' : '#475569';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(acX, acY, 58, 30, 6);
        g.fill();
        g.stroke();
        g.strokeStyle = '#0F172A';
        g.lineWidth = 2;
        for (let l = 0; l < 3; l++) {
          g.beginPath();
          g.moveTo(acX + 7, acY + 8 + l * 7);
          g.lineTo(acX + 36, acY + 8 + l * 7);
          g.stroke();
        }
        ctx.scenes.drawCelText(g, 'AC', acX + 46, acY + 15.5, 9, gustActiveT > 0 ? '#FFFFFF' : '#7DD3FC', 'center');
        g.restore();

        // Visible comic wind streaks during Studio AC Gust!
        if (gustActiveT > 0) {
          g.save();
          g.strokeStyle = 'rgba(29, 233, 233, 0.65)';
          g.lineWidth = 4;
          g.lineCap = 'round';
          for (let k = 0; k < 5; k++) {
            const wy = h * (0.22 + k * 0.11);
            const wx = ((t * 520 + k * 140) % (w + 120)) - 60;
            g.beginPath();
            g.moveTo(wx, wy);
            g.lineTo(wx + 74, wy);
            g.stroke();
          }
          g.restore();
        }

        // 2. 3/4 PERSPECTIVE WOODEN VAUDEVILLE STAGE APRON + FOOTLIGHTS + INTEGRATED SURVIVAL RAIL!
        g.fillStyle = '#5B3016';
        g.fillRect(0, stageTop, w, h - stageTop);
        CINE.drawPerspectiveFloor(g, {
          x0: -60,
          x1: w + 60,
          topY: stageTop,
          botY: apronY,
          topInset: 44,
          cols: 7,
          rows: 4,
          topColor: '#CE8640',
          botColor: '#8B4A1C',
          seamColor: 'rgba(18, 12, 24, 0.34)',
        });
        CINE.drawCutawaySlab(g, 0, apronY, w, h - apronY, {
          topColor: '#B46930',
          beamColor: '#4A2410',
          joistColor: '#2B1308',
        });
        // Warm glowing brass footlights along the stage apron lip!
        g.save();
        for (let f = 0; f < 6; f++) {
          const fx = w * (0.09 + f * 0.164);
          g.fillStyle = '#334155';
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(fx, apronY + 2, 9, Math.PI, 0);
          g.fill();
          g.stroke();
          g.fillStyle = '#FEF08A';
          g.beginPath();
          g.arc(fx, apronY, 4.5, 0, Math.PI * 2);
          g.fill();
        }
        // Brass Vaudeville Act Survival Progress Bar built right into the stage apron front!
        const barW = Math.min(240, w * 0.66);
        const barX = (w - barW) * 0.5;
        const barY = apronY + 18;
        g.fillStyle = '#140C1E';
        g.strokeStyle = won ? ctx.palette.mint : broken ? ctx.palette.magenta : '#FACC15';
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(barX, barY, barW, 16, 8);
        g.fill();
        g.stroke();
        const progF = won ? 1 : Math.min(1, survived / goalSec);
        g.fillStyle = broken ? ctx.palette.magenta : ctx.palette.mint;
        g.beginPath();
        g.roundRect(barX + 3, barY + 3, (barW - 6) * progF, 10, 5);
        g.fill();
        g.restore();

        // 3. SCRAMBLING RACCOON PERFORMER BEHIND THE BAMBOO POLES (sticker: false, grounded shadow!)
        const racX = w * raccoonNx;
        const racBob = -Math.abs(Math.sin(t * 14)) * 7;
        CINE.drawGroundedShadow(g, racX, h * 0.76, 36, 9, 0.38);
        ctx.drawPuppet(g, 'raccoon', broken ? 'shocked' : won ? 'hyped' : 'panic', racX, h * 0.71 + racBob, Math.min(104, w * 0.24), {
          flipX: raccoonFacingLeft,
          armWave: t * 18,
          sticker: false,
        });

        // 4. STAGGERED BAMBOO POLES IN BRASS FLOOR SOCKETS + SPINNING PORCELAIN PLATES!
        const poleTop = h * 0.34;
        const poleBot = h * 0.81;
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
          const ctrlX = px + Math.max(-maxSway * 0.6, Math.min(maxSway * 0.6, wobble * 24));
          const ctrlY = (tipY + poleBot) * 0.5;

          CINE.drawGroundedShadow(g, tipX, poleBot + 2, 22, 6, 0.26);

          g.save();
          g.fillStyle = danger ? '#EF4444' : overWarn ? '#FACC15' : '#D4AF37';
          g.strokeStyle = INK;
          g.lineWidth = 3;
          g.beginPath();
          g.ellipse(px, poleBot + 1, 14, 6, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          // Segmented flexing bamboo pole with authentic dark bamboo joint nodes!
          g.strokeStyle = INK;
          g.lineWidth = 11;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(px, poleBot);
          g.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
          g.stroke();
          g.strokeStyle = danger ? '#FF2E88' : overWarn ? '#FFE033' : '#D9A760';
          g.lineWidth = 6.5;
          g.stroke();
          // Bamboo joint ring notches along quadratic curve
          g.strokeStyle = 'rgba(18, 16, 26, 0.55)';
          g.lineWidth = 2.5;
          for (let j = 1; j <= 4; j++) {
            const u = j / 5;
            const inv = 1 - u;
            const jx = inv * inv * px + 2 * inv * u * ctrlX + u * u * tipX;
            const jy = inv * inv * poleBot + 2 * inv * u * ctrlY + u * u * tipY;
            g.beginPath();
            g.moveTo(jx - 4.5, jy);
            g.lineTo(jx + 4.5, jy);
            g.stroke();
          }
          g.restore();

          // UFO Tractor-Beam Glow rising beneath an over-spinning plate!
          if (overWarn || isUfoPlate) {
            g.save();
            const beamGrad = g.createLinearGradient(tipX, tipY - 30, tipX, poleBot);
            beamGrad.addColorStop(0, 'rgba(29, 233, 233, 0.55)');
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
            g.strokeStyle = overWarn ? 'rgba(29, 233, 233, 0.92)' : 'rgba(29, 233, 233, 0.72)';
            g.lineWidth = 2.5;
            g.beginPath();
            g.ellipse(0, -plateH * 0.05, Math.max(5, plateW * 0.52), Math.max(3, plateH * 0.3), 0, gleamA + Math.PI, gleamA + Math.PI + 0.9);
            g.stroke();
          }
          g.restore();

          // Unmistakable overhead action cue for critical low spin vs over-spin!
          if (!done) {
            if (overWarn) {
              ctx.scenes.drawCelText(g, '✋ STOP!', px, tipY - 34, 12, '#FFE033', 'center');
            } else if (danger) {
              const pulseY = Math.sin(t * 18) * 4;
              ctx.scenes.drawCelText(g, 'TAP! ↓', px, tipY - 32 + pulseY, 12, '#FF2E88', 'center');
            }
          }

          // Compact spin gauge recessed cleanly right below each brass socket!
          const mw = Math.min(52, (w * 0.84) / plates.length - 8);
          g.save();
          g.fillStyle = '#181028';
          g.strokeStyle = overWarn ? '#FFE033' : INK;
          g.lineWidth = 3;
          g.beginPath();
          g.roundRect(px - mw / 2, poleBot + 9, mw, 11, 5);
          g.fill();
          g.stroke();
          g.fillStyle = danger ? '#FF2E88' : overWarn ? '#FFE033' : ctx.palette.mint;
          g.beginPath();
          g.roundRect(px - mw / 2 + 2, poleBot + 11, (mw - 4) * Math.min(1, pl.spin), 7, 3);
          g.fill();
          if (overWarn) {
            const overFrac = Math.min(1, (pl.spin - 0.92) / 0.46);
            g.fillStyle = '#1DE9E9';
            g.fillRect(px - mw / 2 + 2, poleBot + 5, (mw - 4) * overFrac, 4);
          }
          g.restore();
        }

        if (broken) {
          CINE.drawDangerVignette(g, w, h, 0.6, '255, 46, 136');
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
