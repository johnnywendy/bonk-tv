import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 52: BOOMERANG FISH! ("FLING & CATCH!")
 * Perspective: First-Person POV — Woven wooden fish-net hoop held in foreground over a
 * grand tiered velvet Broadway auditorium; hurled studio trout shrinks in Z-depth over
 * the balcony seats then rockets back HUGE straight into your glowing catch net!
 */
const scalingSpec = {
  id: 'boomerang-fish',
  control: 'boomerang-catch',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [2, 2, 2, 3, 3, 3, 3, 4, 4, 4]),
      flightSec: DS.lerpLvl(l, 1.32, 0.58),
      catchWindowFrac: DS.lerpLvl(l, 0.24, 0.115),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.goal * p.flightSec * 0.92;
  },
};

export const boomerangFish = {
  id: 'boomerang-fish',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    let caught = 0;
    let state = 'ready'; // ready | flying
    let flightP = 0; // 0 -> 1.18 boomerang loop (1.0 = dead center of catch ring!)
    let lockoutT = 0;
    let done = false;
    let won = false;
    const netSpring = ctx.spring(1, 320, 12);

    function getRing(w, h) {
      const homeX = Math.max(66, w * 0.22);
      const homeY = h * 0.64;
      const ringX = homeX + Math.min(46, w * 0.11);
      const ringY = homeY - 18;
      const ringR = Math.min(54, Math.max(40, w * 0.12));
      return { homeX, homeY, ringX, ringY, ringR };
    }

    function getLoopFlip() {
      return p.twist >= 1 && caught % 2 === 1 ? -1 : 1;
    }

    function getFishPos(fp, w, h) {
      const { ringX, ringY } = getRing(w, h);
      const reachX = Math.min(w - ringX - 42, w * 0.54);
      const ampY = h * 0.20 * getLoopFlip();
      if (fp <= 1.0) {
        const s = Math.sin(fp * Math.PI);
        const arcX = ringX + (s * s) * reachX;
        const arcY = ringY - Math.sin(fp * Math.PI * 2) * ampY * (1 - 0.35 * fp);
        return { x: arcX, y: arcY };
      }
      const over = fp - 1.0;
      return {
        x: ringX - over * reachX * 1.15,
        y: ringY + over * ampY * 0.65,
      };
    }

    function isInCatchWindow() {
      if (state !== 'flying' || flightP < 0.64) return false;
      const { ringX, ringY, ringR } = getRing(ctx.w, ctx.h);
      const fish = getFishPos(flightP, ctx.w, ctx.h);
      const dist = Math.hypot(fish.x - ringX, fish.y - ringY);
      const catchR = ringR * (1.02 + p.catchWindowFrac * 1.45);
      return dist <= catchR;
    }

    function action() {
      if (done || lockoutT > 0) return;
      if (state === 'ready') {
        state = 'flying';
        flightP = 0;
        ctx.sound.dash();
        const { ringX, ringY } = getRing(ctx.w, ctx.h);
        ctx.juice.popWord('FLING!! 🐟', ringX + 24, ringY - 34, ctx.palette.cyan, 26);
      } else if (state === 'flying') {
        netSpring.impulse(10);
        const { ringX, ringY } = getRing(ctx.w, ctx.h);
        if (isInCatchWindow()) {
          caught++;
          state = 'ready';
          flightP = 0;
          ctx.sound.splash();
          ctx.sound.catMeow();
          ctx.sound.combo(caught * 2);
          ctx.juice.hitstop(0.035);
          ctx.juice.burst(ringX, ringY, { count: 14, shape: 'star', colors: [ctx.palette.cyan, ctx.palette.yellow], speed: 240, size: 11 });
          ctx.juice.popWord('BOOMERANG!! 🐟', ringX + 22, ringY - 46, ctx.palette.mint, 28);
          ctx.progress((caught / p.goal) * 100);
          if (caught >= p.goal) {
            done = true;
            won = true;
            ctx.sound.trumpetFanfare();
            ctx.juice.mangaFlash(3, ctx.palette.cyan);
            ctx.complete(true, 145);
          }
        } else {
          lockoutT = 0.32;
          ctx.sound.bonk();
          ctx.juice.punch(6, 5, 0.04, 8);
          ctx.juice.popWord(flightP > 1.0 ? 'TOO LATE!' : 'WHIFF! WAIT!', ringX + 24, ringY - 42, ctx.palette.magenta, 24);
        }
      }
    }

    return {
      _debugState: () => ({ state, flightP, lockoutT, inCatchWindow: isInCatchWindow() && lockoutT <= 0, caught, goal: p.goal, done, won }),
      onPointerDown() { action(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') action(); },
      update(dt) {
        netSpring.step(dt);
        if (lockoutT > 0) lockoutT = Math.max(0, lockoutT - dt);
        if (done) return;
        if (state === 'flying') {
          const speedBoost = p.twist >= 2 && flightP > 0.5 ? 1.08 : 1.0;
          flightP += (dt * speedBoost) / p.flightSec;
          if (flightP > 1.18) {
            state = 'ready';
            flightP = 0;
            ctx.sound.bonk();
            const { ringX, ringY } = getRing(ctx.w, ctx.h);
            ctx.juice.popWord('MISSED FISH!', ringX, ringY - 30, ctx.palette.magenta, 26);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;
        const inCatch = isInCatchWindow() && lockoutT <= 0;

        // 1. Grand Crimson & Gold Theater Auditorium (looking out from stage-left wing over tiered seating!)
        const bgGrad = g.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, '#140822');
        bgGrad.addColorStop(0.50, '#32102C');
        bgGrad.addColorStop(1, '#1B0A18');
        g.fillStyle = bgGrad;
        g.fillRect(0, 0, w, h);

        // Sweeping gilded upper & mezzanine theater balconies anchored to the left proscenium column!
        g.save();
        for (let tier = 0; tier < 2; tier++) {
          const ty = 86 + tier * 92;
          g.fillStyle = tier === 0 ? '#5A1128' : '#781733';
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
          g.beginPath();
          g.moveTo(w * 0.14, ty + 24);
          g.quadraticCurveTo(w * 0.64, ty - 14, w + 10, ty + 10);
          g.lineTo(w + 10, ty + 50);
          g.quadraticCurveTo(w * 0.64, ty + 22, w * 0.14, ty + 56);
          g.closePath();
          g.fill();
          g.stroke();
          g.strokeStyle = '#F59E0B';
          g.lineWidth = 3.5;
          g.beginPath();
          g.moveTo(w * 0.14, ty + 24);
          g.quadraticCurveTo(w * 0.64, ty - 14, w + 10, ty + 10);
          g.stroke();
          // Distant cheering audience silhouette heads along balcony!
          g.fillStyle = '#1E091A';
          for (let a = 0; a < 7; a++) {
            const ax = w * 0.28 + a * (w * 0.105);
            const ay = ty + 8 + Math.sin(t * 4 + a + tier) * 2;
            g.beginPath();
            g.arc(ax, ay, 8 - tier * 1, 0, Math.PI * 2);
            g.fill();
          }
        }

        // Hanging warm crystal theater chandelier in upper-right auditorium ceiling
        const chX = w * 0.78;
        g.strokeStyle = '#F59E0B';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(chX, 52); g.lineTo(chX, 82);
        g.stroke();
        for (let c = -2; c <= 2; c++) {
          g.fillStyle = '#FEF08A';
          g.beginPath();
          g.arc(chX + c * 14, 84 + Math.abs(c) * 3, 4.5, 0, Math.PI * 2);
          g.fill();
        }

        // Warm gilded crimson proscenium pillar + velvet wing drape on far left edge (anchors balconies!)
        const wingW = Math.max(24, w * 0.15);
        g.fillStyle = '#4A0C1E';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.fillRect(-4, 52, wingW, h * 0.64);
        g.strokeRect(-4, 52, wingW, h * 0.64);
        g.fillStyle = '#D97706';
        g.fillRect(wingW - 10, 52, 6, h * 0.64);
        // Warm glowing wall sconce lamp on proscenium column
        const scY = h * 0.32;
        const scGlow = g.createRadialGradient(wingW * 0.5, scY, 3, wingW * 0.5, scY, 34);
        scGlow.addColorStop(0, 'rgba(255, 232, 120, 0.55)');
        scGlow.addColorStop(1, 'rgba(255, 232, 120, 0)');
        g.fillStyle = scGlow;
        g.beginPath();
        g.arc(wingW * 0.5, scY, 34, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#FEF08A';
        g.beginPath();
        g.arc(wingW * 0.5, scY, 7, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Glowing warm auditorium velvet orchestra rows in lower-right midground!
        const seatTop = h * 0.54;
        for (let row = 0; row < 4; row++) {
          const ry = seatTop + row * 46;
          g.fillStyle = row % 2 === 0 ? '#5C112A' : '#450C20';
          g.strokeStyle = INK;
          g.lineWidth = 3;
          for (let col = 0; col < 6; col++) {
            const sx = w * 0.24 + col * 48 + (row % 2) * 14;
            g.beginPath();
            g.roundRect(sx, ry, 36, 32, [10, 10, 4, 4]);
            g.fill();
            g.stroke();
          }
        }

        // Smooth golden theater spotlight illuminating the boomerang arc!
        const arcSpot = g.createLinearGradient(w * 0.55, 52, w * 0.55, h * 0.72);
        arcSpot.addColorStop(0, 'rgba(255, 232, 110, 0.22)');
        arcSpot.addColorStop(1, 'rgba(255, 232, 110, 0)');
        g.fillStyle = arcSpot;
        g.beginPath();
        g.moveTo(w * 0.42, 52);
        g.lineTo(w * 0.68, 52);
        g.lineTo(w * 0.92, h * 0.72);
        g.lineTo(w * 0.22, h * 0.72);
        g.closePath();
        g.fill();
        g.restore();

        // 2. Stage-Left Perspective Oak Apron Floor + Glowing Brass Footlights
        g.save();
        const apronTop = h * 0.68;
        CINE.drawPerspectiveFloor(g, {
          vx: w * 0.18,
          vy: h * 0.36,
          topY: apronTop,
          botY: h + 16,
          topInset: 0,
          x0: -60,
          x1: w + 60,
          cols: 7,
          rows: 4,
          topColor: '#9E5423',
          botColor: '#5B2B0F',
          seamColor: 'rgba(20, 10, 6, 0.42)',
        });
        for (let f = 0; f < 5; f++) {
          const fx = w * (0.14 + f * 0.18);
          g.fillStyle = '#FFE866';
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(fx, apronTop + 3, 7, Math.PI, 0, false);
          g.closePath();
          g.fill();
          g.stroke();
        }
        g.restore();

        // 3. Top Proscenium Valance & Diegetic Fish-Catch Tally Plaque (Zero-Text!)
        g.save();
        g.fillStyle = '#7F1D1D';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.fillRect(-4, -4, w + 8, 56);
        g.strokeRect(-4, -4, w + 8, 56);
        g.fillStyle = '#F59E0B';
        g.fillRect(0, 48, w, 6);
        const plW = Math.min(w * 0.62, 230);
        const plX = w * 0.5 - plW * 0.5;
        g.fillStyle = '#140B24';
        g.beginPath();
        g.roundRect(plX, 9, plW, 34, 11);
        g.fill();
        g.stroke();
        g.strokeStyle = '#FBBF24';
        g.lineWidth = 2.5;
        g.stroke();
        const gap = Math.min(34, (plW - 36) / Math.max(1, p.goal));
        const pStart = w * 0.5 - ((p.goal - 1) * gap) * 0.5;
        for (let k = 0; k < p.goal; k++) {
          const px = pStart + k * gap;
          const ok = k < caught;
          g.fillStyle = ok ? ctx.palette.mint : '#2A1D4B';
          g.strokeStyle = ok ? INK : 'rgba(255,255,255,0.22)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(px, 26, ok ? 10 : 8, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          if (ok) {
            ctx.scenes.drawCelText(g, '🐟', px, 27, 13, INK, 'center', 0);
          }
        }
        g.restore();

        const { homeX, homeY, ringX, ringY, ringR } = getRing(w, h);

        // 4. Glowing Boomerang Flight Arc Guide Over the Auditorium
        g.save();
        g.strokeStyle = inCatch ? 'rgba(46, 232, 158, 0.78)' : 'rgba(29, 233, 233, 0.48)';
        g.lineWidth = 4;
        g.setLineDash([10, 9]);
        g.lineDashOffset = -t * 54;
        g.beginPath();
        for (let i = 0; i <= 36; i++) {
          const pt = getFishPos(i / 36, w, h);
          if (i === 0) g.moveTo(pt.x, pt.y);
          else g.lineTo(pt.x, pt.y);
        }
        g.stroke();
        g.setLineDash([]);
        g.restore();

        // 5. Croak the Frog Performer on Stage-Left Apron (cleanly clear of net handle!)
        const sp = netSpring.v;
        CINE.drawGroundedShadow(g, homeX - 18, apronTop + 56, 46, 12, 0.45);
        ctx.drawPuppet(g, 'frog', won ? 'hyped' : lockoutT > 0 ? 'shocked' : inCatch ? 'happy' : 'smug', homeX - 18, homeY + 42, Math.min(122, w * 0.29), {
          sticker: false,
          sx: 1 + (sp - 1) * 0.12,
          armWave: state === 'flying' ? t * 14 : 0,
        });

        // 6. Foreground POV Wooden Fish-Net Hoop (handle angles cleanly down-right of Croak off bottom edge!)
        g.save();
        g.translate(ringX, ringY);
        g.scale(1 + (sp - 1) * 0.14, 1 - (sp - 1) * 0.12);

        const handleTargetX = ringX + 18;
        const handleTargetY = h + 40;
        const handleAng = Math.atan2(handleTargetY - ringY, handleTargetX - ringX);
        const handleLen = Math.hypot(handleTargetX - ringX, handleTargetY - ringY);
        g.save();
        g.rotate(handleAng);
        g.strokeStyle = INK;
        g.lineWidth = 18;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(ringR - 4, 0);
        g.lineTo(handleLen, 0);
        g.stroke();
        g.strokeStyle = '#D97706';
        g.lineWidth = 10;
        g.stroke();
        g.strokeStyle = '#FDE68A';
        g.lineWidth = 3;
        g.stroke();
        // Brass collar ferrule where wood handle meets hoop
        g.fillStyle = '#FBBF24';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(ringR - 4, -10, 14, 20, 4);
        g.fill();
        g.stroke();
        g.restore();

        // Translucent mesh bag interior
        g.fillStyle = inCatch ? 'rgba(46, 232, 158, 0.28)' : lockoutT > 0 ? 'rgba(255, 46, 136, 0.30)' : 'rgba(255, 246, 229, 0.14)';
        g.beginPath();
        g.arc(0, 0, ringR, 0, Math.PI * 2);
        g.fill();

        // Woven criss-cross diamond fishnet mesh clipped inside hoop
        g.save();
        g.beginPath();
        g.arc(0, 0, ringR - 2, 0, Math.PI * 2);
        g.clip();
        g.strokeStyle = 'rgba(255, 246, 229, 0.38)';
        g.lineWidth = 1.8;
        for (let k = -ringR; k <= ringR; k += 13) {
          g.beginPath();
          g.moveTo(k, -ringR); g.lineTo(k + 18, ringR);
          g.moveTo(k + 18, -ringR); g.lineTo(k, ringR);
          g.stroke();
        }
        g.restore();

        // Outer electric mint catch pulse ring when fish enters catch window!
        if (inCatch) {
          g.strokeStyle = ctx.palette.mint;
          g.lineWidth = 6;
          g.globalAlpha = 0.78;
          g.beginPath();
          g.arc(0, 0, ringR + 11 + Math.sin(t * 24) * 5, 0, Math.PI * 2);
          g.stroke();
          g.globalAlpha = 1;
        }

        // Main bent-wood / brass net hoop rim
        g.strokeStyle = INK;
        g.lineWidth = 10;
        g.beginPath();
        g.arc(0, 0, ringR, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = lockoutT > 0 ? ctx.palette.magenta : inCatch ? ctx.palette.mint : '#FFE033';
        g.lineWidth = inCatch ? 6 : 4.5;
        g.setLineDash(inCatch ? [] : [10, 7]);
        g.beginPath();
        g.arc(0, 0, ringR, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);

        if (lockoutT > 0) {
          ctx.scenes.drawCelText(g, '✖', 0, 2, 26, ctx.palette.magenta, 'center', 0);
        }
        g.restore();

        // 7. Boomerang Studio Trout with Z-Depth Perspective Scaling (shrinks over balcony, looms HUGE returning to net!)
        const baseW = Math.min(110, w * 0.26);
        const baseH = baseW * 0.61;
        if (state === 'flying') {
          const fish = getFishPos(flightP, w, h);
          // Farther out over the balcony around flightP = 0.5 -> smaller (0.64x); returning at flightP = 1.0 -> huge (1.18x)!
          const depthZ = 1 - 0.42 * Math.sin(Math.min(1, flightP) * Math.PI) + Math.max(0, flightP - 0.6) * 0.42;
          ctx.drawProp(g, 'trout', fish.x, fish.y, baseW * depthZ, baseH * depthZ, flightP * Math.PI * 6);
        } else if (!won) {
          // Poised shimmering trout ready to fling inside net!
          const bob = Math.sin(t * 7) * 4;
          ctx.drawProp(g, 'trout', ringX + 8, ringY + bob, baseW * 0.94, baseH * 0.94, -0.2);
        }

        if (lockoutT > 0) {
          CINE.drawDangerVignette(g, w, h, 0.55, '#FF2E88');
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(caught >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
