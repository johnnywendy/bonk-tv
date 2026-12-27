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
    const cannonSpring = ctx.spring(1, 320, 12);

    function currentAngle() {
      // Sweeps smoothly between -1.18 rad (steep) and -0.35 rad (flat)
      return -0.76 + Math.sin(aimPhase) * 0.42;
    }

    function predictYAtHoop(ang) {
      // Normalized projectile equation from (0.14, 0.72) to hoop at x = 0.56
      const speed = 1.48;
      const vx = Math.cos(ang) * speed;
      const vy = Math.sin(ang) * speed;
      const grav = 1.65;
      const t = (0.56 - 0.14) / Math.max(0.2, vx);
      return 0.72 + vy * t + 0.5 * grav * t * t;
    }

    function fire() {
      if (fired || done) return;
      fired = true;
      cannonSpring.impulse(10);
      const ang = currentAngle();
      const speed = 1.48;
      rocco = {
        xFrac: 0.14,
        yFrac: 0.72,
        vxFrac: Math.cos(ang) * speed,
        vyFrac: Math.sin(ang) * speed,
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
          aligned: Math.abs(predY - hoopYFrac) <= p.hoopRFrac * 0.78,
          done,
          won,
        };
      },
      onPointerDown() { fire(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') fire(); },
      update(dt, t) {
        cannonSpring.step(dt);
        if (done) return;
        if (p.movingHoop && !fired) {
          hoopYFrac = 0.38 + Math.sin(t * 2.8) * 0.11;
        }
        if (!fired) {
          aimPhase += p.aimSpeed * dt;
        } else if (rocco) {
          rocco.vyFrac += 1.65 * dt;
          rocco.xFrac += rocco.vxFrac * dt;
          rocco.yFrac += rocco.vyFrac * dt;
          ctx.progress(Math.min(92, ((rocco.xFrac - 0.14) / 0.7) * 90));

          if (!passedHoop && Math.abs(rocco.xFrac - 0.56) < 0.055) {
            if (Math.abs(rocco.yFrac - hoopYFrac) <= p.hoopRFrac) {
              passedHoop = true;
              ctx.sound.combo(4);
              ctx.juice.hitstop(0.035);
              ctx.juice.burst(ctx.w * 0.56, ctx.h * hoopYFrac, { count: 16, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.tangerine], speed: 280, size: 12 });
              ctx.juice.popWord('FLAMING RING!!', ctx.w * 0.56, ctx.h * (hoopYFrac - 0.12), ctx.palette.yellow, 28);
            }
          }

          if (rocco.yFrac >= 0.78 || rocco.xFrac > 1.05) {
            done = true;
            won = passedHoop;
            if (won) {
              ctx.sound.splash();
              ctx.sound.airhorn();
              ctx.juice.mangaFlash(3, ctx.palette.cyan);
              ctx.juice.popWord('SPLASHDOWN!! 💦', ctx.w * 0.78, ctx.h * 0.62, ctx.palette.mint, 34);
              ctx.progress(100);
              ctx.complete(true, 150);
            } else {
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

        // Dotted predicted flight path while aiming!
        if (!fired) {
          g.save();
          g.fillStyle = aligned ? ctx.palette.mint : 'rgba(255, 224, 51, 0.75)';
          const spd = 1.48;
          const vx = Math.cos(ang) * spd;
          const vy = Math.sin(ang) * spd;
          for (let step = 1; step <= 8; step++) {
            const tt = step * 0.055;
            const px = (0.14 + vx * tt) * w;
            const py = (0.72 + vy * tt + 0.5 * 1.65 * tt * tt) * h;
            g.beginPath();
            g.arc(px, py, 5.5, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
        }

        // Flaming Stunt Hoop!
        const hx = w * 0.56;
        const hy = h * hoopYFrac;
        const hr = h * p.hoopRFrac;
        g.save();
        g.strokeStyle = passedHoop ? ctx.palette.mint : ctx.palette.tangerine;
        g.lineWidth = 10;
        g.beginPath();
        g.ellipse(hx, hy, hr * 0.45, hr, 0, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = ctx.palette.yellow;
        g.lineWidth = 4;
        g.stroke();
        g.restore();

        // Tiny Inflatable Kiddie Pool on right!
        g.save();
        g.fillStyle = ctx.palette.cyan;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.ellipse(w * 0.82, h * 0.82, 54, 18, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // Chrome Stunt Cannon on left!
        const cs = cannonSpring.v;
        ctx.drawProp(g, 'cannon', w * 0.14, h * 0.74, 128 * (1 + (cs - 1) * 0.1), 96, ang + 0.35);

        // Flying Rocco!
        if (rocco) {
          ctx.drawPuppet(g, 'goat', won ? 'hyped' : done ? 'shocked' : 'hyped', rocco.xFrac * w, rocco.yFrac * h, 86, {
            rot: Math.atan2(rocco.vyFrac, rocco.vxFrac),
            armWave: t * 22,
          });
        } else {
          ctx.drawPuppet(g, 'goat', 'smug', w * 0.18, h * 0.65, 70, { rot: ang + 0.6 });
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(won, 0);
        }
      },
      destroy() {},
    };
  },
};
