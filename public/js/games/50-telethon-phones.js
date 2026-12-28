import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 50: RINGING PHONES! ("ANSWER PLEDGES!")
 * Perspective: Isometric / 3/4 Diorama — High-angle stepped mahogany telethon pledge bank
 * below a glowing Channel 88 LED tote board & Calico studio operator; donor handsets hop
 * in emerald/gold VIP glow while prank phones spew crimson smoke & devil horns!
 */
const scalingSpec = {
  id: 'telethon-phones',
  control: 'phone-pick',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 3, 4, 4, 5, 5, 6, 6, 7, 7]),
      ringDur: DS.lerpLvl(l, 1.55, 0.72),
      prankCount: l >= 7 ? 2 : l >= 3 ? 1 : 0,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.24;
  },
};

export const telethonPhones = {
  id: 'telethon-phones',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const phones = Array.from({ length: 6 }, (_, i) => ({
      id: i,
      state: 'idle', // idle | donor | prank
      timer: 0,
      maxTimer: p.ringDur,
      spring: ctx.spring(1, 320, 12),
    }));
    let answered = 0;
    let ringCount = 0;
    let totalDollars = 0;
    let swapGraceT = 0;
    let done = false;
    let won = false;
    const flyingBills = [];

    function assignRings() {
      ringCount++;
      phones.forEach((ph) => { ph.state = 'idle'; ph.timer = 0; ph.vip = false; });
      const idxs = [0, 1, 2, 3, 4, 5].sort(() => rng() - 0.5);
      const dur = p.twist >= 2 && answered >= 3 ? p.ringDur * 0.88 : p.ringDur;
      phones[idxs[0]].state = 'donor';
      phones[idxs[0]].vip = ringCount % 3 === 0;
      phones[idxs[0]].timer = dur;
      phones[idxs[0]].maxTimer = dur;
      for (let k = 0; k < p.prankCount; k++) {
        phones[idxs[1 + k]].state = 'prank';
        phones[idxs[1 + k]].timer = dur;
        phones[idxs[1 + k]].maxTimer = dur;
      }
      swapGraceT = 0.18;
      ctx.sound.phoneRing();
    }
    assignRings();

    function phonePos(i, w, h) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      return {
        x: w * (0.2 + col * 0.3),
        y: h * (row === 0 ? 0.44 : 0.75),
      };
    }

    function tapPhone(idx) {
      if (done || !phones[idx]) return;
      const ph = phones[idx];
      ph.spring.impulse(9);
      const pos = phonePos(idx, ctx.w, ctx.h);
      if (ph.state === 'donor') {
        const isVipFast = ph.vip && ph.timer > ph.maxTimer * 0.42;
        const gain = isVipFast ? 2 : 1;
        answered = Math.min(p.goal, answered + gain);
        totalDollars += isVipFast ? 5000 : 1000;
        for (let b = 0; b < (isVipFast ? 4 : 2); b++) {
          flyingBills.push({
            x: pos.x + (Math.random() - 0.5) * 24,
            y: pos.y - 12,
            vx: (ctx.w * 0.5 - pos.x) * 1.4 + (Math.random() - 0.5) * 80,
            vy: -190 - Math.random() * 90,
            life: 0.45,
          });
        }
        ctx.sound.cashRegister();
        ctx.sound.combo(answered * 2 + (isVipFast ? 3 : 0));
        ctx.juice.hitstop(isVipFast ? 0.045 : 0.025);
        ctx.juice.burst(pos.x, pos.y, { count: isVipFast ? 20 : 12, shape: 'star', colors: [isVipFast ? ctx.palette.yellow : ctx.palette.mint, ctx.palette.yellow], speed: 260, size: 11 });
        ctx.juice.popWord(isVipFast ? 'VIP +$5,000 ×2!! 🌟' : '+$1,000!! 💵', pos.x, pos.y - 28, isVipFast ? ctx.palette.yellow : ctx.palette.mint, isVipFast ? 28 : 25);
        ctx.progress((answered / p.goal) * 100);
        if (answered >= p.goal) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(3, ctx.palette.yellow);
          ctx.complete(true, isVipFast ? 165 : 145);
        } else {
          assignRings();
        }
      } else if (ph.state === 'prank') {
        if (swapGraceT > 0) {
          ctx.sound.bonk();
          ctx.juice.popWord('CLOSE CALL!', pos.x, pos.y - 28, ctx.palette.yellow, 22);
          return;
        }
        done = true;
        won = false;
        ctx.sound.wrongHorn();
        ctx.juice.hitstop(0.06);
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord('PRANK CALL!! 😈', ctx.w * 0.5, ctx.h * 0.5, ctx.palette.magenta, 34);
        ctx.complete(false, 0);
      } else {
        ctx.sound.bonk();
      }
    }

    return {
      _debugState: () => ({ phones: phones.map((ph, i) => ({ ...ph, ...phonePos(i, ctx.w, ctx.h) })), swapGraceT, answered, goal: p.goal, done, won }),
      onPointerDown(x, y) {
        if (done) return;
        let bestIdx = -1;
        let bestD = Infinity;
        for (let i = 0; i < 6; i++) {
          const pos = phonePos(i, ctx.w, ctx.h);
          const d = Math.hypot(x - pos.x, y - pos.y);
          if (d <= 54 && d < bestD) {
            bestD = d;
            bestIdx = i;
          }
        }
        if (bestIdx >= 0) tapPhone(bestIdx);
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5 };
        if (code in map) tapPhone(map[code]);
      },
      update(dt) {
        for (const ph of phones) ph.spring.step(dt);
        for (let i = flyingBills.length - 1; i >= 0; i--) {
          const fb = flyingBills[i];
          fb.x += fb.vx * dt;
          fb.y += fb.vy * dt;
          fb.vy += 420 * dt;
          fb.life -= dt;
          if (fb.life <= 0) flyingBills.splice(i, 1);
        }
        if (swapGraceT > 0) swapGraceT = Math.max(0, swapGraceT - dt);
        if (done) return;
        let expired = false;
        for (const ph of phones) {
          if (ph.state !== 'idle') {
            ph.timer = Math.max(0, ph.timer - dt);
            if (ph.state === 'donor' && ph.timer <= 0) expired = true;
          }
        }
        if (expired) assignRings();
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;

        // 1. Live Channel 88 Telethon Studio Backdrop (glittering navy & gold star drape!)
        const bgGrad = g.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, '#130B2E');
        bgGrad.addColorStop(0.45, '#251452');
        bgGrad.addColorStop(1, '#140A29');
        g.fillStyle = bgGrad;
        g.fillRect(0, 0, w, h);

        // Shimmering vertical broadcast curtain stripes & gold studio stars
        g.save();
        for (let sx = 0; sx < w; sx += 28) {
          g.fillStyle = (Math.floor(sx / 28) % 2 === 0) ? 'rgba(255, 224, 51, 0.04)' : 'rgba(0, 0, 0, 0.14)';
          g.fillRect(sx, 0, 14, h * 0.42);
        }
        for (let s = 0; s < 12; s++) {
          const sx = ((s * 83 + 17) % 94 + 3) * 0.01 * w;
          const sy = ((s * 37 + 11) % 28 + 4) * 0.01 * h;
          const alpha = 0.25 + 0.35 * Math.sin(t * 4 + s * 1.4);
          g.fillStyle = `rgba(255, 232, 102, ${alpha.toFixed(2)})`;
          g.beginPath();
          g.arc(sx, sy, 2.5, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();

        // 2. Towering Channel 88 Gold-Bezeled LED Telethon Tote Board (Zero-Text Progress & Cash!)
        const tbW = Math.min(w - 28, 356);
        const tbX = w * 0.5 - tbW * 0.5;
        const tbY = 12;
        const tbH = 82;
        g.save();
        // Brushed gold marquee frame
        const goldGrad = g.createLinearGradient(tbX, tbY, tbX, tbY + tbH);
        goldGrad.addColorStop(0, '#FEF08A');
        goldGrad.addColorStop(0.5, '#D97706');
        goldGrad.addColorStop(1, '#92400E');
        g.fillStyle = goldGrad;
        g.strokeStyle = INK;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(tbX, tbY, tbW, tbH, 14);
        g.fill();
        g.stroke();

        // Dark LED tote-board screen interior
        g.fillStyle = '#0D1021';
        g.beginPath();
        g.roundRect(tbX + 8, tbY + 8, tbW - 16, tbH - 16, 9);
        g.fill();
        g.stroke();

        // Flashing marquee chaser bulbs along top edge of tote board
        for (let b = 0; b < 9; b++) {
          const bx = tbX + 18 + (b / 8) * (tbW - 36);
          const lit = ((Math.floor(t * 6) + b) % 2) === 0;
          g.fillStyle = lit ? '#FFE033' : '#78350F';
          g.beginPath();
          g.arc(bx, tbY + 4, 3.2, 0, Math.PI * 2);
          g.fill();
        }

        // Giant glowing emerald-gold cash readout
        ctx.scenes.drawCelText(g, `$${totalDollars.toLocaleString()}`, w * 0.5, tbY + 34, 24, won ? ctx.palette.yellow : ctx.palette.mint, 'center', 0);

        // Diegetic pledge bulb pips row inside bottom of tote board
        const pipGap = Math.min(26, (tbW - 44) / Math.max(1, p.goal));
        const pipStart = w * 0.5 - ((p.goal - 1) * pipGap) * 0.5;
        for (let k = 0; k < p.goal; k++) {
          const px = pipStart + k * pipGap;
          const lit = k < answered;
          g.fillStyle = lit ? ctx.palette.mint : '#1E293B';
          g.strokeStyle = lit ? INK : 'rgba(255,255,255,0.2)';
          g.lineWidth = 2;
          g.beginPath();
          g.arc(px, tbY + 60, lit ? 7 : 5.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();

        // 3. Calico Operator seated behind Upper Telethon Tier (sticker: false!)
        ctx.drawPuppet(g, 'calico', won ? 'hyped' : done ? 'shocked' : 'happy', w * 0.5, h * 0.275, Math.min(108, w * 0.27), {
          sticker: false,
          armWave: t * 10,
        });

        // 4. High-Angle 3/4 Stepped Mahogany Telethon Pledge Bank (2 Extruded Tiers!)
        function drawMahoganyTier(yTop, yBot, insetTop, insetBot) {
          g.save();
          // Extruded front mahogany skirt (vertical thickness below desk lip)
          const skirtH = 26;
          g.fillStyle = '#4A1D12';
          g.strokeStyle = INK;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(insetBot, yBot - 6, w - insetBot * 2, skirtH, [0, 0, 12, 12]);
          g.fill();
          g.stroke();
          // Gold brass inlay bar on front skirt
          g.fillStyle = '#F59E0B';
          g.fillRect(insetBot + 14, yBot + 4, w - insetBot * 2 - 28, 5);

          // 3/4 angled mahogany tabletop trapezoid
          const topGrad = g.createLinearGradient(0, yTop, 0, yBot);
          topGrad.addColorStop(0, '#9A4424');
          topGrad.addColorStop(0.55, '#783017');
          topGrad.addColorStop(1, '#58200E');
          g.fillStyle = topGrad;
          g.beginPath();
          g.moveTo(insetTop, yTop);
          g.lineTo(w - insetTop, yTop);
          g.lineTo(w - insetBot, yBot);
          g.lineTo(insetBot, yBot);
          g.closePath();
          g.fill();
          g.stroke();

          // Subtle recessed leather desk blotter mats + coiled cords trailing behind each station
          for (let c = 0; c < 3; c++) {
            const sx = w * (0.2 + c * 0.3);
            const cy = (yTop + yBot) * 0.54;
            g.strokeStyle = '#141022';
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(sx + 18, cy + 10);
            g.bezierCurveTo(sx + 34, cy - 6, sx + 12, cy - 18, sx + 22, yTop + 4);
            g.stroke();

            g.fillStyle = 'rgba(20, 14, 34, 0.34)';
            g.beginPath();
            g.ellipse(sx, cy + 16, Math.min(46, w * 0.12), 14, 0, 0, Math.PI * 2);
            g.fill();
          }

          // Top wood edge highlight
          g.strokeStyle = 'rgba(255, 224, 178, 0.28)';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(insetTop + 8, yTop + 4);
          g.lineTo(w - insetTop - 8, yTop + 4);
          g.stroke();
          g.restore();
        }

        // Back tier (Row 0 phones at y = 0.44h)
        drawMahoganyTier(h * 0.32, h * 0.54, 20, 10);
        // Front stepped lower tier (Row 1 phones at y = 0.75h)
        drawMahoganyTier(h * 0.61, h * 0.87, 14, 4);

        // 5. Six Chunky Retro Telethon Phones Grounded on the 2 Mahogany Tiers!
        const phoneW = Math.min(90, w * 0.22);
        const phoneH = phoneW * 0.85;
        const arcR = Math.min(48, w * 0.118);

        for (let i = 0; i < 6; i++) {
          const ph = phones[i];
          const pos = phonePos(i, w, h);
          const ringShake = ph.state !== 'idle' ? Math.sin(t * 48) * 5.5 : 0;
          const hopY = ph.state !== 'idle' ? -Math.abs(Math.sin(t * 24)) * 7 : 0;
          const sp = ph.spring.v;
          const pct = ph.maxTimer > 0 ? Math.max(0, Math.min(1, ph.timer / ph.maxTimer)) : 0;

          // Grounded cast shadow on mahogany desk
          CINE.drawGroundedShadow(g, pos.x, pos.y + phoneH * 0.42, phoneW * 0.46, 10, 0.45);

          g.save();
          g.translate(pos.x + ringShake, pos.y + hopY);
          g.scale(1 + (sp - 1) * 0.12, 1 - (sp - 1) * 0.1);

          // Animated sonic vibration arcs (( )) flanking any actively ringing phone!
          if (ph.state !== 'idle') {
            const waveCol = ph.state === 'prank' ? '#FF2E88' : (ph.vip && pct > 0.42) ? ctx.palette.yellow : ctx.palette.mint;
            g.strokeStyle = waveCol;
            g.lineWidth = 3.5;
            g.lineCap = 'round';
            const pulseR = Math.sin(t * 20) * 3;
            for (const dir of [-1, 1]) {
              for (const off of [0, 9]) {
                g.beginPath();
                g.arc(0, -14, arcR + 4 + off + pulseR, dir < 0 ? Math.PI * 0.82 : -Math.PI * 0.22, dir < 0 ? Math.PI * 1.22 : Math.PI * 0.18);
                g.stroke();
              }
            }
          }

          if (ph.state === 'donor') {
            const vipNow = ph.vip && pct > 0.42;
            g.fillStyle = vipNow ? 'rgba(255, 224, 51, 0.42)' : 'rgba(46, 232, 158, 0.34)';
            g.beginPath();
            g.arc(0, 0, arcR + Math.sin(t * 16) * 4, 0, Math.PI * 2);
            g.fill();

            g.strokeStyle = 'rgba(18, 16, 26, 0.60)';
            g.lineWidth = 8;
            g.beginPath();
            g.arc(0, 0, arcR, 0, Math.PI * 2);
            g.stroke();

            g.strokeStyle = vipNow ? ctx.palette.yellow : pct < 0.3 ? ctx.palette.yellow : ctx.palette.mint;
            g.lineWidth = 6;
            g.lineCap = 'round';
            g.beginPath();
            g.arc(0, 0, arcR, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
            g.stroke();
          } else if (ph.state === 'prank') {
            // Spiky crimson prank burst + devil horns + dark smoke puffs!
            g.fillStyle = 'rgba(255, 30, 86, 0.42)';
            g.beginPath();
            const spikes = 10;
            for (let k = 0; k < spikes * 2; k++) {
              const a = (k / (spikes * 2)) * Math.PI * 2 + t * 3;
              const rr = k % 2 === 0 ? arcR + 7 : arcR - 5;
              if (k === 0) g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
              else g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
            }
            g.closePath();
            g.fill();

            g.fillStyle = '#FF1E56';
            g.strokeStyle = INK;
            g.lineWidth = 3;
            for (const dir of [-1, 1]) {
              g.beginPath();
              g.moveTo(dir * 14, -phoneH * 0.34);
              g.quadraticCurveTo(dir * 32, -phoneH * 0.56, dir * 24, -phoneH * 0.72);
              g.quadraticCurveTo(dir * 16, -phoneH * 0.48, dir * 6, -phoneH * 0.36);
              g.closePath();
              g.fill();
              g.stroke();
            }

            g.strokeStyle = ctx.palette.magenta;
            g.lineWidth = 5;
            g.beginPath();
            g.arc(0, 0, arcR, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
            g.stroke();
          }

          ctx.drawProp(g, 'retroPhone', 0, 0, phoneW, phoneH, ringShake * 0.02);

          if (ph.state === 'donor') {
            const vipNow = ph.vip && pct > 0.42;
            g.fillStyle = vipNow ? ctx.palette.yellow : ctx.palette.mint;
            g.strokeStyle = INK;
            g.lineWidth = 3.5;
            g.beginPath();
            g.arc(0, -4, 18, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, vipNow ? '★' : '$', 0, -3, 21, INK, 'center', 0);
          } else if (ph.state === 'prank') {
            g.fillStyle = '#FF1E56';
            g.strokeStyle = INK;
            g.lineWidth = 3.5;
            g.beginPath();
            g.arc(0, -4, 18, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, '😈', 0, -3, 18, ctx.palette.cream, 'center', 0);
          }
          g.restore();
        }

        // Flying dollar bills leaping up to the Channel 88 tote board!
        for (const fb of flyingBills) {
          g.save();
          g.globalAlpha = Math.max(0, Math.min(1, fb.life / 0.45));
          ctx.scenes.drawCelText(g, '💵', fb.x, fb.y, 24, ctx.palette.mint, 'center', 0);
          g.restore();
        }

        if (done && !won) {
          CINE.drawDangerVignette(g, w, h, 0.72, '#FF2E88');
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(answered >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
