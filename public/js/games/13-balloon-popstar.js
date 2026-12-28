import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 13: GLITTER PUMP! ("PUMP TO STAR!")
 * PERSPECTIVE: HYPER-ZOOM MACRO (Glossy Glitter Balloon Inflating Toward Lens + Brass PSI Gauge!)
 * Backstage concert bokeh spotlights behind a huge glossy glitter balloon expanding straight
 * toward the lens, fed by a translucent pulsing air hose from a foreground chrome T-pump and
 * monitored via a riveted brass analog PSI pressure dial in the upper-left corner! Zero text pills!
 */
const scalingSpec = {
  id: 'balloon-popstar',
  control: 'pump',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      zoneMin: DS.lerpLvl(l, 0.64, 0.80),
      pumpStep: DS.lerpLvl(l, 0.115, 0.095),
      leakRate: DS.lerpLvl(l, 0.04, 0.16),
      holdSec: DS.lerpLvl(l, 0.58, 0.44),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.7 + p.holdSec;
  },
};

export const balloonPopstar = {
  id: 'balloon-popstar',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    let size = 0.14;
    const zoneMin = pCfg.zoneMin;
    const pumpStep = pCfg.pumpStep;
    const holdNeed = pCfg.holdSec;
    let holdInZone = 0;
    let pumpPress = 0;
    let popped = false;
    let done = false;
    let won = false;
    const hosePulses = [];
    const leakPuffs = [];
    let leakEmitTimer = 0;
    const balloonSpring = ctx.spring(1, 320, 11);

    function pump() {
      if (done) return;
      pumpPress = 1;
      hosePulses.push({ p: 0 });
      size += pumpStep;
      balloonSpring.impulse(7);
      ctx.sound.pop(0.85 + size * 0.8);
      ctx.juice.punch(0, 6, 0.03, 5);
      ctx.juice.popWord(size > zoneMin ? 'CAREFUL!!' : 'PUMP!', ctx.w * 0.5 + (Math.random() - 0.5) * 80, ctx.h * 0.42, size > zoneMin ? ctx.palette.yellow : ctx.palette.cyan, 24);
      ctx.progress(Math.min(95, (size / zoneMin) * 85));

      if (size > 1.02) {
        popped = true;
        done = true;
        ctx.sound.bonk();
        ctx.sound.sneeze();
        ctx.juice.mangaFlash(3, ctx.palette.magenta);
        ctx.juice.punch(0, 16, 0.14, 20);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.46, {
          count: 34,
          shape: 'confetti',
          colors: [ctx.palette.magenta, ctx.palette.yellow, ctx.palette.cyan, '#FFFFFF'],
          speed: 420,
          size: 14,
        });
        ctx.juice.popWord('KABOOM!!', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 44);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ size, zoneMin, maxSize: 1.02, holdInZone, holdNeed, popped, done, won }),
      onPointerDown() { pump(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') pump(); },
      update(dt) {
        balloonSpring.step(dt);
        if (pumpPress > 0) pumpPress = Math.max(0, pumpPress - dt * 5.5);
        for (let i = hosePulses.length - 1; i >= 0; i--) {
          hosePulses[i].p += dt * 3.8;
          if (hosePulses[i].p >= 1) hosePulses.splice(i, 1);
        }
        for (let i = leakPuffs.length - 1; i >= 0; i--) {
          const lp = leakPuffs[i];
          lp.life -= dt * 2.2;
          lp.dx += lp.vx * dt;
          lp.dy += lp.vy * dt;
          if (lp.life <= 0) leakPuffs.splice(i, 1);
        }
        if (done) return;

        const prevSize = size;
        size = Math.max(0.14, size - dt * pCfg.leakRate);
        if (prevSize > 0.18 && pCfg.leakRate > 0) {
          leakEmitTimer -= dt;
          if (leakEmitTimer <= 0) {
            leakEmitTimer = Math.max(0.14, 0.34 - pCfg.leakRate * 1.1);
            leakPuffs.push({
              dx: (Math.random() - 0.5) * 14,
              dy: 0,
              vx: (Math.random() - 0.5) * 34 - 16,
              vy: 28 + Math.random() * 24,
              life: 1,
              r: 5 + Math.random() * 4,
              sparkle: Math.random() > 0.45,
            });
          }
        }
        if (size >= zoneMin && size <= 1.02) {
          holdInZone += dt;
          ctx.progress(85 + Math.min(15, (holdInZone / holdNeed) * 15));
          if (holdInZone >= holdNeed) {
            done = true;
            won = true;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(3, ctx.palette.yellow);
            ctx.juice.popWord('STAR POWER!!', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.mint, 38);
            ctx.complete(true, 140);
          }
        } else {
          holdInZone = Math.max(0, holdInZone - dt * 2);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const inZone = !done && size >= zoneMin && size <= 1.02;
        const nearPop = !done && size > 0.90;

        // 1. HYPER-ZOOM MACRO GLAM CONCERT BACKSTAGE BOKEH BACKDROP!
        CINE.drawMacroBokehBackdrop(g, w, h, t, {
          topColor: '#1E0836',
          botColor: '#3B0764',
          orbs: [
            { x: 0.14, y: 0.22, r: 58, color: 'rgba(255, 46, 136, 0.26)' },
            { x: 0.86, y: 0.18, r: 64, color: 'rgba(29, 233, 233, 0.24)' },
            { x: 0.78, y: 0.56, r: 54, color: 'rgba(255, 224, 51, 0.22)' },
            { x: 0.20, y: 0.64, r: 62, color: 'rgba(192, 132, 252, 0.24)' },
          ],
        });

        // Sweeping backstage spotlight beams behind the giant macro balloon!
        g.save();
        for (let i = 0; i < 3; i++) {
          const ang = -0.35 + i * 0.35 + Math.sin(t * 1.4 + i) * 0.12;
          g.save();
          g.translate(w * (0.2 + i * 0.3), 0);
          g.rotate(ang);
          const bg = g.createLinearGradient(0, 0, 0, h * 0.85);
          bg.addColorStop(0, i === 1 ? 'rgba(255, 224, 51, 0.18)' : 'rgba(255, 46, 136, 0.14)');
          bg.addColorStop(1, 'rgba(255, 255, 255, 0)');
          g.fillStyle = bg;
          g.beginPath(); g.moveTo(-18, 0); g.lineTo(18, 0); g.lineTo(86, h * 0.88); g.lineTo(-86, h * 0.88); g.closePath(); g.fill();
          g.restore();
        }
        g.restore();

        // 2. PHYSICAL BRASS ANALOG PSI PRESSURE GAUGE (Upper-Left Corner, Zero Text Pills!)
        const gaugeX = 62;
        const gaugeY = 64;
        const gaugeR = 42;
        g.save();
        // Brass pipe elbow mounting gauge to left frame edge
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 14;
        g.beginPath(); g.moveTo(-4, gaugeY); g.lineTo(gaugeX - gaugeR + 6, gaugeY); g.stroke();
        g.strokeStyle = '#D97706';
        g.lineWidth = 7;
        g.stroke();

        // Riveted brass dial casing
        g.fillStyle = '#F59E0B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath(); g.arc(gaugeX, gaugeY, gaugeR + 5, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#FFFDF5';
        g.lineWidth = 3;
        g.beginPath(); g.arc(gaugeX, gaugeY, gaugeR - 2, 0, Math.PI * 2); g.fill(); g.stroke();

        // Gauge zones: safe cyan (0..zoneMin), sweet-spot mint/gold (zoneMin..1.02), red danger (>1.02)
        const startA = Math.PI * 0.78;
        const sweepA = Math.PI * 1.44;
        const minA = startA + sweepA * Math.min(1, zoneMin / 1.15);
        const popA = startA + sweepA * Math.min(1, 1.02 / 1.15);
        g.lineWidth = 8;
        g.lineCap = 'butt';
        g.strokeStyle = '#BAE6FD';
        g.beginPath(); g.arc(gaugeX, gaugeY, gaugeR - 11, startA, minA); g.stroke();
        g.strokeStyle = inZone ? '#2EE89E' : '#FACC15';
        g.beginPath(); g.arc(gaugeX, gaugeY, gaugeR - 11, minA, popA); g.stroke();
        g.strokeStyle = '#EF4444';
        g.beginPath(); g.arc(gaugeX, gaugeY, gaugeR - 11, popA, startA + sweepA); g.stroke();

        // Live PSI needle synchronized with balloon size!
        const needleAng = startA + sweepA * Math.max(0, Math.min(1, size / 1.15)) + (nearPop ? Math.sin(t * 50) * 0.06 : 0);
        g.strokeStyle = '#DC2626';
        g.lineWidth = 3.5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(gaugeX, gaugeY);
        g.lineTo(gaugeX + Math.cos(needleAng) * (gaugeR - 10), gaugeY + Math.sin(needleAng) * (gaugeR - 10));
        g.stroke();
        g.fillStyle = ctx.palette.ink;
        g.beginPath(); g.arc(gaugeX, gaugeY, 5.5, 0, Math.PI * 2); g.fill();
        ctx.scenes.drawCelText(g, 'PSI', gaugeX, gaugeY + 20, 10, '#475569');
        g.restore();

        // 3. BACKSTAGE VELVET RAIL, DROOPING CATENARY AIR HOSE & HYPER-ZOOM BALLOON!
        const railY = h - 98;
        const bx = w * 0.48;
        const by = h * 0.44;
        const maxR = Math.min(w * 0.41, h * 0.30, 158);

        // Overhead Backstage Spotlight Truss Bar anchoring upper-right studio lights!
        g.save();
        g.fillStyle = '#1E293B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.fillRect(w * 0.48, 8, w * 0.54, 10);
        g.strokeRect(w * 0.48, 8, w * 0.54, 10);
        for (const lx of [w * 0.62, w * 0.84]) {
          g.fillStyle = '#334155';
          g.beginPath(); g.roundRect(lx - 11, 14, 22, 16, 4); g.fill(); g.stroke();
          g.fillStyle = '#FEF08A';
          g.beginPath(); g.ellipse(lx, 30, 9, 4, 0, 0, Math.PI * 2); g.fill();
        }
        g.restore();

        // Drooping Catenary Translucent Ribbed Air Hose sagging gracefully from pump up to balloon valve!
        const pumpX = w * 0.80;
        const pumpY = h - 42;
        const h0x = pumpX - 24;
        const h0y = pumpY - 8;
        const h1x = bx - 12;
        const h1y = h * 0.88;
        const h2x = bx;
        const h2y = by + Math.max(26, maxR * size * 0.94);

        g.save();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 15;
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(h0x, h0y); g.quadraticCurveTo(h1x, h1y, h2x, h2y); g.stroke();
        g.strokeStyle = '#22D3EE';
        g.lineWidth = 8;
        g.stroke();
        g.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        g.lineWidth = 2.5;
        g.stroke();

        // Bright golden air-pulse bulges racing up the sagging hose into the balloon!
        for (const hp of hosePulses) {
          const u = hp.p;
          const inv = 1 - u;
          const px = inv * inv * h0x + 2 * inv * u * h1x + u * u * h2x;
          const py = inv * inv * h0y + 2 * inv * u * h1y + u * u * h2y;
          const bulgeR = 12 + Math.sin(u * Math.PI) * 6;
          g.fillStyle = ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath(); g.arc(px, py, bulgeR, 0, Math.PI * 2); g.fill(); g.stroke();
          g.fillStyle = '#FFFFFF';
          g.beginPath(); g.arc(px - 3, py - 3, bulgeR * 0.35, 0, Math.PI * 2); g.fill();
        }
        g.restore();

        // Sparkle air-leak puffs drifting out from balloon brass valve!
        if (!popped && leakPuffs.length > 0) {
          const nozY = by + Math.max(26, maxR * size);
          for (const lp of leakPuffs) {
            const px = bx + lp.dx;
            const py = nozY + lp.dy;
            g.save();
            g.globalAlpha = Math.max(0, lp.life * 0.85);
            if (lp.sparkle) {
              ctx.scenes.drawCelText(g, '✦', px, py, Math.max(10, lp.r * 2.1), ctx.palette.cyan);
            } else {
              g.fillStyle = '#FFFFFF';
              g.strokeStyle = ctx.palette.cyan;
              g.lineWidth = 2;
              g.beginPath(); g.arc(px, py, lp.r * (1.2 - lp.life * 0.4), 0, Math.PI * 2); g.fill(); g.stroke();
            }
            g.restore();
          }
        }

        // Target Golden Star Ring & Crimson Over-Pressure Danger Ring!
        g.save();
        g.strokeStyle = inZone ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = inZone ? 6.5 : 4;
        g.setLineDash([10, 8]);
        g.beginPath(); g.arc(bx, by, maxR * zoneMin, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = nearPop ? '#FF2E88' : 'rgba(255, 46, 136, 0.72)';
        g.lineWidth = nearPop ? 5.5 : 3.5;
        g.beginPath(); g.arc(bx, by, maxR * 1.02, 0, Math.PI * 2); g.stroke();
        g.setLineDash([]);
        g.restore();

        // 4. HYPER-ZOOM GLOSSY GLITTER STAGE BALLOON EXPANDING STRAIGHT AT LENS!
        if (!popped) {
          const bs = balloonSpring.v;
          const curR = Math.max(28, maxR * size);
          const jitter = size > 0.84 ? Math.sin(t * 54) * 3.5 : 0;

          g.save();
          g.fillStyle = '#F59E0B';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath(); g.roundRect(bx + jitter - 12, by + curR - 4, 24, 14, 5); g.fill(); g.stroke();
          g.restore();

          g.save();
          g.translate(bx + jitter, by);
          g.scale(1 + (bs - 1) * 0.14, 1 - (bs - 1) * 0.12);

          const grad = g.createRadialGradient(-curR * 0.34, -curR * 0.34, 6, 0, 0, curR);
          grad.addColorStop(0, '#FFE4F1');
          grad.addColorStop(0.28, inZone ? '#FEF08A' : '#FF77B7');
          grad.addColorStop(0.72, inZone ? '#F59E0B' : '#FF2E88');
          grad.addColorStop(1, inZone ? '#B45309' : '#831843');
          g.fillStyle = grad;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 5;
          g.beginPath(); g.arc(0, 0, curR, 0, Math.PI * 2); g.fill(); g.stroke();

          g.save();
          g.fillStyle = 'rgba(255, 255, 255, 0.65)';
          g.beginPath();
          g.ellipse(-curR * 0.34, -curR * 0.34, curR * 0.28, curR * 0.14, -0.68, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = 'rgba(255, 255, 255, 0.35)';
          g.beginPath();
          g.ellipse(-curR * 0.56, -curR * 0.08, curR * 0.09, curR * 0.05, -0.3, 0, Math.PI * 2);
          g.fill();
          for (let gl = 0; gl < 6; gl++) {
            const ga = gl * 1.05 + 0.35;
            const gr = curR * (0.46 + (gl % 2) * 0.22);
            ctx.scenes.drawCelText(g, '✦', Math.cos(ga) * gr, Math.sin(ga) * gr, Math.max(9, curR * 0.15), '#FFFBEB');
          }
          ctx.scenes.drawCelText(g, '★', 0, 4, Math.max(22, curR * 0.56), ctx.palette.cream);
          g.restore();
          g.restore();

          if (inZone && !won) {
            g.save();
            g.strokeStyle = ctx.palette.mint;
            g.lineWidth = 9;
            g.lineCap = 'round';
            g.beginPath();
            g.arc(bx, by, curR + 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (holdInZone / holdNeed));
            g.stroke();
            g.restore();
          }
        }

        // 5. FOREGROUND BACKSTAGE STAGE RAIL, EXCITED DIVA KOKO & CHROME T-PUMP WITH CLEAN POV FIST!
        g.save();
        g.fillStyle = '#2E1065';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.fillRect(-4, railY + 42, w + 8, h - railY);
        g.strokeRect(-4, railY + 42, w + 8, h - railY);
        g.fillStyle = '#FACC15';
        g.fillRect(0, railY + 44, w, 7);
        g.restore();

        ctx.drawPuppet(g, 'cockatoo', popped ? 'shocked' : won || inZone ? 'hyped' : 'smug', w * 0.20, h - 54, Math.min(132, w * 0.32), {
          armWave: won ? t * 14 : t * 6,
          sticker: false,
        });

        // Giant Foreground Chrome-and-Magenta T-Handle Air Pump + Single Clean Sculpted POV Fist!
        g.save();
        g.translate(pumpX, pumpY);
        const handleY = -66 + pumpPress * 34;
        // Chrome piston shaft
        g.fillStyle = '#E2EAF4';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.fillRect(-7, handleY + 6, 14, -handleY);
        g.strokeRect(-7, handleY + 6, 14, -handleY);
        // Chunky magenta metal pump cylinder extending cleanly OFF bottom edge!
        const cylGrad = g.createLinearGradient(-26, -12, 26, -12);
        cylGrad.addColorStop(0, '#9D174D');
        cylGrad.addColorStop(0.4, '#FF2E88');
        cylGrad.addColorStop(1, '#831843');
        g.fillStyle = cylGrad;
        g.lineWidth = 4.5;
        g.beginPath(); g.roundRect(-24, -12, 48, 86, [10, 10, 0, 0]); g.fill(); g.stroke();
        g.fillStyle = '#E2EAF4';
        g.beginPath(); g.roundRect(-28, -16, 56, 12, 5); g.fill(); g.stroke();
        // Bright Yellow T-Handle Bar
        g.fillStyle = ctx.palette.yellow;
        g.beginPath(); g.roundRect(-38, handleY - 10, 76, 18, 9); g.fill(); g.stroke();
        // Single clean purple tuxedo forearm extending off right edge + sculpted white fist gripping T-handle!
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 28;
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(106, handleY + 14); g.lineTo(22, handleY - 2); g.stroke();
        g.strokeStyle = '#6D28D9';
        g.lineWidth = 19;
        g.stroke();
        // Pink sleeve cuff
        g.fillStyle = '#FF2E88';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath(); g.roundRect(14, handleY - 14, 14, 24, 5); g.fill(); g.stroke();
        // Sculpted cel-shaded white gloved fist wrapped over top of yellow T-handle!
        g.fillStyle = '#FFFDF7';
        g.lineWidth = 4;
        g.beginPath(); g.roundRect(-16, handleY - 17, 34, 24, 10); g.fill(); g.stroke();
        for (const fx of [-9, 0, 9]) {
          g.beginPath(); g.ellipse(fx, handleY + 5, 5.5, 6.5, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        }
        g.restore();

        if (nearPop || popped) {
          CINE.drawDangerVignette(g, w, h, popped ? 0.8 : 0.44);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(size >= zoneMin && !popped, 0);
        }
      },
      destroy() {},
    };
  },
};
