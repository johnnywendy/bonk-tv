import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 06: BURRITO DEFUSE! ("STOP AT 01!")
 * PERSPECTIVE: HYPER-ZOOM MACRO (Full-Bleed Steaming Microwave Mesh Door & 7-Segment Console!)
 * Camera zooms flush against a chunky retro chrome-and-cream microwave oven!
 * Grandma Olga peers nervously over the top lip while the foil-wrapped burrito crackles
 * behind the dark perforated mesh window. Smash the giant lower STOP plunger right as the
 * integrated 7-segment LED hits 0:01 inside the green sweet-spot gauge! Zero text pills!
 */
const scalingSpec = {
  id: 'burrito-defuse',
  control: 'precision',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      startSec: DS.lerpLvl(l, 3.6, 2.3),
      clockRate: DS.lerpLvl(l, 1.0, 1.75),
      stopWindow: DS.lerpLvl(l, 1.75, 0.56),
      flickerLed: l >= 9,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return Math.max(0.4, (p.startSec - p.stopWindow * 0.5) / p.clockRate);
  },
};

export const burritoDefuse = {
  id: 'burrito-defuse',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const startSec = pCfg.startSec;
    const clockRate = pCfg.clockRate;
    const stopWindow = pCfg.stopWindow;
    let clock = startSec;
    let done = false;
    let won = false;
    let early = false;
    let clutchDefuse = false;
    const btnSpring = ctx.spring(1, 360, 14);

    function hitStop() {
      if (done) return;
      done = true;
      btnSpring.impulse(-8);
      if (clock <= stopWindow && clock > 0.02) {
        won = true;
        clutchDefuse = clock <= stopWindow * 0.42;
        ctx.sound.microwaveDing();
        ctx.sound.slap();
        if (clutchDefuse) ctx.sound.airhorn();
        ctx.juice.hitstop(clutchDefuse ? 0.08 : 0.05);
        ctx.juice.mangaFlash(clutchDefuse ? 4 : 3, clutchDefuse ? ctx.palette.yellow : ctx.palette.mint);
        ctx.juice.punch(0, clutchDefuse ? 16 : 12, 0.12, 14);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.44, {
          count: clutchDefuse ? 34 : 26,
          shape: 'star',
          colors: [ctx.palette.mint, ctx.palette.yellow, ctx.palette.cyan],
          speed: 350,
          size: 13,
        });
        ctx.juice.popWord(clutchDefuse ? 'BUZZER DEFUSE!! 🔥' : 'DEFUSED!! 🌯', ctx.w * 0.5, ctx.h * 0.46, clutchDefuse ? ctx.palette.yellow : ctx.palette.mint, 36);
        ctx.progress(100);
        ctx.complete(true, Math.round((1 - Math.abs(clock - stopWindow * 0.45) / stopWindow) * 140) + (clutchDefuse ? 35 : 0));
      } else {
        early = true;
        ctx.sound.bonk();
        ctx.juice.hitstop(0.05);
        ctx.juice.punch(12, 8, 0.07, 14);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.44, { count: 16, shape: 'bubble', colors: [ctx.palette.cyan, '#FFFFFF'], speed: 240, size: 11 });
        ctx.juice.popWord('STILL FROZEN!! 🧊', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.cyan, 32);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ clock, stopWindow, inZone: !done && clock <= stopWindow && clock > 0.02, done, won, clutchDefuse }),
      onPointerDown() { hitStop(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') hitStop(); },
      update(dt) {
        btnSpring.step(dt);
        if (done) return;
        clock -= dt * clockRate;
        ctx.progress(Math.min(95, ((startSec - Math.max(0, clock)) / startSec) * 95));
        if (clock <= 0) {
          clock = 0;
          done = true;
          ctx.sound.bonk();
          ctx.sound.sneeze();
          ctx.juice.hitstop(0.07);
          ctx.juice.mangaFlash(3, ctx.palette.magenta);
          ctx.juice.punch(0, 18, 0.16, 22);
          ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.44, {
            count: 34,
            shape: 'circle',
            colors: ['#FF3B30', '#FFE033', '#2EE89E', '#FF5A26'],
            speed: 380,
            size: 15,
          });
          ctx.juice.popWord('SALSA BOOM!! 🌶️💥', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 38);
          ctx.complete(false, 0);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const inZone = !done && clock <= stopWindow && clock > 0.02;
        const shake = !done ? Math.sin(t * (inZone ? 60 : 28)) * (inZone ? 5.5 : 2) : 0;

        // 1. Top Glimpse of Warm Retro Checkered Kitchen Backsplash + Peering Grandma Olga!
        const topLipY = Math.round(h * 0.165);
        g.save();
        g.fillStyle = inZone ? '#7F1D3A' : '#3B1D36';
        g.fillRect(0, 0, w, topLipY + 20);
        // Subtle cozy kitchen backsplash tiles
        const tSz = 28;
        for (let gy = 0; gy < topLipY + 12; gy += tSz) {
          for (let gx = 0; gx < w; gx += tSz) {
            if (((gx / tSz) + (gy / tSz)) % 2 === 0) {
              g.fillStyle = 'rgba(255, 240, 200, 0.08)';
              g.fillRect(gx, gy, tSz, tSz);
            }
          }
        }
        // Cozy kitchen shelf props flanking Olga on top of the microwave (hot sauce + spice jar!)
        // Left: Fiery red salsa bottle
        g.fillStyle = '#DC2626';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath(); g.roundRect(36, topLipY - 38, 22, 38, 6); g.fill(); g.stroke();
        g.fillStyle = '#FFE033';
        g.fillRect(39, topLipY - 26, 16, 14);
        g.fillStyle = '#16A34A';
        g.beginPath(); g.roundRect(41, topLipY - 50, 12, 13, 3); g.fill(); g.stroke();
        // Right: Ceramic salt/spice jar
        g.fillStyle = '#E0F2FE';
        g.beginPath(); g.roundRect(w - 64, topLipY - 32, 26, 32, 7); g.fill(); g.stroke();
        g.fillStyle = '#F59E0B';
        g.beginPath(); g.roundRect(w - 66, topLipY - 40, 30, 9, 4); g.fill(); g.stroke();

        // Grandma Olga peeking nervously over the top chrome lip of the microwave! (sticker: false!)
        ctx.drawPuppet(
          g,
          'bear',
          done ? (won ? 'happy' : 'shocked') : inZone ? 'panic' : 'shocked',
          w * 0.5,
          topLipY - 12,
          Math.min(132, w * 0.34),
          { armWave: inZone ? t * 18 : 0, sticker: false }
        );
        g.restore();

        // 2. HYPER-ZOOM MACRO: Full-Bleed Retro Cream & Brushed-Chrome Microwave Oven Chassis!
        g.save();
        g.translate(shake, 0);

        const cabY = topLipY;
        const cabH = h - cabY + 12;
        const cabGrad = g.createLinearGradient(0, cabY, w, h);
        cabGrad.addColorStop(0, early ? '#E0F7FF' : inZone ? '#FFE4EC' : '#FFF7E8');
        cabGrad.addColorStop(1, early ? '#BAE6FD' : inZone ? '#FBCFE8' : '#E2D4BC');
        g.fillStyle = cabGrad;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(-8, cabY, w + 16, cabH, [24, 24, 0, 0]);
        g.fill();
        g.stroke();

        // Retro Chrome "BONK-WAVE 88" Brand Nameplate on top bezel lip!
        g.fillStyle = '#1E293B';
        g.strokeStyle = '#94A3B8';
        g.lineWidth = 2.5;
        g.beginPath();
        g.roundRect(w * 0.5 - 68, cabY + 6, 136, 18, 5);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(g, 'BONK-WAVE 88', w * 0.5, cabY + 15.5, 10, '#FEF08A');

        // 3. GIANT PERFORATED MESH MICROWAVE GLASS WINDOW (fills upper half of cabinet!)
        const padX = 16;
        const winX = padX;
        const winY = cabY + 30;
        const winW = w - padX * 2;
        const winH = Math.round(h * 0.39);

        g.fillStyle = '#12101A';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(winX, winY, winW, winH, 16);
        g.fill();
        g.stroke();

        // Chunky brushed-chrome vertical pull handle on right edge of door frame!
        g.fillStyle = '#CBD5E1';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(winX + winW - 10, winY + winH * 0.22, 14, winH * 0.56, 6);
        g.fill();
        g.stroke();

        const inX = winX + 12;
        const inY = winY + 12;
        const inW = winW - 26;
        const inH = winH - 24;
        g.save();
        g.beginPath();
        g.roundRect(inX, inY, inW, inH, 10);
        g.clip();

        const cavGrad = g.createRadialGradient(inX + inW * 0.5, inY + inH * 0.42, 16, inX + inW * 0.5, inY + inH * 0.5, inW * 0.72);
        if (early) {
          cavGrad.addColorStop(0, '#BAE6FD');
          cavGrad.addColorStop(1, '#0284C7');
        } else if (done && !won) {
          cavGrad.addColorStop(0, '#FCA5A5');
          cavGrad.addColorStop(1, '#B91C1C');
        } else if (inZone) {
          cavGrad.addColorStop(0, '#FEF08A');
          cavGrad.addColorStop(0.55, '#F97316');
          cavGrad.addColorStop(1, '#9A3412');
        } else {
          cavGrad.addColorStop(0, '#FDE68A');
          cavGrad.addColorStop(0.5, '#92400E');
          cavGrad.addColorStop(1, '#291528');
        }
        g.fillStyle = cavGrad;
        g.fillRect(inX, inY, inW, inH);

        g.strokeStyle = 'rgba(18, 12, 24, 0.35)';
        g.lineWidth = 3;
        g.strokeRect(inX + 26, inY + 16, inW - 52, inH - 46);
        g.beginPath();
        g.moveTo(inX, inY); g.lineTo(inX + 26, inY + 16);
        g.moveTo(inX + inW, inY); g.lineTo(inX + inW - 26, inY + 16);
        g.moveTo(inX, inY + inH); g.lineTo(inX + 26, inY + inH - 30);
        g.moveTo(inX + inW, inY + inH); g.lineTo(inX + inW - 26, inY + inH - 30);
        g.stroke();

        const bx = inX + inW * 0.5;
        const by = inY + inH * 0.62;
        g.fillStyle = 'rgba(226, 232, 240, 0.35)';
        g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(bx, by + 26, inW * 0.36, 20, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Rising cartoon burrito steam curls inside the hot microwave cavity!
        if (!early) {
          g.strokeStyle = 'rgba(255, 255, 255, 0.48)';
          g.lineWidth = 3.5;
          g.lineCap = 'round';
          for (const ox of [-36, 0, 36]) {
            g.beginPath();
            g.moveTo(bx + ox, by - 36);
            g.quadraticCurveTo(bx + ox + Math.sin(t * 6 + ox) * 9, by - 66, bx + ox - 4, by - 96);
            g.stroke();
          }
        }

        const spinScale = 0.88 + Math.abs(Math.cos(t * (inZone ? 10 : 4.5))) * 0.22;
        CINE.drawGroundedShadow(g, bx, by + 26, 68 * spinScale, 14, 0.38);
        ctx.drawProp(
          g,
          'burrito',
          bx,
          by - 6,
          Math.min(188, inW * 0.64) * spinScale,
          Math.min(124, inH * 0.54),
          Math.sin(t * 14) * 0.12
        );

        if (!done && clock < 2.8) {
          g.strokeStyle = inZone ? '#FFFFFF' : ctx.palette.yellow;
          g.lineWidth = 3.5;
          for (let i = 0; i < 4; i++) {
            const ang = t * 13 + i * 1.57;
            const sx = bx + Math.cos(ang) * 58;
            const sy = by - 6 + Math.sin(ang) * 32;
            g.beginPath();
            g.moveTo(sx, sy);
            g.lineTo(sx + Math.cos(ang) * 18, sy + Math.sin(ang) * 18);
            g.stroke();
          }
        }

        if (early) {
          ctx.scenes.drawCelText(g, '❄️ 🧊 ❄️', bx, by - 26, 28, '#FFFFFF');
        } else if (done && !won) {
          g.fillStyle = '#EF4444';
          for (const [sx, sy, sr] of [[-52, -32, 20], [46, -24, 16], [-22, 34, 22], [54, 30, 18]]) {
            g.beginPath(); g.arc(bx + sx, by + sy, sr, 0, Math.PI * 2); g.fill();
          }
          g.fillStyle = '#FFE033';
          g.beginPath(); g.arc(bx + 8, by - 6, 15, 0, Math.PI * 2); g.fill();
        } else if (won) {
          ctx.scenes.drawCelText(g, '✨ DING!! ✨', bx, by - 40, 22, ctx.palette.yellow);
        }

        g.fillStyle = 'rgba(12, 10, 22, 0.22)';
        for (let my = inY + 6; my < inY + inH; my += 14) {
          for (let mx = inX + 6; mx < inX + inW; mx += 14) {
            g.fillRect(mx, my, 3, 3);
          }
        }
        g.fillStyle = 'rgba(255, 255, 255, 0.14)';
        g.beginPath();
        g.moveTo(inX + inW * 0.12, inY); g.lineTo(inX + inW * 0.28, inY);
        g.lineTo(inX + inW * 0.04, inY + inH); g.lineTo(inX - inW * 0.12, inY + inH);
        g.closePath();
        g.fill();
        g.restore();

        // 4. INTEGRATED LOWER STAINLESS CONTROL CONSOLE (LED + 0:01 Target Bar + Giant STOP Plunger!)
        const conY = winY + winH + 12;
        const conH = Math.max(150, h - conY - 12);
        g.fillStyle = '#1E293B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(padX, conY, winW, conH, 14);
        g.fill();
        g.stroke();

        const ledW = Math.min(124, winW * 0.36);
        const ledH = 54;
        const ledX = padX + 12;
        const ledY = conY + 12;
        g.fillStyle = '#070A12';
        g.strokeStyle = inZone ? ctx.palette.mint : '#475569';
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(ledX, ledY, ledW, ledH, 10);
        g.fill();
        g.stroke();

        const syncedSec = inZone
          ? 1
          : clock <= 0.02
          ? 0
          : Math.max(2, Math.ceil(1 + (clock - stopWindow)));
        const disp = `0:0${syncedSec}`;
        const ledGlitch = pCfg.flickerLed && !done && !inZone && Math.sin(t * 42) > 0.52;
        g.save();
        if (ledGlitch) g.globalAlpha = 0.22;
        ctx.scenes.drawCelText(
          g,
          done && won ? 'OK!' : ledGlitch ? '8:88' : disp,
          ledX + ledW * 0.5,
          ledY + ledH * 0.5 + 2,
          30,
          inZone ? ctx.palette.mint : clock <= 0.02 ? ctx.palette.magenta : ctx.palette.yellow
        );
        g.restore();

        const barX = ledX + ledW + 12;
        const barW = winW - ledW - 36;
        const barH = 34;
        const barY = ledY + (ledH - barH) * 0.5;
        const zoneFrac = Math.min(0.65, Math.max(0.10, stopWindow / Math.max(0.1, startSec)));
        const elapsedFrac = Math.max(0, Math.min(1, 1 - Math.max(0, clock) / Math.max(0.1, startSec)));
        const zoneStartX = barX + barW * (1 - zoneFrac);
        const zoneW = barW * zoneFrac;

        g.save();
        g.fillStyle = '#090D16';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(barX, barY, barW, barH, 9);
        g.fill();
        if (elapsedFrac > 0) {
          g.fillStyle = inZone ? 'rgba(46, 232, 158, 0.35)' : 'rgba(255, 140, 36, 0.58)';
          g.beginPath();
          g.roundRect(barX + 2, barY + 2, Math.max(6, (barW - 4) * elapsedFrac), barH - 4, 7);
          g.fill();
        }
        g.fillStyle = inZone ? '#2EE89E' : 'rgba(46, 232, 158, 0.80)';
        g.beginPath();
        g.roundRect(zoneStartX, barY + 2, Math.max(16, zoneW - 2), barH - 4, 7);
        g.fill();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(barX, barY, barW, barH, 9);
        g.stroke();
        if (zoneW >= 38) {
          ctx.scenes.drawCelText(g, '0:01', zoneStartX + zoneW * 0.5, barY + barH * 0.5 + 1, 12, ctx.palette.ink);
        }
        const needleX = barX + 4 + (barW - 8) * elapsedFrac;
        g.fillStyle = inZone ? ctx.palette.yellow : ctx.palette.cream;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(needleX - 4.5, barY - 6, 9, barH + 12, 4.5);
        g.fill();
        g.stroke();
        g.restore();

        // Bottom Row inside Console: MASSIVE 3D Chunky Illuminated STOP Plunger Button!
        const bs = btnSpring.v;
        const btnX = padX + 14;
        const btnW = winW - 28;
        const btnY = ledY + ledH + 14;
        const btnH = Math.max(54, conY + conH - btnY - 12);
        const pulse = inZone ? 1 + Math.sin(t * 22) * 0.025 : 1;

        g.save();
        g.translate(btnX + btnW * 0.5, btnY + btnH * 0.5);
        g.scale(pulse * (1 + (bs - 1) * 0.08), pulse * (1 + (bs - 1) * 0.08));
        g.fillStyle = '#090D16';
        g.beginPath();
        g.roundRect(-btnW / 2 - 2, -btnH / 2 + 4, btnW + 4, btnH + 4, 16);
        g.fill();
        g.fillStyle = inZone ? '#2EE89E' : '#DC2626';
        g.strokeStyle = inZone ? '#FFFFFF' : ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(-btnW / 2, -btnH / 2, btnW, btnH, 14);
        g.fill();
        g.stroke();
        g.fillStyle = 'rgba(255, 255, 255, 0.28)';
        g.beginPath();
        g.roundRect(-btnW / 2 + 10, -btnH / 2 + 5, btnW - 20, 12, 6);
        g.fill();
        ctx.scenes.drawCelText(
          g,
          done ? (won ? '★ DEFUSED! ★' : '💥 BOOM!') : inZone ? '⚡ STOP NOW!! ⚡' : '■ STOP',
          0,
          2,
          24,
          inZone ? ctx.palette.ink : '#FFFFFF'
        );
        g.restore();

        g.restore(); // end shake

        if (done && !won && !early) {
          CINE.drawDangerVignette(g, w, h, 0.72);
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
