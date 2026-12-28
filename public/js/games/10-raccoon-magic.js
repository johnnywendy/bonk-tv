import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 10: HAT TRICK! ("FIND BUNNY!")
 * PERSPECTIVE: ISOMETRIC / TABLETOP DIORAMA (3/4 Velvet Magician Table & Grand Stage Parlor!)
 * Houdini the Raccoon stands behind an angled 3/4 crimson velvet magician table framed by
 * draped velvet theater curtains, ornate gold marquee valance, spotlight rig & chunky cel-shaded
 * brass candelabra. Top hats Z-sort in true depth as Houdini's gloved hands grip their crowns!
 */
const scalingSpec = {
  id: 'raccoon-magic',
  control: 'track',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      revealSec: DS.lerpLvl(l, 0.95, 0.44),
      totalSwaps: DS.stepLvl(l, [3, 4, 5, 6, 7, 7, 8, 8, 9, 10]),
      swapDur: DS.lerpLvl(l, 0.40, 0.14),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.revealSec + p.totalSwaps * p.swapDur + 0.25;
  },
};

export const raccoonMagic = {
  id: 'raccoon-magic',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    function slotX(slot, w) {
      const span = Math.min(260, w * 0.68);
      return w * 0.5 + (slot - 1) * (span * 0.5);
    }

    const hats = [0, 1, 2].map((i) => ({
      id: i,
      slot: i,
      x: slotX(i, ctx.w),
      y: ctx.h * 0.66,
      hasBunny: i === (ctx.seed % 3),
      lift: 0,
    }));

    let phase = 'reveal'; // reveal | shuffle | pick | result
    let timer = pCfg.revealSec;
    const totalSwaps = pCfg.totalSwaps;
    let swapsLeft = totalSwaps;
    let activeSwap = null;
    let lastSwapPair = '';
    const swapTrails = [];
    let pickedHat = null;
    let done = false;
    let won = false;

    function startNextSwap() {
      if (swapsLeft <= 0) {
        phase = 'pick';
        ctx.sound.pop(1.3);
        ctx.juice.popWord('PICK ONE!!', ctx.w * 0.5, ctx.h * 0.36, ctx.palette.yellow, 32);
        return;
      }
      swapsLeft--;
      const pairs = [
        [0, 1],
        [1, 2],
        [0, 2],
      ].filter(([a, b]) => hats[a].slot !== hats[b].slot && `${a}-${b}` !== lastSwapPair);
      const chosen = pairs[Math.floor(rng() * pairs.length)] || [0, 1];
      const [i, j] = chosen;
      lastSwapPair = `${i}-${j}`;
      activeSwap = {
        a: hats[i],
        b: hats[j],
        slotA: hats[i].slot,
        slotB: hats[j].slot,
        t: 0,
        dur: pCfg.swapDur,
      };
      ctx.sound.scratch();
    }

    function pickHat(hat) {
      if (phase !== 'pick' || done) return;
      pickedHat = hat;
      phase = 'result';
      done = true;
      hat.lift = 1;
      if (hat.hasBunny) {
        won = true;
        ctx.sound.airhorn();
        ctx.juice.mangaFlash(3, ctx.palette.yellow);
        ctx.juice.burst(hat.x, hat.y, {
          count: 24,
          shape: 'star',
          colors: [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan],
          speed: 320,
          size: 13,
        });
        ctx.juice.popWord('TA-DA!!', hat.x, hat.y - 54, ctx.palette.mint, 40);
        ctx.progress(100);
        ctx.complete(true, 140);
      } else {
        won = false;
        const real = hats.find((h) => h.hasBunny);
        if (real) real.lift = 1;
        ctx.sound.quack();
        ctx.sound.bonk();
        ctx.juice.punch(10, 8, 0.08, 14);
        ctx.juice.popWord('POOF!! EMPTY!', hat.x, hat.y - 50, ctx.palette.magenta, 30);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ phase, hats, done, won }),
      onPointerDown(x, y) {
        if (phase !== 'pick' || done) return;
        let best = null;
        let bestD = Math.max(76, Math.min(118, ctx.w * 0.27) * 0.68);
        for (const h of hats) {
          const d = Math.hypot(x - h.x, y - h.y);
          if (d < bestD) {
            bestD = d;
            best = h;
          }
        }
        if (best) pickHat(best);
      },
      onKeyDown(code) {
        if (phase !== 'pick' || done) return;
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2 };
        if (code in map) {
          const target = hats.find((h) => h.slot === map[code]);
          if (target) pickHat(target);
        }
      },
      update(dt, _t, w, h) {
        const baseY = h * 0.66;
        for (let i = swapTrails.length - 1; i >= 0; i--) {
          swapTrails[i].life -= dt * 3.8;
          if (swapTrails[i].life <= 0) swapTrails.splice(i, 1);
        }

        if (phase === 'reveal') {
          timer -= dt;
          const revP = Math.max(0, Math.min(1, (pCfg.revealSec - timer) / Math.max(0.05, pCfg.revealSec)));
          for (const hat of hats) {
            hat.x = slotX(hat.slot, w);
            hat.y = baseY;
            hat.lift = hat.hasBunny ? Math.sin(revP * Math.PI) : 0;
          }
          if (timer <= 0) {
            phase = 'shuffle';
            hats.forEach((ht) => (ht.lift = 0));
            startNextSwap();
          }
        } else if (phase === 'shuffle' && activeSwap) {
          activeSwap.t += dt;
          const p = Math.min(1, activeSwap.t / activeSwap.dur);
          const ease = p * p * (3 - 2 * p);
          const xA0 = slotX(activeSwap.slotA, w);
          const xB0 = slotX(activeSwap.slotB, w);
          activeSwap.a.x = xA0 + (xB0 - xA0) * ease;
          activeSwap.a.y = baseY - Math.sin(p * Math.PI) * 52;
          activeSwap.b.x = xB0 + (xA0 - xB0) * ease;
          activeSwap.b.y = baseY + Math.sin(p * Math.PI) * 48;

          swapTrails.push(
            { x: activeSwap.a.x, y: activeSwap.a.y + 8, color: ctx.palette.yellow, life: 1, r: 9 },
            { x: activeSwap.b.x, y: activeSwap.b.y + 8, color: ctx.palette.cyan, life: 1, r: 8 }
          );
          if (swapTrails.length > 48) swapTrails.splice(0, swapTrails.length - 48);

          for (const hat of hats) {
            if (hat !== activeSwap.a && hat !== activeSwap.b) {
              hat.x = slotX(hat.slot, w);
              hat.y = baseY;
            }
          }

          if (p >= 1) {
            activeSwap.a.slot = activeSwap.slotB;
            activeSwap.b.slot = activeSwap.slotA;
            activeSwap.a.x = slotX(activeSwap.a.slot, w);
            activeSwap.b.x = slotX(activeSwap.b.slot, w);
            activeSwap.a.y = baseY;
            activeSwap.b.y = baseY;
            activeSwap = null;
            ctx.progress(Math.min(70, (1 - swapsLeft / Math.max(1, totalSwaps)) * 70));
            startNextSwap();
          }
        } else {
          for (const hat of hats) {
            hat.x = slotX(hat.slot, w);
            hat.y = baseY;
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const baseY = h * 0.66;
        if (!activeSwap) {
          for (const hat of hats) {
            hat.x = slotX(hat.slot, w);
            hat.y = baseY;
          }
        }

        const tableHorizonY = Math.round(h * 0.50);

        // 1. GRAND MAGIC PARLOR THEATER STAGE: Velvet Side Drapes, Art-Deco Valance & Spotlight Rig!
        g.save();
        const stageGrad = g.createLinearGradient(0, 0, 0, tableHorizonY);
        stageGrad.addColorStop(0, '#0D0824');
        stageGrad.addColorStop(1, '#2B165A');
        g.fillStyle = stageGrad;
        g.fillRect(0, 0, w, tableHorizonY + 14);

        // Starry midnight theater cyclorama sparkles
        for (let st = 0; st < 16; st++) {
          const sx = ((st * 89 + 31) % (w - 84)) + 42;
          const sy = ((st * 47 + 42) % Math.max(40, tableHorizonY - 68)) + 38;
          g.globalAlpha = 0.35 + Math.abs(Math.sin(t * 3 + st)) * 0.55;
          ctx.scenes.drawCelText(g, '✦', sx, sy, 10, st % 2 === 0 ? '#FEF08A' : '#A5F3FC');
        }
        g.globalAlpha = 1;

        // Overhead warm volumetric spotlight beam descending from top spotlight housing
        const spotGrad = g.createLinearGradient(w * 0.5, 22, w * 0.5, h * 0.80);
        spotGrad.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
        spotGrad.addColorStop(1, 'rgba(254, 240, 138, 0.02)');
        g.fillStyle = spotGrad;
        g.beginPath();
        g.moveTo(w * 0.42, 24); g.lineTo(w * 0.58, 24);
        g.lineTo(w * 0.96, h * 0.80); g.lineTo(w * 0.04, h * 0.80);
        g.closePath();
        g.fill();

        // Rich Crimson Velvet Theater Side Drapes swept back with Golden Rope Tie-Backs!
        for (const side of [-1, 1]) {
          const ex = side < 0 ? 0 : w;
          const curGrad = g.createLinearGradient(ex, 0, ex - side * 72, 0);
          curGrad.addColorStop(0, '#7F1D3A');
          curGrad.addColorStop(0.55, '#BE185D');
          curGrad.addColorStop(1, '#580D2B');
          g.fillStyle = curGrad;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(ex, 0);
          g.lineTo(ex - side * 76, 0);
          g.quadraticCurveTo(ex - side * 60, tableHorizonY * 0.55, ex - side * 24, tableHorizonY * 0.72);
          g.quadraticCurveTo(ex - side * 52, tableHorizonY * 0.88, ex - side * 46, tableHorizonY + 12);
          g.lineTo(ex, tableHorizonY + 12);
          g.closePath();
          g.fill();
          g.stroke();
          // Golden tie-back cord & tassel
          g.strokeStyle = '#FACC15';
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(ex, tableHorizonY * 0.68);
          g.quadraticCurveTo(ex - side * 14, tableHorizonY * 0.75, ex - side * 26, tableHorizonY * 0.72);
          g.stroke();
          g.fillStyle = '#FACC15';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath(); g.arc(ex - side * 26, tableHorizonY * 0.72, 6, 0, Math.PI * 2); g.fill(); g.stroke();
        }

        // Ornate Gold Art-Deco Proscenium Header Valance + Chasing Marquee Bulbs + Top Spotlight Can!
        g.fillStyle = '#4C0519';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(0, 0); g.lineTo(w, 0);
        g.lineTo(w, 34);
        g.quadraticCurveTo(w * 0.75, 52, w * 0.5, 32);
        g.quadraticCurveTo(w * 0.25, 52, 0, 34);
        g.closePath();
        g.fill(); g.stroke();
        g.strokeStyle = '#FACC15';
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(0, 32);
        g.quadraticCurveTo(w * 0.25, 50, w * 0.5, 30);
        g.quadraticCurveTo(w * 0.75, 50, w, 32);
        g.stroke();
        // Chasing warm gold marquee bulbs across top header
        for (let b = 0; b < 9; b++) {
          const bx = 24 + b * ((w - 48) / 8);
          const lit = (b + Math.floor(t * 5)) % 2 === 0;
          g.fillStyle = lit ? '#FEF08A' : '#B45309';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2;
          g.beginPath(); g.arc(bx, 16, 4.5, 0, Math.PI * 2); g.fill(); g.stroke();
        }
        // Overhead theatrical spotlight projector housing centered under valance
        g.fillStyle = '#1E293B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(w * 0.5 - 16, 8); g.lineTo(w * 0.5 + 16, 8);
        g.lineTo(w * 0.5 + 24, 28); g.lineTo(w * 0.5 - 24, 28);
        g.closePath();
        g.fill(); g.stroke();
        g.fillStyle = '#FEF08A';
        g.beginPath(); g.ellipse(w * 0.5, 28, 20, 5, 0, 0, Math.PI * 2); g.fill(); g.stroke();

        // Twin Chunky Cel-Shaded Brass Stage Candelabras with Ink Outlines!
        for (const side of [-1, 1]) {
          const cx = side < 0 ? 44 : w - 44;
          const cy = tableHorizonY - 62;
          const cGlow = g.createRadialGradient(cx, cy - 12, 4, cx, cy - 12, 44);
          cGlow.addColorStop(0, 'rgba(255, 224, 120, 0.62)');
          cGlow.addColorStop(1, 'rgba(255, 160, 60, 0)');
          g.fillStyle = cGlow;
          g.beginPath(); g.arc(cx, cy - 12, 44, 0, Math.PI * 2); g.fill();
          // Bold ink + brass stem and curved arms
          for (const pass of [{ col: ctx.palette.ink, lw: 9 }, { col: '#F59E0B', lw: 4.5 }]) {
            g.strokeStyle = pass.col;
            g.lineWidth = pass.lw;
            g.lineCap = 'round';
            g.beginPath(); g.moveTo(cx, cy + 56); g.lineTo(cx, cy - 2); g.stroke();
            g.beginPath(); g.moveTo(cx - 16, cy + 2); g.quadraticCurveTo(cx, cy + 16, cx + 16, cy + 2); g.stroke();
          }
          // Candles + flames
          for (const ox of [-15, 0, 15]) {
            g.fillStyle = '#FFFDF5';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2;
            g.fillRect(cx + ox - 3.5, cy - 14, 7, 15);
            g.strokeRect(cx + ox - 3.5, cy - 14, 7, 15);
            g.fillStyle = '#FFE033';
            g.beginPath(); g.ellipse(cx + ox, cy - 20 + Math.sin(t * 15 + ox) * 1.6, 4, 7, 0, 0, Math.PI * 2); g.fill(); g.stroke();
          }
        }

        // Houdini the Raccoon Magician seated naturally behind the velvet table (sticker: false!)
        const rExpr = won ? 'shocked' : done ? 'smug' : phase === 'shuffle' ? 'hyped' : 'smug';
        ctx.drawPuppet(g, 'raccoon', rExpr, w * 0.5, tableHorizonY - 38, Math.min(168, w * 0.38), {
          armWave: phase === 'shuffle' ? t * 22 : t * 4,
          sticker: false,
        });
        g.restore();

        // 2. 3/4 PERSPECTIVE CRIMSON VELVET MAGICIAN TABLE + GOLD FRINGE DRAPE!
        const drapeY = h - 78;
        CINE.drawPerspectiveFloor(g, {
          x0: -18,
          x1: w + 18,
          topY: tableHorizonY,
          botY: drapeY,
          topInset: w * 0.14,
          vx: w * 0.5,
          vy: tableHorizonY - h * 0.42,
          cols: 6,
          rows: 4,
          topColor: '#9B1D4E',
          botColor: '#6B0F34',
          seamColor: 'rgba(255, 224, 51, 0.14)',
          edgeColor: '#FACC15',
          edgeLipH: 14,
        });

        // Hanging Velvet Tablecloth Front Drape with Golden Tassel Fringe & Embroidered Starburst Crest!
        g.save();
        const drapeGrad = g.createLinearGradient(0, drapeY + 12, 0, h);
        drapeGrad.addColorStop(0, '#580D2B');
        drapeGrad.addColorStop(1, '#2D0616');
        g.fillStyle = drapeGrad;
        g.fillRect(0, drapeY + 12, w, h - drapeY);
        g.fillStyle = '#F59E0B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.5;
        for (let tx = 8; tx < w; tx += 22) {
          g.beginPath(); g.arc(tx + 8, drapeY + 16, 8, 0, Math.PI); g.fill(); g.stroke();
        }
        // Embroidered Gold Diamond Starburst Crest stitched onto front velvet drape (no emoji!)
        const crestX = w * 0.5;
        const crestY = h - 28;
        g.fillStyle = '#FACC15';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(crestX, crestY - 14);
        g.lineTo(crestX + 6, crestY - 4);
        g.lineTo(crestX + 18, crestY);
        g.lineTo(crestX + 6, crestY + 4);
        g.lineTo(crestX, crestY + 14);
        g.lineTo(crestX - 6, crestY + 4);
        g.lineTo(crestX - 18, crestY);
        g.lineTo(crestX - 6, crestY - 4);
        g.closePath();
        g.fill(); g.stroke();
        for (const ox of [-48, 48]) {
          g.beginPath();
          g.moveTo(crestX + ox, crestY - 6);
          g.lineTo(crestX + ox + 10, crestY);
          g.lineTo(crestX + ox, crestY + 6);
          g.lineTo(crestX + ox - 10, crestY);
          g.closePath();
          g.fill(); g.stroke();
        }
        g.restore();

        // Sparkle magic trails left behind shuffling hats!
        for (const tr of swapTrails) {
          g.save();
          g.globalAlpha = Math.max(0, tr.life * 0.85);
          g.translate(tr.x, tr.y);
          g.fillStyle = tr.color;
          const sr = tr.r * tr.life;
          g.beginPath();
          g.moveTo(0, -sr * 1.4); g.lineTo(sr * 0.42, -sr * 0.42);
          g.lineTo(sr * 1.4, 0); g.lineTo(sr * 0.42, sr * 0.42);
          g.lineTo(0, sr * 1.4); g.lineTo(-sr * 0.42, sr * 0.42);
          g.lineTo(-sr * 1.4, 0); g.lineTo(-sr * 0.42, -sr * 0.42);
          g.closePath();
          g.fill();
          g.restore();
        }

        // 3. TRUE Z-SORTED 3D TOP HATS WITH DEPTH SCALING, GROUNDED SHADOWS & SCULPTED MAGICIAN GLOVES!
        const hatSize = Math.min(118, w * 0.27);
        const sortedHats = [...hats].sort((a, b) => a.y - b.y);
        for (const hat of sortedHats) {
          const depthScale = 1 + ((hat.y - baseY) / 52) * 0.14;
          const sz = hatSize * depthScale;
          const liftPx = hat.lift * 66;

          CINE.drawGroundedShadow(g, hat.x, hat.y + sz * 0.32, sz * 0.44, 13 * depthScale, 0.42);

          if (phase === 'pick') {
            g.save();
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = 4;
            g.beginPath();
            g.ellipse(hat.x, hat.y + sz * 0.34, sz * 0.48 + Math.sin(t * 14) * 3, 15, 0, 0, Math.PI * 2);
            g.stroke();
            g.restore();
          }

          if (hat.hasBunny && hat.lift > 0.08) {
            g.save();
            g.translate(hat.x, hat.y + 8);
            const twitch = Math.sin(t * 18) * 0.14;
            g.fillStyle = '#FFFFFF';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4;
            g.beginPath();
            g.ellipse(-12, -32, 9, 24, -0.15 + twitch, 0, Math.PI * 2);
            g.ellipse(12, -32, 9, 24, 0.15 - twitch, 0, Math.PI * 2);
            g.fill(); g.stroke();
            g.fillStyle = '#FF99C8';
            g.beginPath();
            g.ellipse(-12, -32, 4, 15, -0.15 + twitch, 0, Math.PI * 2);
            g.ellipse(12, -32, 4, 15, 0.15 - twitch, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#FFFFFF';
            g.beginPath(); g.arc(0, -4, 20, 0, Math.PI * 2); g.fill(); g.stroke();
            g.fillStyle = ctx.palette.ink;
            g.beginPath(); g.arc(-7, -7, 3, 0, Math.PI * 2); g.arc(7, -7, 3, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#FF5D8F';
            g.beginPath(); g.arc(0, -1, 4, 0, Math.PI * 2); g.fill();
            g.restore();
          } else if (pickedHat === hat && !hat.hasBunny && hat.lift > 0.08) {
            ctx.drawProp(g, 'duck', hat.x, hat.y - 4, 58, 52, Math.sin(t * 16) * 0.22);
          }

          ctx.drawProp(g, 'topHat', hat.x, hat.y - liftPx, sz, sz * 0.92, hat.lift * -0.18);

          // Sculpted White Cel-Shaded Magician Glove & Tuxedo Cuff reaching from Houdini onto moving hats!
          if (phase === 'shuffle' && activeSwap && (hat === activeSwap.a || hat === activeSwap.b)) {
            const otherHat = hat === activeSwap.a ? activeSwap.b : activeSwap.a;
            const gx = hat.x;
            const gy = hat.y - sz * 0.36;
            const sideDir = hat.x < otherHat.x ? -1 : hat.x > otherHat.x ? 1 : (hat === activeSwap.a ? -1 : 1);
            const shX = w * 0.5 + sideDir * 38;
            const shY = tableHorizonY - 12;
            g.save();
            // Magician tuxedo sleeve curving gracefully from Houdini's shoulder to the hat crown!
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 17;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(shX, shY);
            g.quadraticCurveTo((shX + gx) * 0.5, gy - 26, gx, gy - 8);
            g.stroke();
            g.strokeStyle = '#312E81';
            g.lineWidth = 10;
            g.stroke();

            // Sculpted white silk magician glove gripping the top hat crown with 3 finger knuckles!
            g.translate(gx, gy);
            g.scale(depthScale, depthScale);
            // Gold cuff ring
            g.fillStyle = '#FACC15';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.5;
            g.beginPath(); g.roundRect(-10, -18, 20, 7, 3); g.fill(); g.stroke();
            // White gloved palm & curled fingers clutching the hat top
            g.fillStyle = '#FFFDF7';
            g.lineWidth = 3.2;
            g.beginPath();
            g.roundRect(-16, -12, 32, 16, 8);
            g.fill(); g.stroke();
            // 3 distinct curled glove fingers along lower edge
            for (const fx of [-10, 0, 10]) {
              g.beginPath(); g.ellipse(fx, 4, 5.5, 7, 0, 0, Math.PI * 2); g.fill(); g.stroke();
            }
            // Classic 3 black silk glove stitching darts on back of hand
            g.strokeStyle = '#64748B';
            g.lineWidth = 1.8;
            for (const sx of [-6, 0, 6]) {
              g.beginPath(); g.moveTo(sx, -9); g.lineTo(sx, -3); g.stroke();
            }
            g.restore();
          }
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(false, 0);
        }
      },
      destroy() {},
    };
  },
};
