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
    let sinceLastTap = 1;
    const flyingItems = []; // { prop, sx, sy, ex, ey, t, dur }
    const tileSprings = [0, 1, 2, 3].map(() => ctx.spring(1, 380, 11));
    const slotSprings = Array.from({ length: seqLen }, () => ctx.spring(1, 380, 11));

    function getTileRects(w, h) {
      const pad = 12;
      const cols = w < 520 ? 2 : 4;
      const rows = Math.ceil(4 / cols);
      const areaY = h * 0.50;
      const areaH = h * 0.45;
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
      tileSprings[idx].impulse(11);
      if (idx === seq[inputIdx]) {
        const fast = inputIdx > 0 && sinceLastTap < 0.42;
        sinceLastTap = 0;
        slotSprings[inputIdx].impulse(12);
        // Launch mini sushi prop flying up from tapped tile into its Order Rail slot!
        const rects = getTileRects(ctx.w, ctx.h);
        const src = rects[idx];
        const railW = Math.min(480, ctx.w - 28);
        const railX = (ctx.w - railW) / 2;
        const stepW = railW / seqLen;
        if (src) {
          flyingItems.push({
            prop: items[idx].prop,
            sx: src.x + src.w * 0.5,
            sy: src.y + src.h * 0.45,
            ex: railX + stepW * (inputIdx + 0.5),
            ey: ctx.h * 0.31 + 46,
            t: 0,
            dur: 0.22,
          });
        }
        inputIdx++;
        ctx.sound.combo(inputIdx * 2 + (fast ? 2 : 0));
        ctx.juice.hitstop(0.025);
        ctx.juice.punch(0, -6, 0.04, 6);
        ctx.juice.burst(src ? src.x + src.w * 0.5 : ctx.w * 0.5, src ? src.y + src.h * 0.4 : ctx.h * 0.65, { count: 10, shape: 'star', colors: [items[idx].color, '#FFFFFF'], speed: 210, size: 10 });
        ctx.juice.popWord(fast ? `SPEED CHEF ×${inputIdx}!! ⚡` : items[idx].label + '!', ctx.w * 0.5, ctx.h * 0.46, fast ? ctx.palette.yellow : items[idx].color, 26);
        ctx.progress(35 + (inputIdx / seqLen) * 65);
        if (inputIdx >= seqLen) {
          done = true;
          won = true;
          phase = 'done';
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.22, { count: 26, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.mint, '#FFFFFF'], speed: 300, size: 13 });
          ctx.juice.popWord('5-STAR CHEF!! ⭐⭐⭐⭐⭐', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.mint, 32);
          ctx.complete(true, 155);
        }
      } else {
        done = true;
        won = false;
        phase = 'done';
        ctx.sound.bonk();
        ctx.sound.sneeze();
        ctx.juice.hitstop(0.06);
        ctx.juice.punch(10, 8, 0.08, 14);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.22, { count: 20, shape: 'bubble', colors: ['#7BF1A8', ctx.palette.magenta, '#FFFFFF'], speed: 260, size: 12 });
        ctx.juice.popWord('WASABI BURN!! 🤢', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 34);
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
        sinceLastTap += dt;
        for (let i = flyingItems.length - 1; i >= 0; i--) {
          flyingItems[i].t += dt;
          if (flyingItems[i].t >= flyingItems[i].dur) flyingItems.splice(i, 1);
        }
        for (let i = 0; i < 4; i++) {
          if (flashTimers[i] > 0) flashTimers[i] = Math.max(0, flashTimers[i] - dt);
          tileSprings[i].step(dt);
        }
        for (let i = 0; i < seqLen; i++) slotSprings[i].step(dt);
        if (done) return;

        if (phase === 'show') {
          showTimer -= dt;
          if (showTimer <= 0) {
            if (showIdx < seqLen) {
              litIdx = seq[showIdx];
              // Crisp re-trigger bounce & brief off-beat flash so duplicates pop distinctly!
              flashTimers[litIdx] = stepDur * 0.68;
              tileSprings[litIdx].impulse(13);
              slotSprings[showIdx].impulse(14);
              ctx.sound.combo((litIdx + 1) * 2);
              showIdx++;
              showTimer = stepDur;
              ctx.progress((showIdx / seqLen) * 35);
            } else {
              litIdx = -1;
              phase = 'input';
              sinceLastTap = 0;
              ctx.sound.pop(1.4);
              ctx.juice.popWord('YOUR TURN!!', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.yellow, 32);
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
          28,
          phase === 'input' ? ctx.palette.mint : won ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        // Chef Mochi perched cleanly above the full-width order rail!
        ctx.drawPuppet(g, 'capybara', won ? 'hyped' : done ? 'shocked' : phase === 'show' ? 'smug' : 'happy', w * 0.5, h * 0.19, Math.min(108, w * 0.25), {
          bob: Math.sin(t * 5) * 3,
          speech: phase === 'show' ? 'WATCH CLOSE!' : won ? 'OISHII!!' : 'YOUR TURN!',
          speechSide: 'right',
        });

        // Full-width Order Preview Rail (prevents 390px pile-up even at 6 items!)
        const railW = Math.min(480, w - 28);
        const railX = (w - railW) / 2;
        const railY = h * 0.31;
        const railH = 82;
        g.save();
        g.fillStyle = 'rgba(22, 16, 38, 0.92)';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(railX, railY, railW, railH, 16);
        g.fill();
        g.stroke();

        const stepW = railW / seqLen;
        const iconSz = Math.min(44, Math.max(24, stepW * 0.7));
        for (let i = 0; i < seqLen; i++) {
          const cx = railX + stepW * (i + 0.5);
          const cy = railY + railH * 0.56;
          const revealed = (phase === 'show' && i < showIdx) || (phase !== 'show' && i < inputIdx);
          const activeShow = phase === 'show' && i === showIdx - 1;
          const nextInput = phase === 'input' && i === inputIdx;
          const ss = slotSprings[i].v;

          // Subtle slot divider
          if (i > 0) {
            g.strokeStyle = 'rgba(255,255,255,0.12)';
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(railX + stepW * i, railY + 10);
            g.lineTo(railX + stepW * i, railY + railH - 10);
            g.stroke();
          }

          g.save();
          g.translate(cx, cy);
          g.scale(1 + (ss - 1) * 0.22, 1 + (ss - 1) * 0.22);
          if (revealed) {
            const it = items[seq[i]];
            if (activeShow) {
              g.fillStyle = it.color;
              g.beginPath();
              g.arc(0, 0, iconSz * 0.62, 0, Math.PI * 2);
              g.fill();
            }
            ctx.drawProp(g, it.prop, 0, 0, iconSz, iconSz * 0.92, 0);
          } else {
            ctx.scenes.drawCelText(g, '?', 0, 2, Math.min(24, Math.max(17, stepW * 0.42)), nextInput ? ctx.palette.mint : ctx.palette.yellow);
          }
          g.restore();

          // Step number badge (1, 2, 3...) at top of each slot!
          const badgeCol = i < inputIdx && phase !== 'show'
            ? ctx.palette.mint
            : activeShow || nextInput
            ? ctx.palette.yellow
            : '#3A2863';
          const badgeTextCol = i < inputIdx && phase !== 'show' || activeShow || nextInput ? ctx.palette.ink : ctx.palette.cream;
          g.fillStyle = badgeCol;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(cx, railY + 13, 10, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, String(i + 1), cx, railY + 13.5, 11, badgeTextCol);
        }
        g.restore();

        // 4 Big Illustrated Bento Tap Buttons with Color-Coded Header Bars & Re-trigger Bounce!
        for (const r of getTileRects(w, h)) {
          const lit = flashTimers[r.idx] > 0;
          const ts = tileSprings[r.idx].v;
          const scale = 1 + (ts - 1) * 0.14;
          const rcx = r.x + r.w / 2;
          const rcy = r.y + r.h / 2;

          g.save();
          g.translate(rcx, rcy);
          g.scale(scale, scale);

          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(-r.w / 2 + 4, -r.h / 2 + 4, r.w, r.h, 16);
          g.fill();

          g.fillStyle = lit ? r.it.color : '#2A1D4B';
          g.strokeStyle = lit ? '#FFFFFF' : ctx.palette.ink;
          g.lineWidth = lit ? 5.5 : 4;
          g.beginPath();
          g.roundRect(-r.w / 2, -r.h / 2, r.w, r.h, 16);
          g.fill();
          g.stroke();

          // Color-coded Bento Header Bar across top of tile!
          const barH = Math.min(20, Math.max(14, r.h * 0.2));
          g.fillStyle = r.it.color;
          g.beginPath();
          g.roundRect(-r.w / 2 + 2, -r.h / 2 + 2, r.w - 4, barH, [13, 13, 2, 2]);
          g.fill();
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(-r.w / 2 + 2, -r.h / 2 + 2 + barH);
          g.lineTo(r.w / 2 - 2, -r.h / 2 + 2 + barH);
          g.stroke();

          const tileIcon = Math.min(r.w * 0.44, (r.h - barH) * 0.62, 68);
          ctx.drawProp(g, r.it.prop, 0, barH * 0.35 - 4, tileIcon, tileIcon * 0.88, lit ? 0.14 : 0);
          ctx.scenes.drawCelText(g, r.it.label, 0, r.h / 2 - 14, 13, lit ? ctx.palette.ink : ctx.palette.cream);
          g.restore();
        }

        // Flying sushi icons arcing smoothly into the Order Preview Rail!
        for (const fi of flyingItems) {
          const u = Math.min(1, fi.t / fi.dur);
          const ease = 1 - (1 - u) * (1 - u);
          const x = fi.sx + (fi.ex - fi.sx) * ease;
          const y = fi.sy + (fi.ey - fi.sy) * ease - Math.sin(u * Math.PI) * 52;
          ctx.drawProp(g, fi.prop, x, y, 42 * (1 - u * 0.2), 38 * (1 - u * 0.2), u * 0.4);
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
