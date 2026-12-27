import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 24: BENTO MEMORY! ("COPY ORDER!") — Simon-Says Brain Pattern
 * Mochi flashes a musical sushi order (3 items at LVL 1 -> 6 items at LVL 9-10).
 * Watch closely, then tap the matching illustrated bento tiles in exact order!
 */
const scalingSpec = {
  id: 'sushi-memory',
  control: 'memory',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      seqLen: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      stepDur: DS.lerpLvl(l, 0.54, 0.23),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.2 + p.seqLen * (p.stepDur + 0.18);
  },
};

export const sushiMemory = {
  id: 'sushi-memory',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const items = [
      { id: 'salmon', prop: 'giantSushi', label: 'SALMON', color: '#FF6B3D' },
      { id: 'shrimp', prop: 'shrimp', label: 'SHRIMP', color: '#FFE033' },
      { id: 'rice', prop: 'onigiri', label: 'ONIGIRI', color: '#1DE9E9' },
      { id: 'tea', prop: 'teaCup', label: 'MATCHA', color: '#2EE89E' },
    ];
    const seqLen = pCfg.seqLen;
    const seq = [];
    let s = ctx.seed || 77;
    for (let i = 0; i < seqLen; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      seq.push(s % 4);
    }

    let phase = 'show'; // show | input | done
    let showIdx = 0;
    const stepDur = pCfg.stepDur;
    let showTimer = 0.20;
    let litIdx = -1;
    let inputIdx = 0;
    let done = false;
    let won = false;
    let flashTimers = [0, 0, 0, 0];

    function getTileRects(w, h) {
      const pad = 12;
      const cols = w < 520 ? 2 : 4;
      const rows = Math.ceil(4 / cols);
      const areaY = h * 0.52;
      const areaH = h * 0.42;
      const tw = (w - pad * (cols + 1)) / cols;
      const th = (areaH - pad * (rows + 1)) / rows;
      return items.map((it, i) => ({
        it,
        idx: i,
        x: pad + (i % cols) * (tw + pad),
        y: areaY + pad + Math.floor(i / cols) * (th + pad),
        w: tw,
        h: th,
      }));
    }

    function tapTile(idx) {
      if (phase !== 'input' || done) return;
      flashTimers[idx] = 0.28;
      if (idx === seq[inputIdx]) {
        inputIdx++;
        ctx.sound.combo(inputIdx * 2);
        ctx.juice.punch(0, -6, 0.04, 6);
        ctx.juice.popWord(items[idx].label + '!', ctx.w * 0.5, ctx.h * 0.44, items[idx].color, 26);
        ctx.progress(35 + (inputIdx / seqLen) * 65);
        if (inputIdx >= seqLen) {
          done = true;
          won = true;
          phase = 'done';
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.popWord('5-STAR CHEF!!', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.mint, 38);
          ctx.complete(true, 150);
        }
      } else {
        done = true;
        won = false;
        phase = 'done';
        ctx.sound.bonk();
        ctx.juice.punch(10, 8, 0.08, 14);
        ctx.juice.popWord('WRONG ORDER!!', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 34);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ phase, seq, inputIdx, tiles: getTileRects(ctx.w, ctx.h), done, won }),
      onPointerDown(x, y) {
        if (phase !== 'input' || done) return;
        for (const r of getTileRects(ctx.w, ctx.h)) {
          if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
            tapTile(r.idx);
            return;
          }
        }
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
        if (code in map) tapTile(map[code]);
      },
      update(dt) {
        for (let i = 0; i < 4; i++) {
          if (flashTimers[i] > 0) flashTimers[i] = Math.max(0, flashTimers[i] - dt);
        }
        if (done) return;

        if (phase === 'show') {
          showTimer -= dt;
          if (showTimer <= 0) {
            if (showIdx < seqLen) {
              litIdx = seq[showIdx];
              flashTimers[litIdx] = stepDur * 0.78;
              ctx.sound.combo((litIdx + 1) * 2);
              showIdx++;
              showTimer = stepDur;
              ctx.progress((showIdx / seqLen) * 35);
            } else {
              litIdx = -1;
              phase = 'input';
              ctx.sound.pop(1.4);
              ctx.juice.popWord('YOUR TURN!!', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.yellow, 32);
            }
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawSushiKitchen(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won
            ? 'ORDER UP!!'
            : done
            ? 'WRONG BENTO!!'
            : phase === 'show'
            ? `WATCH MOCHI’S ORDER (${Math.min(showIdx, seqLen)}/${seqLen})`
            : `REPEAT ORDER: ${inputIdx} / ${seqLen}`,
          w * 0.5,
          30,
          phase === 'input' ? ctx.palette.mint : won ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        // Chef Mochi + glowing order bubble at top!
        ctx.drawPuppet(g, 'capybara', won ? 'hyped' : done ? 'shocked' : phase === 'show' ? 'smug' : 'happy', w * 0.2, h * 0.31, Math.min(132, w * 0.28), {
          bob: Math.sin(t * 5) * 3,
        });

        // Order preview rail beside Mochi!
        const railX = w * 0.35;
        const railW = Math.min(w * 0.58, 360);
        const railY = h * 0.22;
        const railH = 82;
        g.save();
        g.fillStyle = 'rgba(22, 16, 38, 0.9)';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(railX, railY, railW, railH, 16);
        g.fill();
        g.stroke();

        const stepW = railW / seqLen;
        for (let i = 0; i < seqLen; i++) {
          const cx = railX + stepW * (i + 0.5);
          const cy = railY + railH / 2;
          const revealed = (phase === 'show' && i < showIdx) || (phase !== 'show' && i < inputIdx);
          const activeShow = phase === 'show' && i === showIdx - 1;
          if (revealed) {
            const it = items[seq[i]];
            if (activeShow) {
              g.fillStyle = it.color;
              g.beginPath();
              g.arc(cx, cy, 28, 0, Math.PI * 2);
              g.fill();
            }
            ctx.drawProp(g, it.prop, cx, cy, 48, 44, 0);
          } else {
            ctx.scenes.drawCelText(g, '?', cx, cy + 2, 26, ctx.palette.yellow);
          }
        }
        g.restore();

        // 4 Big Illustrated Bento Tap Buttons!
        for (const r of getTileRects(w, h)) {
          const lit = flashTimers[r.idx] > 0;
          g.save();
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(r.x + 4, r.y + 4, r.w, r.h, 16);
          g.fill();
          g.fillStyle = lit ? r.it.color : '#2A1D4B';
          g.strokeStyle = lit ? '#FFFFFF' : ctx.palette.ink;
          g.lineWidth = lit ? 5.5 : 4;
          g.beginPath();
          g.roundRect(r.x, r.y, r.w, r.h, 16);
          g.fill();
          g.stroke();

          const iconSz = Math.min(r.w * 0.48, r.h * 0.58, 72);
          ctx.drawProp(g, r.it.prop, r.x + r.w / 2, r.y + r.h * 0.42, iconSz, iconSz * 0.88, lit ? 0.12 : 0);
          ctx.scenes.drawCelText(g, r.it.label, r.x + r.w / 2, r.y + r.h - 16, 13, lit ? ctx.palette.ink : ctx.palette.cream);
          g.restore();
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(inputIdx >= seqLen, 0);
        }
      },
      destroy() {},
    };
  },
};
