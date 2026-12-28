import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * BOSS 01 (STAGE 17): MEGA OCTO-WASH! ("BOSS: UNPLUG!")
 * Perspective: Diegetic Hardware — Wet Channel 88 Broadcast Camera Viewfinder
 * peering into a 3/4 Perspective Kaiju Laundromat!
 *   Phase 1: Scrub giant foam suds off the broadcast camera glass lens!
 *   Phase 2: Tap / yank lunging suction-cupped kaiju tentacles!
 *   Phase 3: Mash-smash the bolted industrial EMERGENCY BREAKER deck!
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
      golden: i === Math.floor(pCfg.sudsCount / 2),
      inkBlob: pCfg.twist >= 1 && i === pCfg.sudsCount - 2,
    }));
    let sudsLeft = suds.length;

    const tentacles = Array.from({ length: pCfg.tentCount }, (_, i) => ({
      id: i,
      ang: -2.6 + (i / Math.max(1, pCfg.tentCount - 1)) * 5.2,
      freed: false,
      golden: i === Math.floor(pCfg.tentCount / 2),
      tx: ctx.w * 0.5 + Math.cos(-2.6 + (i / Math.max(1, pCfg.tentCount - 1)) * 5.2) * 140,
      ty: ctx.h * 0.52 + Math.sin(-2.6 + (i / Math.max(1, pCfg.tentCount - 1)) * 5.2) * 140,
    }));
    let tentLeft = tentacles.length;

    let smashes = 0;
    const smashGoal = pCfg.smashGoal;
    let critPhase = 0;
    let inkFlash = 0;
    const flyingSocks = [];
    const wipeTrail = [];
    const bossSpring = ctx.spring(1, 320, 11);
    const btnSpring = ctx.spring(1, 360, 10);

    function overallPct() {
      const p1 = ((suds.length - sudsLeft) / suds.length) * 33;
      const p2 = ((tentacles.length - tentLeft) / tentacles.length) * 33;
      const p3 = (smashes / smashGoal) * 34;
      return Math.min(100, Math.round(p1 + p2 + p3));
    }

    function spawnFlyingSock(x, y) {
      const cols = [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan, ctx.palette.mint];
      const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const spd = 220 + Math.random() * 210;
      flyingSocks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 14,
        color: cols[flyingSocks.length % cols.length],
      });
    }

    function scrubAt(x, y) {
      if (phase !== 1 || done) return;
      wipeTrail.push({ x, y, life: 0.35 });
      if (wipeTrail.length > 14) wipeTrail.shift();
      for (const s of suds) {
        if (s.popped) continue;
        const sx = s.nx * ctx.w;
        const sy = s.ny * ctx.h;
        if (Math.hypot(x - sx, y - sy) < s.r + 28) {
          s.popped = true;
          sudsLeft--;
          if (s.golden) {
            ctx.sound.combo(5);
            ctx.juice.burst(sx, sy, { count: 16, shape: 'star', colors: [ctx.palette.yellow, '#FFFFFF', ctx.palette.cyan], speed: 290, size: 13 });
            ctx.juice.popWord('MEGA FOAM!! ✨', sx, sy - 14, ctx.palette.yellow, 26);
            const nearby = suds.find((o) => !o.popped);
            if (nearby) {
              nearby.popped = true;
              sudsLeft--;
              ctx.juice.burst(nearby.nx * ctx.w, nearby.ny * ctx.h, { count: 10, shape: 'bubble', colors: [ctx.palette.yellow, '#FFFFFF'], speed: 230, size: 10 });
            }
          } else if (s.inkBlob) {
            inkFlash = 0.35;
            ctx.sound.bonk();
            ctx.juice.burst(sx, sy, { count: 14, shape: 'bubble', colors: ['#2A1645', ctx.palette.magenta], speed: 240, size: 12 });
            ctx.juice.popWord('INK SPLAT!! 🐙', sx, sy - 10, ctx.palette.magenta, 24);
          } else {
            ctx.sound.pop(1.0 + (suds.length - sudsLeft) * 0.08);
            ctx.juice.burst(sx, sy, { count: 8, shape: 'bubble', colors: [ctx.palette.cyan, '#FFFFFF'], speed: 220, size: 11 });
            ctx.juice.popWord('POP!', sx, sy - 10, ctx.palette.cyan, 22);
          }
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
          bossSpring.impulse(ten.golden ? 12 : 8);
          ctx.sound.yank();
          ctx.juice.hitstop(ten.golden ? 0.065 : 0.05);
          ctx.juice.punch(Math.cos(ten.ang) * 14, Math.sin(ten.ang) * 14, 0.07, 12);
          ctx.juice.burst(ten.tx, ten.ty, { count: ten.golden ? 22 : 16, shape: 'star', colors: [ctx.palette.magenta, ctx.palette.yellow, ctx.palette.cyan], speed: 300, size: 12 });
          spawnFlyingSock(ten.tx, ten.ty);
          if (ten.golden) {
            const extra = tentacles.find((o) => !o.freed);
            if (extra) {
              extra.freed = true;
              tentLeft--;
              ctx.juice.burst(extra.tx, extra.ty, { count: 14, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.cyan], speed: 260, size: 11 });
            }
            ctx.juice.popWord('DOUBLE YOINK!! ⚡', ten.tx, ten.ty - 14, ctx.palette.yellow, 30);
          } else {
            ctx.juice.popWord('YOINK!!', ten.tx, ten.ty - 14, ctx.palette.yellow, 30);
          }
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
      const isCrit = Math.sin(critPhase) > 0.72;
      const gain = isCrit ? 2 : 1;
      smashes = Math.min(smashGoal, smashes + gain);
      bossSpring.impulse(isCrit ? 14 : 10);
      btnSpring.impulse(isCrit ? 18 : 14);
      ctx.sound.slap();
      if (isCrit) ctx.sound.combo(6);
      ctx.juice.hitstop(isCrit ? 0.06 : 0.04);
      ctx.juice.punch(0, isCrit ? 18 : 14, 0.09, isCrit ? 16 : 12);
      ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.76, { count: isCrit ? 20 : 14, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan], speed: 340, size: 13 });
      spawnFlyingSock(ctx.w * 0.5, ctx.h * 0.5);
      ctx.juice.popWord(
        smashes >= smashGoal ? 'KO!! 💥' : isCrit ? 'CRIT ×2!! ⚡' : `SMASH ${smashes}/${smashGoal}!`,
        ctx.w * 0.5 + (Math.random() - 0.5) * 90,
        ctx.h * 0.56,
        isCrit ? ctx.palette.mint : ctx.palette.yellow,
        isCrit ? 34 : 28
      );
      ctx.progress(overallPct());

      if (smashes >= smashGoal) {
        done = true;
        won = true;
        for (let k = 0; k < 6; k++) spawnFlyingSock(ctx.w * 0.5, ctx.h * 0.48);
        ctx.sound.airhorn();
        ctx.juice.mangaFlash(4, ctx.palette.mint);
        ctx.juice.popWord('WASHED OUT!! 🧦', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.mint, 40);
        ctx.complete(true, 220);
      }
    }

    function drawFoamCluster(g, sx, sy, r, mode, t) {
      const lobes = [
        [0, 0, r * 0.86],
        [-r * 0.48, -r * 0.16, r * 0.56],
        [r * 0.46, -r * 0.22, r * 0.54],
        [-r * 0.28, r * 0.42, r * 0.52],
        [r * 0.36, r * 0.36, r * 0.5],
      ];
      const wobble = Math.sin(t * 4.5 + sx * 0.03) * 1.6;
      const strokeCol = mode === 'gold' ? ctx.palette.ink : mode === 'ink' ? '#FF2E88' : '#0EA5E9';
      const fillCol = mode === 'gold' ? '#FFE45E' : mode === 'ink' ? '#2A1645' : '#EBFBFF';
      const innerHi = mode === 'gold' ? '#FFF8CC' : mode === 'ink' ? 'rgba(255,46,136,0.45)' : '#FFFFFF';

      g.save();
      g.translate(sx, sy + wobble);
      // Contact wetness halo on camera lens glass
      g.fillStyle = mode === 'ink' ? 'rgba(42, 22, 69, 0.28)' : 'rgba(14, 165, 233, 0.2)';
      g.beginPath();
      g.arc(4, 6, r * 1.05, 0, Math.PI * 2);
      g.fill();

      // Pass 1: Outer bold contour pass (prevents internal overlapping circle seams!)
      g.fillStyle = strokeCol;
      for (const [lx, ly, lr] of lobes) {
        g.beginPath();
        g.arc(lx, ly, lr + 4.5, 0, Math.PI * 2);
        g.fill();
      }
      // Pass 2: Seamless interior foam fill
      g.fillStyle = fillCol;
      for (const [lx, ly, lr] of lobes) {
        g.beginPath();
        g.arc(lx, ly, lr, 0, Math.PI * 2);
        g.fill();
      }
      // Specular iridescent bubble highlights
      g.fillStyle = innerHi;
      g.beginPath();
      g.ellipse(-r * 0.32, -r * 0.34, r * 0.24, r * 0.14, -0.5, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(r * 0.26, -r * 0.28, r * 0.1, 0, Math.PI * 2);
      g.fill();

      if (mode === 'gold') {
        ctx.scenes.drawCelText(g, '×2✨', 0, 4, 17, ctx.palette.ink);
      } else if (mode === 'ink') {
        ctx.scenes.drawCelText(g, 'INK!', 0, 4, 13, ctx.palette.yellow);
      }
      g.restore();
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
        critPhase += dt * 6.2;
        if (inkFlash > 0) inkFlash = Math.max(0, inkFlash - dt);
        for (let i = wipeTrail.length - 1; i >= 0; i--) {
          wipeTrail[i].life -= dt;
          if (wipeTrail[i].life <= 0) wipeTrail.splice(i, 1);
        }
        for (const sk of flyingSocks) {
          sk.vy += 680 * dt;
          sk.x += sk.vx * dt;
          sk.y += sk.vy * dt;
          sk.rot += sk.vrot * dt;
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const floorTopY = h * 0.65;
        // 1. Deep 3/4 Laundromat Back Wall (retro seafoam-teal glazed tiles + exhaust ducts!)
        const wallGrad = g.createLinearGradient(0, 0, 0, floorTopY);
        wallGrad.addColorStop(0, '#0F273B');
        wallGrad.addColorStop(0.35, '#1D4D66');
        wallGrad.addColorStop(1, '#2B6E82');
        g.fillStyle = wallGrad;
        g.fillRect(0, 0, w, floorTopY + 6);

        // Glazed tile grid across back wall
        g.strokeStyle = 'rgba(186, 230, 253, 0.14)';
        g.lineWidth = 2;
        const tileS = 34;
        for (let ty = 64; ty < floorTopY; ty += tileS) {
          g.beginPath(); g.moveTo(0, ty); g.lineTo(w, ty); g.stroke();
        }
        for (let tx = 0; tx < w; tx += tileS) {
          g.beginPath(); g.moveTo(tx, 64); g.lineTo(tx, floorTopY); g.stroke();
        }

        // Overhead galvanized ventilation duct & glowing fluorescent light tubes (fills upper portrait third!)
        g.save();
        g.fillStyle = '#334155';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.fillRect(0, 52, w, 28);
        g.strokeRect(-4, 52, w + 8, 28);
        for (let rx = 28; rx < w; rx += 56) {
          g.fillStyle = '#64748B';
          g.beginPath(); g.arc(rx, 66, 3.5, 0, Math.PI * 2); g.fill();
        }
        // Hanging fluorescent fixture casting warm-cyan studio downlight
        const lampW = Math.min(240, w * 0.64);
        const lampX = (w - lampW) * 0.5;
        const cone = g.createLinearGradient(0, 92, 0, floorTopY + 40);
        cone.addColorStop(0, phase === 3 ? 'rgba(255, 224, 51, 0.24)' : 'rgba(125, 249, 255, 0.2)');
        cone.addColorStop(1, 'rgba(125, 249, 255, 0)');
        g.fillStyle = cone;
        g.beginPath();
        g.moveTo(lampX, 94);
        g.lineTo(lampX + lampW, 94);
        g.lineTo(w + 20, floorTopY + 40);
        g.lineTo(-20, floorTopY + 40);
        g.closePath();
        g.fill();

        g.fillStyle = '#E0F2FE';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath(); g.roundRect(lampX, 82, lampW, 14, 6); g.fill(); g.stroke();

        // Recessed background row of smaller studio dryers on left & right walls for scale!
        for (const side of [-1, 1]) {
          const dx = side < 0 ? w * 0.08 : w * 0.92;
          const dw = Math.min(82, w * 0.2);
          const dh = Math.min(118, h * 0.18);
          const dy = floorTopY - dh + 6;
          g.fillStyle = '#CBD5E1';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath(); g.roundRect(dx - dw / 2, dy, dw, dh, 8); g.fill(); g.stroke();
          g.fillStyle = '#0F172A';
          g.beginPath(); g.arc(dx, dy + dh * 0.56, dw * 0.28, 0, Math.PI * 2); g.fill(); g.stroke();
          // Detergent box perched on top of dryer
          g.fillStyle = side < 0 ? '#FF6B35' : '#FFE033';
          g.beginPath(); g.roundRect(dx - 16, dy - 26, 32, 26, 4); g.fill(); g.stroke();
        }
        g.restore();

        // Glazed tile baseboard strip along wall-floor seam
        g.fillStyle = '#0F172A';
        g.fillRect(0, floorTopY - 8, w, 14);
        g.fillStyle = '#38BDF8';
        g.fillRect(0, floorTopY - 8, w, 3);

        // 2. 1-Point Perspective Checkered Laundromat Tile Floor (bled seamlessly edge-to-edge!)
        CINE.drawPerspectiveFloor(g, {
          x0: -76,
          x1: w + 76,
          topY: floorTopY,
          botY: h,
          topInset: 58,
          cols: 10,
          rows: 6,
          topColor: '#DCECE9',
          botColor: '#9FB8BC',
          seamColor: 'rgba(15, 23, 42, 0.26)',
          checkerColors: ['#E2F1EE', '#648592'],
        });

        // Glossy floor water puddles around washer base
        g.save();
        g.fillStyle = 'rgba(56, 189, 248, 0.36)';
        g.strokeStyle = 'rgba(186, 230, 253, 0.55)';
        g.lineWidth = 2;
        g.beginPath(); g.ellipse(w * 0.24, floorTopY + 52, 46, 11, -0.06, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.ellipse(w * 0.78, floorTopY + 66, 52, 12, 0.05, 0, Math.PI * 2); g.fill(); g.stroke();
        g.restore();

        // 3. Colossal 3/4-Extruded Chrome-Cream Kaiju Washing Machine!
        const cx = w * 0.5;
        const cy = h * 0.51;
        const r = Math.min(w, h) * 0.21;
        const bs = bossSpring.v;
        const vib = won ? 0 : Math.sin(t * 50) * (phase === 3 ? 6 : 3);
        const bw = r * 2.55;
        const bh = r * 2.7;

        // Grounded floor contact shadow under the Kaiju washer
        CINE.drawGroundedShadow(g, cx + 6, cy + bh * 0.5 + 8, bw * 0.62, 24, 0.42);

        g.save();
        g.translate(cx + vib, cy);
        g.scale(1 + (bs - 1) * 0.14, 1 - (bs - 1) * 0.12);

        // 3D Top perspective bevel roof of washer (sells chunky appliance depth!)
        g.fillStyle = '#E2D5BA';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(-bw / 2 + 12, -bh / 2);
        g.lineTo(-bw / 2 + 28, -bh / 2 - 20);
        g.lineTo(bw / 2 - 28, -bh / 2 - 20);
        g.lineTo(bw / 2 - 12, -bh / 2);
        g.closePath();
        g.fill();
        g.stroke();

        // Rising pressurized steam vents behind washer lid!
        if (!won) {
          g.save();
          for (let k = 0; k < 4; k++) {
            const u = (t * 1.4 + k * 0.25) % 1;
            const px = (k % 2 === 0 ? -1 : 1) * (bw * 0.26 + u * 22);
            const py = -bh / 2 - 22 - u * 54;
            g.fillStyle = `rgba(255, 255, 255, ${((1 - u) * 0.55).toFixed(2)})`;
            g.beginPath();
            g.arc(px, py, 9 + u * 15, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
        }

        // Rubber leveling feet anchored on the tiles
        for (const fx of [-bw * 0.36, bw * 0.36]) {
          g.fillStyle = '#1E293B';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath(); g.roundRect(fx - 14, bh / 2 - 4, 28, 13, 4); g.fill(); g.stroke();
        }

        // Bright chrome-cream front chassis
        g.fillStyle = '#F7EBD2';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5.5;
        g.beginPath();
        g.roundRect(-bw / 2, -bh / 2, bw, bh, 20);
        g.fill();
        g.stroke();

        // Warm lower chrome shading lip & hazard caution stripe band
        g.fillStyle = '#E5D3B3';
        g.beginPath();
        g.roundRect(-bw / 2 + 4, bh / 2 - 24, bw - 8, 20, [0, 0, 16, 16]);
        g.fill();

        // Top chrome control console strip
        const stripH = bh * 0.21;
        g.fillStyle = '#DCE6F2';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(-bw / 2 + 4, -bh / 2 + 4, bw - 8, stripH, [16, 16, 4, 4]);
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
          CINE.drawRotaryKnob(g, dx, dy, dr, t * dialSpeed * (d === 0 ? 1 : -1.3) + d, {
            bodyColor: '#475569',
            capColor: d === 0 ? ctx.palette.yellow : '#CBD5E1',
            accentColor: ctx.palette.magenta,
          });
        }

        // Heavy bolted chrome porthole bezel
        const portY = bh * 0.09;
        const portR = r * 0.96;
        g.fillStyle = '#C7D4E3';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(0, portY, portR + 12, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Porthole chrome handle clasp on right rim
        g.fillStyle = '#64748B';
        g.beginPath(); g.roundRect(portR + 2, portY - 14, 14, 28, 5); g.fill(); g.stroke();

        // Bright cyan swirling wash water inside clipped porthole
        g.save();
        g.beginPath();
        g.arc(0, portY, portR, 0, Math.PI * 2);
        g.clip();
        const waterGrad = g.createRadialGradient(-portR * 0.25, portY - portR * 0.25, portR * 0.1, 0, portY, portR);
        waterGrad.addColorStop(0, '#8CF7FF');
        waterGrad.addColorStop(0.55, '#1DE9E9');
        waterGrad.addColorStop(1, '#007EA7');
        g.fillStyle = waterGrad;
        g.fillRect(-portR, portY - portR, portR * 2, portR * 2);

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

        // Angry Kaiju Chef Tako inside the swirling drum (sticker: false for true interior depth!)
        ctx.drawPuppet(g, 'octopus', won ? 'shocked' : 'panic', 0, portY + 6, r * 1.56, {
          rot: won ? 0 : Math.sin(t * 9) * 0.25,
          sticker: false,
        });

        // Curved porthole glass specular reflection
        g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        g.lineWidth = 8;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(0, portY, portR * 0.78, -Math.PI * 0.82, -Math.PI * 0.44);
        g.stroke();
        g.restore();

        // Crisp inner porthole ring border
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.arc(0, portY, portR, 0, Math.PI * 2);
        g.stroke();
        g.restore();

        // 4. Phase 2: Lunging 3D Foreshortened Suction-Cupped Tentacles!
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
            const midX = (sx + ten.tx) / 2 + Math.cos(ang + Math.PI * 0.5) * Math.sin(t * 9 + ten.id) * 26;
            const midY = (sy + ten.ty) / 2 + Math.sin(ang + Math.PI * 0.5) * Math.sin(t * 9 + ten.id) * 26;

            g.save();
            // Cast shadow beneath lunging tentacle
            g.lineCap = 'round';
            g.strokeStyle = 'rgba(15, 23, 42, 0.34)';
            g.lineWidth = 30;
            g.beginPath();
            g.moveTo(sx + 6, sy + 12);
            g.quadraticCurveTo(midX + 6, midY + 12, ten.tx + 6, ten.ty + 12);
            g.stroke();

            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 32;
            g.beginPath();
            g.moveTo(sx, sy);
            g.quadraticCurveTo(midX, midY, ten.tx, ten.ty);
            g.stroke();
            g.strokeStyle = ten.golden ? ctx.palette.yellow : '#FF4757';
            g.lineWidth = 22;
            g.stroke();

            for (const u of [0.3, 0.55, 0.78]) {
              const bx = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * midX + u * u * ten.tx;
              const by = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * midY + u * u * ten.ty;
              g.fillStyle = ten.golden ? '#FFF3B0' : '#FF9EB5';
              g.strokeStyle = ctx.palette.ink;
              g.lineWidth = 2.2;
              g.beginPath();
              g.arc(bx, by, 5 + u * 2.5, 0, Math.PI * 2);
              g.fill();
              g.stroke();
            }

            // Foreshortened pulsing suction tip target reticle!
            const pulseR = 26 + Math.sin(t * 12 + ten.id) * 4;
            g.fillStyle = ten.golden ? 'rgba(255, 224, 51, 0.25)' : 'rgba(255, 46, 136, 0.2)';
            g.strokeStyle = ten.golden ? ctx.palette.mint : ctx.palette.yellow;
            g.lineWidth = ten.golden ? 5 : 4;
            g.beginPath();
            g.arc(ten.tx, ten.ty, pulseR, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, ten.golden ? '×2⚡' : 'YANK!', ten.tx, ten.ty + 1, 13, ten.golden ? ctx.palette.ink : ctx.palette.yellow);
            g.restore();
          }
        }

        // 5. Phase 1: Seamless Fluffy Soapy Foam Suds stuck directly on the Camera Glass Lens!
        if (phase === 1) {
          // Subtle wet squeegee wipe shimmer trail
          for (const wt of wipeTrail) {
            g.save();
            g.fillStyle = `rgba(186, 230, 253, ${(wt.life * 0.85).toFixed(2)})`;
            g.beginPath();
            g.arc(wt.x, wt.y, 18 * wt.life + 8, 0, Math.PI * 2);
            g.fill();
            g.restore();
          }
          for (const s of suds) {
            if (s.popped) continue;
            const mode = s.golden ? 'gold' : s.inkBlob ? 'ink' : 'soap';
            drawFoamCluster(g, s.nx * w, s.ny * h, s.r, mode, t);
          }
        }

        // 6. Phase 3: Bolted Foreground Industrial EMERGENCY BREAKER DECK (extending off bottom edge!)
        if (phase === 3 && !done) {
          const critVal = (Math.sin(critPhase) + 1) * 0.5;
          const isCritNow = Math.sin(critPhase) > 0.72;
          ctx.scenes.drawSpeedlines(g, w, h, isCritNow ? 0.34 : 0.2, isCritNow ? ctx.palette.mint : ctx.palette.yellow);

          const deckTop = h - 144;
          const bS = btnSpring.v;
          const pressDrop = Math.max(0, (bS - 1) * 14);

          g.save();
          // Heavy riveted steel breaker housing bolted cleanly into bottom edge
          g.fillStyle = '#1E293B';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(0, deckTop + 14);
          g.lineTo(24, deckTop);
          g.lineTo(w - 24, deckTop);
          g.lineTo(w, deckTop + 14);
          g.lineTo(w, h + 10);
          g.lineTo(0, h + 10);
          g.closePath();
          g.fill();
          g.stroke();

          // Diagonal yellow/black caution hazard rail across top lip of breaker deck
          g.save();
          g.beginPath();
          g.rect(18, deckTop + 5, w - 36, 12);
          g.clip();
          g.fillStyle = '#FACC15';
          g.fillRect(18, deckTop + 5, w - 36, 12);
          g.fillStyle = '#12101A';
          for (let hx = 0; hx < w + 30; hx += 22) {
            g.beginPath();
            g.moveTo(hx, deckTop + 5);
            g.lineTo(hx + 10, deckTop + 5);
            g.lineTo(hx + 2, deckTop + 17);
            g.lineTo(hx - 8, deckTop + 17);
            g.closePath();
            g.fill();
          }
          g.restore();

          // Left analog Overdrive VU gauge showing CRIT ×2 sweet spot!
          const vuW = Math.min(106, w * 0.28);
          CINE.drawAnalogVUMeter(g, 16, deckTop + 28, vuW, 74, critVal, { locked: isCritNow });

          // Right giant mashable industrial EMERGENCY STOP mushroom button!
          const btnX = vuW + 28;
          const btnW = Math.max(150, w - btnX - 18);
          const btnH = 74;
          const bcx = btnX + btnW * 0.5;
          const bcy = deckTop + 28 + btnH * 0.5 + pressDrop * 0.7;

          g.save();
          g.translate(bcx, bcy);
          g.scale(1 + (bS - 1) * 0.1, Math.max(0.76, 1 - (bS - 1) * 0.14));
          if (isCritNow) {
            g.strokeStyle = ctx.palette.mint;
            g.lineWidth = 6;
            g.beginPath(); g.roundRect(-btnW / 2 - 6, -btnH / 2 - 6, btnW + 12, btnH + 12, 20); g.stroke();
          }
          // Recessed dark steel collar
          g.fillStyle = '#0F172A';
          g.beginPath(); g.roundRect(-btnW / 2 + 4, -btnH / 2 + Math.max(2, 8 - pressDrop * 0.5), btnW, btnH, 16); g.fill();
          // Illuminated button cap
          g.fillStyle = isCritNow ? ctx.palette.mint : '#EF4444';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 5;
          g.beginPath(); g.roundRect(-btnW / 2, -btnH / 2, btnW, btnH, 16); g.fill(); g.stroke();
          // Glossy dome highlight
          g.fillStyle = 'rgba(255,255,255,0.34)';
          g.beginPath(); g.roundRect(-btnW / 2 + 12, -btnH / 2 + 8, btnW - 24, 14, 7); g.fill();
          ctx.scenes.drawCelText(
            g,
            isCritNow ? `⚡ CRIT ×2! (${smashes}/${smashGoal})` : `STOP!! (${smashes}/${smashGoal})`,
            0,
            4,
            17,
            isCritNow ? ctx.palette.ink : '#FFFDF7'
          );
          g.restore();
          g.restore();
        }

        // 7. Flying cartoon laundry socks erupting from the washer!
        for (const sk of flyingSocks) {
          g.save();
          g.translate(sk.x, sk.y);
          g.rotate(sk.rot);
          g.fillStyle = sk.color;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.roundRect(-9, -16, 18, 26, 6);
          g.roundRect(-9, 2, 26, 13, 6);
          g.fill();
          g.stroke();
          g.restore();
        }

        // 8. Brief comedic ink splatter flash on lens glass!
        if (inkFlash > 0) {
          g.save();
          g.globalAlpha = Math.min(0.45, inkFlash * 1.2);
          g.fillStyle = '#2A1645';
          g.beginPath();
          g.arc(w * 0.2, h * 0.25, 42, 0, Math.PI * 2);
          g.arc(w * 0.82, h * 0.32, 34, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }

        // 9. Diegetic Channel 88 Broadcast Camera Viewfinder Bezel & Top Telemetry Strip!
        g.save();
        // Glistening water condensation droplets beaded on outer camera glass rim!
        const drops = [
          [0.09, 0.22, 5], [0.13, 0.74, 4], [0.91, 0.28, 6],
          [0.86, 0.72, 4.5], [0.22, 0.86, 3.8], [0.76, 0.84, 5],
        ];
        for (const [dx, dy, dr] of drops) {
          const px = w * dx;
          const py = h * dy + ((t * 6 + dx * 20) % 12);
          g.fillStyle = 'rgba(186, 230, 253, 0.45)';
          g.strokeStyle = 'rgba(255, 255, 255, 0.65)';
          g.lineWidth = 1.4;
          g.beginPath(); g.ellipse(px, py, dr * 0.85, dr * 1.15, 0, 0, Math.PI * 2); g.fill(); g.stroke();
          g.fillStyle = '#FFFFFF';
          g.beginPath(); g.arc(px - dr * 0.25, py - dr * 0.35, dr * 0.26, 0, Math.PI * 2); g.fill();
        }

        // Corner optical viewfinder brackets
        g.strokeStyle = 'rgba(255, 253, 247, 0.78)';
        g.lineWidth = 3.5;
        const m = 14;
        const bl = 22;
        const topB = 56;
        const botB = phase === 3 && !done ? h - 154 : h - 18;
        g.beginPath();
        // Top-left
        g.moveTo(m, topB + bl); g.lineTo(m, topB); g.lineTo(m + bl, topB);
        // Top-right
        g.moveTo(w - m - bl, topB); g.lineTo(w - m, topB); g.lineTo(w - m, topB + bl);
        // Bottom-left
        g.moveTo(m, botB - bl); g.lineTo(m, botB); g.lineTo(m + bl, botB);
        // Bottom-right
        g.moveTo(w - m - bl, botB); g.lineTo(w - m, botB); g.lineTo(w - m, botB - bl);
        g.stroke();

        // Subtle broadcast camera optical telemetry in lower viewfinder corners
        if (phase < 3 || done) {
          ctx.scenes.drawCelText(g, 'CAM-01', m + 42, botB - 10, 10, 'rgba(226, 232, 240, 0.86)');
          ctx.scenes.drawCelText(g, '1/60s  f/2.8', w - m - 48, botB - 10, 10, 'rgba(226, 232, 240, 0.86)');
        }

        // Top matte viewfinder telemetry strip (Boss HP bar + blinking REC tally + 3 Phase LEDs!)
        g.fillStyle = 'rgba(15, 18, 32, 0.88)';
        g.fillRect(0, 0, w, 48);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, 48); g.lineTo(w, 48); g.stroke();

        // Blinking REC tally lamp (left)
        const recOn = Math.sin(t * 6) > -0.2;
        g.fillStyle = recOn ? '#EF4444' : '#7F1D1D';
        g.beginPath(); g.arc(20, 24, 6.5, 0, Math.PI * 2); g.fill();
        ctx.scenes.drawCelText(g, 'REC', 46, 25, 11, '#FCA5A5');

        // Integrated Boss Telemetry Progress Gauge (center)
        const hpX = 72;
        const hpW = Math.max(120, w - 148);
        const pct = overallPct();
        g.fillStyle = '#0B0F19';
        g.strokeStyle = '#475569';
        g.lineWidth = 2.5;
        g.beginPath(); g.roundRect(hpX, 12, hpW, 24, 8); g.fill(); g.stroke();
        g.fillStyle = won ? ctx.palette.mint : phase === 3 ? ctx.palette.tangerine : ctx.palette.magenta;
        if (pct > 0) {
          g.beginPath(); g.roundRect(hpX + 3, 15, Math.max(8, (hpW - 6) * (pct / 100)), 18, 5); g.fill();
        }
        ctx.scenes.drawCelText(g, `OCTO-WASH • P${phase}/3`, hpX + hpW * 0.5, 25, 12, ctx.palette.cream);

        // 3 Phase LED indicator dots (right)
        for (let i = 0; i < 3; i++) {
          const lx = w - 58 + i * 18;
          const active = i + 1 === phase;
          const cleared = i + 1 < phase || won;
          g.fillStyle = cleared ? ctx.palette.mint : active ? ctx.palette.yellow : '#334155';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2;
          g.beginPath(); g.arc(lx, 24, active ? 6.5 : 5, 0, Math.PI * 2); g.fill(); g.stroke();
        }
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
