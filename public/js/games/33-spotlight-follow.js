import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 33: FOLLOW THE DIVA! ("TRACK KOKO!")
 * Perspective: High-Angle Catwalk Follow-Spot Operator POV peering through twin iron follow-spot
 * steering handles onto an angled Broadway wooden stage beneath a dusty volumetric beam cone.
 * LVL 7-10 Twist: Mischievous Raccoon decoy crosses stage!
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
        const INK = ctx.palette.ink;
        const beamR = p.beamRRef * Math.max(0.75, DS.viewportScale(w, h).s);
        const onDiva = Math.hypot(beamX - divaX, beamY - divaY) <= beamR;
        const onDecoy = p.hasDecoy && !onDiva && Math.hypot(beamX - decoyX, beamY - h * 0.62) <= beamR * 0.85;

        // 1. HIGH-ANGLE CATWALK VIEW DOWN ONTO BROADWAY STAGE & BACKSTAGE CURTAINS!
        g.save();
        // Rear velvet grand backdrop behind stage
        const backGrad = g.createLinearGradient(0, 0, 0, h * 0.34);
        backGrad.addColorStop(0, '#1B071C');
        backGrad.addColorStop(1, '#581234');
        g.fillStyle = backGrad;
        g.fillRect(0, 0, w, h);
        // Vertical pleated velvet curtain folds
        for (let i = 0; i < 10; i++) {
          const cx = (w / 10) * i;
          g.fillStyle = i % 2 === 0 ? 'rgba(255, 80, 130, 0.14)' : 'rgba(18, 4, 16, 0.25)';
          g.fillRect(cx, 0, w / 10, h * 0.32);
        }
        // Gold bottom velvet border trim
        g.fillStyle = '#D4AF37';
        g.fillRect(0, h * 0.30, w, 6);
        g.restore();

        // Steep High-Angle 3/4 Wooden Broadway Stage Planks filling center & lower frame!
        const stageTop = h * 0.31;
        const stageBot = h * 0.86;
        g.fillStyle = '#4B2412';
        g.fillRect(0, stageTop, w, h - stageTop);
        CINE.drawPerspectiveFloor(g, {
          x0: -60,
          x1: w + 60,
          topY: stageTop,
          botY: stageBot,
          topInset: 48,
          cols: 8,
          rows: 6,
          topColor: '#B87236',
          botColor: '#6D3714',
          seamColor: 'rgba(18, 12, 24, 0.38)',
          edgeColor: '#2B1308',
          edgeLipH: 18,
        });

        // Curved front footlight shells & silhouetted orchestra pit heads at very bottom!
        g.save();
        g.fillStyle = '#12081A';
        g.fillRect(0, stageBot + 16, w, h - stageBot);
        for (let f = 0; f < 6; f++) {
          const fx = w * (0.1 + f * 0.16);
          g.fillStyle = '#334155';
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(fx, stageBot + 2, 10, Math.PI, 0);
          g.fill();
          g.stroke();
          g.fillStyle = '#FEF08A';
          g.beginPath();
          g.arc(fx, stageBot, 4.5, 0, Math.PI * 2);
          g.fill();
        }
        // Orchestra audience silhouettes watching Diva Koko!
        g.fillStyle = '#1D102A';
        for (let a = 0; a < 9; a++) {
          const ax = w * (0.06 + a * 0.11);
          const ay = h - 8 + (a % 2) * 5;
          g.beginPath();
          g.arc(ax, ay - 14, 12, 0, Math.PI * 2);
          g.ellipse(ax, ay + 6, 20, 14, 0, Math.PI, 0);
          g.fill();
        }
        g.restore();

        // 2. STAGE CHARACTERS (GROUNDED SHADOWS, sticker: false!)
        if (p.hasDecoy) {
          g.save();
          g.globalAlpha = onDecoy ? 1 : 0.78;
          CINE.drawGroundedShadow(g, decoyX, h * 0.62 + 42, 34, 9, 0.42);
          ctx.drawPuppet(g, 'raccoon', onDecoy ? 'hyped' : 'smug', decoyX, h * 0.62, 100, {
            flipX: decoyDir < 0,
            armWave: t * 14,
            sticker: false,
          });
          g.restore();
        }

        CINE.drawGroundedShadow(g, divaX, divaY + 48, 42, 11, 0.46);
        if (poseActiveT > 0) {
          g.save();
          g.strokeStyle = '#FDE047';
          g.lineWidth = 4;
          g.beginPath();
          g.ellipse(divaX, divaY + 46, 56 + Math.sin(t * 20) * 5, 16, 0, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }
        const speechSide = divaX > w * 0.62 ? 'left' : 'right';
        ctx.drawPuppet(g, 'cockatoo', won || poseActiveT > 0 ? 'hyped' : onDiva ? 'happy' : 'panic', divaX, divaY, Math.min(126, w * 0.28), {
          flipX: vx < 0,
          bob: poseActiveT > 0 ? -10 : -Math.abs(Math.sin(t * 10)) * 9,
          rot: poseActiveT > 0 ? 0.14 : 0,
          armWave: t * 14,
          speech: poseActiveT > 0 ? 'POSE 2×!!' : onDiva ? 'DARLING!!' : 'LIGHT ME!!',
          speechSide,
          sticker: false,
        });

        // 3. DRAMATIC STAGE BLACKOUT MASK WITH WARM VOLUMETRIC FOLLOW-SPOT CONE & DUST MOTES!
        if (!won) {
          g.save();
          const grad = g.createRadialGradient(beamX, beamY, beamR * 0.56, beamX, beamY, beamR * 1.55);
          grad.addColorStop(0, 'rgba(255, 246, 175, 0.08)');
          grad.addColorStop(0.72, 'rgba(14, 8, 28, 0.44)');
          grad.addColorStop(1, 'rgba(8, 4, 18, 0.75)');
          g.fillStyle = grad;
          g.fillRect(0, 0, w, h);
          g.restore();
        }

        // Warm Broadway Footlight Bulbs shimmering softly along stage apron lip ABOVE darkness!
        g.save();
        for (let f = 0; f < 6; f++) {
          const fx = w * (0.1 + f * 0.16);
          g.fillStyle = 'rgba(254, 240, 138, 0.22)';
          g.beginPath();
          g.arc(fx, stageBot - 2, 16, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#FEF08A';
          g.beginPath();
          g.arc(fx, stageBot, 4.5, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();

        // Volumetric spotlight cone originating from the foreground catwalk lamp housing!
        g.save();
        const rigX = w * 0.5 + (beamX - w * 0.5) * 0.28;
        const rigY = 44;
        const coneGrad = g.createLinearGradient(rigX, rigY, beamX, beamY);
        coneGrad.addColorStop(0, onDecoy ? 'rgba(255,46,136,0.44)' : onDiva ? 'rgba(167, 243, 208, 0.38)' : 'rgba(255, 242, 160, 0.30)');
        coneGrad.addColorStop(1, onDecoy ? 'rgba(255,46,136,0.10)' : onDiva ? 'rgba(46, 232, 158, 0.12)' : 'rgba(255, 224, 51, 0.06)');
        g.fillStyle = coneGrad;
        g.beginPath();
        g.moveTo(rigX - 22, rigY);
        g.lineTo(rigX + 22, rigY);
        g.lineTo(beamX + beamR * 0.94, beamY);
        g.lineTo(beamX - beamR * 0.94, beamY);
        g.closePath();
        g.fill();
        // Floating illuminated theater dust motes inside beam
        g.fillStyle = 'rgba(255, 250, 210, 0.58)';
        for (let m = 0; m < 8; m++) {
          const f = 0.2 + ((m * 0.13 + t * 0.08) % 0.75);
          const mx = rigX + (beamX - rigX) * f + Math.sin(t * 2 + m * 2.1) * (beamR * 0.35 * f);
          const my = rigY + (beamY - rigY) * f;
          g.beginPath();
          g.arc(mx, my, 2 + (m % 2), 0, Math.PI * 2);
          g.fill();
        }
        g.restore();

        // 4. OPTICAL IRIS RETICLE + COMPASS TICKS + PROGRESS ARC RING AROUND FOLLOW-SPOT BEAM!
        g.save();
        const ringCol = onDecoy ? ctx.palette.magenta : onDiva ? ctx.palette.mint : ctx.palette.yellow;
        g.strokeStyle = ringCol;
        g.lineWidth = onDiva ? 5 : 3.5;
        g.beginPath();
        g.arc(beamX, beamY, beamR, 0, Math.PI * 2);
        g.stroke();
        // Optical iris sighting ticks at N/S/E/W
        g.lineWidth = 3;
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          g.beginPath();
          g.moveTo(beamX + Math.cos(a) * (beamR - 10), beamY + Math.sin(a) * (beamR - 10));
          g.lineTo(beamX + Math.cos(a) * (beamR + 4), beamY + Math.sin(a) * (beamR + 4));
          g.stroke();
        }

        const ringR = beamR + 9;
        g.strokeStyle = 'rgba(18, 12, 30, 0.65)';
        g.lineWidth = 7;
        g.beginPath();
        g.arc(beamX, beamY, ringR, 0, Math.PI * 2);
        g.stroke();

        if (meter > 0.5) {
          const startA = -Math.PI / 2;
          const endA = startA + (meter / 100) * Math.PI * 2;
          g.strokeStyle = ringCol;
          g.lineWidth = 5;
          g.lineCap = 'round';
          g.beginPath();
          g.arc(beamX, beamY, ringR, startA, endA);
          g.stroke();
        }
        g.restore();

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
          g.strokeStyle = INK;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(fingerPos.x, fingerPos.y, 12, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }

        // 5. FOREGROUND CATWALK STEEL FOLLOW-SPOT BARREL, TRUSS RAIL & BACKLIT DIMMER GAUGE!
        g.save();
        g.fillStyle = '#1E293B';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.fillRect(-2, 0, w + 4, 24);
        g.strokeRect(-2, 0, w + 4, 24);
        // Steel diagonal catwalk truss struts
        g.strokeStyle = '#475569';
        g.lineWidth = 2;
        for (let tx = 8; tx < w; tx += 26) {
          g.beginPath();
          g.moveTo(tx, 3); g.lineTo(tx + 14, 21);
          g.moveTo(tx + 14, 3); g.lineTo(tx, 21);
          g.stroke();
        }
        // Pivoting cast-iron Follow-Spot Lamp Barrel aimed dynamically toward (beamX, beamY)!
        const aimA = Math.atan2(beamY - rigY, beamX - rigX) - Math.PI * 0.5;
        g.save();
        g.translate(rigX, 24);
        g.rotate(Math.max(-0.55, Math.min(0.55, aimA)));
        g.fillStyle = '#334155';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(-24, -10, 48, 34, 8);
        g.fill();
        g.stroke();
        g.fillStyle = onDecoy ? '#FB7185' : onDiva ? '#6EE7B7' : '#FEF08A';
        g.beginPath();
        g.ellipse(0, 22, 18, 6, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = '#94A3B8';
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-24, 4); g.lineTo(-42, -6);
        g.moveTo(24, 4); g.lineTo(42, -6);
        g.stroke();
        g.restore();

        // Compact Backlit Stage Dimmer Meter mounted on upper-left catwalk console
        const dmX = 12;
        const dmY = 30;
        const dmW = 114;
        const dmH = 22;
        g.fillStyle = '#0F172A';
        g.strokeStyle = onDecoy ? ctx.palette.magenta : onDiva ? ctx.palette.mint : '#FACC15';
        g.lineWidth = 2.5;
        g.beginPath();
        g.roundRect(dmX, dmY, dmW, dmH, 7);
        g.fill();
        g.stroke();
        g.fillStyle = onDecoy ? ctx.palette.magenta : onDiva ? ctx.palette.mint : '#FACC15';
        g.beginPath();
        g.roundRect(dmX + 3, dmY + 3, (dmW - 6) * Math.min(1, meter / 100), dmH - 6, 4);
        g.fill();
        ctx.scenes.drawCelText(g, `${Math.round(meter)}%`, dmX + dmW * 0.5, dmY + dmH * 0.5 + 0.5, 11, '#FFFFFF', 'center');

        // Brass SPOT-1 catwalk operator tag on upper-right!
        g.fillStyle = '#0F172A';
        g.strokeStyle = '#64748B';
        g.lineWidth = 2;
        g.beginPath();
        g.roundRect(w - 86, 30, 74, 22, 6);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(g, 'SPOT #1', w - 49, 41.5, 10, '#FDE047', 'center');
        g.restore();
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
