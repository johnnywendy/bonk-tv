import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 47: ALPACAS IN ORBIT! ("DODGE ASTEROIDS!")
 * PERSPECTIVE: THIRD-PERSON / VANISHING-POINT CHASE (Star-Fox Orbital Trench Run!)
 * Chase behind Captain Alfonso's chrome Channel 88 Starship banking vertically across 3
 * illuminated holographic flight altitudes inside a receding octagonal space trench!
 * Space chickens & asteroid tomatoes emerge from the glowing CH 88 Docking Airlock at the
 * vanishing point and zoom rapidly past your wings! Zero text pills!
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
          if (Math.abs(hz.xFrac - 0.22) < 0.068 && Math.abs(hzYFrac - shipYFrac) < 0.095) {
            done = true;
            hit = true;
            ctx.sound.cannon();
            ctx.juice.hitstop(0.06);
            ctx.juice.punch(12, 10, 0.1, 14);
            ctx.juice.mangaFlash(2, ctx.palette.magenta);
            ctx.juice.burst(ctx.w * 0.5, ctx.h * shipYFrac, { count: 24, shape: 'star', colors: [ctx.palette.magenta, ctx.palette.yellow, ctx.palette.tangerine], speed: 320, size: 12 });
            ctx.juice.popWord('HULL BREACH!! 🚀', ctx.w * 0.5, ctx.h * shipYFrac, ctx.palette.magenta, 32);
            ctx.complete(false, 0);
            return;
          }
          if (!hz.grazed && hz.xFrac < 0.19 && Math.abs(hz.lane - lane) === 1) {
            hz.grazed = true;
            grazes++;
            ctx.sound.combo(Math.min(8, grazes * 2));
            ctx.juice.burst(ctx.w * 0.5, ctx.h * shipYFrac, { count: 10, shape: 'star', colors: [ctx.palette.cyan, ctx.palette.yellow], speed: 210, size: 9 });
            ctx.juice.popWord('GRAZE!! ✨', ctx.w * 0.5, ctx.h * shipYFrac - 34, ctx.palette.cyan, 22);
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

        const vpX = w * 0.5;
        const vpY = h * 0.52;
        const progress = Math.min(1, elapsed / Math.max(0.1, goalSec));

        // 1. DEEP SPACE & STAR-FOX WARP STARFIELD RADIATING FROM VANISHING POINT!
        g.save();
        const spaceGrad = g.createRadialGradient(vpX, vpY, 20, vpX, vpY, Math.max(w, h) * 0.85);
        spaceGrad.addColorStop(0, '#1E1B4B');
        spaceGrad.addColorStop(0.45, '#0F172A');
        spaceGrad.addColorStop(1, '#040611');
        g.fillStyle = spaceGrad;
        g.fillRect(0, 0, w, h);

        // Radial warp star streaks flying past from vanishing point!
        for (let s = 0; s < 32; s++) {
          const ang = (s * 2.39996) % (Math.PI * 2);
          const u = ((t * 0.9 + s * 0.13) % 1);
          const r0 = 26 + Math.pow(u, 2.2) * Math.max(w, h) * 0.62;
          const r1 = r0 + 8 + u * 26;
          g.strokeStyle = s % 3 === 0 ? 'rgba(29, 233, 233, 0.65)' : 'rgba(255, 255, 255, 0.65)';
          g.lineWidth = 1.2 + u * 2;
          g.beginPath();
          g.moveTo(vpX + Math.cos(ang) * r0, vpY + Math.sin(ang) * r0);
          g.lineTo(vpX + Math.cos(ang) * r1, vpY + Math.sin(ang) * r1);
          g.stroke();
        }

        // 2. RECEDING OCTAGONAL NEON ORBITAL TRENCH RIBS!
        const ribCount = 6;
        for (let r = 0; r < ribCount; r++) {
          const u = ((r / ribCount) + t * 0.85) % 1;
          const d = Math.pow(u, 2.0);
          const rx = 44 + d * (w * 0.56);
          const ry = 54 + d * (h * 0.56);
          const cutX = rx * 0.26;
          const cutY = ry * 0.22;
          g.strokeStyle = `rgba(56, 189, 248, ${(0.12 + d * 0.45).toFixed(2)})`;
          g.lineWidth = 1.5 + d * 4.5;
          g.beginPath();
          g.moveTo(vpX - rx + cutX, vpY - ry);
          g.lineTo(vpX + rx - cutX, vpY - ry);
          g.lineTo(vpX + rx, vpY - ry + cutY);
          g.lineTo(vpX + rx, vpY + ry - cutY);
          g.lineTo(vpX + rx - cutX, vpY + ry);
          g.lineTo(vpX - rx + cutX, vpY + ry);
          g.lineTo(vpX - rx, vpY + ry - cutY);
          g.lineTo(vpX - rx, vpY - ry + cutY);
          g.closePath();
          g.stroke();
        }

        // 4 Diagonal structural trench guide rails converging to vanishing point!
        g.strokeStyle = 'rgba(29, 233, 233, 0.25)';
        g.lineWidth = 2;
        for (const [cx, cy] of [[0, 0], [w, 0], [w, h], [0, h]]) {
          g.beginPath();
          g.moveTo(vpX, vpY);
          g.lineTo(cx, cy);
          g.stroke();
        }

        // 3. DISTANT RINGED GAS GIANT PLANET & GLOWING CHANNEL 88 ORBITAL DOCKING AIRLOCK RING!
        const dockR = 34 + Math.pow(progress, 1.5) * 62;
        g.save();
        g.translate(vpX, vpY);
        // Cel-shaded Saturn-like cosmic planet glowing softly beyond the airlock!
        const pGrad = g.createRadialGradient(-10, -10, 4, 0, 0, 32);
        pGrad.addColorStop(0, '#F472B6');
        pGrad.addColorStop(0.65, '#7E22CE');
        pGrad.addColorStop(1, '#3B0764');
        g.fillStyle = pGrad;
        g.beginPath(); g.arc(0, 0, 26, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(255, 224, 120, 0.52)';
        g.lineWidth = 4;
        g.beginPath(); g.ellipse(0, 2, 42, 10, -0.25, 0, Math.PI * 2); g.stroke();

        const dockGlow = g.createRadialGradient(0, 0, dockR * 0.4, 0, 0, dockR * 1.45);
        dockGlow.addColorStop(0, 'rgba(46, 232, 158, 0.36)');
        dockGlow.addColorStop(1, 'rgba(29, 233, 233, 0)');
        g.fillStyle = dockGlow;
        g.beginPath(); g.arc(0, 0, dockR * 1.45, 0, Math.PI * 2); g.fill();

        g.strokeStyle = ctx.palette.mint;
        g.lineWidth = 4 + progress * 4;
        g.beginPath();
        g.arc(0, 0, dockR, 0, Math.PI * 2);
        g.stroke();
        // Rotating docking beacon lugs around ring
        g.rotate(t * 1.1);
        for (let b = 0; b < 4; b++) {
          const ba = b * Math.PI * 0.5;
          g.fillStyle = b % 2 === 0 ? ctx.palette.yellow : ctx.palette.cyan;
          g.beginPath();
          g.arc(Math.cos(ba) * dockR, Math.sin(ba) * dockR, 4 + progress * 3, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();

        // 4. THREE SYMMETRICAL HOLOGRAPHIC ALTITUDE CORRIDOR BANDS (TOP / MID / LOW)!
        const bandHalfH = Math.min(44, h * 0.088);
        for (let l = 0; l < 3; l++) {
          const nearY = h * laneYFrac(l);
          const active = l === lane;
          const incoming = hazards.some((hz) => hz.lane === l && hz.xFrac > 0.24);
          const sidePad = 52;

          g.save();
          // Crisp symmetrical holographic altitude bracket band (no awkward overlapping triangles!)
          g.fillStyle = incoming
            ? 'rgba(255, 46, 136, 0.14)'
            : active
              ? 'rgba(29, 233, 233, 0.14)'
              : 'rgba(15, 23, 42, 0.18)';
          g.strokeStyle = incoming
            ? 'rgba(255, 46, 136, 0.72)'
            : active
              ? 'rgba(29, 233, 233, 0.85)'
              : 'rgba(56, 189, 248, 0.22)';
          g.lineWidth = active || incoming ? 2.5 : 1.5;
          g.beginPath();
          g.roundRect(sidePad, nearY - bandHalfH, w - sidePad * 2, bandHalfH * 2, 12);
          g.fill();
          g.stroke();

          // Left & Right holographic side-wall altitude beacons!
          for (const side of [-1, 1]) {
            const px = side < 0 ? 26 : w - 26;
            const pulse = active ? 1.08 : 0.92;
            g.save();
            g.translate(px, nearY);
            g.scale(pulse, pulse);
            g.fillStyle = active ? ctx.palette.cyan : incoming ? '#FF2E88' : 'rgba(15, 23, 42, 0.8)';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3;
            g.beginPath();
            g.roundRect(-15, -15, 30, 30, 9);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(
              g,
              incoming && !active ? '!' : l === 0 ? '▲' : l === 1 ? '◆' : '▼',
              0,
              1,
              15,
              active || incoming ? ctx.palette.ink : 'rgba(255,255,255,0.55)'
            );
            g.restore();
          }
          g.restore();
        }

        // Helper to draw a vanishing-point approaching space hazard!
        function drawPerspectiveHazard(hz) {
          const uRaw = 1 - (hz.xFrac - 0.22) / 0.86;
          if (uRaw < -0.05 || uRaw > 1.28) return;
          const u = Math.max(0.02, Math.min(1.22, uRaw));
          const depth = Math.pow(u, 1.85);
          const nearY = h * laneYFrac(hz.lane);
          const farY = vpY + (hz.lane - 1) * 18;
          const hy = farY + (nearY - farY) * depth;
          const hx = vpX + Math.sin(hz.lane * 2.1 + u * 2.2) * (10 * (1 - depth));
          const sz = Math.max(18, (18 + depth * Math.min(78, w * 0.20)));

          g.save();
          // Pulsing target lock danger ring behind approaching hazard!
          g.strokeStyle = hz.turbo ? ctx.palette.magenta : ctx.palette.tangerine;
          g.lineWidth = 2 + depth * 3.5;
          g.globalAlpha = 0.45 + depth * 0.5;
          g.beginPath();
          g.arc(hx, hy, sz * 0.62, 0, Math.PI * 2);
          g.stroke();
          g.globalAlpha = 1;

          // Turbo speed trail lines
          if (hz.turbo) {
            g.strokeStyle = ctx.palette.magenta;
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(hx, hy);
            g.lineTo(vpX, farY);
            g.stroke();
          }

          ctx.drawProp(g, hz.prop, hx, hy, sz, sz, t * (hz.turbo ? 10 : 6));
          g.restore();
        }

        // Draw far hazards BEHIND the player's starship first!
        const sortedHz = [...hazards].sort((a, b) => b.xFrac - a.xFrac);
        for (const hz of sortedHz) {
          if (hz.xFrac >= 0.22) drawPerspectiveHazard(hz);
        }

        // 5. FOREGROUND CHASE CAM: Rear-3/4 Chrome Channel 88 Starship Banking Across Altitudes!
        const shipX = vpX;
        const shipY = h * shipYFrac;
        const shipScale = Math.max(0.84, Math.min(1.14, w / 390));
        const bank = hit ? crashSpin : (laneYFrac(lane) - shipYFrac) * 1.4 + Math.sin(t * 7) * 0.05;

        g.save();
        g.translate(shipX, shipY);
        g.rotate(bank);
        g.scale(shipScale, shipScale);

        // Swept chrome delta wings (Star-Fox Arwing silhouette!)
        g.fillStyle = '#CBD5E1';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(0, -36);
        g.lineTo(78, 18);
        g.lineTo(56, 28);
        g.lineTo(18, 12);
        g.lineTo(-18, 12);
        g.lineTo(-56, 28);
        g.lineTo(-78, 18);
        g.closePath();
        g.fill();
        g.stroke();

        // Neon cyan & yellow Channel 88 wing stripes + glowing port/starboard wingtip nav lights!
        g.fillStyle = '#06B6D4';
        g.beginPath();
        g.moveTo(22, -6); g.lineTo(60, 18); g.lineTo(50, 22); g.lineTo(18, 4);
        g.closePath(); g.fill();
        g.beginPath();
        g.moveTo(-22, -6); g.lineTo(-60, 18); g.lineTo(-50, 22); g.lineTo(-18, 4);
        g.closePath(); g.fill();
        // Wingtip glowing beacons (red port, mint starboard)
        g.fillStyle = '#EF4444';
        g.beginPath(); g.arc(-74, 18, 5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#2EE89E';
        g.beginPath(); g.arc(74, 18, 5, 0, Math.PI * 2); g.fill();

        // Twin angled vertical tail stabilizer fins!
        g.fillStyle = '#1E40AF';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        for (const side of [-1, 1]) {
          g.beginPath();
          g.moveTo(side * 16, -2);
          g.lineTo(side * 34, -26);
          g.lineTo(side * 28, 10);
          g.closePath();
          g.fill();
          g.stroke();
        }

        // Central fuselage hull + bubble glass cockpit with Captain Alfonso visible inside!
        g.fillStyle = '#F8FAFC';
        g.beginPath();
        g.ellipse(0, 0, 26, 30, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Glowing glass bubble dome + Captain Alfonso (sticker: false!)
        ctx.drawPuppet(g, 'alpaca', hit ? 'shocked' : won ? 'hyped' : 'smug', 0, -14, 46, {
          sticker: false,
          rot: hit ? -crashSpin * 0.5 : 0,
        });
        g.fillStyle = 'rgba(56, 189, 248, 0.25)';
        g.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(0, -10, 23, Math.PI, 0);
        g.closePath();
        g.fill();
        g.stroke();

        // Twin Rear Chrome Plasma Thruster Bells + Roaring Blue/Gold Ion Afterburner Cones!
        for (const side of [-1, 1]) {
          const tx = side * 20;
          const ty = 16;
          if (!hit) {
            const pLen = 28 + Math.sin(t * 48 + side) * 10;
            g.fillStyle = '#FF5E1A';
            g.beginPath();
            g.moveTo(tx - 10, ty + 4);
            g.lineTo(tx, ty + 14 + pLen);
            g.lineTo(tx + 10, ty + 4);
            g.closePath();
            g.fill();
            g.fillStyle = '#1DE9E9';
            g.beginPath();
            g.moveTo(tx - 6, ty + 4);
            g.lineTo(tx, ty + 10 + pLen * 0.65);
            g.lineTo(tx + 6, ty + 4);
            g.closePath();
            g.fill();
            g.fillStyle = '#FFFFFF';
            g.beginPath();
            g.arc(tx, ty + 4, 5, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = '#334155';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.ellipse(tx, ty, 12, 9, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();

        // Draw foreground hazards whipping PAST the wings!
        for (const hz of sortedHz) {
          if (hz.xFrac < 0.22) drawPerspectiveHazard(hz);
        }

        if (hit) {
          CINE.drawDangerVignette(g, w, h, 0.85);
        }
        g.restore();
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
