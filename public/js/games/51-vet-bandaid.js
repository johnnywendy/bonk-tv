import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 51: DR. OLGA'S CHECKUP! ("SLAP BANDAGES!")
 * Perspective: Hyper-Zoom Macro — Angled clinical spotlight under an articulated chrome
 * vet exam lamp illuminating Banzai squirming on a gleaming stainless-steel exam table,
 * with a wall-mounted patient clipboard checklist & foreground gloved paw holding a bandage!
 */
const scalingSpec = {
  id: 'vet-bandaid',
  control: 'bandaid-slap',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      count: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      squirmSpeed: DS.lerpLvl(l, 2.2, 6.2),
      squirmAmpFrac: DS.lerpLvl(l, 0.04, 0.12),
      hitRRef: DS.lerpLvl(l, 62, 44),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).count * 0.24;
  },
};

export const vetBandaid = {
  id: 'vet-bandaid',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const spots = Array.from({ length: p.count }, (_, i) => {
      const baseAng = (i / p.count) * Math.PI * 2 + 0.35 + (rng() - 0.5) * 0.35;
      const radFrac = i === 0 && p.count >= 5 ? 0.14 : 0.34 + (i % 2) * 0.24;
      return {
        id: i,
        ang: baseAng,
        radFrac,
        phase: rng() * 6.28,
        fixed: false,
        x: 0,
        y: 0,
      };
    });
    const tickles = ctx.difficulty >= 3 ? [
      { id: 0, ang: 1.55, radFrac: 0.72, x: 0, y: 0, flash: 0 },
      ...(ctx.difficulty >= 7 ? [{ id: 1, ang: -1.55, radFrac: 0.72, x: 0, y: 0, flash: 0 }] : []),
    ] : [];

    let fixedCount = 0;
    let done = false;
    let won = false;
    let simT = 0;
    let flinchT = 0;
    let missLockT = 0;
    let pawDartT = 0;
    let pawTarget = { x: 0.48, y: 0.58 };
    const banzaiSpring = ctx.spring(1, 340, 11);

    function getBanzaiFrame(w, h, t) {
      const squirmAmpX = Math.min(48, w * p.squirmAmpFrac);
      const squirmAmpY = p.twist >= 1 ? Math.min(22, h * 0.045) : Math.min(10, h * 0.02);
      const cx = w * 0.55 + Math.sin(t * p.squirmSpeed) * squirmAmpX;
      const cy = h * 0.58 + Math.cos(t * p.squirmSpeed * 1.15) * squirmAmpY;
      const size = Math.min(238, w * 0.56, h * 0.50);
      const bodyR = size * 0.36;
      const rot = Math.sin(t * p.squirmSpeed) * (p.twist >= 2 ? 0.16 : 0.1);
      return { cx, cy, size, bodyR, rot };
    }

    function updatePositions(w, h, t) {
      const bf = getBanzaiFrame(w, h, t);
      const spinOff = p.twist >= 2 ? Math.sin(t * 2.4) * 0.35 : 0;
      for (const sp of spots) {
        const a = sp.ang + bf.rot + spinOff;
        const r = bf.bodyR * sp.radFrac;
        sp.x = bf.cx + Math.cos(a) * r + Math.sin(t * p.squirmSpeed * 1.3 + sp.phase) * 4;
        sp.y = bf.cy + Math.sin(a) * r * 0.88 + Math.cos(t * p.squirmSpeed + sp.phase) * 3;
      }
      for (const tk of tickles) {
        const a = tk.ang + bf.rot;
        const r = bf.bodyR * tk.radFrac;
        tk.x = bf.cx + Math.cos(a) * r;
        tk.y = bf.cy + Math.sin(a) * r * 0.92;
      }
    }
    updatePositions(ctx.w, ctx.h, 0);

    function slapAt(x, y) {
      if (done || missLockT > 0) return;
      if (ctx.w && ctx.h) {
        pawTarget = { x: x / ctx.w, y: y / ctx.h };
        pawDartT = 0.24;
      }
      const hitR = p.hitRRef * Math.max(0.75, DS.viewportScale(ctx.w, ctx.h).s);
      let bestSp = null;
      let bestD = Infinity;
      for (const sp of spots) {
        if (sp.fixed) continue;
        const d = Math.hypot(x - sp.x, y - sp.y);
        if (d <= hitR && d < bestD) {
          bestD = d;
          bestSp = sp;
        }
      }
      if (bestSp) {
        bestSp.fixed = true;
        fixedCount++;
        banzaiSpring.impulse(12);
        flinchT = 0.2;
        ctx.sound.slap();
        ctx.sound.combo(fixedCount * 2);
        ctx.juice.burst(bestSp.x, bestSp.y, { count: 12, shape: 'star', colors: [ctx.palette.mint, ctx.palette.yellow], speed: 220, size: 11 });
        ctx.juice.popWord('ALL BETTER!! 🩹', bestSp.x, bestSp.y - 24, ctx.palette.mint, 24);
        ctx.progress((fixedCount / p.count) * 100);
        if (fixedCount >= p.count) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.popWord('GOOD BOY!! 🍭', ctx.w * 0.56, ctx.h * 0.36, ctx.palette.yellow, 34);
          ctx.complete(true, 145);
        }
        return;
      }
      for (const tk of tickles) {
        if (Math.hypot(x - tk.x, y - tk.y) < 32) {
          tk.flash = 0.45;
          missLockT = 0.28;
          flinchT = 0.38;
          banzaiSpring.impulse(-16);
          ctx.sound.bonk();
          ctx.juice.punch(10, -8, 0.05, 10);
          ctx.juice.popWord('HEHEHE!! TICKLES!! 🪶', tk.x, tk.y - 24, ctx.palette.yellow, 24);
          return;
        }
      }
      missLockT = 0.20;
      ctx.sound.bonk();
      ctx.juice.popWord('MISSED!', x, y - 16, ctx.palette.magenta, 20);
    }

    return {
      _debugState: () => ({ spots, tickles, fixedCount, count: p.count, missLockT, done, won }),
      onPointerDown(x, y) { slapAt(x, y); },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          const next = spots.find((s) => !s.fixed);
          if (next) slapAt(next.x, next.y);
        }
      },
      update(dt, _t, w, h) {
        simT += dt;
        banzaiSpring.step(dt);
        if (flinchT > 0) flinchT = Math.max(0, flinchT - dt);
        if (missLockT > 0) missLockT = Math.max(0, missLockT - dt);
        if (pawDartT > 0) pawDartT = Math.max(0, pawDartT - dt);
        for (const tk of tickles) if (tk.flash > 0) tk.flash = Math.max(0, tk.flash - dt);
        updatePositions(w, h, simT);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;
        updatePositions(w, h, simT);

        // 1. Pastel Mint Veterinary Clinic Tile Wall Backdrop
        const wallGrad = g.createLinearGradient(0, 0, 0, h * 0.56);
        wallGrad.addColorStop(0, '#0F3D4C');
        wallGrad.addColorStop(0.55, '#195E6E');
        wallGrad.addColorStop(1, '#124654');
        g.fillStyle = wallGrad;
        g.fillRect(0, 0, w, h);

        // Crisp tiled clinic wall grid
        g.save();
        g.strokeStyle = 'rgba(207, 250, 254, 0.14)';
        g.lineWidth = 2;
        for (let tx = 0; tx < w; tx += 42) {
          g.beginPath(); g.moveTo(tx, 0); g.lineTo(tx, h * 0.54); g.stroke();
        }
        for (let ty = 0; ty < h * 0.54; ty += 42) {
          g.beginPath(); g.moveTo(0, ty); g.lineTo(w, ty); g.stroke();
        }
        g.restore();

        // Wall-Mounted Vet Patient Clipboard Checklist (top-left — Zero-Text Progress!)
        g.save();
        const cbX = 16;
        const cbY = 16;
        const cbW = Math.min(182, w * 0.48);
        const cbH = 68;
        g.fillStyle = '#92400E';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(cbX, cbY, cbW, cbH, 10);
        g.fill();
        g.stroke();
        // Paper sheet + chrome clip
        g.fillStyle = '#FFFBEB';
        g.beginPath();
        g.roundRect(cbX + 7, cbY + 10, cbW - 14, cbH - 16, 6);
        g.fill();
        g.stroke();
        g.fillStyle = '#CBD5E1';
        g.beginPath();
        g.roundRect(cbX + cbW * 0.5 - 22, cbY - 3, 44, 15, 5);
        g.fill();
        g.stroke();
        // Red-cross -> Mint-check pips inside clipboard!
        const gap = Math.min(26, (cbW - 34) / Math.max(1, p.count));
        const pStart = cbX + cbW * 0.5 - ((p.count - 1) * gap) * 0.5;
        for (let k = 0; k < p.count; k++) {
          const px = pStart + k * gap;
          const py = cbY + 40;
          const doneSpot = k < fixedCount;
          g.fillStyle = doneSpot ? ctx.palette.mint : '#FF2E88';
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(px, py, 9.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, doneSpot ? '✔' : '+', px, py + 1, 13, doneSpot ? INK : '#FFFFFF', 'center', 0);
        }
        g.restore();

        // Dr. Olga peeking reassuringly behind the stainless exam table on left (sticker: false!)
        ctx.drawPuppet(g, 'bear', won ? 'hyped' : 'happy', w * 0.21, h * 0.34, Math.min(116, w * 0.28), {
          sticker: false,
          armWave: t * 8,
        });

        // Articulated Overhead Chrome Vet Exam Lamp swinging down from upper-right!
        const lampX = w * 0.72;
        const lampY = h * 0.14;
        g.save();
        // Chrome articulated ceiling arm
        g.strokeStyle = INK;
        g.lineWidth = 14;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(w + 10, -10);
        g.lineTo(w * 0.84, h * 0.05);
        g.lineTo(lampX, lampY);
        g.stroke();
        g.strokeStyle = '#E2E8F0';
        g.lineWidth = 7;
        g.stroke();
        // Dome chrome lamp shade
        const shadeGrad = g.createLinearGradient(lampX - 42, lampY, lampX + 42, lampY + 34);
        shadeGrad.addColorStop(0, '#F8FAFC');
        shadeGrad.addColorStop(0.55, '#94A3B8');
        shadeGrad.addColorStop(1, '#475569');
        g.fillStyle = shadeGrad;
        g.strokeStyle = INK;
        g.lineWidth = 4.5;
        g.beginPath();
        g.arc(lampX, lampY + 28, 44, Math.PI * 1.08, Math.PI * 1.92, false);
        g.closePath();
        g.fill();
        g.stroke();
        // Glowing warm clinical bulb inside dome
        g.fillStyle = '#FEF9C3';
        g.beginPath();
        g.ellipse(lampX, lampY + 26, 36, 9, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // 2. Gleaming Perspective Stainless-Steel Vet Exam Table!
        const tableTop = h * 0.44;
        g.fillStyle = '#334155';
        g.fillRect(0, tableTop, w, h - tableTop);
        CINE.drawPerspectiveFloor(g, {
          vx: w * 0.5,
          vy: h * 0.16,
          topY: tableTop,
          botY: h + 16,
          topInset: 0,
          x0: -60,
          x1: w + 60,
          cols: 6,
          rows: 5,
          topColor: '#CBD5E1',
          botColor: '#64748B',
          seamColor: 'rgba(15, 23, 42, 0.22)',
        });
        // Crinkle white medical exam paper roll running down table center!
        g.save();
        g.fillStyle = '#F8FAFC';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(w * 0.16, tableTop);
        g.lineTo(w * 0.84, tableTop);
        g.lineTo(w * 0.94, h + 12);
        g.lineTo(w * 0.06, h + 12);
        g.closePath();
        g.fill();
        g.stroke();
        // Top brushed-steel table lip
        g.fillStyle = '#94A3B8';
        g.fillRect(-4, tableTop - 6, w + 8, 12);
        g.strokeRect(-4, tableTop - 6, w + 8, 12);
        g.restore();

        // Smooth Volumetric Clinical Exam Spotlight Cone casting onto Banzai!
        const bf = getBanzaiFrame(w, h, simT);
        g.save();
        const beamGrad = g.createLinearGradient(lampX, lampY + 26, bf.cx, bf.cy + bf.size * 0.45);
        beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.42)');
        beamGrad.addColorStop(0.65, 'rgba(254, 249, 195, 0.16)');
        beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
        g.fillStyle = beamGrad;
        g.beginPath();
        g.moveTo(lampX - 34, lampY + 26);
        g.lineTo(lampX + 34, lampY + 26);
        g.lineTo(bf.cx + bf.size * 0.72, bf.cy + bf.size * 0.45);
        g.lineTo(bf.cx - bf.size * 0.72, bf.cy + bf.size * 0.45);
        g.closePath();
        g.fill();
        g.restore();

        // 3. Macro Banzai Squirming on the Exam Paper (sticker: false + grounded shadow!)
        CINE.drawGroundedShadow(g, bf.cx, bf.cy + bf.size * 0.42, bf.size * 0.44, 18, 0.36);
        const sp = banzaiSpring.v;
        ctx.drawPuppet(g, 'shiba', won ? 'hyped' : flinchT > 0 ? 'shocked' : 'panic', bf.cx, bf.cy, bf.size, {
          sticker: false,
          rot: bf.rot + (flinchT > 0 ? Math.sin(t * 60) * 0.08 : 0),
          sx: 1 + (sp - 1) * 0.16,
          sy: 1 - (sp - 1) * 0.13,
        });

        // Giant reward lollipop on win, or Cone of Shame on fail!
        if (won) {
          ctx.scenes.drawCelText(g, '🍭', bf.cx + bf.size * 0.28, bf.cy - bf.size * 0.22, 44, ctx.palette.yellow, 'center', 0);
        } else if (done && !won) {
          g.save();
          g.fillStyle = 'rgba(226, 232, 240, 0.72)';
          g.strokeStyle = INK;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(bf.cx - 56, bf.cy - 34);
          g.quadraticCurveTo(bf.cx, bf.cy - 60, bf.cx + 56, bf.cy - 34);
          g.lineTo(bf.cx + 26, bf.cy + 26);
          g.quadraticCurveTo(bf.cx, bf.cy + 36, bf.cx - 26, bf.cy + 26);
          g.closePath();
          g.fill();
          g.stroke();
          g.restore();
        }

        // Spiky Black & Yellow Tickle Hazard Badges (LVL 3+)
        if (!done) {
          for (const tk of tickles) {
            g.save();
            g.translate(tk.x, tk.y);
            g.fillStyle = tk.flash > 0 ? '#FFFFFF' : '#18181B';
            g.strokeStyle = '#FACC15';
            g.lineWidth = 3;
            g.beginPath();
            const spikes = 8;
            for (let s = 0; s < spikes * 2; s++) {
              const a = (s * Math.PI) / spikes + t * 2;
              const r = s % 2 === 0 ? 22 : 14;
              if (s === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
              else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            g.closePath();
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, '🪶', 0, 1, 14, '#FFFFFF', 'center', 0);
            g.strokeStyle = '#EF4444';
            g.lineWidth = 3.5;
            g.beginPath();
            g.arc(0, 0, 15, 0, Math.PI * 2);
            g.moveTo(-10, -10); g.lineTo(10, 10);
            g.stroke();
            g.restore();
          }
        }

        // 4. Pulsing Red Medical-Cross Boo-Boos & Textured Cel-Shaded Bandages!
        const baW = Math.min(58, bf.size * 0.28);
        const baH = baW * 0.56;
        for (const spot of spots) {
          if (spot.fixed) {
            ctx.drawProp(g, 'bandaid', spot.x, spot.y, baW, baH, bf.rot - 0.12);
          } else {
            g.save();
            const pulse = Math.sin(t * 14 + spot.id) * 3;
            g.fillStyle = 'rgba(255, 46, 136, 0.30)';
            g.beginPath();
            g.arc(spot.x, spot.y, 27 + pulse, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#FF2E88';
            g.strokeStyle = INK;
            g.lineWidth = 3.8;
            g.beginPath();
            g.arc(spot.x, spot.y, 20 + pulse * 0.6, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.fillStyle = '#FFFFFF';
            g.fillRect(spot.x - 9, spot.y - 3, 18, 6);
            g.fillRect(spot.x - 3, spot.y - 9, 6, 18);
            g.restore();
          }
        }

        // 5. Lower-Right Gleaming Stainless Medical Tray with Spare Rolled Bandages (dresses lower exam paper!)
        g.save();
        const trX = w * 0.78;
        const trY = h * 0.89;
        CINE.drawGroundedShadow(g, trX, trY + 14, 58, 14, 0.22);
        const trayGrad = g.createLinearGradient(trX - 54, trY - 20, trX + 54, trY + 20);
        trayGrad.addColorStop(0, '#F1F5F9');
        trayGrad.addColorStop(0.5, '#CBD5E1');
        trayGrad.addColorStop(1, '#64748B');
        g.fillStyle = trayGrad;
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(trX - 52, trY - 22, 104, 42, 18);
        g.fill();
        g.stroke();
        g.fillStyle = '#94A3B8';
        g.beginPath();
        g.roundRect(trX - 42, trY - 14, 84, 26, 12);
        g.fill();
        ctx.drawProp(g, 'bandaid', trX - 10, trY - 1, 46, 25, -0.18);
        ctx.drawProp(g, 'bandaid', trX + 14, trY + 2, 46, 25, 0.22);
        g.restore();

        // 6. Foreground POV Doctor's Gloved Hand Holding a Fresh Adhesive Bandage (seamless cuff off bottom-left!)
        g.save();
        const dart = Math.sin(Math.min(1, pawDartT / 0.24) * Math.PI);
        const restX = w * 0.19;
        const restY = h * 0.86 + Math.sin(t * 4) * 5;
        const px = restX + (pawTarget.x * w - restX) * dart * 0.65;
        const py = restY + (pawTarget.y * h - restY) * dart * 0.65;
        const armAng = Math.atan2(py - (h + 44), px - (-30));
        const armLen = Math.hypot(px - (-30), py - (h + 44));

        g.translate(-30, h + 44);
        g.rotate(armAng);
        // White lab coat sleeve overlapping cleanly inside glove wrist
        g.fillStyle = '#F8FAFC';
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(-24, -22, Math.max(54, armLen - 22), 44, 14);
        g.fill();
        g.stroke();
        // Teal nitrile medical exam glove + rolled wrist cuff!
        g.fillStyle = '#2DD4BF';
        g.beginPath();
        g.roundRect(armLen - 42, -21, 50, 42, 17);
        g.fill();
        g.stroke();
        g.fillStyle = '#0D9488';
        g.beginPath();
        g.roundRect(armLen - 44, -23, 12, 46, 5);
        g.fill();
        g.stroke();
        // Fresh unwrapped adhesive bandage gripped at fingertips!
        if (!won) {
          ctx.drawProp(g, 'bandaid', armLen + 14, -6, 62, 34, -0.25);
        }
        g.restore();

        if (missLockT > 0) {
          CINE.drawDangerVignette(g, w, h, 0.5, '#FF2E88');
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(fixedCount >= p.count, 0);
        }
      },
      destroy() {},
    };
  },
};
