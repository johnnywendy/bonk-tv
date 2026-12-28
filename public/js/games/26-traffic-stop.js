import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 26: CROSSWALK BOSS! ("STOP OR GO!") — Split-Decision Traffic Reflex
 * Perspective: Isometric / 3/4 Shibuya Crosswalk Diorama + Foreground POV Crossing-Guard Paddles.
 * Cute Rubber Duckies 🦆 = tap STOP 🛑! Screaming Ambulance 🚑 = tap GO 🟢!
 */
const scalingSpec = {
  id: 'traffic-stop',
  control: 'decision',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 3, 4, 4, 5, 5, 6, 6, 7, 7]),
      flipSides: l >= 9,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.22;
  },
};

export const trafficStop = {
  id: 'traffic-stop',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const goal = pCfg.goal;
    let cleared = 0;
    let done = false;
    let won = false;
    let current = null;
    let exiting = null;
    let itemX = 0;
    let buttonsFlipped = false;
    let tapDebounce = 0;
    let sinceSpawn = 0;
    let flowStreak = 0;
    let lastSignal = null; // 'stop' | 'go'
    let stopPunch = 0;
    let goPunch = 0;
    const olgaSpring = ctx.spring(1, 320, 12);

    function spawnNext() {
      sinceSpawn = 0;
      const isDuck = rng() > 0.5;
      const dir = pCfg.flipSides ? (rng() > 0.5 ? 1 : -1) : 1;
      buttonsFlipped = false;
      current = {
        type: isDuck ? 'duck' : 'ambulance',
        correct: isDuck ? 'stop' : 'go',
        label: isDuck
          ? (pCfg.flipSides && rng() > 0.5 ? 'DUCKY VIP PARADE!' : 'DUCKIES CROSSING!')
          : (pCfg.flipSides && rng() > 0.5 ? 'TURBO SIREN!!' : 'EMERGENCY SIREN!'),
        dir,
      };
      itemX = dir > 0 ? -90 : ctx.w + 90;
    }
    spawnNext();

    function decide(choice) {
      if (done || !current || tapDebounce > 0) return;
      tapDebounce = 0.06;
      lastSignal = choice;
      if (choice === 'stop') stopPunch = 1;
      else goPunch = 1;
      olgaSpring.impulse(8);
      if (choice === current.correct) {
        const snappy = sinceSpawn < 0.52;
        cleared++;
        flowStreak++;
        exiting = {
          type: current.type,
          choice,
          dir: current.dir,
          x: itemX,
          vx: choice === 'go' ? current.dir * Math.max(ctx.w * 2.5, 980) : -current.dir * 70,
          timer: 0.30,
          maxTimer: 0.30,
        };
        ctx.sound.combo(cleared * 2 + (snappy ? 2 : 0));
        ctx.juice.hitstop(0.035);
        ctx.juice.punch(choice === 'go' ? current.dir * 10 : 0, -8, 0.05, 8);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.56, {
          count: snappy ? 18 : 14,
          shape: 'star',
          colors: [choice === 'stop' ? ctx.palette.magenta : ctx.palette.mint, ctx.palette.yellow],
          speed: 260,
          size: 12,
        });
        ctx.juice.popWord(
          flowStreak >= 3 && snappy ? `FLOW ×${flowStreak}!! 🚦` : choice === 'stop' ? 'HALT! SAFE!! 🦆' : 'ZOOM!! 🚑',
          ctx.w * 0.5,
          ctx.h * 0.44,
          choice === 'stop' ? ctx.palette.yellow : ctx.palette.mint,
          28
        );
        ctx.progress((cleared / goal) * 100);
        if (cleared >= goal) {
          done = true;
          won = true;
          current = null;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.complete(true, flowStreak >= goal ? 160 : 145);
        } else {
          spawnNext();
        }
      } else {
        done = true;
        won = false;
        ctx.sound.bonk();
        ctx.juice.hitstop(0.06);
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.punch(12, 10, 0.1, 16);
        ctx.juice.popWord(current.type === 'duck' ? 'OH NO, DUCKIES!! 🦆' : 'BLOCKED SIREN!! 🚨', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 32);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ current, buttonsFlipped, tapDebounce, cleared, goal, done, won }),
      onPointerDown(x) {
        decide(x < ctx.w * 0.5 ? 'stop' : 'go');
      },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') decide('stop');
        else if (code === 'ArrowRight' || code === 'KeyD') decide('go');
      },
      update(dt, _t, w) {
        sinceSpawn += dt;
        olgaSpring.step(dt);
        if (stopPunch > 0) stopPunch = Math.max(0, stopPunch - dt * 5.2);
        if (goPunch > 0) goPunch = Math.max(0, goPunch - dt * 5.2);
        if (tapDebounce > 0) tapDebounce = Math.max(0, tapDebounce - dt);
        if (exiting) {
          exiting.x += exiting.vx * dt;
          if (exiting.choice === 'stop') exiting.vx *= Math.max(0, 1 - dt * 6);
          exiting.timer -= dt;
          if (exiting.timer <= 0) exiting = null;
        }
        if (done) return;
        itemX += (w * 0.5 - itemX) * Math.min(1, dt * 13);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;

        // 1. TWILIGHT SHIBUYA SKY & NEON SCRAMBLE SKYLINE
        g.save();
        const sky = g.createLinearGradient(0, 0, 0, h * 0.44);
        sky.addColorStop(0, '#130D2E');
        sky.addColorStop(0.55, '#2E1A5C');
        sky.addColorStop(1, '#5D2468');
        g.fillStyle = sky;
        g.fillRect(0, 0, w, h);

        // Soft glowing moon & twilight clouds
        g.fillStyle = 'rgba(255, 240, 180, 0.22)';
        g.beginPath();
        g.arc(w * 0.16, h * 0.12, 34, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#FFF7D6';
        g.beginPath();
        g.arc(w * 0.16, h * 0.12, 18, 0, Math.PI * 2);
        g.fill();

        // Stepped Tokyo department-store skyline silhouettes
        const bldgs = [
          { x: -10, bw: w * 0.24, bh: h * 0.29, col: '#1D1438', neon: '#FF2E88', txt: 'TV88' },
          { x: w * 0.20, bw: w * 0.22, bh: h * 0.23, col: '#241845', neon: '#1DE9E9', txt: 'BONK' },
          { x: w * 0.40, bw: w * 0.25, bh: h * 0.27, col: '#1A1232', neon: '#FFE033', txt: 'SHIBUYA' },
          { x: w * 0.63, bw: w * 0.22, bh: h * 0.25, col: '#26194A', neon: '#2EE89E', txt: 'RAMEN' },
          { x: w * 0.82, bw: w * 0.24, bh: h * 0.31, col: '#1A1130', neon: null, txt: null },
        ];
        const horizonY = h * 0.36;
        for (let i = 0; i < bldgs.length; i++) {
          const b = bldgs[i];
          const by = horizonY - b.bh;
          g.fillStyle = b.col;
          g.strokeStyle = INK;
          g.lineWidth = 3;
          g.fillRect(b.x, by, b.bw, b.bh + 18);
          g.strokeRect(b.x, by, b.bw, b.bh + 18);
          // Warm lit office window grid
          g.fillStyle = 'rgba(255, 232, 150, 0.36)';
          const colsW = 3;
          for (let wy = by + 16; wy < horizonY - 12; wy += 16) {
            for (let wc = 0; wc < colsW; wc++) {
              if ((wc + Math.floor(wy) + i) % 3 === 0) continue;
              g.fillRect(b.x + 8 + wc * ((b.bw - 20) / colsW), wy, 8, 8);
            }
          }
          // Glowing Shibuya neon sign (skip behind right traffic light housing)
          if (b.txt) {
            const sx = b.x + b.bw * 0.5;
            const sy = by + 10;
            g.fillStyle = '#120C22';
            g.strokeStyle = b.neon;
            g.lineWidth = 2.5;
            g.beginPath();
            g.roundRect(sx - 24, sy, 48, 18, 4);
            g.fill();
            g.stroke();
            g.fillStyle = b.neon;
            g.font = '900 9px "Fredoka", sans-serif';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(b.txt, sx, sy + 9.5);
          }
        }
        g.restore();

        // 2. OVERHEAD STEEL SHIBUYA TRAFFIC GANTRY (DIEGETIC CALL COUNTER + LIVE SIGNAL LAMPS!)
        const gantryY = 26;
        g.save();
        g.fillStyle = '#334155';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.fillRect(0, gantryY - 6, w, 12);
        g.strokeRect(-2, gantryY - 6, w + 4, 12);
        g.strokeStyle = '#64748B';
        g.lineWidth = 2;
        for (let tx = 8; tx < w; tx += 22) {
          g.beginPath();
          g.moveTo(tx, gantryY - 5);
          g.lineTo(tx + 12, gantryY + 5);
          g.stroke();
        }
        // Central Shibuya LED Signboard housing call pips
        const boardW = Math.min(220, w * 0.58);
        const boardH = 38;
        const boardX = (w - boardW) * 0.5;
        const boardY = 8;
        g.fillStyle = '#111827';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(boardX, boardY, boardW, boardH, 10);
        g.fill();
        g.stroke();
        g.strokeStyle = won ? ctx.palette.mint : done ? ctx.palette.magenta : '#38BDF8';
        g.lineWidth = 2;
        g.beginPath();
        g.roundRect(boardX + 4, boardY + 4, boardW - 8, boardH - 8, 6);
        g.stroke();
        const pipGap = Math.min(28, (boardW - 44) / Math.max(1, goal));
        const pipStart = w * 0.5 - ((goal - 1) * pipGap) * 0.5;
        for (let i = 0; i < goal; i++) {
          const px = pipStart + i * pipGap;
          const py = boardY + boardH * 0.5;
          const lit = i < cleared;
          const activeNext = i === cleared && !done;
          g.fillStyle = lit ? ctx.palette.mint : activeNext ? '#FDE047' : done && !won ? '#7F1D1D' : '#1F2937';
          g.strokeStyle = lit || activeNext ? '#FFFFFF' : '#475569';
          g.lineWidth = 2.2;
          g.beginPath();
          g.arc(px, py, activeNext ? 7.5 : 6.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          if (lit || activeNext) {
            g.fillStyle = '#FFFFFF';
            g.beginPath();
            g.arc(px - 2, py - 2, 2, 0, Math.PI * 2);
            g.fill();
          }
        }

        // Hanging Dual Tokyo Traffic Light Hood (upper-right on gantry)
        const sigX = w - 34;
        const sigY = 58;
        g.fillStyle = '#1E293B';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(sigX - 18, sigY - 34, 36, 68, 10);
        g.fill();
        g.stroke();
        const redLit = lastSignal === 'stop' || (done && !won) || (lastSignal === null && Math.sin(t * 7) > 0);
        const greenLit = lastSignal === 'go' || won || (lastSignal === null && Math.sin(t * 7) <= 0);
        // Red lamp
        g.fillStyle = redLit ? '#FF2E54' : '#431522';
        g.beginPath();
        g.arc(sigX, sigY - 14, 11, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        if (redLit) {
          g.fillStyle = 'rgba(255, 46, 84, 0.38)';
          g.beginPath();
          g.arc(sigX, sigY - 14, 19, 0, Math.PI * 2);
          g.fill();
        }
        // Green lamp
        g.fillStyle = greenLit ? '#2EE89E' : '#12382D';
        g.beginPath();
        g.arc(sigX, sigY + 14, 11, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        if (greenLit) {
          g.fillStyle = 'rgba(46, 232, 158, 0.38)';
          g.beginPath();
          g.arc(sigX, sigY + 14, 19, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();

        // 3. 3/4 ISOMETRIC SHIBUYA SIDEWALK + ASPHALT INTERSECTION + ZEBRA CROSSWALK!
        const walkTop = h * 0.36;
        const curbY = h * 0.46;
        const roadBot = h + 10;

        // Far raised Shibuya pedestrian sidewalk island
        g.save();
        const swGrad = g.createLinearGradient(0, walkTop, 0, curbY);
        swGrad.addColorStop(0, '#64748B');
        swGrad.addColorStop(1, '#94A3B8');
        g.fillStyle = swGrad;
        g.fillRect(0, walkTop, w, curbY - walkTop);
        g.strokeStyle = 'rgba(18, 16, 26, 0.25)';
        g.lineWidth = 2;
        for (let sx = 0; sx < w; sx += 36) {
          g.beginPath();
          g.moveTo(sx + 10, walkTop);
          g.lineTo(sx - 6, curbY);
          g.stroke();
        }
        g.fillStyle = '#FACC15';
        g.fillRect(0, curbY - 9, w, 7);
        g.fillStyle = '#475569';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.fillRect(-2, curbY - 2, w + 4, 9);
        g.strokeRect(-2, curbY - 2, w + 4, 9);
        g.restore();

        // Full-width asphalt road fill + 1-pt perspective road surface
        g.fillStyle = '#1E2436';
        g.fillRect(0, curbY + 6, w, h - curbY);
        CINE.drawPerspectiveFloor(g, {
          x0: -70,
          x1: w + 70,
          topY: curbY + 6,
          botY: roadBot,
          topInset: 44,
          cols: 6,
          rows: 5,
          topColor: '#283046',
          botColor: '#161B2B',
          seamColor: 'rgba(148, 163, 184, 0.12)',
        });

        // Glossy neon reflection bands + zebra crosswalk stripes
        g.save();
        const reflCols = ['rgba(255,46,136,0.16)', 'rgba(29,233,233,0.14)', 'rgba(255,224,51,0.12)'];
        for (let r = 0; r < 3; r++) {
          g.fillStyle = reflCols[r];
          g.beginPath();
          g.ellipse(w * (0.2 + r * 0.3), h * (0.58 + (r % 2) * 0.08), 55, 11, -0.06, 0, Math.PI * 2);
          g.fill();
        }
        const stripeCount = 6;
        const cwTop = curbY + 18;
        const cwBot = h * 0.77;
        for (let i = 0; i < stripeCount; i++) {
          const f0 = i / stripeCount;
          const f1 = (i + 0.56) / stripeCount;
          const y0 = cwTop + (cwBot - cwTop) * f0;
          const y1 = cwTop + (cwBot - cwTop) * f1;
          const lx0 = w * (0.28 - f0 * 0.14);
          const rx0 = w * (0.72 + f0 * 0.14);
          const lx1 = w * (0.28 - f1 * 0.14);
          const rx1 = w * (0.72 + f1 * 0.14);
          g.fillStyle = 'rgba(248, 250, 252, 0.88)';
          g.strokeStyle = 'rgba(18, 16, 26, 0.35)';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(lx0, y0);
          g.lineTo(rx0, y0);
          g.lineTo(rx1, y1);
          g.lineTo(lx1, y1);
          g.closePath();
          g.fill();
          g.stroke();
        }
        g.fillStyle = 'rgba(255, 246, 229, 0.72)';
        g.beginPath();
        g.moveTo(w * 0.18, cwTop + 8);
        g.lineTo(w * 0.21, cwTop + 8);
        g.lineTo(w * 0.07, cwBot);
        g.lineTo(w * 0.02, cwBot);
        g.closePath();
        g.fill();
        g.beginPath();
        g.moveTo(w * 0.79, cwTop + 8);
        g.lineTo(w * 0.82, cwTop + 8);
        g.lineTo(w * 0.98, cwBot);
        g.lineTo(w * 0.93, cwBot);
        g.closePath();
        g.fill();
        g.restore();

        // 4. GRANDMA OLGA GROUNDED ON SHIBUYA SIDEWALK BEHIND STEEL PEDESTRIAN GUARDRAIL!
        const olgaX = w < 440 ? 68 : w * 0.17;
        const olgaY = curbY - 26;
        CINE.drawGroundedShadow(g, olgaX, curbY - 12, 30, 7, 0.32);
        const os = olgaSpring.v;
        ctx.drawPuppet(g, 'bear', won ? 'hyped' : done ? 'shocked' : 'smug', olgaX, olgaY, Math.min(96, w * 0.22), {
          sx: 1 + (os - 1) * 0.12,
          sy: 1 - (os - 1) * 0.1,
          armWave: t * 14,
          sticker: false,
          speech: won ? 'ORDER!!' : lastSignal === 'stop' ? 'HALT!!' : lastSignal === 'go' ? 'GO!!' : undefined,
          speechSide: 'right',
        });
        // Iconic Tokyo white-steel pedestrian curb rail neatly grounding Olga's waist!
        g.save();
        const railX0 = 8;
        const railX1 = olgaX + 46;
        const railY = curbY - 12;
        g.fillStyle = '#E2E8F0';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(railX0, railY - 4, railX1 - railX0, 7, 3);
        g.fill();
        g.stroke();
        for (const px of [railX0 + 8, (railX0 + railX1) * 0.5, railX1 - 8]) {
          g.fillStyle = '#CBD5E1';
          g.fillRect(px - 3, railY + 2, 6, 12);
          g.strokeRect(px - 3, railY + 2, 6, 12);
        }
        g.restore();

        // 5. TRAFFIC LANE ENTITIES (GROUNDED SHADOWS + VOLUMETRIC SIREN LIGHTS!)
        const laneY = h * 0.62;

        if (exiting) {
          const alpha = Math.max(0, Math.min(1, exiting.timer / exiting.maxTimer));
          g.save();
          g.globalAlpha = alpha;
          if (exiting.type === 'ambulance') {
            g.strokeStyle = ctx.palette.mint;
            g.lineWidth = 5;
            g.lineCap = 'round';
            for (let k = -1; k <= 1; k++) {
              g.beginPath();
              g.moveTo(exiting.x - exiting.dir * 75, laneY + k * 20);
              g.lineTo(exiting.x - exiting.dir * 165, laneY + k * 20);
              g.stroke();
            }
            CINE.drawGroundedShadow(g, exiting.x, laneY + 42, 74, 14, 0.35 * alpha);
            g.translate(exiting.x, laneY);
            if (exiting.dir < 0) g.scale(-1, 1);
            ctx.drawProp(g, 'ambulance', 0, 0, 198, 134, -0.07);
          } else {
            g.fillStyle = 'rgba(255, 246, 229, 0.9)';
            g.beginPath();
            g.arc(exiting.x + exiting.dir * 46, laneY + 26, 15 * alpha + 6, 0, Math.PI * 2);
            g.arc(exiting.x + exiting.dir * 64, laneY + 20, 10 * alpha + 4, 0, Math.PI * 2);
            g.fill();
            CINE.drawGroundedShadow(g, exiting.x - 32, laneY + 32, 34, 9, 0.3 * alpha);
            CINE.drawGroundedShadow(g, exiting.x + 38, laneY + 36, 28, 8, 0.3 * alpha);
            ctx.drawProp(g, 'duck', exiting.x - 32, laneY - 6, 88, 80, -exiting.dir * 0.18);
            ctx.drawProp(g, 'duck', exiting.x + 38, laneY + 4, 72, 66, -exiting.dir * 0.16);
          }
          g.restore();
        }

        if (current) {
          g.save();
          if (current.type === 'duck') {
            const hop1 = Math.abs(Math.sin(t * 10)) * -10;
            const hop2 = Math.abs(Math.sin(t * 10 + 1.1)) * -10;
            g.fillStyle = 'rgba(255, 224, 51, 0.22)';
            g.beginPath();
            g.ellipse(itemX, laneY + 32, 92, 22, 0, 0, Math.PI * 2);
            g.fill();
            CINE.drawGroundedShadow(g, itemX - 38, laneY + 34, 34, 9, 0.42);
            CINE.drawGroundedShadow(g, itemX + 42, laneY + 38, 28, 8, 0.42);
            ctx.drawProp(g, 'duck', itemX - 38, laneY + hop1, 92, 84, Math.sin(t * 10) * 0.08);
            ctx.drawProp(g, 'duck', itemX + 42, laneY + 8 + hop2, 74, 68, Math.sin(t * 10 + 1) * 0.08);
          } else {
            const sirenFlash = Math.sin(t * 28) > 0;
            const sirenCol = sirenFlash ? 'rgba(255, 46, 84, 0.38)' : 'rgba(29, 233, 233, 0.36)';
            g.fillStyle = sirenCol;
            g.beginPath();
            g.arc(itemX, laneY - 40, 62, 0, Math.PI * 2);
            g.fill();
            const hlGrad = g.createLinearGradient(itemX + current.dir * 65, laneY, itemX + current.dir * 190, laneY);
            hlGrad.addColorStop(0, 'rgba(255, 250, 200, 0.48)');
            hlGrad.addColorStop(1, 'rgba(255, 250, 200, 0)');
            g.fillStyle = hlGrad;
            g.beginPath();
            g.moveTo(itemX + current.dir * 72, laneY + 4);
            g.lineTo(itemX + current.dir * 190, laneY - 30);
            g.lineTo(itemX + current.dir * 190, laneY + 46);
            g.closePath();
            g.fill();

            CINE.drawGroundedShadow(g, itemX, laneY + 44, 82, 16, 0.48);
            g.translate(itemX, laneY + Math.sin(t * 36) * 2.5);
            if (current.dir < 0) g.scale(-1, 1);
            ctx.drawProp(g, 'ambulance', 0, 0, 194, 134, 0);
          }
          g.restore();
        }

        // 6. FOREGROUND POV CROSSING-GUARD HANDS HOLDING PHYSICAL STOP PADDLE (LEFT) & GO PADDLE (RIGHT)!
        const leftCx = w * 0.25;
        const leftY = h - 82 - stopPunch * 20;
        const leftRot = -0.08 + stopPunch * 0.14;
        g.save();
        g.translate(leftCx, leftY);
        g.rotate(leftRot);
        g.fillStyle = '#B46930';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.fillRect(-9, 34, 18, 120);
        g.strokeRect(-9, 34, 18, 120);
        const octR = Math.min(54, w * 0.14);
        const traceOct = (r, ox = 0, oy = 0) => {
          g.beginPath();
          for (let k = 0; k < 8; k++) {
            const a = (k * Math.PI) / 4 + Math.PI / 8;
            const px = ox + Math.cos(a) * r;
            const py = oy + Math.sin(a) * r;
            if (k === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
          }
          g.closePath();
        };
        traceOct(octR, 4, 5);
        g.fillStyle = 'rgba(12, 8, 22, 0.55)';
        g.fill();
        traceOct(octR);
        g.fillStyle = '#EF233C';
        g.strokeStyle = INK;
        g.lineWidth = 4.5;
        g.fill();
        g.stroke();
        traceOct(octR - 6);
        g.strokeStyle = '#FFFFFF';
        g.lineWidth = 3;
        g.stroke();
        ctx.scenes.drawCelText(g, 'STOP', 0, -14, 21, '#FFFFFF', 'center');
        ctx.drawProp(g, 'duck', 0, 18, 34, 30, 0);
        g.restore();

        CINE.drawPOVGlove(g, leftCx - 4, h - 18 - stopPunch * 18, {
          scale: 0.72,
          rot: 0.12,
          pose: 'grab',
          gloveColor: '#FFFFFF',
          cuffColor: '#FACC15',
          sleeveColor: '#1E3A8A',
        });

        const rightCx = w * 0.75;
        const rightY = h - 82 - goPunch * 20;
        const rightRot = 0.08 - goPunch * 0.14;
        g.save();
        g.translate(rightCx, rightY);
        g.rotate(rightRot);
        g.fillStyle = '#334155';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.fillRect(-9, 34, 18, 120);
        g.strokeRect(-9, 34, 18, 120);
        const goR = Math.min(52, w * 0.135);
        g.fillStyle = 'rgba(12, 8, 22, 0.55)';
        g.beginPath();
        g.arc(4, 5, goR, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#10B981';
        g.strokeStyle = INK;
        g.lineWidth = 4.5;
        g.beginPath();
        g.arc(0, 0, goR, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = '#D1FAE5';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 0, goR - 6, 0, Math.PI * 2);
        g.stroke();
        ctx.scenes.drawCelText(g, 'GO!', 0, -15, 22, '#FFFFFF', 'center');
        ctx.drawProp(g, 'ambulance', 0, 18, 44, 30, 0);
        g.restore();

        CINE.drawPOVGlove(g, rightCx + 4, h - 18 - goPunch * 18, {
          scale: 0.72,
          rot: -0.12,
          pose: 'grab',
          gloveColor: '#FFFFFF',
          cuffColor: '#FACC15',
          sleeveColor: '#1E3A8A',
        });

        // Subtle danger flash vignette on fail
        if (done && !won) {
          CINE.drawDangerVignette(g, w, h, 0.65, '255, 46, 84');
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(cleared >= goal, 0);
        }
      },
      destroy() {},
    };
  },
};
