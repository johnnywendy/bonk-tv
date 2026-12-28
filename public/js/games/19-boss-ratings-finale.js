import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * BOSS 03 (STAGE 19): RATINGS EXPLOSION! ("BOSS: FINALE!")
 * Perspective: Diegetic Hardware — Channel 88 Broadcast Control-Room Switcher Desk
 * peering through studio observation glass onto the Variety Soundstage!
 *   Phase 1: Slap mischievous TV Gremlins chewing the sparking console cables!
 *   Phase 2: Mash the backlit LIVE BOOST switcher pad with the cast cheering behind the glass!
 */
const scalingSpec = {
  id: 'boss-ratings-finale',
  control: 'boss',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      gremlinCount: DS.stepLvl(l, [4, 5, 5, 6, 6, 7, 7, 8, 8, 9]),
      ratingsGain: Math.round(DS.lerpLvl(l, 58, 32)),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.gremlinCount * 0.22 + (500 / p.ratingsGain) * 0.14;
  },
};

export const bossRatingsFinale = {
  id: 'boss-ratings-finale',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    let phase = 1; // 1 | 2
    let done = false;
    let won = false;

    const presets = [
      [0.20, 0.24], [0.80, 0.24],
      [0.50, 0.36],
      [0.20, 0.54], [0.80, 0.54],
      [0.50, 0.20], [0.50, 0.56],
      [0.18, 0.39], [0.82, 0.39],
    ];
    const gremlins = presets.slice(0, pCfg.gremlinCount).map(([nx, ny], i) => ({
      nx,
      ny,
      x: nx * ctx.w,
      y: ny * ctx.h,
      alive: true,
      phase: i * 1.15,
    }));
    let gremlinsLeft = gremlins.length;
    let lastT = 0;

    let ratings = 500; // Phase 2: 500% -> 1000%!
    let saboteur = null;
    let saboteursSpawned = 0;
    const finaleSpring = ctx.spring(1, 340, 12);

    function gremlinCoords(gr, w, h, t) {
      const ampX = Math.min(18, w * 0.042);
      const ampY = Math.min(13, h * 0.024);
      const rawX = gr.nx * w + Math.sin(t * 4.5 + gr.phase) * ampX;
      const gx = Math.max(w * 0.12, Math.min(w * 0.88, rawX));
      const gy = gr.ny * h + Math.cos(t * 5.2 + gr.phase) * ampY;
      return { gx, gy };
    }

    function syncGremlins(w, h, t) {
      lastT = t;
      for (const gr of gremlins) {
        const { gx, gy } = gremlinCoords(gr, w, h, t);
        gr.x = gx;
        gr.y = gy;
      }
    }

    function overallPct() {
      const p1 = ((gremlins.length - gremlinsLeft) / gremlins.length) * 50;
      const p2 = ((ratings - 500) / 500) * 50;
      return Math.min(100, Math.round(p1 + p2));
    }

    function slapGremlin(x, y) {
      if (phase !== 1 || done) return;
      syncGremlins(ctx.w, ctx.h, lastT);
      for (const gr of gremlins) {
        if (!gr.alive) continue;
        const gx = gr.x;
        const gy = gr.y;
        if (Math.hypot(x - gx, y - gy) < 76) {
          gr.alive = false;
          gremlinsLeft--;
          ctx.sound.slap();
          ctx.juice.hitstop(0.04);
          ctx.juice.punch((Math.random() - 0.5) * 14, -10, 0.07, 12);
          ctx.juice.burst(gx, gy, {
            count: 16,
            shape: 'star',
            colors: [ctx.palette.magenta, ctx.palette.yellow, ctx.palette.cyan],
            speed: 300,
            size: 13,
          });
          ctx.juice.popWord(ctx.words.slap[gremlinsLeft % ctx.words.slap.length], gx, gy - 20, ctx.palette.yellow, 32);
          ctx.progress(overallPct());

          if (gremlinsLeft <= 0) {
            phase = 2;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(3, ctx.palette.yellow);
            ctx.juice.popWord('FINAL PHASE: MASH!!', ctx.w * 0.5, ctx.h * 0.34, ctx.palette.yellow, 34);
          }
          return;
        }
      }
    }

    function zapSaboteur() {
      if (!saboteur || !saboteur.alive) return false;
      const sx = saboteur.x;
      const sy = saboteur.y;
      saboteur.alive = false;
      saboteur = null;
      ratings = Math.min(1000, ratings + 80);
      finaleSpring.impulse(12);
      ctx.sound.slap();
      ctx.sound.combo(10);
      ctx.juice.hitstop(0.045);
      ctx.juice.punch(0, -10, 0.06, 12);
      ctx.juice.burst(sx, sy, {
        count: 20,
        shape: 'star',
        colors: [ctx.palette.cyan, ctx.palette.yellow, ctx.palette.magenta],
        speed: 320,
        size: 13,
      });
      ctx.juice.popWord('SABOTAGE STOPPED! +80%', ctx.w * 0.5, sy, ctx.palette.mint, 24);
      ctx.progress(overallPct());
      if (ratings >= 1000) finishWin();
      return true;
    }

    function finishWin() {
      if (done) return;
      done = true;
      won = true;
      saboteur = null;
      ctx.sound.airhorn();
      ctx.juice.mangaFlash(4, ctx.palette.yellow);
      ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.45, {
        count: 42,
        shape: 'confetti',
        colors: [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan, ctx.palette.mint],
        speed: 440,
        size: 15,
      });
      ctx.juice.popWord('SEASON 99 RENEWED!!', ctx.w * 0.5, ctx.h * 0.58, ctx.palette.yellow, 32);
      ctx.complete(true, 250);
    }

    function pumpRatings(tapX, tapY) {
      if (phase !== 2 || done) return;
      if (saboteur && saboteur.alive && typeof tapX === 'number' && Math.hypot(tapX - saboteur.x, tapY - saboteur.y) < 78) {
        zapSaboteur();
        return;
      }
      const gain = pCfg.ratingsGain;
      ratings = Math.min(1000, ratings + gain);
      finaleSpring.impulse(8);
      ctx.sound.combo(Math.min(12, Math.floor((ratings - 500) / 42)));
      ctx.juice.punch(0, 8, 0.05, 8);
      ctx.juice.burst(ctx.w * 0.45 + (Math.random() - 0.5) * 180, ctx.h * 0.5, {
        count: 10,
        shape: 'confetti',
        colors: [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan, ctx.palette.mint],
        speed: 280,
        size: 12,
      });
      ctx.progress(overallPct());

      const maxSab = ctx.difficulty >= 7 ? 2 : 1;
      const threshold = saboteursSpawned === 0 ? 690 : 855;
      if (!saboteur && saboteursSpawned < maxSab && ratings >= threshold && ratings < 985) {
        saboteursSpawned++;
        saboteur = {
          alive: true,
          x: ctx.w * 0.52,
          y: ctx.h * 0.27,
          phase: saboteursSpawned * 2.1,
        };
        ctx.sound.bossAlarm();
        ctx.juice.popWord('⚡ GREMLIN SABOTAGE!!', ctx.w * 0.5, ctx.h * 0.23, ctx.palette.magenta, 24);
      }

      if (ratings >= 1000) {
        finishWin();
      } else {
        ctx.juice.popWord(`${Math.round(ratings)}%!!`, ctx.w * 0.44 + (Math.random() - 0.5) * 120, ctx.h * 0.45, ctx.palette.yellow, 30);
      }
    }

    return {
      _debugState: () => ({ phase, gremlins, saboteur, ratings, done, won }),
      onPointerDown(x, y) {
        if (phase === 1) slapGremlin(x, y);
        else pumpRatings(x, y);
      },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          if (phase === 1) {
            syncGremlins(ctx.w, ctx.h, lastT);
            const next = gremlins.find((g) => g.alive);
            if (next) slapGremlin(next.x, next.y);
          } else if (saboteur && saboteur.alive && code === 'Enter') {
            zapSaboteur();
          } else {
            pumpRatings();
          }
        }
      },
      update(dt, t, w, h) {
        finaleSpring.step(dt);
        if (done) return;
        syncGremlins(w, h, t);
        if (phase === 2 && saboteur && saboteur.alive) {
          const drain = ctx.difficulty >= 6 ? 48 : 26;
          ratings = Math.max(500, ratings - drain * dt);
          saboteur.x = w * 0.46 + Math.sin(t * 5.2 + saboteur.phase) * Math.min(48, w * 0.12);
          saboteur.y = h * 0.26 + Math.cos(t * 6.5 + saboteur.phase) * 10;
          ctx.progress(overallPct());
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        syncGremlins(w, h, t);

        const winX = 14;
        const winY = 66;
        const winW = w - 28;
        const winH = h * 0.65;
        const deskTop = winY + winH;

        // 1. Dark Channel 88 Control-Room Wall Surround!
        g.fillStyle = '#141122';
        g.fillRect(0, 0, w, h);

        // 2. Clipped Studio Observation Window showing live Variety Stage!
        g.save();
        g.beginPath();
        g.roundRect(winX, winY, winW, winH, 12);
        g.clip();

        // Deep purple-gold studio cyclorama & velvet side drapes
        const cyc = g.createLinearGradient(0, winY, 0, deskTop);
        cyc.addColorStop(0, phase === 2 ? '#3B1054' : '#1E1138');
        cyc.addColorStop(0.6, phase === 2 ? '#6D1D6C' : '#311A57');
        cyc.addColorStop(1, '#1A0F2E');
        g.fillStyle = cyc;
        g.fillRect(winX, winY, winW, winH);

        // Sweeping golden studio spotlight beams inside stage window
        for (let b = 0; b < 3; b++) {
          const bx = winX + winW * (0.2 + b * 0.3);
          const sway = Math.sin(t * (2.2 + b * 0.5) + b) * 48;
          const beam = g.createLinearGradient(bx, winY, bx + sway, deskTop);
          beam.addColorStop(0, phase === 2 ? 'rgba(255, 224, 51, 0.32)' : 'rgba(56, 189, 248, 0.22)');
          beam.addColorStop(1, 'rgba(255, 224, 51, 0)');
          g.fillStyle = beam;
          g.beginPath();
          g.moveTo(bx - 12, winY);
          g.lineTo(bx + 12, winY);
          g.lineTo(bx + sway + 76, deskTop);
          g.lineTo(bx + sway - 76, deskTop);
          g.closePath();
          g.fill();
        }

        // Red velvet stage curtains flanking studio glass
        g.fillStyle = '#881337';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.fillRect(winX, winY, 26, winH);
        g.fillRect(winX + winW - 26, winY, 26, winH);

        // Luminous CH-88 LIVE marquee sign on back studio wall!
        g.fillStyle = '#18102B';
        g.strokeStyle = ctx.palette.yellow;
        g.lineWidth = 3;
        g.beginPath(); g.roundRect(w * 0.5 - 82, winY + 14, 164, 30, 8); g.fill(); g.stroke();
        ctx.scenes.drawCelText(g, '★ CH-88 LIVE ★', w * 0.5, winY + 30, 13, ctx.palette.yellow);

        // 1-Point Perspective Polished Studio Stage Floor inside the glass!
        const stageFloorY = winY + winH * 0.68;
        CINE.drawPerspectiveFloor(g, {
          x0: winX - 10,
          x1: winX + winW + 10,
          topY: stageFloorY,
          botY: deskTop + 8,
          topInset: 36,
          cols: 7,
          rows: 4,
          topColor: '#9A5B2C',
          botColor: '#5C3114',
          seamColor: 'rgba(18, 12, 26, 0.35)',
        });

        if (phase === 1) {
          // Director Mikan panicking behind studio glass on perspective stage!
          CINE.drawGroundedShadow(g, w * 0.5, deskTop - 16, 56, 14, 0.36);
          ctx.drawPuppet(g, 'calico', 'panic', w * 0.5, deskTop - 52, Math.min(130, w * 0.3), {
            armWave: t * 18,
            sticker: false,
          });
        } else {
          ctx.scenes.drawSpeedlines(g, w, h, 0.24, ctx.palette.yellow);
          // Full 4-Star Variety Cast cheering wildly on perspective stage!
          const castLineup = ['alpaca', 'cockatoo', 'calico', 'shiba'];
          const cSize = w < 440 ? 78 : 110;
          const stageSpan = w < 440 ? 0.68 : 0.74;
          castLineup.forEach((cid, i) => {
            const cx = w * (0.14 + (i / 3) * (stageSpan - 0.14));
            const jump = Math.abs(Math.sin(t * 11 + i)) * 22;
            const cy = deskTop - 56 - jump;
            CINE.drawGroundedShadow(g, cx, deskTop - 14, 28 - jump * 0.25, 8, 0.32);
            ctx.drawPuppet(g, cid, 'hyped', cx, cy, cSize, { armWave: t * 18, sticker: false });
          });
        }

        // Studio observation glass subtle diagonal reflection streak
        g.fillStyle = 'rgba(255, 255, 255, 0.08)';
        g.beginPath();
        g.moveTo(winX + 20, winY);
        g.lineTo(winX + 95, winY);
        g.lineTo(winX + 10, winY + winH * 0.7);
        g.lineTo(winX, winY + winH * 0.52);
        g.closePath();
        g.fill();
        g.restore();

        // Heavy beveled brushed-aluminum observation window frame!
        g.strokeStyle = '#475569';
        g.lineWidth = 8;
        g.beginPath(); g.roundRect(winX, winY, winW, winH, 12); g.stroke();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.stroke();

        // 3. Foreground Channel 88 Master Control Switcher Desk (anchored cleanly off bottom edge!)
        g.save();
        const deskGrad = g.createLinearGradient(0, deskTop, 0, h);
        deskGrad.addColorStop(0, '#334155');
        deskGrad.addColorStop(0.18, '#1E293B');
        deskGrad.addColorStop(1, '#0F172A');
        g.fillStyle = deskGrad;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(0, deskTop + 6);
        g.lineTo(w, deskTop + 6);
        g.lineTo(w, h + 10);
        g.lineTo(0, h + 10);
        g.closePath();
        g.fill();
        g.stroke();

        // Walnut side armrest trim strips on console
        g.fillStyle = '#5B3418';
        g.fillRect(0, deskTop + 6, 16, h - deskTop);
        g.fillRect(w - 16, deskTop + 6, 16, h - deskTop);

        if (phase === 1) {
          // Control-room live switcher bank: glowing status buttons, rotary knobs & analog VU meter!
          const vuW = Math.min(126, w * 0.34);
          const clearRatio = (gremlins.length - gremlinsLeft) / Math.max(1, gremlins.length);
          CINE.drawAnalogVUMeter(g, 24, deskTop + 26, vuW, 74, clearRatio, { locked: gremlinsLeft === 0 });

          // Illuminated switcher grid on middle-right of desk
          const gridX = 24 + vuW + 16;
          const cols = 4;
          const bW = Math.min(34, (w - gridX - 78) / cols - 6);
          const padCols = ['#EF4444', '#FACC15', '#38BDF8', '#2EE89E'];
          for (let r = 0; r < 2; r++) {
            for (let c = 0; c < cols; c++) {
              const bx = gridX + c * (bW + 6);
              const by = deskTop + 26 + r * 34;
              const blink = Math.sin(t * 7 + r * 3 + c * 1.7) > 0;
              g.fillStyle = blink ? padCols[(r + c) % 4] : '#334155';
              g.strokeStyle = ctx.palette.ink;
              g.lineWidth = 2.5;
              g.beginPath(); g.roundRect(bx, by, bW, 24, 5); g.fill(); g.stroke();
            }
          }
          // Master broadcast rotary knob on right edge of desk
          CINE.drawRotaryKnob(g, w - 46, deskTop + 60, 22, t * 1.8, {
            bodyColor: '#475569',
            capColor: '#E2E8F0',
            accentColor: ctx.palette.magenta,
          });

          // Lower Control-Room Console Bank: Brushed-Chrome Channel Fader Sliders & PGM/PVW Bus Rail!
          const lowerY = deskTop + 108;
          if (h - lowerY > 30) {
            // Recessed brushed aluminum fader tray
            g.fillStyle = '#0B1120';
            g.strokeStyle = '#475569';
            g.lineWidth = 2.5;
            g.beginPath(); g.roundRect(24, lowerY, w - 48, Math.min(54, h - lowerY - 12), 8); g.fill(); g.stroke();
            const trayH = Math.min(54, h - lowerY - 12);
            // 4 illuminated PGM / PVW broadcast bus lamps on left
            const busLabels = ['CAM1', 'CAM2', 'LIVE', 'SFX'];
            for (let b = 0; b < 4; b++) {
              const lx = 34 + b * 44;
              const ly = lowerY + trayH * 0.5 - 12;
              const isLive = b === 2;
              g.fillStyle = isLive ? '#EF4444' : b === 0 ? '#2EE89E' : '#334155';
              g.strokeStyle = ctx.palette.ink;
              g.lineWidth = 2;
              g.beginPath(); g.roundRect(lx, ly, 38, 24, 5); g.fill(); g.stroke();
              ctx.scenes.drawCelText(g, busLabels[b], lx + 19, ly + 13, 8.5, '#FFFDF7');
            }
            // Iconic T-Bar Broadcast Transition Handle on right side of tray!
            const tbx = w - 82;
            const slotW = 46;
            const slideU = 0.5 + Math.sin(t * 2.4) * 0.34;
            g.fillStyle = '#1E293B';
            g.fillRect(tbx - slotW / 2, lowerY + trayH * 0.5 - 4, slotW, 8);
            const handleX = tbx - slotW / 2 + slideU * slotW;
            g.fillStyle = '#E2E8F0';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3;
            g.beginPath(); g.roundRect(handleX - 7, lowerY + 6, 14, trayH - 12, 4); g.fill(); g.stroke();
          }
        } else {
          // Phase 2: Giant Backlit Illuminated LIVE BOOST Switcher Pad bolted into console!
          if (!won) {
            const fs = finaleSpring.v;
            const bw = Math.min(310, w - 48);
            const bh = Math.min(82, h - deskTop - 36);
            const bcx = w * 0.5;
            const bcy = deskTop + (h - deskTop) * 0.54;
            g.save();
            g.translate(bcx, bcy);
            g.scale(1 + (fs - 1) * 0.09, 1 - (fs - 1) * 0.07);
            g.fillStyle = '#090D16';
            g.beginPath(); g.roundRect(-bw / 2 + 5, -bh / 2 + 6, bw, bh, 16); g.fill();
            g.fillStyle = ctx.palette.yellow;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 5;
            g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, 16); g.fill(); g.stroke();
            g.fillStyle = 'rgba(255,255,255,0.44)';
            g.beginPath(); g.roundRect(-bw / 2 + 12, -bh / 2 + 7, bw - 24, 14, 6); g.fill();
            ctx.scenes.drawCelText(g, `📺 BOOST ${Math.round(ratings)}%!!`, 0, 3, w < 440 ? 19 : 22, ctx.palette.ink);
            g.restore();
          }
        }
        g.restore();

        // Warm stage footlights gleaming along lower studio glass sill!
        g.save();
        for (let f = 0; f < 7; f++) {
          const fx = winX + 34 + (f / 6) * (winW - 68);
          const fy = deskTop - 4;
          g.fillStyle = 'rgba(255, 224, 51, 0.34)';
          g.beginPath(); g.arc(fx, fy, 11, Math.PI, 0); g.fill();
          g.fillStyle = '#FEF08A';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2;
          g.beginPath(); g.arc(fx, fy, 5, Math.PI, 0); g.fill(); g.stroke();
        }
        g.restore();

        // 4. Phase 1: Sparking Broadcast Cables draped across console glass + TV Gremlins!
        if (phase === 1) {
          g.save();
          // Braided studio cable harnesses running cleanly into side aluminum bezels!
          g.strokeStyle = '#0F172A';
          g.lineWidth = 10;
          g.beginPath();
          g.moveTo(winX, winY + winH * 0.28);
          g.quadraticCurveTo(w * 0.5, winY + winH * 0.16, winX + winW, winY + winH * 0.28);
          g.moveTo(winX, winY + winH * 0.64);
          g.quadraticCurveTo(w * 0.5, winY + winH * 0.52, winX + winW, winY + winH * 0.64);
          g.stroke();
          g.strokeStyle = '#475569';
          g.lineWidth = 4;
          g.setLineDash([10, 8]);
          g.stroke();
          g.setLineDash([]);
          g.restore();

          const gSz = Math.min(90, w * 0.21);
          for (const gr of gremlins) {
            if (!gr.alive) continue;
            // Crackling jagged electric sparks + yellow/magenta ring around each chewing gremlin!
            g.save();
            const sparkCol = Math.sin(t * 28 + gr.phase) > 0 ? ctx.palette.yellow : ctx.palette.cyan;
            g.strokeStyle = sparkCol;
            g.lineWidth = 3.5;
            g.beginPath();
            g.arc(gr.x, gr.y, gSz * 0.48 + Math.sin(t * 14 + gr.phase) * 3, 0, Math.PI * 2);
            g.stroke();
            for (let sp = 0; sp < 4; sp++) {
              const sa = sp * Math.PI * 0.5 + t * 5 + gr.phase;
              const r0 = gSz * 0.48;
              const r1 = r0 + 13;
              g.beginPath();
              g.moveTo(gr.x + Math.cos(sa) * r0, gr.y + Math.sin(sa) * r0);
              g.lineTo(gr.x + Math.cos(sa + 0.14) * (r0 + 7), gr.y + Math.sin(sa + 0.14) * (r0 + 7));
              g.lineTo(gr.x + Math.cos(sa - 0.08) * r1, gr.y + Math.sin(sa - 0.08) * r1);
              g.stroke();
            }
            g.restore();
            ctx.drawProp(g, 'tvGremlin', gr.x, gr.y, gSz, gSz, Math.sin(t * 9 + gr.phase) * 0.16);
          }
        } else {
          // 5. Phase 2: Towering Illuminated Neon APPLAUSE-O-METER mounted on right bezel!
          const meterW = w < 440 ? 44 : 56;
          const meterX = w - meterW - 18;
          const meterTop = winY + 18;
          const meterBot = deskTop - 22;
          const meterH = Math.max(120, meterBot - meterTop);
          const fillRatio = Math.max(0, Math.min(1, (ratings - 500) / 500));

          g.save();
          g.fillStyle = ctx.palette.ink;
          g.beginPath(); g.roundRect(meterX + 4, meterTop + 4, meterW, meterH, 14); g.fill();
          g.fillStyle = '#120C24';
          g.strokeStyle = ctx.palette.yellow;
          g.lineWidth = 4;
          g.beginPath(); g.roundRect(meterX, meterTop, meterW, meterH, 14); g.fill(); g.stroke();

          const segCount = 10;
          const segGap = 4;
          const innerPad = 7;
          const segH = (meterH - innerPad * 2 - segGap * (segCount - 1)) / segCount;
          const litCount = Math.ceil(fillRatio * segCount);
          for (let s = 0; s < segCount; s++) {
            const sy = meterBot - innerPad - (s + 1) * segH - s * segGap;
            const isLit = s < litCount;
            const segCol = s >= 8 ? ctx.palette.magenta : s >= 5 ? ctx.palette.tangerine : s >= 2 ? ctx.palette.yellow : ctx.palette.cyan;
            g.fillStyle = isLit ? segCol : 'rgba(255,255,255,0.1)';
            g.beginPath(); g.roundRect(meterX + innerPad, sy, meterW - innerPad * 2, segH, 4); g.fill();
          }

          const bulbPulse = fillRatio > 0.85 ? 4 + Math.sin(t * 24) * 3 : 0;
          g.fillStyle = fillRatio >= 1 ? ctx.palette.mint : fillRatio > 0.75 ? ctx.palette.yellow : '#3D2C66';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath(); g.arc(meterX + meterW / 2, meterTop - 2, 16 + bulbPulse * 0.4, 0, Math.PI * 2); g.fill(); g.stroke();
          ctx.scenes.drawCelText(g, '★', meterX + meterW / 2, meterTop - 1, 16, ctx.palette.ink);
          g.restore();

          // Phase 2 Sabotage Gremlin zapping the Applause-O-Meter!
          if (saboteur && saboteur.alive && !won) {
            g.save();
            g.strokeStyle = Math.sin(t * 40) > 0 ? ctx.palette.magenta : ctx.palette.yellow;
            g.lineWidth = 5;
            g.setLineDash([8, 6]);
            g.beginPath();
            g.moveTo(saboteur.x, saboteur.y);
            g.lineTo(meterX, meterTop + meterH * 0.35);
            g.stroke();
            g.setLineDash([]);
            g.strokeStyle = ctx.palette.magenta;
            g.lineWidth = 4.5;
            g.beginPath();
            g.arc(saboteur.x, saboteur.y, 48 + Math.sin(t * 16) * 5, 0, Math.PI * 2);
            g.stroke();
            g.restore();
            ctx.drawProp(g, 'tvGremlin', saboteur.x, saboteur.y, 88, 88, Math.sin(t * 16) * 0.22);
          }
        }

        // 6. Top Control-Room ON-AIR Hardware Header Strip!
        g.save();
        g.fillStyle = '#0B0F1A';
        g.fillRect(0, 0, w, 54);
        g.strokeStyle = '#334155';
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, 54); g.lineTo(w, 54); g.stroke();

        // Glowing ON AIR tally box on left
        g.fillStyle = '#DC2626';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath(); g.roundRect(12, 12, 62, 30, 7); g.fill(); g.stroke();
        ctx.scenes.drawCelText(g, 'ON AIR', 43, 28, 11, '#FFFDF7');

        // Integrated Master Ratings Progress Meter
        const hpX = 84;
        const hpW = Math.max(140, w - 98);
        const pct = overallPct();
        g.fillStyle = '#1E1B38';
        g.strokeStyle = '#475569';
        g.lineWidth = 2.5;
        g.beginPath(); g.roundRect(hpX, 12, hpW, 30, 9); g.fill(); g.stroke();
        g.fillStyle = won ? ctx.palette.mint : phase === 2 ? ctx.palette.tangerine : ctx.palette.magenta;
        if (pct > 0) {
          g.beginPath(); g.roundRect(hpX + 3, 15, Math.max(8, (hpW - 6) * (pct / 100)), 24, 6); g.fill();
        }
        ctx.scenes.drawCelText(
          g,
          phase === 1 ? `GREMLINS ${gremlins.length - gremlinsLeft}/${gremlins.length}` : `RATINGS ${Math.round(ratings)}% / 1000%`,
          hpX + hpW * 0.5,
          28,
          13,
          ctx.palette.cream
        );
        g.restore();
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(ratings >= 1000, 0);
        }
      },
      destroy() {},
    };
  },
};
