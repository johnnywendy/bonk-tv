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
      let nx = 0.18 + ((i * 0.29 + (ctx.seed % 11) * 0.06) % 0.64);
      let ny = 0.20 + ((i * 0.21 + 0.12) % 0.46);
      // Keep spawned ghosts away from dead center (0.5, 0.5) so no frame-1 auto-zap occurs!
      const dxC = nx - 0.5;
      const dyC = ny - 0.5;
      const distC = Math.hypot(dxC, dyC);
      if (distC < 0.27) {
        const pushAng = distC > 0.001 ? Math.atan2(dyC, dxC) : ang;
        nx = Math.max(0.15, Math.min(0.85, 0.5 + Math.cos(pushAng) * 0.3));
        ny = Math.max(0.18, Math.min(0.66, 0.46 + Math.sin(pushAng) * 0.24));
      }
      return {
        id: i,
        nx,
        ny: Math.min(0.68, ny),
        vx: Math.cos(ang) * pCfg.ghostSpeed,
        vy: Math.sin(ang) * pCfg.ghostSpeed,
        charge: 0,
        zapped: false,
      };
    });

    let beamX = ctx.w * 0.5;
    let beamY = ctx.h * 0.5;
    let handleX = beamX;
    let handleY = beamY + 48;
    let isTouchBeam = false;
    let beamMoved = false;
    let zappedCount = 0;
    let flickerT = 0;
    let done = false;
    let won = false;
    const keys = { l: false, r: false, u: false, d: false };

    // Innocent Pajama Alfonso decoy wandering the basement at LVL 4+ (blinding him flickers your beam!)
    const decoy = ctx.difficulty >= 4 ? {
      nx: 0.74, ny: 0.58, vx: -0.09, vy: 0.05, hitCd: 0,
    } : null;

    function setBeamFromPointer(x, y, e) {
      const yOff = ctx.touchYOffset ? ctx.touchYOffset(e, 48) : 0;
      isTouchBeam = yOff !== 0;
      handleX = x;
      handleY = y;
      beamX = Math.max(24, Math.min(ctx.w - 24, x));
      beamY = Math.max(36, Math.min(ctx.h - 36, y + yOff));
      beamMoved = true;
    }

    return {
      _debugState: () => ({ ghosts, decoy, beamX, beamY, zappedCount, count, done, won }),
      onPointerDown(x, y, e) { setBeamFromPointer(x, y, e); },
      onPointerMove(x, y, _dx, _dy, _down, e) { setBeamFromPointer(x, y, e); },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') { keys.l = true; beamMoved = true; }
        if (code === 'ArrowRight' || code === 'KeyD') { keys.r = true; beamMoved = true; }
        if (code === 'ArrowUp' || code === 'KeyW') { keys.u = true; beamMoved = true; }
        if (code === 'ArrowDown' || code === 'KeyS') { keys.d = true; beamMoved = true; }
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = false;
        if (code === 'ArrowUp' || code === 'KeyW') keys.u = false;
        if (code === 'ArrowDown' || code === 'KeyS') keys.d = false;
      },
      update(dt, _t, w, h) {
        if (done) return;
        if (flickerT > 0) flickerT = Math.max(0, flickerT - dt);
        const kSpeed = 480;
        if (keys.l) { beamX = Math.max(40, beamX - kSpeed * dt); isTouchBeam = false; }
        if (keys.r) { beamX = Math.min(w - 40, beamX + kSpeed * dt); isTouchBeam = false; }
        if (keys.u) { beamY = Math.max(40, beamY - kSpeed * dt); isTouchBeam = false; }
        if (keys.d) { beamY = Math.min(h - 40, beamY + kSpeed * dt); isTouchBeam = false; }

        const beamR = pCfg.beamRRef * Math.max(0.75, DS.viewportScale(w, h).s);

        // Move innocent Pajama Alfonso decoy
        if (decoy) {
          decoy.hitCd = Math.max(0, decoy.hitCd - dt);
          decoy.nx += decoy.vx * dt;
          decoy.ny += decoy.vy * dt;
          if (decoy.nx < 0.16 || decoy.nx > 0.84) decoy.vx *= -1;
          if (decoy.ny < 0.22 || decoy.ny > 0.66) decoy.vy *= -1;
          const dDist = Math.hypot(beamX - decoy.nx * w, beamY - decoy.ny * h);
          if (beamMoved && dDist < beamR * 0.65 && decoy.hitCd <= 0) {
            decoy.hitCd = 1.1;
            flickerT = 0.28;
            ctx.sound.bonk();
            ctx.juice.popWord('HEY!! MY EYES!! 🦙', decoy.nx * w, decoy.ny * h - 30, ctx.palette.yellow, 24);
          }
        }

        for (const gh of ghosts) {
          if (gh.zapped) continue;
          const panicMult = gh.charge > 0.12 ? 1.48 : 1.0;
          gh.nx += gh.vx * panicMult * dt;
          gh.ny += gh.vy * panicMult * dt;
          if (gh.nx < 0.14 || gh.nx > 0.86) gh.vx *= -1;
          if (gh.ny < 0.18 || gh.ny > 0.68) gh.vy *= -1;
          gh.nx = Math.max(0.14, Math.min(0.86, gh.nx));
          gh.ny = Math.max(0.18, Math.min(0.68, gh.ny));

          const gx = gh.nx * w;
          const gy = gh.ny * h;
          const dist = Math.hypot(beamX - gx, beamY - gy);
          if (beamMoved && flickerT <= 0 && dist < beamR) {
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
                ctx.juice.popWord('LIGHTS ON!! 💡', w * 0.5, h * 0.48, ctx.palette.mint, 36);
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
        ctx.scenes.drawVarietyStudio(g, w, h, t, { fever: won });

        const beamR = pCfg.beamRRef * Math.max(0.75, DS.viewportScale(w, h).s);

        // Draw innocent Pajama Alfonso decoy underneath darkness mask
        if (decoy) {
          const dx = decoy.nx * w;
          const dy = decoy.ny * h;
          ctx.drawPuppet(g, 'alpaca', decoy.hitCd > 0.5 ? 'shocked' : 'idle', dx, dy, 84, {
            rot: decoy.hitCd > 0.5 ? Math.sin(t * 30) * 0.2 : 0,
            label: 'DON’T ZAP!',
          });
        }

        for (const gh of ghosts) {
          if (gh.zapped) continue;
          const gx = gh.nx * w;
          const gy = gh.ny * h + Math.sin(t * 7 + gh.id) * 10;
          const dist = Math.hypot(beamX - gx, beamY - gy);
          const lit = dist < beamR + 24;
          const jitter = lit ? Math.sin(t * 50) * 6 : 0;
          ctx.drawProp(g, 'ghost', gx + jitter, gy, 94, 100, lit ? Math.sin(t * 20) * 0.16 : 0);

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

        // Dramatic Darkness Mask with Flashlight Cutout (flickers briefly if you blind Alfonso!)
        if (!won) {
          g.save();
          const effR = flickerT > 0 ? beamR * 0.45 : beamR;
          const darkGrad = g.createRadialGradient(beamX, beamY, effR * 0.55, beamX, beamY, effR * 1.32);
          darkGrad.addColorStop(0, 'rgba(10, 6, 22, 0)');
          darkGrad.addColorStop(0.68, 'rgba(10, 6, 22, 0.28)');
          darkGrad.addColorStop(1, 'rgba(10, 6, 22, 0.95)');
          g.fillStyle = darkGrad;
          g.fillRect(0, 0, w, h);

          // Spooky cyan eyes BLINK periodically in the dark (true Luigi's Mansion hunt!)
          for (const gh of ghosts) {
            if (gh.zapped) continue;
            const blinkCycle = (t + gh.id * 0.65) % 1.65;
            if (blinkCycle > 0.62) continue;
            const gx = gh.nx * w;
            const gy = gh.ny * h + Math.sin(t * 7 + gh.id) * 10;
            if (Math.hypot(beamX - gx, beamY - gy) > beamR) {
              g.fillStyle = 'rgba(29, 233, 233, 0.72)';
              g.beginPath();
              g.arc(gx - 10, gy - 4, 4.5, 0, Math.PI * 2);
              g.arc(gx + 10, gy - 4, 4.5, 0, Math.PI * 2);
              g.fill();
            }
          }

          const srcX = isTouchBeam ? handleX : 96;
          const srcY = isTouchBeam ? handleY : h - 78;
          const coneAng = Math.atan2(beamY - srcY, beamX - srcX);
          const perpX = -Math.sin(coneAng);
          const perpY = Math.cos(coneAng);
          const coneGrad = g.createLinearGradient(srcX, srcY, beamX, beamY);
          coneGrad.addColorStop(0, 'rgba(255, 224, 51, 0.34)');
          coneGrad.addColorStop(1, 'rgba(255, 224, 51, 0.06)');
          g.fillStyle = coneGrad;
          g.beginPath();
          g.moveTo(srcX + perpX * 8, srcY + perpY * 8);
          g.lineTo(beamX + perpX * (effR * 0.78), beamY + perpY * (effR * 0.78));
          g.lineTo(beamX - perpX * (effR * 0.78), beamY - perpY * (effR * 0.78));
          g.lineTo(srcX - perpX * 8, srcY - perpY * 8);
          g.closePath();
          g.fill();

          if (isTouchBeam) {
            g.save();
            g.translate(handleX, handleY);
            g.fillStyle = '#3B425E';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3.5;
            g.beginPath();
            g.roundRect(-10, -4, 20, 28, 6);
            g.fill();
            g.stroke();
            g.fillStyle = ctx.palette.yellow;
            g.beginPath();
            g.roundRect(-14, -12, 28, 12, 4);
            g.fill();
            g.stroke();
            g.restore();
          }

          g.strokeStyle = flickerT > 0 ? ctx.palette.magenta : ctx.palette.yellow;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(beamX, beamY, effR, 0, Math.PI * 2);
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
