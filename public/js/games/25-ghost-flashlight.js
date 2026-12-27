import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 25: BASEMENT ZAP! ("SHINE & ZAP!") — Darkness Flashlight Spotlight Hunt
 * Power went out in Studio 88! Drag Inspector Croak's bright flashlight beam
 * through the pitch-black basement to find & zap hiding cartoon Studio Ghosts!
 */
const scalingSpec = {
  id: 'ghost-flashlight',
  control: 'spotlight',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      count: DS.stepLvl(l, [2, 2, 3, 3, 3, 4, 4, 4, 5, 5]),
      ghostSpeed: DS.lerpLvl(l, 0.04, 0.20),
      beamRRef: DS.lerpLvl(l, 120, 74),
      chargeRate: DS.lerpLvl(l, 3.2, 4.8),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.count * (1 / p.chargeRate + 0.14);
  },
};

export const ghostFlashlight = {
  id: 'ghost-flashlight',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const count = pCfg.count;
    const ghosts = Array.from({ length: count }, (_, i) => {
      const ang = (i / count) * Math.PI * 2 + (ctx.seed % 7);
      return {
        id: i,
        nx: 0.2 + ((i * 0.29 + (ctx.seed % 11) * 0.06) % 0.62),
        ny: 0.25 + ((i * 0.23 + 0.14) % 0.5),
        vx: Math.cos(ang) * pCfg.ghostSpeed,
        vy: Math.sin(ang) * pCfg.ghostSpeed,
        charge: 0,
        zapped: false,
      };
    });

    let beamX = ctx.w * 0.5;
    let beamY = ctx.h * 0.5;
    let zappedCount = 0;
    let done = false;
    let won = false;
    const keys = { l: false, r: false, u: false, d: false };

    return {
      _debugState: () => ({ ghosts, zappedCount, count, done, won }),
      onPointerDown(x, y) { beamX = x; beamY = y; },
      onPointerMove(x, y) { beamX = x; beamY = y; },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = true;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = true;
        if (code === 'ArrowUp' || code === 'KeyW') keys.u = true;
        if (code === 'ArrowDown' || code === 'KeyS') keys.d = true;
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = false;
        if (code === 'ArrowUp' || code === 'KeyW') keys.u = false;
        if (code === 'ArrowDown' || code === 'KeyS') keys.d = false;
      },
      update(dt, _t, w, h) {
        if (done) return;
        const kSpeed = 480;
        if (keys.l) beamX = Math.max(40, beamX - kSpeed * dt);
        if (keys.r) beamX = Math.min(w - 40, beamX + kSpeed * dt);
        if (keys.u) beamY = Math.max(40, beamY - kSpeed * dt);
        if (keys.d) beamY = Math.min(h - 40, beamY + kSpeed * dt);

        const beamR = pCfg.beamRRef * Math.max(0.75, DS.viewportScale(w, h).s);
        for (const gh of ghosts) {
          if (gh.zapped) continue;
          gh.nx += gh.vx * dt;
          gh.ny += gh.vy * dt;
          if (gh.nx < 0.14 || gh.nx > 0.86) gh.vx *= -1;
          if (gh.ny < 0.2 || gh.ny > 0.78) gh.vy *= -1;
          gh.nx = Math.max(0.14, Math.min(0.86, gh.nx));
          gh.ny = Math.max(0.2, Math.min(0.78, gh.ny));

          const gx = gh.nx * w;
          const gy = gh.ny * h;
          const dist = Math.hypot(beamX - gx, beamY - gy);
          if (dist < beamR) {
            gh.charge += dt * pCfg.chargeRate;
            if (gh.charge >= 1) {
              gh.zapped = true;
              zappedCount++;
              ctx.sound.slap();
              ctx.sound.combo(zappedCount * 2);
              ctx.juice.hitstop(0.045);
              ctx.juice.punch(0, -8, 0.06, 10);
              ctx.juice.burst(gx, gy, {
                count: 18,
                shape: 'star',
                colors: [ctx.palette.cyan, ctx.palette.yellow, '#FFFFFF'],
                speed: 300,
                size: 13,
              });
              ctx.juice.popWord('BZZZT!! ⚡', gx, gy - 26, ctx.palette.cyan, 32);
              ctx.progress((zappedCount / count) * 100);
              if (zappedCount >= count) {
                done = true;
                won = true;
                ctx.sound.airhorn();
                ctx.juice.mangaFlash(3, ctx.palette.cyan);
                ctx.juice.popWord('POWER RESTORED!!', w * 0.5, h * 0.48, ctx.palette.mint, 36);
                ctx.complete(true, 145);
              }
            }
          } else {
            gh.charge = Math.max(0, gh.charge - dt * 1.4);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        // Haunted Studio Basement Wallpaper underneath darkness
        ctx.scenes.drawVarietyStudio(g, w, h, t, { fever: won });

        const beamR = pCfg.beamRRef * Math.max(0.75, DS.viewportScale(w, h).s);

        // Draw Ghosts on stage (only brightly visible when illuminated or won!)
        for (const gh of ghosts) {
          if (gh.zapped) continue;
          const gx = gh.nx * w;
          const gy = gh.ny * h + Math.sin(t * 7 + gh.id) * 10;
          const dist = Math.hypot(beamX - gx, beamY - gy);
          const lit = dist < beamR + 24;
          const jitter = lit ? Math.sin(t * 50) * 5 : 0;
          ctx.drawProp(g, 'ghost', gx + jitter, gy, 94, 100, lit ? Math.sin(t * 20) * 0.14 : 0);

          // Charging zap ring around illuminated ghost!
          if (gh.charge > 0.05) {
            g.save();
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = 6;
            g.beginPath();
            g.arc(gx, gy, 54, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * gh.charge);
            g.stroke();
            g.restore();
          }
        }

        // Dramatic Pitch-Black Darkness Mask with Bright Flashlight Cutout (cleared on win!)
        if (!won) {
          g.save();
          const darkGrad = g.createRadialGradient(beamX, beamY, beamR * 0.55, beamX, beamY, beamR * 1.32);
          darkGrad.addColorStop(0, 'rgba(10, 6, 22, 0)');
          darkGrad.addColorStop(0.68, 'rgba(10, 6, 22, 0.28)');
          darkGrad.addColorStop(1, 'rgba(10, 6, 22, 0.94)');
          g.fillStyle = darkGrad;
          g.fillRect(0, 0, w, h);

          // Glowing cyan spooky ghost-eyes peeking faintly in the dark so players get subtle radar cues!
          for (const gh of ghosts) {
            if (gh.zapped) continue;
            const gx = gh.nx * w;
            const gy = gh.ny * h + Math.sin(t * 7 + gh.id) * 10;
            if (Math.hypot(beamX - gx, beamY - gy) > beamR) {
              g.fillStyle = 'rgba(29, 233, 233, 0.45)';
              g.beginPath();
              g.arc(gx - 10, gy - 4, 4, 0, Math.PI * 2);
              g.arc(gx + 10, gy - 4, 4, 0, Math.PI * 2);
              g.fill();
            }
          }

          // Crisp Flashlight Lens Ring
          g.strokeStyle = ctx.palette.yellow;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(beamX, beamY, beamR, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }

        // Inspector Croak detective cameo bottom-left
        ctx.drawPuppet(g, 'frog', won ? 'hyped' : 'smug', 68, h - 64, 104, {
          speech: won ? 'CASE CLOSED!' : 'HOLD BEAM ON ’EM!',
          speechSide: 'right',
        });

        ctx.scenes.drawComicPill(
          g,
          won ? 'GHOSTS BUSTED!!' : `ZAP GHOSTS: ${zappedCount} / ${count}`,
          w * 0.5,
          30,
          won ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          15
        );
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(zappedCount >= count, 0);
        }
      },
      destroy() {},
    };
  },
};
