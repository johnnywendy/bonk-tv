import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 54: PIE IN THE FACE! ("SLING PIES!")
 * Perspective: First-Person POV — Behind a spring-loaded wooden pie catapult aiming
 * across dark velvet theater seats up at 4 gilded comedy balcony booths; hecklers pop up
 * under carnival bullseye spotlights while crew pop up behind ON-AIR broadcast cameras!
 */
const scalingSpec = {
  id: 'pie-catapult',
  control: 'pie-aim',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 3, 4, 4, 5, 5, 6, 6, 7, 7]),
      popDur: DS.lerpLvl(l, 1.5, 0.68),
      crewChance: l >= 3 ? DS.lerpLvl(l, 0.2, 0.42) : 0,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.24;
  },
};

export const pieCatapult = {
  id: 'pie-catapult',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const slots = [0, 1, 2, 3].map((i) => ({
      id: i,
      nx: 0.16 + i * 0.226,
      kind: 'none', // none | heckler | crew
      timer: 0,
      popAnim: 0,
    }));
    let pied = 0;
    let waveCount = 0;
    let swapGraceT = 0;
    let done = false;
    let won = false;
    let lensSplat = false;
    let aimSlot = 1.5;
    const catSpring = ctx.spring(1, 360, 11);
    const pies = [];

    function refreshPopups() {
      waveCount++;
      slots.forEach((s) => { s.kind = 'none'; s.timer = 0; s.popAnim = 0; s.vip = false; });
      const idxs = [0, 1, 2, 3].sort(() => rng() - 0.5);
      slots[idxs[0]].kind = 'heckler';
      slots[idxs[0]].vip = waveCount % 3 === 0;
      slots[idxs[0]].timer = p.popDur;
      if (rng() < p.crewChance) {
        slots[idxs[1]].kind = 'crew';
        slots[idxs[1]].timer = p.popDur;
        if (p.twist >= 1 && rng() < (p.twist >= 2 ? 0.65 : 0.4)) {
          slots[idxs[2]].kind = 'crew';
          slots[idxs[2]].timer = p.popDur;
        }
      }
      swapGraceT = 0.18;
    }
    refreshPopups();

    function slingAt(slotIdx) {
      if (done || !slots[slotIdx]) return;
      const sl = slots[slotIdx];
      aimSlot = slotIdx;
      const tx = sl.nx * ctx.w;
      const ty = ctx.h * 0.44;
      catSpring.impulse(12);
      pies.push({
        sx: ctx.w * 0.5,
        sy: ctx.h * 0.85,
        tx,
        ty,
        elapsed: 0,
        flightDur: 0.18,
        splatDur: 0.28,
        splatted: false,
      });

      if (sl.kind === 'heckler') {
        const isVip = sl.vip && sl.timer > p.popDur * 0.35;
        pied = Math.min(p.goal, pied + (isVip ? 2 : 1));
        ctx.sound.pieSplat();
        ctx.sound.combo(pied * 2 + (isVip ? 3 : 0));
        ctx.juice.hitstop(isVip ? 0.05 : 0.025);
        ctx.juice.burst(tx, ty, { count: isVip ? 24 : 16, shape: 'circle', colors: ['#FFFFFF', ctx.palette.cream, ctx.palette.yellow, ctx.palette.magenta], speed: 270, size: 12 });
        ctx.juice.popWord(isVip ? 'MEGA CREAM ×2!! 👑🥧' : 'SPLAT!! 🥧', tx, ty - 38, isVip ? ctx.palette.mint : ctx.palette.yellow, isVip ? 32 : 28);
        ctx.progress((pied / p.goal) * 100);
        if (pied >= p.goal) {
          done = true;
          won = true;
          ctx.sound.rimshot();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.complete(true, isVip ? 165 : 145);
        } else {
          refreshPopups();
        }
      } else if (sl.kind === 'crew') {
        if (swapGraceT > 0) {
          ctx.sound.pop(0.85);
          ctx.juice.popWord('CLOSE CALL!', tx, ty - 34, ctx.palette.cyan, 22);
          return;
        }
        done = true;
        won = false;
        lensSplat = true;
        ctx.sound.pieSplat();
        ctx.sound.bonk();
        ctx.juice.hitstop(0.06);
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord('LENS CREAMED!! 🎥🥧', tx, ty - 28, ctx.palette.magenta, 30);
        ctx.complete(false, 0);
      } else {
        ctx.sound.pop(0.75);
      }
    }

    function drawStudioCamera(g, cx, cy, scale, t) {
      const INK = ctx.palette.ink;
      g.save();
      g.translate(cx, cy);
      g.scale(scale, scale);
      g.fillStyle = '#1E1B2E';
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.beginPath();
      g.roundRect(-22, -16, 36, 26, 5);
      g.fill();
      g.stroke();
      g.fillStyle = '#2F2B46';
      g.beginPath();
      g.moveTo(14, -12);
      g.lineTo(28, -17);
      g.lineTo(28, 13);
      g.lineTo(14, 8);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = ctx.palette.cyan;
      g.beginPath();
      g.ellipse(26, -2, 3.5, 10, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#3B3459';
      g.beginPath(); g.arc(-12, -22, 8, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.arc(4, -22, 8, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = Math.sin(t * 14) > 0 ? '#FF2E55' : '#6A1025';
      g.beginPath();
      g.arc(14, -18, 4.5, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.restore();
    }

    return {
      _debugState: () => ({ slots: slots.map((s) => ({ ...s, x: s.nx * ctx.w, y: ctx.h * 0.44 })), swapGraceT, pied, goal: p.goal, done, won }),
      onPointerDown(x) {
        if (done) return;
        let best = 0;
        let bestD = Infinity;
        for (let i = 0; i < 4; i++) {
          const d = Math.abs(x - slots[i].nx * ctx.w);
          if (d < bestD) { bestD = d; best = i; }
        }
        slingAt(best);
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
        if (code in map) slingAt(map[code]);
      },
      update(dt) {
        catSpring.step(dt);
        if (swapGraceT > 0) swapGraceT = Math.max(0, swapGraceT - dt);
        for (const sl of slots) {
          if (sl.kind !== 'none') sl.popAnim = Math.min(1, sl.popAnim + dt * 9);
        }
        for (let i = pies.length - 1; i >= 0; i--) {
          pies[i].elapsed += dt;
          if (pies[i].elapsed >= pies[i].flightDur + pies[i].splatDur) {
            pies.splice(i, 1);
          }
        }
        if (done) return;
        const hk = slots.find((s) => s.kind === 'heckler');
        if (hk) {
          hk.timer -= dt;
          if (hk.timer <= 0) refreshPopups();
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;

        // 1. Grand Comedy Theater Auditorium Backdrop Looking Up Toward Balcony Boxes!
        const bgGrad = g.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, '#1A0826');
        bgGrad.addColorStop(0.45, '#3E1138');
        bgGrad.addColorStop(1, '#14081E');
        g.fillStyle = bgGrad;
        g.fillRect(0, 0, w, h);

        // Warm velvet draped wall arches + ornate golden booth sconces & #1-#4 medallions!
        g.save();
        // Scalloped crimson velvet theatrical swag banner hanging under marquee valance
        g.fillStyle = '#5C0F26';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        for (let sw = 0; sw < 4; sw++) {
          const sx = slots[sw].nx * w;
          const swR = w * 0.14;
          g.beginPath();
          g.arc(sx, 54, swR, 0, Math.PI, false);
          g.closePath();
          g.fill();
          g.stroke();
          // Golden fringe trim
          g.strokeStyle = '#F59E0B';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(sx, 54, swR - 4, 0.15, Math.PI - 0.15, false);
          g.stroke();
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
        }

        for (let i = 0; i < 4; i++) {
          const bx = slots[i].nx * w;
          const bw = Math.min(92, w * 0.21);
          g.fillStyle = '#2A0B24';
          g.strokeStyle = '#D97706';
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(bx, h * 0.34, bw * 0.48, Math.PI, 0, false);
          g.lineTo(bx + bw * 0.48, h * 0.56);
          g.lineTo(bx - bw * 0.48, h * 0.56);
          g.closePath();
          g.fill();
          g.stroke();
          // Small gold booth medallion plaque at crown of each arch!
          g.fillStyle = '#F59E0B';
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(bx, h * 0.34 - bw * 0.48, 11, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, String(i + 1), bx, h * 0.34 - bw * 0.48 + 1, 11, INK, 'center', 0);
        }
        g.restore();

        // 2. Top Ornate Brass Theater Scoreboard Crest (Zero-Text Pie Tally!)
        g.save();
        g.fillStyle = '#6B122A';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.fillRect(-4, -4, w + 8, 56);
        g.strokeRect(-4, -4, w + 8, 56);
        g.fillStyle = '#F59E0B';
        g.fillRect(0, 48, w, 6);

        const mqW = Math.min(w * 0.68, 254);
        const mqX = w * 0.5 - mqW * 0.5;
        g.fillStyle = '#180B24';
        g.beginPath();
        g.roundRect(mqX, 9, mqW, 34, 11);
        g.fill();
        g.stroke();
        g.strokeStyle = '#FBBF24';
        g.lineWidth = 2.5;
        g.stroke();
        const gap = Math.min(28, (mqW - 36) / Math.max(1, p.goal));
        const pStart = w * 0.5 - ((p.goal - 1) * gap) * 0.5;
        for (let k = 0; k < p.goal; k++) {
          const px = pStart + k * gap;
          const ok = k < pied;
          g.fillStyle = ok ? ctx.palette.yellow : '#331A45';
          g.strokeStyle = ok ? INK : 'rgba(255,255,255,0.22)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(px, 26, ok ? 9.5 : 7.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          if (ok) {
            g.fillStyle = '#FFFFFF';
            g.beginPath();
            g.arc(px, 26, 4.5, 0, Math.PI * 2);
            g.fill();
          }
        }
        g.restore();

        // 3. Four Gilded Comedy Balcony Booths + Popping Hecklers (Target) vs. Studio Crew (Don't Pie!)
        const boothW = Math.min(92, w * 0.21);
        const boothH = 54;
        const pupSize = Math.min(98, w * 0.23);

        for (const sl of slots) {
          const sx = sl.nx * w;
          const sy = h * 0.49;
          const rise = (1 - sl.popAnim) * 34;

          if (sl.kind !== 'none') {
            g.save();
            const isHk = sl.kind === 'heckler';
            const vipHot = isHk && sl.vip && sl.timer > p.popDur * 0.35;
            const beamGrad = g.createLinearGradient(sx, 54, sx, sy + 28);
            beamGrad.addColorStop(0, isHk ? (vipHot ? 'rgba(46, 232, 158, 0.42)' : 'rgba(255, 224, 51, 0.40)') : 'rgba(255, 46, 136, 0.32)');
            beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = beamGrad;
            g.beginPath();
            g.moveTo(sx - 18, 54);
            g.lineTo(sx + 18, 54);
            g.lineTo(sx + boothW * 0.62, sy + 28);
            g.lineTo(sx - boothW * 0.62, sy + 28);
            g.closePath();
            g.fill();
            g.restore();
          }

          if (sl.kind === 'heckler') {
            const vipHot = sl.vip && sl.timer > p.popDur * 0.35;
            g.save();
            const tgtY = sy - pupSize * 0.66 - 6 + Math.sin(t * 14) * 3;
            g.fillStyle = vipHot ? ctx.palette.mint : ctx.palette.yellow;
            g.strokeStyle = INK;
            g.lineWidth = 3;
            g.beginPath();
            g.arc(sx, tgtY, 18, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.fillStyle = '#EF4444';
            g.beginPath();
            g.arc(sx, tgtY, 10, 0, Math.PI * 2);
            g.fill();
            ctx.scenes.drawCelText(g, vipHot ? '👑' : '🎯', sx, tgtY + 1, 14, '#FFFFFF', 'center', 0);
            g.restore();

            ctx.drawPuppet(g, 'owl', 'smug', sx, sy - 14 + rise, pupSize, {
              sticker: false,
              armWave: t * 14,
            });
          } else if (sl.kind === 'crew') {
            g.save();
            const signY = sy - pupSize * 0.66 - 6;
            g.fillStyle = '#1E1B2E';
            g.strokeStyle = '#FF2E88';
            g.lineWidth = 3.5;
            g.beginPath();
            g.arc(sx, signY, 17, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, '🎥', sx, signY + 1, 14, '#FFFFFF', 'center', 0);
            g.strokeStyle = '#FF2E54';
            g.lineWidth = 3.5;
            g.beginPath();
            g.moveTo(sx - 12, signY - 12);
            g.lineTo(sx + 12, signY + 12);
            g.stroke();
            g.restore();

            ctx.drawPuppet(g, 'calico', 'happy', sx, sy - 14 + rise, pupSize * 0.96, {
              sticker: false,
            });
          }

          g.save();
          const bGrad = g.createLinearGradient(sx, sy + 20, sx, sy + 20 + boothH);
          bGrad.addColorStop(0, sl.kind === 'heckler' ? '#991B1B' : '#6B122A');
          bGrad.addColorStop(1, '#3B0816');
          g.fillStyle = bGrad;
          g.strokeStyle = INK;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(sx - boothW * 0.5, sy + 20, boothW, boothH, 10);
          g.fill();
          g.stroke();
          g.fillStyle = '#FBBF24';
          g.fillRect(sx - boothW * 0.45, sy + 23, boothW * 0.90, 6);
          g.restore();

          if (sl.kind === 'crew') {
            drawStudioCamera(g, sx + boothW * 0.14, sy + 20, Math.min(0.95, w / 500), t);
          }
        }

        // 4. Dark Tiered Theater Auditorium Orchestra Seats Between Viewer & Balcony!
        const seatTop = h * 0.61;
        const aisleGrad = g.createLinearGradient(0, seatTop, 0, h);
        aisleGrad.addColorStop(0, '#1B0C29');
        aisleGrad.addColorStop(1, '#0C0614');
        g.fillStyle = aisleGrad;
        g.fillRect(0, seatTop, w, h - seatTop);

        g.save();
        for (let row = 0; row < 3; row++) {
          const ry = seatTop + 14 + row * 48;
          const seatW = 46 + row * 12;
          const seatH = 34 + row * 8;
          for (let col = 0; col < 6; col++) {
            const sx = -10 + col * (w / 5.2);
            g.fillStyle = row === 0 ? '#4A102B' : row === 1 ? '#5E1436' : '#3A0C22';
            g.strokeStyle = INK;
            g.lineWidth = 3.5;
            g.beginPath();
            g.roundRect(sx, ry, seatW, seatH, [12, 12, 4, 4]);
            g.fill();
            g.stroke();
            // Subtle plush velvet seat-top highlight rim
            g.fillStyle = 'rgba(255, 180, 200, 0.16)';
            g.fillRect(sx + 8, ry + 4, seatW - 16, 4);
          }
        }
        g.restore();

        // 5. Parabolic Flying Cream Pies (shrinking in Z-depth toward booths!) & Whipped-Cream Splats!
        for (const pi of pies) {
          if (pi.elapsed < pi.flightDur) {
            const u = pi.elapsed / pi.flightDur;
            const px = pi.sx + (pi.tx - pi.sx) * u;
            const py = pi.sy + (pi.ty - pi.sy) * u - Math.sin(u * Math.PI) * (h * 0.24);
            const sc = 1.25 - u * 0.52;
            ctx.drawProp(g, 'creamPie', px, py, 96 * sc, 76 * sc, u * Math.PI * 2.5);
          } else {
            const su = (pi.elapsed - pi.flightDur) / pi.splatDur;
            const alpha = Math.max(0, 1 - su);
            g.save();
            g.globalAlpha = alpha;
            g.fillStyle = '#FFFDF5';
            g.strokeStyle = INK;
            g.lineWidth = 3.5;
            g.beginPath();
            const lobes = 9;
            for (let k = 0; k < lobes * 2; k++) {
              const a = (k / (lobes * 2)) * Math.PI * 2;
              const rr = (k % 2 === 0 ? 48 : 26) * (0.85 + su * 0.3);
              const sx = pi.tx + Math.cos(a) * rr;
              const sy = pi.ty + Math.sin(a) * rr * 0.86 + su * 10;
              if (k === 0) g.moveTo(sx, sy);
              else g.lineTo(sx, sy);
            }
            g.closePath();
            g.fill();
            g.stroke();
            ctx.drawProp(g, 'creamPie', pi.tx, pi.ty + su * 10, 80, 64, 0.25);
            g.restore();
          }
        }

        // 6. Foreground First-Person POV Spring-Loaded Wooden Pie Catapult (bolted cleanly off bottom edge!)
        const cs = catSpring.v;
        const aimAngle = ((aimSlot - 1.5) / 1.5) * 0.22;
        g.save();
        g.translate(w * 0.5, h + 16);
        g.rotate(aimAngle * Math.max(0, cs - 0.85));

        // Heavy timber catapult chassis base anchored seamlessly off bottom edge
        g.fillStyle = '#78350F';
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(-108, -56, 216, 86, [16, 16, 0, 0]);
        g.fill();
        g.stroke();
        // Riveted iron corner plates on timber base
        g.fillStyle = '#64748B';
        for (const bx of [-86, 86]) {
          g.beginPath();
          g.arc(bx, -36, 7, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }

        // Pivoting wooden catapult throwing arm + wide brass spring crossbar + cream pie cup!
        g.save();
        g.translate(0, -48);
        g.scale(1 + (cs - 1) * 0.16, 1 - (cs - 1) * 0.16);
        // Twin brass tension coil springs physically bolted between base (-8) and brass crossbar (-72)!
        CINE.drawCoilSpring(g, -64, -4, -64, -70, 14, 5, '#F59E0B');
        CINE.drawCoilSpring(g, 64, -4, 64, -70, 14, 5, '#F59E0B');
        // Vertical timber throwing strut
        g.fillStyle = '#B45309';
        g.strokeStyle = INK;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(-18, -76, 36, 86, 10);
        g.fill();
        g.stroke();
        // Wide brass spring-anchor crossbar & wooden throwing tray!
        g.fillStyle = '#D97706';
        g.beginPath();
        g.roundRect(-78, -86, 156, 24, 10);
        g.fill();
        g.stroke();
        g.fillStyle = '#FBBF24';
        g.fillRect(-72, -82, 144, 5);
        // Ready cream pie nestled in throwing cup!
        ctx.drawProp(g, 'creamPie', 0, -96, 98, 76, Math.sin(t * 6) * 0.06);
        g.restore();
        g.restore();

        // Comedic POV camera-lens whipped cream splat when you pie studio crew!
        if (lensSplat) {
          g.save();
          g.fillStyle = 'rgba(255, 253, 245, 0.92)';
          g.strokeStyle = INK;
          g.lineWidth = 4;
          for (const [cx, cy, cr] of [[w * 0.22, h * 0.26, 48], [w * 0.78, h * 0.32, 56], [w * 0.5, h * 0.68, 66]]) {
            g.beginPath(); g.arc(cx, cy, cr, 0, Math.PI * 2); g.fill(); g.stroke();
          }
          g.restore();
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(pied >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
