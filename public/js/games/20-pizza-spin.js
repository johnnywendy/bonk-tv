import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 20: DOUGH TOSS! ("TOSS IT!") — Rhythm Gravity Toss
 * Chef Tako tosses a giant stretchy pepperoni pizza skyward!
 * Tap right when it drops into the glowing catch ring above Tako's hands!
 * Rebalanced v4: Viewport-height normalized arc (ALWAYS peaks visibly at 16-22% top of screen!),
 * calibrated timing windows (340ms LVL 1 -> 200ms LVL 5 -> 130ms LVL 10), and variable-arc dough at LVL 8-10!
 */
const scalingSpec = {
  id: 'pizza-spin',
  control: 'rhythm-toss',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [2, 2, 3, 3, 3, 4, 4, 4, 5, 5]),
      arcHalfSec: DS.lerpLvl(l, 0.72, 0.31), // half-arc duration (peak to catch ring)
      windowSec: DS.lerpLvl(l, 0.34, 0.14), // generous 340ms at LVL 1 -> crisp 140ms at LVL 10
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
    // Normalized vertical coordinates (0 = top, 1 = bottom) so mobile & desktop behave identically!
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
      const impactSpeed = gravFrac * halfSec; // normalized height/sec at catch ring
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
        // Decide next toss arc (Kaizo twist at LVL 8-10 alternates high-arc vs quick-arc!)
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
        // Clamp visual peak strictly inside viewport!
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
        ctx.scenes.drawPizzeria(g, w, h, t);

        const phys = currentPhysics();
        const zoneY = h * zoneFrac;
        const pizzaY = h * pizzaFrac;
        const locked = whiffCooldown > 0;
        const inZone = !done && !locked && Math.abs(pizzaFrac - zoneFrac) <= phys.windowFrac && pizzaVFrac >= -0.15;

        ctx.scenes.drawComicPill(
          g,
          won ? 'PIZZA MASTER!!' : done ? 'DROPPED THE PIE!' : `TOSSES: ${tosses} / ${p.goal}${isQuickArc ? ' • ⚡FAST!' : ''}`,
          w * 0.5,
          30,
          won ? ctx.palette.mint : inZone ? ctx.palette.mint : isQuickArc ? ctx.palette.magenta : ctx.palette.yellow,
          isQuickArc && !inZone ? ctx.palette.cream : ctx.palette.ink,
          15
        );

        // Glowing golden catch ring (height reflects real catch zone!)
        const ringH = Math.max(22, Math.min(48, h * phys.windowFrac * 0.55));
        g.save();
        g.strokeStyle = locked ? 'rgba(255, 46, 136, 0.65)' : inZone ? ctx.palette.mint : isQuickArc ? ctx.palette.magenta : ctx.palette.yellow;
        g.lineWidth = inZone ? 7 : 4;
        g.setLineDash([10, 8]);
        g.beginPath();
        g.ellipse(w * 0.5, zoneY, Math.min(96, w * 0.25), ringH, 0, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        if (inZone) {
          ctx.scenes.drawComicPill(g, 'TAP NOW!!', Math.min(w - 64, w * 0.5 + 106), zoneY, ctx.palette.mint, ctx.palette.ink, 14, 0.06);
        }
        g.restore();

        const ts = takoSpring.v;
        ctx.drawPuppet(g, 'octopus', won ? 'hyped' : done || locked ? 'shocked' : inZone ? 'happy' : 'panic', w * 0.5, h * 0.76, Math.min(144, w * 0.31), {
          sx: 1 + (ts - 1) * 0.14,
          sy: 1 - (ts - 1) * 0.12,
          armWave: t * 14,
        });

        const stretch = 1 + Math.min(0.24, Math.abs(pizzaVFrac) * 0.12);
        const pSize = Math.min(128, w * 0.3);
        ctx.drawProp(g, 'pizza', w * 0.5, pizzaY, pSize * stretch, (pSize * 0.72) / stretch + 10, pizzaRot);

        if (!done) {
          ctx.scenes.drawComicPill(
            g,
            locked ? 'WAIT...' : 'TAP IN GOLD RING!',
            w * 0.5,
            h - 24,
            locked ? ctx.palette.magenta : ctx.palette.yellow,
            locked ? ctx.palette.cream : ctx.palette.ink,
            13
          );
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
