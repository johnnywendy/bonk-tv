import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 39: LAB MIX-UP! ("MIX FORMULA!")
 * Dr. Squeaks flashes a glowing 2-4 color neon potion formula on the lab board!
 * Tap the matching colored beakers in order to stabilize the concoction — wrong color = PURPLE FOAM BOOM!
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
  { id: 'cyan', name: 'ZAP', icon: '⚡', hex: '#1DE9E9' },
  { id: 'magenta', name: 'BOOM', icon: '💥', hex: '#FF2E88' },
  { id: 'yellow', name: 'FIZZ', icon: '✦', hex: '#FFE033' },
  { id: 'mint', name: 'OOZE', icon: '💧', hex: '#2EE89E' },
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
    let pourArc = null; // { fromX, fromY, hex, t }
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
      const bh = 84;
      const by = h - bh - 12;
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
        ctx.juice.burst(ctx.w * 0.58, ctx.h * 0.44, { count: fastChain ? 20 : 14, shape: 'bubble', colors: [COLORS[cIdx].hex, '#FFFFFF'], speed: 250, size: 11 });
        ctx.juice.popWord(
          fastChain ? `CHAIN ×${step}!! ⚡` : 'FIZZ!! 🧪',
          ctx.w * 0.58,
          ctx.h * 0.39,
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
          ctx.juice.burst(ctx.w * 0.58, ctx.h * 0.46, { count: 28, shape: 'star', colors: [ctx.palette.cyan, ctx.palette.yellow, ctx.palette.mint], speed: 320, size: 13 });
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
        ctx.juice.burst(ctx.w * 0.56, ctx.h * 0.50, { count: 36, shape: 'bubble', colors: ['#9B5DE5', ctx.palette.magenta, '#FFFFFF'], speed: 360, size: 15 });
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
        ctx.scenes.drawChaosLab(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          exploded ? 'SCIENCE EXPLODED!!' : won ? 'PURE GENIUS!!' : `POUR FORMULA IN ORDER (${step}/${p.formulaLen})`,
          w * 0.5,
          28,
          exploded ? ctx.palette.magenta : won ? ctx.palette.mint : ctx.palette.yellow,
          exploded ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // Formula Chalkboard Recipe Bar with colorblind icons & dimmed checkmarked completed dots!
        const rW = Math.min(344, w - 32);
        const rX = (w - rW) / 2;
        const rY = 56;
        g.save();
        g.fillStyle = '#12101A';
        g.strokeStyle = ctx.palette.cyan;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(rX, rY, rW, 58, 14);
        g.fill();
        g.stroke();
        const seg = rW / formula.length;
        for (let i = 0; i < formula.length; i++) {
          const cx = rX + seg * (i + 0.5);
          const cy = rY + 29;
          const col = COLORS[formula[i]];
          const isDone = i < step;
          const isCur = !done && i === step;
          g.save();
          if (isDone) {
            // Dimmed neutral slate + crisp checkmark so it NEVER mimics mint OOZE!
            g.fillStyle = '#2B2542';
            g.strokeStyle = '#64748B';
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(cx, cy, 14, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, '✔', cx, cy + 1, 15, '#CBD5E1');
          } else {
            g.fillStyle = col.hex;
            g.strokeStyle = isCur ? '#FFFFFF' : ctx.palette.ink;
            g.lineWidth = isCur ? 4.5 : 3;
            g.beginPath();
            g.arc(cx, cy, isCur ? 21 : 16, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, col.icon, cx, cy + 1, isCur ? 18 : 14, ctx.palette.ink);
          }
          g.restore();
        }
        g.restore();

        // Dr. Squeaks with white comic sticker outline!
        ctx.drawPuppet(g, 'mouse', exploded ? 'shocked' : won ? 'hyped' : 'smug', w * 0.24, h * 0.54, Math.min(130, w * 0.28), {
          armWave: t * 14,
          speech: won ? 'SCIENCE!!' : 'CAREFUL!!',
          sticker: true,
        });

        // Animated Central Glass Erlenmeyer Flask with rising bubbling colored liquid!
        const fs = flaskSpring.v;
        const fx = w * 0.60;
        const fy = h * 0.54;
        g.save();
        g.translate(fx, fy);
        g.rotate(Math.sin(t * 5) * 0.04);
        g.scale(1 + (fs - 1) * 0.14, 1 - (fs - 1) * 0.1);

        const drawFlaskPath = () => {
          g.beginPath();
          g.moveTo(-20, -68);
          g.lineTo(20, -68);
          g.lineTo(20, -30);
          g.lineTo(58, 46);
          g.quadraticCurveTo(64, 62, 46, 66);
          g.lineTo(-46, 66);
          g.quadraticCurveTo(-64, 62, -58, 46);
          g.lineTo(-20, -30);
          g.closePath();
        };

        // Ground shadow under flask
        g.fillStyle = 'rgba(10, 6, 22, 0.4)';
        g.beginPath();
        g.ellipse(0, 72, 52, 10, 0, 0, Math.PI * 2);
        g.fill();

        // Frosted glass body backing
        drawFlaskPath();
        g.fillStyle = 'rgba(210, 240, 255, 0.22)';
        g.fill();

        // Clipped rising wavy bubbling liquid inside flask!
        g.save();
        drawFlaskPath();
        g.clip();
        const topY = 64 - fillVisual * 116;
        g.fillStyle = liquidHex;
        g.beginPath();
        g.moveTo(-70, 72);
        for (let x = -70; x <= 70; x += 10) {
          const wave = Math.sin(t * 9 + x * 0.08) * (4 + (fs - 1) * 8);
          g.lineTo(x, topY + wave);
        }
        g.lineTo(70, 72);
        g.closePath();
        g.fill();

        // Lighter liquid foam meniscus on top surface
        g.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        g.lineWidth = 4;
        g.beginPath();
        for (let x = -65; x <= 65; x += 10) {
          const wave = Math.sin(t * 9 + x * 0.08) * (4 + (fs - 1) * 8);
          if (x === -65) g.moveTo(x, topY + wave);
          else g.lineTo(x, topY + wave);
        }
        g.stroke();

        // Rising effervescent bubbles inside liquid
        for (let b = 0; b < 7; b++) {
          const phase = (t * (0.7 + (b % 3) * 0.28) + b * 0.23) % 1;
          const by = 60 - phase * (fillVisual * 105);
          const bx = Math.sin(t * 4 + b * 2.1) * (12 + (1 - phase) * 24);
          if (by > topY + 4) {
            g.fillStyle = 'rgba(255, 255, 255, 0.72)';
            g.beginPath();
            g.arc(bx, by, 3 + (b % 3) * 1.8, 0, Math.PI * 2);
            g.fill();
          }
        }
        g.restore();

        // Flask glass specular reflection + measurement ticks + ink outline
        g.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        g.lineWidth = 4;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-14, -22);
        g.lineTo(-42, 38);
        g.stroke();

        g.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        g.lineWidth = 2.5;
        for (const ty of [40, 18, -4]) {
          g.beginPath();
          g.moveTo(14, ty);
          g.lineTo(28, ty);
          g.stroke();
        }

        drawFlaskPath();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.stroke();

        // Flared glass lip at top of neck
        g.fillStyle = '#E0F2FE';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(-26, -74, 52, 12, 6);
        g.fill();
        g.stroke();

        // Overflowing cartoon purple foam cloud on explosion fail!
        if (exploded) {
          g.fillStyle = '#B56BFF';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          for (const [ox, oy, rad] of [[-26, -86, 22], [0, -98, 28], [28, -84, 22], [-44, -68, 18], [44, -68, 18]]) {
            g.beginPath();
            g.arc(ox, oy + Math.sin(t * 14 + ox) * 3, rad, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
        }
        g.restore();

        // Animated neon pour arc streaming from tapped beaker into flask neck!
        if (pourArc) {
          g.save();
          g.strokeStyle = pourArc.hex;
          g.lineWidth = 10 * (pourArc.t / 0.24);
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(pourArc.fromX, pourArc.fromY);
          g.quadraticCurveTo((pourArc.fromX + fx) * 0.5, fy - 125, fx, fy - 72);
          g.stroke();
          g.restore();
        }
        if (shuffleFlash > 0 && !done) {
          ctx.scenes.drawComicPill(g, '🔀 BEAKERS SHUFFLED!!', w * 0.5, h * 0.74, ctx.palette.magenta, ctx.palette.cream, 13);
        }

        // 4 Interactive Neon Beaker Buttons at bottom with colorblind symbols!
        for (const r of getBeakerRects(w, h)) {
          g.save();
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(r.x + 4, r.y + 4, r.w, r.h, 14);
          g.fill();
          g.fillStyle = r.col.hex;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(r.x, r.y, r.w, r.h, 14);
          g.fill();
          g.stroke();
          // Gloss highlight strip
          g.fillStyle = 'rgba(255, 255, 255, 0.28)';
          g.beginPath();
          g.roundRect(r.x + 6, r.y + 6, r.w - 12, 14, 6);
          g.fill();
          ctx.scenes.drawCelText(g, r.col.icon, r.x + r.w / 2, r.y + r.h * 0.36, 22, ctx.palette.ink);
          ctx.scenes.drawCelText(g, r.col.name, r.x + r.w / 2, r.y + r.h * 0.72, Math.min(15, r.w * 0.22), ctx.palette.ink);
          g.restore();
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
