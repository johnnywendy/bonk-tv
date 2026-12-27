import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 50: RINGING PHONES! ("ANSWER PLEDGES!")
 * 6 retro studio telethon phones ring wildly!
 * Tap ringing GREEN/GOLD $ donor phones to bank pledges — IGNORE buzzing red prank callers (😈)!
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
      swapGraceT = 0.18; // Post-swap prank grace prevents unfair instant death on ring-switch!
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
        // Nearest-phone hit detection (r = 54px)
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
        ctx.scenes.drawVarietyStudio(g, w, h, t, { fever: won });

        ctx.scenes.drawComicPill(
          g,
          won ? 'TELETHON FUNDED!! 💵' : done ? 'PRANKED ON LIVE TV!! 😈' : `PLEDGES: ${answered}/${p.goal} (TAP $, SKIP 😈)`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          13
        );

        // Telethon Operator Desk + Calico Operator Puppet behind the phone bank!
        const deskY = h * 0.30;
        ctx.drawPuppet(g, 'calico', won ? 'hyped' : done ? 'shocked' : 'happy', w * 0.5, deskY - 2, Math.min(96, w * 0.22), {
          sticker: true,
          armWave: t * 10,
        });

        // Studio Telethon Switchboard Desk & Pledge LED Counter
        g.save();
        g.fillStyle = '#2B1B4D';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(w * 0.05, h * 0.34, w * 0.90, h * 0.58, 18);
        g.fill();
        g.stroke();

        // Desk top highlight trim & mid shelf divider
        g.fillStyle = '#4B2E83';
        g.fillRect(w * 0.065, h * 0.355, w * 0.87, 10);
        g.fillStyle = '#1C1134';
        g.fillRect(w * 0.07, h * 0.58, w * 0.86, 8);

        // Live Pledge LED Ticker
        const ledW = Math.min(180, w * 0.44);
        g.fillStyle = '#12101A';
        g.strokeStyle = ctx.palette.yellow;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(w * 0.5 - ledW / 2, h * 0.555, ledW, 28, 8);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(g, `RAISED: $${totalDollars.toLocaleString()}`, w * 0.5, h * 0.555 + 14, 12, ctx.palette.mint);
        g.restore();

        const phoneW = Math.min(90, w * 0.21);
        const phoneH = phoneW * 0.85;
        const arcR = Math.min(50, w * 0.118);

        for (let i = 0; i < 6; i++) {
          const ph = phones[i];
          const pos = phonePos(i, w, h);
          const ringShake = ph.state !== 'idle' ? Math.sin(t * 48) * 5.5 : 0;
          const sp = ph.spring.v;
          const pct = ph.maxTimer > 0 ? Math.max(0, Math.min(1, ph.timer / ph.maxTimer)) : 0;

          g.save();
          g.translate(pos.x + ringShake, pos.y);
          g.scale(1 + (sp - 1) * 0.12, 1 - (sp - 1) * 0.1);

          if (ph.state === 'donor') {
            const vipNow = ph.vip && pct > 0.42;
            // Unmistakable bright emerald-green (or VIP Gold!) '$' pledge halo + radial countdown arc
            g.fillStyle = vipNow ? 'rgba(255, 224, 51, 0.44)' : 'rgba(46, 232, 158, 0.34)';
            g.beginPath();
            g.arc(0, 0, arcR + Math.sin(t * 16) * 4, 0, Math.PI * 2);
            g.fill();

            g.strokeStyle = 'rgba(18, 16, 26, 0.55)';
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
            // Unmistakable spiky crimson-red devil silhouette halo + countdown arc
            g.fillStyle = 'rgba(255, 46, 136, 0.40)';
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

            // Devil horns silhouette atop prank phone
            g.fillStyle = '#FF1E56';
            g.strokeStyle = ctx.palette.ink;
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
            // Giant crisp green (or VIP gold) '$' badge on receiver
            g.fillStyle = vipNow ? ctx.palette.yellow : ctx.palette.mint;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3.5;
            g.beginPath();
            g.arc(0, -4, 17, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, vipNow ? '★' : '$', 0, -3, 20, ctx.palette.ink);
            ctx.scenes.drawComicPill(g, vipNow ? '🌟 VIP ×2!' : '$ PLEDGE!', 0, -arcR - 10, vipNow ? ctx.palette.yellow : ctx.palette.mint, ctx.palette.ink, 11, 0);
          } else if (ph.state === 'prank') {
            g.fillStyle = '#FF1E56';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3.5;
            g.beginPath();
            g.arc(0, -4, 17, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, '😈', 0, -3, 17, ctx.palette.cream);
            ctx.scenes.drawComicPill(g, '😈 PRANK!', 0, -arcR - 10, ctx.palette.magenta, ctx.palette.cream, 11, 0);
          }
          g.restore();
        }

        // Flying dollar bills leaping toward the pledge counter!
        for (const fb of flyingBills) {
          g.save();
          g.globalAlpha = Math.max(0, Math.min(1, fb.life / 0.45));
          ctx.scenes.drawCelText(g, '💵', fb.x, fb.y, 22, ctx.palette.mint);
          g.restore();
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
