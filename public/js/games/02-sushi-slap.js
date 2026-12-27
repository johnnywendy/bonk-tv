import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 02: RUNAWAY SUSHI! ("SLAP IT!")
 * A colossal gleaming salmon nigiri hurtles down the sushi conveyor belt!
 * Tap / Space right on the glowing target platter for a manga-impact SMACK!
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
    let slapHandX = ctx.w * 0.5;
    let slapHandY = ctx.h * 0.58;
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
        ctx.juice.popWord(sushiFrac < targetFrac ? 'TOO EARLY!' : 'TOO LATE!', ctx.w * 0.5, ctx.h * 0.54, ctx.palette.yellow, 32);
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
        ctx.scenes.drawSushiKitchen(g, w, h, t);

        // Panicking Chef Tako on left & your own star watching eagerly on right!
        const pSize = Math.min(130, w * 0.25);
        const takoX = w * 0.16;
        const takoY = h * 0.4;
        ctx.drawPuppet(g, 'octopus', slapped ? (won ? 'hyped' : 'shocked') : 'panic', takoX, takoY, pSize, {
          armWave: t * 14,
        });
        // Position Tako's speech bubble cleanly above his hat so it never overlaps the center NOW!! pill
        const takoSpeech = slapped ? (won ? 'ORDER UP!!' : 'MY SALMON!!') : 'SLAP IT!!';
        ctx.drawSpeech(g, takoSpeech, Math.max(54, takoX + 6), Math.max(66, takoY - pSize * 0.62), 'center');

        ctx.drawPuppet(g, ctx.myCastId, slapped ? (won ? 'happy' : 'panic') : 'smug', w * 0.86, h * 0.4, pSize * 0.9, {
          flipX: true,
          bob: Math.sin(t * 7) * 5,
        });

        // Glowing ceramic target platter on conveyor belt matched to exact w * hitFrac!
        const targetX = w * 0.54;
        const sushiX = w * sushiFrac;
        const beltMidY = h * 0.68;
        const ps = platterSpring.v;
        const inZone = !slapped && Math.abs(sushiFrac - 0.54) <= pCfg.hitFrac;
        const sweetRx = Math.max(24, w * pCfg.hitFrac);
        const sweetRy = Math.max(15, Math.min(24, sweetRx * 0.34));
        const plateRx = sweetRx + 14;
        const plateRy = sweetRy + 8;

        g.save();
        g.translate(targetX, beltMidY + 18);
        g.scale(1 + (ps - 1) * 0.12, 1 - (ps - 1) * 0.1);
        // Outer ceramic platter base
        g.fillStyle = inZone ? ctx.palette.yellow : '#1E2D4A';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.ellipse(0, 0, plateRx, plateRy, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        // Exact sweet-spot hit zone ring (rx === w * hitFrac)
        g.fillStyle = inZone ? 'rgba(255, 46, 136, 0.24)' : 'rgba(29, 233, 233, 0.16)';
        g.strokeStyle = inZone ? ctx.palette.magenta : ctx.palette.cyan;
        g.lineWidth = inZone ? 4.5 : 3.5;
        g.beginPath();
        g.ellipse(0, 0, sweetRx, sweetRy, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        // Vertical edge ticks marking exact sweet-spot width
        g.strokeStyle = inZone ? ctx.palette.magenta : ctx.palette.yellow;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(-sweetRx, -sweetRy - 8);
        g.lineTo(-sweetRx, -sweetRy + 2);
        g.moveTo(sweetRx, -sweetRy - 8);
        g.lineTo(sweetRx, -sweetRy + 2);
        g.stroke();
        g.restore();

        // Pulsing "HERE!" reticle above platter when sushi enters sweet spot
        if (inZone) {
          ctx.scenes.drawComicPill(g, 'NOW!! SLAP!!', targetX, beltMidY - 82, ctx.palette.yellow, ctx.palette.ink, 17, -0.05);
        }

        // Giant illustrated runaway salmon nigiri!
        const hop = slapped ? 0 : Math.abs(Math.sin(t * 14)) * 12;
        const squish = slapped && won ? 1.24 - (1 - ps) * 0.1 : 1;
        // Speed trail ghosts
        if (!slapped) {
          g.save();
          g.globalAlpha = 0.25;
          ctx.drawProp(g, 'giantSushi', sushiX - 38, beltMidY - hop, 152, 110, -0.05);
          g.restore();
        }
        ctx.drawProp(
          g,
          'giantSushi',
          sushiX,
          beltMidY - hop + sushiY,
          156 * squish,
          112 / squish,
          slapped ? sushiRot : Math.sin(t * 14) * 0.08
        );

        // Giant cel-shaded comic slap hand impact!
        if (slapAnim > 0) {
          g.save();
          g.globalAlpha = Math.min(1, slapAnim * 1.2);
          g.translate(slapHandX, slapHandY - (1 - slapAnim) * 20);
          const sc = 1.22 - slapAnim * 0.22;
          g.scale(sc, sc);
          g.rotate(-0.16);

          // Radial manga impact lines behind palm
          g.strokeStyle = won ? ctx.palette.yellow : ctx.palette.magenta;
          g.lineWidth = 4;
          g.lineCap = 'round';
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            g.beginPath();
            g.moveTo(Math.cos(a) * 34, Math.sin(a) * 34);
            g.lineTo(Math.cos(a) * 52, Math.sin(a) * 52);
            g.stroke();
          }

          // Cel-shaded comic cartoon glove/palm
          g.fillStyle = ctx.palette.cream;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.2;
          g.lineJoin = 'round';
          // 4 fingers
          const fingers = [
            { x: -20, y: -32, h: 30, rot: -0.18 },
            { x: -7, y: -38, h: 35, rot: -0.06 },
            { x: 7, y: -36, h: 34, rot: 0.06 },
            { x: 20, y: -28, h: 27, rot: 0.18 },
          ];
          for (const f of fingers) {
            g.save();
            g.translate(f.x, f.y + f.h * 0.5);
            g.rotate(f.rot);
            g.beginPath();
            g.roundRect(-6.5, -f.h * 0.5, 13, f.h, 6.5);
            g.fill();
            g.stroke();
            g.restore();
          }
          // Thumb
          g.save();
          g.translate(-26, 2);
          g.rotate(-0.72);
          g.beginPath();
          g.roundRect(-6.5, -14, 13, 28, 6.5);
          g.fill();
          g.stroke();
          g.restore();
          // Palm body
          g.beginPath();
          g.roundRect(-24, -10, 48, 36, 14);
          g.fill();
          g.stroke();
          // Palm crease & cel shadow
          g.fillStyle = '#F2DFC4';
          g.beginPath();
          g.arc(4, 12, 14, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(0, 6, 13, 0.25, Math.PI - 0.5);
          g.stroke();
          g.restore();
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

        if (!slapped) {
          ctx.scenes.drawCelText(g, 'TAP ANYWHERE WHEN OVER PLATE!', w * 0.5, h * 0.91, 16, ctx.palette.cream);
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
