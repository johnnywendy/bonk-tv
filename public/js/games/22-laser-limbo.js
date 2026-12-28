import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 22: LASER HEIST! ("JUMP OR DUCK!")
 * PERSPECTIVE: THIRD-PERSON VANISHING-POINT CHASE (Glossy Marble Museum Vault Corridor!)
 * Camera chases directly behind Spy Chameleon Camo sprinting FORWARD down an obsidian-and-gold
 * vault hallway toward the faceted Vault Diamond at the vanishing point!
 * Wall-to-wall CYAN floor lasers rush at his ankles (tap TOP to JUMP!) while MAGENTA overhead
 * security beams sweep chest height (tap BOTTOM to DUCK!). Zero text pills!
 */
const scalingSpec = {
  id: 'laser-limbo',
  control: 'duck-jump',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      speedFrac: DS.lerpLvl(l, 0.50, 1.16), // canvas widths/sec
      spawnInterval: DS.lerpLvl(l, 1.00, 0.31),
      stanceDur: DS.lerpLvl(l, 0.56, 0.36),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.20 + (p.goal - 1) * p.spawnInterval + 0.78 / p.speedFrac;
  },
};

export const laserLimbo = {
  id: 'laser-limbo',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const goal = pCfg.goal;
    let cleared = 0;
    let stance = 'run'; // run | jump | duck
    let stanceTimer = 0;
    let done = false;
    let won = false;
    let zapped = false;
    let stanceAge = 0;
    let tapFlash = { zone: null, t: 0 };
    const camoSpring = ctx.spring(1, 320, 12);

    const lasers = [];
    let nextSpawn = 0.20;
    let spawned = 0;

    function doStance(next) {
      if (done) return;
      stance = next;
      stanceAge = 0;
      stanceTimer = pCfg.stanceDur;
      tapFlash = { zone: next, t: 0.22 };
      camoSpring.impulse(next === 'jump' ? 8 : -7);
      ctx.sound.pop(next === 'jump' ? 1.4 : 0.8);
    }

    return {
      _debugState: () => ({ lasers, stance, heroX: ctx.w * 0.28, cleared, goal, done, won, zapped }),
      onPointerDown(_x, y) {
        doStance(y < ctx.h * 0.54 ? 'jump' : 'duck');
      },
      onKeyDown(code) {
        if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') doStance('jump');
        else if (code === 'ArrowDown' || code === 'KeyS') doStance('duck');
      },
      update(dt, _t, w) {
        camoSpring.step(dt);
        stanceAge += dt;
        if (tapFlash.t > 0) tapFlash.t = Math.max(0, tapFlash.t - dt);
        if (stanceTimer > 0) {
          stanceTimer -= dt;
          if (stanceTimer <= 0) stance = 'run';
        }
        if (done) return;

        nextSpawn -= dt;
        if (nextSpawn <= 0 && spawned < goal) {
          spawned++;
          const type = rng() > 0.5 ? 'low' : 'high';
          lasers.push({ x: w * 1.04, type, passed: false });
          nextSpawn = pCfg.spawnInterval;
        }

        const heroX = w * 0.28;
        const hitHalfW = Math.max(18, Math.min(34, w * 0.06));
        const clearOff = Math.max(18, Math.min(36, w * 0.062));
        const speed = w * pCfg.speedFrac;
        for (let i = lasers.length - 1; i >= 0; i--) {
          const lz = lasers[i];
          lz.x -= speed * dt;

          if (!lz.passed && Math.abs(lz.x - heroX) < hitHalfW) {
            const safe = (lz.type === 'low' && stance === 'jump') || (lz.type === 'high' && stance === 'duck');
            if (!safe) {
              done = true;
              zapped = true;
              ctx.sound.laserZap();
              ctx.sound.alarmSiren();
              ctx.juice.hitstop(0.06);
              ctx.juice.mangaFlash(2, ctx.palette.magenta);
              ctx.juice.punch(-12, 8, 0.1, 18);
              ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.72, { count: 22, shape: 'star', colors: [ctx.palette.magenta, ctx.palette.yellow, '#FFFFFF'], speed: 300, size: 12 });
              ctx.juice.popWord('ZAPPED!! ⚡', ctx.w * 0.5, ctx.h * 0.52, ctx.palette.magenta, 38);
              ctx.complete(false, 0);
              return;
            }
          }

          if (!lz.passed && lz.x < heroX - clearOff) {
            lz.passed = true;
            cleared++;
            const clutch = stanceAge < 0.22;
            ctx.sound.combo(cleared * 2 + (clutch ? 2 : 0));
            ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.68, { count: clutch ? 14 : 8, shape: 'star', colors: [lz.type === 'low' ? '#1DE9E9' : '#FF2E88', ctx.palette.yellow], speed: 220, size: 10 });
            ctx.juice.popWord(
              clutch ? 'SPY CLUTCH!! ✨' : lz.type === 'low' ? 'HOP!!' : 'LIMBO!!',
              ctx.w * 0.5,
              ctx.h * 0.44,
              clutch ? ctx.palette.yellow : lz.type === 'low' ? '#1DE9E9' : '#FF2E88',
              clutch ? 28 : 26
            );
            ctx.progress((cleared / goal) * 100);
            if (cleared >= goal) {
              done = true;
              won = true;
              ctx.sound.airhorn();
              ctx.juice.mangaFlash(3, ctx.palette.mint);
              ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.34, { count: 26, shape: 'star', colors: [ctx.palette.cyan, ctx.palette.yellow, '#FFFFFF'], speed: 320, size: 13 });
              ctx.juice.popWord('DIAMOND STOLEN!! 💎', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.mint, 34);
              ctx.complete(true, 150);
            }
          }
          if (lz.x < -70) lasers.splice(i, 1);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const vpX = w * 0.5;
        const vpY = h * 0.31;
        const backHalfW = Math.min(82, w * 0.21);
        const backTopY = vpY - 68;
        const backBotY = vpY + 62;
        const heroX = w * 0.28;
        const scroll = (t * 2.2) % 1;

        // 1. 1-POINT PERSPECTIVE OBSIDIAN & GOLD MUSEUM VAULT CORRIDOR!
        g.save();
        // Vault back chamber wall
        const backGrad = g.createLinearGradient(0, 0, 0, h);
        backGrad.addColorStop(0, '#0D0B1D');
        backGrad.addColorStop(0.5, '#1D1538');
        backGrad.addColorStop(1, '#120C24');
        g.fillStyle = backGrad;
        g.fillRect(0, 0, w, h);

        // Converging Left & Right Vault Walls + Ceiling with Architectural Gold Trim!
        // Ceiling trapezoid
        const ceilGrad = g.createLinearGradient(0, 0, 0, backTopY);
        ceilGrad.addColorStop(0, '#120D24');
        ceilGrad.addColorStop(1, '#261A4A');
        g.fillStyle = ceilGrad;
        g.beginPath();
        g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(vpX + backHalfW, backTopY); g.lineTo(vpX - backHalfW, backTopY);
        g.closePath();
        g.fill();

        // Left & Right receding obsidian marble gallery walls
        for (const side of [-1, 1]) {
          const edgeX = side < 0 ? 0 : w;
          const bx = vpX + side * backHalfW;
          g.fillStyle = side < 0 ? '#1A1333' : '#16102B';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(edgeX, 0); g.lineTo(bx, backTopY); g.lineTo(bx, backBotY); g.lineTo(edgeX, h);
          g.closePath();
          g.fill();
          g.stroke();
        }

        // 2. Receding Glossy Checkered Marble Vault Floor!
        CINE.drawPerspectiveFloor(g, {
          x0: 0,
          x1: w,
          topY: backBotY,
          botY: h,
          topInset: vpX - backHalfW,
          vx: vpX,
          vy: vpY - 40,
          cols: 4,
          rows: 6,
          topColor: '#241B44',
          botColor: '#151029',
          seamColor: 'rgba(255, 224, 51, 0.20)',
          checkerColors: ['#221940', '#191231'],
        });

        // Scrolling perspective vault arch ribs, foreshortened museum paintings & security cameras!
        for (let rIdx = 0; rIdx < 5; rIdx++) {
          const u = ((rIdx / 5) + scroll * 0.6) % 1;
          const d = Math.pow(u, 1.85);
          const halfW = backHalfW + (w * 0.52 - backHalfW) * d;
          const topY = backTopY * (1 - d);
          const botY = backBotY + (h - backBotY) * d;
          g.strokeStyle = `rgba(255, 224, 51, ${(0.16 + d * 0.28).toFixed(2)})`;
          g.lineWidth = 2 + d * 4;
          g.beginPath();
          g.moveTo(vpX - halfW, botY);
          g.lineTo(vpX - halfW, topY);
          g.lineTo(vpX + halfW, topY);
          g.lineTo(vpX + halfW, botY);
          g.stroke();

          // Glowing overhead vault ceiling skylight strips rushing past!
          g.fillStyle = `rgba(29, 233, 233, ${(0.14 + d * 0.24).toFixed(2)})`;
          g.fillRect(vpX - halfW * 0.35, topY + 2, halfW * 0.7, 3 + d * 6);

          // Foreshortened museum gilded portrait frames recessed into left & right vault walls!
          if (rIdx % 2 === 0 && d > 0.08 && d < 0.82) {
            const d2 = Math.min(0.95, d + 0.14);
            const hw2 = backHalfW + (w * 0.52 - backHalfW) * d2;
            const fy1 = topY + (botY - topY) * 0.28;
            const fy2 = topY + (botY - topY) * 0.62;
            const ty1 = backTopY * (1 - d2) + (backBotY + (h - backBotY) * d2 - backTopY * (1 - d2)) * 0.28;
            const ty2 = backTopY * (1 - d2) + (backBotY + (h - backBotY) * d2 - backTopY * (1 - d2)) * 0.62;
            for (const side of [-1, 1]) {
              g.fillStyle = 'rgba(255, 224, 51, 0.12)';
              g.strokeStyle = 'rgba(255, 224, 51, 0.42)';
              g.lineWidth = 2;
              g.beginPath();
              g.moveTo(vpX + side * halfW, fy1);
              g.lineTo(vpX + side * hw2, ty1);
              g.lineTo(vpX + side * hw2, ty2);
              g.lineTo(vpX + side * halfW, fy2);
              g.closePath();
              g.fill();
              g.stroke();
            }
          }
        }

        // Blinking red vault security camera dome mounted on upper-left ceiling corner!
        g.save();
        g.fillStyle = '#0F172A';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(vpX - backHalfW + 10, backTopY + 6, 12, 0, Math.PI);
        g.fill();
        g.stroke();
        g.fillStyle = Math.sin(t * 9) > 0 ? '#EF4444' : '#7F1D1D';
        g.beginPath();
        g.arc(vpX - backHalfW + 12, backTopY + 11, 3.5, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // 3. VANISHING POINT FOCAL GOAL: Illuminated Faceted Vault Diamond in Glass Dome!
        const zoomProg = 0.8 + (cleared / Math.max(1, goal)) * 0.55;
        g.save();
        g.translate(vpX, backBotY);
        g.scale(zoomProg, zoomProg);
        // Overhead diamond spotlight beam
        const dSpot = g.createLinearGradient(0, -110, 0, 10);
        dSpot.addColorStop(0, 'rgba(29, 233, 233, 0.35)');
        dSpot.addColorStop(1, 'rgba(29, 233, 233, 0.02)');
        g.fillStyle = dSpot;
        g.beginPath();
        g.moveTo(-18, -110); g.lineTo(18, -110); g.lineTo(44, 6); g.lineTo(-44, 6);
        g.closePath();
        g.fill();

        // Marble pedestal
        g.fillStyle = '#3B2B5C';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(-24, -34, 48, 34, 6);
        g.fill();
        g.stroke();

        // Diegetic LED Vault Lock Progress Pips across the pedestal base!
        const pipSp = Math.min(10, 38 / Math.max(1, goal));
        const pip0 = -((goal - 1) * pipSp) * 0.5;
        for (let i = 0; i < goal; i++) {
          g.fillStyle = i < cleared ? ctx.palette.mint : '#0F172A';
          g.beginPath();
          g.arc(pip0 + i * pipSp, -14, 3, 0, Math.PI * 2);
          g.fill();
        }

        if (!won) {
          const dy = -52 + Math.sin(t * 7) * 4;
          // Glass display dome
          g.fillStyle = 'rgba(29, 233, 233, 0.16)';
          g.strokeStyle = 'rgba(255, 255, 255, 0.6)';
          g.lineWidth = 2;
          g.beginPath();
          g.arc(0, -34, 24, Math.PI, 0, false);
          g.closePath();
          g.fill();
          g.stroke();
          // Glowing cyan faceted diamond
          g.fillStyle = '#1DE9E9';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(-10, dy - 10); g.lineTo(10, dy - 10); g.lineTo(16, dy);
          g.lineTo(0, dy + 16); g.lineTo(-16, dy);
          g.closePath();
          g.fill();
          g.stroke();
          g.fillStyle = '#CFFAFE';
          g.beginPath();
          g.moveTo(-6, dy - 10); g.lineTo(4, dy - 10); g.lineTo(0, dy);
          g.closePath();
          g.fill();
        }
        g.restore();

        // Helper to draw a wall-to-wall 3D perspective security laser gate at normalized depth u!
        function drawPerspectiveLaser(lz) {
          const uRaw = 1 - (lz.x - heroX) / Math.max(120, w * 0.76);
          if (uRaw < -0.05 || uRaw > 1.28) return;
          const u = Math.max(0.02, Math.min(1.22, uRaw));
          const depth = Math.pow(u, 1.75);
          const halfW = backHalfW + (w * 0.50 - backHalfW) * depth;
          const floorYAt = backBotY + (h * 0.85 - backBotY) * depth;
          const ceilYAt = backTopY * (1 - depth);
          const isLow = lz.type === 'low';
          const beamCol = isLow ? '#1DE9E9' : '#FF2E88';
          const beamY = isLow ? floorYAt - (10 + depth * 28) : floorYAt - (46 + depth * 116);
          const thick = 4 + depth * 13;

          g.save();
          if (isLow) {
            // Floor reflection + floor-mounted emitter stilt pedestals on both walls!
            g.strokeStyle = 'rgba(29, 233, 233, 0.34)';
            g.lineWidth = thick * 1.4;
            g.beginPath();
            g.moveTo(vpX - halfW, floorYAt);
            g.lineTo(vpX + halfW, floorYAt);
            g.stroke();
            for (const side of [-1, 1]) {
              const ex = vpX + side * halfW;
              g.fillStyle = '#334155';
              g.strokeStyle = ctx.palette.ink;
              g.lineWidth = 2;
              g.fillRect(ex - 4 - depth * 4, beamY, 8 + depth * 8, Math.max(6, floorYAt - beamY + 2));
              g.strokeRect(ex - 4 - depth * 4, beamY, 8 + depth * 8, Math.max(6, floorYAt - beamY + 2));
            }
          } else {
            // Solid glowing overhead crimson/magenta security barrier curtain leaving clean DUCK tunnel below!
            const curtainGrad = g.createLinearGradient(0, ceilYAt, 0, beamY);
            curtainGrad.addColorStop(0, 'rgba(255, 46, 136, 0.34)');
            curtainGrad.addColorStop(1, 'rgba(255, 46, 136, 0.12)');
            g.fillStyle = curtainGrad;
            g.fillRect(vpX - halfW, ceilYAt, halfW * 2, Math.max(0, beamY - ceilYAt));
            // Hanging ceiling gantry stanchions anchoring the HIGH laser down from the vault ceiling!
            for (const side of [-1, 1]) {
              const ex = vpX + side * halfW;
              g.fillStyle = '#334155';
              g.strokeStyle = ctx.palette.ink;
              g.lineWidth = 2;
              g.fillRect(ex - 4 - depth * 4, ceilYAt, 8 + depth * 8, Math.max(8, beamY - ceilYAt));
              g.strokeRect(ex - 4 - depth * 4, ceilYAt, 8 + depth * 8, Math.max(8, beamY - ceilYAt));
            }
          }

          // Wall-mounted laser emitter turrets on left & right vault walls!
          for (const side of [-1, 1]) {
            const ex = vpX + side * halfW;
            g.fillStyle = '#334155';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2 + depth * 2;
            g.beginPath();
            g.arc(ex, beamY, 5 + depth * 9, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.fillStyle = beamCol;
            g.beginPath();
            g.arc(ex, beamY, 2.5 + depth * 5, 0, Math.PI * 2);
            g.fill();
          }

          // Glowing neon outer aura + beam + white-hot core spanning wall-to-wall!
          g.lineCap = 'round';
          g.strokeStyle = isLow ? 'rgba(29, 233, 233, 0.40)' : 'rgba(255, 46, 136, 0.40)';
          g.lineWidth = thick * 2.2;
          g.beginPath(); g.moveTo(vpX - halfW, beamY); g.lineTo(vpX + halfW, beamY); g.stroke();

          g.strokeStyle = beamCol;
          g.lineWidth = thick;
          g.stroke();

          g.strokeStyle = '#FFFFFF';
          g.lineWidth = Math.max(2, thick * 0.34);
          g.stroke();
          g.restore();
        }

        // Draw far-to-mid lasers BEHIND Camo first!
        const sortedLasers = [...lasers].sort((a, b) => b.x - a.x);
        for (const lz of sortedLasers) {
          if (lz.x >= heroX) drawPerspectiveLaser(lz);
        }

        // 4. FOREGROUND 3RD-PERSON CHASE HERO: Spy Chameleon Camo Sprinting Into the Vault!
        const heroFloorY = h * 0.85;
        const cs = camoSpring.v;
        const jumpLift = stance === 'jump' ? 148 : 0;
        const heroY = stance === 'duck' ? heroFloorY - 26 : heroFloorY - 68 - jumpLift;
        const sy = stance === 'duck' ? 0.54 : 1 - (cs - 1) * 0.08;
        const sx = stance === 'duck' ? 1.38 : 1 + (cs - 1) * 0.1;

        // Grounded spy shadow shrinking dramatically when Camo leaps over LOW lasers!
        const shScale = stance === 'jump' ? 0.52 : stance === 'duck' ? 1.25 : 1.0;
        CINE.drawGroundedShadow(g, vpX, heroFloorY + 2, 54 * shScale, 15 * shScale, stance === 'jump' ? 0.25 : 0.48);

        // Speed-blur spy trail during jump or duck!
        if (stance !== 'run' && !zapped) {
          g.save();
          g.globalAlpha = 0.24;
          ctx.drawPuppet(g, 'chameleon', 'smug', vpX, heroY + (stance === 'jump' ? 24 : -14), Math.min(138, w * 0.34), {
            sx, sy, sticker: false,
          });
          g.restore();
        }

        // Crisp spy sneaker boots kicking dynamically beneath Camo (sells airborne jump lift!)
        if (stance !== 'duck') {
          const kick = stance === 'jump' ? 12 : Math.sin(t * 22) * 10;
          g.save();
          g.fillStyle = '#0F172A';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          for (const [bx, by] of [[vpX - 22, heroY + 46 - kick * 0.5], [vpX + 22, heroY + 46 + kick * 0.5]]) {
            g.beginPath();
            g.ellipse(bx, by, 13, 8, 0, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.fillStyle = '#1DE9E9';
            g.fillRect(bx - 7, by + 2, 14, 3);
            g.fillStyle = '#0F172A';
          }
          g.restore();
        }

        ctx.drawPuppet(g, 'chameleon', zapped ? 'shocked' : won ? 'hyped' : 'smug', vpX, heroY, Math.min(144, w * 0.36), {
          sx,
          sy,
          rot: stance === 'jump' ? Math.sin(t * 20) * 0.12 : Math.sin(t * 16) * 0.05,
          armWave: t * 18,
          sticker: false,
        });

        // Draw foreground lasers that have just swept PAST Camo (true 3D z-sorting!)
        for (const lz of sortedLasers) {
          if (lz.x < heroX) drawPerspectiveLaser(lz);
        }

        // 5. Subtle Diegetic Top/Bottom Touch-Zone Flash & Clean Edge Chevrons (zero text pills!)
        const divY = h * 0.54;
        if (tapFlash.t > 0 && tapFlash.zone) {
          const alpha = (tapFlash.t / 0.22) * 0.20;
          g.fillStyle = tapFlash.zone === 'jump' ? `rgba(29, 233, 233, ${alpha})` : `rgba(255, 46, 136, ${alpha})`;
          if (tapFlash.zone === 'jump') g.fillRect(0, 0, w, divY);
          else g.fillRect(0, divY, w, h - divY);
        }

        if (!done) {
          // Subtle right-edge vertical UP/DOWN stance chevrons showing top/bottom tap zones cleanly!
          const nextLz = lasers.find((l) => !l.passed);
          const urgeJump = nextLz?.type === 'low';
          const urgeDuck = nextLz?.type === 'high';
          for (const [isUp, cy, active, urged, col] of [
            [true, h * 0.22, stance === 'jump', urgeJump, '#1DE9E9'],
            [false, h * 0.88, stance === 'duck', urgeDuck, '#FF2E88'],
          ]) {
            const pulse = urged ? 1.12 + Math.sin(t * 18) * 0.1 : 1;
            g.save();
            g.translate(w - 34, cy);
            g.scale(pulse, pulse);
            g.fillStyle = active ? ctx.palette.mint : urged ? col : 'rgba(18, 14, 34, 0.65)';
            g.strokeStyle = active || urged ? ctx.palette.ink : col;
            g.lineWidth = 3.5;
            g.beginPath();
            g.arc(0, 0, 22, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, isUp ? '▲' : '▼', 0, isUp ? -1 : 2, 18, active || urged ? ctx.palette.ink : col);
            g.restore();
          }
        }

        // Rotating red security alarm vignette on zap!
        if (zapped) {
          CINE.drawDangerVignette(g, w, h, 0.72 + Math.abs(Math.sin(t * 14)) * 0.22);
        }
        g.restore();
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(!zapped && cleared >= goal, 0);
        }
      },
      destroy() {},
    };
  },
};
