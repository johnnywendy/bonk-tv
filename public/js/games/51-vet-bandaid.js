import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 51: DR. OLGA'S CHECKUP! ("SLAP BANDAGES!")
 * Slap cartoon adhesive bandages onto wiggly boo-boos while Banzai squirms on the exam table!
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
    // Anchor every boo-boo cleanly inside Banzai's body radius using polar coordinates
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
    // Pulsing yellow TICKLE! spots on Banzai's belly (LVL 3+) — slapping them makes Banzai kick & locks hand!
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
    const banzaiSpring = ctx.spring(1, 340, 11);

    function getBanzaiFrame(w, h, t) {
      const squirmAmpX = Math.min(48, w * p.squirmAmpFrac);
      const squirmAmpY = p.twist >= 1 ? Math.min(22, h * 0.045) : Math.min(10, h * 0.02);
      const cx = w * 0.57 + Math.sin(t * p.squirmSpeed) * squirmAmpX;
      const cy = h * 0.57 + Math.cos(t * p.squirmSpeed * 1.15) * squirmAmpY;
      const size = Math.min(220, w * 0.48, h * 0.52);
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
      const hitR = p.hitRRef * Math.max(0.75, DS.viewportScale(ctx.w, ctx.h).s);
      // Nearest unfixed boo-boo hit detection first so accurate taps always win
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
      // Check yellow TICKLE danger spots!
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
        for (const tk of tickles) if (tk.flash > 0) tk.flash = Math.max(0, tk.flash - dt);
        updatePositions(w, h, simT);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawVetClinic(g, w, h, t);
        updatePositions(w, h, simT);

        ctx.scenes.drawComicPill(
          g,
          won
            ? 'GOOD BOY!! LOLLIPOP!! 🍭'
            : done
            ? 'CONE OF SHAME!!'
            : `PATCH 💢 (${fixedCount}/${p.count}) • DODGE 🪶!`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const olgaSize = Math.min(112, w * 0.25);
        const olgaX = Math.max(olgaSize * 0.52 + 8, w * 0.16);
        ctx.drawPuppet(g, 'bear', won ? 'hyped' : 'happy', olgaX, h * 0.67, olgaSize, {
          sticker: true,
          armWave: t * 8,
        });

        const bf = getBanzaiFrame(w, h, simT);
        const sp = banzaiSpring.v;
        ctx.drawPuppet(g, 'shiba', won ? 'hyped' : flinchT > 0 ? 'shocked' : 'panic', bf.cx, bf.cy, bf.size, {
          sticker: true,
          rot: bf.rot + (flinchT > 0 ? Math.sin(t * 60) * 0.08 : 0),
          sx: 1 + (sp - 1) * 0.16,
          sy: 1 - (sp - 1) * 0.13,
        });

        // Giant reward lollipop on win, or Cone of Shame on fail!
        if (won) {
          ctx.scenes.drawCelText(g, '🍭', bf.cx + bf.size * 0.28, bf.cy - bf.size * 0.22, 44, ctx.palette.yellow);
        } else if (done && !won) {
          g.save();
          g.fillStyle = 'rgba(255, 255, 255, 0.72)';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(bf.cx - 48, bf.cy - 44);
          g.lineTo(bf.cx + 48, bf.cy - 44);
          g.lineTo(bf.cx + 22, bf.cy + 16);
          g.lineTo(bf.cx - 22, bf.cy + 16);
          g.closePath();
          g.fill();
          g.stroke();
          g.restore();
        }

        // Yellow TICKLE! spots
        if (!done) {
          for (const tk of tickles) {
            g.save();
            g.fillStyle = tk.flash > 0 ? '#FFFFFF' : '#FDE047';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3.5;
            g.beginPath();
            g.arc(tk.x, tk.y, 17 + Math.sin(t * 16) * 2, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, '🪶', tk.x, tk.y + 1, 16, ctx.palette.ink);
            g.restore();
          }
        }

        for (const spot of spots) {
          if (spot.fixed) {
            ctx.drawProp(g, 'bandaid', spot.x, spot.y, 70, 40, bf.rot - 0.12);
          } else {
            g.save();
            g.fillStyle = 'rgba(255, 46, 136, 0.28)';
            g.beginPath();
            g.arc(spot.x, spot.y, 26 + Math.sin(t * 14 + spot.id) * 4, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = ctx.palette.magenta;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4;
            g.beginPath();
            g.arc(spot.x, spot.y, 19 + Math.sin(t * 14 + spot.id) * 3, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, '💢', spot.x, spot.y + 1, 18, ctx.palette.yellow);
            g.restore();
          }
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
