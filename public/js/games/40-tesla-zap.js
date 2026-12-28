import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 40: WIRE THE GADGET! ("CONNECT WIRES!")
 * Perspective: Diegetic Hardware Frame — Open Hinged Steel High-Voltage Fuse-Box Cabinet with
 * riveted bevels, ceramic terminal blocks, catenary braided cables & recessed copper bus-bar!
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
    let selectedSide = 'left';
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
      const yStart = h * 0.30;
      const ySpan = h * 0.54;
      const ny = p.wireCount === 1 ? h * 0.56 : yStart + (slot / (p.wireCount - 1)) * ySpan;
      return { x: side === 'left' ? w * 0.21 : w * 0.79, y: ny };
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
        if (sparkY < hh * 0.26) { sparkY = hh * 0.26; sparkDir = 1; }
        if (sparkY > hh * 0.82) { sparkY = hh * 0.82; sparkDir = -1; }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;
        const cabPad = 12;

        // 1. FULL-BLEED INDUSTRIAL STEEL HIGH-VOLTAGE FUSE-BOX CABINET!
        g.save();
        // Outer brushed steel cabinet bevel chassis
        const steelGrad = g.createLinearGradient(0, 0, w, h);
        steelGrad.addColorStop(0, '#475569');
        steelGrad.addColorStop(0.5, '#334155');
        steelGrad.addColorStop(1, '#1E293B');
        g.fillStyle = steelGrad;
        g.fillRect(0, 0, w, h);

        // Recessed dark-graphite fuse-box interior chamber!
        const inX = cabPad;
        const inY = cabPad;
        const inW = w - cabPad * 2;
        const inH = h - cabPad * 2;
        g.fillStyle = '#0F1522';
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(inX, inY, inW, inH, 14);
        g.fill();
        g.stroke();

        // Subtle recessed inner cabinet shadow lip
        g.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(inX + 4, inY + 4, inW - 8, inH - 8, 10);
        g.stroke();

        // Heavy steel cabinet door hinges on left & latch clasp on right!
        g.fillStyle = '#64748B';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        for (const hy of [h * 0.24, h * 0.74]) {
          g.fillRect(0, hy - 18, 14, 36);
          g.strokeRect(-1, hy - 18, 15, 36);
        }
        g.fillRect(w - 14, h * 0.48, 15, 44);
        g.strokeRect(w - 14, h * 0.48, 15, 44);

        // Industrial perforated steel vent louvers & PCB copper trace lines on cabinet backplate!
        g.strokeStyle = 'rgba(56, 189, 248, 0.12)';
        g.lineWidth = 2;
        for (let ty = inY + 110; ty < inY + inH - 28; ty += 36) {
          g.beginPath();
          g.moveTo(inX + 24, ty);
          g.lineTo(w * 0.42, ty);
          g.lineTo(w * 0.46, ty + 14);
          g.moveTo(inX + inW - 24, ty);
          g.lineTo(w * 0.58, ty);
          g.lineTo(w * 0.54, ty + 14);
          g.stroke();
        }

        // Central recessed high-voltage copper bus-bar trench with yellow/black warning trim!
        const busW = 34;
        const busX = w * 0.5 - busW * 0.5;
        const busTop = h * 0.24;
        const busH = h * 0.66;
        g.fillStyle = '#18131A';
        g.strokeStyle = '#FACC15';
        g.lineWidth = 2.5;
        g.beginPath();
        g.roundRect(busX, busTop, busW, busH, 8);
        g.fill();
        g.stroke();
        // Vertical brushed copper bus-bar rod inside trench + brass 10kV plate!
        g.fillStyle = '#B45309';
        g.fillRect(w * 0.5 - 5, busTop + 8, 10, busH - 16);
        g.fillStyle = '#F59E0B';
        g.fillRect(w * 0.5 - 2, busTop + 8, 3, busH - 16);
        g.fillStyle = '#1E1B2E';
        g.strokeStyle = '#FACC15';
        g.lineWidth = 2;
        g.beginPath();
        g.roundRect(w * 0.5 - 24, busTop + busH - 22, 48, 18, 4);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(g, '10kV', w * 0.5, busTop + busH - 12.5, 9.5, '#FDE047', 'center');
        g.restore();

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

        // 2. TOP CABINET HEADER: INSPECTION WINDOW (DR. SQUEAKS!) + ANALOG VOLTAGE METER & WIRE LEDS!
        const headH = h * 0.175;
        g.save();
        // Top header steel control plate
        g.fillStyle = '#1E293B';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(inX + 8, inY + 8, inW - 16, headH, 10);
        g.fill();
        g.stroke();

        // Left inspection porthole window where Dr. Squeaks peers into the live fuse box!
        const winX = inX + 20;
        const winY = inY + 14;
        const winW = Math.min(92, w * 0.25);
        const winH = headH - 12;
        g.save();
        g.beginPath();
        g.roundRect(winX, winY, winW, winH, 8);
        g.fillStyle = '#0B1320';
        g.fill();
        g.clip();
        const sqJitter = shockT > 0 ? Math.sin(t * 75) * 8 : 0;
        ctx.drawPuppet(g, 'mouse', won ? 'hyped' : shockT > 0 ? 'shocked' : 'panic', winX + winW * 0.5 + sqJitter, winY + winH * 0.66, winH * 1.15, {
          armWave: t * (shockT > 0 ? 40 : 14),
          sticker: false,
        });
        // Glass glare across porthole
        g.fillStyle = 'rgba(255, 255, 255, 0.14)';
        g.beginPath();
        g.moveTo(winX, winY);
        g.lineTo(winX + winW * 0.6, winY);
        g.lineTo(winX, winY + winH * 0.55);
        g.closePath();
        g.fill();
        g.restore();
        g.strokeStyle = shockT > 0 ? ctx.palette.magenta : '#64748B';
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(winX, winY, winW, winH, 8);
        g.stroke();

        // Right half of top console: Backlit Analog Voltage VU Meter + Connected Wire Indicator LEDs!
        const meterX = winX + winW + 12;
        const meterW = inX + inW - 20 - meterX;
        const vuH = Math.min(44, headH * 0.54);
        CINE.drawAnalogVUMeter(g, meterX, winY, meterW, vuH, connectedCount / Math.max(1, p.wireCount), { locked: won });

        // Diegetic LED circuit-closed indicator row right below VU meter!
        const ledY = winY + vuH + (winH - vuH) * 0.55;
        const ledGap = Math.min(26, (meterW - 24) / Math.max(1, p.wireCount));
        const ledStart = meterX + meterW * 0.5 - ((p.wireCount - 1) * ledGap) * 0.5;
        for (let i = 0; i < p.wireCount; i++) {
          const wObj = wires[i];
          g.fillStyle = wObj.connected ? wObj.color : '#0F172A';
          g.strokeStyle = wObj.connected ? '#FFFFFF' : '#64748B';
          g.lineWidth = 2;
          g.beginPath();
          g.arc(ledStart + i * ledGap, ledY, 6.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();

        // 3. LEFT & RIGHT CERAMIC INSULATOR TERMINAL BLOCK RAILS!
        const railTop = h * 0.23;
        const railH = h * 0.70;
        const railW = Math.min(72, w * 0.18);
        for (const rx of [w * 0.21 - railW * 0.5, w * 0.79 - railW * 0.5]) {
          g.save();
          g.fillStyle = 'rgba(0, 0, 0, 0.55)';
          g.beginPath();
          g.roundRect(rx + 4, railTop + 5, railW, railH, 14);
          g.fill();
          const railGrad = g.createLinearGradient(rx, railTop, rx + railW, railTop);
          railGrad.addColorStop(0, '#334155');
          railGrad.addColorStop(0.45, '#475569');
          railGrad.addColorStop(1, '#1E293B');
          g.fillStyle = railGrad;
          g.strokeStyle = INK;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(rx, railTop, railW, railH, 14);
          g.fill();
          g.stroke();
          // High-voltage yellow/black hazard plates at top & bottom of terminal rail
          g.fillStyle = '#FACC15';
          g.fillRect(rx + 8, railTop + 6, railW - 16, 8);
          g.fillRect(rx + 8, railTop + railH - 14, railW - 16, 8);
          g.fillStyle = '#CBD5E1';
          for (const ry of [railTop + 20, railTop + railH - 22]) {
            g.beginPath();
            g.arc(rx + 11, ry, 3.5, 0, Math.PI * 2);
            g.arc(rx + railW - 11, ry, 3.5, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
        }

        // 4. PATROLLING CENTER OVERLOAD PLASMA SAW HAZARD ON COPPER BUS-BAR (LVL 3+)!
        if (!won && ctx.difficulty >= 3) {
          g.save();
          // Crimson electric glow along copper bus-bar
          g.fillStyle = 'rgba(239, 68, 68, 0.30)';
          g.beginPath();
          g.arc(w * 0.5, sparkY, 34 + Math.sin(t * 24) * 4, 0, Math.PI * 2);
          g.fill();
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
          ctx.scenes.drawCelText(g, '✕', w * 0.5, sparkY + 1, 18, '#FF2E88', 'center');
        }

        // 5. CONNECTED HEAVY CATENARY CABLES WITH CRACKLING ELECTRIC ARCS!
        for (const wire of wires) {
          const lp = nodePos('left', wire.leftSlot, w, h);
          const rp = nodePos('right', wire.rightSlot, w, h);
          if (wire.connected) {
            const sag = 18 + Math.sin(t * 18 + wire.id) * 5;
            g.save();
            // Cast cable shadow onto dark backplate
            g.strokeStyle = 'rgba(0, 0, 0, 0.45)';
            g.lineWidth = 15;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(lp.x, lp.y + 8);
            g.quadraticCurveTo(w * 0.5, (lp.y + rp.y) * 0.5 + sag + 10, rp.x, rp.y + 8);
            g.stroke();

            g.strokeStyle = INK;
            g.lineWidth = 15;
            g.beginPath();
            g.moveTo(lp.x, lp.y);
            g.quadraticCurveTo(w * 0.5, (lp.y + rp.y) * 0.5 + sag, rp.x, rp.y);
            g.stroke();
            g.strokeStyle = wire.color;
            g.lineWidth = 8.5;
            g.stroke();

            // Crackling live white current filament
            g.strokeStyle = '#FFFFFF';
            g.lineWidth = 2.5;
            g.beginPath();
            const segs = 7;
            for (let k = 0; k <= segs; k++) {
              const u = k / segs;
              const bx = lp.x + (rp.x - lp.x) * u;
              const by = lp.y + (rp.y - lp.y) * u + Math.sin(u * Math.PI) * sag;
              const jx = k === 0 || k === segs ? 0 : Math.sin(t * 55 + k * 4.1 + wire.id) * 5;
              const jy = k === 0 || k === segs ? 0 : Math.cos(t * 62 + k * 3.7 + wire.id) * 8;
              if (k === 0) g.moveTo(bx + jx, by + jy);
              else g.lineTo(bx + jx, by + jy);
            }
            g.stroke();
            g.restore();
          }
        }

        // Active dragged cable
        if (selectedWire && dragPos) {
          const originSlot = selectedSide === 'left' ? selectedWire.leftSlot : selectedWire.rightSlot;
          const op = nodePos(selectedSide, originSlot, w, h);
          g.save();
          g.strokeStyle = INK;
          g.lineWidth = 14;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(op.x, op.y);
          g.quadraticCurveTo((op.x + dragPos.x) * 0.5, Math.max(op.y, dragPos.y) + 22, dragPos.x, dragPos.y);
          g.stroke();
          g.strokeStyle = selectedWire.color;
          g.lineWidth = 8.5;
          g.stroke();
          g.fillStyle = selectedWire.color;
          g.strokeStyle = '#FFFFFF';
          g.lineWidth = 3;
          g.beginPath();
          g.arc(dragPos.x, dragPos.y, 12, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }

        // 6. CERAMIC INSULATOR PLUGS & SOCKETS WITH BRASS PRONGS!
        for (const wire of wires) {
          const lp = nodePos('left', wire.leftSlot, w, h);
          const rp = nodePos('right', wire.rightSlot, w, h);
          const jit = p.sparkJitter && !wire.connected ? Math.sin(t * 28 + wire.id) * 4 : 0;
          const leftSel = selectedWire === wire && selectedSide === 'left';
          const rightSel = selectedWire === wire && selectedSide === 'right';
          for (const [px, py, sel, isLeft] of [[lp.x, lp.y + jit, leftSel, true], [rp.x, rp.y - jit, rightSel, false]]) {
            g.save();
            if (isLeft && !wire.connected) {
              g.fillStyle = '#FFE033';
              g.strokeStyle = INK;
              g.lineWidth = 2.2;
              g.fillRect(px + 20, py - 8, 13, 5);
              g.strokeRect(px + 20, py - 8, 13, 5);
              g.fillRect(px + 20, py + 3, 13, 5);
              g.strokeRect(px + 20, py + 3, 13, 5);
              // Tiny crackling live spark arcing between the two open brass prongs!
              if (Math.sin(t * 24 + wire.id * 3.1) > 0.15) {
                g.strokeStyle = '#FFFFFF';
                g.lineWidth = 2;
                g.beginPath();
                g.moveTo(px + 33, py - 5);
                g.lineTo(px + 38 + Math.sin(t * 60) * 2, py);
                g.lineTo(px + 33, py + 5);
                g.stroke();
              }
            }
            // Recessed ceramic socket collar
            g.fillStyle = '#090D16';
            g.strokeStyle = '#64748B';
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(px, py, 28, 0, Math.PI * 2);
            g.fill();
            g.stroke();

            g.fillStyle = wire.color;
            g.strokeStyle = sel ? '#FFFFFF' : INK;
            g.lineWidth = sel ? 5.5 : 4;
            g.beginPath();
            g.arc(px, py, sel ? 26 : 23, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, wire.icon, px, py + 1, 18, INK, 'center');
            g.restore();
          }
        }

        if (shockT > 0) {
          CINE.drawDangerVignette(g, w, h, Math.min(1, shockT * 1.8), '255, 46, 136');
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
