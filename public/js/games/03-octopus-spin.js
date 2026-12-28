import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 03: SPIN CYCLE YANK! ("YANK IT!")
 * PERSPECTIVE: HYPER-ZOOM MACRO (Giant Convex Chrome Laundromat Washer Porthole!)
 * Camera zooms flush against the vibrating brushed-steel washing machine front bezel!
 * Chef Tako tumbles inside the giant swirling convex glass drum while suction-cupped
 * tentacles squeeze out past the rubber door gasket — grab & yank them all free!
 */
const scalingSpec = {
  id: 'octopus-spin',
  control: 'pull',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      count: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      retractRate: DS.lerpLvl(l, 2.2, 4.4),
      wiggleSpeed: DS.lerpLvl(l, 7.5, 14.5),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).count * 0.32;
  },
};

export const octopusSpin = {
  id: 'octopus-spin',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const count = pCfg.count;
    const angles = Array.from({ length: count }, (_, i) => -2.55 + (i / Math.max(1, count - 1)) * 5.0);
    function getWasherCenter(w, h) {
      return { cx: w * 0.5, cy: h * 0.545, r: Math.min(w, h) * 0.295 };
    }

    const initWasher = getWasherCenter(ctx.w || 760, ctx.h || 480);
    const tentacles = angles.map((baseAng, idx) => ({
      id: idx,
      baseAng,
      curAng: baseAng,
      pull: 0,
      freed: false,
      grabbed: false,
      wigglePhase: idx * 1.9,
      tipX: initWasher.cx + Math.cos(baseAng) * (initWasher.r + 24),
      tipY: initWasher.cy + Math.sin(baseAng) * (initWasher.r + 24),
      dragX: 0,
      dragY: 0,
    }));

    let activeTentacle = null;
    let freedCount = 0;
    let done = false;
    let surgeTimer = 1.45;
    let surgeActive = 0;
    const flyingSocks = [];
    const washerSpring = ctx.spring(1, 300, 12);

    function getPullNeeded(w, h, r) {
      const raw = Math.max(r + 50, Math.min(w, h) * 0.42);
      return Math.min(raw, w * 0.44);
    }

    function spawnSock(x, y) {
      const cols = [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan, ctx.palette.mint];
      const ang = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
      const spd = 210 + Math.random() * 180;
      flyingSocks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 80,
        rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 14,
        color: cols[flyingSocks.length % cols.length],
      });
    }

    function releaseTentacle(ten, w, h) {
      if (ten.freed) return;
      ten.freed = true;
      ten.grabbed = false;
      activeTentacle = null;
      freedCount++;
      washerSpring.impulse(8.5);
      spawnSock(ten.tipX, ten.tipY);
      ctx.sound.yank();
      ctx.juice.hitstop(0.055);
      ctx.juice.punch(Math.cos(ten.curAng) * 14, Math.sin(ten.curAng) * 14, 0.08, 12);
      ctx.juice.burst(ten.tipX, ten.tipY, {
        count: 18,
        shape: 'bubble',
        colors: [ctx.palette.cyan, '#FFFFFF', ctx.palette.magenta],
        speed: 270,
        size: 12,
      });
      ctx.juice.popWord(ctx.words.yank[freedCount % ctx.words.yank.length], ten.tipX, ten.tipY - 12, ctx.palette.cyan, 30);
      ctx.progress((freedCount / count) * 100);

      if (freedCount >= count && !done) {
        done = true;
        for (let k = 0; k < 6; k++) spawnSock(w * 0.5, h * 0.52);
        ctx.sound.boing();
        ctx.juice.mangaFlash(3, ctx.palette.cyan);
        ctx.juice.burst(w * 0.5, h * 0.45, { count: 26, shape: 'bubble', colors: [ctx.palette.cyan, '#FFFFFF', ctx.palette.yellow], speed: 320, size: 13 });
        ctx.juice.popWord('FREED!! 🐙', w * 0.5, h * 0.28, ctx.palette.mint, 40);
        ctx.complete(true, 135);
      }
    }

    return {
      _debugState: () => ({ tentacles, freedCount, count, surgeActive, done }),
      onPointerDown(x, y) {
        if (done) return;
        let best = null;
        let bestD = 84;
        for (const ten of tentacles) {
          if (ten.freed) continue;
          const d = Math.hypot(x - ten.tipX, y - ten.tipY);
          if (d < bestD) {
            bestD = d;
            best = ten;
          }
        }
        if (best) {
          activeTentacle = best;
          best.grabbed = true;
          best.dragX = x;
          best.dragY = y;
          ctx.sound.pop(1.0);
        }
      },
      onPointerMove(x, y, _dx, _dy, down) {
        if (!down || !activeTentacle || done) return;
        activeTentacle.dragX = x;
        activeTentacle.dragY = y;
        const { cx, cy, r } = getWasherCenter(ctx.w, ctx.h);
        const dist = Math.hypot(x - cx, y - cy);
        const pullNeeded = getPullNeeded(ctx.w, ctx.h, r);
        const startDist = r + 14;
        activeTentacle.pull = Math.max(0, Math.min(1, (dist - startDist) / Math.max(28, pullNeeded - startDist)));
        if (activeTentacle.pull >= 0.95) {
          releaseTentacle(activeTentacle, ctx.w, ctx.h);
        }
      },
      onPointerUp() {
        if (activeTentacle && !activeTentacle.freed) {
          activeTentacle.grabbed = false;
        }
        activeTentacle = null;
      },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          const next = tentacles.find((t) => !t.freed);
          if (next) releaseTentacle(next, ctx.w, ctx.h);
        }
      },
      update(dt, _t, w, h) {
        washerSpring.step(dt);
        for (const sk of flyingSocks) {
          sk.vy += 680 * dt;
          sk.x += sk.vx * dt;
          sk.y += sk.vy * dt;
          sk.rot += sk.vrot * dt;
        }
        if (!done) {
          if (surgeActive > 0) {
            surgeActive = Math.max(0, surgeActive - dt);
          } else {
            surgeTimer -= dt;
            if (surgeTimer <= 0) {
              surgeActive = 0.55;
              surgeTimer = 1.65;
              washerSpring.impulse(6);
              ctx.sound.tick();
            }
          }
        }
        const { cx, cy } = getWasherCenter(w || ctx.w, h || ctx.h);
        const retractBoost = surgeActive > 0 ? 1.55 : 1.0;
        for (const ten of tentacles) {
          if (ten.freed) continue;
          if (ten.grabbed) {
            const targetAng = Math.atan2(ten.dragY - cy, ten.dragX - cx);
            let diff = targetAng - ten.curAng;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            ten.curAng += diff * Math.min(1, dt * 14);
          } else {
            ten.pull = Math.max(0, ten.pull - dt * pCfg.retractRate * retractBoost);
            let diff = ten.baseAng - ten.curAng;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            ten.curAng += diff * Math.min(1, dt * 8);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const { cx, cy, r } = getWasherCenter(w, h);
        const pullNeeded = getPullNeeded(w, h, r);
        const ws = washerSpring.v;
        const surgeMul = surgeActive > 0 ? 2.4 : 1.0;
        const vibX = done ? 0 : Math.sin(t * 52) * 3.8 * surgeMul;
        const vibY = done ? 0 : Math.cos(t * 46) * 2.6 * surgeMul;

        // 1. HYPER-ZOOM MACRO: Full-Bleed Vintage Retro Laundromat Washer Front Panel!
        g.save();
        g.translate(vibX, vibY);

        const cabGrad = g.createLinearGradient(0, 0, w, h);
        cabGrad.addColorStop(0, '#FFF8EA');
        cabGrad.addColorStop(0.55, '#F2E7D3');
        cabGrad.addColorStop(1, '#D8C9AE');
        g.fillStyle = cabGrad;
        g.fillRect(-16, -16, w + 32, h + 32);

        // Vintage Turquoise Laundromat Enamel Racing Stripe & Recessed Panel Grooves!
        const ctrlH = Math.max(82, Math.round(h * 0.15));
        const stripeY = ctrlH + 22;
        g.fillStyle = '#0D9488';
        g.fillRect(-12, stripeY, w + 24, 34);
        g.fillStyle = '#14B8A6';
        g.fillRect(-12, stripeY, w + 24, 10);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath(); g.moveTo(-12, stripeY); g.lineTo(w + 12, stripeY); g.stroke();
        g.beginPath(); g.moveTo(-12, stripeY + 34); g.lineTo(w + 12, stripeY + 34); g.stroke();

        // Retro Chrome Emblem Plate centered on the racing stripe + 25¢ Coin Slot!
        g.fillStyle = '#1E293B';
        g.strokeStyle = '#E2E8F0';
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(w * 0.5 - 88, stripeY + 5, 176, 24, 6);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(g, 'BONK-O-MATIC 88', w * 0.5, stripeY + 18, 12, '#FEF08A');

        // Brushed vertical enamel specular highlights & side chamfer shadows
        g.fillStyle = 'rgba(255, 255, 255, 0.35)';
        g.fillRect(14, ctrlH + 8, 22, h);
        g.fillStyle = 'rgba(30, 24, 48, 0.10)';
        g.fillRect(w - 22, ctrlH + 8, 28, h);

        // Recessed chrome bottom ventilation louvers & lower maintenance panel!
        const ventTopY = h - 76;
        g.strokeStyle = 'rgba(18, 16, 26, 0.25)';
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, ventTopY - 12); g.lineTo(w, ventTopY - 12); g.stroke();
        for (let lv = 0; lv < 3; lv++) {
          const ly = ventTopY + lv * 14;
          g.fillStyle = '#475569';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.roundRect(w * 0.16, ly, w * 0.68, 7, 3.5);
          g.fill();
          g.stroke();
        }

        // 2. Top Industrial Stainless Control Console (replaces floating top text pill!)
        const ctrlGrad = g.createLinearGradient(0, 0, 0, ctrlH);
        ctrlGrad.addColorStop(0, '#1F2937');
        ctrlGrad.addColorStop(1, '#111827');
        g.fillStyle = ctrlGrad;
        g.fillRect(-12, -12, w + 24, ctrlH + 12);
        // Chrome separator trim bar
        g.fillStyle = '#CBD5E1';
        g.fillRect(-12, ctrlH, w + 24, 8);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath(); g.moveTo(-12, ctrlH); g.lineTo(w + 12, ctrlH); g.stroke();
        g.beginPath(); g.moveTo(-12, ctrlH + 8); g.lineTo(w + 12, ctrlH + 8); g.stroke();

        // Left: Recessed Soap/Detergent Dispenser Drawer with overflowing bubbly suds!
        const drawW = Math.min(108, w * 0.28);
        g.fillStyle = '#E2E8F0';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(14, 14, drawW, ctrlH - 26, 8);
        g.fill();
        g.stroke();
        g.fillStyle = '#94A3B8';
        g.beginPath();
        g.roundRect(24, ctrlH - 34, drawW - 20, 12, 5);
        g.fill();
        g.stroke();
        // Dripping cartoon foam bubbles escaping the detergent drawer!
        const dripBubbles = [[28, ctrlH - 8, 9], [42, ctrlH - 2, 11], [58, ctrlH - 6, 8], [46, ctrlH + 10, 6]];
        g.fillStyle = ctx.palette.ink;
        for (const [bx, by, br] of dripBubbles) {
          g.beginPath(); g.arc(bx, by, br + 3, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = '#F0F9FF';
        for (const [bx, by, br] of dripBubbles) {
          g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
        }

        // Center: Digital 7-Segment LED Tentacle Counter + Turbo Spin Bar!
        const ledW = Math.min(126, w * 0.34);
        const ledX = w * 0.5 - ledW * 0.5;
        g.fillStyle = '#090D16';
        g.strokeStyle = surgeActive > 0 ? ctx.palette.cyan : '#475569';
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(ledX, 14, ledW, ctrlH - 26, 8);
        g.fill();
        g.stroke();
        const pipGap = Math.min(16, (ledW - 22) / Math.max(1, count));
        const pipStart = w * 0.5 - ((count - 1) * pipGap) * 0.5;
        for (let i = 0; i < count; i++) {
          g.fillStyle = i < freedCount ? ctx.palette.mint : surgeActive > 0 ? ctx.palette.cyan : '#1E293B';
          g.beginPath();
          g.arc(pipStart + i * pipGap, 29, 4.5, 0, Math.PI * 2);
          g.fill();
        }
        ctx.scenes.drawCelText(
          g,
          done ? 'OPEN!' : surgeActive > 0 ? 'TURBO!' : `${freedCount}/${count}`,
          w * 0.5,
          ctrlH - 27,
          17,
          done ? ctx.palette.mint : surgeActive > 0 ? ctx.palette.cyan : ctx.palette.yellow
        );

        // Right: Physical Chrome Rotary Spin Cycle Dial!
        CINE.drawRotaryKnob(g, w - 46, ctrlH * 0.5 + 2, 22, surgeActive > 0 ? t * 14 : -0.6 + (freedCount / count) * 2.2, {
          accentColor: surgeActive > 0 ? ctx.palette.magenta : ctx.palette.cyan,
        });

        // 3. Recessed Circular Drum Well Shadow & Giant Macro Chrome Porthole!
        g.save();
        g.translate(cx, cy);
        g.scale(1 + (ws - 1) * 0.08, 1 - (ws - 1) * 0.08);

        // Soft cast drop shadow beneath the giant overhanging chrome door ring
        CINE.drawGroundedShadow(g, 6, r * 0.16, r * 1.24, r * 1.18, 0.28);

        // Outer metallic housing lip
        const bezelOuter = r * 1.18;
        const chromeGrad = g.createLinearGradient(-bezelOuter, -bezelOuter, bezelOuter, bezelOuter);
        chromeGrad.addColorStop(0, '#F8FAFC');
        chromeGrad.addColorStop(0.35, '#CBD5E1');
        chromeGrad.addColorStop(0.65, '#94A3B8');
        chromeGrad.addColorStop(1, '#E2E8F0');
        g.fillStyle = chromeGrad;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(0, 0, bezelOuter, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Left Industrial Steel Door Hinge + Right Heavy Locking Latch Handle!
        g.fillStyle = '#94A3B8';
        g.beginPath();
        g.roundRect(-bezelOuter - 10, -30, 22, 60, 6);
        g.fill();
        g.stroke();
        g.fillStyle = '#334155';
        g.beginPath();
        g.roundRect(bezelOuter - 14, -24, 24, 48, 8);
        g.fill();
        g.stroke();
        // Bolts on chrome door bezel
        for (const ba of [-2.35, -0.78, 0.78, 2.35]) {
          g.fillStyle = '#64748B';
          g.beginPath();
          g.arc(Math.cos(ba) * r * 1.07, Math.sin(ba) * r * 1.07, 4.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }

        // Dark charcoal rubber door seal gasket ring!
        g.fillStyle = '#1E293B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(0, 0, r * 0.96, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // 4. DEEP SWIRLING MACRO GLASS PORTHOLE INTERIOR!
        g.save();
        g.beginPath();
        g.arc(0, 0, r * 0.87, 0, Math.PI * 2);
        g.clip();

        // Deep underwater turquoise-to-navy vortex radial gradient!
        const drumGrad = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.9);
        drumGrad.addColorStop(0, '#082F49');
        drumGrad.addColorStop(0.55, '#0E7490');
        drumGrad.addColorStop(1, '#38BDF8');
        g.fillStyle = drumGrad;
        g.fillRect(-r, -r, r * 2, r * 2);

        // Spinning perforated stainless steel drum paddles + foam vortex ribbons!
        g.save();
        g.rotate(t * (done ? 1.2 : surgeActive > 0 ? 15 : 8.5));
        for (let i = 0; i < 6; i++) {
          g.rotate(Math.PI / 3);
          g.fillStyle = 'rgba(255, 255, 255, 0.28)';
          g.beginPath();
          g.arc(r * 0.52, 0, r * 0.34, 0, Math.PI * 2);
          g.fill();
          if (i % 2 === 0) {
            g.fillStyle = i === 0 ? 'rgba(255, 224, 51, 0.78)' : 'rgba(255, 46, 136, 0.72)';
            g.beginPath();
            g.roundRect(r * 0.56, -8, 18, 11, 4);
            g.fill();
          }
        }
        g.restore();

        // Chef Tako pressed hilariously against the spinning convex glass! (sticker: false!)
        if (!done) {
          ctx.drawPuppet(g, 'octopus', 'panic', Math.cos(t * 6) * 8, Math.sin(t * 6) * 8, r * 1.48, {
            rot: t * (surgeActive > 0 ? 8.5 : 4.8),
            sticker: false,
          });
        }

        // Convex Wet Glass Specular Arc Sheen + Clinging Suds Bubbles!
        g.strokeStyle = 'rgba(255, 255, 255, 0.62)';
        g.lineWidth = 11;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(0, 0, r * 0.74, -Math.PI * 0.78, -Math.PI * 0.36);
        g.stroke();
        g.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        g.lineWidth = 5.5;
        g.beginPath();
        g.arc(0, 0, r * 0.74, Math.PI * 0.15, Math.PI * 0.38);
        g.stroke();
        g.fillStyle = 'rgba(255, 255, 255, 0.70)';
        for (const [dx, dy, dr] of [[-0.4, -0.35, 5.5], [-0.28, -0.52, 4], [0.42, 0.28, 5], [0.22, -0.45, 3.5]]) {
          g.beginPath();
          g.arc(dx * r, dy * r, dr, 0, Math.PI * 2);
          g.fill();
        }
        g.restore(); // end glass clip
        g.restore(); // end porthole transform

        // Fluffy overflowing soap-suds foam mounds pooling across the bottom corners!
        const foamLobes = [
          [24, h - 8, 28], [58, h - 4, 24], [88, h + 2, 18],
          [w - 22, h - 10, 30], [w - 58, h - 3, 22], [w - 90, h + 2, 16],
        ];
        g.fillStyle = ctx.palette.ink;
        for (const [fx, fy, fr] of foamLobes) {
          g.beginPath(); g.arc(fx, fy, fr + 3.5, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = '#F0F9FF';
        for (const [fx, fy, fr] of foamLobes) {
          g.beginPath(); g.arc(fx, fy, fr, 0, Math.PI * 2); g.fill();
        }
        g.restore(); // end vibration

        // When freed, Chef Tako bursts triumphantly RIGHT IN FRONT of the open porthole!
        if (done) {
          ctx.drawPuppet(g, 'octopus', 'hyped', cx, cy - 12, r * 1.6, {
            bob: -Math.abs(Math.sin(t * 10)) * 18,
            armWave: t * 14,
            sticker: false,
          });
        }

        // 5. FOREGROUND MACRO: Articulated Suction-Cupped Tentacles Squeezing Out Past the Rubber Seal!
        const restLen = Math.min(r + 26, pullNeeded - 22);
        const stretchSpan = Math.max(26, pullNeeded - restLen + 10);
        for (const ten of tentacles) {
          if (ten.freed) continue;
          const wig = Math.sin(t * pCfg.wiggleSpeed + ten.wigglePhase) * (ten.grabbed ? 0.05 : 0.22);
          const ang = ten.curAng + wig;
          const baseLen = restLen + ten.pull * stretchSpan;
          const sx = cx + Math.cos(ten.baseAng) * (r * 0.90);
          const sy = cy + Math.sin(ten.baseAng) * (r * 0.90);
          let tx = cx + Math.cos(ang) * baseLen;
          let ty = cy + Math.sin(ang) * baseLen;
          if (ten.grabbed) {
            const fdx = ten.dragX - cx;
            const fdy = ten.dragY - cy;
            const fDist = Math.max(restLen * 0.85, Math.min(pullNeeded + 12, Math.hypot(fdx, fdy)));
            const fx = cx + Math.cos(Math.atan2(fdy, fdx)) * fDist;
            const fy = cy + Math.sin(Math.atan2(fdy, fdx)) * fDist;
            tx = tx * 0.25 + fx * 0.75;
            ty = ty * 0.25 + fy * 0.75;
          }
          const bendCtrlDist = r * 0.92 + (baseLen - r * 0.90) * 0.45;
          const midX = cx + Math.cos(ten.baseAng) * bendCtrlDist + Math.cos(ang + 1.57) * (15 * (1 - ten.pull * 0.7));
          const midY = cy + Math.sin(ten.baseAng) * bendCtrlDist + Math.sin(ang + 1.57) * (15 * (1 - ten.pull * 0.7));
          ten.tipX = tx;
          ten.tipY = ty;

          g.save();
          // Soft cast shadow of tentacle onto brushed-enamel washer front!
          g.lineCap = 'round';
          g.strokeStyle = 'rgba(18, 16, 26, 0.24)';
          g.lineWidth = 30 - ten.pull * 6;
          g.beginPath();
          g.moveTo(sx + 5, sy + 8);
          g.quadraticCurveTo(midX + 6, midY + 10, tx + 6, ty + 10);
          g.stroke();

          // Thick ink outline tentacle curve
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 32 - ten.pull * 6;
          g.beginPath();
          g.moveTo(sx, sy);
          g.quadraticCurveTo(midX, midY, tx, ty);
          g.stroke();

          g.strokeStyle = ten.pull > 0.7 ? ctx.palette.yellow : '#FF5E6C';
          g.lineWidth = 22 - ten.pull * 5;
          g.stroke();

          // Glossy suction cups along tentacle!
          for (let k = 0.34; k <= 0.82; k += 0.23) {
            const px = (1 - k) * (1 - k) * sx + 2 * (1 - k) * k * midX + k * k * tx;
            const py = (1 - k) * (1 - k) * sy + 2 * (1 - k) * k * midY + k * k * ty;
            g.fillStyle = '#FFD0D6';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(px, py, 6.5, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }

          // Pulsing grab target ring at tip + animated outward pull chevrons (zero text!)
          const pulse = 1 + Math.sin(t * 10 + ten.id) * 0.14;
          g.strokeStyle = ten.grabbed ? ctx.palette.yellow : ctx.palette.cyan;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(tx, ty, 22 * pulse, 0, Math.PI * 2);
          g.stroke();

          const outAng = Math.atan2(ty - cy, tx - cx);
          for (let c = 0; c < 2; c++) {
            const phase = (t * 2.8 + c * 0.5 + ten.id * 0.17) % 1;
            const chevDist = 26 + phase * 22;
            const cxPos = tx + Math.cos(outAng) * chevDist;
            const cyPos = ty + Math.sin(outAng) * chevDist;
            g.save();
            g.translate(cxPos, cyPos);
            g.rotate(outAng);
            g.globalAlpha = Math.sin(phase * Math.PI) * 0.95;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 6;
            g.lineCap = 'round';
            g.lineJoin = 'round';
            g.beginPath();
            g.moveTo(-6, -8); g.lineTo(4, 0); g.lineTo(-6, 8);
            g.stroke();
            g.strokeStyle = ten.grabbed ? ctx.palette.yellow : ctx.palette.cyan;
            g.lineWidth = 3;
            g.stroke();
            g.restore();
          }
          g.restore();
        }

        // Flying cartoon socks erupting out of the washer!
        for (const sk of flyingSocks) {
          g.save();
          g.translate(sk.x, sk.y);
          g.rotate(sk.rot);
          g.fillStyle = sk.color;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.roundRect(-8, -15, 16, 24, 5);
          g.roundRect(-8, 2, 24, 12, 5);
          g.fill();
          g.stroke();
          g.restore();
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(freedCount >= count, 0);
        }
      },
      destroy() {},
    };
  },
};
