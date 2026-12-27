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
    let sneezeActive = false;
    let sneezeDone = false;
    const btnSprings = GLYPHS.map(() => ctx.spring(1, 360, 12));

    function getBlessRect(w, h) {
      const bw = Math.min(260, w - 48);
      return { gIdx: 99, x: (w - bw) / 2, y: h * 0.44, w: bw, h: 64 };
    }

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

    function blessAlien() {
      if (!sneezeActive || done) return;
      sneezeActive = false;
      sneezeDone = true;
      ctx.sound.combo(8);
      ctx.juice.popWord('😇 THANK YOU, EARTHLING!!', ctx.w * 0.5, ctx.h * 0.40, ctx.palette.mint, 26);
    }

    function press(gIdx) {
      if (done || shuffleT > 0) return;
      if (sneezeActive) {
        if (gIdx === 99) {
          blessAlien();
          return;
        }
        done = true;
        won = false;
        ctx.sound.wrongHorn();
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord('SO RUDE!! ABDUCTED!! 🛸', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 32);
        ctx.complete(false, 0);
        return;
      }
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
          ctx.juice.popWord('SPACE TACOS!! 🌮🛸', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.yellow, 34);
          ctx.complete(true, 145);
        } else if (ctx.difficulty >= 7 && !sneezeDone && idx === 2) {
          // LVL 7+: Alien sneezes mid-interview — tap BLESS YOU before translating!
          sneezeActive = true;
          ctx.sound.boing();
          ctx.juice.popWord('🤧 ACHOO!! SAY BLESS YOU!', ctx.w * 0.5, ctx.h * 0.36, ctx.palette.yellow, 26);
        } else if (p.shuffleKeys) {
          shuffleT = p.twist >= 2 ? 0.22 : 0.26;
          pendingShuffle = true;
          ctx.juice.popWord('🔀 SHUFFLE!', ctx.w * 0.5, ctx.h - 110, ctx.palette.cyan, 24);
        }
      } else {
        done = true;
        won = false;
        ctx.sound.wrongHorn();
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord('BEAMED UP!! 🛸🐄', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 34);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({
        seq,
        idx,
        sneezeActive,
        blessRect: getBlessRect(ctx.w, ctx.h),
        shuffleT,
        rects: getBtnRects(ctx.w, ctx.h),
        done,
        won,
      }),
      onPointerDown(x, y) {
        if (done || shuffleT > 0) return;
        if (sneezeActive) {
          const br = getBlessRect(ctx.w, ctx.h);
          if (x >= br.x && x <= br.x + br.w && y >= br.y && y <= br.y + br.h) {
            blessAlien();
            return;
          }
        }
        for (const r of getBtnRects(ctx.w, ctx.h)) {
          if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
            press(r.gIdx);
            return;
          }
        }
      },
      onKeyDown(code) {
        if (done || shuffleT > 0) return;
        if (sneezeActive && (code === 'Space' || code === 'Enter')) {
          blessAlien();
          return;
        }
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
          won
            ? 'SPACE TACO TREATY!! 🌮'
            : done
            ? 'TRACTOR BEAMED!! 🛸'
            : sneezeActive
            ? '🤧 ALIEN SNEEZED — TAP BLESS YOU!!'
            : shuffleT > 0
            ? '🔀 KEYS SHUFFLING!'
            : `TRANSLATE SYMBOL ${idx + 1} / ${p.len}`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : sneezeActive ? ctx.palette.mint : shuffleT > 0 ? ctx.palette.cyan : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          13.5
        );

        const pupSize = Math.min(118, w * 0.27);
        const alienSize = Math.min(116, w * 0.27);

        // UFO Tractor Beam lifting Alfonso on fail!
        if (done && !won) {
          g.save();
          const beam = g.createLinearGradient(0, 0, 0, h * 0.72);
          beam.addColorStop(0, 'rgba(46, 232, 158, 0.65)');
          beam.addColorStop(1, 'rgba(46, 232, 158, 0.12)');
          g.fillStyle = beam;
          g.beginPath();
          g.moveTo(w * 0.22 - 22, 0);
          g.lineTo(w * 0.22 + 22, 0);
          g.lineTo(w * 0.22 + 78, h * 0.72);
          g.lineTo(w * 0.22 - 78, h * 0.72);
          g.closePath();
          g.fill();
          g.restore();
        }

        const liftY = done && !won ? -28 : 0;
        // Space Talk-Show Interview Desk & Twin Broadcast Mics!
        const deskY = h * 0.63;
        g.save();
        g.fillStyle = '#2B1F4D';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(w * 0.08, deskY, w * 0.84, 34, 12);
        g.fill();
        g.stroke();
        g.fillStyle = ctx.palette.cyan;
        g.fillRect(w * 0.14, deskY + 8, w * 0.72, 5);
        // Animated neon soundwave translating Alfonso <-> Alien!
        if (!done && !sneezeActive) {
          g.strokeStyle = 'rgba(29, 233, 233, 0.78)';
          g.lineWidth = 3.5;
          g.beginPath();
          for (let sx = w * 0.34; sx <= w * 0.66; sx += 6) {
            const frac = (sx - w * 0.34) / (w * 0.32);
            const wy = h * 0.54 + Math.sin(frac * 14 - t * 14) * (10 * Math.sin(frac * Math.PI));
            if (sx === w * 0.34) g.moveTo(sx, wy);
            else g.lineTo(sx, wy);
          }
          g.stroke();
        }
        g.restore();

        ctx.drawPuppet(g, 'alpaca', won ? 'hyped' : done ? 'shocked' : 'panic', w * 0.22, h * 0.54 + liftY, pupSize, {
          sticker: true,
          armWave: t * 8,
          rot: done && !won ? Math.sin(t * 20) * 0.2 : 0,
        });
        if (won) {
          ctx.scenes.drawCelText(g, '🌮', w * 0.5, h * 0.52, 46, ctx.palette.yellow);
        }

        // Alien Guest with bobbing glowing antennae & glass space-helmet collar!
        const ax = w * 0.78;
        const ay = h * 0.54;
        g.save();
        // Twin bobbing antennae with glowing bulbs
        for (const side of [-1, 1]) {
          const tipX = ax + side * 22 + Math.sin(t * 9 + side) * 5;
          const tipY = ay - alienSize * 0.58;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 6;
          g.beginPath(); g.moveTo(ax + side * 12, ay - alienSize * 0.32); g.lineTo(tipX, tipY); g.stroke();
          g.strokeStyle = '#2EE89E';
          g.lineWidth = 2.5;
          g.stroke();
          g.fillStyle = sneezeActive ? '#FF2E88' : '#FFE033';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath(); g.arc(tipX, tipY, 6, 0, Math.PI * 2); g.fill(); g.stroke();
        }
        g.restore();
        ctx.drawProp(g, 'mutantBlob', ax, ay, alienSize, alienSize * 0.93, sneezeActive ? Math.sin(t * 40) * 0.2 : Math.sin(t * 7) * 0.1);
        // Glossy space-helmet neck collar
        g.save();
        g.fillStyle = '#CBD5E1';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(ax, ay + alienSize * 0.34, alienSize * 0.34, 8, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        const sw = Math.min(440, w - 28);
        const sh = 70;
        const sx = w * 0.5 - sw / 2;
        const sy = h * 0.15;
        const tailBaseX = sx + sw * 0.72;
        const tailTipX = Math.min(w - 30, w * 0.76);
        const tailTipY = h * 0.38;

        g.save();
        g.fillStyle = ctx.palette.ink;
        g.beginPath();
        g.roundRect(sx + 5, sy + 5, sw, sh, 16);
        g.fill();
        g.fillStyle = '#12101A';
        g.strokeStyle = sneezeActive ? ctx.palette.mint : ctx.palette.cyan;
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
        g.fillStyle = '#12101A';
        g.fillRect(tailBaseX - 8, sy + sh - 6, 24, 9);

        if (sneezeActive) {
          ctx.scenes.drawCelText(g, '🤧 ACHOOOOO!! 🤧', w * 0.5, sy + sh * 0.5 + 1, 24, ctx.palette.yellow);
        } else {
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
        }
        g.restore();

        // Giant pulsing BLESS YOU!! reflex button when alien sneezes!
        if (sneezeActive && !done) {
          const br = getBlessRect(w, h);
          const pulse = 1 + Math.sin(t * 18) * 0.04;
          g.save();
          g.translate(br.x + br.w / 2, br.y + br.h / 2);
          g.scale(pulse, pulse);
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(-br.w / 2 + 4, -br.h / 2 + 4, br.w, br.h, 16);
          g.fill();
          g.fillStyle = ctx.palette.mint;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.roundRect(-br.w / 2, -br.h / 2, br.w, br.h, 16);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, '🤧 BLESS YOU!!', 0, 1, 22, ctx.palette.ink);
          g.restore();
        }

        for (const r of getBtnRects(w, h)) {
          const sp = btnSprings[r.gIdx].v;
          const cx = r.x + r.w / 2;
          const cy = r.y + r.h / 2;
          const textCol = r.glyph.darkText ? ctx.palette.ink : ctx.palette.cream;
          g.save();
          g.translate(cx, cy);
          g.scale(1 + (sp - 1) * 0.14, 1 - (sp - 1) * 0.12);
          if (shuffleT > 0) g.rotate(Math.sin(t * 50 + r.gIdx) * 0.08);
          if (sneezeActive) g.globalAlpha = 0.55;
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
