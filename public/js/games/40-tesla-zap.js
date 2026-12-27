import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 40: WIRE THE GADGET! ("CONNECT WIRES!")
 * Drag (or tap-pair) matching colored lightning plugs on Dr. Squeaks'
 * twitching Ratings-Booster Ray before the studio power blows!
 */
const scalingSpec = {
  id: 'tesla-zap',
  control: 'wire-connect',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      wireCount: DS.stepLvl(l, [2, 2, 3, 3, 3, 4, 4, 4, 4, 4]),
      sparkJitter: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).wireCount * 0.35;
  },
};

const WIRE_COLS = ['#FF2E88', '#1DE9E9', '#FFE033', '#2EE89E'];

export const teslaZap = {
  id: 'tesla-zap',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const rightPerm = Array.from({ length: p.wireCount }, (_, i) => i);
    for (let i = rightPerm.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [rightPerm[i], rightPerm[j]] = [rightPerm[j], rightPerm[i]];
    }
    const wires = Array.from({ length: p.wireCount }, (_, i) => ({
      id: i,
      color: WIRE_COLS[i],
      leftSlot: i,
      rightSlot: rightPerm.indexOf(i),
      connected: false,
    }));
    let selectedWire = null;
    let dragPos = null;
    let connectedCount = 0;
    let done = false;
    let won = false;

    function nodePos(side, slot, w, h) {
      const yStart = h * 0.28;
      const ySpan = h * 0.54;
      const ny = p.wireCount === 1 ? h * 0.55 : yStart + (slot / (p.wireCount - 1)) * ySpan;
      return { x: side === 'left' ? w * 0.22 : w * 0.78, y: ny };
    }

    function connectPair(wire, rightSlot) {
      if (done || wire.connected) return;
      if (wire.rightSlot === rightSlot) {
        wire.connected = true;
        connectedCount++;
        selectedWire = null;
        dragPos = null;
        ctx.sound.zap();
        ctx.sound.combo(connectedCount * 2);
        const rp = nodePos('right', rightSlot, ctx.w, ctx.h);
        ctx.juice.burst(rp.x, rp.y, { count: 14, shape: 'star', colors: [wire.color, '#FFFFFF'], speed: 240, size: 11 });
        ctx.juice.popWord('ZAP!! ⚡', ctx.w * 0.5, rp.y - 16, wire.color, 26);
        ctx.progress((connectedCount / p.wireCount) * 100);
        if (connectedCount >= p.wireCount) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.cyan);
          ctx.juice.popWord('RAY CHARGED!!', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.mint, 36);
          ctx.complete(true, 150);
        }
      } else {
        selectedWire = null;
        dragPos = null;
        ctx.sound.bonk();
        ctx.juice.punch(10, 6, 0.06, 12);
        ctx.juice.popWord('SHORT CIRCUIT!', ctx.w * 0.5, ctx.h * 0.5, ctx.palette.magenta, 28);
      }
    }

    return {
      _debugState: () => ({
        wires: wires.map((w) => ({
          ...w,
          leftPos: nodePos('left', w.leftSlot, ctx.w, ctx.h),
          rightPos: nodePos('right', w.rightSlot, ctx.w, ctx.h),
        })),
        connectedCount,
        wireCount: p.wireCount,
        done,
        won,
      }),
      onPointerDown(x, y) {
        if (done) return;
        for (const wire of wires) {
          if (wire.connected) continue;
          const lp = nodePos('left', wire.leftSlot, ctx.w, ctx.h);
          if (Math.hypot(x - lp.x, y - lp.y) < 52) {
            selectedWire = wire;
            dragPos = { x, y };
            ctx.sound.pop(1.2);
            return;
          }
        }
        if (selectedWire) {
          for (let s = 0; s < p.wireCount; s++) {
            const rp = nodePos('right', s, ctx.w, ctx.h);
            if (Math.hypot(x - rp.x, y - rp.y) < 52) {
              connectPair(selectedWire, s);
              return;
            }
          }
        }
      },
      onPointerMove(x, y, _dx, _dy, down) {
        if (!down || !selectedWire || done) return;
        dragPos = { x, y };
        for (let s = 0; s < p.wireCount; s++) {
          const rp = nodePos('right', s, ctx.w, ctx.h);
          if (Math.hypot(x - rp.x, y - rp.y) < 44) {
            connectPair(selectedWire, s);
            return;
          }
        }
      },
      onPointerUp() { dragPos = null; },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          const next = wires.find((w) => !w.connected);
          if (next) connectPair(next, next.rightSlot);
        }
      },
      update() {},
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawChaosLab(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? '1.21 GIGAWATTS!!' : `CONNECT MATCHING WIRES (${connectedCount}/${p.wireCount})`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        ctx.drawPuppet(g, 'mouse', won ? 'hyped' : 'panic', w * 0.5, h * 0.54, 114, { armWave: t * 18 });

        // Connected cables
        for (const wire of wires) {
          const lp = nodePos('left', wire.leftSlot, w, h);
          const rp = nodePos('right', wire.rightSlot, w, h);
          if (wire.connected) {
            g.save();
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 14;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(lp.x, lp.y);
            g.quadraticCurveTo(w * 0.5, (lp.y + rp.y) / 2 + Math.sin(t * 18 + wire.id) * 6, rp.x, rp.y);
            g.stroke();
            g.strokeStyle = wire.color;
            g.lineWidth = 8;
            g.stroke();
            g.restore();
          }
        }

        // Active dragged cable
        if (selectedWire && dragPos) {
          const lp = nodePos('left', selectedWire.leftSlot, w, h);
          g.save();
          g.strokeStyle = selectedWire.color;
          g.lineWidth = 8;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(lp.x, lp.y);
          g.lineTo(dragPos.x, dragPos.y);
          g.stroke();
          g.restore();
        }

        // Left & right color plug nodes!
        for (const wire of wires) {
          const lp = nodePos('left', wire.leftSlot, w, h);
          const rp = nodePos('right', wire.rightSlot, w, h);
          const jit = p.sparkJitter && !wire.connected ? Math.sin(t * 28 + wire.id) * 4 : 0;
          for (const [px, py, sel] of [[lp.x, lp.y + jit, selectedWire === wire], [rp.x, rp.y - jit, false]]) {
            g.save();
            g.fillStyle = wire.color;
            g.strokeStyle = sel ? '#FFFFFF' : ctx.palette.ink;
            g.lineWidth = sel ? 6 : 4.5;
            g.beginPath();
            g.arc(px, py, 24, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, '⚡', px, py + 1, 18, ctx.palette.ink);
            g.restore();
          }
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(connectedCount >= p.wireCount, 0);
        }
      },
      destroy() {},
    };
  },
};
