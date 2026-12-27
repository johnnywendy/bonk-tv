import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 23: PIÑATA BASH! ("SWING IT!") — Pendulum Arc Timing Bash
 * A bright fiesta llama piñata swings wildly on a rope!
 * Tap right as it crosses the glowing center strike reticle to bash it open!
 */
const scalingSpec = {
  id: 'pinata-whack',
  control: 'pendulum',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [2, 2, 3, 3, 3, 4, 4, 4, 5, 5]),
      swingSpeed: DS.lerpLvl(l, 2.5, 6.0),
      hitTol: DS.lerpLvl(l, 0.44, 0.22),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return (p.goal * Math.PI * 0.5) / p.swingSpeed;
  },
};

export const pinataWhack = {
  id: 'pinata-whack',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const goal = pCfg.goal;
    let hits = 0;
    let swingPhase = 0;
    const swingSpeed = pCfg.swingSpeed;
    const hitTol = pCfg.hitTol;
    let batAnim = 0;
    let done = false;
    let won = false;
    const pinataSpring = ctx.spring(1, 320, 10);

    function swingBat() {
      if (done) return;
      batAnim = 1;
      const ang = Math.sin(swingPhase) * 0.9;

      if (Math.abs(ang) <= hitTol) {
        hits++;
        pinataSpring.impulse(12);
        ctx.sound.slap();
        ctx.sound.combo(hits * 2);
        ctx.juice.hitstop(0.055);
        ctx.juice.punch(14, -8, 0.09, 14);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.54, {
          count: 18,
          shape: 'confetti',
          colors: [ctx.palette.magenta, ctx.palette.yellow, ctx.palette.cyan, ctx.palette.mint],
          speed: 330,
          size: 13,
        });
        ctx.juice.popWord(hits >= goal ? 'CANDY BOOM!!' : 'WHACK!!', ctx.w * 0.5, ctx.h * 0.4, ctx.palette.yellow, 34);
        ctx.progress((hits / goal) * 100);

        if (hits >= goal) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.yellow);
          ctx.complete(true, 140);
        }
      } else {
        ctx.sound.bonk();
        ctx.juice.punch(-6, 4, 0.03, 7);
        ctx.juice.popWord('SWISH!!', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 28);
      }
    }

    return {
      _debugState: () => ({ ang: Math.sin(swingPhase) * 0.9, hitTol, inZone: !done && Math.abs(Math.sin(swingPhase) * 0.9) <= hitTol, hits, goal, done, won }),
      onPointerDown() { swingBat(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') swingBat(); },
      update(dt) {
        pinataSpring.step(dt);
        if (batAnim > 0) batAnim = Math.max(0, batAnim - dt * 4.5);
        if (!done) swingPhase += swingSpeed * dt;
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawVarietyStudio(g, w, h, t, { fever: won });

        const ang = Math.sin(swingPhase) * 0.9;
        const inZone = !done && Math.abs(ang) <= hitTol;

        ctx.scenes.drawComicPill(
          g,
          won ? 'FIESTA JACKPOT!!' : `BASH PIÑATA: ${hits} / ${goal}`,
          w * 0.5,
          30,
          won ? ctx.palette.mint : inZone ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          15
        );

        // Glowing center strike reticle!
        const pivotX = w * 0.5;
        const pivotY = 54;
        const ropeLen = Math.min(220, h * 0.46);
        const targetY = pivotY + ropeLen;

        g.save();
        g.strokeStyle = inZone ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = inZone ? 7 : 4;
        g.setLineDash([10, 8]);
        g.beginPath();
        g.arc(pivotX, targetY, 64, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        g.restore();

        // Swinging Rope + Fiesta Llama Piñata!
        if (!won) {
          const px = pivotX + Math.sin(ang) * ropeLen;
          const py = pivotY + Math.cos(ang) * ropeLen;
          g.save();
          g.strokeStyle = ctx.palette.cream;
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(pivotX, pivotY);
          g.lineTo(px, py - 40);
          g.stroke();
          g.restore();

          const ps = pinataSpring.v;
          ctx.drawProp(g, 'pinata', px, py, 134 * (1 + (ps - 1) * 0.14), 134 * (1 - (ps - 1) * 0.12), -ang * 0.85);
        }

        // Banzai the Shiba swinging a giant colorful foam bat on left!
        const bx = w < 480 ? w * 0.18 : w * 0.22;
        const by = h * 0.76;
        ctx.drawPuppet(g, 'shiba', won ? 'hyped' : 'smug', bx, by, Math.min(136, w * 0.28), { armWave: won ? t * 14 : 0 });

        // Foam Bat swing arc
        g.save();
        g.translate(bx + 36, by - 14);
        g.rotate(-1.1 + batAnim * 2.1);
        g.fillStyle = ctx.palette.cyan;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(0, -10, 86, 20, 10);
        g.fill();
        g.stroke();
        g.restore();

        if (!done) {
          ctx.scenes.drawCelText(g, inZone ? '⚡ TAP TO SWING NOW!! ⚡' : 'TIME YOUR TAP IN THE GOLD CIRCLE!', w * 0.5, h * 0.93, 15, inZone ? ctx.palette.mint : ctx.palette.cream);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(hits >= goal, 0);
        }
      },
      destroy() {},
    };
  },
};
