import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 39: LAB MIX-UP! ("MIX FORMULA!")
 * Perspective: 3/4 Isometric Mad-Science Lab Workbench Diorama — backlit test-tube formula rack,
 * Dr. Squeaks behind slate chemistry bench, Bunsen-heated Erlenmeyer flask & 4 glass reagent beakers.
 * Tap the matching colored beakers in order — wrong color = PURPLE FOAM BOOM!
 */
const scalingSpec = {
  id: 'beaker-mix',
  control: 'potion-mix',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      formulaLen: DS.stepLvl(l, [2, 3, 3, 3, 4, 4, 4, 5, 5, 6]),
      shuffleAfterPour: l >= 9,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).formulaLen * 0.24;
  },
};

const COLORS = [
  { id: 'cyan', name: 'ZAP', icon: '⚡', hex: '#1DE9E9', dark: '#0891B2' },
  { id: 'magenta', name: 'BOOM', icon: '💥', hex: '#FF2E88', dark: '#BE185D' },
  { id: 'yellow', name: 'FIZZ', icon: '✦', hex: '#FFE033', dark: '#CA8A04' },
  { id: 'mint', name: 'OOZE', icon: '💧', hex: '#2EE89E', dark: '#059669' },
];

export const beakerMix = {
  id: 'beaker-mix',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const formula = Array.from({ length: p.formulaLen }, () => Math.floor(rng() * 4));
    let order = [0, 1, 2, 3];
    let step = 0;
    let fillVisual = 0.08;
    let liquidHex = '#38BDF8';
    let done = false;
    let won = false;
    let exploded = false;
    let pourArc = null;
    let shuffleFlash = 0;
    let sinceLastPour = 1;
    const flaskSpring = ctx.spring(1, 320, 12);

    function shuffleOrder() {
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      shuffleFlash = 0.55;
    }

    function getBeakerRects(w, h) {
      const pad = Math.max(8, Math.min(12, w * 0.025));
      const bw = (w - pad * 5) / 4;
      const bh = 90;
      const by = h - bh - 14;
      return order.map((cIdx, slot) => ({
        cIdx,
        col: COLORS[cIdx],
        x: pad + slot * (bw + pad),
        y: by,
        w: bw,
        h: bh,
      }));
    }

    function pour(cIdx) {
      if (done) return;
      const src = getBeakerRects(ctx.w, ctx.h).find((r) => r.cIdx === cIdx);
      if (src) {
        pourArc = { fromX: src.x + src.w * 0.5, fromY: src.y, hex: COLORS[cIdx].hex, t: 0.24 };
      }
      flaskSpring.impulse(9);
      if (cIdx === formula[step]) {
        const fastChain = step > 0 && sinceLastPour < 0.45;
        sinceLastPour = 0;
        liquidHex = COLORS[cIdx].hex;
        step++;
        ctx.sound.bubbleFizz();
        ctx.sound.pop(1.0 + step * 0.16);
        ctx.juice.hitstop(0.025);
        ctx.juice.burst(ctx.w * 0.60, ctx.h * 0.46, { count: fastChain ? 20 : 14, shape: 'bubble', colors: [COLORS[cIdx].hex, '#FFFFFF'], speed: 250, size: 11 });
        ctx.juice.popWord(
          fastChain ? `CHAIN ×${step}!! ⚡` : 'FIZZ!! 🧪',
          ctx.w * 0.60,
          ctx.h * 0.40,
          fastChain ? ctx.palette.yellow : COLORS[cIdx].hex,
          fastChain ? 28 : 25
        );
        ctx.progress((step / p.formulaLen) * 100);
        if (p.shuffleAfterPour && step < p.formulaLen) {
          shuffleOrder();
        }
        if (step >= p.formulaLen) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.sound.bark('mouse', true);
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.burst(ctx.w * 0.60, ctx.h * 0.48, { count: 28, shape: 'star', colors: [ctx.palette.cyan, ctx.palette.yellow, ctx.palette.mint], speed: 320, size: 13 });
          ctx.juice.popWord('NOBEL PRIZE!! 🏆', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.yellow, 36);
          ctx.complete(true, 150);
        }
      } else {
        done = true;
        exploded = true;
        liquidHex = '#9B5DE5';
        ctx.sound.bonk();
        ctx.sound.sneeze();
        ctx.juice.hitstop(0.06);
        ctx.juice.punch(0, 14, 0.1, 15);
        ctx.juice.mangaFlash(3, ctx.palette.magenta);
        ctx.juice.burst(ctx.w * 0.58, ctx.h * 0.50, { count: 36, shape: 'bubble', colors: ['#9B5DE5', ctx.palette.magenta, '#FFFFFF'], speed: 360, size: 15 });
        ctx.juice.popWord('FOAM BLAST!! 💥', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 36);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ formula, step, rects: getBeakerRects(ctx.w, ctx.h), done, won }),
      onPointerDown(x, y) {
        if (done) return;
        for (const r of getBeakerRects(ctx.w, ctx.h)) {
          if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
            pour(r.cIdx);
            return;
          }
        }
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
        if (code in map) pour(order[map[code]]);
      },
      update(dt) {
        flaskSpring.step(dt);
        sinceLastPour += dt;
        if (shuffleFlash > 0) shuffleFlash = Math.max(0, shuffleFlash - dt);
        if (pourArc) {
          pourArc.t -= dt;
          if (pourArc.t <= 0) pourArc = null;
        }
        const targetFill = exploded ? 0.96 : 0.1 + (step / p.formulaLen) * 0.82;
        fillVisual += (targetFill - fillVisual) * Math.min(1, dt * 10);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;
        const benchTop = h * 0.57;

        // 1. TILED MAD-SCIENCE LABORATORY WALL + FLUORESCENT LIGHT BAY + GLASS SHELVES!
        g.save();
        const wallGrad = g.createLinearGradient(0, 0, 0, benchTop);
        wallGrad.addColorStop(0, '#0F1B2D');
        wallGrad.addColorStop(0.55, '#1B2E45');
        wallGrad.addColorStop(1, '#122133');
        g.fillStyle = wallGrad;
        g.fillRect(0, 0, w, h);

        // Subtle ceramic lab wall tile grid
        g.strokeStyle = 'rgba(148, 163, 184, 0.12)';
        g.lineWidth = 1.5;
        for (let tx = 0; tx < w; tx += 36) {
          g.beginPath(); g.moveTo(tx, 0); g.lineTo(tx, benchTop); g.stroke();
        }
        for (let ty = 0; ty < benchTop; ty += 36) {
          g.beginPath(); g.moveTo(0, ty); g.lineTo(w, ty); g.stroke();
        }

        // Overhead glowing fluorescent laboratory light bar casting cool cyan-white downwash
        const fluoGrad = g.createLinearGradient(0, 0, 0, h * 0.55);
        fluoGrad.addColorStop(0, 'rgba(125, 211, 252, 0.22)');
        fluoGrad.addColorStop(1, 'rgba(125, 211, 252, 0)');
        g.fillStyle = fluoGrad;
        g.fillRect(0, 0, w, h * 0.55);

        // Background mounted lab chalkboard (left) & glass reagent wall shelf (right)!
        g.fillStyle = '#0B1320';
        g.strokeStyle = '#475569';
        g.lineWidth = 2.5;
        g.beginPath();
        g.roundRect(14, h * 0.24, 96, 60, 6);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(g, 'E = BONK²', 62, h * 0.24 + 22, 10, '#7DD3FC', 'center');
        g.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(24, h * 0.24 + 38); g.lineTo(94, h * 0.24 + 38);
        g.moveTo(24, h * 0.24 + 48); g.lineTo(74, h * 0.24 + 48);
        g.stroke();

        // Upper-right steel chemical storage shelf with miniature colored vials!
        const shX = w - 116;
        const shY = h * 0.30;
        g.fillStyle = '#334155';
        g.strokeStyle = INK;
        g.lineWidth = 2.5;
        g.fillRect(shX, shY, 102, 8);
        g.strokeRect(shX, shY, 102, 8);
        const miniVials = ['#FF2E88', '#2EE89E', '#FFE033', '#38BDF8'];
        for (let mv = 0; mv < 4; mv++) {
          const vx = shX + 12 + mv * 22;
          const vh = 20 + (mv % 2) * 8;
          g.fillStyle = miniVials[mv];
          g.beginPath();
          g.roundRect(vx, shY - vh, 13, vh, [3, 3, 2, 2]);
          g.fill();
          g.stroke();
          g.fillStyle = '#CBD5E1';
          g.fillRect(vx + 2, shY - vh - 4, 9, 4);
        }
        g.restore();

        // 2. WALL-MOUNTED BACKLIT FORMULA TEST-TUBE RACK (DIEGETIC RECIPE DISPLAY — ZERO FLOATING PILLS!)
        const rW = Math.min(346, w - 24);
        const rX = (w - rW) * 0.5;
        const rY = 12;
        const rH = 84;
        g.save();
        g.fillStyle = '#475569';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.fillRect(rX + 18, 0, 10, rY + 6);
        g.fillRect(rX + rW - 28, 0, 10, rY + 6);
        g.fillStyle = '#0B1120';
        g.strokeStyle = exploded ? ctx.palette.magenta : won ? ctx.palette.mint : shuffleFlash > 0 ? '#FF2E88' : '#38BDF8';
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(rX, rY, rW, rH, 12);
        g.fill();
        g.stroke();
        g.fillStyle = '#334155';
        g.fillRect(rX + 6, rY + rH - 18, rW - 12, 10);
        g.strokeStyle = INK;
        g.lineWidth = 2;
        g.strokeRect(rX + 6, rY + rH - 18, rW - 12, 10);

        const seg = rW / formula.length;
        for (let i = 0; i < formula.length; i++) {
          const cx = rX + seg * (i + 0.5);
          const cy = rY + rH * 0.50;
          const col = COLORS[formula[i]];
          const isDone = i < step;
          const isCur = !done && i === step;
          g.save();
          const tw = isCur ? 38 : 30;
          const th = isCur ? 60 : 50;
          if (isCur) {
            g.fillStyle = 'rgba(255, 255, 255, 0.14)';
            g.beginPath();
            g.arc(cx, cy, 34, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = isDone ? '#1E293B' : col.hex;
          g.strokeStyle = isCur ? '#FFFFFF' : isDone ? '#64748B' : INK;
          g.lineWidth = isCur ? 4 : 3;
          g.beginPath();
          g.roundRect(cx - tw * 0.5, cy - th * 0.5, tw, th, [6, 6, tw * 0.48, tw * 0.48]);
          g.fill();
          g.stroke();
          g.fillStyle = 'rgba(255, 255, 255, 0.28)';
          g.fillRect(cx - tw * 0.34, cy - th * 0.36, 5, th * 0.55);
          g.fillStyle = isCur ? '#FEF08A' : '#CBD5E1';
          g.strokeStyle = INK;
          g.lineWidth = 2;
          g.beginPath();
          g.roundRect(cx - tw * 0.58, cy - th * 0.5 - 3, tw * 1.16, 7, 3);
          g.fill();
          g.stroke();

          if (isDone) {
            ctx.scenes.drawCelText(g, '✔', cx, cy + 2, 16, '#CBD5E1', 'center');
          } else {
            ctx.scenes.drawCelText(g, col.icon, cx, cy + 3, isCur ? 19 : 15, INK, 'center');
          }
          g.restore();
        }
        g.restore();

        // 3. DR. SQUEAKS BEHIND THE 3/4 PERSPECTIVE LAB WORKBENCH (shoulders cleanly above counter!)
        ctx.drawPuppet(g, 'mouse', exploded ? 'shocked' : won ? 'hyped' : 'smug', w * 0.23, benchTop - 36, Math.min(126, w * 0.29), {
          armWave: t * 14,
          speech: won ? 'SCIENCE!!' : shuffleFlash > 0 ? 'SHUFFLED!' : undefined,
          speechSide: 'right',
          sticker: false,
        });

        // 4. 3/4 PERSPECTIVE SLATE CHEMISTRY WORKBENCH TOP!
        g.fillStyle = '#1E293B';
        g.fillRect(0, benchTop, w, h - benchTop);
        CINE.drawPerspectiveFloor(g, {
          x0: -60,
          x1: w + 60,
          topY: benchTop,
          botY: h + 10,
          topInset: 44,
          cols: 6,
          rows: 4,
          topColor: '#475569',
          botColor: '#1E293B',
          seamColor: 'rgba(15, 23, 42, 0.36)',
        });

        // 5. IRON BUNSEN BURNER TRIPOD + GLOWING BLUE FLAME + CENTRAL BUBBLING ERLENMEYER FLASK!
        const fs = flaskSpring.v;
        const fx = w * 0.62;
        const fy = h * 0.50;

        CINE.drawGroundedShadow(g, fx, fy + 86, 58, 12, 0.45);
        g.save();
        g.strokeStyle = INK;
        g.lineWidth = 7;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(fx - 36, fy + 64); g.lineTo(fx - 46, fy + 88);
        g.moveTo(fx + 36, fy + 64); g.lineTo(fx + 46, fy + 88);
        g.stroke();
        g.strokeStyle = '#64748B';
        g.lineWidth = 3;
        g.stroke();
        // Glowing blue Bunsen burner halo + vibrant dancing jet flame!
        const flH = 22 + Math.sin(t * 24) * 5;
        g.fillStyle = 'rgba(56, 189, 248, 0.28)';
        g.beginPath();
        g.arc(fx, fy + 76, 26, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#38BDF8';
        g.beginPath();
        g.moveTo(fx - 14, fy + 86);
        g.quadraticCurveTo(fx, fy + 86 - flH * 1.7, fx + 14, fy + 86);
        g.closePath();
        g.fill();
        g.fillStyle = '#E0F2FE';
        g.beginPath();
        g.moveTo(fx - 7, fy + 86);
        g.quadraticCurveTo(fx, fy + 86 - flH * 1.05, fx + 7, fy + 86);
        g.closePath();
        g.fill();
        g.fillStyle = '#D97706';
        g.strokeStyle = INK;
        g.lineWidth = 2.5;
        g.fillRect(fx - 10, fy + 82, 20, 8);
        g.strokeRect(fx - 10, fy + 82, 20, 8);
        g.restore();

        // Central Glass Erlenmeyer Flask!
        g.save();
        g.translate(fx, fy);
        g.rotate(Math.sin(t * 5) * 0.035);
        g.scale(1 + (fs - 1) * 0.14, 1 - (fs - 1) * 0.1);

        const drawFlaskPath = () => {
          g.beginPath();
          g.moveTo(-19, -64);
          g.lineTo(19, -64);
          g.lineTo(19, -28);
          g.lineTo(54, 44);
          g.quadraticCurveTo(60, 60, 44, 64);
          g.lineTo(-44, 64);
          g.quadraticCurveTo(-60, 60, -54, 44);
          g.lineTo(-19, -28);
          g.closePath();
        };

        drawFlaskPath();
        g.fillStyle = 'rgba(210, 240, 255, 0.22)';
        g.fill();

        g.save();
        drawFlaskPath();
        g.clip();
        const topY = 62 - fillVisual * 112;
        g.fillStyle = liquidHex;
        g.beginPath();
        g.moveTo(-66, 70);
        for (let x = -66; x <= 66; x += 10) {
          const wave = Math.sin(t * 9 + x * 0.08) * (4 + (fs - 1) * 8);
          g.lineTo(x, topY + wave);
        }
        g.lineTo(66, 70);
        g.closePath();
        g.fill();

        g.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        g.lineWidth = 4;
        g.beginPath();
        for (let x = -60; x <= 60; x += 10) {
          const wave = Math.sin(t * 9 + x * 0.08) * (4 + (fs - 1) * 8);
          if (x === -60) g.moveTo(x, topY + wave);
          else g.lineTo(x, topY + wave);
        }
        g.stroke();

        for (let b = 0; b < 7; b++) {
          const phase = (t * (0.7 + (b % 3) * 0.28) + b * 0.23) % 1;
          const by = 58 - phase * (fillVisual * 100);
          const bx = Math.sin(t * 4 + b * 2.1) * (12 + (1 - phase) * 22);
          if (by > topY + 4) {
            g.fillStyle = 'rgba(255, 255, 255, 0.74)';
            g.beginPath();
            g.arc(bx, by, 3 + (b % 3) * 1.8, 0, Math.PI * 2);
            g.fill();
          }
        }
        g.restore();

        g.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        g.lineWidth = 4;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-13, -20);
        g.lineTo(-40, 38);
        g.stroke();

        g.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        g.lineWidth = 2.5;
        for (const ty of [38, 16, -6]) {
          g.beginPath();
          g.moveTo(14, ty);
          g.lineTo(28, ty);
          g.stroke();
        }

        drawFlaskPath();
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.stroke();

        g.fillStyle = '#E0F2FE';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(-25, -70, 50, 12, 6);
        g.fill();
        g.stroke();

        if (exploded) {
          g.fillStyle = '#B56BFF';
          g.strokeStyle = INK;
          g.lineWidth = 4;
          for (const [ox, oy, rad] of [[-26, -82, 22], [0, -94, 28], [28, -80, 22], [-42, -64, 18], [42, -64, 18]]) {
            g.beginPath();
            g.arc(ox, oy + Math.sin(t * 14 + ox) * 3, rad, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
        }
        g.restore();

        // Glowing neon liquid pour arc from tapped foreground beaker into flask neck!
        if (pourArc) {
          g.save();
          g.strokeStyle = pourArc.hex;
          g.lineWidth = 10 * (pourArc.t / 0.24);
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(pourArc.fromX, pourArc.fromY);
          g.quadraticCurveTo((pourArc.fromX + fx) * 0.5, fy - 120, fx, fy - 68);
          g.stroke();
          g.restore();
        }

        // 6. FOREGROUND 3D GLASS REAGENT BEAKERS ALONG THE NEAR WORKBENCH EDGE!
        for (const r of getBeakerRects(w, h)) {
          const cx = r.x + r.w * 0.5;
          const bTop = r.y + 8;
          const bBot = r.y + r.h;
          const bH = bBot - bTop;
          CINE.drawGroundedShadow(g, cx, bBot + 2, r.w * 0.46, 8, 0.44);

          g.save();
          // Glass cylinder beaker body
          g.fillStyle = 'rgba(224, 242, 254, 0.24)';
          g.strokeStyle = INK;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(r.x + 3, bTop, r.w - 6, bH, [4, 4, 12, 12]);
          g.fill();
          g.stroke();

          // Glowing neon reagent liquid inside beaker (fills 78% of cylinder!)
          const liqTop = bTop + bH * 0.22;
          g.fillStyle = r.col.hex;
          g.beginPath();
          g.roundRect(r.x + 5, liqTop, r.w - 10, bBot - liqTop - 2, [2, 2, 10, 10]);
          g.fill();
          // Top oval liquid surface meniscus
          g.fillStyle = '#FFFFFF';
          g.globalAlpha = 0.45;
          g.beginPath();
          g.ellipse(cx, liqTop, (r.w - 12) * 0.48, 5, 0, 0, Math.PI * 2);
          g.fill();
          g.globalAlpha = 1;

          // Glass beaker rim lip with pouring spout notch on top!
          g.fillStyle = '#E0F2FE';
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
          g.beginPath();
          g.ellipse(cx, bTop, r.w * 0.48, 7, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          // Gloss vertical glass highlight reflection
          g.fillStyle = 'rgba(255, 255, 255, 0.34)';
          g.fillRect(r.x + 10, bTop + 10, 7, bH - 22);

          // Crisp colorblind symbol + reagent label printed on glass front!
          ctx.scenes.drawCelText(g, r.col.icon, cx, liqTop + 22, 22, INK, 'center');
          ctx.scenes.drawCelText(g, r.col.name, cx, bBot - 15, Math.min(13.5, r.w * 0.20), INK, 'center');
          g.restore();
        }

        if (exploded) {
          CINE.drawDangerVignette(g, w, h, 0.65, '181, 107, 255');
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(step >= p.formulaLen, 0);
        }
      },
      destroy() {},
    };
  },
};
