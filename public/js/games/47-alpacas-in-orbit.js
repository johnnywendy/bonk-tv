import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 47: ALPACAS IN ORBIT! ("DODGE ASTEROIDS!")
 * Pilot the chrome Channel 88 Starship through spinning space hazards across 3 lanes!
 * Tap/drag vertical lanes (TOP / MID / LOW) to dodge asteroid donuts & space chickens until docking!
 */
const scalingSpec = {
  id: 'alpacas-in-orbit',
  control: 'space-pilot',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      speedFrac: DS.lerpLvl(l, 0.52, 1.15),
      spawnInterval: DS.lerpLvl(l, 0.96, 0.42),
      perWave: l >= 4 ? 2 : 1,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return Math.max(2.1, DS.computeDurationSec(6000, lvl) - 0.35);
  },
};

const LANE_LABELS = ['TOP', 'MID', 'LOW'];

export const alpacasInOrbit = {
  id: 'alpacas-in-orbit',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let lane = 1; // 0 = top, 1 = mid, 2 = low
    let shipYFrac = 0.52;
    let elapsed = 0;
    const goalSec = Math.max(2.1, (ctx.durationSec || 5.6) - 0.35);
    let spawnT = 0.25;
    let done = false;
    let won = false;
    let hit = false;
    let grazes = 0;
    let crashSpin = 0;
    const hazards = [];

    function laneYFrac(l) { return 0.28 + l * 0.24; }

    function setLaneFromY(y, h) {
      if (done) return;
      const next = y < h * 0.4 ? 0 : y > h * 0.64 ? 2 : 1;
      if (next !== lane) {
        lane = next;
        ctx.sound.pop(1.25);
      }
    }

    return {
      _debugState: () => ({ lane, shipYFrac, hazards, grazes, elapsed, goalSec, done, won }),
      onPointerDown(_x, y) { setLaneFromY(y, ctx.h); },
      onPointerMove(_x, y, _dx, _dy, down) { if (down) setLaneFromY(y, ctx.h); },
      onKeyDown(code) {
        if (done) return;
        if ((code === 'ArrowUp' || code === 'KeyW') && lane > 0) { lane--; ctx.sound.pop(1.3); }
        if ((code === 'ArrowDown' || code === 'KeyS') && lane < 2) { lane++; ctx.sound.pop(1.1); }
      },
      update(dt) {
        if (hit) {
          crashSpin += dt * 11;
          return;
        }
        if (done) return;
        elapsed += dt;
        ctx.progress(Math.min(98, (elapsed / goalSec) * 100));
        shipYFrac += (laneYFrac(lane) - shipYFrac) * Math.min(1, dt * 18);

        spawnT -= dt;
        if (spawnT <= 0 && elapsed < goalSec - 0.5) {
          const openLane = Math.floor(rng() * 3);
          const blocked = [0, 1, 2].filter((l) => l !== openLane);
          for (let i = 0; i < p.perWave; i++) {
            const turbo = p.twist >= 1 && i === 0 && rng() < (p.twist >= 2 ? 0.5 : 0.3);
            hazards.push({
              lane: blocked[i % blocked.length],
              xFrac: 1.08,
              speedMult: turbo ? 1.18 : 1.0,
              turbo,
              grazed: false,
              prop: i % 2 === 0 ? 'rubberChicken' : 'tomato',
            });
          }
          spawnT = p.spawnInterval;
        }

        for (let i = hazards.length - 1; i >= 0; i--) {
          const hz = hazards[i];
          hz.xFrac -= p.speedFrac * (hz.speedMult || 1) * dt;
          const hzYFrac = laneYFrac(hz.lane);
          // Compare collision against actual smooth shipYFrac instead of stale lane int!
          if (Math.abs(hz.xFrac - 0.22) < 0.068 && Math.abs(hzYFrac - shipYFrac) < 0.095) {
            done = true;
            hit = true;
            ctx.sound.cannon();
            ctx.juice.hitstop(0.06);
            ctx.juice.punch(12, 10, 0.1, 14);
            ctx.juice.mangaFlash(2, ctx.palette.magenta);
            ctx.juice.burst(ctx.w * 0.22, ctx.h * shipYFrac, { count: 24, shape: 'star', colors: [ctx.palette.magenta, ctx.palette.yellow, ctx.palette.tangerine], speed: 320, size: 12 });
            ctx.juice.popWord('HULL BREACH!! 🚀', ctx.w * 0.3, ctx.h * shipYFrac, ctx.palette.magenta, 32);
            ctx.complete(false, 0);
            return;
          }
          // Reward near-miss adjacent-lane GRAZE sparks!
          if (!hz.grazed && hz.xFrac < 0.19 && Math.abs(hz.lane - lane) === 1) {
            hz.grazed = true;
            grazes++;
            ctx.sound.combo(Math.min(8, grazes * 2));
            ctx.juice.burst(ctx.w * 0.22, ctx.h * shipYFrac, { count: 10, shape: 'star', colors: [ctx.palette.cyan, ctx.palette.yellow], speed: 210, size: 9 });
            ctx.juice.popWord('GRAZE!! ✨', ctx.w * 0.28, ctx.h * shipYFrac - 34, ctx.palette.cyan, 22);
          }
          if (hz.xFrac < -0.1) hazards.splice(i, 1);
        }

        if (elapsed >= goalSec) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(3, ctx.palette.cyan);
          ctx.juice.popWord('DOCKED AT CH 88!! 🛸', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.mint, 34);
          ctx.complete(true, grazes >= 2 ? 160 : 145);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawSpaceBridge(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          hit ? 'LOST IN SPACE!!' : won ? 'ORBITAL DOCKING!!' : 'TAP TOP / MID / LOW TO STEER!',
          w * 0.5,
          28,
          hit ? ctx.palette.magenta : won ? ctx.palette.mint : ctx.palette.yellow,
          hit ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // Clickable glowing 3-lane track bands
        const bandH = h * 0.19;
        for (let l = 0; l < 3; l++) {
          const ly = h * laneYFrac(l);
          const active = l === lane;
          const hasIncoming = hazards.some((hz) => hz.lane === l && hz.xFrac > 0.24);
          g.save();
          g.fillStyle = active
            ? 'rgba(29, 233, 233, 0.18)'
            : hasIncoming
              ? 'rgba(255, 46, 136, 0.09)'
              : 'rgba(255, 255, 255, 0.05)';
          g.strokeStyle = active ? 'rgba(29, 233, 233, 0.65)' : 'rgba(29, 233, 233, 0.22)';
          g.lineWidth = active ? 3 : 1.5;
          g.beginPath();
          g.roundRect(10, ly - bandH * 0.5, w - 20, bandH, 14);
          g.fill();
          g.stroke();

          // Lane center guide line
          g.strokeStyle = active ? 'rgba(255, 224, 51, 0.45)' : 'rgba(29, 233, 233, 0.18)';
          g.lineWidth = 2;
          g.setLineDash([10, 12]);
          g.lineDashOffset = t * 90;
          g.beginPath();
          g.moveTo(22, ly);
          g.lineTo(w - 22, ly);
          g.stroke();
          g.setLineDash([]);

          // Left lane tag
          g.globalAlpha = active ? 0.95 : 0.45;
          ctx.scenes.drawCelText(g, LANE_LABELS[l], 34, ly, 11, active ? ctx.palette.cyan : ctx.palette.cream);
          g.restore();
        }

        // Responsive starship scale for 390px phones
        const shipScale = Math.max(0.66, Math.min(1, w / 520));
        const shipX = w * 0.22;
        const sy = h * shipYFrac;

        // Animated plasma thruster flame trail behind starship!
        if (!hit) {
          g.save();
          const flameLen = (48 + Math.sin(t * 48) * 14) * shipScale;
          const tailX = shipX - 48 * shipScale;
          // Outer orange/magenta flame
          g.fillStyle = ctx.palette.tangerine;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(tailX, sy - 14 * shipScale);
          g.lineTo(tailX - flameLen, sy + Math.sin(t * 36) * 4);
          g.lineTo(tailX, sy + 14 * shipScale);
          g.closePath();
          g.fill();
          g.stroke();
          // Inner cyan/yellow core flame
          g.fillStyle = ctx.palette.yellow;
          g.beginPath();
          g.moveTo(tailX, sy - 7 * shipScale);
          g.lineTo(tailX - flameLen * 0.62, sy);
          g.lineTo(tailX, sy + 7 * shipScale);
          g.closePath();
          g.fill();
          // Trailing plasma sparks
          for (let k = 0; k < 4; k++) {
            const off = ((t * 180 + k * 24) % 72) * shipScale;
            g.fillStyle = k % 2 === 0 ? ctx.palette.cyan : ctx.palette.yellow;
            g.globalAlpha = Math.max(0, 1 - off / (72 * shipScale));
            g.beginPath();
            g.arc(tailX - off, sy + Math.sin(t * 25 + k * 2.1) * 9 * shipScale, 3.5 * shipScale, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
        }

        // Approaching glowing CH 88 Docking Airlock Ring during final 1.0s!
        if (elapsed > goalSec - 1.0 && !hit) {
          const dockT = Math.min(1, (elapsed - (goalSec - 1.0)) / 1.0);
          const gateX = w * (1.12 - dockT * 0.22);
          g.save();
          g.strokeStyle = ctx.palette.mint;
          g.lineWidth = 8;
          g.beginPath();
          g.ellipse(gateX, h * 0.52, 26, h * 0.34, 0, 0, Math.PI * 2);
          g.stroke();
          ctx.scenes.drawCelText(g, 'CH 88 DOCK', gateX, h * 0.14, 13, ctx.palette.mint);
          g.restore();
        }

        // Chrome Channel 88 Starship with Captain Alfonso!
        const tilt = hit ? crashSpin : (laneYFrac(lane) - shipYFrac) * 0.9 + Math.sin(t * 9) * 0.04;
        ctx.drawProp(g, 'starship', shipX, sy, 122 * shipScale, 82 * shipScale, tilt);
        ctx.drawPuppet(g, 'alpaca', hit ? 'shocked' : won ? 'hyped' : 'smug', shipX, sy - 24 * shipScale, 52 * shipScale, {
          sticker: true,
          rot: hit ? -crashSpin * 0.7 : 0,
        });

        // Space Chickens & Asteroid Tomatoes + Right-Edge Danger Warnings!
        const hzSize = Math.min(64, Math.max(46, w * 0.13));
        const warnedLanes = new Set();
        for (const hz of hazards) {
          const hx = hz.xFrac * w;
          const hy = h * laneYFrac(hz.lane);
          if (hz.turbo) {
            g.save();
            g.strokeStyle = ctx.palette.magenta;
            g.lineWidth = 3.5;
            g.beginPath();
            g.moveTo(hx + hzSize * 0.35, hy);
            g.lineTo(hx + hzSize * 0.95, hy);
            g.stroke();
            g.restore();
          }
          ctx.drawProp(g, hz.prop, hx, hy, hzSize, hzSize, t * (hz.turbo ? 10 : 6));

          // Incoming right-edge '!' danger warning indicator
          if (hz.xFrac > 0.68 && !warnedLanes.has(hz.lane)) {
            warnedLanes.add(hz.lane);
            const pulse = 1 + Math.sin(t * 28) * 0.14;
            g.save();
            g.translate(w - 28, hy);
            g.scale(pulse, pulse);
            g.fillStyle = hz.turbo ? ctx.palette.magenta : ctx.palette.tangerine;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3.5;
            g.beginPath();
            g.moveTo(0, -18);
            g.lineTo(18, 14);
            g.lineTo(-18, 14);
            g.closePath();
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, '!', 0, 4, 16, ctx.palette.yellow);
            g.restore();
          }
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(!hit, 80);
        }
      },
      destroy() {},
    };
  },
};
