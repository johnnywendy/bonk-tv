import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 08: TURBO CART! ("DODGE!")
 * PERSPECTIVE: THIRD-PERSON / VANISHING-POINT CHASE (High-Speed Aisle 88 Grocery Sprint!)
 * Low rear-3/4 chase camera behind Grandma Olga's chrome rocket-boosted shopping cart
 * tearing down a glossy checkered supermarket aisle flanked by towering 3D product shelves,
 * overhead fluorescent ceiling bays, distant neon checkout arch, and flying produce!
 */
const scalingSpec = {
  id: 'granny-cart',
  control: 'dodge',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      hazardSpeed: DS.lerpLvl(l, 0.92, 2.05),
      spawnInterval: DS.lerpLvl(l, 1.05, 0.44),
      hazardsPerWave: l >= 3 ? 2 : 1,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return Math.max(2.1, DS.computeDurationSec(6000, lvl) - 0.35);
  },
};

export const grannyCart = {
  id: 'granny-cart',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let lane = 1; // 0, 1, 2
    let cartX = ctx.w * 0.5;
    let done = false;
    let crashed = false;
    let elapsed = 0;
    let driftStreak = 0;
    let spawnTimer = 0.25;
    const hazards = [];
    const cartSpring = ctx.spring(1, 320, 14);
    const goalSec = Math.max(2.1, (ctx.durationSec || 5.5) - 0.35);

    function laneX(l, w, depth = 1) {
      const spread = (w * 0.28) * (0.35 + depth * 0.65);
      return w * 0.5 + (l - 1) * spread;
    }

    function setLaneFromX(x, w) {
      if (done) return;
      const next = x < w / 3 ? 0 : x > (w * 2) / 3 ? 2 : 1;
      if (next !== lane) {
        lane = next;
        cartSpring.impulse(5);
        ctx.sound.pop(1.2);
      }
    }

    return {
      _debugState: () => ({ lane, hazards, driftStreak, elapsed, goalSec, done, crashed }),
      onPointerDown(x) { setLaneFromX(x, ctx.w); },
      onPointerMove(x, _y, _dx, _dy, down) { if (down) setLaneFromX(x, ctx.w); },
      onKeyDown(code) {
        if (done) return;
        if ((code === 'ArrowLeft' || code === 'KeyA') && lane > 0) {
          lane--;
          cartSpring.impulse(5);
          ctx.sound.pop(1.2);
        } else if ((code === 'ArrowRight' || code === 'KeyD') && lane < 2) {
          lane++;
          cartSpring.impulse(5);
          ctx.sound.pop(1.2);
        }
      },
      update(dt, _t, w) {
        cartSpring.step(dt);
        if (done) return;
        elapsed += dt;
        ctx.progress(Math.min(98, (elapsed / goalSec) * 100));

        const targetX = laneX(lane, w, 1);
        cartX += (targetX - cartX) * Math.min(1, dt * 18);

        spawnTimer -= dt;
        if (spawnTimer <= 0 && elapsed < goalSec - 0.5) {
          const openLane = Math.floor(rng() * 3);
          const count = pCfg.hazardsPerWave;
          const lanes = [0, 1, 2].filter((l) => l !== openLane);
          for (let i = 0; i < count; i++) {
            const hl = lanes[i % lanes.length];
            hazards.push({
              lane: hl,
              depth: 0,
              prop: (hazards.length + i) % 2 === 0 ? 'watermelon' : 'bananaPeel',
              dodged: false,
            });
          }
          spawnTimer = pCfg.spawnInterval;
        }

        const speed = pCfg.hazardSpeed;
        for (let i = hazards.length - 1; i >= 0; i--) {
          const hz = hazards[i];
          hz.depth += speed * dt;
          if (hz.depth >= 0.76 && hz.depth <= 0.90 && hz.lane === lane) {
            done = true;
            crashed = true;
            ctx.sound.bonk();
            ctx.juice.hitstop(0.06);
            ctx.juice.mangaFlash(2, ctx.palette.magenta);
            ctx.juice.punch(0, 16, 0.12, 20);
            ctx.juice.burst(cartX, ctx.h * 0.76, {
              count: 28,
              shape: 'star',
              colors: ['#24B558', ctx.palette.yellow, ctx.palette.magenta],
              speed: 360,
              size: 13,
            });
            ctx.juice.popWord('CLEANUP AISLE 8! 🍉', w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 30);
            ctx.complete(false, 0);
            return;
          }
          if (!hz.dodged && hz.depth > 0.90) {
            hz.dodged = true;
            driftStreak++;
            ctx.sound.combo(Math.min(10, driftStreak * 2));
            ctx.juice.burst(cartX, ctx.h * 0.78, { count: 8, shape: 'star', colors: [ctx.palette.cyan, ctx.palette.yellow], speed: 190, size: 9 });
            ctx.juice.popWord(driftStreak >= 3 ? `TURBO DRIFT ×${driftStreak}!! 🔥` : 'SWERVE!!', cartX, ctx.h * 0.62, driftStreak >= 3 ? ctx.palette.yellow : ctx.palette.cyan, driftStreak >= 3 ? 25 : 22);
          }
          if (hz.depth > 1.3) hazards.splice(i, 1);
        }

        if (elapsed >= goalSec) {
          done = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.burst(cartX, ctx.h * 0.68, { count: 24, shape: 'star', colors: [ctx.palette.mint, ctx.palette.yellow, '#FFFFFF'], speed: 320, size: 12 });
          ctx.juice.popWord('TURBO CHECKOUT!! 🏁', w * 0.5, ctx.h * 0.48, ctx.palette.mint, 36);
          ctx.complete(true, driftStreak >= 3 ? 150 : 130);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const vpX = w * 0.5;
        const horizonY = Math.round(h * 0.36);
        const backHalfW = Math.min(72, w * 0.19);
        const scroll = (t * 2.8) % 1;

        // 1. SUPERMARKET CEILING, STEEL RAFTERS, FLUORESCENT LIGHT BAYS & CHECKOUT ARCH!
        g.save();
        const ceilGrad = g.createLinearGradient(0, 0, 0, horizonY);
        ceilGrad.addColorStop(0, '#0F172A');
        ceilGrad.addColorStop(1, '#1E293B');
        g.fillStyle = ceilGrad;
        g.fillRect(0, 0, w, horizonY + 12);

        // Converging supermarket ceiling truss beams rushing toward vanishing point!
        g.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        g.lineWidth = 2.5;
        for (const ox of [-0.65, -0.25, 0.25, 0.65]) {
          g.beginPath();
          g.moveTo(vpX + ox * w * 0.85, 0);
          g.lineTo(vpX + ox * backHalfW, horizonY - 78);
          g.stroke();
        }

        // Glowing fluorescent aisle ceiling light fixtures with warm halo!
        for (let fl = 0; fl < 4; fl++) {
          const u = ((fl / 4) + scroll * 0.5) % 1;
          const d = Math.pow(u, 1.8);
          const ly = horizonY - 26 - d * (horizonY - 30);
          const lw = 32 + d * (w * 0.38);
          const lh = 5 + d * 7;
          const glow = g.createRadialGradient(vpX, ly + lh * 0.5, 4, vpX, ly + lh * 0.5, lw * 0.72);
          glow.addColorStop(0, `rgba(224, 242, 254, ${(0.36 + d * 0.35).toFixed(2)})`);
          glow.addColorStop(1, 'rgba(224, 242, 254, 0)');
          g.fillStyle = glow;
          g.fillRect(vpX - lw * 0.8, ly - 16, lw * 1.6, lh + 32);
          g.fillStyle = '#334155';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2;
          g.fillRect(vpX - lw * 0.5 - 3, ly - 2, lw + 6, lh + 4);
          g.fillStyle = '#F0F9FF';
          g.fillRect(vpX - lw * 0.5, ly, lw, lh);
        }

        // Far Illuminated Express Checkout Archway & Green Beacon at Vanishing Point!
        const archW = backHalfW * 2;
        const archH = 78;
        const endGrad = g.createLinearGradient(vpX, horizonY - archH, vpX, horizonY);
        endGrad.addColorStop(0, '#065F46');
        endGrad.addColorStop(1, '#34D399');
        g.fillStyle = endGrad;
        g.fillRect(vpX - backHalfW, horizonY - archH, archW, archH);
        g.strokeStyle = '#FEF08A';
        g.lineWidth = 3.5;
        g.strokeRect(vpX - backHalfW + 4, horizonY - archH + 4, archW - 8, archH - 4);
        // Checkered distant checkout banner
        for (let ch = 0; ch < 8; ch++) {
          g.fillStyle = ch % 2 === 0 ? '#12101A' : '#FFFFFF';
          g.fillRect(vpX - backHalfW + 4 + ch * ((archW - 8) / 8), horizonY - archH + 6, (archW - 8) / 8, 8);
        }
        ctx.scenes.drawCelText(g, 'EXIT', vpX, horizonY - archH + 26, 12, '#FEF08A');

        // 2. 1-Point Perspective Glossy Checkered Supermarket Tile Floor!
        CINE.drawPerspectiveFloor(g, {
          x0: -20,
          x1: w + 20,
          topY: horizonY,
          botY: h,
          topInset: vpX - backHalfW,
          vx: vpX,
          vy: horizonY - 60,
          cols: 6,
          rows: 7,
          topColor: '#CBD5E1',
          botColor: '#94A3B8',
          seamColor: 'rgba(15, 23, 42, 0.22)',
          checkerColors: ['#F8FAFC', '#CBD5E1'],
        });
        // Glossy overhead light reflection strip running down center aisle floor!
        const floorSheen = g.createLinearGradient(vpX, horizonY, vpX, h);
        floorSheen.addColorStop(0, 'rgba(52, 211, 153, 0.25)');
        floorSheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.14)');
        floorSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
        g.fillStyle = floorSheen;
        g.beginPath();
        g.moveTo(vpX - backHalfW * 0.45, horizonY);
        g.lineTo(vpX + backHalfW * 0.45, horizonY);
        g.lineTo(vpX + w * 0.28, h);
        g.lineTo(vpX - w * 0.28, h);
        g.closePath();
        g.fill();

        // Towering Left & Right 3D Perspective Grocery Shelves with Labeled Cereal Boxes & Price Tags!
        const boxPalette = [
          { body: '#EF4444', stripe: '#FEF08A' },
          { body: '#F59E0B', stripe: '#FFFDF7' },
          { body: '#3B82F6', stripe: '#BAE6FD' },
          { body: '#10B981', stripe: '#FEF08A' },
          { body: '#EC4899', stripe: '#FFFDF7' },
          { body: '#8B5CF6', stripe: '#FDE047' },
        ];
        for (const side of [-1, 1]) {
          const edgeX = side < 0 ? 0 : w;
          const bx = vpX + side * backHalfW;
          // Recessed dark grocery shelving bay
          g.fillStyle = '#1E293B';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.moveTo(edgeX, 0); g.lineTo(bx, horizonY - 78);
          g.lineTo(bx, horizonY); g.lineTo(edgeX, h * 0.88);
          g.closePath();
          g.fill();
          g.stroke();

          // Baseboard kickplate strip along aisle floor
          g.fillStyle = '#0F172A';
          g.beginPath();
          g.moveTo(bx, horizonY);
          g.lineTo(edgeX, h * 0.88);
          g.lineTo(edgeX, h * 0.84);
          g.lineTo(bx, horizonY - 4);
          g.closePath();
          g.fill();

          // 3 Extruded Metal Shelf Decks with Yellow Price Strip & Labeled 3D Cereal Boxes!
          for (let sh = 0; sh < 3; sh++) {
            const fNear = 0.22 + sh * 0.23;
            const yEdge = h * fNear;
            const yBack = horizonY - 64 + sh * 21;
            // Thick shelf lip with yellow supermarket price rail!
            g.strokeStyle = '#94A3B8';
            g.lineWidth = 7;
            g.beginPath(); g.moveTo(edgeX, yEdge); g.lineTo(bx, yBack); g.stroke();
            g.strokeStyle = '#FACC15';
            g.lineWidth = 2.5;
            g.beginPath(); g.moveTo(edgeX, yEdge + 2); g.lineTo(bx, yBack + 1); g.stroke();

            // Parallax labeled grocery product boxes zooming past camera!
            for (let b = 0; b < 5; b++) {
              const u = ((b / 5) + scroll * 0.8) % 1;
              const d = Math.pow(u, 1.75);
              const px = bx + (edgeX - bx) * d;
              const py = yBack + (yEdge - yBack) * d;
              const bw = 11 + d * 30;
              const bh = 14 + d * 42;
              const col = boxPalette[(b + sh * 2 + (side > 0 ? 1 : 0)) % boxPalette.length];
              const leftX = side < 0 ? px : px - bw;
              // 3D extruded side face of cereal box facing aisle
              g.fillStyle = 'rgba(15, 23, 42, 0.35)';
              g.fillRect(leftX + (side < 0 ? bw : -5), py - bh + 2, 5, bh - 2);
              // Front box face + bright brand stripe
              g.fillStyle = col.body;
              g.strokeStyle = ctx.palette.ink;
              g.lineWidth = 1.8 + d * 1.2;
              g.fillRect(leftX, py - bh, bw, bh);
              g.strokeRect(leftX, py - bh, bw, bh);
              g.fillStyle = col.stripe;
              g.fillRect(leftX + bw * 0.14, py - bh * 0.72, bw * 0.72, bh * 0.24);
            }
          }
        }

        // Hanging Backlit Supermarket "AISLE 88" Light-Box Sign!
        g.strokeStyle = '#94A3B8';
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(vpX - 68, 0); g.lineTo(vpX - 68, 16);
        g.moveTo(vpX + 68, 0); g.lineTo(vpX + 68, 16);
        g.stroke();
        g.fillStyle = ctx.palette.ink;
        g.beginPath(); g.roundRect(vpX - 96, 16, 198, 38, 10); g.fill();
        g.fillStyle = crashed ? '#DC2626' : done ? '#10B981' : driftStreak >= 3 ? '#0891B2' : '#1E3A8A';
        g.strokeStyle = ctx.palette.yellow;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(vpX - 98, 12, 196, 36, 10);
        g.fill();
        g.stroke();
        // Glossy lightbox reflection highlight
        g.fillStyle = 'rgba(255, 255, 255, 0.18)';
        g.beginPath(); g.roundRect(vpX - 92, 15, 184, 12, 5); g.fill();
        ctx.scenes.drawCelText(
          g,
          crashed ? 'CLEANUP 88!' : done ? '🏁 CHECKOUT!!' : driftStreak >= 3 ? `🔥 DRIFT ×${driftStreak}` : 'AISLE 88 • EXPRESS',
          vpX,
          31,
          14,
          '#FEF08A'
        );
        g.restore();

        if (driftStreak >= 3 && !crashed) {
          ctx.scenes.drawSpeedlines(g, w, h, 0.18, ctx.palette.cyan);
        }

        // Rushing Checkered Checkout Finish Tape in the final 0.85s!
        if (!crashed && elapsed > goalSec - 0.85) {
          const finT = Math.min(1, (elapsed - (goalSec - 0.85)) / 0.85);
          const finY = h * (0.38 + finT * finT * 0.42);
          const finHalf = w * (0.20 + finT * 0.28);
          g.save();
          g.fillStyle = ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.fillRect(vpX - finHalf, finY - 10, finHalf * 2, 20);
          g.strokeRect(vpX - finHalf, finY - 10, finHalf * 2, 20);
          ctx.scenes.drawCelText(g, '🏁 EXPRESS CHECKOUT 🏁', vpX, finY + 1, 12 + finT * 4, ctx.palette.ink);
          g.restore();
        }

        // 3. Pulsing Floor Danger Lane Stripes & Yellow Chevrons for Blocked Lanes!
        const dangerLanes = [false, false, false];
        for (const hz of hazards) {
          if (hz.depth >= 0.04 && hz.depth <= 0.90) dangerLanes[hz.lane] = true;
        }
        for (let l = 0; l < 3; l++) {
          if (!dangerLanes[l]) continue;
          const topX = laneX(l, w, 0.08);
          const botX = laneX(l, w, 1.0);
          const topHalf = w * 0.055;
          const botHalf = w * 0.135;
          const yTop = horizonY + 4;
          const yBot = h * 0.88;
          const pulseAlpha = 0.22 + Math.abs(Math.sin(t * 14)) * 0.16;
          g.save();
          g.fillStyle = `rgba(255, 46, 136, ${pulseAlpha.toFixed(2)})`;
          g.beginPath();
          g.moveTo(topX - topHalf, yTop);
          g.lineTo(topX + topHalf, yTop);
          g.lineTo(botX + botHalf, yBot);
          g.lineTo(botX - botHalf, yBot);
          g.closePath();
          g.fill();
          g.strokeStyle = `rgba(255, 224, 51, ${(pulseAlpha * 2.1).toFixed(2)})`;
          g.lineWidth = 4;
          for (let s = 0; s < 3; s++) {
            const sd = 0.28 + s * 0.24;
            const sy = horizonY + (h * 0.52) * (sd * sd);
            const sx = laneX(l, w, sd);
            const sh = w * (0.05 + sd * 0.065);
            g.beginPath();
            g.moveTo(sx - sh, sy); g.lineTo(sx, sy + 10); g.lineTo(sx + sh, sy);
            g.stroke();
          }
          g.restore();
        }

        // 4. Perspective Incoming Rolling Watermelons & Banana Peels!
        const sorted = [...hazards].sort((a, b) => a.depth - b.depth);
        for (const hz of sorted) {
          const d = Math.max(0.05, hz.depth);
          const hx = laneX(hz.lane, w, d);
          const hy = horizonY + (h * 0.52) * (d * d);
          const sz = 28 + d * 68;
          CINE.drawGroundedShadow(g, hx, hy + sz * 0.35, sz * 0.44, sz * 0.14, 0.34);
          ctx.drawProp(g, hz.prop, hx, hy, sz, sz, hz.prop === 'watermelon' ? t * 10 : Math.sin(t * 8) * 0.2);
        }

        // 5. FOREGROUND CHASE CAM: Grandma Olga's Chrome Rocket Shopping Cart!
        const cy = h * 0.76;
        const cs = cartSpring.v;
        const bank = (laneX(lane, w, 1) - cartX) * 0.0024;
        CINE.drawGroundedShadow(g, cartX, cy + 40, 58, 15, 0.44);
        g.save();
        g.translate(cartX, cy);
        g.rotate(bank);
        g.scale(1 + (cs - 1) * 0.12, 1 - (cs - 1) * 0.08);

        // Rear rubber cart caster wheels + twin glowing cyan/orange jet thrusters!
        for (const wx of [-32, 32]) {
          g.fillStyle = '#0F172A';
          g.strokeStyle = '#64748B';
          g.lineWidth = 2.5;
          g.beginPath(); g.roundRect(wx - 6, 26, 12, 16, 4); g.fill(); g.stroke();
        }
        for (const ex of [-22, 22]) {
          const fl = 28 + Math.sin(t * 48 + ex) * 11;
          g.fillStyle = ctx.palette.tangerine;
          g.beginPath(); g.moveTo(ex - 11, 24); g.lineTo(ex + 11, 24); g.lineTo(ex, 24 + fl); g.closePath(); g.fill();
          g.fillStyle = ctx.palette.cyan;
          g.beginPath(); g.moveTo(ex - 6, 24); g.lineTo(ex + 6, 24); g.lineTo(ex, 24 + fl * 0.65); g.closePath(); g.fill();
          g.fillStyle = '#334155';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath(); g.roundRect(ex - 10, 14, 20, 13, 4); g.fill(); g.stroke();
        }

        // Grandma Olga gripping the cart (sticker: false!)
        ctx.drawPuppet(g, 'bear', crashed ? 'shocked' : 'hyped', 0, -28, 108, {
          armWave: t * 16,
          sticker: false,
        });

        // Chrome wire shopping cart basket + crimson push handle + chrome side struts
        g.fillStyle = 'rgba(220, 232, 245, 0.86)';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(-48, -12); g.lineTo(48, -12); g.lineTo(38, 30); g.lineTo(-38, 30);
        g.closePath();
        g.fill();
        g.stroke();
        g.strokeStyle = '#53627A';
        g.lineWidth = 3;
        for (let bx = -24; bx <= 24; bx += 16) {
          g.beginPath(); g.moveTo(bx, -10); g.lineTo(bx * 0.85, 28); g.stroke();
        }
        g.beginPath(); g.moveTo(-43, 8); g.lineTo(43, 8); g.stroke();
        g.fillStyle = '#EF4444';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath(); g.roundRect(-54, -19, 108, 13, 6); g.fill(); g.stroke();
        g.restore();

        // 6. Clean Tactile 3-Lane Floor Steering Pedals (Zero wordy labels!)
        if (!done) {
          const padGap = 12;
          const padW = (w - padGap * 4) / 3;
          const padH = 44;
          const padY = h - padH - 10;
          const icons = ['◀', '◆', '▶'];
          for (let l = 0; l < 3; l++) {
            const px = padGap + l * (padW + padGap);
            const active = lane === l;
            const warn = dangerLanes[l];
            g.save();
            g.fillStyle = ctx.palette.ink;
            g.beginPath(); g.roundRect(px + 3, padY + 4, padW, padH, 12); g.fill();
            g.fillStyle = active ? (warn ? ctx.palette.tangerine : ctx.palette.yellow) : warn ? '#7F1D3A' : '#1E293B';
            g.strokeStyle = warn ? '#FF2E88' : active ? '#FFFFFF' : ctx.palette.ink;
            g.lineWidth = 3.5;
            g.beginPath(); g.roundRect(px, padY, padW, padH, 12); g.fill(); g.stroke();
            ctx.scenes.drawCelText(
              g,
              warn && !active ? '!' : icons[l],
              px + padW * 0.5,
              padY + padH * 0.5 + 1,
              18,
              active ? ctx.palette.ink : warn ? '#FEF08A' : 'rgba(255,255,255,0.65)'
            );
            g.restore();
          }
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(!crashed, 80);
        }
      },
      destroy() {},
    };
  },
};
