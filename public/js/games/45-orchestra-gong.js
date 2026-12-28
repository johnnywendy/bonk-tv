import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 45: HIT THE GONG! ("WAIT & GONG!")
 * Perspective: First-Person Percussionist POV gripping a plush crimson mallet behind
 * the curved gleaming brass gong rim, peering across a warm mahogany orchestra pit
 * at spotlighted Maestra Bella's baton cues & dramatic concert-hall lighting!
 */
const scalingSpec = {
  id: 'orchestra-gong',
  control: 'gong-wait',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      buildupSec: DS.lerpLvl(l, 1.45, 0.72),
      hasFakePause: l >= 3,
      pauseSec: DS.lerpLvl(l, 0.65, 0.36),
      windowSec: DS.lerpLvl(l, 0.92, 0.34),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.buildupSec + (p.hasFakePause ? p.pauseSec : 0) + 0.12;
  },
};

export const orchestraGong = {
  id: 'orchestra-gong',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let phase = 'crescendo'; // crescendo | pause | downbeat | done
    let timer = p.buildupSec * (0.85 + rng() * 0.25);
    let drumrollTimer = 0.05;
    let malletSwing = 0;
    let hitRippleT = 0;
    let done = false;
    let won = false;
    let early = false;
    const gongSpring = ctx.spring(1, 320, 10);

    function slamGong() {
      if (done) return;
      done = true;
      malletSwing = 1;
      gongSpring.impulse(14);
      if (phase === 'downbeat') {
        won = true;
        hitRippleT = 0.01;
        ctx.sound.gong();
        ctx.sound.trumpetFanfare();
        ctx.juice.mangaFlash(3, ctx.palette.yellow);
        ctx.juice.punch(0, 14, 0.14, 18);
        ctx.juice.ring(ctx.w * 0.42, ctx.h * 0.74, ctx.palette.yellow, 170);
        ctx.juice.popWord('FORTE!! 💥🥁', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.yellow, 40);
        ctx.progress(100);
        ctx.complete(true, Math.round((timer / p.windowSec) * 150));
      } else {
        early = true;
        won = false;
        ctx.sound.bonk();
        ctx.sound.crowdBoo();
        ctx.juice.punch(10, 8, 0.08, 14);
        ctx.juice.popWord(phase === 'pause' ? 'FAKE PAUSE!! 🤣' : 'TOO EARLY!!', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 34);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ phase, timer, done, won }),
      onPointerDown() { slamGong(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') slamGong(); },
      update(dt) {
        gongSpring.step(dt);
        if (hitRippleT > 0) hitRippleT += dt;
        if (done) return;

        if (phase === 'crescendo') {
          drumrollTimer -= dt;
          if (drumrollTimer <= 0) {
            ctx.sound.drumroll();
            drumrollTimer = 0.48;
          }
        }

        timer -= dt;
        if (phase === 'crescendo' && timer <= 0) {
          if (p.hasFakePause && rng() < 0.78) {
            phase = 'pause';
            timer = p.pauseSec;
            ctx.sound.tick(false);
            ctx.juice.popWord('...HOLD IT...', ctx.w * 0.44, ctx.h * 0.28, ctx.palette.cyan, 28);
          } else {
            phase = 'downbeat';
            timer = p.windowSec;
            ctx.sound.revealChord();
          }
        } else if (phase === 'pause' && timer <= 0) {
          phase = 'downbeat';
          timer = p.windowSec;
          ctx.sound.revealChord();
        } else if (phase === 'downbeat') {
          ctx.progress(Math.min(95, 55 + (1 - timer / p.windowSec) * 40));
          if (timer <= 0) {
            done = true;
            won = false;
            ctx.sound.fail();
            ctx.juice.popWord('MISSED FINALE!!', ctx.w * 0.5, ctx.h * 0.5, ctx.palette.magenta, 32);
            ctx.complete(false, 0);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;
        const isCue = phase === 'downbeat' && !done;
        const isPause = phase === 'pause' && !done;

        // 1. Grand Symphony Concert Hall Backdrop (tiered balconies + chandelier)
        const hallGrad = g.createLinearGradient(0, 0, 0, h * 0.62);
        hallGrad.addColorStop(0, isCue ? '#2B1538' : isPause ? '#0C172B' : '#1E0D1B');
        hallGrad.addColorStop(0.55, isCue ? '#4C1D3D' : isPause ? '#152544' : '#3B1525');
        hallGrad.addColorStop(1, '#240E14');
        g.fillStyle = hallGrad;
        g.fillRect(0, 0, w, h);

        // Tiered gilded theater balconies curving across upper third
        g.save();
        for (let tier = 0; tier < 2; tier++) {
          const ty = 46 + tier * 54;
          g.fillStyle = tier === 0 ? '#4A1221' : '#6B182C';
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
          g.beginPath();
          g.moveTo(-10, ty + 18);
          g.quadraticCurveTo(w * 0.5, ty - 14, w + 10, ty + 18);
          g.lineTo(w + 10, ty + 38);
          g.quadraticCurveTo(w * 0.5, ty + 6, -10, ty + 38);
          g.closePath();
          g.fill();
          g.stroke();
          // Gold balcony molding
          g.strokeStyle = '#F59E0B';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(-10, ty + 18);
          g.quadraticCurveTo(w * 0.5, ty - 14, w + 10, ty + 18);
          g.stroke();
        }

        // Hanging warm crystal chandelier centered at top
        const chX = w * 0.5;
        const chY = 30;
        g.strokeStyle = '#F59E0B';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(chX, 0);
        g.lineTo(chX, chY);
        g.stroke();
        for (let c = -2; c <= 2; c++) {
          const cx = chX + c * 18;
          const cy = chY + Math.abs(c) * 4;
          g.fillStyle = isPause ? '#38BDF8' : '#FEF08A';
          g.beginPath();
          g.arc(cx, cy, 4.5, 0, Math.PI * 2);
          g.fill();
        }

        // Velvet theater side curtains framing concert hall depth
        g.fillStyle = '#7F1D1D';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(w * 0.16, 0);
        g.quadraticCurveTo(w * 0.08, h * 0.30, 0, h * 0.52);
        g.closePath();
        g.fill();
        g.stroke();

        g.beginPath();
        g.moveTo(w, 0);
        g.lineTo(w * 0.84, 0);
        g.quadraticCurveTo(w * 0.92, h * 0.30, w, h * 0.52);
        g.closePath();
        g.fill();
        g.stroke();
        g.restore();

        // 2. Perspective Mahogany Orchestra Pit Floor (converging toward Maestra Bella's podium!)
        const stageTop = h * 0.44;
        g.fillStyle = '#2B110D';
        g.fillRect(0, stageTop, w, h - stageTop);
        CINE.drawPerspectiveFloor(g, {
          vx: w * 0.44,
          vy: h * 0.18,
          topY: stageTop,
          botY: h + 16,
          topInset: 0,
          x0: -70,
          x1: w + 70,
          cols: 8,
          rows: 6,
          topColor: '#692C1B',
          botColor: '#36130C',
          seamColor: 'rgba(18, 8, 5, 0.48)',
        });

        // 3. Smooth Volumetric Overhead Spotlight Cone onto Maestra Bella!
        const bellaX = w * 0.44;
        const bellaY = h * 0.37;
        const bellaSz = Math.min(144, w * 0.35);
        g.save();
        const beamGrad = g.createLinearGradient(bellaX, 0, bellaX, stageTop + 65);
        if (isCue || won) {
          beamGrad.addColorStop(0, 'rgba(46, 232, 158, 0.52)');
          beamGrad.addColorStop(0.65, 'rgba(255, 224, 51, 0.24)');
          beamGrad.addColorStop(1, 'rgba(255, 224, 51, 0)');
        } else if (isPause) {
          beamGrad.addColorStop(0, 'rgba(29, 233, 233, 0.42)');
          beamGrad.addColorStop(0.75, 'rgba(29, 233, 233, 0.12)');
          beamGrad.addColorStop(1, 'rgba(29, 233, 233, 0)');
        } else {
          beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
          beamGrad.addColorStop(0.75, 'rgba(251, 146, 60, 0.10)');
          beamGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
        }
        g.fillStyle = beamGrad;
        g.beginPath();
        g.moveTo(bellaX - 24, 0);
        g.lineTo(bellaX + 24, 0);
        g.lineTo(bellaX + 128, stageTop + 65);
        g.lineTo(bellaX - 128, stageTop + 65);
        g.closePath();
        g.fill();
        g.restore();

        // Spotlighted Maestra Bella on her raised conductor's podium (sticker: false!)
        CINE.drawGroundedShadow(g, bellaX, stageTop + 26, 76, 16, 0.5);
        const batonRot = isCue
          ? 0.46
          : won
            ? -0.35 + Math.sin(t * 14) * 0.25
            : isPause
              ? -1.22
              : -0.64 + Math.sin(t * 8.5) * 0.45;
        ctx.drawPuppet(g, 'hippo', won ? 'hyped' : done ? 'shocked' : isCue ? 'hyped' : 'smug', bellaX, bellaY, bellaSz, {
          armWave: isCue ? t * 20 : isPause ? 0 : t * 8,
          rot: batonRot * 0.12,
          speech: isCue ? 'FORTE!!' : isPause ? 'SHHH...' : '',
          sticker: false,
        });

        // Velvet-draped wooden conductor's music stand in front of Bella
        g.save();
        g.fillStyle = '#4A1812';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(bellaX - 52, stageTop - 8, 104, 34, 8);
        g.fill();
        g.stroke();
        g.fillStyle = '#F59E0B';
        g.fillRect(bellaX - 48, stageTop - 4, 96, 5);
        g.fillStyle = '#FFFBEB';
        g.beginPath();
        g.moveTo(bellaX - 28, stageTop - 22);
        g.lineTo(bellaX, stageTop - 16);
        g.lineTo(bellaX + 28, stageTop - 22);
        g.lineTo(bellaX + 24, stageTop - 4);
        g.lineTo(bellaX - 24, stageTop - 4);
        g.closePath();
        g.fill();
        g.stroke();
        g.restore();

        // Maestra Bella's dramatic Conductor Baton anchored cleanly to her paw!
        g.save();
        const handX = bellaX + bellaSz * 0.34;
        const handY = bellaY + 4;
        g.translate(handX, handY);
        g.rotate(batonRot);
        if (phase === 'crescendo' || isCue) {
          g.strokeStyle = isCue ? 'rgba(46, 232, 158, 0.85)' : 'rgba(255, 224, 51, 0.48)';
          g.lineWidth = isCue ? 8 : 4.5;
          g.lineCap = 'round';
          g.beginPath();
          g.arc(0, 0, 68, -0.58, 0.28);
          g.stroke();
        }
        g.fillStyle = '#D97706';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(-8, -5, 22, 10, 5);
        g.fill();
        g.stroke();
        g.fillStyle = '#FFFBEB';
        g.beginPath();
        g.moveTo(12, -3.5);
        g.lineTo(78, -1.5);
        g.lineTo(78, 1.5);
        g.lineTo(12, 3.5);
        g.closePath();
        g.fill();
        g.stroke();
        if (isCue || won) {
          g.fillStyle = ctx.palette.yellow;
          g.beginPath();
          g.arc(80, 0, 11 + Math.sin(t * 24) * 3, 0, Math.PI * 2);
          g.fill();
          ctx.scenes.drawCelText(g, '✦', 80, 1, 20, '#FFFFFF', 'center', 0);
        }
        g.restore();

        // Distant orchestra music stands along upper pit horizon
        g.save();
        g.fillStyle = '#1E1117';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        for (const [sx, sy] of [[w * 0.12, stageTop + 14], [w * 0.88, stageTop + 14]]) {
          g.fillRect(sx - 2.5, sy, 5, 36);
          g.beginPath();
          g.roundRect(sx - 20, sy - 14, 40, 18, 4);
          g.fill();
          g.stroke();
          g.fillStyle = '#FEF3C7';
          g.fillRect(sx - 15, sy - 10, 30, 11);
          g.fillStyle = '#1E1117';
        }
        g.restore();

        // 4. Giant Foreground Lacquered Gong Stand & Hammered Brass Gong (POV!)
        const gs = gongSpring.v;
        const gx = w * 0.40;
        const gy = h * 0.74;
        const gongR = Math.min(w * 0.31, 122);
        const frameW = gongR * 2.42;
        const frameTop = gy - gongR - 36;

        CINE.drawGroundedShadow(g, gx, h - 18, frameW * 0.52, 22, 0.55);

        g.save();
        const woodGrad = g.createLinearGradient(gx - frameW * 0.5, gy, gx + frameW * 0.5, gy);
        woodGrad.addColorStop(0, '#991B1B');
        woodGrad.addColorStop(0.5, '#7F1D1D');
        woodGrad.addColorStop(1, '#450A0A');
        g.fillStyle = woodGrad;
        g.strokeStyle = INK;
        g.lineWidth = 5;
        for (const side of [-1, 1]) {
          const px = gx + side * (frameW * 0.46);
          g.beginPath();
          g.roundRect(px - 10, frameTop + 8, 20, h - frameTop + 20, 6);
          g.fill();
          g.stroke();
          g.fillStyle = '#FBBF24';
          g.fillRect(px - 11, frameTop + 46, 22, 9);
          g.strokeRect(px - 11, frameTop + 46, 22, 9);
          g.fillStyle = woodGrad;
        }
        g.fillStyle = '#B91C1C';
        g.beginPath();
        g.moveTo(gx - frameW * 0.56, frameTop - 6);
        g.quadraticCurveTo(gx, frameTop + 14, gx + frameW * 0.56, frameTop - 6);
        g.lineTo(gx + frameW * 0.52, frameTop + 14);
        g.quadraticCurveTo(gx, frameTop + 30, gx - frameW * 0.52, frameTop + 14);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = '#FBBF24';
        for (const side of [-1, 1]) {
          g.beginPath();
          g.arc(gx + side * frameW * 0.55, frameTop + 2, 11, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.strokeStyle = '#EF4444';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(gx - 44, frameTop + 20);
        g.lineTo(gx - 32, gy - gongR + 14);
        g.moveTo(gx + 44, frameTop + 20);
        g.lineTo(gx + 32, gy - gongR + 14);
        g.stroke();
        g.restore();

        // Acoustic Cue Pulse Rings (emerald-gold during downbeat!)
        if (isCue) {
          g.save();
          for (let r = 0; r < 2; r++) {
            const prog = (t * 2.4 + r * 0.5) % 1;
            g.globalAlpha = (1 - prog) * 0.9;
            g.strokeStyle = r === 0 ? ctx.palette.mint : ctx.palette.yellow;
            g.lineWidth = 7 * (1 - prog) + 2;
            g.beginPath();
            g.arc(gx, gy, gongR * 0.85 + prog * 60, 0, Math.PI * 2);
            g.stroke();
          }
          g.restore();
        }
        if (hitRippleT > 0) {
          g.save();
          for (let r = 0; r < 3; r++) {
            const pR = hitRippleT * 2.4 - r * 0.15;
            if (pR <= 0 || pR > 1.2) continue;
            g.globalAlpha = Math.max(0, 1 - pR / 1.2);
            g.strokeStyle = r % 2 === 0 ? ctx.palette.yellow : ctx.palette.mint;
            g.lineWidth = 9 * (1 - pR / 1.3);
            g.beginPath();
            g.arc(gx, gy, gongR * 0.65 + pR * 155, 0, Math.PI * 2);
            g.stroke();
          }
          g.restore();
        }

        // Massive Foreground Hammered Brass Gong Disk!
        g.save();
        g.translate(gx, gy);
        g.scale(1 + (gs - 1) * 0.14, 1 - (gs - 1) * 0.11);
        g.rotate(Math.sin(t * 14) * (won ? 0.12 : 0.015));

        const brassGrad = g.createRadialGradient(-gongR * 0.28, -gongR * 0.28, gongR * 0.08, 0, 0, gongR);
        brassGrad.addColorStop(0, '#FEF08A');
        brassGrad.addColorStop(0.35, '#F59E0B');
        brassGrad.addColorStop(0.78, '#B45309');
        brassGrad.addColorStop(1, '#78350F');
        g.fillStyle = brassGrad;
        g.strokeStyle = INK;
        g.lineWidth = 6;
        g.beginPath();
        g.arc(0, 0, gongR, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        g.strokeStyle = 'rgba(120, 53, 15, 0.45)';
        g.lineWidth = 3;
        for (const frac of [0.82, 0.62, 0.42]) {
          g.beginPath();
          g.arc(0, 0, gongR * frac, 0, Math.PI * 2);
          g.stroke();
        }
        const bossGrad = g.createRadialGradient(-8, -8, 4, 0, 0, gongR * 0.28);
        bossGrad.addColorStop(0, isCue ? '#A7F3D0' : '#FEF9C3');
        bossGrad.addColorStop(0.55, isCue ? ctx.palette.mint : '#FBBF24');
        bossGrad.addColorStop(1, '#B45309');
        g.fillStyle = bossGrad;
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(0, 0, gongR * 0.28, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = 'rgba(255, 255, 255, 0.26)';
        g.beginPath();
        g.ellipse(-gongR * 0.34, -gongR * 0.34, gongR * 0.26, gongR * 0.11, -0.7, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // 5. Foreground POV Gloved Hand & Plush Crimson Mallet (prominently framed on right!)
        g.save();
        const pivotX = w + 6;
        const pivotY = h + 18;
        const malletAng = malletSwing > 0
          ? -2.35 + Math.sin(t * 26) * 0.05 // smashed squarely onto gong center boss!
          : isCue
            ? -1.96 + Math.sin(t * 22) * 0.08 // cocked & quivering clearly inside right frame!
            : isPause
              ? -1.72 // frozen tense during fakeout!
              : -1.84 + Math.sin(t * 4) * 0.04;
        g.translate(pivotX, pivotY);
        g.rotate(malletAng);

        const shaftLen = Math.min(278, Math.hypot(w - gx, h - gy) * 1.02);
        // Percussionist tuxedo sleeve extending off bottom-right edge
        g.fillStyle = '#1E1B2E';
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(-24, -18, 86, 36, 12);
        g.fill();
        g.stroke();
        // Turned hardwood mallet handle
        g.fillStyle = '#B45309';
        g.beginPath();
        g.roundRect(44, -8, shaftLen - 64, 16, 7);
        g.fill();
        g.stroke();
        // Brass ferrule ring
        g.fillStyle = '#FBBF24';
        g.fillRect(shaftLen - 40, -11, 12, 22);
        g.strokeRect(shaftLen - 40, -11, 12, 22);
        // Oversized plush crimson velvet mallet head
        const headGrad = g.createRadialGradient(shaftLen - 6, -8, 5, shaftLen, 0, 28);
        headGrad.addColorStop(0, '#FB7185');
        headGrad.addColorStop(0.55, '#E11D48');
        headGrad.addColorStop(1, '#881337');
        g.fillStyle = headGrad;
        g.beginPath();
        g.arc(shaftLen, 0, 28, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        // Specular velvet highlight
        g.fillStyle = 'rgba(255,255,255,0.34)';
        g.beginPath();
        g.arc(shaftLen - 9, -9, 7, 0, Math.PI * 2);
        g.fill();
        // White glove fingers wrapping handle
        g.fillStyle = '#FFF8E7';
        g.beginPath();
        g.roundRect(42, -16, 36, 32, 12);
        g.fill();
        g.stroke();
        g.restore();

        if (done && !won) {
          CINE.drawDangerVignette(g, w, h, 0.72, '#FF2E88');
        }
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
