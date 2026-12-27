import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * BOSS 01 (STAGE 17): MEGA OCTO-WASH! ("BOSS: UNPLUG!")
 * 3-Phase Illustrated Boss Showdown:
 *   Phase 1: Scrub giant soap suds off the studio camera lens!
 *   Phase 2: Tap / yank all flailing kaiju tentacles!
 *   Phase 3: Mash-smash the giant EMERGENCY STOP button for a Manga KO!
 */
const scalingSpec = {
  id: 'boss-octo-wash',
  control: 'boss',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      sudsCount: DS.stepLvl(l, [7, 8, 9, 9, 10, 10, 11, 11, 12, 12]),
      tentCount: l >= 7 ? 6 : 4,
      smashGoal: DS.stepLvl(l, [5, 6, 7, 8, 9, 10, 11, 12, 13, 14]),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 1.2 + p.tentCount * 0.25 + p.smashGoal * 0.14;
  },
};

export const bossOctoWash = {
  id: 'boss-octo-wash',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    let phase = 1; // 1 | 2 | 3
    let done = false;
    let won = false;

    const suds = Array.from({ length: pCfg.sudsCount }, (_, i) => ({
      nx: 0.18 + (i % 4) * 0.21 + ((i * 17) % 10 - 5) * 0.008,
      ny: 0.24 + Math.floor(i / 4) * 0.22 + ((i * 13) % 10 - 5) * 0.008,
      r: 44 + (i % 3) * 7,
      popped: false,
    }));
    let sudsLeft = suds.length;

    const tentacles = Array.from({ length: pCfg.tentCount }, (_, i) => ({
      id: i,
      ang: -2.6 + (i / Math.max(1, pCfg.tentCount - 1)) * 5.2,
      freed: false,
      tx: ctx.w * 0.5 + Math.cos(-2.6 + (i / Math.max(1, pCfg.tentCount - 1)) * 5.2) * 140,
      ty: ctx.h * 0.52 + Math.sin(-2.6 + (i / Math.max(1, pCfg.tentCount - 1)) * 5.2) * 140,
    }));
    let tentLeft = tentacles.length;

    let smashes = 0;
    const smashGoal = pCfg.smashGoal;
    const bossSpring = ctx.spring(1, 320, 11);
    const btnSpring = ctx.spring(1, 360, 10);

    function overallPct() {
      const p1 = ((suds.length - sudsLeft) / suds.length) * 33;
      const p2 = ((tentacles.length - tentLeft) / tentacles.length) * 33;
      const p3 = (smashes / smashGoal) * 34;
      return Math.min(100, Math.round(p1 + p2 + p3));
    }

    function scrubAt(x, y) {
      if (phase !== 1 || done) return;
      for (const s of suds) {
        if (s.popped) continue;
        const sx = s.nx * ctx.w;
        const sy = s.ny * ctx.h;
        if (Math.hypot(x - sx, y - sy) < s.r + 28) {
          s.popped = true;
          sudsLeft--;
          ctx.sound.pop(1.0 + (suds.length - sudsLeft) * 0.08);
          ctx.juice.burst(sx, sy, { count: 8, shape: 'bubble', colors: [ctx.palette.cyan, '#FFFFFF'], speed: 220, size: 11 });
          ctx.juice.popWord('POP!', sx, sy - 10, ctx.palette.cyan, 22);
          ctx.progress(overallPct());
          if (sudsLeft <= 0) {
            phase = 2;
            ctx.sound.bossAlarm();
            ctx.juice.mangaFlash(2, ctx.palette.yellow);
            ctx.juice.popWord('PHASE 2: YANK!!', ctx.w * 0.5, ctx.h * 0.36, ctx.palette.yellow, 34);
          }
        }
      }
    }

    function hitPhase2(x, y) {
      if (phase !== 2 || done) return;
      for (const ten of tentacles) {
        if (ten.freed) continue;
        if (Math.hypot(x - ten.tx, y - ten.ty) < 76) {
          ten.freed = true;
          tentLeft--;
          bossSpring.impulse(8);
          ctx.sound.yank();
          ctx.juice.hitstop(0.05);
          ctx.juice.punch(Math.cos(ten.ang) * 14, Math.sin(ten.ang) * 14, 0.07, 12);
          ctx.juice.burst(ten.tx, ten.ty, { count: 16, shape: 'star', colors: [ctx.palette.magenta, ctx.palette.yellow, ctx.palette.cyan], speed: 290, size: 12 });
          ctx.juice.popWord('YOINK!!', ten.tx, ten.ty - 14, ctx.palette.yellow, 30);
          ctx.progress(overallPct());
          if (tentLeft <= 0) {
            phase = 3;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(2, ctx.palette.magenta);
            ctx.juice.popWord('PHASE 3: SMASH!!', ctx.w * 0.5, ctx.h * 0.36, ctx.palette.yellow, 34);
          }
          return;
        }
      }
    }

    function smashStop() {
      if (phase !== 3 || done) return;
      smashes++;
      bossSpring.impulse(10);
      btnSpring.impulse(14);
      ctx.sound.slap();
      ctx.juice.hitstop(0.045);
      ctx.juice.punch(0, 14, 0.09, 14);
      ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.72, { count: 14, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan], speed: 320, size: 13 });
      ctx.juice.popWord(smashes >= smashGoal ? 'KO!!' : `SMASH ${smashes}/${smashGoal}!`, ctx.w * 0.5 + (Math.random() - 0.5) * 90, ctx.h * 0.56, ctx.palette.yellow, 30);
      ctx.progress(overallPct());

      if (smashes >= smashGoal) {
        done = true;
        won = true;
        ctx.sound.airhorn();
        ctx.juice.mangaFlash(4, ctx.palette.mint);
        ctx.juice.popWord('WASHED OUT!!', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.mint, 42);
        ctx.complete(true, 220);
      }
    }

    return {
      _debugState: () => ({ phase, suds, tentacles, smashes, smashGoal, done, won }),
      onPointerDown(x, y) {
        if (phase === 1) scrubAt(x, y);
        else if (phase === 2) hitPhase2(x, y);
        else smashStop();
      },
      onPointerMove(x, y, _dx, _dy, down) {
        if (!down) return;
        if (phase === 1) scrubAt(x, y);
        else if (phase === 2) hitPhase2(x, y);
      },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          if (phase === 1) {
            const next = suds.find((s) => !s.popped);
            if (next) scrubAt(next.nx * ctx.w, next.ny * ctx.h);
          } else if (phase === 2) {
            const next = tentacles.find((t) => !t.freed);
            if (next) hitPhase2(next.tx, next.ty);
          } else {
            smashStop();
          }
        }
      },
      update(dt) {
        bossSpring.step(dt);
        btnSpring.step(dt);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawLaundromat(g, w, h, t, true);

        // Boss HP / Progress Bar across top!
        const hpW = Math.min(340, w - 36);
        const hpX = (w - hpW) / 2;
        g.fillStyle = ctx.palette.plum950;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(hpX, 14, hpW, 28, 12);
        g.fill();
        g.stroke();
        const pct = overallPct();
        g.fillStyle = won ? ctx.palette.mintDark : phase === 3 ? ctx.palette.tangerine : ctx.palette.magenta;
        g.beginPath();
        g.roundRect(hpX + 4, 18, (hpW - 8) * (pct / 100), 20, 8);
        g.fill();
        ctx.scenes.drawCelText(g, `MEGA OCTO-WASH • PHASE ${phase}/3`, w * 0.5, 29, 13, ctx.palette.cream);

        // Colossal Chrome-Cream Kaiju Washing Machine center stage!
        const cx = w * 0.5;
        const cy = h * 0.52;
        const r = Math.min(w, h) * 0.2;
        const bs = bossSpring.v;
        const vib = won ? 0 : Math.sin(t * 50) * (phase === 3 ? 6 : 3);

        g.save();
        g.translate(cx + vib, cy);
        g.scale(1 + (bs - 1) * 0.14, 1 - (bs - 1) * 0.12);
        const bw = r * 2.55;
        const bh = r * 2.7;

        // Ground shadow
        g.fillStyle = 'rgba(20, 12, 34, 0.35)';
        g.beginPath();
        g.roundRect(-bw / 2 + 8, -bh / 2 + 10, bw, bh, 22);
        g.fill();

        // Bright chrome-cream chassis #F7EBD2
        g.fillStyle = '#F7EBD2';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5.5;
        g.beginPath();
        g.roundRect(-bw / 2, -bh / 2, bw, bh, 22);
        g.fill();
        g.stroke();

        // Warm lower chrome shading lip
        g.fillStyle = '#E5D3B3';
        g.beginPath();
        g.roundRect(-bw / 2 + 4, bh / 2 - 22, bw - 8, 18, [0, 0, 18, 18]);
        g.fill();

        // Top chrome control console strip
        const stripH = bh * 0.21;
        g.fillStyle = '#DCE6F2';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(-bw / 2 + 4, -bh / 2 + 4, bw - 8, stripH, [18, 18, 4, 4]);
        g.fill();
        g.stroke();

        // Detergent tray on left of console
        g.fillStyle = '#FFFFFF';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(-bw / 2 + 14, -bh / 2 + 12, bw * 0.28, stripH - 16, 6);
        g.fill();
        g.stroke();

        // LED status pips
        const ledCols = [ctx.palette.mint, ctx.palette.yellow, phase === 3 ? ctx.palette.magenta : ctx.palette.cyan];
        for (let i = 0; i < 3; i++) {
          g.fillStyle = ledCols[i];
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(-bw * 0.06 + i * 16, -bh / 2 + stripH * 0.52, 5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }

        // Spinning chrome dials on right of console
        const dialSpeed = won ? 0 : phase === 3 ? 11 : 4.5;
        for (let d = 0; d < 2; d++) {
          const dx = bw * (0.18 + d * 0.18);
          const dy = -bh / 2 + stripH * 0.52;
          const dr = Math.max(9, stripH * 0.34);
          g.fillStyle = d === 0 ? ctx.palette.yellow : '#B9C8DA';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(dx, dy, dr, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          const ang = t * dialSpeed * (d === 0 ? 1 : -1.3) + d;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(dx, dy);
          g.lineTo(dx + Math.cos(ang) * (dr - 2), dy + Math.sin(ang) * (dr - 2));
          g.stroke();
        }

        // Outer chrome porthole bezel
        const portY = bh * 0.09;
        const portR = r * 0.96;
        g.fillStyle = '#C7D4E3';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(0, portY, portR + 10, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Bright cyan swirling wash water inside clipped porthole
        g.save();
        g.beginPath();
        g.arc(0, portY, portR, 0, Math.PI * 2);
        g.clip();
        const waterGrad = g.createRadialGradient(-portR * 0.25, portY - portR * 0.25, portR * 0.1, 0, portY, portR);
        waterGrad.addColorStop(0, '#8CF7FF');
        waterGrad.addColorStop(0.55, '#1DE9E9');
        waterGrad.addColorStop(1, '#0096C7');
        g.fillStyle = waterGrad;
        g.fillRect(-portR, portY - portR, portR * 2, portR * 2);

        // Animated swirling water arcs & bubbles
        g.save();
        g.translate(0, portY);
        g.rotate(won ? 0 : t * (phase === 3 ? 8 : 4.5));
        g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        g.lineCap = 'round';
        for (let k = 0; k < 4; k++) {
          const sa = (k * Math.PI) / 2;
          g.lineWidth = 6;
          g.beginPath();
          g.arc(0, 0, portR * (0.48 + (k % 2) * 0.24), sa, sa + 1.05);
          g.stroke();
        }
        g.restore();

        // Angry Kaiju Chef Tako inside the swirling drum (with sticker outline!)
        ctx.drawPuppet(g, 'octopus', won ? 'shocked' : 'panic', 0, portY + 4, r * 1.56, {
          rot: won ? 0 : Math.sin(t * 9) * 0.25,
          sticker: true,
        });

        // Glossy curved glass reflection glint over front of porthole!
        g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        g.lineWidth = 8;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(0, portY, portR * 0.78, -Math.PI * 0.82, -Math.PI * 0.44);
        g.stroke();
        g.fillStyle = 'rgba(255, 255, 255, 0.55)';
        g.beginPath();
        g.ellipse(-portR * 0.36, portY - portR * 0.42, portR * 0.16, portR * 0.08, -0.65, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Crisp inner porthole ring border
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.arc(0, portY, portR, 0, Math.PI * 2);
        g.stroke();
        g.restore();

        // Phase 2: Dynamic Giant Flailing Kaiju Tentacles!
        if (phase === 2) {
          for (const ten of tentacles) {
            if (ten.freed) continue;
            const wig = Math.sin(t * 10 + ten.id * 2) * 0.25;
            const ang = ten.ang + wig;
            const len = r + Math.min(92, w * 0.22);
            const sx = cx + Math.cos(ten.ang) * (r * 0.9);
            const sy = cy + Math.sin(ten.ang) * (r * 0.9);
            ten.tx = cx + Math.cos(ang) * len;
            ten.ty = cy + Math.sin(ang) * len;

            g.save();
            g.lineCap = 'round';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 30;
            g.beginPath();
            g.moveTo(sx, sy);
            g.lineTo(ten.tx, ten.ty);
            g.stroke();
            g.strokeStyle = '#FF4757';
            g.lineWidth = 20;
            g.stroke();
            // Target yank halo
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = 4;
            g.beginPath();
            g.arc(ten.tx, ten.ty, 26 + Math.sin(t * 12) * 4, 0, Math.PI * 2);
            g.stroke();
            ctx.scenes.drawCelText(g, 'TAP!', ten.tx, ten.ty, 13, ctx.palette.yellow);
            g.restore();
          }
          ctx.scenes.drawCelText(g, `TAP / SWIPE ALL ${tentacles.length} TENTACLES! (${tentLeft} LEFT)`, w * 0.5, h * 0.91, 16, ctx.palette.yellow);
        }

        // Phase 1: Giant Soapy Foam Suds covering the screen!
        if (phase === 1) {
          for (const s of suds) {
            if (s.popped) continue;
            const sx = s.nx * w;
            const sy = s.ny * h;
            g.save();
            g.fillStyle = 'rgba(235, 252, 255, 0.88)';
            g.strokeStyle = ctx.palette.cyan;
            g.lineWidth = 4;
            g.beginPath();
            g.arc(sx, sy, s.r, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.fillStyle = '#FFFFFF';
            g.beginPath();
            g.arc(sx - s.r * 0.3, sy - s.r * 0.3, s.r * 0.24, 0, Math.PI * 2);
            g.fill();
            g.restore();
          }
          ctx.scenes.drawCelText(g, 'PHASE 1: SCRUB SOAP OFF LENS!', w * 0.5, h * 0.91, 17, ctx.palette.yellow);
        }

        // Phase 3: Giant Mashable EMERGENCY STOP Button with juicy squash!
        if (phase === 3 && !done) {
          ctx.scenes.drawSpeedlines(g, w, h, 0.25, ctx.palette.yellow);
          const btnW = Math.min(284, w - 40);
          const btnH = 74;
          const bS = btnSpring.v;
          const squashX = 1 + (bS - 1) * 0.14;
          const squashY = Math.max(0.72, 1 - (bS - 1) * 0.18);
          const pressDrop = Math.max(0, (bS - 1) * 14);
          const bcx = w * 0.5;
          const bcy = h - btnH / 2 - 18 + pressDrop;

          g.save();
          g.translate(bcx, bcy);
          g.scale(squashX, squashY);
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(-btnW / 2 + 5, -btnH / 2 + Math.max(2, 7 - pressDrop * 0.5), btnW, btnH, 18);
          g.fill();
          g.fillStyle = ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 5;
          g.beginPath();
          g.roundRect(-btnW / 2, -btnH / 2, btnW, btnH, 18);
          g.fill();
          g.stroke();
          // Glossy arcade cap highlight
          g.fillStyle = 'rgba(255, 255, 255, 0.45)';
          g.beginPath();
          g.roundRect(-btnW / 2 + 12, -btnH / 2 + 7, btnW - 24, 14, 7);
          g.fill();
          ctx.scenes.drawCelText(g, `🛑 SMASH STOP! (${smashes}/${smashGoal})`, 0, 3, 20, ctx.palette.ink);
          g.restore();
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
