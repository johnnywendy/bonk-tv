import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 03: SPIN CYCLE YANK! ("YANK IT!")
 * Chef Tako is trapped spinning inside a runaway laundromat washer!
 * Grab & drag all wriggling tentacles outward to yank him free!
 */
const scalingSpec = {
  id: 'octopus-spin',
  control: 'pull',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      count: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      retractRate: DS.lerpLvl(l, 2.2, 4.4),
      wiggleSpeed: DS.lerpLvl(l, 7.5, 14.5),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).count * 0.32;
  },
};

export const octopusSpin = {
  id: 'octopus-spin',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const count = pCfg.count;
    const angles = Array.from({ length: count }, (_, i) => -2.55 + (i / Math.max(1, count - 1)) * 5.0);
    const tentacles = angles.map((baseAng, idx) => ({
      id: idx,
      baseAng,
      pull: 0,
      freed: false,
      grabbed: false,
      wigglePhase: idx * 1.9,
      tipX: 0,
      tipY: 0,
    }));

    let activeTentacle = null;
    let freedCount = 0;
    let done = false;
    const washerSpring = ctx.spring(1, 300, 12);

    function getWasherCenter(w, h) {
      return { cx: w * 0.5, cy: h * 0.56, r: Math.min(w, h) * 0.21 };
    }

    function releaseTentacle(ten, w, h) {
      if (ten.freed) return;
      ten.freed = true;
      ten.grabbed = false;
      activeTentacle = null;
      freedCount++;
      washerSpring.impulse(7);
      ctx.sound.yank();
      ctx.juice.hitstop(0.055);
      ctx.juice.punch(Math.cos(ten.baseAng) * 14, Math.sin(ten.baseAng) * 14, 0.08, 12);
      ctx.juice.burst(ten.tipX, ten.tipY, {
        count: 16,
        shape: 'bubble',
        colors: [ctx.palette.cyan, '#FFFFFF', ctx.palette.magenta],
        speed: 260,
        size: 12,
      });
      ctx.juice.popWord(ctx.words.yank[freedCount % ctx.words.yank.length], ten.tipX, ten.tipY - 12, ctx.palette.cyan, 30);
      ctx.progress((freedCount / count) * 100);

      if (freedCount >= count && !done) {
        done = true;
        ctx.sound.boing();
        ctx.juice.mangaFlash(3, ctx.palette.cyan);
        ctx.juice.popWord('FREED!!', w * 0.5, h * 0.28, ctx.palette.mint, 40);
        ctx.complete(true, 130);
      }
    }

    return {
      _debugState: () => ({ tentacles, freedCount, count, done }),
      onPointerDown(x, y) {
        if (done) return;
        let best = null;
        let bestD = 78;
        for (const ten of tentacles) {
          if (ten.freed) continue;
          const d = Math.hypot(x - ten.tipX, y - ten.tipY);
          if (d < bestD) {
            bestD = d;
            best = ten;
          }
        }
        if (best) {
          activeTentacle = best;
          best.grabbed = true;
          ctx.sound.pop(1.0);
        }
      },
      onPointerMove(x, y, _dx, _dy, down) {
        if (!down || !activeTentacle || done) return;
        const { cx, cy, r } = getWasherCenter(ctx.w, ctx.h);
        const dist = Math.hypot(x - cx, y - cy);
        const pullNeeded = Math.max(r + 88, Math.min(ctx.w, ctx.h) * 0.38);
        activeTentacle.pull = Math.max(0, Math.min(1, (dist - (r + 22)) / Math.max(40, pullNeeded - (r + 22))));
        if (activeTentacle.pull >= 0.95) {
          releaseTentacle(activeTentacle, ctx.w, ctx.h);
        }
      },
      onPointerUp() {
        if (activeTentacle && !activeTentacle.freed) {
          activeTentacle.grabbed = false;
        }
        activeTentacle = null;
      },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          const next = tentacles.find((t) => !t.freed);
          if (next) releaseTentacle(next, ctx.w, ctx.h);
        }
      },
      update(dt) {
        washerSpring.step(dt);
        for (const ten of tentacles) {
          if (!ten.grabbed && !ten.freed) {
            ten.pull = Math.max(0, ten.pull - dt * pCfg.retractRate);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawLaundromat(g, w, h, t);

        const { cx, cy, r } = getWasherCenter(w, h);
        const ws = washerSpring.v;
        const vibX = done ? 0 : Math.sin(t * 48) * 3.5;
        const vibY = done ? 0 : Math.cos(t * 42) * 2.5;

        // Top comic progress pill
        ctx.scenes.drawComicPill(
          g,
          done ? 'TAKO IS FREE!!' : `YANK TENTACLES: ${freedCount}/${count}`,
          w * 0.5,
          30,
          done ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          15
        );

        // Retro Cel-Shaded Chrome Washing Machine Chassis
        const boxW = r * 2.55;
        const boxH = r * 2.75;
        g.save();
        g.translate(cx + vibX, cy + vibY);
        g.scale(1 + (ws - 1) * 0.1, 1 - (ws - 1) * 0.1);

        // Hard comic shadow
        g.fillStyle = ctx.palette.ink;
        g.beginPath();
        g.roundRect(-boxW / 2 + 8, -boxH / 2 + 8, boxW, boxH, 20);
        g.fill();

        // Main pastel-white cabinet
        g.fillStyle = '#FFF6E5';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 20);
        g.fill();
        g.stroke();

        // Control strip along top of washer
        g.fillStyle = '#2A1E47';
        g.beginPath();
        g.roundRect(-boxW / 2 + 10, -boxH / 2 + 10, boxW - 20, 34, 10);
        g.fill();
        g.stroke();
        // Dial + glowing turbo LEDs
        g.fillStyle = ctx.palette.cyan;
        g.beginPath();
        g.arc(-boxW / 2 + 34, -boxH / 2 + 27, 10, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = Math.sin(t * 14) > 0 ? ctx.palette.magenta : ctx.palette.yellow;
        g.beginPath();
        g.arc(boxW / 2 - 30, -boxH / 2 + 27, 7, 0, Math.PI * 2);
        g.fill();

        // Glass porthole drum
        const drumY = 18;
        g.save();
        g.beginPath();
        g.arc(0, drumY, r * 0.94, 0, Math.PI * 2);
        g.clip();
        g.fillStyle = '#146B8C';
        g.fillRect(-r, drumY - r, r * 2, r * 2);
        // Spinning soapy water vortex
        g.save();
        g.translate(0, drumY);
        g.rotate(t * (done ? 1 : 9));
        for (let i = 0; i < 6; i++) {
          g.rotate(Math.PI / 3);
          g.fillStyle = 'rgba(255, 255, 255, 0.32)';
          g.beginPath();
          g.arc(r * 0.48, 0, r * 0.34, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();

        // Chef Tako spinning inside the porthole until freed!
        if (!done) {
          ctx.drawPuppet(g, 'octopus', 'panic', 0, drumY, r * 1.45, {
            rot: t * 5.2,
          });
        }
        g.restore();

        // Chrome porthole bezel ring
        g.strokeStyle = '#DCE6F2';
        g.lineWidth = 14;
        g.beginPath();
        g.arc(0, drumY, r * 0.95, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(0, drumY, r * 1.03, 0, Math.PI * 2);
        g.stroke();
        g.beginPath();
        g.arc(0, drumY, r * 0.86, 0, Math.PI * 2);
        g.stroke();

        g.restore();

        // When freed, Chef Tako pops triumphantly out on top of the washer!
        if (done) {
          ctx.drawPuppet(g, 'octopus', 'hyped', cx, cy - boxH * 0.56, 138, {
            bob: -Math.abs(Math.sin(t * 10)) * 16,
            armWave: t * 14,
            speech: 'SO DIZZY!!',
            speechSide: 'right',
          });
        }

        // Articulated wriggling suction-cupped tentacles to grab & yank!
        for (const ten of tentacles) {
          if (ten.freed) continue;
          const wig = Math.sin(t * pCfg.wiggleSpeed + ten.wigglePhase) * (ten.grabbed ? 0.08 : 0.28);
          const ang = ten.baseAng + wig;
          const baseLen = r + 52 + ten.pull * 76;
          const sx = cx + Math.cos(ten.baseAng) * (r * 0.88);
          const sy = cy + 18 + Math.sin(ten.baseAng) * (r * 0.88);
          const tx = cx + Math.cos(ang) * baseLen;
          const ty = cy + 18 + Math.sin(ang) * baseLen;
          const midX = (sx + tx) / 2 + Math.cos(ang + 1.57) * (18 * (1 - ten.pull * 0.7));
          const midY = (sy + ty) / 2 + Math.sin(ang + 1.57) * (18 * (1 - ten.pull * 0.7));
          ten.tipX = tx;
          ten.tipY = ty;

          // Thick ink outline tentacle curve
          g.save();
          g.lineCap = 'round';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 30 - ten.pull * 6;
          g.beginPath();
          g.moveTo(sx, sy);
          g.quadraticCurveTo(midX, midY, tx, ty);
          g.stroke();

          g.strokeStyle = '#FF5E6C';
          g.lineWidth = 20 - ten.pull * 5;
          g.stroke();

          // Cute cel-shaded suction cups along tentacle!
          for (let k = 0.35; k <= 0.82; k += 0.23) {
            const px = (1 - k) * (1 - k) * sx + 2 * (1 - k) * k * midX + k * k * tx;
            const py = (1 - k) * (1 - k) * sy + 2 * (1 - k) * k * midY + k * k * ty;
            g.fillStyle = '#FFD0D6';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(px, py, 6, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }

          // Pulsing outward arrow + grab handle ring at tip
          const pulse = 1 + Math.sin(t * 10 + ten.id) * 0.14;
          g.strokeStyle = ten.grabbed ? ctx.palette.yellow : ctx.palette.cyan;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(tx, ty, 24 * pulse, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }

        if (!done) {
          ctx.scenes.drawCelText(g, 'GRAB & PULL TENTACLES OUT!', w * 0.5, h * 0.92, 16, ctx.palette.yellow);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(freedCount >= count, 0);
        }
      },
      destroy() {},
    };
  },
};
