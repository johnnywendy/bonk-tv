import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 11: VOLCANO TOAST! ("SNAG TOAST!")
 * PERSPECTIVE: DOLLHOUSE / ARCHITECTURAL CUTAWAY (Rooftop Skylight Breakfast Counter!)
 * A thick oak butcher-block breakfast bar cutaway beneath an angled attic skylight looking
 * over sunset Tokyo Tower. A cutaway red chrome Volcano Toaster (with visible compression
 * coil spring!) fires spinning golden & charcoal toast arcs across the sky onto Banzai's plate!
 */
const scalingSpec = {
  id: 'toast-catch',
  control: 'catch',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [2, 2, 3, 3, 3, 3, 4, 4, 4, 4]),
      spawnInterval: DS.lerpLvl(l, 0.92, 0.35),
      flightSec: DS.lerpLvl(l, 1.24, 0.62),
      catchPadRef: DS.lerpLvl(l, 78, 54),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.22 + (p.goal - 1) * p.spawnInterval + p.flightSec;
  },
};

export const toastCatch = {
  id: 'toast-catch',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const goal = pCfg.goal;
    let caught = 0;
    let px = ctx.w * 0.62;
    let targetX = px;
    let done = false;
    let spawnTimer = 0.20;
    let toasterRecoil = 0;
    const toasts = [];
    const keys = { left: false, right: false };
    const plateSpring = ctx.spring(1, 320, 13);

    function getCatchPad(w, h) {
      return pCfg.catchPadRef * Math.max(0.72, DS.viewportScale(w, h).s);
    }

    function getCatchY(h) {
      const plateY = h * 0.77 - 52;
      return Math.max(h * 0.35, plateY - 10 - caught * 14);
    }

    let spawnIdx = 0;
    let burntCooldown = 0;
    let yuckFlash = 0;
    function launchToast(w, h) {
      toasterRecoil = 1;
      ctx.sound.boing();
      const idx = spawnIdx++;
      const zones = [0.27, 0.41, 0.81];
      const baseZone = zones[(idx + Math.floor(rng() * 2)) % zones.length];
      const frac = Math.max(0.25, Math.min(0.86, baseZone + (rng() - 0.5) * 0.08));
      const landingX = w * frac;
      const flightSec = pCfg.flightSec;
      const sx = w * 0.13;
      const sy = h * 0.72;
      const gAcc = h * 2.15;
      const vx = (landingX - sx) / flightSec;
      const vy = -0.5 * gAcc * flightSec - h * 0.06;
      const isGolden = caught === goal - 1;
      toasts.push({ x: sx, y: sy, vx, vy, landingX, gAcc, rot: 0, vrot: 6 + rng() * 5, active: true, burnt: false, golden: isGolden, trail: [] });

      if (ctx.difficulty >= 3 && burntCooldown <= 0 && toasts.length <= 2 && rng() < 0.5) {
        burntCooldown = 2;
        const bFrac = frac > 0.55 ? (0.26 + rng() * 0.12) : (0.78 + rng() * 0.08);
        const bLandX = w * bFrac;
        const bFlight = flightSec * 1.15;
        toasts.push({
          x: sx, y: sy,
          vx: (bLandX - sx) / bFlight,
          vy: -0.5 * gAcc * bFlight - h * 0.04,
          landingX: bLandX, gAcc,
          rot: 0, vrot: -7,
          active: true, burnt: true, golden: false, trail: [],
        });
      } else {
        burntCooldown = Math.max(0, burntCooldown - 1);
      }

      ctx.juice.burst(sx, sy - 20, {
        count: 8,
        shape: 'star',
        colors: [ctx.palette.yellow, ctx.palette.tangerine],
        speed: 180,
        size: 9,
      });
    }

    return {
      _debugState: () => ({ toasts, px, caught, goal, done }),
      onPointerDown(x) { targetX = x; },
      onPointerMove(x, _y, _dx, _dy, down) { if (down) targetX = x; },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
        if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
      },
      update(dt, _t, w, h) {
        plateSpring.step(dt);
        if (toasterRecoil > 0) toasterRecoil = Math.max(0, toasterRecoil - dt * 4);
        if (yuckFlash > 0) yuckFlash = Math.max(0, yuckFlash - dt);
        if (done) return;

        if (keys.left) targetX -= w * 0.85 * dt;
        if (keys.right) targetX += w * 0.85 * dt;
        const minPlateX = Math.max(w * 0.27, w * 0.13 + 38 + getCatchPad(w, h) * 0.55);
        targetX = Math.max(minPlateX, Math.min(w * 0.88, targetX));
        px += (targetX - px) * Math.min(1, dt * 18);

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          launchToast(w, h);
          spawnTimer = pCfg.spawnInterval;
        }

        const catchY = getCatchY(h);
        const catchPad = getCatchPad(w, h);
        for (let i = toasts.length - 1; i >= 0; i--) {
          const ts = toasts[i];
          ts.trail.push({ x: ts.x, y: ts.y });
          if (ts.trail.length > 10) ts.trail.shift();
          ts.vy += (ts.gAcc || h * 2.15) * dt;
          ts.x += ts.vx * dt;
          ts.y += ts.vy * dt;
          ts.rot += ts.vrot * dt;

          const effPad = ts.burnt ? catchPad * 0.58 : catchPad;
          if (ts.vy > 0 && Math.abs(ts.y - catchY) < 46 && Math.abs(ts.x - px) < effPad) {
            toasts.splice(i, 1);
            if (ts.burnt) {
              caught = Math.max(0, caught - 1);
              yuckFlash = 0.55;
              plateSpring.impulse(-8);
              ctx.sound.bonk();
              ctx.juice.punch(10, 6, 0.05, 9);
              ctx.juice.popWord('BURNT!! COUGH!! 💨', px, catchY - 46, ctx.palette.magenta, 26);
              ctx.progress((caught / goal) * 100);
              continue;
            }
            caught++;
            plateSpring.impulse(8);
            ctx.sound.combo(caught * 2);
            ctx.juice.hitstop(0.035);
            ctx.juice.punch(0, 8, 0.05, 8);
            ctx.juice.burst(px, catchY, {
              count: 14,
              shape: 'star',
              colors: [ctx.palette.yellow, '#F8DCA4', ctx.palette.mint],
              speed: 250,
              size: 11,
            });
            ctx.juice.popWord(
              ts.golden ? '👑 KING TOAST!!' : caught === 1 ? 'CRUNCH!' : caught === 2 ? 'BUTTERED!!' : 'BREAKFAST!!',
              px,
              catchY - 46,
              ctx.palette.yellow,
              28
            );
            ctx.progress((caught / goal) * 100);
            if (caught >= goal) {
              done = true;
              ctx.sound.airhorn();
              ctx.juice.mangaFlash(3, ctx.palette.yellow);
              ctx.complete(true, 130);
              break;
            }
          } else if (ts.y > h + 60) {
            toasts.splice(i, 1);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const counterTopY = Math.round(h * 0.77);
        const winPadX = 18;
        const winTopY = 44;
        const winBotY = counterTopY - 10;

        // 1. DOLLHOUSE ROOFTOP LOFT CAFE WALL & HUGE SKYLIGHT OVER SUNSET TOKYO SKYLINE!
        g.save();
        // Warm cream tiled café interior wall framing the panoramic skylight
        g.fillStyle = '#FEF3C7';
        g.fillRect(0, 0, w, counterTopY);
        g.strokeStyle = 'rgba(180, 83, 9, 0.14)';
        g.lineWidth = 2;
        for (let ty = 0; ty < counterTopY; ty += 26) {
          g.beginPath(); g.moveTo(0, ty); g.lineTo(w, ty); g.stroke();
        }
        for (let tx = 0; tx < w; tx += 36) {
          g.beginPath(); g.moveTo(tx, 0); g.lineTo(tx, counterTopY); g.stroke();
        }

        // Exposed timber ceiling beam across top of café cutaway
        CINE.drawCutawaySlab(g, 0, 0, w, 34, {
          topColor: '#78350F',
          faceColor: '#5C2409',
          trimColor: '#B45309',
          rivets: false,
        });

        // Panoramic Arched Café Window Looking Out Over Golden-Hour Tokyo Skyline!
        g.save();
        g.beginPath();
        g.roundRect(winPadX, winTopY, w - winPadX * 2, winBotY - winTopY, [18, 18, 6, 6]);
        g.clip();

        // Sunset sky gradient (peach-coral → golden amber → warm twilight violet)
        const skyGrad = g.createLinearGradient(0, winTopY, 0, winBotY);
        skyGrad.addColorStop(0, '#4C1D95');
        skyGrad.addColorStop(0.38, '#DB2777');
        skyGrad.addColorStop(0.72, '#FB923C');
        skyGrad.addColorStop(1, '#FDE047');
        g.fillStyle = skyGrad;
        g.fillRect(winPadX, winTopY, w - winPadX * 2, winBotY - winTopY);

        // Giant Warm Setting Sun behind Tokyo skyline
        const sunX = w * 0.68;
        const sunY = winBotY - 74;
        const sunGlow = g.createRadialGradient(sunX, sunY, 12, sunX, sunY, 96);
        sunGlow.addColorStop(0, 'rgba(255, 251, 210, 0.95)');
        sunGlow.addColorStop(0.45, 'rgba(253, 224, 71, 0.45)');
        sunGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
        g.fillStyle = sunGlow;
        g.beginPath(); g.arc(sunX, sunY, 96, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#FFFBEB';
        g.beginPath(); g.arc(sunX, sunY, 34, 0, Math.PI * 2); g.fill();

        // Soft drifting sunset clouds (outer ink/tint first = seamless!)
        const cloudShift = (t * 8) % (w + 120);
        for (const [cx0, cy0, cr] of [[w * 0.24, winTopY + 76, 26], [w * 0.78, winTopY + 110, 22]]) {
          const cx = ((cx0 + cloudShift) % (w + 90)) - 45;
          g.fillStyle = 'rgba(255, 241, 242, 0.42)';
          g.beginPath();
          g.arc(cx - cr * 0.8, cy0 + 4, cr * 0.65, 0, Math.PI * 2);
          g.arc(cx, cy0 - 4, cr, 0, Math.PI * 2);
          g.arc(cx + cr * 0.85, cy0 + 5, cr * 0.62, 0, Math.PI * 2);
          g.fill();
        }

        // Parallax Distant Tokyo Skyline Silhouette + Iconic Tokyo Tower!
        g.fillStyle = '#3B0764';
        const bldgs = [
          [0.05, 58, 92], [0.18, 46, 126], [0.31, 62, 82],
          [0.52, 52, 114], [0.66, 48, 88], [0.80, 68, 134],
        ];
        for (const [fx, bw, bh] of bldgs) {
          g.fillRect(w * fx, winBotY - bh, bw, bh);
          // Warm lit sunset window grid
          g.fillStyle = 'rgba(254, 240, 138, 0.42)';
          for (let wy = winBotY - bh + 10; wy < winBotY - 12; wy += 14) {
            for (let wx = w * fx + 8; wx < w * fx + bw - 10; wx += 12) {
              if (((wx + wy) % 3) !== 0) g.fillRect(wx, wy, 6, 8);
            }
          }
          g.fillStyle = '#3B0764';
        }
        // Iconic Red/Orange Tokyo Tower Lattice Silhouette!
        const towX = w * 0.44;
        g.fillStyle = '#701A75';
        g.beginPath();
        g.moveTo(towX, winBotY - 188);
        g.lineTo(towX + 28, winBotY);
        g.lineTo(towX - 28, winBotY);
        g.closePath();
        g.fill();
        g.fillStyle = '#F43F5E';
        g.fillRect(towX - 13, winBotY - 118, 26, 9);
        g.fillRect(towX - 8, winBotY - 152, 16, 7);

        // Café Window Mullion Cross-Bars + Subtle Glass Glare Diagonal!
        g.fillStyle = 'rgba(255, 255, 255, 0.08)';
        g.beginPath();
        g.moveTo(winPadX + 26, winTopY); g.lineTo(winPadX + 76, winTopY);
        g.lineTo(winPadX, winTopY + 180); g.lineTo(winPadX, winTopY + 115);
        g.closePath();
        g.fill();
        g.strokeStyle = '#5C2409';
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(w * 0.5, winTopY); g.lineTo(w * 0.5, winBotY);
        g.moveTo(winPadX, winTopY + (winBotY - winTopY) * 0.34);
        g.lineTo(w - winPadX, winTopY + (winBotY - winTopY) * 0.34);
        g.stroke();
        g.restore();

        // Thick wooden window frame border + hanging copper café pot & glowing Edison bulbs!
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(winPadX, winTopY, w - winPadX * 2, winBotY - winTopY, [18, 18, 6, 6]);
        g.stroke();

        // Warm café Edison string bulbs draped gently across top of window
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(winPadX + 4, winTopY + 10);
        g.quadraticCurveTo(w * 0.5, winTopY + 38, w - winPadX - 4, winTopY + 10);
        g.stroke();
        for (let b = 0; b < 5; b++) {
          const u = (b + 1) / 6;
          const bx = winPadX + u * (w - winPadX * 2);
          const by = winTopY + 10 + Math.sin(u * Math.PI) * 20;
          g.fillStyle = '#FEF08A';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2;
          g.beginPath(); g.arc(bx, by + 5, 5.5, 0, Math.PI * 2); g.fill(); g.stroke();
        }

        // Diegetic Breakfast Order Ticket Plaque bolted onto top ceiling beam (Zero text pills!)
        const pipGap = 34;
        const plaqueW = Math.max(92, goal * pipGap + 24);
        g.fillStyle = '#1E1B2E';
        g.strokeStyle = '#FACC15';
        g.lineWidth = 3;
        g.beginPath(); g.roundRect(w * 0.5 - plaqueW * 0.5, 4, plaqueW, 26, 8); g.fill(); g.stroke();
        const pipStartX = w * 0.5 - ((goal - 1) * pipGap) * 0.5;
        for (let i = 0; i < goal; i++) {
          const filled = i < caught;
          const bx = pipStartX + i * pipGap;
          const by = 17;
          g.fillStyle = filled ? '#FFE033' : '#3B234A';
          g.strokeStyle = filled ? ctx.palette.ink : '#FDE68A';
          g.lineWidth = 2.6;
          g.beginPath();
          g.roundRect(bx - 11, by - 9, 22, 18, [7, 7, 3, 3]);
          g.fill();
          g.stroke();
          if (filled) {
            g.fillStyle = '#FFFDF5';
            g.fillRect(bx - 4, by - 4, 8, 8);
          }
        }
        g.restore();

        // 2. BANZAI SHIBA BEHIND THE OAK BREAKFAST COUNTER (Layered cleanly behind cutaway slab!)
        const ps = plateSpring.v;
        const py = counterTopY - 2;
        ctx.drawPuppet(g, 'shiba', done ? 'hyped' : yuckFlash > 0 ? 'shocked' : 'happy', px, py, Math.min(122, w * 0.27), {
          sx: 1 + (ps - 1) * 0.12,
          sy: 1 - (ps - 1) * 0.1,
          armWave: t * 10,
          sticker: false,
        });

        // 3. ARCHITECTURAL CUTAWAY OAK BUTCHER-BLOCK BREAKFAST COUNTER & KITCHEN BASE!
        CINE.drawCutawaySlab(g, 0, counterTopY, w, 26, {
          topColor: '#D97706',
          faceColor: '#92400E',
          trimColor: '#FDE68A',
          rivets: true,
        });
        // Steaming Café Coffee Mug resting on far-right corner of oak counter!
        g.save();
        const mugX = w - 34;
        const mugY = counterTopY - 12;
        CINE.drawGroundedShadow(g, mugX, counterTopY + 3, 16, 4, 0.35);
        g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        g.lineWidth = 2.5;
        g.lineCap = 'round';
        for (const sx of [-4, 4]) {
          g.beginPath();
          g.moveTo(mugX + sx, mugY - 16);
          g.quadraticCurveTo(mugX + sx + Math.sin(t * 5 + sx) * 4, mugY - 26, mugX + sx, mugY - 34);
          g.stroke();
        }
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath(); g.arc(mugX + 12, mugY, 7, -Math.PI * 0.5, Math.PI * 0.5); g.stroke();
        g.fillStyle = '#38BDF8';
        g.beginPath(); g.roundRect(mugX - 12, mugY - 12, 24, 24, [3, 3, 7, 7]); g.fill(); g.stroke();
        g.fillStyle = '#FFFDF7';
        g.fillRect(mugX - 10, mugY - 5, 20, 6);
        g.restore();

        // Lower kitchen cabinet cross-section below butcher-block slab
        g.save();
        const cabGrad = g.createLinearGradient(0, counterTopY + 26, 0, h);
        cabGrad.addColorStop(0, '#451A03');
        cabGrad.addColorStop(1, '#1C0A00');
        g.fillStyle = cabGrad;
        g.fillRect(0, counterTopY + 26, w, h - (counterTopY + 26));
        const doorW = (w - 44) / 3;
        for (let d = 0; d < 3; d++) {
          const dx = 14 + d * (doorW + 8);
          const dy = counterTopY + 38;
          const dh = Math.max(36, h - dy - 14);
          g.fillStyle = '#78350F';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath(); g.roundRect(dx, dy, doorW, dh, 8); g.fill(); g.stroke();
          g.strokeStyle = '#92400E';
          g.lineWidth = 2.5;
          g.beginPath(); g.roundRect(dx + 8, dy + 8, doorW - 16, Math.max(12, dh - 16), 4); g.stroke();
          g.fillStyle = '#FACC15';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2;
          g.beginPath(); g.arc(dx + doorW * 0.5, dy + 16, 4.5, 0, Math.PI * 2); g.fill(); g.stroke();
        }
        g.restore();

        // 4. BOLTED CUTAWAY VOLCANO TOASTER (Left of Butcher-Block Counter with Visible Coil Spring!)
        const tx = w * 0.13;
        const ty = counterTopY - 12;
        CINE.drawGroundedShadow(g, tx, counterTopY + 4, 42, 8, 0.42);
        g.save();
        g.translate(tx, ty);
        g.scale(1 + toasterRecoil * 0.18, 1 - toasterRecoil * 0.22);
        if (toasterRecoil > 0.08) {
          g.fillStyle = '#FF5A26';
          g.beginPath();
          g.moveTo(-20, -34); g.lineTo(0, -64 - toasterRecoil * 26); g.lineTo(20, -34);
          g.closePath(); g.fill();
          g.fillStyle = '#FFE033';
          g.beginPath();
          g.moveTo(-11, -34); g.lineTo(0, -52 - toasterRecoil * 16); g.lineTo(11, -34);
          g.closePath(); g.fill();
        }
        const tGrad = g.createLinearGradient(-34, -36, 34, 20);
        tGrad.addColorStop(0, '#FF5C77');
        tGrad.addColorStop(0.55, '#E11D48');
        tGrad.addColorStop(1, '#9F1239');
        g.fillStyle = tGrad;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath(); g.roundRect(-34, -34, 68, 54, [18, 18, 6, 6]); g.fill(); g.stroke();
        // Cutaway mechanical spring inspection window with warm glowing heating filament!
        const heatGrad = g.createRadialGradient(0, -4, 3, 0, -4, 20);
        heatGrad.addColorStop(0, 'rgba(255, 115, 29, 0.85)');
        heatGrad.addColorStop(1, '#1E1B2E');
        g.fillStyle = heatGrad;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath(); g.roundRect(-16, -20, 32, 30, 6); g.fill(); g.stroke();
        CINE.drawCoilSpring(g, 0, 8, 0, -14 + (1 - toasterRecoil) * 10, {
          coils: 4,
          radius: 9,
          color: '#FACC15',
          lineWidth: 3.5,
        });
        g.fillStyle = '#CBD5E1';
        g.fillRect(-36, 12, 72, 9);
        g.strokeRect(-36, 12, 72, 9);
        g.fillStyle = '#1E1B2E';
        g.fillRect(-22, -34, 44, 9);
        g.fillStyle = '#FF8C24';
        g.fillRect(-18, -31, 36, 4);
        const leverY = -12 + (1 - toasterRecoil) * 14;
        g.fillStyle = ctx.palette.yellow;
        g.beginPath(); g.roundRect(30, leverY - 5, 13, 10, 4); g.fill(); g.stroke();
        g.restore();

        // 5. FLYING GOLDEN TOAST & SMOKY CHARCOAL TOAST ARCS ACROSS SKYLIGHT!
        for (const ts of toasts) {
          if (ts.trail.length > 1) {
            g.save();
            g.lineCap = 'round';
            g.lineJoin = 'round';
            for (let k = 1; k < ts.trail.length; k++) {
              const frac = k / ts.trail.length;
              g.strokeStyle = ts.burnt
                ? `rgba(239, 68, 68, ${(frac * 0.65).toFixed(2)})`
                : ts.golden
                ? `rgba(255, 224, 51, ${(frac * 0.88).toFixed(2)})`
                : `rgba(254, 240, 138, ${(frac * 0.65).toFixed(2)})`;
              g.lineWidth = 4 + frac * 15;
              g.beginPath();
              g.moveTo(ts.trail[k - 1].x, ts.trail[k - 1].y);
              g.lineTo(ts.trail[k].x, ts.trail[k].y);
              g.stroke();
            }
            g.restore();
          }
          if (ts.burnt) {
            g.save();
            g.translate(ts.x, ts.y);
            g.rotate(ts.rot);
            g.fillStyle = '#1C1917';
            g.strokeStyle = '#EF4444';
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(-22, 22);
            g.lineTo(-22, -8);
            g.quadraticCurveTo(-28, -24, 0, -24);
            g.quadraticCurveTo(28, -24, 22, -8);
            g.lineTo(22, 22);
            g.closePath();
            g.fill(); g.stroke();
            g.strokeStyle = '#F97316';
            g.lineWidth = 2.5;
            g.beginPath(); g.moveTo(-12, 10); g.lineTo(-2, 4); g.lineTo(10, 12); g.stroke();
            ctx.scenes.drawCelText(g, '✕ ✕', 0, -6, 13, '#FF5C77');
            g.restore();
          } else {
            g.save();
            g.fillStyle = ts.golden ? 'rgba(255, 224, 51, 0.45)' : 'rgba(255, 255, 255, 0.25)';
            g.beginPath(); g.arc(ts.x, ts.y, ts.golden ? 40 : 34, 0, Math.PI * 2); g.fill();
            g.restore();
            ctx.drawProp(g, 'toast', ts.x, ts.y, ts.golden ? 84 : 76, ts.golden ? 84 : 76, ts.rot);
            if (ts.golden) {
              g.save();
              g.translate(ts.x, ts.y - 38);
              g.fillStyle = '#FFE033';
              g.strokeStyle = ctx.palette.ink;
              g.lineWidth = 3;
              g.beginPath();
              g.moveTo(-15, 8); g.lineTo(-17, -6); g.lineTo(-6, 0);
              g.lineTo(0, -11); g.lineTo(6, 0); g.lineTo(17, -6); g.lineTo(15, 8);
              g.closePath();
              g.fill(); g.stroke();
              g.restore();
            }
          }
        }

        // 6. 3/4 TILTED CERAMIC BREAKFAST PLATE HELD HIGH OVER BANZAI'S HEAD!
        const plateY = py - 50;
        const plateRx = getCatchPad(w, h);
        g.save();
        g.fillStyle = '#CBD5E1';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath(); g.ellipse(px, plateY + 5, plateRx * 0.84, 14, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#FFFDF7';
        g.lineWidth = 4.5;
        g.beginPath(); g.ellipse(px, plateY, plateRx, 15, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.strokeStyle = ctx.palette.cyan;
        g.lineWidth = 2.5;
        g.beginPath(); g.ellipse(px, plateY, plateRx * 0.78, 9, 0, 0, Math.PI * 2); g.stroke();
        g.restore();

        for (let i = 0; i < caught; i++) {
          ctx.drawProp(g, 'toast', px, plateY - 12 - i * 14, 54, 40, (i - 1) * 0.08);
        }

        if (yuckFlash > 0) {
          CINE.drawDangerVignette(g, w, h, Math.min(0.55, yuckFlash));
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(caught >= goal, 0);
        }
      },
      destroy() {},
    };
  },
};
