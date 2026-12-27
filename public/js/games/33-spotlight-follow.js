import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 33: FOLLOW THE DIVA! ("TRACK KOKO!")
 * Drag the heavy studio spotlight beam continuously onto Diva Koko as she sprints
 * and moonwalks across the Broadway stage!
 * LVL 9-10 Twist: A mischievous decoy silhouette double crosses stage!
 */
const scalingSpec = {
  id: 'spotlight-follow',
  control: 'beam-track',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      moveSpeedFrac: DS.lerpLvl(l, 0.24, 0.62),
      beamRRef: DS.lerpLvl(l, 108, 66),
      fillRate: DS.lerpLvl(l, 42, 64),
      decayRate: DS.lerpLvl(l, 8, 22),
      hasDecoy: l >= 7,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 100 / p.fillRate;
  },
};

export const spotlightFollow = {
  id: 'spotlight-follow',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let divaX = ctx.w * 0.62;
    let divaY = ctx.h * 0.56;
    let beamX = ctx.w * 0.22;
    let beamY = ctx.h * 0.42;
    let fingerPos = null;
    let vx = (rng() > 0.5 ? 1 : -1) * ctx.w * p.moveSpeedFrac;
    let vy = (rng() - 0.5) * ctx.h * p.moveSpeedFrac * 0.5;
    let decoyX = ctx.w * 0.24;
    let decoyDir = 1;
    let decoyWarnCd = 0;
    let poseTimer = 1.25;
    let poseActiveT = 0;
    let meter = 0;
    let wasOnDiva = false;
    let nextChime = 25;
    let done = false;
    let won = false;
    const keys = { l: false, r: false, u: false, d: false };

    function moveBeam(x, y, e) {
      const yOff = ctx.touchYOffset ? ctx.touchYOffset(e, 38) : 0;
      beamX = Math.max(30, Math.min(ctx.w - 30, x));
      beamY = Math.max(48, Math.min(ctx.h - 40, y + yOff));
      fingerPos = yOff !== 0 ? { x, y } : null;
    }

    return {
      _debugState: () => ({ divaX, divaY, beamX, beamY, meter, poseActiveT, done, won }),
      onPointerDown(x, y, e) { moveBeam(x, y, e); },
      onPointerMove(x, y, _dx, _dy, down, e) {
        if (down || !e || e.pointerType !== 'touch') moveBeam(x, y, e);
      },
      onPointerUp() { fingerPos = null; },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = true;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = true;
        if (code === 'ArrowUp' || code === 'KeyW') keys.u = true;
        if (code === 'ArrowDown' || code === 'KeyS') keys.d = true;
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = false;
        if (code === 'ArrowUp' || code === 'KeyW') keys.u = false;
        if (code === 'ArrowDown' || code === 'KeyS') keys.d = false;
      },
      update(dt, t, w, h) {
        if (done) return;
        const kSpd = w * 0.85;
        if (keys.l) beamX = Math.max(40, beamX - kSpd * dt);
        if (keys.r) beamX = Math.min(w - 40, beamX + kSpd * dt);
        if (keys.u) beamY = Math.max(60, beamY - kSpd * dt);
        if (keys.d) beamY = Math.min(h - 60, beamY + kSpd * dt);

        // Koko dramatic VOGUE Pose-Freeze burst (pauses briefly for 2.2x spotlight bonus!)
        if (poseActiveT > 0) {
          poseActiveT = Math.max(0, poseActiveT - dt);
        } else {
          poseTimer -= dt;
          if (poseTimer <= 0) {
            poseActiveT = 0.65;
            poseTimer = 1.65;
            ctx.juice.popWord('✨ VOGUE 2×!!', divaX, divaY - 56, ctx.palette.yellow, 24);
          } else {
            divaX += vx * dt;
            divaY += vy * dt + Math.sin(t * 5) * 35 * dt;
          }
        }
        if (divaX < w * 0.14 || divaX > w * 0.86) vx *= -1;
        if (divaY < h * 0.34 || divaY > h * 0.72) vy *= -1;
        divaX = Math.max(w * 0.14, Math.min(w * 0.86, divaX));
        divaY = Math.max(h * 0.34, Math.min(h * 0.72, divaY));

        if (p.hasDecoy) {
          decoyWarnCd = Math.max(0, decoyWarnCd - dt);
          decoyX += decoyDir * w * p.moveSpeedFrac * 1.05 * dt;
          if (decoyX < w * 0.16 || decoyX > w * 0.84) decoyDir *= -1;
        }

        const beamR = p.beamRRef * Math.max(0.75, DS.viewportScale(w, h).s);
        const onDiva = Math.hypot(beamX - divaX, beamY - divaY) <= beamR;
        const onDecoy = p.hasDecoy && !onDiva && Math.hypot(beamX - decoyX, beamY - h * 0.62) <= beamR * 0.85;

        if (onDiva) {
          if (!wasOnDiva) ctx.sound.pop(1.35);
          const mult = poseActiveT > 0 ? 2.15 : 1.0;
          meter = Math.min(100, meter + p.fillRate * mult * dt);
          if (meter >= nextChime && nextChime < 100) {
            ctx.sound.combo(Math.round(nextChime / 12));
            nextChime += 25;
          }
          if (meter >= 100) {
            done = true;
            won = true;
            ctx.sound.trumpetFanfare();
            ctx.juice.mangaFlash(3, ctx.palette.yellow);
            ctx.juice.popWord('STARLIGHT!! ✨', divaX, divaY - 40, ctx.palette.yellow, 36);
            ctx.complete(true, 145);
          }
        } else if (onDecoy) {
          // Shining spotlight on the trash-panda decoy drains ratings & triggers comedy boo!
          meter = Math.max(0, meter - (p.decayRate + 26) * dt);
          if (decoyWarnCd <= 0) {
            decoyWarnCd = 0.7;
            ctx.sound.bonk();
            ctx.juice.popWord('WRONG STAR!! 🦝', decoyX, h * 0.50, ctx.palette.magenta, 24);
          }
        } else {
          meter = Math.max(0, meter - p.decayRate * dt);
          if (meter < nextChime - 30) nextChime = Math.max(25, nextChime - 25);
        }
        wasOnDiva = onDiva;
        ctx.progress(meter);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawTheaterBalcony(g, w, h, t);
        const beamR = p.beamRRef * Math.max(0.75, DS.viewportScale(w, h).s);
        const onDiva = Math.hypot(beamX - divaX, beamY - divaY) <= beamR;
        const onDecoy = p.hasDecoy && !onDiva && Math.hypot(beamX - decoyX, beamY - h * 0.62) <= beamR * 0.85;

        g.save();
        const rigX = w * 0.5 + (beamX - w * 0.5) * 0.22;
        const rigY = -8;
        const coneGrad = g.createLinearGradient(rigX, rigY, beamX, beamY);
        coneGrad.addColorStop(0, onDecoy ? 'rgba(255,46,136,0.38)' : onDiva ? 'rgba(180, 255, 224, 0.34)' : 'rgba(255, 240, 150, 0.24)');
        coneGrad.addColorStop(1, onDecoy ? 'rgba(255,46,136,0.14)' : onDiva ? 'rgba(46, 232, 158, 0.14)' : 'rgba(255, 224, 51, 0.08)');
        g.fillStyle = coneGrad;
        g.beginPath();
        g.moveTo(rigX - 18, rigY);
        g.lineTo(rigX + 18, rigY);
        g.lineTo(beamX + beamR * 0.96, beamY);
        g.lineTo(beamX - beamR * 0.96, beamY);
        g.closePath();
        g.fill();
        g.restore();

        if (!won) {
          g.save();
          const grad = g.createRadialGradient(beamX, beamY, beamR * 0.55, beamX, beamY, beamR * 1.45);
          grad.addColorStop(0, 'rgba(255, 240, 150, 0.14)');
          grad.addColorStop(0.75, 'rgba(18, 10, 32, 0.55)');
          grad.addColorStop(1, 'rgba(12, 6, 24, 0.88)');
          g.fillStyle = grad;
          g.fillRect(0, 0, w, h);
          g.restore();
        }

        // Active mischievous Raccoon Decoy (LVL 7+)!
        if (p.hasDecoy) {
          g.save();
          g.globalAlpha = onDecoy ? 1 : 0.72;
          ctx.drawPuppet(g, 'raccoon', onDecoy ? 'hyped' : 'smug', decoyX, h * 0.62, 108, {
            flipX: decoyDir < 0,
            armWave: t * 14,
            label: onDecoy ? 'EW!! NO!' : 'DECOY',
          });
          g.restore();
        }

        const speechSide = divaX > w * 0.62 ? 'left' : 'right';
        ctx.drawPuppet(g, 'cockatoo', won || poseActiveT > 0 ? 'hyped' : onDiva ? 'happy' : 'panic', divaX, divaY, Math.min(132, w * 0.28), {
          flipX: vx < 0,
          bob: poseActiveT > 0 ? -12 : -Math.abs(Math.sin(t * 10)) * 10,
          rot: poseActiveT > 0 ? 0.14 : 0,
          armWave: t * 14,
          speech: poseActiveT > 0 ? 'POSE 2×!!' : onDiva ? 'DARLING!!' : 'LIGHT ME!!',
          speechSide,
          sticker: true,
        });

        if (fingerPos && !done) {
          g.save();
          g.strokeStyle = 'rgba(255, 255, 255, 0.75)';
          g.lineWidth = 3;
          g.setLineDash([6, 5]);
          g.beginPath();
          g.moveTo(fingerPos.x, fingerPos.y);
          g.lineTo(beamX, beamY + beamR * 0.9);
          g.stroke();
          g.setLineDash([]);
          g.fillStyle = ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(fingerPos.x, fingerPos.y, 12, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }

        g.save();
        g.strokeStyle = onDecoy ? ctx.palette.magenta : onDiva ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = onDiva ? 5 : 3.5;
        g.beginPath();
        g.arc(beamX, beamY, beamR, 0, Math.PI * 2);
        g.stroke();

        const ringR = beamR + 9;
        g.strokeStyle = 'rgba(18, 12, 30, 0.65)';
        g.lineWidth = 7;
        g.beginPath();
        g.arc(beamX, beamY, ringR, 0, Math.PI * 2);
        g.stroke();

        if (meter > 0.5) {
          const startA = -Math.PI / 2;
          const endA = startA + (meter / 100) * Math.PI * 2;
          g.strokeStyle = onDecoy ? ctx.palette.magenta : onDiva ? ctx.palette.mint : ctx.palette.yellow;
          g.lineWidth = 5;
          g.lineCap = 'round';
          g.beginPath();
          g.arc(beamX, beamY, ringR, startA, endA);
          g.stroke();
        }
        g.restore();

        ctx.scenes.drawComicPill(
          g,
          won ? 'BROADWAY LEGEND!!' : onDecoy ? 'EW!! WRONG STAR!!' : poseActiveT > 0 ? `✨ VOGUE 2×: ${Math.round(meter)}%` : `SPOTLIGHT: ${Math.round(meter)}%`,
          w * 0.5,
          28,
          won || onDiva ? ctx.palette.mint : onDecoy ? ctx.palette.magenta : ctx.palette.yellow,
          onDecoy ? ctx.palette.cream : ctx.palette.ink,
          14
        );
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(meter >= 100, 0);
        }
      },
      destroy() {},
    };
  },
};
