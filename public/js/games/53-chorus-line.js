import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 53: KICKLINE SYNC! ("KICK ON BEAT!")
 * Perspective: Isometric / 3/4 Diorama — Diagonal wing shot of a Broadway kickline on
 * polished oak floorboards under golden lighting trusses; NPCs #1-#3 recede along the
 * stage diagonal while YOUR star stands largest in right foreground atop a gold star plate!
 */
const scalingSpec = {
  id: 'chorus-line',
  control: 'kickline-sync',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      kicksNeeded: DS.stepLvl(l, [2, 2, 2, 2, 3, 3, 3, 3, 3, 3]),
      beatSec: DS.lerpLvl(l, 0.36, 0.16),
      windowFrac: DS.lerpLvl(l, 0.42, 0.24),
      reverseSweep: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.kicksNeeded * p.beatSec * 3.0;
  },
};

export const chorusLine = {
  id: 'chorus-line',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const myCast = ctx.myCastId || 'shiba';
    const npcPool = ['cockatoo', 'hippo', 'alpaca', 'frog', 'shiba', 'bear'].filter((id) => id !== myCast);
    const dancers = [npcPool[0], npcPool[1], npcPool[2], myCast];
    const mySlot = 3;

    let sweepPos = 0;
    let sweepDir = 1;
    let lastTickSlot = 0;
    let kicks = 0;
    let kickAnim = 0;
    let kickedThisPass = false;
    let lockoutT = 0;
    let reverseCueT = 0;
    let done = false;
    let won = false;

    function isMyTurn() {
      return Math.abs(sweepPos - mySlot) <= p.windowFrac;
    }

    function slotX(slot, w) {
      return w * (0.15 + slot * 0.232);
    }

    function slotFloorY(slot, h) {
      // Diagonal 3/4 Broadway wing stagger: NPC #0 is deeper upstage, YOUR star (#3) is closest in foreground!
      return h * (0.68 + slot * 0.042);
    }

    function doKick() {
      if (done || lockoutT > 0) return;
      kickAnim = 1;
      if (isMyTurn() && !kickedThisPass) {
        kickedThisPass = true;
        kicks++;
        ctx.sound.combo(kicks * 2);
        ctx.sound.slap();
        ctx.juice.hitstop(0.035);
        const mx = slotX(mySlot, ctx.w);
        ctx.juice.burst(mx, ctx.h * 0.56, { count: 16, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.mint], speed: 260, size: 12 });
        ctx.juice.popWord('HIGH KICK!! 💃', mx - 18, ctx.h * 0.36, ctx.palette.yellow, 28);
        ctx.progress((kicks / p.kicksNeeded) * 100);
        if (kicks >= p.kicksNeeded) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(3, ctx.palette.yellow);
          ctx.complete(true, 145);
        }
      } else {
        lockoutT = 0.35;
        ctx.sound.bonk();
        ctx.juice.punch(7, 5, 0.04, 9);
        ctx.juice.popWord('TRIPPED!!', slotX(mySlot, ctx.w) - 18, ctx.h * 0.42, ctx.palette.magenta, 28);
      }
    }

    return {
      _debugState: () => ({ sweepPos, mySlot, isMyTurn: isMyTurn() && lockoutT <= 0, kickedThisPass, lockoutT, kicks, kicksNeeded: p.kicksNeeded, done, won }),
      onPointerDown() { doKick(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') doKick(); },
      update(dt) {
        if (kickAnim > 0) kickAnim = Math.max(0, kickAnim - dt * 4);
        if (lockoutT > 0) lockoutT = Math.max(0, lockoutT - dt);
        if (reverseCueT > 0) reverseCueT = Math.max(0, reverseCueT - dt);
        if (done) return;

        sweepPos += (sweepDir * dt) / p.beatSec;

        const curSlot = Math.max(0, Math.min(3, Math.floor(sweepPos + 0.5)));
        if (curSlot !== lastTickSlot) {
          lastTickSlot = curSlot;
          ctx.sound.tick();
        }

        if (p.reverseSweep) {
          if (sweepPos >= 3.32) {
            sweepPos = 3.32;
            sweepDir = -1;
            reverseCueT = 0.3;
          }
          if (sweepPos <= 1.2) {
            sweepPos = 1.2;
            sweepDir = 1;
            kickedThisPass = false;
            reverseCueT = 0.3;
          }
          if (sweepPos < 2.2) kickedThisPass = false;
        } else if (sweepPos >= 3.5) {
          sweepPos = 0.2;
          kickedThisPass = false;
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;
        const hot = !done && isMyTurn() && !kickedThisPass && lockoutT <= 0;

        // 1. Broadway Crimson Velvet Stage Backdrop & Starburst Curtain!
        const bgGrad = g.createLinearGradient(0, 0, 0, h * 0.62);
        bgGrad.addColorStop(0, '#1B0721');
        bgGrad.addColorStop(0.55, '#4A1030');
        bgGrad.addColorStop(1, '#2D091D');
        g.fillStyle = bgGrad;
        g.fillRect(0, 0, w, h);

        // Vertical velvet curtain pleats + Art-Deco golden Broadway sunburst arch!
        g.save();
        for (let sx = 0; sx < w; sx += 28) {
          g.fillStyle = (Math.floor(sx / 28) % 2 === 0) ? 'rgba(0,0,0,0.18)' : 'rgba(255, 224, 51, 0.04)';
          g.fillRect(sx, 0, 14, h * 0.56);
        }
        // Subtle Art-Deco radiating gold sunburst behind kickline
        const sunX = w * 0.5;
        const sunY = h * 0.54;
        g.strokeStyle = 'rgba(245, 158, 11, 0.22)';
        g.lineWidth = 3;
        for (let r = 0; r < 9; r++) {
          const a = Math.PI + (r / 8) * Math.PI;
          g.beginPath();
          g.moveTo(sunX, sunY);
          g.lineTo(sunX + Math.cos(a) * w * 0.58, sunY + Math.sin(a) * h * 0.34);
          g.stroke();
        }
        for (const rad of [0.24, 0.36]) {
          g.strokeStyle = 'rgba(251, 191, 36, 0.32)';
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(sunX, sunY, w * rad, Math.PI, 0, false);
          g.stroke();
        }
        // Crisp crimson velvet side wing drapes framing Broadway proscenium depth
        g.fillStyle = '#7F1D1D';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(0, 48); g.lineTo(w * 0.09, 48); g.quadraticCurveTo(w * 0.04, h * 0.34, 0, h * 0.54); g.closePath();
        g.fill(); g.stroke();
        g.beginPath();
        g.moveTo(w, 48); g.lineTo(w * 0.91, 48); g.quadraticCurveTo(w * 0.96, h * 0.34, w, h * 0.54); g.closePath();
        g.fill(); g.stroke();

        for (let s = 0; s < 14; s++) {
          const sx = ((s * 73 + 23) % 92 + 4) * 0.01 * w;
          const sy = ((s * 39 + 19) % 34 + 14) * 0.01 * h;
          g.fillStyle = `rgba(255, 232, 110, ${(0.3 + 0.4 * Math.sin(t * 5 + s)).toFixed(2)})`;
          g.beginPath();
          g.arc(sx, sy, 2.5, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();

        // 2. Perspective 3/4 Golden-Oak Broadway Stage Floor!
        const stageTop = h * 0.54;
        g.fillStyle = '#3B180B';
        g.fillRect(0, stageTop, w, h - stageTop);
        CINE.drawPerspectiveFloor(g, {
          vx: w * 0.28,
          vy: h * 0.20,
          topY: stageTop,
          botY: h + 16,
          topInset: 0,
          x0: -70,
          x1: w + 70,
          cols: 9,
          rows: 6,
          topColor: '#B86A2E',
          botColor: '#693312',
          seamColor: 'rgba(22, 12, 8, 0.40)',
        });

        // 3. Bolted Gleaming Gold Star Floor-Plate Under YOUR Foreground Dancer (Slot #3)!
        const myX = slotX(mySlot, w);
        const myFloorY = slotFloorY(mySlot, h);
        g.save();
        g.fillStyle = hot ? ctx.palette.mint : lockoutT > 0 ? ctx.palette.magenta : '#F59E0B';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.ellipse(myX, myFloorY + 6, Math.min(54, w * 0.135), 18, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = hot ? '#A7F3D0' : '#FEF08A';
        g.beginPath();
        g.ellipse(myX, myFloorY + 5, Math.min(42, w * 0.105), 12, 0, 0, Math.PI * 2);
        g.fill();
        ctx.scenes.drawCelText(g, '★', myX, myFloorY + 6, 17, INK, 'center', 0);
        g.restore();

        // 4. Continuous Volumetric Sweeping Broadway Spotlight Beam (layered cleanly behind overhead par-cans!)
        const clampedSweep = Math.max(-0.1, Math.min(3.35, sweepPos));
        const spotX = slotX(clampedSweep, w);
        const spotFloorY = slotFloorY(clampedSweep, h) + 6;
        const beamW = Math.min(68, w * 0.17);
        g.save();
        const beamGrad = g.createLinearGradient(spotX, h * 0.135, spotX, spotFloorY + 18);
        if (hot) {
          beamGrad.addColorStop(0, 'rgba(46, 232, 158, 0.52)');
          beamGrad.addColorStop(0.75, 'rgba(46, 232, 158, 0.24)');
          beamGrad.addColorStop(1, 'rgba(46, 232, 158, 0.04)');
        } else {
          beamGrad.addColorStop(0, 'rgba(255, 224, 51, 0.36)');
          beamGrad.addColorStop(0.75, 'rgba(255, 224, 51, 0.16)');
          beamGrad.addColorStop(1, 'rgba(255, 224, 51, 0.03)');
        }
        g.fillStyle = beamGrad;
        g.beginPath();
        g.moveTo(spotX - 14, h * 0.135);
        g.lineTo(spotX + 14, h * 0.135);
        g.lineTo(spotX + beamW, spotFloorY + 18);
        g.lineTo(spotX - beamW, spotFloorY + 18);
        g.closePath();
        g.fill();

        g.fillStyle = hot ? 'rgba(46, 232, 158, 0.44)' : 'rgba(255, 224, 51, 0.28)';
        g.strokeStyle = hot ? '#2EE89E' : 'rgba(255, 224, 51, 0.65)';
        g.lineWidth = hot ? 4 : 2;
        g.beginPath();
        g.ellipse(spotX, spotFloorY, beamW * 0.72, 16, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // 5. Overhead Broadway Brass Lighting Rig & 4-Beat Rhythm Par-Can Lamps (IN FRONT of beam origin!)
        g.save();
        g.fillStyle = '#1E1530';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.fillRect(-4, 0, w + 8, 50);
        g.strokeRect(-4, 0, w + 8, 50);
        g.fillStyle = '#F59E0B';
        g.fillRect(0, 44, w, 6);

        const pipGap = 30;
        const pStart = w * 0.5 - ((p.kicksNeeded - 1) * pipGap) * 0.5;
        for (let k = 0; k < p.kicksNeeded; k++) {
          const px = pStart + k * pipGap;
          const ok = k < kicks;
          g.fillStyle = ok ? ctx.palette.mint : '#311E4D';
          g.strokeStyle = ok ? INK : 'rgba(255, 224, 130, 0.35)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(px, 23, ok ? 10 : 8, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          if (ok) ctx.scenes.drawCelText(g, '★', px, 24, 12, INK, 'center', 0);
        }

        for (let i = 0; i < 4; i++) {
          const lx = slotX(i, w);
          const ly = h * 0.135;
          const active = Math.abs(sweepPos - i) < 0.45;
          g.strokeStyle = '#64748B';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(lx, 50);
          g.lineTo(lx, ly - 10);
          g.stroke();
          g.fillStyle = i === mySlot ? (active ? ctx.palette.mint : ctx.palette.yellow) : active ? ctx.palette.yellow : '#271A42';
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(lx, ly, active ? 17 : 13, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, i === mySlot ? '★' : String(i + 1), lx, ly + 1, active ? 15 : 12, active || i === mySlot ? INK : ctx.palette.cream, 'center', 0);
        }
        g.restore();

        // 6. Four Diagonal Depth-Sorted Broadway Dancers (NPCs #0->#2 smaller upstage, YOUR star #3 largest in foreground!)
        for (let i = 0; i < 4; i++) {
          const dx = slotX(i, w);
          const floorY = slotFloorY(i, h);
          const depthScale = 0.84 + i * 0.095;
          const dancerSize = Math.min(110, w * 0.225) * depthScale;
          const isMe = i === mySlot;
          const prox = Math.max(0, 1 - Math.abs(sweepPos - i) / 0.55);
          const kickPower = isMe ? kickAnim : prox;
          const lift = isMe ? kickAnim * 30 : prox * 20;
          const dy = floorY - dancerSize * 0.82;
          const expr = isMe
            ? (won ? 'hyped' : lockoutT > 0 ? 'shocked' : hot ? 'hyped' : 'idle')
            : (prox > 0.4 ? 'happy' : 'idle');

          // Grounded cast shadow on polished oak floorboards
          CINE.drawGroundedShadow(g, dx, floorY + 4, dancerSize * 0.36, 10, 0.44);

          // Standing leg + high-kicking Broadway leg with shiny crimson tap-shoes!
          const hipY = dy - lift + dancerSize * 0.36;
          const legLen = dancerSize * 0.48;
          const kickAng = -0.15 - kickPower * (isMe ? 1.55 : 1.25);
          g.save();
          g.lineCap = 'round';
          g.strokeStyle = INK;
          g.lineWidth = 10 * depthScale;
          g.beginPath(); g.moveTo(dx - 7, hipY); g.lineTo(dx - 10, hipY + legLen); g.stroke();
          g.strokeStyle = '#FFF6E5';
          g.lineWidth = 5 * depthScale;
          g.stroke();

          const footX = dx + 6 + Math.cos(kickAng + Math.PI * 0.5) * legLen;
          const footY = hipY + Math.sin(kickAng + Math.PI * 0.5) * legLen;
          g.strokeStyle = INK;
          g.lineWidth = 10 * depthScale;
          g.beginPath(); g.moveTo(dx + 6, hipY); g.lineTo(footX, footY); g.stroke();
          g.strokeStyle = '#FFF6E5';
          g.lineWidth = 5 * depthScale;
          g.stroke();

          for (const [sx, sy] of [[dx - 10, hipY + legLen], [footX, footY]]) {
            g.fillStyle = '#FF2E88';
            g.strokeStyle = INK;
            g.lineWidth = 3;
            g.beginPath();
            g.ellipse(sx + 5, sy, 10 * depthScale, 6 * depthScale, 0, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
          if (kickPower > 0.35) {
            g.strokeStyle = isMe ? '#2EE89E' : '#FFE033';
            g.lineWidth = 3.5;
            g.beginPath();
            g.arc(dx + 6, hipY, legLen * 0.92, 0.25, 1.35, false);
            g.stroke();
          }
          g.restore();

          ctx.drawPuppet(g, dancers[i], expr, dx, dy - lift, dancerSize, {
            sticker: false,
            rot: isMe ? (lockoutT > 0 ? Math.sin(t * 50) * 0.22 : -kickAnim * 0.22) : -prox * 0.14,
            armWave: t * 10 + i,
          });

          // Subtle golden crown/arrow hovering gently over YOUR foreground dancer (no comic pill!)
          if (isMe && !done) {
            const bobY = dy - dancerSize * 0.64 + Math.sin(t * 10) * 5;
            g.save();
            g.fillStyle = hot ? ctx.palette.mint : ctx.palette.yellow;
            g.strokeStyle = INK;
            g.lineWidth = 3.5;
            g.beginPath();
            g.moveTo(dx - 13, bobY - 10);
            g.lineTo(dx + 13, bobY - 10);
            g.lineTo(dx, bobY + 8);
            g.closePath();
            g.fill();
            g.stroke();
            g.restore();
          }
        }

        // 7. Foreground Brass Stage Apron Footlights Along Bottom Edge!
        g.save();
        g.fillStyle = '#2B100A';
        g.fillRect(0, h - 22, w, 26);
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath(); g.moveTo(0, h - 22); g.lineTo(w, h - 22); g.stroke();
        for (let b = 0; b < 7; b++) {
          const bx = w * (0.08 + (b / 6) * 0.84);
          g.fillStyle = hot ? '#2EE89E' : '#FFE866';
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(bx, h - 14, 9, Math.PI, 0, false);
          g.closePath();
          g.fill();
          g.stroke();
        }
        g.restore();

        if (p.reverseSweep && reverseCueT > 0 && !done) {
          ctx.scenes.drawCelText(g, sweepDir < 0 ? '⬅ REVERSE!' : '➡ BACK!', w * 0.5, h * 0.88, 18, ctx.palette.cyan, 'center', 0);
        }
        if (lockoutT > 0) {
          CINE.drawDangerVignette(g, w, h, 0.55, '#FF2E88');
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(kicks >= p.kicksNeeded, 0);
        }
      },
      destroy() {},
    };
  },
};
