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
const WIRE_ICONS = ['⚡', '★', '●', '▲'];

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
      icon: WIRE_ICONS[i],
      leftSlot: i,
      rightSlot: rightPerm.indexOf(i),
      connected: false,
    }));
    let selectedWire = null;
    let selectedSide = 'left'; // 'left' | 'right'
    let dragPos = null;
    let dragStart = null;
    let dragMoved = false;
    let connectedCount = 0;
    let done = false;
    let won = false;

    function nodePos(side, slot, w, h) {
      const yStart = h * 0.28;
      const ySpan = h * 0.54;
      const ny = p.wireCount === 1 ? h * 0.55 : yStart + (slot / (p.wireCount - 1)) * ySpan;
      return { x: side === 'left' ? w * 0.20 : w * 0.80, y: ny };
    }

    function connectPair(wire, targetSide, targetSlot) {
      if (done || wire.connected) return;
      const expectedSlot = targetSide === 'right' ? wire.rightSlot : wire.leftSlot;
      if (expectedSlot === targetSlot) {
        wire.connected = true;
        connectedCount++;
        selectedWire = null;
        dragPos = null;
        dragStart = null;
        dragMoved = false;
        ctx.sound.zap();
        ctx.sound.combo(connectedCount * 2);
        const tp = nodePos(targetSide, targetSlot, ctx.w, ctx.h);
        ctx.juice.burst(tp.x, tp.y, { count: 16, shape: 'star', colors: [wire.color, '#FFFFFF'], speed: 250, size: 11 });
        ctx.juice.popWord('ZAP!! ⚡', ctx.w * 0.5, tp.y - 16, wire.color, 26);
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
        dragStart = null;
        dragMoved = false;
        ctx.sound.bonk();
        ctx.juice.punch(10, 6, 0.06, 12);
        ctx.juice.popWord('SHORT CIRCUIT!', ctx.w * 0.5, ctx.h * 0.5, ctx.palette.magenta, 28);
      }
    }

    function findPlugAt(x, y, sideFilter = null, radius = 50) {
      let best = null;
      let bestD = radius;
      for (const wire of wires) {
        if (wire.connected) continue;
        for (const side of ['left', 'right']) {
          if (sideFilter && side !== sideFilter) continue;
          const slot = side === 'left' ? wire.leftSlot : wire.rightSlot;
          const pos = nodePos(side, slot, ctx.w, ctx.h);
          const d = Math.hypot(x - pos.x, y - pos.y);
          if (d < bestD) {
            bestD = d;
            best = { wire, side, slot, pos };
          }
        }
      }
      return best;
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
        // Tap-to-pair fallback: if a plug is already selected and user taps opposite side!
        if (selectedWire && !selectedWire.connected) {
          const oppSide = selectedSide === 'left' ? 'right' : 'left';
          const oppHit = findPlugAt(x, y, oppSide, 50);
          if (oppHit) {
            connectPair(selectedWire, oppSide, oppHit.slot);
            return;
          }
        }
        // Otherwise pick up ANY unconnected plug on either left OR right side (bidirectional!)
        const hit = findPlugAt(x, y, null, 52);
        if (hit) {
          selectedWire = hit.wire;
          selectedSide = hit.side;
          dragPos = { x, y };
          dragStart = { x, y };
          dragMoved = false;
          ctx.sound.pop(1.2);
        }
      },
      onPointerMove(x, y, _dx, _dy, down) {
        if (!down || !selectedWire || done) return;
        dragPos = { x, y };
        if (dragStart && Math.hypot(x - dragStart.x, y - dragStart.y) > 14) {
          dragMoved = true;
        }
        // CRITICAL: While dragging, ONLY auto-snap on the MATCHING opposite plug!
        // Never accidentally short-circuit on intermediate plugs on narrow 390px screens!
        const targetSide = selectedSide === 'left' ? 'right' : 'left';
        const targetSlot = targetSide === 'right' ? selectedWire.rightSlot : selectedWire.leftSlot;
        const tp = nodePos(targetSide, targetSlot, ctx.w, ctx.h);
        if (Math.hypot(x - tp.x, y - tp.y) < 48) {
          connectPair(selectedWire, targetSide, targetSlot);
        }
      },
      onPointerUp(x, y) {
        if (!selectedWire || done) {
          dragPos = null;
          return;
        }
        if (dragMoved) {
          // Check if released on matching plug, otherwise cleanly release without punishing
          const targetSide = selectedSide === 'left' ? 'right' : 'left';
          const targetSlot = targetSide === 'right' ? selectedWire.rightSlot : selectedWire.leftSlot;
          const tp = nodePos(targetSide, targetSlot, ctx.w, ctx.h);
          if (Math.hypot(x - tp.x, y - tp.y) < 52) {
            connectPair(selectedWire, targetSide, targetSlot);
          } else {
            selectedWire = null;
          }
        }
        dragPos = null;
        dragStart = null;
        dragMoved = false;
      },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          const next = wires.find((w) => !w.connected);
          if (next) connectPair(next, 'right', next.rightSlot);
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

        // Cel-shaded Ratings-Booster Ray Terminal Rails framing left & right plugs!
        const railTop = h * 0.19;
        const railH = h * 0.72;
        const railW = Math.min(68, w * 0.16);
        for (const [side, rx] of [['left', w * 0.20 - railW / 2], ['right', w * 0.80 - railW / 2]]) {
          g.save();
          // Hard ink offset shadow
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(rx + 4, railTop + 5, railW, railH, 16);
          g.fill();
          // Metallic terminal housing
          const railGrad = g.createLinearGradient(rx, railTop, rx + railW, railTop);
          railGrad.addColorStop(0, '#334155');
          railGrad.addColorStop(0.45, '#475569');
          railGrad.addColorStop(1, '#1E293B');
          g.fillStyle = railGrad;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.roundRect(rx, railTop, railW, railH, 16);
          g.fill();
          g.stroke();
          // Hazard stripe cap on top & bottom
          g.fillStyle = ctx.palette.yellow;
          g.fillRect(rx + 8, railTop + 6, railW - 16, 8);
          g.fillRect(rx + 8, railTop + railH - 14, railW - 16, 8);
          // Corner rivets
          g.fillStyle = '#94A3B8';
          for (const ry of [railTop + 20, railTop + railH - 22]) {
            g.beginPath();
            g.arc(rx + 12, ry, 3.5, 0, Math.PI * 2);
            g.arc(rx + railW - 12, ry, 3.5, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
        }

        // Dr. Squeaks with crisp sticker outline!
        ctx.drawPuppet(g, 'mouse', won ? 'hyped' : 'panic', w * 0.5, h * 0.54, Math.min(114, w * 0.28), {
          armWave: t * 18,
          sticker: true,
        });

        // Connected cables + crackling electric spark arcs!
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

            // Crackling white-hot lightning zigzag dancing along live cable!
            g.strokeStyle = '#FFFFFF';
            g.lineWidth = 2.5;
            g.beginPath();
            const segs = 7;
            for (let k = 0; k <= segs; k++) {
              const u = k / segs;
              const bx = lp.x + (rp.x - lp.x) * u;
              const by = lp.y + (rp.y - lp.y) * u + Math.sin(u * Math.PI) * Math.sin(t * 18 + wire.id) * 6;
              const jx = k === 0 || k === segs ? 0 : Math.sin(t * 55 + k * 4.1 + wire.id) * 5;
              const jy = k === 0 || k === segs ? 0 : Math.cos(t * 62 + k * 3.7 + wire.id) * 8;
              if (k === 0) g.moveTo(bx + jx, by + jy);
              else g.lineTo(bx + jx, by + jy);
            }
            g.stroke();
            g.restore();
          }
        }

        // Active dragged cable (bidirectional from either left or right!)
        if (selectedWire && dragPos) {
          const originSlot = selectedSide === 'left' ? selectedWire.leftSlot : selectedWire.rightSlot;
          const op = nodePos(selectedSide, originSlot, w, h);
          g.save();
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 13;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(op.x, op.y);
          g.lineTo(dragPos.x, dragPos.y);
          g.stroke();
          g.strokeStyle = selectedWire.color;
          g.lineWidth = 8;
          g.stroke();
          // Live tip electric sparks
          g.strokeStyle = '#FFFFFF';
          g.lineWidth = 2.5;
          for (let s = 0; s < 4; s++) {
            const a = t * 18 + s * (Math.PI / 2);
            g.beginPath();
            g.moveTo(dragPos.x, dragPos.y);
            g.lineTo(dragPos.x + Math.cos(a) * 14, dragPos.y + Math.sin(a) * 14);
            g.stroke();
          }
          g.restore();
        }

        // Left & right color plug nodes with colorblind symbols (⚡ ★ ● ▲)!
        for (const wire of wires) {
          const lp = nodePos('left', wire.leftSlot, w, h);
          const rp = nodePos('right', wire.rightSlot, w, h);
          const jit = p.sparkJitter && !wire.connected ? Math.sin(t * 28 + wire.id) * 4 : 0;
          const leftSel = selectedWire === wire && selectedSide === 'left';
          const rightSel = selectedWire === wire && selectedSide === 'right';
          for (const [px, py, sel] of [[lp.x, lp.y + jit, leftSel], [rp.x, rp.y - jit, rightSel]]) {
            g.save();
            // Outer socket bezel
            g.fillStyle = '#0F172A';
            g.beginPath();
            g.arc(px, py, 28, 0, Math.PI * 2);
            g.fill();
            // Colored plug cap
            g.fillStyle = wire.color;
            g.strokeStyle = sel ? '#FFFFFF' : ctx.palette.ink;
            g.lineWidth = sel ? 5.5 : 4;
            g.beginPath();
            g.arc(px, py, sel ? 26 : 23, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, wire.icon, px, py + 1, 18, ctx.palette.ink);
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
