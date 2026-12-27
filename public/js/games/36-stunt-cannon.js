import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 36: HUMAN CANNONBALL! ("FIRE CANNON!")
 * Rocco the Stunt Goat is loaded into the chrome studio cannon!
 * Tap right when the aiming arc lines up with the flaming hoop & kiddie pool!
 * LVL 8-10 Twist: The flaming hoop bobs dynamically while you aim!
 */
const scalingSpec = {
  id: 'stunt-cannon',
  control: 'aim-charge',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      aimSpeed: DS.lerpLvl(l, 2.0, 4.9),
      hoopRFrac: DS.lerpLvl(l, 0.14, 0.08),
      movingHoop: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return DS.lerpLvl(lvl, 1.3, 0.85);
  },
};

export const stuntCannon = {
  id: 'stunt-cannon',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let aimPhase = rng() * Math.PI;
    let fired = false;
    let done = false;
    let won = false;
    let hoopYFrac = 0.34 + rng() * 0.14;
    let rocco = null; // { xFrac, yFrac, vxFrac, vyFrac }
    let passedHoop = false;
    let splashed = false;
    let firedLandX = 0.82;
    const cannonSpring = ctx.spring(1, 320, 12);
    const SPEED = 1.48;
    const GRAV = 1.65;
    const START_X = 0.14;
    const START_Y = 0.72;
    const HOOP_X = 0.56;
    const LAND_Y = 0.78;

    function currentAngle() {
      // Sweeps smoothly between -1.18 rad (steep) and -0.35 rad (flat)
      return -0.76 + Math.sin(aimPhase) * 0.42;
    }

    function predictYAtHoop(ang) {
      const vx = Math.cos(ang) * SPEED;
      const vy = Math.sin(ang) * SPEED;
      const t = (HOOP_X - START_X) / Math.max(0.2, vx);
      return START_Y + vy * t + 0.5 * GRAV * t * t;
    }

    function predictLandX(ang) {
      const vx = Math.cos(ang) * SPEED;
      const vy = Math.sin(ang) * SPEED;
      // Solve START_Y + vy*t + 0.5*GRAV*t^2 = LAND_Y
      const disc = Math.max(0, vy * vy + 2 * GRAV * (LAND_Y - START_Y));
      const tLand = (-vy + Math.sqrt(disc)) / GRAV;
      return Math.max(0.68, Math.min(0.90, START_X + vx * tLand));
    }

    function idealPoolX() {
      // Find angle in sweep range whose arc passes closest to hoopYFrac so pool aligns to bullseye landing X
      let bestAng = -0.76;
      let bestErr = Infinity;
      for (let i = 0; i <= 20; i++) {
        const a = -1.18 + (i / 20) * 0.83;
        const err = Math.abs(predictYAtHoop(a) - hoopYFrac);
        if (err < bestErr) {
          bestErr = err;
          bestAng = a;
        }
      }
      return predictLandX(bestAng);
    }

    function fire() {
      if (fired || done) return;
      fired = true;
      cannonSpring.impulse(10);
      const ang = currentAngle();
      firedLandX = predictLandX(ang);
      rocco = {
        xFrac: START_X,
        yFrac: START_Y,
        vxFrac: Math.cos(ang) * SPEED,
        vyFrac: Math.sin(ang) * SPEED,
      };
      ctx.sound.cannon();
      ctx.sound.bark('goat', true);
      ctx.juice.punch(-10, 8, 0.09, 14);
      ctx.juice.popWord('KABOOM!! 🐐', ctx.w * 0.22, ctx.h * 0.58, ctx.palette.yellow, 32);
    }

    return {
      _debugState: () => {
        const ang = currentAngle();
        const predY = predictYAtHoop(ang);
        return {
          fired,
          hoopYFrac,
          predY,
          hoopRFrac: p.hoopRFrac,
          passedHoop,
          aligned: Math.abs(predY - hoopYFrac) <= p.hoopRFrac * 0.78,
          done,
          won,
        };
      },
      onPointerDown() { fire(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') fire(); },
      update(dt, t) {
        cannonSpring.step(dt);
        if (p.movingHoop && !fired && !done) {
          hoopYFrac = 0.38 + Math.sin(t * 2.8) * 0.11;
        }
        if (!fired) {
          if (!done) aimPhase += p.aimSpeed * dt;
        } else if (rocco && !splashed) {
          const prevX = rocco.xFrac;
          rocco.vyFrac += GRAV * dt;
          rocco.xFrac += rocco.vxFrac * dt;
          rocco.yFrac += rocco.vyFrac * dt;
          if (!done) {
            ctx.progress(Math.min(92, ((rocco.xFrac - START_X) / (HOOP_X - START_X)) * 90));
          }

          const crossedHoop =
            Math.abs(rocco.xFrac - HOOP_X) < 0.055 ||
            (prevX <= HOOP_X && rocco.xFrac >= HOOP_X);
          if (!passedHoop && crossedHoop) {
            if (Math.abs(rocco.yFrac - hoopYFrac) <= p.hoopRFrac) {
              passedHoop = true;
              won = true;
              done = true;
              ctx.sound.combo(4);
              ctx.sound.airhorn();
              ctx.juice.hitstop(0.035);
              ctx.juice.mangaFlash(3, ctx.palette.yellow);
              ctx.juice.burst(ctx.w * HOOP_X, ctx.h * hoopYFrac, { count: 18, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.tangerine, ctx.palette.mint], speed: 300, size: 12 });
              ctx.juice.popWord('BULLSEYE RING!! 🔥', ctx.w * HOOP_X, ctx.h * (hoopYFrac - 0.12), ctx.palette.mint, 32);
              ctx.progress(100);
              // Credit win immediately upon passing through the hoop (never fail to mid-air timeout!)
              ctx.complete(true, 150);
            }
          }

          if (rocco.yFrac >= LAND_Y || rocco.xFrac > 1.05) {
            splashed = true;
            if (passedHoop) {
              ctx.sound.splash();
              ctx.juice.burst(rocco.xFrac * ctx.w, ctx.h * 0.80, { count: 16, shape: 'bubble', colors: [ctx.palette.cyan, '#FFFFFF'], speed: 240, size: 10 });
            } else if (!done) {
              done = true;
              won = false;
              ctx.sound.bonk();
              ctx.juice.punch(0, 14, 0.1, 16);
              ctx.juice.popWord('MISSED HOOP!!', ctx.w * 0.6, ctx.h * 0.54, ctx.palette.magenta, 34);
              ctx.complete(false, 0);
            }
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawStuntArena(g, w, h, t);

        const ang = currentAngle();
        const aligned = !fired && Math.abs(predictYAtHoop(ang) - hoopYFrac) <= p.hoopRFrac * 0.85;
        ctx.scenes.drawComicPill(
          g,
          won ? 'DAREDEVIL LEGEND!!' : done ? 'CRASH LANDING!!' : aligned ? '🔥 FIRE NOW!! 🔥' : 'TAP WHEN AIM HITS FLAMING RING!',
          w * 0.5,
          28,
          won || aligned ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // Extended dotted predicted flight path all the way to the hoop!
        if (!fired) {
          g.save();
          const vx = Math.cos(ang) * SPEED;
          const vy = Math.sin(ang) * SPEED;
          const tHoop = (HOOP_X - START_X) / Math.max(0.2, vx);
          const steps = 12;
          for (let step = 1; step <= steps; step++) {
            const tt = (step / steps) * tHoop * 1.04;
            const px = (START_X + vx * tt) * w;
            const py = (START_Y + vy * tt + 0.5 * GRAV * tt * tt) * h;
            const r = step === steps ? 7.5 : 5;
            g.fillStyle = aligned ? ctx.palette.mint : 'rgba(255, 224, 51, 0.88)';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2;
            g.beginPath();
            g.arc(px, py, r, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
          g.restore();
        }

        // Flaming Stunt Hoop with animated licking golden/orange flames!
        const hx = w * HOOP_X;
        const hy = h * hoopYFrac;
        const hr = h * p.hoopRFrac;
        g.save();
        // Licking flame tongues around hoop perimeter
        const flameCount = 14;
        for (let i = 0; i < flameCount; i++) {
          const theta = (i / flameCount) * Math.PI * 2 + t * 0.9;
          const fx = hx + Math.cos(theta) * (hr * 0.48);
          const fy = hy + Math.sin(theta) * (hr * 1.02);
          const flick = 11 + Math.sin(t * 22 + i * 1.9) * 5;
          const sway = Math.cos(t * 16 + i * 2.3) * 4;
          g.fillStyle = passedHoop ? ctx.palette.mint : '#FF6B1A';
          g.beginPath();
          g.moveTo(fx - 7, fy);
          g.quadraticCurveTo(fx + sway, fy - flick * 1.7, fx + sway * 0.5, fy - flick * 2.1);
          g.quadraticCurveTo(fx + 7, fy - flick * 0.7, fx + 7, fy);
          g.closePath();
          g.fill();

          g.fillStyle = passedHoop ? '#FFFFFF' : ctx.palette.yellow;
          g.beginPath();
          g.moveTo(fx - 4, fy - 1);
          g.quadraticCurveTo(fx + sway * 0.6, fy - flick * 1.1, fx + sway * 0.3, fy - flick * 1.35);
          g.quadraticCurveTo(fx + 4, fy - flick * 0.4, fx + 4, fy - 1);
          g.closePath();
          g.fill();
        }
        // Core iron + glowing brass ring
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 14;
        g.beginPath();
        g.ellipse(hx, hy, hr * 0.45, hr, 0, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = passedHoop ? ctx.palette.mint : ctx.palette.tangerine;
        g.lineWidth = 9;
        g.stroke();
        g.strokeStyle = ctx.palette.yellow;
        g.lineWidth = 3.5;
        g.stroke();
        g.restore();

        // Dynamically aligned Inflatable Kiddie Pool matching landing X!
        const poolX = w * (fired && passedHoop ? firedLandX : idealPoolX());
        const poolY = h * 0.82;
        g.save();
        g.fillStyle = '#0EA5E9';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.ellipse(poolX, poolY + 4, 58, 20, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = ctx.palette.cyan;
        g.beginPath();
        g.ellipse(poolX, poolY, 52, 16, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        // Water highlight ripple
        g.strokeStyle = 'rgba(255,255,255,0.75)';
        g.lineWidth = 2.5;
        g.beginPath();
        g.ellipse(poolX, poolY, 32 + Math.sin(t * 6) * 4, 7, 0, 0, Math.PI * 2);
        g.stroke();
        g.restore();

        // Anchor Rocco cleanly inside cannon muzzle before firing!
        const cx = w * START_X;
        const cy = h * 0.74;
        if (!rocco) {
          const mx = cx + Math.cos(ang) * 40;
          const my = cy + Math.sin(ang) * 40;
          ctx.drawPuppet(g, 'goat', aligned ? 'hyped' : 'smug', mx, my, 66, {
            rot: ang + Math.PI * 0.35,
            sticker: true,
          });
        }

        // Chrome Stunt Cannon on left!
        const cs = cannonSpring.v;
        ctx.drawProp(g, 'cannon', cx, cy, 128 * (1 + (cs - 1) * 0.1), 96, ang + 0.35);

        // Flying Rocco!
        if (rocco) {
          ctx.drawPuppet(g, 'goat', won ? 'hyped' : done ? 'shocked' : 'hyped', rocco.xFrac * w, rocco.yFrac * h, 86, {
            rot: Math.atan2(rocco.vyFrac, rocco.vxFrac),
            armWave: t * 22,
            sticker: true,
          });
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(won || passedHoop, passedHoop ? 120 : 0);
        }
      },
      destroy() {},
    };
  },
};
