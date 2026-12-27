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
    function getWasherCenter(w, h) {
      return { cx: w * 0.5, cy: h * 0.56, r: Math.min(w, h) * 0.21 };
    }

    const initWasher = getWasherCenter(ctx.w || 760, ctx.h || 480);
    const tentacles = angles.map((baseAng, idx) => ({
      id: idx,
      baseAng,
      curAng: baseAng,
      pull: 0,
      freed: false,
      grabbed: false,
      wigglePhase: idx * 1.9,
      tipX: initWasher.cx + Math.cos(baseAng) * (initWasher.r + 36),
      tipY: initWasher.cy + Math.sin(baseAng) * (initWasher.r + 36),
      dragX: 0,
      dragY: 0,
    }));

    let activeTentacle = null;
    let freedCount = 0;
    let done = false;
    let surgeTimer = 1.45;
    let surgeActive = 0;
    const flyingSocks = [];
    const washerSpring = ctx.spring(1, 300, 12);

    function getPullNeeded(w, h, r) {
      const raw = Math.max(r + 76, Math.min(w, h) * 0.38);
      return Math.min(raw, w * 0.40);
    }

    function spawnSock(x, y) {
      const cols = [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan, ctx.palette.mint];
      const ang = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
      const spd = 210 + Math.random() * 180;
      flyingSocks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 80,
        rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 14,
        color: cols[flyingSocks.length % cols.length],
      });
    }

    function releaseTentacle(ten, w, h) {
      if (ten.freed) return;
      ten.freed = true;
      ten.grabbed = false;
      activeTentacle = null;
      freedCount++;
      washerSpring.impulse(8.5);
      spawnSock(ten.tipX, ten.tipY);
      ctx.sound.yank();
      ctx.juice.hitstop(0.055);
      ctx.juice.punch(Math.cos(ten.curAng) * 14, Math.sin(ten.curAng) * 14, 0.08, 12);
      ctx.juice.burst(ten.tipX, ten.tipY, {
        count: 18,
        shape: 'bubble',
        colors: [ctx.palette.cyan, '#FFFFFF', ctx.palette.magenta],
        speed: 270,
        size: 12,
      });
      ctx.juice.popWord(ctx.words.yank[freedCount % ctx.words.yank.length], ten.tipX, ten.tipY - 12, ctx.palette.cyan, 30);
      ctx.progress((freedCount / count) * 100);

      if (freedCount >= count && !done) {
        done = true;
        for (let k = 0; k < 6; k++) spawnSock(w * 0.5, h * 0.52);
        ctx.sound.boing();
        ctx.juice.mangaFlash(3, ctx.palette.cyan);
        ctx.juice.burst(w * 0.5, h * 0.45, { count: 26, shape: 'bubble', colors: [ctx.palette.cyan, '#FFFFFF', ctx.palette.yellow], speed: 320, size: 13 });
        ctx.juice.popWord('FREED!! 🐙', w * 0.5, h * 0.28, ctx.palette.mint, 40);
        ctx.complete(true, 135);
      }
    }

    return {
      _debugState: () => ({ tentacles, freedCount, count, surgeActive, done }),
      onPointerDown(x, y) {
        if (done) return;
        let best = null;
        let bestD = 82;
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
          best.dragX = x;
          best.dragY = y;
          ctx.sound.pop(1.0);
        }
      },
      onPointerMove(x, y, _dx, _dy, down) {
        if (!down || !activeTentacle || done) return;
        activeTentacle.dragX = x;
        activeTentacle.dragY = y;
        const { cx, cy, r } = getWasherCenter(ctx.w, ctx.h);
        const drumCy = cy + 18;
        const dist = Math.hypot(x - cx, y - drumCy);
        const pullNeeded = getPullNeeded(ctx.w, ctx.h, r);
        const startDist = r + 20;
        activeTentacle.pull = Math.max(0, Math.min(1, (dist - startDist) / Math.max(36, pullNeeded - startDist)));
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
      update(dt, _t, w, h) {
        washerSpring.step(dt);
        for (const sk of flyingSocks) {
          sk.vy += 680 * dt;
          sk.x += sk.vx * dt;
          sk.y += sk.vy * dt;
          sk.rot += sk.vrot * dt;
        }
        if (!done) {
          if (surgeActive > 0) {
            surgeActive = Math.max(0, surgeActive - dt);
          } else {
            surgeTimer -= dt;
            if (surgeTimer <= 0) {
              surgeActive = 0.55;
              surgeTimer = 1.65;
              washerSpring.impulse(6);
              ctx.sound.tick();
            }
          }
        }
        const { cx, cy } = getWasherCenter(w || ctx.w, h || ctx.h);
        const drumCy = cy + 18;
        const retractBoost = surgeActive > 0 ? 1.55 : 1.0;
        for (const ten of tentacles) {
          if (ten.freed) continue;
          if (ten.grabbed) {
            const targetAng = Math.atan2(ten.dragY - drumCy, ten.dragX - cx);
            let diff = targetAng - ten.curAng;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            ten.curAng += diff * Math.min(1, dt * 14);
          } else {
            ten.pull = Math.max(0, ten.pull - dt * pCfg.retractRate * retractBoost);
            let diff = ten.baseAng - ten.curAng;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            ten.curAng += diff * Math.min(1, dt * 8);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawLaundromat(g, w, h, t);

        const { cx, cy, r } = getWasherCenter(w, h);
        const pullNeeded = getPullNeeded(w, h, r);
        const ws = washerSpring.v;
        const surgeMul = surgeActive > 0 ? 2.2 : 1.0;
        const vibX = done ? 0 : Math.sin(t * 48) * 3.5 * surgeMul;
        const vibY = done ? 0 : Math.cos(t * 42) * 2.5 * surgeMul;

        // Top comic progress pill
        ctx.scenes.drawComicPill(
          g,
          done ? 'TAKO IS FREE!! 🐙' : surgeActive > 0 ? '🌀 TURBO SPIN SURGE!!' : `YANK TENTACLES: ${freedCount}/${count}`,
          w * 0.5,
          30,
          done ? ctx.palette.mint : surgeActive > 0 ? ctx.palette.cyan : ctx.palette.yellow,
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
        const drumCy = cy + 18;
        const restLen = Math.min(r + 44, pullNeeded - 22);
        const stretchSpan = Math.max(32, pullNeeded - restLen + 10);
        for (const ten of tentacles) {
          if (ten.freed) continue;
          const wig = Math.sin(t * pCfg.wiggleSpeed + ten.wigglePhase) * (ten.grabbed ? 0.05 : 0.24);
          const ang = ten.curAng + wig;
          const baseLen = restLen + ten.pull * stretchSpan;
          const sx = cx + Math.cos(ten.baseAng) * (r * 0.88);
          const sy = drumCy + Math.sin(ten.baseAng) * (r * 0.88);
          let tx = cx + Math.cos(ang) * baseLen;
          let ty = drumCy + Math.sin(ang) * baseLen;
          if (ten.grabbed) {
            // Smoothly pull tip toward the player's finger while keeping anchored to drum
            const fdx = ten.dragX - cx;
            const fdy = ten.dragY - drumCy;
            const fDist = Math.max(restLen * 0.85, Math.min(pullNeeded + 12, Math.hypot(fdx, fdy)));
            const fx = cx + Math.cos(Math.atan2(fdy, fdx)) * fDist;
            const fy = drumCy + Math.sin(Math.atan2(fdy, fdx)) * fDist;
            tx = tx * 0.25 + fx * 0.75;
            ty = ty * 0.25 + fy * 0.75;
          }
          const bendCtrlDist = r * 0.9 + (baseLen - r * 0.88) * 0.45;
          const midX = cx + Math.cos(ten.baseAng) * bendCtrlDist + Math.cos(ang + 1.57) * (14 * (1 - ten.pull * 0.7));
          const midY = drumCy + Math.sin(ten.baseAng) * bendCtrlDist + Math.sin(ang + 1.57) * (14 * (1 - ten.pull * 0.7));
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

          g.strokeStyle = ten.pull > 0.7 ? ctx.palette.yellow : '#FF5E6C';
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

          // Pulsing grab handle ring at tip
          const pulse = 1 + Math.sin(t * 10 + ten.id) * 0.14;
          g.strokeStyle = ten.grabbed ? ctx.palette.yellow : ctx.palette.cyan;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(tx, ty, 22 * pulse, 0, Math.PI * 2);
          g.stroke();

          // Animated outward chevrons (») showing pull direction!
          const outAng = Math.atan2(ty - drumCy, tx - cx);
          for (let c = 0; c < 2; c++) {
            const phase = (t * 2.8 + c * 0.5 + ten.id * 0.17) % 1;
            const chevDist = 28 + phase * 24;
            const cxPos = tx + Math.cos(outAng) * chevDist;
            const cyPos = ty + Math.sin(outAng) * chevDist;
            g.save();
            g.translate(cxPos, cyPos);
            g.rotate(outAng);
            g.globalAlpha = Math.sin(phase * Math.PI) * 0.95;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 6;
            g.lineCap = 'round';
            g.lineJoin = 'round';
            g.beginPath();
            g.moveTo(-6, -8);
            g.lineTo(4, 0);
            g.lineTo(-6, 8);
            g.stroke();
            g.strokeStyle = ten.grabbed ? ctx.palette.yellow : ctx.palette.cyan;
            g.lineWidth = 3;
            g.stroke();
            g.restore();
          }
          g.restore();
        }

        // Flying cartoon socks erupting out of the washer!
        for (const sk of flyingSocks) {
          g.save();
          g.translate(sk.x, sk.y);
          g.rotate(sk.rot);
          g.fillStyle = sk.color;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.roundRect(-8, -15, 16, 24, 5);
          g.roundRect(-8, 2, 24, 12, 5);
          g.fill();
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
