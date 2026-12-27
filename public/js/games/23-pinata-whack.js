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
    let swingPhase = Math.PI * 0.5; // Start at the side, NEVER inside the strike zone!
    const swingSpeed = pCfg.swingSpeed;
    const hitTol = pCfg.hitTol;
    let hitUsedThisPass = false;
    let whiffLockout = 0;
    let batAnim = 0;
    let done = false;
    let won = false;
    const candies = [];
    const pinataSpring = ctx.spring(1, 320, 10);

    function spawnCandyBurst(x, y, count) {
      const cols = [ctx.palette.magenta, ctx.palette.yellow, ctx.palette.cyan, ctx.palette.mint, '#FF6B3D'];
      for (let i = 0; i < count; i++) {
        const a = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
        const spd = 140 + Math.random() * 240;
        candies.push({
          x,
          y,
          vx: Math.cos(a) * spd + (Math.random() - 0.5) * 140,
          vy: Math.sin(a) * spd - 60,
          rot: Math.random() * 6.28,
          vrot: (Math.random() - 0.5) * 14,
          col: cols[i % cols.length],
          life: 1.1 + Math.random() * 0.5,
        });
      }
    }

    function swingBat() {
      if (done || whiffLockout > 0) return;
      batAnim = 1;
      const ang = Math.sin(swingPhase) * 0.9;
      const pivotY = 54;
      const ropeLen = Math.min(220, ctx.h * 0.44);
      const targetY = pivotY + ropeLen;

      if (Math.abs(ang) <= hitTol && !hitUsedThisPass) {
        const isCrit = Math.abs(ang) <= hitTol * 0.36;
        const gain = isCrit && goal >= 3 ? 2 : 1;
        hits = Math.min(goal, hits + gain);
        hitUsedThisPass = true;
        pinataSpring.impulse(isCrit ? 16 : 12);
        ctx.sound.slap();
        ctx.sound.combo(hits * 2 + (isCrit ? 3 : 0));
        ctx.juice.hitstop(isCrit ? 0.08 : 0.055);
        ctx.juice.punch(isCrit ? 18 : 14, -8, 0.09, isCrit ? 18 : 14);
        spawnCandyBurst(ctx.w * 0.5, targetY, hits >= goal ? 30 : isCrit ? 18 : 10);
        ctx.juice.burst(ctx.w * 0.5, targetY, {
          count: isCrit ? 26 : 18,
          shape: 'confetti',
          colors: [ctx.palette.magenta, ctx.palette.yellow, ctx.palette.cyan, ctx.palette.mint],
          speed: isCrit ? 380 : 330,
          size: 13,
        });
        ctx.juice.popWord(
          hits >= goal ? 'CANDY JACKPOT!! 🍬' : isCrit ? 'CRIT SMASH ×2!! 💥' : 'WHACK!!',
          ctx.w * 0.5,
          targetY - 64,
          isCrit ? ctx.palette.mint : ctx.palette.yellow,
          isCrit ? 38 : 34
        );
        ctx.progress((hits / goal) * 100);

        if (hits >= goal) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(4, ctx.palette.yellow);
          ctx.complete(true, isCrit ? 165 : 140);
        }
      } else {
        whiffLockout = 0.28;
        ctx.sound.bonk();
        ctx.juice.punch(-6, 4, 0.03, 7);
        ctx.juice.popWord(hitUsedThisPass ? 'NEXT PASS!' : 'SWISH!!', ctx.w * 0.5, targetY - 40, ctx.palette.magenta, 26);
      }
    }

    return {
      _debugState: () => {
        const ang = Math.sin(swingPhase) * 0.9;
        return {
          ang,
          hitTol,
          hitUsedThisPass,
          whiffLockout,
          inZone: !done && !hitUsedThisPass && whiffLockout <= 0 && Math.abs(ang) <= hitTol,
          hits,
          goal,
          done,
          won,
        };
      },
      onPointerDown() { swingBat(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') swingBat(); },
      update(dt) {
        pinataSpring.step(dt);
        if (batAnim > 0) batAnim = Math.max(0, batAnim - dt * 4.5);
        if (whiffLockout > 0) whiffLockout = Math.max(0, whiffLockout - dt);
        for (let i = candies.length - 1; i >= 0; i--) {
          const c = candies[i];
          c.vy += 680 * dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.rot += c.vrot * dt;
          c.life -= dt;
          if (c.life <= 0) candies.splice(i, 1);
        }
        if (!done) {
          swingPhase += swingSpeed * dt;
          const ang = Math.sin(swingPhase) * 0.9;
          if (hitUsedThisPass && Math.abs(ang) > hitTol * 1.12) {
            hitUsedThisPass = false;
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawVarietyStudio(g, w, h, t, { fever: won });

        const ang = Math.sin(swingPhase) * 0.9;
        const locked = whiffLockout > 0;
        const inZone = !done && !hitUsedThisPass && !locked && Math.abs(ang) <= hitTol;
        const inCrit = inZone && Math.abs(ang) <= hitTol * 0.36;

        ctx.scenes.drawComicPill(
          g,
          won ? 'FIESTA JACKPOT!! 🍬' : inCrit ? '⚡ DEAD-CENTER ×2!! ⚡' : `BASH PIÑATA: ${hits} / ${goal}`,
          w * 0.5,
          30,
          won ? ctx.palette.mint : inZone ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          15
        );

        // Glowing center strike reticle — outer hitTol + inner golden CRIT bullseye!
        const pivotX = w * 0.5;
        const pivotY = 54;
        const ropeLen = Math.min(220, h * 0.44);
        const targetY = pivotY + ropeLen;
        const reticleR = Math.max(36, Math.min(96, Math.sin(hitTol) * ropeLen));

        g.save();
        g.strokeStyle = locked ? 'rgba(255, 46, 136, 0.65)' : inZone ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = inZone ? 7 : 4;
        g.setLineDash([10, 8]);
        g.beginPath();
        g.arc(pivotX, targetY, reticleR, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        // Inner golden sweet-spot bullseye ring
        g.strokeStyle = inCrit ? ctx.palette.yellow : 'rgba(255, 224, 51, 0.45)';
        g.lineWidth = inCrit ? 5 : 2.5;
        g.beginPath();
        g.arc(pivotX, targetY, reticleR * 0.38, 0, Math.PI * 2);
        g.stroke();
        g.restore();

        // Swinging Rope + Fiesta Llama Piñata with progressive cracks!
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
          const pRot = -ang * 0.85;
          ctx.drawProp(g, 'pinata', px, py, 134 * (1 + (ps - 1) * 0.14), 134 * (1 - (ps - 1) * 0.12), pRot);

          // Progressive crack lines across piñata body!
          if (hits > 0) {
            g.save();
            g.translate(px, py);
            g.rotate(pRot);
            const crackPaths = [
              [[-24, -12], [-8, -2], [-14, 14], [2, 24]],
              [[22, -16], [8, -4], [16, 10], [4, 22]],
              [[-6, -30], [2, -14], [-8, 2], [6, 16]],
              [[-28, 8], [-12, 4], [4, 12], [24, 2]],
            ];
            const showCracks = Math.min(crackPaths.length, Math.ceil((hits / Math.max(1, goal - 1)) * crackPaths.length));
            for (let c = 0; c < showCracks; c++) {
              const pts = crackPaths[c];
              g.lineCap = 'round';
              g.lineJoin = 'round';
              g.strokeStyle = ctx.palette.ink;
              g.lineWidth = 5;
              g.beginPath();
              pts.forEach(([cx, cy], idx) => (idx === 0 ? g.moveTo(cx, cy) : g.lineTo(cx, cy)));
              g.stroke();
              g.strokeStyle = '#FFF6E5';
              g.lineWidth = 2;
              g.stroke();
            }
            g.restore();
          }
        }

        // Wrapped Candy Burst Pieces!
        for (const c of candies) {
          g.save();
          g.translate(c.x, c.y);
          g.rotate(c.rot);
          g.fillStyle = c.col;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          // Candy wrapper tails
          g.beginPath();
          g.moveTo(-13, -5);
          g.lineTo(-7, 0);
          g.lineTo(-13, 5);
          g.moveTo(13, -5);
          g.lineTo(7, 0);
          g.lineTo(13, 5);
          g.stroke();
          // Candy center
          g.beginPath();
          g.roundRect(-8, -5, 16, 10, 4);
          g.fill();
          g.stroke();
          g.restore();
        }

        // Banzai the Shiba & Foam Bat anchored cleanly beside targetY (works on portrait phones & desktop!)
        const bx = w < 480 ? Math.max(54, pivotX - reticleR - 56) : w * 0.22;
        const by = Math.min(h * 0.78, targetY + 52);
        ctx.drawPuppet(g, 'shiba', won ? 'hyped' : locked ? 'shocked' : 'smug', bx, by, Math.min(126, w * 0.27), {
          armWave: won ? t * 14 : 0,
        });

        // Foam Bat swing arc aimed right through (pivotX, targetY)
        const batPivotX = bx + 26;
        const batPivotY = targetY + 8;
        const batLen = Math.min(108, Math.max(70, pivotX - batPivotX + 16));
        g.save();
        g.translate(batPivotX, batPivotY);
        g.rotate(-1.05 + batAnim * 2.0);
        g.fillStyle = locked ? ctx.palette.magenta : ctx.palette.cyan;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(0, -10, batLen, 20, 10);
        g.fill();
        g.stroke();
        g.restore();

        if (!done) {
          ctx.scenes.drawCelText(
            g,
            locked ? 'WAIT FOR RECOVER...' : inZone ? '⚡ TAP TO SWING NOW!! ⚡' : 'TIME YOUR TAP IN THE GOLD CIRCLE!',
            w * 0.5,
            h * 0.93,
            15,
            locked ? ctx.palette.magenta : inZone ? ctx.palette.mint : ctx.palette.cream
          );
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
