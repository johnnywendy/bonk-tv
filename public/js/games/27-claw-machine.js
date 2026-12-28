import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 27: PLUSHIE CRANE! ("AIM & DROP!")
 * PERSPECTIVE: DIEGETIC HARDWARE FRAME (Glossy Japanese UFO Catcher Arcade Cabinet!)
 * Look straight through the diagonally glinting acrylic glass of a neon-pink UFO Catcher
 * arcade machine with mirrored back panel, receding chrome overhead gantry rails, prize pit
 * floor, and a physical foreground control deck with live ball-top joystick & red DROP button!
 */
const scalingSpec = {
  id: 'claw-machine',
  control: 'crane',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      slideSpeedFrac: l >= 2 ? DS.lerpLvl(l, 0.14, 0.56) : 0,
      tolRef: DS.lerpLvl(l, 68, 36),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec() {
    return 1.05;
  },
};

export const clawMachine = {
  id: 'claw-machine',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    let clawX = ctx.w * 0.24;
    let targetX = clawX;
    let clawY = 92;
    let phase = 'aim'; // aim | drop | lift | done
    let plushX = ctx.w * (0.32 + ((ctx.seed % 5) * 0.09));
    let shelfDir = 1;
    let grabbedPlush = false;
    let grabbedBoot = false;
    let grabbedBootSide = -1; // 0 = left boot, 1 = right boot
    let done = false;
    let won = false;
    let joyTilt = 0;
    const keys = { l: false, r: false };

    function getDropBtn(w, h) {
      const bw = Math.min(220, w - 96);
      return { x: w * 0.5 - bw * 0.38, y: h - 76, w: bw, h: 60 };
    }

    function currentTol(w, h) {
      return pCfg.tolRef * Math.max(0.75, DS.viewportScale(w, h).s);
    }

    function triggerDrop() {
      if (phase !== 'aim' || done) return;
      phase = 'drop';
      ctx.sound.pop(0.9);
    }

    return {
      _debugState: () => {
        const dropSpd = Math.max(540, ctx.h * 1.6);
        const dropSec = Math.max(0.05, (ctx.h * 0.66 - clawY) / dropSpd);
        const dropSlide = ctx.difficulty >= 4 ? pCfg.slideSpeedFrac * 0.52 : 0;
        const leadPlushX = Math.max(ctx.w * 0.26, Math.min(ctx.w * 0.74, plushX + shelfDir * ctx.w * dropSlide * dropSec));
        return {
          phase,
          clawX,
          plushX,
          leadPlushX,
          grabbedPlush,
          aligned: phase === 'aim' && Math.abs(clawX - leadPlushX) <= currentTol(ctx.w, ctx.h),
          dropBtn: getDropBtn(ctx.w, ctx.h),
          done,
          won,
        };
      },
      onPointerDown(x, y) {
        if (phase !== 'aim' || done) return;
        const btn = getDropBtn(ctx.w, ctx.h);
        if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
          triggerDrop();
        } else {
          targetX = x;
        }
      },
      onPointerMove(x, _y, _dx, _dy, down) {
        if (down && phase === 'aim' && !done) targetX = x;
      },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = true;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = true;
        if (code === 'Space' || code === 'Enter' || code === 'ArrowDown') triggerDrop();
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = false;
      },
      update(dt, _t, w, h) {
        if (done) return;
        if (phase === 'aim') {
          if (keys.l) targetX -= 460 * dt;
          if (keys.r) targetX += 460 * dt;
          targetX = Math.max(w * 0.16, Math.min(w * 0.84, targetX));
          const prevX = clawX;
          clawX += (targetX - clawX) * Math.min(1, dt * 16);
          const vx = (clawX - prevX) / Math.max(0.016, dt);
          joyTilt += (Math.max(-0.55, Math.min(0.55, vx / 420)) - joyTilt) * Math.min(1, dt * 14);

          if (pCfg.slideSpeedFrac > 0) {
            plushX += shelfDir * (w * pCfg.slideSpeedFrac) * dt;
            if (plushX > w * 0.74) { plushX = w * 0.74; shelfDir = -1; }
            if (plushX < w * 0.26) { plushX = w * 0.26; shelfDir = 1; }
          }
          ctx.progress(25);
        } else if (phase === 'drop') {
          joyTilt *= Math.exp(-10 * dt);
          if (ctx.difficulty >= 4 && pCfg.slideSpeedFrac > 0) {
            plushX += shelfDir * (w * pCfg.slideSpeedFrac * 0.52) * dt;
            if (plushX > w * 0.74) { plushX = w * 0.74; shelfDir = -1; }
            if (plushX < w * 0.26) { plushX = w * 0.26; shelfDir = 1; }
          }
          clawY += Math.max(540, h * 1.6) * dt;
          const prizeY = h * 0.66;
          ctx.progress(60);
          if (clawY >= prizeY) {
            clawY = prizeY;
            phase = 'lift';
            const tol = currentTol(w, h);
            if (Math.abs(clawX - plushX) <= tol) {
              grabbedPlush = true;
              ctx.sound.yank();
              ctx.juice.hitstop(0.05);
              ctx.juice.popWord('GOTCHA!! ✨', clawX, prizeY - 40, ctx.palette.yellow, 32);
            } else {
              grabbedBoot = true;
              grabbedBootSide = clawX < w * 0.5 ? 0 : 1;
              ctx.sound.bonk();
              ctx.juice.popWord(ctx.difficulty >= 6 ? 'PINCHED!! 🦀' : 'STINKY BOOT!!', clawX, prizeY - 40, ctx.palette.magenta, 28);
            }
          }
        } else if (phase === 'lift') {
          clawY -= Math.max(460, h * 1.45) * dt;
          if (grabbedPlush) plushX = clawX;
          if (clawY <= 110) {
            done = true;
            won = grabbedPlush;
            phase = 'done';
            if (won) {
              ctx.sound.airhorn();
              ctx.juice.mangaFlash(3, ctx.palette.yellow);
              ctx.progress(100);
              ctx.complete(true, 150);
            } else {
              ctx.complete(false, 0);
            }
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const tol = currentTol(w, h);
        const showGreenTell = ctx.difficulty <= 3;
        const aligned = showGreenTell && phase === 'aim' && Math.abs(clawX - plushX) <= tol;

        const headerH = 54;
        const deckTopY = h - 96;
        const railY = headerH + 22;
        const pitHorizonY = Math.round(h * 0.57);
        const frameW = 14;

        // 1. INTERIOR UFO CATCHER CABINET: Pastel-Neon Mirrored Back Wall + Receding Side Walls!
        g.save();
        const backGrad = g.createLinearGradient(0, headerH, 0, pitHorizonY);
        backGrad.addColorStop(0, '#1B1142');
        backGrad.addColorStop(0.5, '#301C6B');
        backGrad.addColorStop(1, '#4C1D95');
        g.fillStyle = backGrad;
        g.fillRect(0, headerH, w, deckTopY - headerH);

        // Mirrored glass back wall subtle vertical sheen stripes
        g.fillStyle = 'rgba(255, 255, 255, 0.05)';
        g.fillRect(w * 0.18, headerH, 26, pitHorizonY - headerH);
        g.fillRect(w * 0.25, headerH, 10, pitHorizonY - headerH);
        g.fillRect(w * 0.72, headerH, 22, pitHorizonY - headerH);

        // Interior Left & Right Receding Cabinet Side Walls
        for (const side of [-1, 1]) {
          const sx = side < 0 ? frameW : w - frameW;
          const ix = side < 0 ? frameW + 26 : w - frameW - 26;
          g.fillStyle = side < 0 ? 'rgba(16, 12, 42, 0.62)' : 'rgba(16, 12, 42, 0.55)';
          g.beginPath();
          g.moveTo(sx, headerH); g.lineTo(ix, headerH + 20);
          g.lineTo(ix, pitHorizonY); g.lineTo(sx, deckTopY);
          g.closePath();
          g.fill();
        }

        // 2. 3/4 Perspective Checkered Arcade Prize Pit Floor!
        CINE.drawPerspectiveFloor(g, {
          x0: frameW,
          x1: w - frameW,
          topY: pitHorizonY,
          botY: deckTopY,
          topInset: 26,
          vx: w * 0.5,
          vy: pitHorizonY - 120,
          cols: 6,
          rows: 4,
          topColor: '#3B1E6E',
          botColor: '#1E1140',
          seamColor: 'rgba(255, 46, 136, 0.25)',
          checkerColors: ['#31185E', '#25114A'],
        });

        // Colorful pastel prize capsules & background plushies piled along rear acrylic wall!
        const capColors = ['rgba(244, 114, 182, 0.35)', 'rgba(56, 189, 248, 0.35)', 'rgba(250, 204, 21, 0.35)', 'rgba(52, 211, 153, 0.35)'];
        for (let m = 0; m < 7; m++) {
          const mx = frameW + 34 + m * ((w - frameW * 2 - 68) / 6);
          const mr = 18 + (m % 2) * 5;
          g.fillStyle = capColors[m % capColors.length];
          g.strokeStyle = 'rgba(255, 255, 255, 0.25)';
          g.lineWidth = 2;
          g.beginPath();
          g.arc(mx, pitHorizonY - 2, mr, Math.PI, 0);
          g.closePath();
          g.fill();
          g.stroke();
          // Tiny capsule specular highlight dot
          g.fillStyle = 'rgba(255, 255, 255, 0.32)';
          g.beginPath();
          g.arc(mx - mr * 0.35, pitHorizonY - mr * 0.52, 3.5, 0, Math.PI * 2);
          g.fill();
        }

        // Clear Acrylic Prize Drop Chute Box tucked neatly in far bottom-left corner (behind Alfonso!)
        g.fillStyle = 'rgba(29, 233, 233, 0.14)';
        g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        g.lineWidth = 2.5;
        g.beginPath();
        g.roundRect(frameW + 6, deckTopY - 46, 44, 44, 6);
        g.fill();
        g.stroke();
        g.fillStyle = 'rgba(12, 8, 28, 0.62)';
        g.fillRect(frameW + 11, deckTopY - 32, 34, 26);

        // 3. Prizes Resting with Grounded Shadows Inside the Cabinet Pit!
        const prizeY = h * 0.69;
        const leftBootX = w * 0.16;
        const rightBootX = w * 0.84;

        if (!(grabbedBoot && grabbedBootSide === 0)) {
          CINE.drawGroundedShadow(g, leftBootX, prizeY + 26, 28, 9, 0.42);
          ctx.drawProp(g, 'boot', leftBootX, prizeY + 2, 72, 72, -0.15);
        }
        if (!(grabbedBoot && grabbedBootSide === 1)) {
          CINE.drawGroundedShadow(g, rightBootX, prizeY + 26, 28, 9, 0.42);
          if (ctx.difficulty >= 6) {
            ctx.scenes.drawCelText(g, '🦀', rightBootX, prizeY + 4, 42, ctx.palette.magenta);
          } else {
            ctx.drawProp(g, 'boot', rightBootX, prizeY + 2, 72, 72, 0.15);
          }
        }
        if (grabbedBoot) {
          if (ctx.difficulty >= 6 && grabbedBootSide === 1) {
            ctx.scenes.drawCelText(g, '🦀', clawX + Math.sin(t * 28) * 6, clawY + 42, 46, ctx.palette.magenta);
          } else {
            ctx.drawProp(g, 'boot', clawX, clawY + 42, 80, 80, Math.sin(t * 14) * 0.2);
          }
        }

        // Golden Alfonso Plushie with glowing floor prize ring, grounded shadow & plushie hang-tag!
        const py = grabbedPlush ? clawY + 46 : prizeY;
        if (!grabbedPlush) {
          CINE.drawGroundedShadow(g, plushX, prizeY + 34, 44, 13, 0.48);
          g.save();
          g.strokeStyle = aligned ? '#2EE89E' : '#FFE033';
          g.lineWidth = 3.5;
          g.beginPath();
          g.ellipse(plushX, prizeY + 33, 46, 14, 0, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }
        g.save();
        const auraGrad = g.createRadialGradient(plushX, py, 10, plushX, py, 64);
        auraGrad.addColorStop(0, aligned ? 'rgba(46, 232, 158, 0.55)' : 'rgba(255, 224, 51, 0.42)');
        auraGrad.addColorStop(1, 'rgba(255, 224, 51, 0)');
        g.fillStyle = auraGrad;
        g.beginPath(); g.arc(plushX, py, 64, 0, Math.PI * 2); g.fill();
        if (aligned) {
          g.strokeStyle = '#2EE89E';
          g.lineWidth = 4;
          g.beginPath();
          g.arc(plushX, py, 56 + Math.sin(t * 14) * 4, 0, Math.PI * 2);
          g.stroke();
        }
        g.restore();

        ctx.drawPuppet(g, 'alpaca', grabbedPlush ? 'hyped' : 'happy', plushX, py, 108, {
          rot: grabbedPlush ? Math.sin(t * 12) * 0.15 : 0,
          sticker: false,
        });
        // Cute yellow plushie arcade hang-tag dangling from Alfonso's ear!
        g.save();
        g.translate(plushX + 32, py - 24);
        g.rotate(0.28 + Math.sin(t * 5) * 0.08);
        g.fillStyle = '#FFE033';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.5;
        g.beginPath();
        g.roundRect(0, 0, 14, 20, 4);
        g.fill();
        g.stroke();
        g.fillStyle = '#EF4444';
        g.beginPath(); g.arc(7, 11, 3.5, 0, Math.PI * 2); g.fill();
        g.restore();

        // 4. Dual Overhead Chrome Gantry Rails + Vertical Laser Sight & Articulated 3-Prong Chrome Claw!
        g.fillStyle = '#94A3B8';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.fillRect(frameW, railY - 7, w - frameW * 2, 7);
        g.strokeRect(frameW, railY - 7, w - frameW * 2, 7);
        g.fillStyle = '#E2E8F0';
        g.fillRect(frameW, railY + 2, w - frameW * 2, 9);
        g.strokeRect(frameW, railY + 2, w - frameW * 2, 9);

        if (phase === 'aim') {
          g.save();
          const coneGrad = g.createLinearGradient(clawX, clawY + 20, clawX, prizeY + 20);
          coneGrad.addColorStop(0, aligned ? 'rgba(46, 232, 158, 0.30)' : 'rgba(29, 233, 233, 0.16)');
          coneGrad.addColorStop(1, 'rgba(29, 233, 233, 0.02)');
          g.fillStyle = coneGrad;
          g.beginPath();
          g.moveTo(clawX - 14, clawY + 20); g.lineTo(clawX + 14, clawY + 20);
          g.lineTo(clawX + 44, prizeY + 28); g.lineTo(clawX - 44, prizeY + 28);
          g.closePath();
          g.fill();

          g.strokeStyle = aligned ? '#2EE89E' : 'rgba(29, 233, 233, 0.6)';
          g.lineWidth = aligned ? 5 : 3;
          g.setLineDash([8, 8]);
          g.beginPath();
          g.moveTo(clawX, clawY + 34);
          g.lineTo(clawX, prizeY + 14);
          g.stroke();
          g.setLineDash([]);
          g.restore();
        }

        // Steel hoist cable + carriage trolley
        g.save();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 7;
        g.beginPath(); g.moveTo(clawX, railY + 8); g.lineTo(clawX, clawY); g.stroke();
        g.strokeStyle = '#DCE6F2';
        g.lineWidth = 3;
        g.stroke();

        // Motorized carriage box on rails
        g.fillStyle = aligned ? '#2EE89E' : ctx.palette.cyan;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(clawX - 24, railY - 12, 48, 28, 8);
        g.fill();
        g.stroke();
        if (phase === 'aim') {
          const slidePulse = Math.sin(t * 10) * 3;
          ctx.scenes.drawCelText(g, '◀', clawX - 38 - slidePulse, railY + 3, 15, ctx.palette.yellow);
          ctx.scenes.drawCelText(g, '▶', clawX + 38 + slidePulse, railY + 3, 15, ctx.palette.yellow);
        }

        // Articulated 3-Prong Chrome Japanese UFO Catcher Claw!
        const spread = phase === 'lift' ? 18 : 38;
        // Subtle 3rd center back prong for 3D depth
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 7;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(clawX, clawY + 4); g.lineTo(clawX, clawY + 34);
        g.stroke();
        g.strokeStyle = '#94A3B8';
        g.lineWidth = 3;
        g.stroke();

        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 10;
        g.beginPath();
        g.moveTo(clawX - 8, clawY);
        g.lineTo(clawX - spread, clawY + 26);
        g.lineTo(clawX - spread * 0.65, clawY + 50);
        g.moveTo(clawX + 8, clawY);
        g.lineTo(clawX + spread, clawY + 26);
        g.lineTo(clawX + spread * 0.65, clawY + 50);
        g.stroke();
        g.strokeStyle = '#E8F0F8';
        g.lineWidth = 4.5;
        g.stroke();

        g.fillStyle = aligned ? '#2EE89E' : ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(clawX, clawY, 15, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // 5. DIEGETIC FRONT ACRYLIC GLASS GLARE + NEON-PINK ARCADE CABINET HARDWARE FRAME!
        g.save();
        g.fillStyle = 'rgba(255, 255, 255, 0.08)';
        g.beginPath();
        g.moveTo(w * 0.08, headerH); g.lineTo(w * 0.24, headerH);
        g.lineTo(frameW, headerH + 140); g.lineTo(frameW, headerH + 84);
        g.closePath();
        g.fill();
        g.beginPath();
        g.moveTo(w * 0.80, headerH); g.lineTo(w * 0.90, headerH);
        g.lineTo(w * 0.56, deckTopY); g.lineTo(w * 0.46, deckTopY);
        g.closePath();
        g.fill();
        g.restore();

        // Left & Right Chunky Neon-Pink Metal Arcade Cabinet Corner Pillars with Silver Rivets!
        const cabCol = aligned ? '#10B981' : '#EC4899';
        g.fillStyle = cabCol;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.fillRect(0, headerH, frameW, deckTopY - headerH);
        g.strokeRect(0, headerH, frameW, deckTopY - headerH);
        g.fillRect(w - frameW, headerH, frameW, deckTopY - headerH);
        g.strokeRect(w - frameW, headerH, frameW, deckTopY - headerH);
        g.fillStyle = '#E2E8F0';
        for (const ry of [headerH + 22, (headerH + deckTopY) * 0.5, deckTopY - 22]) {
          g.beginPath(); g.arc(frameW * 0.5, ry, 2.5, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(w - frameW * 0.5, ry, 2.5, 0, Math.PI * 2); g.fill();
        }

        // Top Illuminated UFO Catcher Marquee Header with Chasing Carnival Bulbs!
        const marqGrad = g.createLinearGradient(0, 0, 0, headerH);
        marqGrad.addColorStop(0, '#FF2E88');
        marqGrad.addColorStop(1, '#BE185D');
        g.fillStyle = marqGrad;
        g.fillRect(0, 0, w, headerH);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.strokeRect(0, 0, w, headerH);

        // Chasing warm incandescent marquee bulbs across header!
        const bulbs = 9;
        for (let b = 0; b < bulbs; b++) {
          const bx = 22 + b * ((w - 44) / (bulbs - 1));
          const on = (Math.floor(t * 7) + b) % 2 === 0;
          g.fillStyle = on ? '#FEF08A' : '#831843';
          g.beginPath();
          g.arc(bx, headerH - 11, 5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        ctx.scenes.drawCelText(
          g,
          won ? '★ WINNER!! ★' : done ? 'TRY AGAIN!' : aligned ? '★ LOCKED ON!! ★' : '★ BONK CATCHER ★',
          w * 0.5,
          22,
          18,
          won || aligned ? '#A7F3D0' : '#FEF08A'
        );

        // 6. FOREGROUND SLOPED PHYSICAL ARCADE CONTROL DECK (Live Candy Joystick + 3D Red DROP Button!)
        const deckGrad = g.createLinearGradient(0, deckTopY, 0, h);
        deckGrad.addColorStop(0, '#F472B6');
        deckGrad.addColorStop(0.2, '#EC4899');
        deckGrad.addColorStop(1, '#9D174D');
        g.fillStyle = deckGrad;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.fillRect(0, deckTopY, w, h - deckTopY);
        g.strokeRect(0, deckTopY, w, h - deckTopY);

        // Metallic bevel highlight strip on control deck lip
        g.fillStyle = 'rgba(255, 255, 255, 0.28)';
        g.fillRect(4, deckTopY + 3, w - 8, 8);

        // Left: Physical Animated Candy Ball-Top Arcade Joystick!
        const jx = Math.max(44, w * 0.14);
        const jy = deckTopY + 56;
        g.save();
        // Black rubber dust washer
        g.fillStyle = '#1E1B2E';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(jx, jy + 8, 22, 10, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        // Tilting chrome joystick shaft
        const tipX = jx + Math.sin(joyTilt) * 24;
        const tipY = jy - 22;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 10;
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(jx, jy + 6); g.lineTo(tipX, tipY); g.stroke();
        g.strokeStyle = '#E2E8F0';
        g.lineWidth = 4.5;
        g.stroke();
        // Glossy cyan candy ball-top!
        g.fillStyle = '#06B6D4';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(tipX, tipY, 16, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = 'rgba(255, 255, 255, 0.55)';
        g.beginPath();
        g.arc(tipX - 5, tipY - 5, 5, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Center-Right: Physical Chunky 3D Illuminated Arcade DROP Button (exact getDropBtn hitbox!)
        const btn = getDropBtn(w, h);
        const pressed = phase !== 'aim';
        const pulse = aligned ? 1 + Math.sin(t * 16) * 0.035 : 1;
        g.save();
        g.translate(btn.x + btn.w / 2, btn.y + btn.h / 2);
        g.scale(pulse, pulse);
        // Thick black button bezel socket
        g.fillStyle = '#12101A';
        g.beginPath();
        g.roundRect(-btn.w / 2 - 4, -btn.h / 2 + 2, btn.w + 8, btn.h + 8, 20);
        g.fill();
        // Raised illuminated button cap (depresses physically on DROP!)
        const pressOff = pressed ? 5 : 0;
        g.fillStyle = pressed ? '#64748B' : aligned ? '#2EE89E' : '#FFE033';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(-btn.w / 2, -btn.h / 2 + pressOff, btn.w, btn.h - 2, 17);
        g.fill();
        g.stroke();
        // Gloss dome highlight
        if (!pressed) {
          g.fillStyle = 'rgba(255, 255, 255, 0.35)';
          g.beginPath();
          g.roundRect(-btn.w / 2 + 8, -btn.h / 2 + 5, btn.w - 16, 13, 8);
          g.fill();
        }
        ctx.scenes.drawCelText(
          g,
          pressed ? 'DROPPING…' : aligned ? '★ DROP!! ★' : '⬇ DROP!!',
          0,
          pressOff + 2,
          20,
          ctx.palette.ink
        );
        g.restore();

        g.restore();
      },
      onTimeout() {
        if (!done) {
          done = true;
          const secured = won || grabbedPlush;
          won = secured;
          if (secured) ctx.progress(100);
          ctx.complete(secured, secured ? 110 : 0);
        }
      },
      destroy() {},
    };
  },
};
