import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 02: RUNAWAY SUSHI! ("SLAP IT!")
 * PERSPECTIVE: ISOMETRIC / TABLETOP DIORAMA (3/4 Angled Kaiten Sushi Bar!)
 * Seated at a cozy 3/4 cedar kaiten sushi counter watching Chef Tako & your cast star
 * behind the glass display case. A giant gleaming salmon nigiri hurtles across moving
 * wooden conveyor slats toward the glowing lacquer target plate — slam your poised
 * foreground gloved hand down right on target! Zero text pills!
 */
const scalingSpec = {
  id: 'sushi-slap',
  control: 'timing',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      speedFrac: DS.lerpLvl(l, 0.52, 1.32), // canvas widths / sec
      hitFrac: DS.lerpLvl(l, 0.145, 0.068), // fraction of canvas width
      beltSurge: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.68 / p.speedFrac;
  },
};

export const sushiSlap = {
  id: 'sushi-slap',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    let sushiFrac = -0.14;
    let slapped = false;
    let won = false;
    let slapAnim = 0;
    let slapHandX = ctx.w * 0.54;
    let slapHandY = ctx.h * 0.62;
    let sushiY = 0;
    let sushiVy = 0;
    let sushiRot = 0;
    let perfectHit = false;
    const riceGrains = [];
    const platterSpring = ctx.spring(1, 340, 13);

    function spawnRice(x, y, count) {
      for (let i = 0; i < count; i++) {
        const a = -Math.PI + Math.random() * Math.PI;
        const spd = 160 + Math.random() * 240;
        riceGrains.push({
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 80,
          rot: Math.random() * 6,
          vrot: (Math.random() - 0.5) * 14,
        });
      }
    }

    function triggerSlap() {
      if (slapped) return;
      slapped = true;
      slapAnim = 1;
      const targetFrac = 0.54;
      const targetX = ctx.w * targetFrac;
      const sushiX = ctx.w * sushiFrac;
      const distFrac = Math.abs(sushiFrac - targetFrac);
      slapHandX = sushiX;
      slapHandY = ctx.h * 0.63;

      if (distFrac <= pCfg.hitFrac) {
        won = true;
        perfectHit = distFrac <= pCfg.hitFrac * 0.38;
        sushiFrac = targetFrac;
        platterSpring.impulse(perfectHit ? 12 : 8);
        spawnRice(targetX, ctx.h * 0.62, perfectHit ? 14 : 8);
        ctx.sound.slap();
        if (perfectHit) ctx.sound.combo(6);
        ctx.juice.hitstop(perfectHit ? 0.08 : 0.05);
        ctx.juice.mangaFlash(perfectHit ? 4 : 3, perfectHit ? ctx.palette.mint : ctx.palette.yellow);
        ctx.juice.punch(0, perfectHit ? 18 : 14, 0.14, perfectHit ? 20 : 16);
        ctx.juice.ring(targetX, ctx.h * 0.64, perfectHit ? ctx.palette.mint : ctx.palette.yellow, perfectHit ? 175 : 140);
        ctx.juice.burst(targetX, ctx.h * 0.62, {
          count: perfectHit ? 32 : 24,
          shape: 'star',
          colors: [ctx.palette.yellow, ctx.palette.tangerine, ctx.palette.cyan, ctx.palette.cream],
          speed: perfectHit ? 400 : 360,
          size: 13,
        });
        ctx.juice.popWord(
          perfectHit ? 'PERFECT バシッ!! 🌟' : 'バシッ!!',
          targetX,
          ctx.h * 0.44,
          perfectHit ? ctx.palette.mint : ctx.palette.yellow,
          perfectHit ? 44 : 40
        );
        ctx.progress(100);
        ctx.complete(true, Math.round((1 - distFrac / pCfg.hitFrac) * 140) + (perfectHit ? 35 : 0));
      } else {
        won = false;
        sushiVy = -380;
        spawnRice(sushiX, ctx.h * 0.62, 12);
        ctx.sound.bonk();
        ctx.juice.hitstop(0.05);
        ctx.juice.punch(12, 8, 0.08, 14);
        ctx.juice.popWord(sushiFrac < targetFrac ? 'TOO EARLY!' : 'TOO LATE!', ctx.w * 0.5, ctx.h * 0.52, ctx.palette.yellow, 32);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ sushiFrac, targetFrac: 0.54, hitFrac: pCfg.hitFrac, inZone: !slapped && Math.abs(sushiFrac - 0.54) <= pCfg.hitFrac, slapped, won, perfectHit }),
      onPointerDown() { triggerSlap(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') triggerSlap(); },
      update(dt, t) {
        platterSpring.step(dt);
        if (slapAnim > 0) slapAnim = Math.max(0, slapAnim - dt * 3.2);
        for (const rg of riceGrains) {
          rg.vy += 880 * dt;
          rg.x += rg.vx * dt;
          rg.y += rg.vy * dt;
          rg.rot += rg.vrot * dt;
        }
        const surge = pCfg.beltSurge ? 1 + 0.22 * Math.sin(t * 7.5) : 1;
        if (!slapped) {
          sushiFrac += pCfg.speedFrac * surge * dt;
          ctx.progress(Math.min(90, (Math.max(0, sushiFrac) / 0.54) * 75));
          if (sushiFrac > 1.16) {
            sushiFrac = -0.14;
          }
        } else if (!won) {
          sushiFrac += pCfg.speedFrac * 0.5 * dt;
          sushiVy += 1100 * dt;
          sushiY += sushiVy * dt;
          sushiRot += 9 * dt;
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const barHorizonY = Math.round(h * 0.45);
        const targetX = w * 0.54;
        const sushiX = w * sushiFrac;
        const beltMidY = h * 0.64;
        const inZone = !slapped && Math.abs(sushiFrac - 0.54) <= pCfg.hitFrac;

        // 1. Warm Tokyo Kaiten Sushi Parlor Back Wall (Shoji, Noren, Hanging Chochin Lanterns!)
        g.save();
        const wallGrad = g.createLinearGradient(0, 0, 0, barHorizonY);
        wallGrad.addColorStop(0, '#3B151B');
        wallGrad.addColorStop(1, '#6E2623');
        g.fillStyle = wallGrad;
        g.fillRect(0, 0, w, barHorizonY + 14);

        // Warm backlit wooden shoji screen with subtle bamboo leaf silhouettes behind Chef Tako!
        const shojiW = Math.min(264, w * 0.68);
        const shojiX = (w - shojiW) * 0.5;
        const shojiY = 54;
        const shojiH = Math.max(96, barHorizonY - shojiY - 6);
        const shGrad = g.createRadialGradient(w * 0.5, shojiY + shojiH * 0.45, 16, w * 0.5, shojiY + shojiH * 0.5, shojiW * 0.68);
        shGrad.addColorStop(0, '#FFFBEB');
        shGrad.addColorStop(1, '#FDE68A');
        g.fillStyle = shGrad;
        g.strokeStyle = '#4A2411';
        g.lineWidth = 4.5;
        g.fillRect(shojiX, shojiY, shojiW, shojiH);
        // Subtle silhouetted bamboo stalks & leaves behind shoji paper!
        g.save();
        g.beginPath(); g.rect(shojiX, shojiY, shojiW, shojiH); g.clip();
        g.strokeStyle = 'rgba(146, 64, 14, 0.14)';
        g.fillStyle = 'rgba(146, 64, 14, 0.14)';
        g.lineWidth = 5;
        g.beginPath(); g.moveTo(shojiX + 38, shojiY + shojiH); g.lineTo(shojiX + 54, shojiY); g.stroke();
        g.beginPath(); g.moveTo(shojiX + shojiW - 42, shojiY + shojiH); g.lineTo(shojiX + shojiW - 60, shojiY); g.stroke();
        for (const [lx, ly, lr] of [[shojiX + 58, shojiY + 34, 0.4], [shojiX + 44, shojiY + 62, -0.5], [shojiX + shojiW - 62, shojiY + 40, -0.4]]) {
          g.beginPath(); g.ellipse(lx, ly, 16, 4.5, lr, 0, Math.PI * 2); g.fill();
        }
        g.restore();
        g.strokeStyle = '#4A2411';
        g.lineWidth = 4.5;
        g.strokeRect(shojiX, shojiY, shojiW, shojiH);
        g.lineWidth = 2.5;
        for (let gx = shojiX + 44; gx < shojiX + shojiW - 10; gx += 44) {
          g.beginPath(); g.moveTo(gx, shojiY); g.lineTo(gx, shojiY + shojiH); g.stroke();
        }
        g.beginPath(); g.moveTo(shojiX, shojiY + shojiH * 0.5); g.lineTo(shojiX + shojiW, shojiY + shojiH * 0.5); g.stroke();

        // Twin glowing red ribbed chochin lanterns flanking shoji
        for (const side of [-1, 1]) {
          const lx = side < 0 ? 30 : w - 30;
          const ly = 96 + Math.sin(t * 2.5 + side) * 2.5;
          const lGlow = g.createRadialGradient(lx, ly, 4, lx, ly, 42);
          lGlow.addColorStop(0, 'rgba(255, 224, 120, 0.62)');
          lGlow.addColorStop(1, 'rgba(255, 80, 40, 0)');
          g.fillStyle = lGlow;
          g.beginPath(); g.arc(lx, ly, 42, 0, Math.PI * 2); g.fill();
          g.strokeStyle = '#FACC15';
          g.lineWidth = 2;
          g.beginPath(); g.moveTo(lx, 44); g.lineTo(lx, ly - 22); g.stroke();
          g.beginPath(); g.moveTo(lx, ly + 22); g.lineTo(lx, ly + 32); g.stroke();
          g.fillStyle = '#EF4444';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath(); g.ellipse(lx, ly, 16, 21, 0, 0, Math.PI * 2); g.fill(); g.stroke();
          g.fillStyle = '#FEF08A';
          g.fillRect(lx - 4.5, ly - 10, 9, 20);
          g.fillStyle = '#12101A';
          g.fillRect(lx - 9, ly - 23, 18, 4.5);
          g.fillRect(lx - 9, ly + 18, 18, 4.5);
        }

        // Top crimson sushi-bar noren valance curtains with golden mon crests!
        const nFlaps = 4;
        const nW = w / nFlaps;
        for (let f = 0; f < nFlaps; f++) {
          const sway = Math.sin(t * 2.3 + f) * 2;
          g.fillStyle = f % 2 === 0 ? '#991B1B' : '#B91C1C';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.roundRect(f * nW + 4, -4, nW - 8, 46 + sway, [0, 0, 10, 10]);
          g.fill();
          g.stroke();
          g.strokeStyle = 'rgba(255, 224, 51, 0.58)';
          g.lineWidth = 2.2;
          g.beginPath();
          g.arc(f * nW + nW * 0.5, 21 + sway * 0.5, 10, 0, Math.PI * 2);
          g.stroke();
        }

        // Chef Tako (left) & your star (right) seated NATURALLY behind the 3/4 counter (sticker: false!)
        const pSize = Math.min(136, w * 0.30);
        const charY = barHorizonY - 22;
        ctx.drawPuppet(g, 'octopus', slapped ? (won ? 'hyped' : 'shocked') : 'panic', w * 0.22, charY, pSize, {
          armWave: t * 14,
          sticker: false,
        });
        ctx.drawPuppet(g, ctx.myCastId, slapped ? (won ? 'happy' : 'panic') : 'smug', w * 0.78, charY + 4, pSize * 0.92, {
          flipX: true,
          bob: Math.sin(t * 7) * 4,
          sticker: false,
        });
        g.restore();

        // 2. 3/4 Perspective Honey-Cedar Sushi Countertop + Recessed Steel Kaiten Conveyor Track!
        CINE.drawPerspectiveFloor(g, {
          x0: -24,
          x1: w + 24,
          topY: barHorizonY,
          botY: h,
          topInset: w * 0.08,
          vx: w * 0.5,
          vy: barHorizonY - h * 0.42,
          cols: 6,
          rows: 6,
          topColor: '#E5B475',
          botColor: '#A96D34',
          seamColor: 'rgba(80, 42, 14, 0.22)',
          edgeLipH: 0,
        });

        // Stainless Steel Kaiten Conveyor Channel cutting across the 3/4 cedar bar!
        const beltTop = beltMidY - 46;
        const beltH = 104;
        g.save();
        g.fillStyle = '#334155';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.fillRect(-10, beltTop - 10, w + 20, beltH + 20);
        g.strokeRect(-10, beltTop - 10, w + 20, beltH + 20);

        const trackGrad = g.createLinearGradient(0, beltTop, 0, beltTop + beltH);
        trackGrad.addColorStop(0, '#1E293B');
        trackGrad.addColorStop(0.5, '#0F172A');
        trackGrad.addColorStop(1, '#1E293B');
        g.fillStyle = trackGrad;
        g.fillRect(-10, beltTop, w + 20, beltH);

        // Moving articulated dark-bamboo conveyor slats with subtle rightward motion chevrons!
        const slatGap = 38;
        const slatShift = (t * w * pCfg.speedFrac * 0.55) % slatGap;
        for (let sx = -slatGap + slatShift; sx < w + slatGap; sx += slatGap) {
          g.fillStyle = '#3B2C4A';
          g.strokeStyle = '#12101A';
          g.lineWidth = 2.5;
          g.beginPath();
          g.roundRect(sx, beltTop + 8, slatGap - 8, beltH - 16, 6);
          g.fill();
          g.stroke();
          g.strokeStyle = 'rgba(255, 224, 51, 0.14)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(sx + 9, beltMidY - 8); g.lineTo(sx + 18, beltMidY); g.lineTo(sx + 9, beltMidY + 8);
          g.stroke();
        }
        // Bright steel rail top sheen + bottom counter cast shadow
        g.fillStyle = '#CBD5E1';
        g.fillRect(-10, beltTop - 8, w + 20, 6);
        g.fillRect(-10, beltTop + beltH + 2, w + 20, 6);
        g.fillStyle = 'rgba(18, 12, 10, 0.22)';
        g.fillRect(-10, beltTop + beltH + 10, w + 20, 8);
        g.restore();

        // 3. Foreground Table Props on Near Cedar Counter Lip (Soy Sauce Bottle & Ceramic Tea Cup!)
        g.save();
        const nearY = h - 38;
        CINE.drawGroundedShadow(g, 42, nearY + 14, 18, 6, 0.35);
        g.fillStyle = '#1E1B2E';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(30, nearY + 14); g.lineTo(35, nearY - 14); g.lineTo(49, nearY - 14); g.lineTo(54, nearY + 14);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = '#DC2626';
        g.beginPath(); g.roundRect(33, nearY - 24, 18, 12, 4); g.fill(); g.stroke();
        CINE.drawGroundedShadow(g, w - 44, nearY + 12, 20, 7, 0.35);
        ctx.drawProp(g, 'teaCup', w - 44, nearY - 4, 44, 42, 0);
        g.restore();

        // 4. Recessed Glowing Lacquer Target Platter (matched strictly to exact w * hitFrac!)
        const ps = platterSpring.v;
        const sweetRx = Math.max(24, w * pCfg.hitFrac);
        const sweetRy = Math.max(18, Math.min(28, sweetRx * 0.38));
        const plateRx = sweetRx + 16;
        const plateRy = sweetRy + 10;

        g.save();
        g.translate(targetX, beltMidY + 16);
        g.scale(1 + (ps - 1) * 0.12, 1 - (ps - 1) * 0.1);

        if (inZone) {
          const beamGrad = g.createLinearGradient(0, -180, 0, 12);
          beamGrad.addColorStop(0, 'rgba(255, 224, 51, 0)');
          beamGrad.addColorStop(1, 'rgba(255, 224, 51, 0.42)');
          g.fillStyle = beamGrad;
          g.beginPath();
          g.moveTo(-sweetRx * 0.7, -180); g.lineTo(sweetRx * 0.7, -180);
          g.lineTo(plateRx, 8); g.lineTo(-plateRx, 8);
          g.closePath();
          g.fill();
          // Pulsing electric lock halo right around platter rim!
          g.strokeStyle = '#2EE89E';
          g.lineWidth = 4;
          g.beginPath();
          g.ellipse(0, 0, plateRx + 7 + Math.sin(t * 28) * 3, plateRy + 5, 0, 0, Math.PI * 2);
          g.stroke();
        }

        // 3/4 Extruded glossy lacquer target plate rim + thickness lip!
        g.fillStyle = '#12101A';
        g.beginPath(); g.ellipse(0, 7, plateRx, plateRy, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = inZone ? ctx.palette.yellow : '#B91C1C';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath(); g.ellipse(0, 0, plateRx, plateRy, 0, 0, Math.PI * 2); g.fill(); g.stroke();

        // Inner recessed white porcelain sweet-spot ring (rx === w * hitFrac!)
        g.fillStyle = inZone ? '#FEF9C3' : '#1E1B2E';
        g.strokeStyle = inZone ? ctx.palette.mint : ctx.palette.cyan;
        g.lineWidth = inZone ? 4.5 : 3.5;
        g.beginPath(); g.ellipse(0, 0, sweetRx, sweetRy, 0, 0, Math.PI * 2); g.fill(); g.stroke();

        // Crisp glowing target crosshair ticks on platter
        g.strokeStyle = inZone ? ctx.palette.magenta : ctx.palette.yellow;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(-sweetRx, -sweetRy - 8); g.lineTo(-sweetRx, -sweetRy + 2);
        g.moveTo(sweetRx, -sweetRy - 8); g.lineTo(sweetRx, -sweetRy + 2);
        g.stroke();
        g.restore();

        // 5. Giant Illustrated Runaway Salmon Nigiri on a Wooden Geta Coaster with Grounded Shadow!
        const hop = slapped ? 0 : Math.abs(Math.sin(t * 14)) * 12;
        const squish = slapped && won ? 1.24 - (1 - ps) * 0.1 : 1;
        CINE.drawGroundedShadow(g, sushiX, beltMidY + 28, 66 * (1 - hop * 0.008), 16, 0.42);
        if (!slapped) {
          g.save();
          g.globalAlpha = 0.25;
          ctx.drawProp(g, 'giantSushi', sushiX - 38, beltMidY - hop, 148, 108, -0.05);
          g.restore();
        }
        ctx.drawProp(
          g,
          'giantSushi',
          sushiX,
          beltMidY - hop + sushiY,
          154 * squish,
          110 / squish,
          slapped ? sushiRot : Math.sin(t * 14) * 0.08
        );

        // 6. FOREGROUND POISED POV GLOVED SLAP HAND (casts shadow on platter & slams in Z-scale!)
        if (!slapped) {
          const hoverY = h - 54 + Math.sin(t * 9) * 6 - (inZone ? 16 : 0);
          const handX = targetX + 34;
          CINE.drawGroundedShadow(g, targetX + 8, beltMidY + 18, inZone ? 42 : 30, 11, inZone ? 0.26 : 0.14);
          CINE.drawPOVGlove(g, handX, hoverY, {
            scale: inZone ? 1.38 : 1.24,
            rot: -0.22,
            pose: 'open',
            gloveColor: '#FFFDF7',
            cuffColor: inZone ? ctx.palette.mint : ctx.palette.yellow,
            sleeveColor: '#1E293B',
          });
        } else if (slapAnim > 0) {
          // Slamming impact hand right on the sushi with radial manga lines!
          const slamY = slapHandY + 16 + (1 - slapAnim) * 24;
          g.save();
          g.translate(slapHandX, slapHandY);
          g.strokeStyle = won ? ctx.palette.yellow : ctx.palette.magenta;
          g.lineWidth = 4.5;
          g.lineCap = 'round';
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            g.beginPath();
            g.moveTo(Math.cos(a) * 38, Math.sin(a) * 38);
            g.lineTo(Math.cos(a) * 62, Math.sin(a) * 62);
            g.stroke();
          }
          g.restore();
          CINE.drawPOVGlove(g, slapHandX + 18, slamY, {
            scale: 1.05 + slapAnim * 0.22,
            rot: -0.18,
            pose: 'open',
            gloveColor: '#FFFDF7',
            cuffColor: won ? ctx.palette.mint : ctx.palette.magenta,
            sleeveColor: '#1E293B',
          });
        }

        // Flying cartoon sushi rice grains scattering on slap/miss!
        for (const rg of riceGrains) {
          g.save();
          g.translate(rg.x, rg.y);
          g.rotate(rg.rot);
          g.fillStyle = '#FFFFFF';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }
      },
      onTimeout() {
        if (!slapped) {
          slapped = true;
          ctx.complete(false, 0);
        }
      },
      destroy() {},
    };
  },
};
