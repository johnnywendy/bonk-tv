import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 43: BORK! MEATBALL VOLLEY! ("SWAT MEATBALLS!")
 * Perspective: First-Person Chef POV over a steaming cast-iron marinara cauldron
 * in a wood-fired trattoria kitchen; meatballs & spicy chili bombs erupt toward
 * the viewer while a foreground wooden chef's ladle bats them back!
 */
const scalingSpec = {
  id: 'flying-meatballs',
  control: 'slice-swat',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 4, 4, 5, 5, 6, 6, 7, 7, 8]),
      spawnInterval: DS.lerpLvl(l, 0.72, 0.25),
      bombChance: l >= 3 ? DS.lerpLvl(l, 0.16, 0.34) : 0,
      gravFrac: DS.lerpLvl(l, 1.35, 2.2),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.15 + p.goal * p.spawnInterval * 0.9;
  },
};

export const flyingMeatballs = {
  id: 'flying-meatballs',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let swatted = 0;
    let spawnCount = 0;
    let spawnT = 0.12;
    let done = false;
    let won = false;
    let ladleTarget = { x: 0.56, y: 0.56 };
    let ladleSwingT = 0;
    const items = [];
    const trail = [];
    const sauceDrops = [];

    function pushTrail(x, y) {
      trail.push({ x, y, life: 0.18 });
      if (trail.length > 18) trail.shift();
      if (ctx.w && ctx.h) {
        ladleTarget = { x: x / ctx.w, y: y / ctx.h };
        ladleSwingT = 0.22;
      }
    }

    function pushItem(w, h, isBomb, avoidX = null) {
      const apexFrac = 0.50 + rng() * 0.15;
      const launchVy = -h * Math.sqrt(2 * p.gravFrac * apexFrac);
      let sx = w * (0.24 + rng() * 0.52);
      if (avoidX !== null && Math.abs(sx - avoidX) < w * 0.22) {
        sx = avoidX < w * 0.5 ? Math.min(w * 0.80, avoidX + w * 0.28) : Math.max(w * 0.20, avoidX - w * 0.28);
      }
      if (!isBomb) spawnCount++;
      const golden = !isBomb && spawnCount % 4 === 0;
      items.push({
        x: sx,
        y: h * 0.78,
        vx: (rng() - 0.5) * w * 0.42,
        vy: launchVy,
        isBomb,
        golden,
        rot: 0,
      });
      // Erupting marinara splash droplets from cauldron
      for (let d = 0; d < 4; d++) {
        sauceDrops.push({
          x: sx + (rng() - 0.5) * 32,
          y: h * 0.80,
          vx: (rng() - 0.5) * 140,
          vy: -140 - rng() * 140,
          r: 4 + rng() * 4,
          life: 0.45,
          col: isBomb ? '#FF6B35' : '#DC2626',
        });
      }
      ctx.sound.pop(isBomb ? 0.7 : golden ? 1.45 : 1.2);
      return sx;
    }

    function spawnItem(w, h) {
      const mx = pushItem(w, h, false);
      if (rng() < p.bombChance && items.filter((it) => it.isBomb).length < 2) {
        pushItem(w, h, true, mx);
      }
    }

    function swat(x, y) {
      if (done) return;
      const scale = Math.max(0.75, DS.viewportScale(ctx.w, ctx.h).s);
      const meatballHitR = 64 * scale;
      const bombHitR = 40 * scale;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.isBomb) continue;
        if (Math.hypot(x - it.x, y - it.y) <= meatballHitR) {
          items.splice(i, 1);
          swatted = Math.min(p.goal, swatted + (it.golden ? 2 : 1));
          ladleTarget = { x: it.x / Math.max(1, ctx.w), y: it.y / Math.max(1, ctx.h) };
          ladleSwingT = 0.28;
          ctx.sound.slap();
          ctx.sound.combo(swatted + (it.golden ? 3 : 0));
          ctx.juice.hitstop(it.golden ? 0.05 : 0.025);
          ctx.juice.punch(0, it.golden ? 10 : 6, 0.05, 8);
          ctx.juice.burst(it.x, it.y, { count: it.golden ? 22 : 12, shape: 'star', colors: [it.golden ? ctx.palette.yellow : '#FF4757', ctx.palette.yellow, '#FFFFFF'], speed: 260, size: 11 });
          ctx.juice.popWord(it.golden ? 'GOLDEN BORK ×2!! 🌟' : 'BORK!! 🍝', it.x, it.y - 16, it.golden ? ctx.palette.mint : ctx.palette.yellow, it.golden ? 30 : 27);
          ctx.progress((swatted / p.goal) * 100);
          if (swatted >= p.goal) {
            done = true;
            won = true;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(3, ctx.palette.mint);
            ctx.complete(true, 150);
          }
          return;
        }
      }
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (!it.isBomb) continue;
        if (Math.hypot(x - it.x, y - it.y) <= bombHitR) {
          items.splice(i, 1);
          done = true;
          won = false;
          ctx.sound.cannon();
          ctx.juice.hitstop(0.06);
          ctx.juice.mangaFlash(2, ctx.palette.magenta);
          ctx.juice.burst(it.x, it.y, { count: 24, shape: 'circle', colors: [ctx.palette.magenta, '#FF6B35', ctx.palette.yellow], speed: 340, size: 13 });
          ctx.juice.popWord('SPICY BOOM!! 🌶️', it.x, it.y, ctx.palette.magenta, 34);
          ctx.complete(false, 0);
          return;
        }
      }
    }

    return {
      _debugState: () => ({ items, swatted, goal: p.goal, done, won }),
      onPointerDown(x, y) {
        pushTrail(x, y);
        swat(x, y);
      },
      onPointerMove(x, y, _dx, _dy, down) {
        if (down) {
          pushTrail(x, y);
          swat(x, y);
        }
      },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          const target = [...items].sort((a, b) => a.y - b.y)[0];
          if (target) {
            pushTrail(target.x - 36, target.y + 24);
            pushTrail(target.x + 36, target.y - 24);
            swat(target.x, target.y);
          }
        }
      },
      update(dt, _t, w, h) {
        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].life -= dt;
          if (trail[i].life <= 0) trail.splice(i, 1);
        }
        for (let i = sauceDrops.length - 1; i >= 0; i--) {
          const sd = sauceDrops[i];
          sd.vy += 680 * dt;
          sd.x += sd.vx * dt;
          sd.y += sd.vy * dt;
          sd.life -= dt;
          if (sd.life <= 0) sauceDrops.splice(i, 1);
        }
        if (ladleSwingT > 0) ladleSwingT = Math.max(0, ladleSwingT - dt);
        if (done) return;
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnItem(w, h);
          spawnT = p.spawnInterval;
        }
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.vy += h * p.gravFrac * dt;
          it.x += it.vx * dt;
          it.y += it.vy * dt;
          it.rot += 5 * dt;
          if (it.x < 40 || it.x > w - 40) it.vx *= -1;
          if (it.y > h + 70) items.splice(i, 1);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;

        // 1. Warm Wood-Fired Trattoria Kitchen Backwall (deep sunlit plaster + brick arch oven)
        const wallGrad = g.createLinearGradient(0, 0, 0, h * 0.72);
        wallGrad.addColorStop(0, '#5B2118');
        wallGrad.addColorStop(0.45, '#8B3322');
        wallGrad.addColorStop(1, '#4A1811');
        g.fillStyle = wallGrad;
        g.fillRect(0, 0, w, h);

        // Warm brick courses subtly textured across back wall
        g.save();
        g.strokeStyle = 'rgba(30, 10, 8, 0.25)';
        g.lineWidth = 2;
        for (let row = 0; row < 12; row++) {
          const ry = row * (h * 0.056);
          g.beginPath();
          g.moveTo(0, ry);
          g.lineTo(w, ry);
          g.stroke();
          const off = (row % 2) * 28;
          for (let col = -1; col < 8; col++) {
            const rx = col * 58 + off;
            g.beginPath();
            g.moveTo(rx, ry);
            g.lineTo(rx, ry + h * 0.056);
            g.stroke();
          }
        }
        g.restore();

        // Overhead Copper Pot Rack & Trattoria Checkered Awning Fringe (dresses top third!)
        g.save();
        const awnH = 30;
        const stripeW = Math.max(24, w / 12);
        for (let sx = 0; sx < w + stripeW; sx += stripeW) {
          const idx = Math.floor(sx / stripeW);
          g.fillStyle = idx % 2 === 0 ? '#DC2626' : '#FFF8E7';
          g.fillRect(sx, 0, stripeW, awnH);
          g.beginPath();
          g.arc(sx + stripeW * 0.5, awnH, stripeW * 0.5, 0, Math.PI);
          g.fill();
        }
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(0, awnH);
        g.lineTo(w, awnH);
        g.stroke();

        // Hanging copper skillets on left/right sides of overhead iron rail
        g.strokeStyle = '#1E152A';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(14, 52);
        g.lineTo(w - 14, 52);
        g.stroke();
        const potXs = [w * 0.11, w * 0.89];
        for (let pi = 0; pi < potXs.length; pi++) {
          const px = potXs[pi];
          const sway = Math.sin(t * 2.1 + pi * 2.4) * 0.06;
          g.save();
          g.translate(px, 52);
          g.rotate(sway);
          g.strokeStyle = INK;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, 22);
          g.stroke();
          const cg = g.createRadialGradient(-6, 36, 3, 0, 40, 22);
          cg.addColorStop(0, '#FDBA74');
          cg.addColorStop(0.55, '#C2410C');
          cg.addColorStop(1, '#7C2D12');
          g.fillStyle = cg;
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(0, 40, 20, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.35)';
          g.beginPath();
          g.arc(-6, 33, 5, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
        g.restore();

        // Diegetic Hanging Brass Order Ticket Rail (ZERO-TEXT meatball counter!)
        g.save();
        const railW = Math.min(w * 0.66, 250);
        const railX = w * 0.5 - railW * 0.5;
        const railY = 44;
        g.fillStyle = '#291714';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(railX, railY, railW, 38, 12);
        g.fill();
        g.stroke();
        // Brass top rivets
        g.fillStyle = '#F59E0B';
        g.fillRect(railX + 6, railY + 3, railW - 12, 5);
        const pipSpacing = Math.min(26, (railW - 30) / Math.max(1, p.goal));
        const startX = w * 0.5 - ((p.goal - 1) * pipSpacing) * 0.5;
        for (let k = 0; k < p.goal; k++) {
          const px = startX + k * pipSpacing;
          const py = railY + 22;
          const filled = k < swatted;
          g.fillStyle = filled ? (won ? ctx.palette.mint : '#F59E0B') : '#451A13';
          g.strokeStyle = filled ? INK : 'rgba(255,224,180,0.28)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(px, py, filled ? 9.5 : 7.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          if (filled) {
            g.fillStyle = '#FFFBEB';
            g.beginPath();
            g.arc(px - 2.5, py - 2.5, 2.8, 0, Math.PI * 2);
            g.fill();
          }
        }
        g.restore();

        // 2. Wood-Fired Brick Pizza Oven Arch Glowing in Mid-Background
        const ovenX = w * 0.5;
        const ovenY = h * 0.56;
        const ovenR = Math.min(w * 0.34, 134);
        g.save();
        // Outer stone dome
        const domeGrad = g.createLinearGradient(ovenX - ovenR, ovenY - ovenR, ovenX + ovenR, ovenY);
        domeGrad.addColorStop(0, '#B45339');
        domeGrad.addColorStop(0.55, '#8A3422');
        domeGrad.addColorStop(1, '#581D13');
        g.fillStyle = domeGrad;
        g.strokeStyle = INK;
        g.lineWidth = 4.5;
        g.beginPath();
        g.arc(ovenX, ovenY, ovenR, Math.PI, 0, false);
        g.lineTo(ovenX + ovenR, ovenY + 36);
        g.lineTo(ovenX - ovenR, ovenY + 36);
        g.closePath();
        g.fill();
        g.stroke();

        // Glowing oven firebox interior
        const fireR = ovenR * 0.62;
        const fireGrad = g.createRadialGradient(ovenX, ovenY + 6, 8, ovenX, ovenY - 4, fireR);
        fireGrad.addColorStop(0, '#FEF08A');
        fireGrad.addColorStop(0.45, '#F97316');
        fireGrad.addColorStop(0.85, '#991B1B');
        fireGrad.addColorStop(1, '#2D0A09');
        g.fillStyle = fireGrad;
        g.beginPath();
        g.arc(ovenX, ovenY + 12, fireR, Math.PI, 0, false);
        g.closePath();
        g.fill();
        g.stroke();

        // Dancing oven embers
        for (let f = -2; f <= 2; f++) {
          const fx = ovenX + f * (fireR * 0.28);
          const fh = 16 + Math.sin(t * 14 + f * 1.9) * 7;
          g.fillStyle = f % 2 === 0 ? '#FDE047' : '#FB923C';
          g.beginPath();
          g.moveTo(fx - 9, ovenY + 11);
          g.quadraticCurveTo(fx + Math.sin(t * 10 + f) * 5, ovenY + 11 - fh * 1.5, fx + 9, ovenY + 11);
          g.closePath();
          g.fill();
        }
        g.restore();

        // 3. Chef Tako peeking excitedly behind far butcher-block counter (sticker: false!)
        ctx.drawPuppet(g, 'octopus', won ? 'hyped' : done ? 'shocked' : 'panic', w * 0.17, h * 0.58, Math.min(114, w * 0.28), {
          armWave: t * 16,
          sticker: false,
        });

        // 4. Perspective Trattoria Kitchen Prep Counter (layers IN FRONT of Chef Tako!)
        const counterY = h * 0.61;
        g.fillStyle = '#3B1E14';
        g.fillRect(0, counterY, w, h - counterY);
        CINE.drawPerspectiveFloor(g, {
          vx: w * 0.5,
          vy: h * 0.34,
          topY: counterY,
          botY: h + 16,
          topInset: 0,
          x0: -70,
          x1: w + 70,
          cols: 7,
          rows: 5,
          topColor: '#C98F58',
          botColor: '#7E4A24',
          seamColor: 'rgba(42, 20, 10, 0.38)',
        });
        // Counter back-lip molding
        g.fillStyle = '#78350F';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.fillRect(-4, counterY - 5, w + 8, 12);
        g.strokeRect(-4, counterY - 5, w + 8, 12);

        // Background spice jars & basil pot grounded on far counter corners
        CINE.drawGroundedShadow(g, w * 0.85, counterY + 26, 28, 9, 0.35);
        g.save();
        g.fillStyle = '#C2410C';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(w * 0.81, counterY + 4);
        g.lineTo(w * 0.89, counterY + 4);
        g.lineTo(w * 0.87, counterY + 26);
        g.lineTo(w * 0.83, counterY + 26);
        g.closePath();
        g.fill();
        g.stroke();
        // Fresh green basil leaves
        g.fillStyle = '#22C55E';
        for (const [lx, ly, lr] of [[-8, -6, -0.5], [0, -10, 0], [9, -5, 0.5]]) {
          g.beginPath();
          g.ellipse(w * 0.85 + lx, counterY + 4 + ly, 10, 6, lr, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();

        // 5. Giant Foreground Cast-Iron Marinara Cauldron (POV right over the rim!)
        const cx = w * 0.5;
        const cy = h * 0.85;
        const potRx = Math.min(w * 0.49, 206);
        const potRy = Math.min(h * 0.075, 58);

        // Ground shadow under cauldron
        CINE.drawGroundedShadow(g, cx, cy + 58, potRx * 0.94, 24, 0.48);

        g.save();
        // Rising curly steam plumes behind items
        g.strokeStyle = 'rgba(255, 248, 235, 0.45)';
        g.lineWidth = 5;
        g.lineCap = 'round';
        for (let s = -2; s <= 2; s++) {
          const sx = cx + s * (potRx * 0.32);
          const phase = (t * 0.72 + (s + 2) * 0.21) % 1;
          const sy = cy - 8 - phase * 95;
          g.globalAlpha = (1 - phase) * 0.55;
          g.beginPath();
          g.moveTo(sx, sy);
          g.quadraticCurveTo(sx + Math.sin(t * 4.5 + s) * 14, sy - 22, sx - Math.sin(t * 4.5 + s) * 10, sy - 44);
          g.stroke();
        }
        g.globalAlpha = 1;

        // Cast-iron cauldron exterior body curving cleanly off bottom of portrait frame
        const potGrad = g.createLinearGradient(cx - potRx, cy, cx + potRx, cy + 120);
        potGrad.addColorStop(0, '#475569');
        potGrad.addColorStop(0.5, '#1E293B');
        potGrad.addColorStop(1, '#0F172A');
        g.fillStyle = potGrad;
        g.strokeStyle = INK;
        g.lineWidth = 5.5;
        g.beginPath();
        g.ellipse(cx, cy, potRx + 10, potRy + 6, 0, Math.PI, 0, true);
        g.lineTo(cx + potRx + 24, h + 20);
        g.lineTo(cx - potRx - 24, h + 20);
        g.closePath();
        g.fill();
        g.stroke();

        // Heavy rolled cast-iron rim
        g.fillStyle = '#334155';
        g.beginPath();
        g.ellipse(cx, cy, potRx + 10, potRy + 6, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        // Specular crescent glare on cast-iron rim
        g.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        g.lineWidth = 3.5;
        g.beginPath();
        g.ellipse(cx, cy, potRx + 4, potRy + 2, 0, Math.PI * 1.08, Math.PI * 1.65);
        g.stroke();

        // Rich bubbling marinara sauce surface inside cauldron!
        const sauceGrad = g.createRadialGradient(cx - potRx * 0.15, cy - 8, 12, cx, cy, potRx);
        sauceGrad.addColorStop(0, '#EF4444');
        sauceGrad.addColorStop(0.6, '#B91C1C');
        sauceGrad.addColorStop(1, '#7F1D1D');
        g.fillStyle = sauceGrad;
        g.strokeStyle = INK;
        g.lineWidth = 4.5;
        g.beginPath();
        g.ellipse(cx, cy + 2, potRx - 6, potRy - 6, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Simmering marinara bubbles + bright basil flecks
        for (let b = -3; b <= 3; b++) {
          const bx = cx + b * (potRx * 0.22);
          const by = cy + 2 + Math.sin(b * 2.1) * (potRy * 0.36);
          const br = 5 + Math.abs(Math.sin(t * 6.5 + b * 1.6)) * 6;
          g.fillStyle = '#FB923C';
          g.strokeStyle = '#7F1D1D';
          g.lineWidth = 2;
          g.beginPath();
          g.arc(bx, by, br, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.5)';
          g.beginPath();
          g.arc(bx - br * 0.3, by - br * 0.3, br * 0.28, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();

        // Flying marinara droplets
        for (const sd of sauceDrops) {
          g.save();
          g.globalAlpha = Math.min(1, sd.life * 2.4);
          g.fillStyle = sd.col;
          g.strokeStyle = INK;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(sd.x, sd.y, sd.r, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }

        // 6. Erupting Meatballs & Spicy Chili Bombs (with Z-perspective foreshortening!)
        for (const it of items) {
          const heightFrac = Math.max(0, Math.min(1, 1 - (it.y - h * 0.16) / (h * 0.66)));
          const zScale = 0.88 + heightFrac * 0.34;
          const sz = (it.golden ? 88 : 78) * zScale;

          if (it.y > h * 0.56) {
            const shA = Math.min(0.4, (it.y - h * 0.56) / (h * 0.28) * 0.4);
            CINE.drawGroundedShadow(g, it.x, cy + 4, sz * 0.34, sz * 0.12, shA);
          }

          if (it.golden) {
            g.save();
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = 5.5;
            g.beginPath();
            g.arc(it.x, it.y, sz * 0.54 + Math.sin(t * 16) * 4, 0, Math.PI * 2);
            g.stroke();
            g.restore();
          } else if (it.isBomb) {
            g.save();
            g.strokeStyle = 'rgba(255, 46, 136, 0.72)';
            g.lineWidth = 4;
            g.setLineDash([7, 6]);
            g.beginPath();
            g.arc(it.x, it.y, sz * 0.50 + Math.sin(t * 22) * 3, 0, Math.PI * 2);
            g.stroke();
            g.restore();
          }
          ctx.drawProp(g, it.isBomb ? 'spiceBomb' : 'meatball', it.x, it.y, sz, sz, it.rot);
          if (it.golden) {
            ctx.scenes.drawCelText(g, '×2', it.x, it.y - sz * 0.48, 16, ctx.palette.yellow, 'center', 0);
          }
        }

        // 7. Glowing Comic Swipe Slash Trail
        if (trail.length >= 2) {
          g.save();
          g.lineCap = 'round';
          g.lineJoin = 'round';
          for (let i = 1; i < trail.length; i++) {
            const p0 = trail[i - 1];
            const p1 = trail[i];
            const frac = Math.max(0, Math.min(1, p1.life / 0.18));
            g.strokeStyle = `rgba(255, 224, 51, ${(frac * 0.88).toFixed(2)})`;
            g.lineWidth = 5 + frac * 15;
            g.beginPath();
            g.moveTo(p0.x, p0.y);
            g.lineTo(p1.x, p1.y);
            g.stroke();
            g.strokeStyle = `rgba(255, 255, 255, ${(frac * 0.95).toFixed(2)})`;
            g.lineWidth = 2 + frac * 6;
            g.beginPath();
            g.moveTo(p0.x, p0.y);
            g.lineTo(p1.x, p1.y);
            g.stroke();
          }
          g.restore();
        }

        // 8. Foreground POV Wooden Chef's Ladle (extends cleanly OFF bottom-right canvas edge!)
        g.save();
        const anchorX = w + 28;
        const anchorY = h + 38;
        const restX = w * 0.82;
        const restY = h * 0.72 + Math.sin(t * 3.5) * 6;
        const swingFrac = Math.sin(Math.min(1, ladleSwingT / 0.28) * Math.PI);
        const headX = restX + (ladleTarget.x * w - restX) * swingFrac * 0.72;
        const headY = restY + (ladleTarget.y * h - restY) * swingFrac * 0.72;
        const ang = Math.atan2(headY - anchorY, headX - anchorX);
        const len = Math.hypot(headX - anchorX, headY - anchorY);

        g.translate(anchorX, anchorY);
        g.rotate(ang);
        g.fillStyle = '#D97706';
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(-20, -10, len - 12, 20, 8);
        g.fill();
        g.stroke();
        g.fillStyle = '#FCD34D';
        g.fillRect(0, -6, len - 30, 5);
        // Chef's white-gloved knuckles gripping lower ladle handle
        g.fillStyle = '#FFF8E7';
        g.beginPath();
        g.roundRect(22, -16, 36, 32, 12);
        g.fill();
        g.stroke();
        // Wide slatted wooden chef spoon bowl at tip
        g.fillStyle = '#B45309';
        g.beginPath();
        g.ellipse(len, 0, 32, 22, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = '#F59E0B';
        g.beginPath();
        g.ellipse(len + 2, -2, 22, 14, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#DC2626';
        g.beginPath();
        g.arc(len + 12, 4, 7, 0, Math.PI * 2);
        g.fill();
        g.restore();

        if (done && !won) {
          CINE.drawDangerVignette(g, w, h, 0.75, '#FF2E88');
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(swatted >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
