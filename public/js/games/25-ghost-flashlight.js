import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 25: BASEMENT ZAP! ("SHINE & ZAP!")
 * PERSPECTIVE: FIRST-PERSON POV (Chrome Flashlight Barrel in 1-Point Perspective Studio Basement!)
 * Aim your foreground ribbed chrome D-Cell flashlight into the pitch-black 1-point perspective
 * Studio 88 prop basement! Volumetric dusty beam illuminates receding timber prop shelves,
 * blinking ghosts in the dark, and ghost-trap LED pips mounted on the flashlight collar!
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
    let beamY = ctx.h * 0.44;
    let handleX = beamX;
    let handleY = beamY + 48;
    let isTouchBeam = false;
    let beamMoved = false;
    let zappedCount = 0;
    let flickerT = 0;
    let done = false;
    let won = false;
    const keys = { l: false, r: false, u: false, d: false };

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

        const beamR = pCfg.beamRRef * Math.max(0.75, DS.viewportScale(w, h).s);
        const vpX = w * 0.5;
        const backTopY = Math.round(h * 0.24);
        const backBotY = Math.round(h * 0.62);
        const backHalfW = Math.min(82, w * 0.22);

        // 1. 1-POINT PERSPECTIVE STUDIO 88 PROP BASEMENT & TIMBER STORAGE SHELVES!
        g.save();
        // Basement concrete ceiling & back wall
        g.fillStyle = '#1E293B';
        g.fillRect(0, 0, w, backBotY);
        // Overhead exposed copper boiler pipes receding into basement depth
        g.strokeStyle = '#B45309';
        g.lineWidth = 6;
        for (const ox of [-0.26, 0.26]) {
          g.beginPath(); g.moveTo(vpX + ox * w, 0); g.lineTo(vpX + ox * backHalfW * 1.4, backTopY); g.stroke();
        }
        // Back brick basement wall & heavy steel boiler door at vanishing point
        g.fillStyle = '#334155';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.fillRect(vpX - backHalfW, backTopY, backHalfW * 2, backBotY - backTopY);
        g.strokeRect(vpX - backHalfW, backTopY, backHalfW * 2, backBotY - backTopY);
        // Steel utility door + yellow hazard stripe
        g.fillStyle = '#475569';
        g.fillRect(vpX - 36, backTopY + 34, 72, backBotY - backTopY - 34);
        g.strokeRect(vpX - 36, backTopY + 34, 72, backBotY - backTopY - 34);
        g.fillStyle = '#FACC15';
        g.fillRect(vpX - 28, backTopY + 52, 56, 12);
        ctx.scenes.drawCelText(g, '88', vpX, backTopY + 58, 10, ctx.palette.ink);

        // 1-Point Perspective Concrete Basement Floor!
        CINE.drawPerspectiveFloor(g, {
          x0: -20,
          x1: w + 20,
          topY: backBotY,
          botY: h,
          topInset: vpX - backHalfW,
          vx: vpX,
          vy: backTopY,
          cols: 6,
          rows: 5,
          topColor: '#475569',
          botColor: '#1E293B',
          seamColor: 'rgba(15, 23, 42, 0.45)',
        });

        // Left & Right Perspective Timber Prop-Storage Shelving Bays packed with crates & film cans!
        for (const side of [-1, 1]) {
          const ex = side < 0 ? 0 : w;
          const bx = vpX + side * backHalfW;
          g.fillStyle = '#292524';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.moveTo(ex, 0); g.lineTo(bx, backTopY);
          g.lineTo(bx, backBotY); g.lineTo(ex, h);
          g.closePath();
          g.fill(); g.stroke();
          // 3 receding wooden prop shelves + stacked prop boxes!
          for (let sh = 0; sh < 3; sh++) {
            const f = 0.24 + sh * 0.24;
            const yE = h * f;
            const yB = backTopY + (backBotY - backTopY) * f;
            g.strokeStyle = '#92400E';
            g.lineWidth = 6;
            g.beginPath(); g.moveTo(ex, yE); g.lineTo(bx, yB); g.stroke();
            for (let b = 0; b < 3; b++) {
              const d = 0.22 + b * 0.28;
              const px = bx + (ex - bx) * d;
              const py = yB + (yE - yB) * d;
              const bw = 14 + d * 24;
              const bh = 16 + d * 28;
              g.fillStyle = (b + sh) % 2 === 0 ? '#78350F' : '#4338CA';
              g.strokeStyle = ctx.palette.ink;
              g.lineWidth = 2.5;
              g.fillRect(side < 0 ? px : px - bw, py - bh, bw, bh);
              g.strokeRect(side < 0 ? px : px - bw, py - bh, bw, bh);
            }
          }
        }
        g.restore();

        // 2. INNOCENT PAJAMA ALFONSO DECOY (LVL 4+) & STUDIO GHOSTS INSIDE BASEMENT!
        if (decoy) {
          const dx = decoy.nx * w;
          const dy = decoy.ny * h;
          ctx.drawPuppet(g, 'alpaca', decoy.hitCd > 0.5 ? 'shocked' : 'idle', dx, dy, 84, {
            rot: decoy.hitCd > 0.5 ? Math.sin(t * 30) * 0.2 : 0,
            sticker: false,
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
            g.strokeStyle = ctx.palette.cyan;
            g.lineWidth = 7;
            g.lineCap = 'round';
            g.beginPath();
            g.arc(gx, gy, 54, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * gh.charge);
            g.stroke();
            g.restore();
          }
        }

        // 3. DRAMATIC BASEMENT DARKNESS MASK, VOLUMETRIC DUSTY BEAM & BLINKING GHOST EYES!
        const flashBaseX = w * 0.5;
        const flashBaseY = h - 22;
        const aimAng = Math.atan2(beamY - flashBaseY, beamX - flashBaseX);
        const lensX = flashBaseX + Math.cos(aimAng) * 58;
        const lensY = flashBaseY + Math.sin(aimAng) * 58;

        if (!won) {
          g.save();
          const effR = flickerT > 0 ? beamR * 0.45 : beamR;
          const darkGrad = g.createRadialGradient(beamX, beamY, effR * 0.45, beamX, beamY, effR * 1.42);
          darkGrad.addColorStop(0, 'rgba(8, 6, 20, 0)');
          darkGrad.addColorStop(0.68, 'rgba(8, 6, 20, 0.30)');
          darkGrad.addColorStop(1, 'rgba(8, 6, 20, 0.83)');
          g.fillStyle = darkGrad;
          g.fillRect(0, 0, w, h);

          // Eerie corner cobwebs & faint green backlit EXIT sign above distant boiler door!
          g.strokeStyle = 'rgba(148, 163, 184, 0.24)';
          g.lineWidth = 1.6;
          for (const side of [-1, 1]) {
            const cx = side < 0 ? 0 : w;
            for (let k = 0; k < 4; k++) {
              const ang = (side < 0 ? 0 : Math.PI * 0.5) + k * 0.45;
              g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx + Math.cos(ang) * 76, Math.sin(ang) * 76); g.stroke();
            }
            for (const r of [26, 48, 68]) {
              g.beginPath(); g.arc(cx, 0, r, side < 0 ? 0 : Math.PI * 0.5, side < 0 ? Math.PI * 0.5 : Math.PI); g.stroke();
            }
          }
          g.fillStyle = 'rgba(16, 185, 129, 0.45)';
          g.fillRect(vpX - 24, backTopY + 8, 48, 14);
          ctx.scenes.drawCelText(g, 'EXIT', vpX, backTopY + 15.5, 9, '#A7F3D0');

          // Eerie cyan blinking ghost eyes glowing out in the dark shelves!
          for (const gh of ghosts) {
            if (gh.zapped) continue;
            const blinkCycle = (t + gh.id * 0.65) % 1.65;
            if (blinkCycle > 0.70) continue;
            const gx = gh.nx * w;
            const gy = gh.ny * h + Math.sin(t * 7 + gh.id) * 10;
            if (Math.hypot(beamX - gx, beamY - gy) > beamR) {
              g.fillStyle = 'rgba(29, 233, 233, 0.88)';
              g.beginPath();
              g.arc(gx - 10, gy - 4, 5, 0, Math.PI * 2);
              g.arc(gx + 10, gy - 4, 5, 0, Math.PI * 2);
              g.fill();
            }
          }

          // Volumetric Dusty Golden Beam Cone streaming directly out of the foreground flashlight lens!
          const coneAng = Math.atan2(beamY - lensY, beamX - lensX);
          const perpX = -Math.sin(coneAng);
          const perpY = Math.cos(coneAng);
          const coneGrad = g.createLinearGradient(lensX, lensY, beamX, beamY);
          coneGrad.addColorStop(0, 'rgba(254, 240, 138, 0.46)');
          coneGrad.addColorStop(1, 'rgba(254, 240, 138, 0.07)');
          g.fillStyle = coneGrad;
          g.beginPath();
          g.moveTo(lensX + perpX * 18, lensY + perpY * 18);
          g.lineTo(beamX + perpX * (effR * 0.88), beamY + perpY * (effR * 0.88));
          g.lineTo(beamX - perpX * (effR * 0.88), beamY - perpY * (effR * 0.88));
          g.lineTo(lensX - perpX * 18, lensY - perpY * 18);
          g.closePath();
          g.fill();

          // Floating sunlit dust motes illuminated inside the flashlight beam!
          g.fillStyle = 'rgba(255, 251, 210, 0.72)';
          for (let dm = 0; dm < 8; dm++) {
            const u = ((dm / 8) + t * 0.12) % 1;
            const mx = lensX + (beamX - lensX) * u + Math.sin(t * 3 + dm * 2) * (10 + u * 26);
            const my = lensY + (beamY - lensY) * u + Math.cos(t * 2.5 + dm) * 14;
            g.beginPath(); g.arc(mx, my, 2.2, 0, Math.PI * 2); g.fill();
          }

          // Crisp Flashlight Spotlight Reticle Ring
          g.strokeStyle = flickerT > 0 ? ctx.palette.magenta : 'rgba(254, 240, 138, 0.88)';
          g.lineWidth = 4;
          g.beginPath(); g.arc(beamX, beamY, effR, 0, Math.PI * 2); g.stroke();
          g.restore();
        }

        // 4. FOREGROUND FIRST-PERSON POV RIBBED CHROME FLASHLIGHT BARREL + RED SLIDE SWITCH!
        g.save();
        g.translate(flashBaseX, flashBaseY);
        g.rotate(aimAng + Math.PI * 0.5);

        // Heavy chrome D-cell flashlight barrel extending cleanly OFF bottom edge!
        g.fillStyle = '#334155';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath(); g.roundRect(-24, -18, 48, 86, 12); g.fill(); g.stroke();

        // Ribbed heavy-duty chrome grip ridges + tactile red power thumb switch
        g.strokeStyle = '#94A3B8';
        g.lineWidth = 3;
        for (let ry = -4; ry <= 24; ry += 8) {
          g.beginPath(); g.moveTo(-19, ry); g.lineTo(19, ry); g.stroke();
        }
        g.fillStyle = '#EF4444';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.8;
        g.beginPath(); g.roundRect(-7, -14, 14, 18, 4); g.fill(); g.stroke();

        // Flared yellow rubber & chrome flashlight reflector head!
        g.fillStyle = '#FACC15';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(-24, -18); g.lineTo(-34, -56);
        g.lineTo(34, -56); g.lineTo(24, -18);
        g.closePath();
        g.fill(); g.stroke();
        g.fillStyle = won ? '#2EE89E' : '#FEF08A';
        g.beginPath(); g.ellipse(0, -56, 32, 9, 0, 0, Math.PI * 2); g.fill(); g.stroke();

        // Sculpted white gloved fingers wrapping cleanly around lower flashlight barrel!
        g.fillStyle = '#FFFDF7';
        g.lineWidth = 3.8;
        g.beginPath(); g.ellipse(-20, 16, 13, 20, 0.15, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.ellipse(20, 16, 13, 20, -0.15, 0, Math.PI * 2); g.fill(); g.stroke();
        g.restore();

        // Tightly Fitted Diegetic Ghost-Trap LED Indicator Plaque top-left (Zero wasted space!)
        g.save();
        const ledGap = 24;
        const ledBoxW = count * ledGap + 24;
        g.fillStyle = 'rgba(15, 23, 42, 0.92)';
        g.strokeStyle = '#22D3EE';
        g.lineWidth = 3;
        g.beginPath(); g.roundRect(14, 14, ledBoxW, 30, 10); g.fill(); g.stroke();
        for (let i = 0; i < count; i++) {
          const zapped = i < zappedCount;
          const lx = 26 + ledGap * 0.5 + i * ledGap;
          g.fillStyle = zapped ? '#2EE89E' : '#1E293B';
          g.strokeStyle = zapped ? '#FFFFFF' : '#38BDF8';
          g.lineWidth = 2.2;
          g.beginPath(); g.arc(lx, 29, 7.5, 0, Math.PI * 2); g.fill(); g.stroke();
        }
        g.restore();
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
