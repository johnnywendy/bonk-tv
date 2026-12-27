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
      shuffleKeys: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).len * 0.22;
  },
};

const GLYPHS = [
  { sym: '🛸', name: 'ZORG', col: '#1DE9E9' },
  { sym: '🪐', name: 'BLIP', col: '#FFE033' },
  { sym: '⚡', name: 'ZAP', col: '#FF2E88' },
  { sym: '🌟', name: 'BONK', col: '#2EE89E' },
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

    function getBtnRects(w, h) {
      const pad = 12;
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

    function press(gIdx) {
      if (done) return;
      if (gIdx === seq[idx]) {
        idx++;
        ctx.sound.combo(idx * 2);
        ctx.juice.popWord(GLYPHS[gIdx].name + '!!', ctx.w * 0.5, ctx.h * 0.45, GLYPHS[gIdx].col, 28);
        ctx.progress((idx / p.len) * 100);
        if (p.shuffleKeys && idx < p.len) keyOrder.sort(() => rng() - 0.5);
        if (idx >= p.len) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.popWord('PEACE TREATY!! 🛸', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.yellow, 34);
          ctx.complete(true, 145);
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
      _debugState: () => ({ seq, idx, rects: getBtnRects(ctx.w, ctx.h), done, won }),
      onPointerDown(x, y) {
        if (done) return;
        for (const r of getBtnRects(ctx.w, ctx.h)) {
          if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
            press(r.gIdx);
            return;
          }
        }
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
        if (code in map) press(keyOrder[map[code]]);
      },
      update() {},
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawSpaceBridge(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'GALACTIC DIPLOMAT!!' : done ? 'MISTRANSLATED!!' : `TRANSLATE SYMBOL ${idx + 1} / ${p.len}`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        ctx.drawPuppet(g, 'alpaca', won ? 'happy' : done ? 'shocked' : 'panic', w * 0.2, h * 0.52, 118, { armWave: t * 8 });
        ctx.drawProp(g, 'mutantBlob', w * 0.78, h * 0.52, 116, 108, Math.sin(t * 7) * 0.1);

        // Glowing Alien Speech Bubble showing sequence!
        const sw = Math.min(340, w * 0.54);
        const sx = w * 0.5 - sw / 2;
        const sy = h * 0.16;
        g.save();
        g.fillStyle = '#12101A';
        g.strokeStyle = ctx.palette.cyan;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(sx, sy, sw, 68, 16);
        g.fill();
        g.stroke();
        const stepW = sw / seq.length;
        for (let i = 0; i < seq.length; i++) {
          const cx = sx + stepW * (i + 0.5);
          const cy = sy + 34;
          const gl = GLYPHS[seq[i]];
          if (i === idx && !done) {
            g.fillStyle = gl.col;
            g.beginPath();
            g.arc(cx, cy, 24, 0, Math.PI * 2);
            g.fill();
          }
          ctx.scenes.drawCelText(g, i < idx ? '✔' : gl.sym, cx, cy + 2, i === idx ? 26 : 20, i < idx ? ctx.palette.mint : ctx.palette.cream);
        }
        g.restore();

        for (const r of getBtnRects(w, h)) {
          g.save();
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(r.x + 4, r.y + 4, r.w, r.h, 14);
          g.fill();
          g.fillStyle = r.glyph.col;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(r.x, r.y, r.w, r.h, 14);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, r.glyph.sym, r.x + r.w / 2, r.y + r.h * 0.42, 28, ctx.palette.ink);
          ctx.scenes.drawCelText(g, r.glyph.name, r.x + r.w / 2, r.y + r.h - 15, 12, ctx.palette.ink);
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
