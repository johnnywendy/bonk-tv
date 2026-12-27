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
    let sparkY = ctx.h * 0.52;
    let sparkDir = 1;
    let shockT = 0;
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
          ctx.juice.popWord('RATINGS 9999%!! 📡', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.mint, 34);
          ctx.complete(true, 150);
        }
      } else {
        selectedWire = null;
        dragPos = null;
        dragStart = null;
        dragMoved = false;
        shockT = 0.48;
        ctx.sound.bonk();
        ctx.juice.punch(10, 6, 0.06, 12);
        ctx.juice.popWord('MY WHISKERS!! ⚡', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 28);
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
        sparkY,
        shockT,
        connectedCount,
        wireCount: p.wireCount,
        done,
        won,
      }),
      onPointerDown(x, y) {
        if (done) return;
        if (selectedWire && !selectedWire.connected) {
          const oppSide = selectedSide === 'left' ? 'right' : 'left';
          const oppHit = findPlugAt(x, y, oppSide, 50);
          if (oppHit) {
            connectPair(selectedWire, oppSide, oppHit.slot);
            return;
          }
        }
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
        // Patrolling Red Overload Spark along center rail snaps a dragged live wire if you touch it!
        if (ctx.difficulty >= 3 && Math.hypot(x - ctx.w * 0.5, y - sparkY) < 34) {
          selectedWire = null;
          dragPos = null;
          dragStart = null;
          dragMoved = false;
          shockT = 0.42;
          ctx.sound.bonk();
          ctx.juice.punch(10, 0, 0.05, 10);
          ctx.juice.popWord('OVERLOAD SPARK!! ⚡', ctx.w * 0.5, sparkY - 24, ctx.palette.magenta, 24);
          return;
        }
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
      update(dt, _t, w, h) {
        if (shockT > 0) shockT = Math.max(0, shockT - dt);
        if (done) return;
        const hh = h || ctx.h || 480;
        const sparkSpd = DS.lerpLvl(ctx.difficulty, 110, 260);
        sparkY += sparkDir * sparkSpd * dt;
        if (sparkY < hh * 0.24) { sparkY = hh * 0.24; sparkDir = 1; }
        if (sparkY > hh * 0.80) { sparkY = hh * 0.80; sparkDir = -1; }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawChaosLab(g, w, h, t);

        // Victory RATINGS 9999% Skyward Laser Beam!!
        if (won) {
          g.save();
          const beamW = 54 + Math.sin(t * 28) * 14;
          const grad = g.createLinearGradient(w * 0.5 - beamW, 0, w * 0.5 + beamW, 0);
          grad.addColorStop(0, 'rgba(29,233,233,0)');
          grad.addColorStop(0.5, 'rgba(255,224,51,0.85)');
          grad.addColorStop(1, 'rgba(29,233,233,0)');
          g.fillStyle = grad;
          g.fillRect(w * 0.5 - beamW, 0, beamW * 2, h);
          g.restore();
        }

        ctx.scenes.drawComicPill(
          g,
          won ? 'RATINGS 9999%!! 📡' : shockT > 0 ? '⚡ SHORT CIRCUIT!!' : `WIRE IT UP (${connectedCount}/${p.wireCount})`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : shockT > 0 ? ctx.palette.magenta : ctx.palette.yellow,
          shockT > 0 ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const railTop = h * 0.19;
        const railH = h * 0.72;
        const railW = Math.min(68, w * 0.16);
        for (const [, rx] of [['left', w * 0.20 - railW / 2], ['right', w * 0.80 - railW / 2]]) {
          g.save();
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(rx + 4, railTop + 5, railW, railH, 16);
          g.fill();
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
          g.fillStyle = ctx.palette.yellow;
          g.fillRect(rx + 8, railTop + 6, railW - 16, 8);
          g.fillRect(rx + 8, railTop + railH - 14, railW - 16, 8);
          g.fillStyle = '#94A3B8';
          for (const ry of [railTop + 20, railTop + railH - 22]) {
            g.beginPath();
            g.arc(rx + 12, ry, 3.5, 0, Math.PI * 2);
            g.arc(rx + railW - 12, ry, 3.5, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
        }

        // Dr. Squeaks cleanly perched in top control booth (out of the patrolling spark's lane!)
        const sqJitter = shockT > 0 ? Math.sin(t * 75) * 9 : 0;
        ctx.drawPuppet(g, 'mouse', won ? 'hyped' : shockT > 0 ? 'shocked' : 'panic', w * 0.5 + sqJitter, h * 0.16, Math.min(82, w * 0.20), {
          armWave: t * (shockT > 0 ? 40 : 14),
          sticker: true,
        });

        // Patrolling Center Overload Plasma Saw Hazard (LVL 3+) — spiky black/crimson silhouette with '✕' (never collides with '⚡' wire!)
        if (!won && ctx.difficulty >= 3) {
          g.save();
          g.strokeStyle = 'rgba(239, 68, 68, 0.35)';
          g.lineWidth = 4;
          g.setLineDash([6, 6]);
          g.beginPath();
          g.moveTo(w * 0.5, h * 0.26);
          g.lineTo(w * 0.5, h * 0.80);
          g.stroke();
          g.setLineDash([]);
          g.translate(w * 0.5, sparkY);
          g.rotate(t * 6);
          g.fillStyle = '#18181B';
          g.strokeStyle = '#EF4444';
          g.lineWidth = 3.5;
          g.beginPath();
          const teeth = 10;
          for (let i = 0; i < teeth * 2; i++) {
            const ang = (i * Math.PI) / teeth;
            const r = i % 2 === 0 ? 27 : 17;
            if (i === 0) g.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
            else g.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
          }
          g.closePath();
          g.fill();
          g.stroke();
          g.restore();
          ctx.scenes.drawCelText(g, '✕', w * 0.5, sparkY + 1, 18, '#FF2E88');
        }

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
          // Insulated plug head following pointer!
          g.fillStyle = selectedWire.color;
          g.strokeStyle = '#FFFFFF';
          g.lineWidth = 3;
          g.beginPath();
          g.arc(dragPos.x, dragPos.y, 12, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }

        for (const wire of wires) {
          const lp = nodePos('left', wire.leftSlot, w, h);
          const rp = nodePos('right', wire.rightSlot, w, h);
          const jit = p.sparkJitter && !wire.connected ? Math.sin(t * 28 + wire.id) * 4 : 0;
          const leftSel = selectedWire === wire && selectedSide === 'left';
          const rightSel = selectedWire === wire && selectedSide === 'right';
          for (const [px, py, sel, isLeft] of [[lp.x, lp.y + jit, leftSel, true], [rp.x, rp.y - jit, rightSel, false]]) {
            g.save();
            // 2-prong brass plug pins sticking inward on left, recessed socket bezel on right
            if (isLeft && !wire.connected) {
              g.fillStyle = '#FFE033';
              g.strokeStyle = ctx.palette.ink;
              g.lineWidth = 2;
              g.fillRect(px + 20, py - 8, 12, 5);
              g.strokeRect(px + 20, py - 8, 12, 5);
              g.fillRect(px + 20, py + 3, 12, 5);
              g.strokeRect(px + 20, py + 3, 12, 5);
            }
            g.fillStyle = '#0F172A';
            g.beginPath();
            g.arc(px, py, 28, 0, Math.PI * 2);
            g.fill();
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
