import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 48: ALIEN INTERVIEW! ("TRANSLATE!")
 * A goofy neon space visitor speaks in glowing alien glyphs on Alfonso's live show!
 * Tap the matching translation switches in order to keep intergalactic peace!
 */
const scalingSpec = {
  id: 'alien-translator',
  control: 'symbol-match',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      len: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      shuffleKeys: l >= 7,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).len * 0.22;
  },
};

const GLYPHS = [
  { sym: '🛸', name: 'ZORG', col: '#1DE9E9', darkText: true },
  { sym: '🪐', name: 'BLIP', col: '#FFE033', darkText: true },
  { sym: '⚡', name: 'ZAP', col: '#FF2E88', darkText: false },
  { sym: '🌟', name: 'BONK', col: '#2EE89E', darkText: true },
];

export const alienTranslator = {
  id: 'alien-translator',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const seq = Array.from({ length: p.len }, () => Math.floor(rng() * 4));
    let keyOrder = [0, 1, 2, 3];
    let idx = 0;
    let done = false;
    let won = false;
    let shuffleT = 0;
    let pendingShuffle = false;
    const btnSprings = GLYPHS.map(() => ctx.spring(1, 360, 12));

    function getBtnRects(w, h) {
      const pad = w < 420 ? 8 : 12;
      const bw = (w - pad * 5) / 4;
      const bh = 78;
      const by = h - bh - 12;
      return keyOrder.map((gIdx, slot) => ({
        gIdx,
        glyph: GLYPHS[gIdx],
        x: pad + slot * (bw + pad),
        y: by,
        w: bw,
        h: bh,
      }));
    }

    function performShuffle() {
      const prev = keyOrder.join(',');
      for (let tries = 0; tries < 5; tries++) {
        keyOrder.sort(() => rng() - 0.5);
        if (keyOrder.join(',') !== prev) break;
      }
      for (const sp of btnSprings) sp.impulse(8);
      ctx.sound.pop(1.35);
    }

    function press(gIdx) {
      if (done || shuffleT > 0) return;
      if (btnSprings[gIdx]) btnSprings[gIdx].impulse(11);
      if (gIdx === seq[idx]) {
        idx++;
        ctx.sound.combo(idx * 2);
        ctx.juice.popWord(GLYPHS[gIdx].name + '!!', ctx.w * 0.5, ctx.h * 0.46, GLYPHS[gIdx].col, 28);
        ctx.progress((idx / p.len) * 100);
        if (idx >= p.len) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.popWord('PEACE TREATY!! 🛸', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.yellow, 34);
          ctx.complete(true, 145);
        } else if (p.shuffleKeys) {
          // Telegraph key shuffle with a visible shimmer before swapping!
          shuffleT = p.twist >= 2 ? 0.22 : 0.26;
          pendingShuffle = true;
          ctx.juice.popWord('🔀 SHUFFLE!', ctx.w * 0.5, ctx.h - 110, ctx.palette.cyan, 24);
        }
      } else {
        done = true;
        won = false;
        ctx.sound.wrongHorn();
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord('SPACE WAR!! 👽', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 34);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ seq, idx, shuffleT, rects: getBtnRects(ctx.w, ctx.h), done, won }),
      onPointerDown(x, y) {
        if (done || shuffleT > 0) return;
        for (const r of getBtnRects(ctx.w, ctx.h)) {
          if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
            press(r.gIdx);
            return;
          }
        }
      },
      onKeyDown(code) {
        if (done || shuffleT > 0) return;
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
        if (code in map) press(keyOrder[map[code]]);
      },
      update(dt) {
        for (const sp of btnSprings) sp.step(dt);
        if (shuffleT > 0) {
          shuffleT = Math.max(0, shuffleT - dt);
          if (pendingShuffle && shuffleT <= 0.08) {
            pendingShuffle = false;
            performShuffle();
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawSpaceBridge(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'GALACTIC DIPLOMAT!!' : done ? 'MISTRANSLATED!!' : shuffleT > 0 ? '🔀 KEYS SHUFFLING!' : `TRANSLATE SYMBOL ${idx + 1} / ${p.len}`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : shuffleT > 0 ? ctx.palette.cyan : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const pupSize = Math.min(118, w * 0.27);
        const alienSize = Math.min(116, w * 0.27);
        ctx.drawPuppet(g, 'alpaca', won ? 'happy' : done ? 'shocked' : 'panic', w * 0.22, h * 0.54, pupSize, {
          sticker: true,
          armWave: t * 8,
        });
        ctx.drawProp(g, 'mutantBlob', w * 0.78, h * 0.54, alienSize, alienSize * 0.93, Math.sin(t * 7) * 0.1);

        // Wide Alien Speech Bubble (w - 28 on narrow phones) with comic speech tail!
        const sw = Math.min(440, w - 28);
        const sh = 70;
        const sx = w * 0.5 - sw / 2;
        const sy = h * 0.15;
        const tailBaseX = sx + sw * 0.72;
        const tailTipX = Math.min(w - 30, w * 0.76);
        const tailTipY = h * 0.41;

        g.save();
        // Comic speech bubble drop shadow
        g.fillStyle = ctx.palette.ink;
        g.beginPath();
        g.roundRect(sx + 5, sy + 5, sw, sh, 16);
        g.fill();

        // Main speech bubble + pointer tail toward the alien
        g.fillStyle = '#12101A';
        g.strokeStyle = ctx.palette.cyan;
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(tailBaseX - 10, sy + sh - 2);
        g.lineTo(tailTipX, tailTipY);
        g.lineTo(tailBaseX + 18, sy + sh - 2);
        g.closePath();
        g.fill();
        g.stroke();

        g.beginPath();
        g.roundRect(sx, sy, sw, sh, 16);
        g.fill();
        g.stroke();

        // Cover seam where tail joins bubble
        g.fillStyle = '#12101A';
        g.fillRect(tailBaseX - 8, sy + sh - 6, 24, 9);

        const stepW = sw / seq.length;
        const badgeR = Math.min(23, stepW * 0.41);
        for (let i = 0; i < seq.length; i++) {
          const cx = sx + stepW * (i + 0.5);
          const cy = sy + sh * 0.5;
          const gl = GLYPHS[seq[i]];
          if (i === idx && !done) {
            const pulse = badgeR + Math.sin(t * 16) * 2.5;
            g.fillStyle = gl.col;
            g.strokeStyle = ctx.palette.cream;
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(cx, cy, pulse, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
          const symSize = i === idx ? Math.min(24, stepW * 0.44) : Math.min(19, stepW * 0.36);
          ctx.scenes.drawCelText(g, i < idx ? '✔' : gl.sym, cx, cy + 1, symSize, i < idx ? ctx.palette.mint : ctx.palette.cream);
        }
        g.restore();

        // 4 Symbol Translation Switches with press springs + shuffle shimmer!
        for (const r of getBtnRects(w, h)) {
          const sp = btnSprings[r.gIdx].v;
          const cx = r.x + r.w / 2;
          const cy = r.y + r.h / 2;
          const textCol = r.glyph.darkText ? ctx.palette.ink : ctx.palette.cream;
          g.save();
          g.translate(cx, cy);
          g.scale(1 + (sp - 1) * 0.14, 1 - (sp - 1) * 0.12);
          if (shuffleT > 0) {
            g.rotate(Math.sin(t * 50 + r.gIdx) * 0.08);
          }

          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(-r.w / 2 + 4, -r.h / 2 + 4, r.w, r.h, 14);
          g.fill();

          g.fillStyle = r.glyph.col;
          g.strokeStyle = shuffleT > 0 ? ctx.palette.cream : ctx.palette.ink;
          g.lineWidth = shuffleT > 0 ? 5 : 4;
          g.beginPath();
          g.roundRect(-r.w / 2, -r.h / 2, r.w, r.h, 14);
          g.fill();
          g.stroke();

          if (shuffleT > 0) {
            // Shimmer highlight sweep during telegraphed shuffle
            g.fillStyle = 'rgba(255, 255, 255, 0.38)';
            g.beginPath();
            g.roundRect(-r.w / 2 + 4, -r.h / 2 + 4, r.w - 8, r.h - 8, 10);
            g.fill();
          }

          ctx.scenes.drawCelText(g, r.glyph.sym, 0, -r.h * 0.08, 27, textCol);
          ctx.scenes.drawCelText(g, r.glyph.name, 0, r.h * 0.31, 12, textCol);
          g.restore();
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(idx >= p.len, 0);
        }
      },
      destroy() {},
    };
  },
};
