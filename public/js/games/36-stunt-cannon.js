import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 36: HUMAN CANNONBALL! ("FIRE CANNON!")
 * Perspective: 3/4 Circus Big-Top Stunt Arena Diorama — striped red/cream tent roof, tiered arena
 * bleachers, sawdust ring, wheeled chrome cannon, pedestal flaming hoop & splash pool!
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
    let rocco = null;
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
      const disc = Math.max(0, vy * vy + 2 * GRAV * (LAND_Y - START_Y));
      const tLand = (-vy + Math.sqrt(disc)) / GRAV;
      return Math.max(0.68, Math.min(0.90, START_X + vx * tLand));
    }

    function idealPoolX() {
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
        const INK = ctx.palette.ink;
        const ang = currentAngle();
        const aligned = !fired && Math.abs(predictYAtHoop(ang) - hoopYFrac) <= p.hoopRFrac * 0.85;
        const ringTop = h * 0.68;

        // 1. 3/4 CIRCUS BIG-TOP TENT INTERIOR (RADIATING STRIPES, BUNTING & TIERED BLEACHERS!)
        g.save();
        g.fillStyle = '#1D0E2E';
        g.fillRect(0, 0, w, h);

        // Converging striped circus tent canopy roof panels!
        const apexX = w * 0.5;
        const apexY = -40;
        const stripeN = 10;
        for (let i = 0; i < stripeN; i++) {
          const x0 = (w / stripeN) * i - 30;
          const x1 = (w / stripeN) * (i + 1) + 30;
          g.fillStyle = i % 2 === 0 ? '#7C1130' : '#2C1442';
          g.beginPath();
          g.moveTo(apexX, apexY);
          g.lineTo(x1, ringTop);
          g.lineTo(x0, ringTop);
          g.closePath();
          g.fill();
        }

        // Crossed circus spotlight beams sweeping from the big-top dome
        for (const [sx, tx] of [[w * 0.18, w * 0.56], [w * 0.82, w * 0.35]]) {
          const beam = g.createLinearGradient(sx, 0, tx, ringTop + 80);
          beam.addColorStop(0, 'rgba(255, 244, 175, 0.22)');
          beam.addColorStop(1, 'rgba(255, 244, 175, 0)');
          g.fillStyle = beam;
          g.beginPath();
          g.moveTo(sx - 12, 0);
          g.lineTo(sx + 12, 0);
          g.lineTo(tx + 84, ringTop + 80);
          g.lineTo(tx - 84, ringTop + 80);
          g.closePath();
          g.fill();
        }

        // Festive draped circus bunting pennant string along upper canopy
        const buntCols = ['#FF2E88', '#FACC15', '#1DE9E9', '#2EE89E'];
        g.strokeStyle = INK;
        g.lineWidth = 2.5;
        for (let b = 0; b < 9; b++) {
          const bx0 = (w / 9) * b;
          const bx1 = (w / 9) * (b + 1);
          const sag0 = Math.sin((b / 9) * Math.PI) * 26 + 52;
          const sag1 = Math.sin(((b + 1) / 9) * Math.PI) * 26 + 52;
          g.fillStyle = buntCols[b % buntCols.length];
          g.beginPath();
          g.moveTo(bx0, sag0);
          g.lineTo(bx1, sag1);
          g.lineTo((bx0 + bx1) * 0.5, (sag0 + sag1) * 0.5 + 22);
          g.closePath();
          g.fill();
          g.stroke();
        }

        // Tiered Big-Top Bleacher Seating & Audience Silhouettes around ring back wall!
        const bleacherTop = ringTop - 68;
        g.fillStyle = '#2B163A';
        g.fillRect(0, bleacherTop, w, 72);
        for (let row = 0; row < 3; row++) {
          const ry = bleacherTop + 10 + row * 18;
          g.fillStyle = row % 2 === 0 ? '#3E1E52' : '#311742';
          g.fillRect(0, ry, w, 10);
          g.fillStyle = '#180B24';
          for (let seat = 0; seat < 13; seat++) {
            const sx = (w / 12) * seat + (row % 2) * 12;
            g.beginPath();
            g.arc(sx, ry - 2, 7.5, 0, Math.PI * 2);
            g.fill();
          }
        }
        // Classic Red-and-Gold Circus Ring Wall Curb!
        g.fillStyle = '#B91C1C';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.fillRect(-2, ringTop - 16, w + 4, 18);
        g.strokeRect(-2, ringTop - 16, w + 4, 18);
        g.fillStyle = '#FACC15';
        g.fillRect(0, ringTop - 16, w, 5);
        g.restore();

        // 2. PERSPECTIVE SAWDUST CIRCUS RING FLOOR + FOREGROUND RING CURB!
        g.fillStyle = '#A1622B';
        g.fillRect(0, ringTop, w, h - ringTop);
        CINE.drawPerspectiveFloor(g, {
          x0: -60,
          x1: w + 60,
          topY: ringTop,
          botY: h + 10,
          topInset: 46,
          cols: 7,
          rows: 5,
          topColor: '#E5B26B',
          botColor: '#B57435',
          seamColor: 'rgba(92, 46, 14, 0.20)',
        });
        // Subtle foreground circus sawdust flecks & bottom red-gold ring border lip!
        g.save();
        g.fillStyle = 'rgba(255, 236, 179, 0.35)';
        for (let sd = 0; sd < 18; sd++) {
          const sdx = ((sd * 67 + 21) % Math.max(1, Math.floor(w - 20))) + 10;
          const sdy = ringTop + 14 + ((sd * 37) % Math.max(1, Math.floor(h - ringTop - 36)));
          g.beginPath();
          g.ellipse(sdx, sdy, 3.5, 1.5, 0.2, 0, Math.PI * 2);
          g.fill();
        }
        // Curved foreground circus ring curb rim framing bottom corners
        g.fillStyle = '#B91C1C';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(-4, h - 18);
        g.quadraticCurveTo(w * 0.5, h - 4, w + 4, h - 18);
        g.lineTo(w + 4, h + 4);
        g.lineTo(-4, h + 4);
        g.closePath();
        g.fill();
        g.stroke();
        g.strokeStyle = '#FACC15';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0, h - 15);
        g.quadraticCurveTo(w * 0.5, h - 1, w, h - 15);
        g.stroke();
        g.restore();

        // 3. DIEGETIC BIG-TOP RINGMASTER SIGNAL BANNER (LIGHTS UP BRIGHT MINT WHEN ALIGNED!)
        g.save();
        const bnW = Math.min(204, w * 0.56);
        const bnH = 34;
        const bnX = (w - bnW) * 0.5;
        const bnY = 10;
        g.fillStyle = won || aligned ? '#065F46' : done ? '#7F1D1D' : '#241036';
        g.strokeStyle = won || aligned ? ctx.palette.mint : done ? ctx.palette.magenta : '#FACC15';
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(bnX, bnY, bnW, bnH, 10);
        g.fill();
        g.stroke();
        for (const lx of [bnX + 14, bnX + bnW - 14]) {
          g.fillStyle = aligned || won ? '#6EE7B7' : '#FDE047';
          g.beginPath();
          g.arc(lx, bnY + bnH * 0.5, 5, 0, Math.PI * 2);
          g.fill();
        }
        const bnTxt = won ? '★ BULLSEYE! ★' : done ? 'CRASH!!' : aligned ? '🔥 FIRE NOW!!' : 'AIM & FIRE!';
        ctx.scenes.drawCelText(g, bnTxt, w * 0.5, bnY + bnH * 0.5 + 1, 13, aligned || won ? '#6EE7B7' : '#FDE047', 'center');
        g.restore();

        // 4. DOTTED PREDICTED TRAJECTORY ARC FROM CANNON MUZZLE TO HOOP!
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
            const r = step === steps ? 8 : 5;
            g.fillStyle = aligned ? ctx.palette.mint : 'rgba(255, 224, 51, 0.92)';
            g.strokeStyle = INK;
            g.lineWidth = 2.2;
            g.beginPath();
            g.arc(px, py, r, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
          g.restore();
        }

        // 5. PEDESTAL-MOUNTED 3D FLAMING CIRCUS HOOP!
        const hx = w * HOOP_X;
        const hy = h * hoopYFrac;
        const hr = h * p.hoopRFrac;
        g.save();
        const standFootY = h * 0.80;
        CINE.drawGroundedShadow(g, hx, standFootY + 4, 34, 8, 0.36);
        g.fillStyle = '#475569';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.fillRect(hx - 6, hy + hr - 4, 12, Math.max(12, standFootY - (hy + hr - 4)));
        g.strokeRect(hx - 6, hy + hr - 4, 12, Math.max(12, standFootY - (hy + hr - 4)));
        g.fillStyle = '#DC2626';
        g.beginPath();
        g.roundRect(hx - 26, standFootY - 8, 52, 14, 5);
        g.fill();
        g.stroke();

        // Warm blazing fire halo around the stunt hoop!
        g.fillStyle = aligned ? 'rgba(46, 232, 158, 0.24)' : 'rgba(255, 115, 26, 0.16)';
        g.beginPath();
        g.ellipse(hx, hy, hr * 0.65, hr * 1.18, 0, 0, Math.PI * 2);
        g.fill();
        // Bold licking flame tongues around hoop perimeter
        const flameCount = 16;
        for (let i = 0; i < flameCount; i++) {
          const theta = (i / flameCount) * Math.PI * 2 + t * 0.9;
          const fx = hx + Math.cos(theta) * (hr * 0.48);
          const fy = hy + Math.sin(theta) * (hr * 1.02);
          const flick = 15 + Math.sin(t * 22 + i * 1.9) * 6;
          const sway = Math.cos(t * 16 + i * 2.3) * 5;
          g.fillStyle = passedHoop || aligned ? ctx.palette.mint : '#FF5A1F';
          g.beginPath();
          g.moveTo(fx - 9, fy);
          g.quadraticCurveTo(fx + sway, fy - flick * 1.7, fx + sway * 0.5, fy - flick * 2.15);
          g.quadraticCurveTo(fx + 9, fy - flick * 0.7, fx + 9, fy);
          g.closePath();
          g.fill();

          g.fillStyle = passedHoop || aligned ? '#FFFFFF' : ctx.palette.yellow;
          g.beginPath();
          g.moveTo(fx - 5, fy - 1);
          g.quadraticCurveTo(fx + sway * 0.6, fy - flick * 1.15, fx + sway * 0.3, fy - flick * 1.4);
          g.quadraticCurveTo(fx + 5, fy - flick * 0.4, fx + 5, fy - 1);
          g.closePath();
          g.fill();
        }
        g.strokeStyle = INK;
        g.lineWidth = 14;
        g.beginPath();
        g.ellipse(hx, hy, hr * 0.45, hr, 0, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = passedHoop || aligned ? ctx.palette.mint : ctx.palette.tangerine;
        g.lineWidth = 9;
        g.stroke();
        g.strokeStyle = ctx.palette.yellow;
        g.lineWidth = 3.5;
        g.stroke();
        g.restore();

        // 6. INFLATABLE CIRCUS SPLASH POOL (CLAMPED CLEANLY INSIDE RIGHT MARGIN!)
        const rawPoolX = w * (fired && passedHoop ? firedLandX : idealPoolX());
        const poolX = Math.min(w - 60, Math.max(w * 0.68, rawPoolX));
        const poolY = h * 0.82;
        CINE.drawGroundedShadow(g, poolX, poolY + 14, 56, 15, 0.38);
        g.save();
        g.fillStyle = '#0284C7';
        g.strokeStyle = INK;
        g.lineWidth = 4.5;
        g.beginPath();
        g.ellipse(poolX, poolY + 6, 52, 19, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = ctx.palette.cyan;
        g.beginPath();
        g.ellipse(poolX, poolY, 48, 15, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.85)';
        g.lineWidth = 2.5;
        g.beginPath();
        g.ellipse(poolX, poolY, 28 + Math.sin(t * 6) * 4, 6.5, 0, 0, Math.PI * 2);
        g.stroke();
        // Cute tiny floating circus target buoy inside splash pool!
        g.fillStyle = '#EF4444';
        g.strokeStyle = INK;
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(poolX + 12, poolY - 1, 9, 4, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // 7. GROUNDED CHROME STUNT CANNON + ROCCO PEEKING PLAYFULLY OUT OF THE MUZZLE!
        const cx = w * START_X;
        const cy = h * 0.74;
        CINE.drawGroundedShadow(g, cx + 6, cy + 40, 56, 14, 0.44);
        const cs = cannonSpring.v;
        ctx.drawProp(g, 'cannon', cx, cy, 128 * (1 + (cs - 1) * 0.1), 96, ang + 0.35);
        if (!rocco) {
          const mx = cx + Math.cos(ang) * 54;
          const my = cy + Math.sin(ang) * 54;
          ctx.drawPuppet(g, 'goat', aligned ? 'hyped' : 'smug', mx, my, 74, {
            rot: ang + Math.PI * 0.35,
            sticker: false,
          });
        }

        if (rocco) {
          // Grounded moving shadow on sawdust floor beneath flying Rocco!
          CINE.drawGroundedShadow(g, rocco.xFrac * w, h * 0.82, 26, 7, 0.3);
          ctx.drawPuppet(g, 'goat', won ? 'hyped' : done ? 'shocked' : 'hyped', rocco.xFrac * w, rocco.yFrac * h, 86, {
            rot: Math.atan2(rocco.vyFrac, rocco.vxFrac),
            armWave: t * 22,
            sticker: false,
          });
        }

        if (done && !won) {
          CINE.drawDangerVignette(g, w, h, 0.6, '255, 46, 136');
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
