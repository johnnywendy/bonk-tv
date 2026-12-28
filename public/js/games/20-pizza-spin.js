import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 20: DOUGH TOSS! ("TOSS IT!")
 * PERSPECTIVE: WORM'S-EYE FIRST-PERSON POV (Looking Up Into Wood-Fired Pizzeria Rafters!)
 * You ARE Chef Tako staring straight UP from your flour-dusted foreground tentacles into a
 * converging brick-oven pizzeria ceiling vault! Spinning pepperoni dough shrinks up toward the
 * rafters and plummets back huge into your golden catch halo! Zero text pills!
 */
const scalingSpec = {
  id: 'pizza-spin',
  control: 'rhythm-toss',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [2, 2, 3, 3, 3, 4, 4, 4, 5, 5]),
      arcHalfSec: DS.lerpLvl(l, 0.72, 0.31),
      windowSec: DS.lerpLvl(l, 0.34, 0.14),
      variableArc: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.arcHalfSec * (1 + (p.goal - 1) * 1.7);
  },
};

export const pizzaSpin = {
  id: 'pizza-spin',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);

    let tosses = 0;
    const zoneFrac = 0.62;
    let apexFrac = 0.17;
    let pizzaFrac = 0.22;
    let pizzaVFrac = 0;
    let pizzaRot = 0;
    let isQuickArc = false;
    let whiffCooldown = 0;
    let done = false;
    let won = false;
    const takoSpring = ctx.spring(1, 320, 12);

    function currentPhysics() {
      const dropFrac = zoneFrac - apexFrac;
      const halfSec = isQuickArc ? p.arcHalfSec * 0.78 : p.arcHalfSec;
      const gravFrac = (2 * dropFrac) / (halfSec * halfSec);
      const impactSpeed = gravFrac * halfSec;
      const windowFrac = Math.max(0.068, Math.min(0.18, 0.52 * impactSpeed * p.windowSec));
      return { dropFrac, gravFrac, impactSpeed, windowFrac };
    }

    function tryToss() {
      if (done || whiffCooldown > 0) return;
      const phys = currentPhysics();
      const distFrac = Math.abs(pizzaFrac - zoneFrac);

      if (distFrac <= phys.windowFrac && pizzaVFrac >= -0.15) {
        tosses++;
        takoSpring.impulse(10);
        isQuickArc = p.variableArc && tosses < p.goal && rng() < 0.5;
        apexFrac = isQuickArc ? 0.30 : 0.16;
        const nextPhys = currentPhysics();
        pizzaVFrac = -Math.sqrt(2 * nextPhys.gravFrac * nextPhys.dropFrac);
        pizzaFrac = zoneFrac - 0.01;

        ctx.sound.boing();
        ctx.sound.combo(tosses * 2);
        ctx.juice.hitstop(0.035);
        ctx.juice.punch(0, -10, 0.06, 9);
        const zy = ctx.h * zoneFrac;
        ctx.juice.ring(ctx.w * 0.5, zy, isQuickArc ? ctx.palette.magenta : ctx.palette.yellow, 115);
        ctx.juice.burst(ctx.w * 0.5, zy, {
          count: 14,
          shape: 'star',
          colors: [ctx.palette.yellow, '#E63946', ctx.palette.cream],
          speed: 250,
          size: 11,
        });
        const words = isQuickArc ? ['QUICK DOUGH!!', 'LOW ARC!!'] : ['MAMMA MIA!', 'AL DENTE!!', 'SUPREME!!', 'BELLISSIMO!!'];
        ctx.juice.popWord(words[(tosses - 1) % words.length], ctx.w * 0.5, zy - 44, isQuickArc ? ctx.palette.magenta : ctx.palette.yellow, 28);
        ctx.progress((tosses / p.goal) * 100);

        if (tosses >= p.goal) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.yellow);
          ctx.complete(true, 140);
        }
      } else {
        whiffCooldown = 0.26;
        takoSpring.impulse(-4);
        ctx.sound.bonk();
        ctx.juice.popWord(pizzaFrac < zoneFrac ? 'TOO EARLY!' : 'WHIFF!', ctx.w * 0.5, ctx.h * zoneFrac - 30, ctx.palette.magenta, 26);
      }
    }

    return {
      _debugState: () => {
        const phys = currentPhysics();
        return {
          pizzaFrac,
          zoneFrac,
          windowFrac: phys.windowFrac,
          pizzaVFrac,
          whiffCooldown,
          inZone: !done && whiffCooldown <= 0 && Math.abs(pizzaFrac - zoneFrac) <= phys.windowFrac && pizzaVFrac >= -0.15,
          tosses,
          goal: p.goal,
          done,
          won,
        };
      },
      onPointerDown() { tryToss(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') tryToss(); },
      update(dt) {
        takoSpring.step(dt);
        if (whiffCooldown > 0) whiffCooldown = Math.max(0, whiffCooldown - dt);
        if (done) return;
        const phys = currentPhysics();
        pizzaVFrac += phys.gravFrac * dt;
        pizzaFrac += pizzaVFrac * dt;
        if (pizzaFrac < 0.11) {
          pizzaFrac = 0.11;
          if (pizzaVFrac < 0) pizzaVFrac = 0;
        }
        pizzaRot += (6 + tosses * 2.2) * dt;

        if (pizzaFrac > 0.86) {
          done = true;
          won = false;
          ctx.sound.bonk();
          ctx.juice.punch(0, 14, 0.1, 16);
          ctx.juice.popWord('FLOOR PIZZA!!', ctx.w * 0.5, ctx.h * 0.56, ctx.palette.magenta, 34);
          ctx.complete(false, 0);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const phys = currentPhysics();
        const zoneY = h * zoneFrac;
        const pizzaY = h * pizzaFrac;
        const locked = whiffCooldown > 0;
        const inZone = !done && !locked && Math.abs(pizzaFrac - zoneFrac) <= phys.windowFrac && pizzaVFrac >= -0.15;

        const vpX = w * 0.5;
        const vpY = h * 0.15;
        const boxW = w * 0.44;
        const boxH = h * 0.15;
        const cx0 = vpX - boxW * 0.5;
        const cy0 = vpY - boxH * 0.5;
        const cx1 = vpX + boxW * 0.5;
        const cy1 = vpY + boxH * 0.5;

        // 1. WORM'S-EYE WOOD-FIRED PIZZERIA CEILING VAULT & CONVERGING BRICK WALLS!
        g.save();
        const bgGrad = g.createRadialGradient(vpX, vpY, 18, vpX, vpY, Math.max(w, h) * 0.85);
        bgGrad.addColorStop(0, '#FEF3C7');
        bgGrad.addColorStop(0.45, '#FDE68A');
        bgGrad.addColorStop(1, '#F59E0B');
        g.fillStyle = bgGrad;
        g.fillRect(0, 0, w, h);

        // Converging Tuscan red-brick side walls looking steeply UPWARD!
        for (const side of [-1, 1]) {
          const ex = side < 0 ? 0 : w;
          const ix = side < 0 ? cx0 : cx1;
          const wGrad = g.createLinearGradient(ex, h * 0.5, ix, vpY);
          wGrad.addColorStop(0, '#7C2D12');
          wGrad.addColorStop(0.55, '#B45309');
          wGrad.addColorStop(1, '#D97706');
          g.fillStyle = wGrad;
          g.beginPath();
          g.moveTo(ex, 0); g.lineTo(ix, cy0); g.lineTo(ix, cy1); g.lineTo(ex, h);
          g.closePath();
          g.fill();

          // True perspective Tuscan brick blocks & mortar joints climbing up the side walls!
          g.strokeStyle = 'rgba(67, 20, 7, 0.42)';
          g.lineWidth = 2.4;
          const rows = 8;
          for (let r = 1; r < rows; r++) {
            const f = r / rows;
            const yOut = h * f;
            const yIn = cy0 + (cy1 - cy0) * f;
            g.beginPath(); g.moveTo(ex, yOut); g.lineTo(ix, yIn); g.stroke();
            // Staggered brick accent blocks along the perspective course
            const d0 = (r % 2 === 0) ? 0.18 : 0.44;
            const d1 = d0 + 0.30;
            const yNextOut = h * ((r + 1) / rows);
            const yNextIn = cy0 + (cy1 - cy0) * ((r + 1) / rows);
            const x0 = ex + (ix - ex) * d0;
            const x1 = ex + (ix - ex) * d1;
            const y00 = yOut + (yIn - yOut) * d0;
            const y01 = yOut + (yIn - yOut) * d1;
            const y10 = yNextOut + (yNextIn - yNextOut) * d0;
            const y11 = yNextOut + (yNextIn - yNextOut) * d1;
            g.fillStyle = r % 2 === 0 ? 'rgba(154, 52, 18, 0.55)' : 'rgba(217, 119, 6, 0.45)';
            g.beginPath(); g.moveTo(x0, y00); g.lineTo(x1, y01); g.lineTo(x1, y11); g.lineTo(x0, y10); g.closePath(); g.fill();
          }

          // Heavy dark timber corner rafters converging toward the ceiling skylight!
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 9;
          g.beginPath();
          g.moveTo(ex, 0); g.lineTo(ix, cy0);
          g.moveTo(ex, h); g.lineTo(ix, cy1);
          g.stroke();
          g.strokeStyle = '#78350F';
          g.lineWidth = 4;
          g.stroke();
        }

        // Converging Vaulted Timber Ceiling Cross-Beams stepping up toward the skylight!
        for (let rb = 1; rb <= 4; rb++) {
          const d = Math.pow(rb / 5, 1.35);
          const ry = cy1 + (h - cy1) * d;
          const rxL = cx0 + (0 - cx0) * d;
          const rxR = cx1 + (w - cx1) * d;
          g.strokeStyle = 'rgba(120, 53, 15, 0.24)';
          g.lineWidth = 4 + d * 6;
          g.beginPath(); g.moveTo(rxL, ry); g.lineTo(rxR, ry); g.stroke();
        }

        // Exposed Overhead Timber Rafters & Starry Night Pizzeria Skylight Cupola at Vanishing Point!
        g.fillStyle = '#3B1D0A';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.fillRect(cx0, cy0, boxW, boxH);
        g.strokeRect(cx0, cy0, boxW, boxH);
        const skyGrad = g.createLinearGradient(vpX, cy0, vpX, cy1);
        skyGrad.addColorStop(0, '#1E1B4B');
        skyGrad.addColorStop(1, '#581C87');
        g.fillStyle = skyGrad;
        g.fillRect(cx0 + 8, cy0 + 8, boxW - 16, boxH - 16);
        // Twinkling night stars & crescent moon inside the overhead skylight!
        g.fillStyle = '#FEF08A';
        g.beginPath(); g.arc(cx0 + boxW * 0.28, cy0 + boxH * 0.34, 9, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#2E1065';
        g.beginPath(); g.arc(cx0 + boxW * 0.31, cy0 + boxH * 0.31, 8, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#FFFFFF';
        for (const [fx, fy] of [[0.68, 0.30], [0.80, 0.52], [0.24, 0.74], [0.64, 0.72]]) {
          g.beginPath(); g.arc(cx0 + boxW * fx, cy0 + boxH * fy, 2.2, 0, Math.PI * 2); g.fill();
        }
        // Timber skylight cross-beams
        g.strokeStyle = '#78350F';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(vpX, cy0 + 6); g.lineTo(vpX, cy1 - 6);
        g.moveTo(cx0 + 6, vpY); g.lineTo(cx1 - 6, vpY);
        g.stroke();

        // Warm hanging Edison pizzeria bulbs at upper corners!
        for (const side of [-1, 1]) {
          const lx = vpX + side * (w * 0.34);
          const ly = h * 0.14;
          const glow = g.createRadialGradient(lx, ly + 8, 4, lx, ly + 8, 44);
          glow.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
          glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
          g.fillStyle = glow;
          g.beginPath(); g.arc(lx, ly + 8, 44, 0, Math.PI * 2); g.fill();
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, ly - 6); g.stroke();
          g.fillStyle = '#FEF08A';
          g.beginPath(); g.arc(lx, ly + 4, 11, 0, Math.PI * 2); g.fill(); g.stroke();
          g.fillStyle = '#DC2626';
          g.beginPath(); g.arc(lx, ly - 3, 15, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
        }

        // Diegetic Pizza-Slice Order Plaque pinned to upper timber beam (Zero text pills!)
        const pipGap = 30;
        const plW = Math.max(92, p.goal * pipGap + 24);
        g.fillStyle = '#1E1B2E';
        g.strokeStyle = '#FACC15';
        g.lineWidth = 3;
        g.beginPath(); g.roundRect(vpX - plW * 0.5, 8, plW, 26, 8); g.fill(); g.stroke();
        const pipStartX = vpX - ((p.goal - 1) * pipGap) * 0.5;
        for (let i = 0; i < p.goal; i++) {
          const donePip = i < tosses;
          const px = pipStartX + i * pipGap;
          g.fillStyle = donePip ? '#FACC15' : '#3B234A';
          g.strokeStyle = donePip ? ctx.palette.ink : '#FDE68A';
          g.lineWidth = 2.2;
          g.beginPath();
          g.moveTo(px, 13); g.lineTo(px + 9, 29); g.lineTo(px - 9, 29);
          g.closePath();
          g.fill(); g.stroke();
        }
        g.restore();

        // 2. HIGH-CONTRAST GLOWING CATCH HALO AT EXACT ZONE DEPTH!
        const ringRx = Math.min(108, w * 0.29);
        const ringH = Math.max(24, Math.min(50, h * phys.windowFrac * 0.58));
        g.save();
        g.fillStyle = inZone ? 'rgba(46, 232, 158, 0.26)' : 'rgba(18, 16, 26, 0.10)';
        g.beginPath(); g.ellipse(vpX, zoneY, ringRx, ringH, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = inZone ? 12 : 9;
        g.setLineDash([12, 8]);
        g.beginPath(); g.ellipse(vpX, zoneY, ringRx, ringH, 0, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = locked ? '#FF2E88' : inZone ? '#2EE89E' : isQuickArc ? '#FF2E88' : '#22D3EE';
        g.lineWidth = inZone ? 6.5 : 4.5;
        g.stroke();
        g.setLineDash([]);
        g.restore();

        // 3. Z-FORESHORTENED SPINNING PEPPERONI PIZZA (Shrinks up at rafters, looms HUGE near lens!)
        const depthNorm = Math.max(0, Math.min(1, (pizzaFrac - 0.11) / (0.78 - 0.11)));
        const zScale = 0.52 + depthNorm * 0.78; // 0.52x high near ceiling -> 1.30x huge right at lens!
        const stretch = 1 + Math.min(0.22, Math.abs(pizzaVFrac) * 0.10);
        const pSize = Math.min(144, w * 0.34) * zScale;

        // Soft cast shadow projected onto the catch halo below as the pizza plummets!
        CINE.drawGroundedShadow(g, vpX, zoneY + 8, pSize * 0.42, pSize * 0.12, 0.14 + depthNorm * 0.24);
        ctx.drawProp(g, 'pizza', vpX, pizzaY, pSize * stretch, (pSize * 0.78) / stretch + 8, pizzaRot);

        // 4. FOREGROUND POV FLOUR-DUSTED CHEF TAKO TENTACLES EXTENDING CLEANLY OFF BOTTOM EDGES!
        const ts = takoSpring.v;
        const liftY = (ts - 1) * -46 + (locked ? 18 : 0);
        g.save();
        for (const side of [-1, 1]) {
          const baseX = vpX + side * (w * 0.44);
          const baseY = h + 34;
          const tipX = vpX + side * (w * 0.21);
          const tipY = zoneY + 56 + liftY + Math.sin(t * 7 + side) * 5;
          const ctrlX = vpX + side * (w * 0.36);
          const ctrlY = h * 0.86 + liftY * 0.5;

          // Bold ink + vibrant coral-orange octopus tentacle arm curving cleanly off bottom corners!
          g.lineCap = 'round';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 44;
          g.beginPath(); g.moveTo(baseX, baseY); g.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY); g.stroke();
          g.strokeStyle = '#FF5A36';
          g.lineWidth = 34;
          g.stroke();

          // Cream octopus suction cups running along inner edge of each POV tentacle!
          g.fillStyle = '#FFE4C4';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          for (let s = 1; s <= 4; s++) {
            const u = s / 5;
            const inv = 1 - u;
            const sx = inv * inv * baseX + 2 * inv * u * ctrlX + u * u * tipX - side * 12;
            const sy = inv * inv * baseY + 2 * inv * u * ctrlY + u * u * tipY - 4;
            g.beginPath(); g.ellipse(sx, sy, 8.5, 6, side * 0.4, 0, Math.PI * 2); g.fill(); g.stroke();
          }

          // White chef-jacket pleated cuff wrapping the tentacle base near bottom frame!
          g.fillStyle = '#FFFDF7';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.save();
          g.translate(baseX - side * 16, h - 18);
          g.rotate(side * -0.42);
          g.beginPath(); g.roundRect(-28, -14, 56, 26, 8); g.fill(); g.stroke();
          g.fillStyle = '#16A34A';
          g.fillRect(-24, -4, 48, 5);
          g.fillStyle = '#DC2626';
          g.fillRect(-24, 3, 48, 5);
          g.restore();

          // Flour dusting highlight on tentacle tips!
          g.fillStyle = 'rgba(255, 255, 255, 0.55)';
          g.beginPath(); g.arc(tipX, tipY, 13, 0, Math.PI * 2); g.fill();
        }
        g.restore();

        if (locked || (done && !won)) {
          CINE.drawDangerVignette(g, w, h, done && !won ? 0.72 : 0.35);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(tosses >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
