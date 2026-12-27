import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 54: PIE IN THE FACE! ("SLING PIES!")
 * Tap popping smug hecklers to catapult whipped-cream pies right in their faces —
 * DON'T pie innocent studio cameramen!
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
    const catSpring = ctx.spring(1, 360, 11);
    const pies = []; // Parabolic flying pies + splats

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
        // LVL 7-10 twist: extra studio crew decoy pops up too!
        if (p.twist >= 1 && rng() < (p.twist >= 2 ? 0.65 : 0.4)) {
          slots[idxs[2]].kind = 'crew';
          slots[idxs[2]].timer = p.popDur;
        }
      }
      swapGraceT = 0.18; // Post-swap grace avoids punishing a mid-tap booth swap!
    }
    refreshPopups();

    function slingAt(slotIdx) {
      if (done || !slots[slotIdx]) return;
      const sl = slots[slotIdx];
      const tx = sl.nx * ctx.w;
      const ty = ctx.h * 0.50;
      catSpring.impulse(12);
      pies.push({
        sx: ctx.w * 0.5,
        sy: ctx.h * 0.87,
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
      g.save();
      g.translate(cx, cy);
      g.scale(scale, scale);
      // Camera body
      g.fillStyle = '#1E1B2E';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3.5;
      g.beginPath();
      g.roundRect(-22, -16, 36, 26, 5);
      g.fill();
      g.stroke();
      // Matte box lens hood pointing left/forward
      g.fillStyle = '#2F2B46';
      g.beginPath();
      g.moveTo(14, -12);
      g.lineTo(28, -17);
      g.lineTo(28, 13);
      g.lineTo(14, 8);
      g.closePath();
      g.fill();
      g.stroke();
      // Cyan glass lens sheen
      g.fillStyle = ctx.palette.cyan;
      g.beginPath();
      g.ellipse(26, -2, 3, 10, 0, 0, Math.PI * 2);
      g.fill();
      // Top studio reels
      g.fillStyle = '#3B3459';
      g.beginPath(); g.arc(-12, -22, 8, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.arc(4, -22, 8, 0, Math.PI * 2); g.fill(); g.stroke();
      // Blinking ON-AIR red tally light!
      g.fillStyle = Math.sin(t * 14) > 0 ? '#FF2E55' : '#6A1025';
      g.beginPath();
      g.arc(14, -18, 4.5, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.restore();
    }

    return {
      _debugState: () => ({ slots: slots.map((s) => ({ ...s, x: s.nx * ctx.w, y: ctx.h * 0.50 })), swapGraceT, pied, goal: p.goal, done, won }),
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
        ctx.scenes.drawTheaterBalcony(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'SLAPSTICK GOLD!! 🥧' : done ? 'CAMERA COVERED IN CREAM!! 🎥' : `PIE HECKLERS: ${pied}/${p.goal} (SKIP CREW!)`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          13
        );

        // Scale booths cleanly to w * 0.19 so they NEVER overlap on 390px!
        const boothW = Math.min(92, w * 0.19);
        const boothH = 48;
        const pupSize = Math.min(100, w * 0.22);

        // 1. Draw puppets & studio camera props popping up behind the booths
        for (const sl of slots) {
          const sx = sl.nx * w;
          const sy = h * 0.55;
          const rise = (1 - sl.popAnim) * 34;

          if (sl.kind === 'heckler') {
            ctx.drawPuppet(g, 'owl', 'smug', sx, sy - 14 + rise, pupSize, {
              sticker: true,
              armWave: t * 14,
            });
          } else if (sl.kind === 'crew') {
            ctx.drawPuppet(g, 'calico', 'happy', sx, sy - 14 + rise, pupSize * 0.96, {
              sticker: true,
            });
          }

          // 2. Opaque Comedy Booth Front
          g.save();
          g.fillStyle = sl.kind === 'heckler' ? '#4F1B78' : '#3B185F';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(sx - boothW * 0.5, sy + 24, boothW, boothH, 10);
          g.fill();
          g.stroke();

          // Gold trim ledge on top of booth
          g.fillStyle = ctx.palette.yellow;
          g.fillRect(sx - boothW * 0.44, sy + 27, boothW * 0.88, 6);
          g.restore();

          // Studio Camera Prop perched on the crew's booth ledge!
          if (sl.kind === 'crew') {
            drawStudioCamera(g, sx + boothW * 0.18, sy + 24, Math.min(0.95, w / 520), t);
          }

          // 3. Paint '🥧 PIE ME!' / '👑 ×2!' / '🚫 CREW!' badges AFTER the booth & ABOVE character heads!
          if (sl.kind === 'heckler') {
            const vipHot = sl.vip && sl.timer > p.popDur * 0.35;
            ctx.scenes.drawComicPill(
              g,
              vipHot ? '👑 PIE ×2!' : '🥧 PIE ME!',
              sx,
              sy - pupSize * 0.68 - 10 + Math.sin(t * 14) * 3,
              vipHot ? ctx.palette.mint : ctx.palette.yellow,
              ctx.palette.ink,
              w < 420 ? 11 : 13,
              -0.04
            );
          } else if (sl.kind === 'crew') {
            ctx.scenes.drawComicPill(
              g,
              '🚫 CREW!',
              sx,
              sy - pupSize * 0.68 - 10,
              ctx.palette.magenta,
              ctx.palette.cream,
              w < 420 ? 11 : 13,
              0.03
            );
          }
        }

        // Parabolic flying cream pies & whipped-cream splat decals!
        for (const pi of pies) {
          if (pi.elapsed < pi.flightDur) {
            const u = pi.elapsed / pi.flightDur;
            const px = pi.sx + (pi.tx - pi.sx) * u;
            const py = pi.sy + (pi.ty - pi.sy) * u - Math.sin(u * Math.PI) * (h * 0.24);
            const sc = 1.15 - u * 0.28;
            ctx.drawProp(g, 'creamPie', px, py, 96 * sc, 76 * sc, u * Math.PI * 2.5);
          } else {
            const su = (pi.elapsed - pi.flightDur) / pi.splatDur;
            const alpha = Math.max(0, 1 - su);
            g.save();
            g.globalAlpha = alpha;
            // Whipped cream splat starburst
            g.fillStyle = '#FFFDF5';
            g.strokeStyle = ctx.palette.ink;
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
            ctx.drawProp(g, 'creamPie', pi.tx, pi.ty + su * 10, 86, 68, 0.25);
            g.restore();
          }
        }

        // Spring-loaded wooden catapult spoon + ready pie at bottom center!
        const cs = catSpring.v;
        g.save();
        g.translate(w * 0.5, h * 0.90);
        g.scale(1 + (cs - 1) * 0.18, 1 - (cs - 1) * 0.18);
        g.fillStyle = '#B8743B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(-52, -10, 104, 24, 10);
        g.fill();
        g.stroke();
        ctx.drawProp(g, 'creamPie', 0, -14, 84, 66, Math.sin(t * 6) * 0.08);
        g.restore();

        // Comedic camera-lens whipped cream splat when you pie the studio crew!
        if (lensSplat) {
          g.save();
          g.fillStyle = 'rgba(255, 253, 245, 0.88)';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          for (const [cx, cy, cr] of [[w * 0.22, h * 0.26, 46], [w * 0.78, h * 0.32, 54], [w * 0.5, h * 0.72, 62]]) {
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
