import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 21: RED CARPET FLASH! ("POSE NOW!")
 * PERSPECTIVE: DIEGETIC HARDWARE FRAME (Vintage Press Camera Viewfinder & Twin Flashbulbs!)
 * Peer through a vintage pebbled-leather & brushed-chrome press camera viewfinder aimed down
 * a plush red carpet! Feints smoke the side pilot bulb; the real shot blazes the main Fresnel
 * flashbulb and spins closing metallic shutter iris blades over the lens! Zero text pills!
 */
const scalingSpec = {
  id: 'photo-bomb',
  control: 'feint-pose',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      hasFeint: l >= 2,
      doubleFeint: l >= 9,
      waitSec: DS.lerpLvl(l, 0.92, 0.44),
      feintSec: DS.lerpLvl(l, 0.62, 0.36),
      flashWindow: DS.lerpLvl(l, 1.15, 0.38),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.waitSec + (p.hasFeint ? p.feintSec * (p.doubleFeint ? 1.8 : 1) : 0) + 0.15;
  },
};

export const photoBomb = {
  id: 'photo-bomb',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let feintsLeft = pCfg.doubleFeint ? (rng() < 0.72 ? 2 : 1) : pCfg.hasFeint ? (rng() < 0.78 ? 1 : 0) : 0;
    let feintCount = 0;
    let phase = 'wait';
    let timer = pCfg.waitSec * (0.85 + rng() * 0.3);
    const flashWindow = pCfg.flashWindow;
    let done = false;
    let won = false;
    let posedEarly = false;
    const poseSpring = ctx.spring(1, 340, 12);

    function startFlash() {
      phase = 'flash';
      timer = flashWindow;
      ctx.sound.pop(1.5);
      ctx.juice.flash('#FFF6E5', 0.45);
    }

    function hitPose() {
      if (done) return;
      done = true;
      poseSpring.impulse(10);
      if (phase === 'flash') {
        won = true;
        ctx.sound.airhorn();
        ctx.sound.slap();
        ctx.juice.flash('#FFFFFF', 0.9);
        ctx.juice.mangaFlash(3, ctx.palette.yellow);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.5, {
          count: 26,
          shape: 'star',
          colors: [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan],
          speed: 350,
          size: 14,
        });
        ctx.juice.popWord('ICONIC!! 📸', ctx.w * 0.5, ctx.h * 0.54, ctx.palette.yellow, 40);
        ctx.progress(100);
        ctx.complete(true, Math.round((timer / flashWindow) * 150));
      } else {
        posedEarly = true;
        won = false;
        ctx.sound.bonk();
        ctx.juice.punch(12, 8, 0.08, 16);
        ctx.juice.popWord(phase === 'feint' ? 'FEINTED!! 🤣' : 'BLINKED!!', ctx.w * 0.5, ctx.h * 0.54, ctx.palette.magenta, 36);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ phase, timer, feintsLeft, feintCount, done, won }),
      onPointerDown() { hitPose(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') hitPose(); },
      update(dt) {
        poseSpring.step(dt);
        if (done) return;
        timer -= dt;
        if (phase === 'wait' && timer <= 0) {
          if (feintsLeft > 0) {
            feintsLeft--;
            feintCount++;
            phase = 'feint';
            timer = pCfg.feintSec;
            ctx.sound.tick(false);
            ctx.juice.popWord(
              feintCount >= 2 ? 'PSYCH!! STILL WAIT!' : 'WAIT—NOT YET!',
              ctx.w * 0.5,
              ctx.h * 0.42,
              ctx.palette.cyan,
              28
            );
          } else {
            startFlash();
          }
        } else if (phase === 'feint' && timer <= 0) {
          if (feintsLeft > 0) {
            phase = 'wait';
            timer = 0.24;
          } else {
            startFlash();
          }
        } else if (phase === 'flash') {
          ctx.progress(Math.min(95, 50 + (1 - timer / flashWindow) * 45));
          if (timer <= 0) {
            done = true;
            won = false;
            ctx.sound.bonk();
            ctx.juice.popWord('MISSED SHOT!', ctx.w * 0.5, ctx.h * 0.54, ctx.palette.magenta, 34);
            ctx.complete(false, 0);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const isFlash = phase === 'flash' && !done;
        const isFeint = phase === 'feint' && !done;
        const topDeckH = 74;
        const botDeckH = 92;
        const vfX = 14;
        const vfY = topDeckH;
        const vfW = w - 28;
        const vfH = h - topDeckH - botDeckH;

        // 1. DIEGETIC HARDWARE FRAME: Vintage Press Camera Pebbled-Leather & Brushed-Chrome Body!
        g.save();
        const bodyGrad = g.createLinearGradient(0, 0, w, h);
        bodyGrad.addColorStop(0, '#27272A');
        bodyGrad.addColorStop(0.5, '#18181B');
        bodyGrad.addColorStop(1, '#09090B');
        g.fillStyle = bodyGrad;
        g.fillRect(0, 0, w, h);

        // Brushed chrome top camera plate housing Twin Vintage Reflector Flashbulbs!
        const chromeGrad = g.createLinearGradient(0, 0, 0, topDeckH);
        chromeGrad.addColorStop(0, '#E2E8F0');
        chromeGrad.addColorStop(0.5, '#94A3B8');
        chromeGrad.addColorStop(1, '#475569');
        g.fillStyle = chromeGrad;
        g.fillRect(0, 0, w, topDeckH - 6);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath(); g.moveTo(0, topDeckH - 6); g.lineTo(w, topDeckH - 6); g.stroke();

        // Main Center Vintage Ribbed Parabolic Graflex Reflector Flashbowl (Blazes Gold on 'flash'!)
        const mainFX = w * 0.5;
        const mainFY = 35;
        g.fillStyle = isFlash ? '#FEF08A' : '#475569';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath(); g.arc(mainFX, mainFY, 28, 0, Math.PI * 2); g.fill(); g.stroke();
        // Parabolic radial sunburst reflector ribs
        g.strokeStyle = isFlash ? '#F59E0B' : '#94A3B8';
        g.lineWidth = 1.6;
        for (let r = 0; r < 12; r++) {
          const ra = (r / 12) * Math.PI * 2;
          g.beginPath();
          g.moveTo(mainFX + Math.cos(ra) * 9, mainFY + Math.sin(ra) * 9);
          g.lineTo(mainFX + Math.cos(ra) * 25, mainFY + Math.sin(ra) * 25);
          g.stroke();
        }
        g.lineWidth = 2;
        g.beginPath(); g.arc(mainFX, mainFY, 17, 0, Math.PI * 2); g.stroke();
        g.fillStyle = isFlash ? '#FFFFFF' : '#E2E8F0';
        g.beginPath(); g.arc(mainFX, mainFY, 9, 0, Math.PI * 2); g.fill(); g.stroke();
        if (isFlash) {
          const flGlow = g.createRadialGradient(mainFX, mainFY, 6, mainFX, mainFY, 92);
          flGlow.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
          flGlow.addColorStop(0.45, 'rgba(254, 240, 138, 0.55)');
          flGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
          g.fillStyle = flGlow;
          g.beginPath(); g.arc(mainFX, mainFY, 92, 0, Math.PI * 2); g.fill();
        }

        // Side Pilot Flashbulb Dish on left (Pops cyan spark & gray smoke on 'feint'!)
        const sideFX = 60;
        const sideFY = 36;
        g.fillStyle = isFeint ? '#38BDF8' : '#1E293B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath(); g.arc(sideFX, sideFY, 18, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = isFeint ? '#E0F2FE' : '#64748B';
        g.beginPath(); g.arc(sideFX, sideFY, 7, 0, Math.PI * 2); g.fill();
        if (isFeint) {
          g.fillStyle = 'rgba(203, 213, 225, 0.72)';
          g.beginPath();
          g.arc(sideFX - 10, sideFY - 14, 10, 0, Math.PI * 2);
          g.arc(sideFX + 8, sideFY - 18, 12, 0, Math.PI * 2);
          g.fill();
        }

        // Vintage Knurled Film-Advance Dial & Ready LED on right top deck!
        CINE.drawRotaryKnob(g, w - 58, 36, 17, t * 0.4, {
          bodyColor: '#1E293B',
          accentColor: isFlash ? '#2EE89E' : '#FACC15',
        });

        // 2. RECESSED OPTICAL VIEWFINDER SHOWING PERSPECTIVE RED CARPET PREMIERE!
        g.save();
        g.beginPath();
        g.roundRect(vfX, vfY, vfW, vfH, 14);
        g.clip();

        // Step-and-Repeat Gold Star Press Wall behind the stars!
        const wallBotY = vfY + vfH * 0.60;
        const wallGrad = g.createLinearGradient(0, vfY, 0, wallBotY);
        wallGrad.addColorStop(0, '#1E113A');
        wallGrad.addColorStop(1, '#3B1D60');
        g.fillStyle = wallGrad;
        g.fillRect(vfX, vfY, vfW, wallBotY - vfY);

        // Diagonal gold step-and-repeat star watermark backdrop
        g.save();
        g.globalAlpha = 0.24;
        for (let wy = vfY + 64; wy < wallBotY - 12; wy += 44) {
          for (let wx = vfX + 26; wx < vfX + vfW; wx += 52) {
            ctx.scenes.drawCelText(g, '★', wx + ((wy % 88 === 0) ? 0 : 22), wy, 17, '#FACC15');
          }
        }
        g.restore();

        // Backlit Hollywood "CH 88 PREMIERE" Golden Marquee Arch filling upper viewfinder!
        const mqW = vfW - 36;
        const mqX = vfX + 18;
        const mqY = vfY + 14;
        g.fillStyle = '#4C0519';
        g.strokeStyle = '#FACC15';
        g.lineWidth = 4;
        g.beginPath(); g.roundRect(mqX, mqY, mqW, 44, 10); g.fill(); g.stroke();
        for (let b = 0; b < 9; b++) {
          const bx = mqX + 14 + b * ((mqW - 28) / 8);
          const lit = (b + Math.floor(t * 6)) % 2 === 0;
          g.fillStyle = lit ? '#FEF08A' : '#B45309';
          g.beginPath(); g.arc(bx, mqY + 7, 3.2, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(bx, mqY + 37, 3.2, 0, Math.PI * 2); g.fill();
        }
        ctx.scenes.drawCelText(g, '★ CH 88 PREMIERE ★', w * 0.5, mqY + 23, 14, '#FEF08A');

        // Twin golden premiere searchlight beams sweeping behind the stars!
        for (const side of [-1, 1]) {
          const sx = w * 0.5 + side * (vfW * 0.28);
          const cone = g.createLinearGradient(sx, vfY + 56, sx - side * 50, wallBotY);
          cone.addColorStop(0, isFlash ? 'rgba(255, 251, 210, 0.38)' : 'rgba(254, 240, 138, 0.16)');
          cone.addColorStop(1, 'rgba(254, 240, 138, 0)');
          g.fillStyle = cone;
          g.beginPath(); g.moveTo(sx - 12, vfY + 56); g.lineTo(sx + 12, vfY + 56); g.lineTo(sx - side * 80 + 55, wallBotY); g.lineTo(sx - side * 80 - 55, wallBotY); g.closePath(); g.fill();
        }

        // 1-Point Perspective Plush Crimson Red Carpet Floor with Gold Trim Runner!
        CINE.drawPerspectiveFloor(g, {
          x0: vfX - 10,
          x1: vfX + vfW + 10,
          topY: wallBotY,
          botY: vfY + vfH + 4,
          topInset: 42,
          vx: w * 0.5,
          vy: wallBotY - 120,
          cols: 6,
          rows: 4,
          topColor: '#BE123C',
          botColor: '#881337',
          seamColor: 'rgba(255, 224, 51, 0.16)',
        });

        // Grounded Heroic Red-Carpet Stars (sticker: false!) centered proudly in frame!
        const ps = poseSpring.v;
        const starBaseY = wallBotY + 32;
        const pSize = Math.min(174, vfW * 0.46);
        const expr = won ? 'hyped' : done ? 'shocked' : isFlash ? 'happy' : 'smug';
        CINE.drawGroundedShadow(g, w * 0.23, starBaseY + 24, 38, 10, 0.36);
        CINE.drawGroundedShadow(g, w * 0.77, starBaseY + 24, 38, 10, 0.36);
        CINE.drawGroundedShadow(g, w * 0.5, starBaseY + 36, 58, 14, 0.44);

        ctx.drawPuppet(g, 'alpaca', won ? 'hyped' : 'idle', w * 0.23, starBaseY - 22, pSize * 0.74, { rot: -0.07, sticker: false });
        ctx.drawPuppet(g, 'shiba', won ? 'hyped' : 'idle', w * 0.77, starBaseY - 22, pSize * 0.74, { rot: 0.07, flipX: true, sticker: false });
        ctx.drawPuppet(g, 'cockatoo', expr, w * 0.5, starBaseY - 28, pSize, {
          sx: 1 + (ps - 1) * 0.16,
          sy: 1 - (ps - 1) * 0.12,
          armWave: won || isFlash ? t * 18 : 0,
          sticker: false,
        });

        // Foreground Brass Velvet Rope Stanchions framing lower left & right corners of Red Carpet!
        for (const side of [-1, 1]) {
          const pFarX = w * 0.5 + side * (vfW * 0.43);
          const pNearX = w * 0.5 + side * (vfW * 0.52);
          g.strokeStyle = '#7F1D1D';
          g.lineWidth = 9;
          g.lineCap = 'round';
          g.beginPath(); g.moveTo(pFarX, wallBotY + 22); g.quadraticCurveTo((pFarX + pNearX) * 0.5 - side * 8, vfY + vfH - 36, pNearX, vfY + vfH - 10); g.stroke();
          g.strokeStyle = '#FB7185';
          g.lineWidth = 4;
          g.stroke();
          g.fillStyle = '#FACC15';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.fillRect(pFarX - 4.5, wallBotY + 4, 9, 44);
          g.strokeRect(pFarX - 4.5, wallBotY + 4, 9, 44);
          g.beginPath(); g.arc(pFarX, wallBotY + 2, 7.5, 0, Math.PI * 2); g.fill(); g.stroke();
        }

        // Optical Rangefinder Brackets + Closing Mechanical Metallic Shutter Iris Blades on 'flash'!
        const acx = w * 0.5;
        const acy = vfY + vfH * 0.5;
        const brW = vfW * 0.40;
        const brH = vfH * 0.36;
        g.strokeStyle = isFlash ? ctx.palette.yellow : isFeint ? ctx.palette.cyan : 'rgba(255, 255, 255, 0.78)';
        g.lineWidth = isFlash ? 6 : 3.5;
        const len = 26;
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          g.beginPath();
          g.moveTo(acx + sx * brW, acy + sy * (brH - len));
          g.lineTo(acx + sx * brW, acy + sy * brH);
          g.lineTo(acx + sx * (brW - len), acy + sy * brH);
          g.stroke();
        }

        if (isFlash) {
          const remain = Math.max(0, Math.min(1, timer / flashWindow));
          const maxR = Math.min(vfW, vfH) * 0.54;
          const minR = 56;
          const apR = minR + (maxR - minR) * remain;
          g.strokeStyle = 'rgba(255, 224, 51, 0.38)';
          g.lineWidth = 14;
          g.beginPath(); g.arc(acx, acy, apR, 0, Math.PI * 2); g.stroke();
          g.strokeStyle = ctx.palette.yellow;
          g.lineWidth = 6;
          g.beginPath(); g.arc(acx, acy, apR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remain); g.stroke();
          g.strokeStyle = 'rgba(255, 251, 210, 0.90)';
          g.lineWidth = 3.5;
          const rotBase = (1 - remain) * 0.95;
          for (let i = 0; i < 6; i++) {
            const a1 = rotBase + (i * Math.PI) / 3;
            const a2 = a1 + Math.PI * 0.44;
            g.beginPath();
            g.moveTo(acx + Math.cos(a1) * (apR + 18), acy + Math.sin(a1) * (apR + 18));
            g.lineTo(acx + Math.cos(a2) * apR, acy + Math.sin(a2) * apR);
            g.stroke();
          }
        }
        // Subtle curved glass lens reflection sheen
        g.fillStyle = 'rgba(255, 255, 255, 0.08)';
        g.beginPath();
        g.moveTo(vfX + 24, vfY); g.lineTo(vfX + 74, vfY);
        g.lineTo(vfX, vfY + 140); g.lineTo(vfX, vfY + 80);
        g.closePath(); g.fill();
        g.restore(); // end viewfinder clip

        // Recessed chrome viewfinder frame border
        g.strokeStyle = isFlash ? '#FACC15' : '#64748B';
        g.lineWidth = 4.5;
        g.beginPath(); g.roundRect(vfX, vfY, vfW, vfH, 14); g.stroke();

        // 3. FOREGROUND BOTTOM CAMERA DECK: TACTILE CHROME SHUTTER RELEASE PLUNGER!
        const deckY = vfY + vfH + 8;
        const btnCX = w * 0.5;
        const btnCY = deckY + (h - deckY) * 0.5 - 2;
        // Left & right tactile leather camera grips
        g.fillStyle = '#0F172A';
        g.strokeStyle = '#334155';
        g.lineWidth = 2.5;
        g.beginPath(); g.roundRect(18, deckY + 14, 78, 44, 10); g.fill(); g.stroke();
        ctx.scenes.drawCelText(g, isFlash ? 'FLASH!' : isFeint ? 'FAKE' : 'READY', 57, deckY + 37, 12, isFlash ? '#2EE89E' : isFeint ? '#38BDF8' : '#94A3B8');

        // Right vintage film frame counter window
        g.fillStyle = '#0F172A';
        g.beginPath(); g.roundRect(w - 96, deckY + 14, 78, 44, 10); g.fill(); g.stroke();
        ctx.scenes.drawCelText(g, 'CH 88', w - 57, deckY + 37, 13, '#FACC15');

        // Giant Tactile Chrome & Gold Camera Shutter Release Button in center!
        g.fillStyle = '#CBD5E1';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath(); g.arc(btnCX, btnCY, 34, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = won ? '#2EE89E' : posedEarly ? '#EF4444' : isFlash ? '#FFE033' : '#334155';
        g.beginPath(); g.arc(btnCX, btnCY, 25, 0, Math.PI * 2); g.fill(); g.stroke();
        // Crisp inner shutter-aperture emblem
        g.strokeStyle = isFlash ? ctx.palette.ink : 'rgba(255, 255, 255, 0.72)';
        g.lineWidth = 3;
        g.beginPath(); g.arc(btnCX, btnCY, 12, 0, Math.PI * 2); g.stroke();
        g.fillStyle = isFlash ? '#EF4444' : 'rgba(255, 255, 255, 0.45)';
        g.beginPath(); g.arc(btnCX, btnCY, 4.5, 0, Math.PI * 2); g.fill();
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
