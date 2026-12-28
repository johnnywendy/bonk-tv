import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 24: BENTO MEMORY! ("COPY ORDER!")
 * PERSPECTIVE: ISOMETRIC / TABLETOP DIORAMA (3/4 Glossy Lacquer Bento & Sushi Bar!)
 * Chef Mochi stands behind a warm cedar sushi bar tapping glowing dishes onto an angled
 * wooden geta board; repeat the exact sequence by tapping the 4 recessed vermilion lacquer
 * compartments of your foreground bento box on a bamboo rolling mat!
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
    let chopTarget = null; // { x, y, t }
    const flyingItems = [];
    const tileSprings = [0, 1, 2, 3].map(() => ctx.spring(1, 380, 11));
    const slotSprings = Array.from({ length: seqLen }, () => ctx.spring(1, 380, 11));

    function getTileRects(w, h) {
      const boxPadX = Math.max(18, Math.round(w * 0.055));
      const innerPad = 10;
      const cols = w < 520 ? 2 : 4;
      const rows = Math.ceil(4 / cols);
      const areaY = h * 0.50;
      const areaH = h * 0.44;
      const boxW = w - boxPadX * 2;
      const tw = (boxW - innerPad * (cols + 1)) / cols;
      const th = (areaH - innerPad * (rows + 1)) / rows;
      return items.map((it, i) => ({
        it,
        idx: i,
        x: boxPadX + innerPad + (i % cols) * (tw + innerPad),
        y: areaY + innerPad + Math.floor(i / cols) * (th + innerPad),
        w: tw,
        h: th,
      }));
    }

    function tapTile(idx) {
      if (phase !== 'input' || done) return;
      flashTimers[idx] = 0.28;
      tileSprings[idx].impulse(11);
      const rects = getTileRects(ctx.w, ctx.h);
      const src = rects[idx];
      if (src) {
        chopTarget = { x: src.x + src.w * 0.5, y: src.y + src.h * 0.45, t: 0.26 };
      }

      if (idx === seq[inputIdx]) {
        const fast = inputIdx > 0 && sinceLastTap < 0.42;
        sinceLastTap = 0;
        slotSprings[inputIdx].impulse(12);
        const railW = Math.min(440, ctx.w - 40);
        const railX = (ctx.w - railW) / 2;
        const stepW = railW / seqLen;
        if (src) {
          flyingItems.push({
            prop: items[idx].prop,
            sx: src.x + src.w * 0.5,
            sy: src.y + src.h * 0.45,
            ex: railX + stepW * (inputIdx + 0.5),
            ey: ctx.h * 0.34,
            t: 0,
            dur: 0.22,
          });
        }
        inputIdx++;
        ctx.sound.combo(inputIdx * 2 + (fast ? 2 : 0));
        ctx.juice.hitstop(0.025);
        ctx.juice.punch(0, -6, 0.04, 6);
        ctx.juice.burst(src ? src.x + src.w * 0.5 : ctx.w * 0.5, src ? src.y + src.h * 0.4 : ctx.h * 0.65, { count: 10, shape: 'star', colors: [items[idx].color, '#FFFFFF'], speed: 210, size: 10 });
        ctx.juice.popWord(fast ? `OISHII ×${inputIdx}!!` : 'YUM!!', ctx.w * 0.5, ctx.h * 0.45, fast ? ctx.palette.yellow : items[idx].color, 26);
        ctx.progress(35 + (inputIdx / seqLen) * 65);
        if (inputIdx >= seqLen) {
          done = true;
          won = true;
          phase = 'done';
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.24, { count: 26, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.mint, '#FFFFFF'], speed: 300, size: 13 });
          ctx.juice.popWord('5-STAR BENTO!! ★', ctx.w * 0.5, ctx.h * 0.42, ctx.palette.mint, 32);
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
        ctx.juice.popWord('WASABI BURN!!', ctx.w * 0.5, ctx.h * 0.45, ctx.palette.magenta, 34);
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
        if (chopTarget) {
          chopTarget.t -= dt;
          if (chopTarget.t <= 0) chopTarget = null;
        }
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
              flashTimers[litIdx] = stepDur * 0.68;
              tileSprings[litIdx].impulse(13);
              slotSprings[showIdx].impulse(14);
              const rects = getTileRects(ctx.w, ctx.h);
              if (rects[litIdx]) {
                chopTarget = { x: rects[litIdx].x + rects[litIdx].w * 0.5, y: rects[litIdx].y + rects[litIdx].h * 0.45, t: stepDur * 0.65 };
              }
              ctx.sound.combo((litIdx + 1) * 2);
              showIdx++;
              showTimer = stepDur;
              ctx.progress((showIdx / seqLen) * 35);
            } else {
              litIdx = -1;
              phase = 'input';
              sinceLastTap = 0;
              ctx.sound.pop(1.4);
              ctx.juice.popWord('SERVE IT!! 🥢', ctx.w * 0.5, ctx.h * 0.45, ctx.palette.mint, 30);
            }
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const barHorizonY = Math.round(h * 0.25);

        // 1. Warm Izakaya Shoji Screen Backdrop & Hanging Paper Lanterns (upper 25%)
        g.save();
        const wallGrad = g.createLinearGradient(0, 0, 0, barHorizonY);
        wallGrad.addColorStop(0, '#4A1D1F');
        wallGrad.addColorStop(1, '#7F2D28');
        g.fillStyle = wallGrad;
        g.fillRect(0, 0, w, barHorizonY + 12);

        // Warm glowing shoji lattice screen behind Chef Mochi
        const shojiW = Math.min(260, w * 0.72);
        const shojiX = (w - shojiW) * 0.5;
        g.fillStyle = '#FEF3C7';
        g.strokeStyle = '#5B2E16';
        g.lineWidth = 4;
        g.fillRect(shojiX, 10, shojiW, barHorizonY - 8);
        g.strokeRect(shojiX, 10, shojiW, barHorizonY - 8);
        g.lineWidth = 2.5;
        for (let gx = shojiX + 42; gx < shojiX + shojiW - 10; gx += 42) {
          g.beginPath(); g.moveTo(gx, 10); g.lineTo(gx, barHorizonY + 2); g.stroke();
        }
        g.beginPath(); g.moveTo(shojiX, barHorizonY * 0.52); g.lineTo(shojiX + shojiW, barHorizonY * 0.52); g.stroke();

        // Twin ribbed red izakaya paper lanterns with gold tassels + wooden sake shelves!
        for (const side of [-1, 1]) {
          const lx = side < 0 ? 30 : w - 30;
          const ly = 44 + Math.sin(t * 2.5 + side) * 2.5;
          const lGlow = g.createRadialGradient(lx, ly, 4, lx, ly, 42);
          lGlow.addColorStop(0, 'rgba(255, 224, 120, 0.65)');
          lGlow.addColorStop(1, 'rgba(255, 100, 60, 0)');
          g.fillStyle = lGlow;
          g.beginPath(); g.arc(lx, ly, 42, 0, Math.PI * 2); g.fill();
          // Hanging cord + gold tassel
          g.strokeStyle = '#FACC15';
          g.lineWidth = 2.5;
          g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, ly - 22); g.stroke();
          g.beginPath(); g.moveTo(lx, ly + 22); g.lineTo(lx, ly + 33); g.stroke();
          // Lantern body with ribs & golden belly stripe
          g.fillStyle = '#EF4444';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.ellipse(lx, ly, 16, 21, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.strokeStyle = 'rgba(18, 16, 26, 0.35)';
          g.lineWidth = 1.6;
          for (const ry of [-8, 0, 8]) {
            g.beginPath(); g.moveTo(lx - 14, ly + ry); g.lineTo(lx + 14, ly + ry); g.stroke();
          }
          g.fillStyle = '#FEF08A';
          g.fillRect(lx - 5, ly - 11, 10, 22);
          g.fillStyle = '#12101A';
          g.fillRect(lx - 9, ly - 23, 18, 5);
          g.fillRect(lx - 9, ly + 18, 18, 5);

          // Tiny wooden shelf with sake flask on outer dark wall
          const sx = side < 0 ? 6 : w - 42;
          const sy = barHorizonY - 26;
          g.fillStyle = '#5B2E16';
          g.fillRect(sx, sy, 36, 5);
          g.fillStyle = '#E0F2FE';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2;
          g.beginPath();
          g.roundRect(sx + 10, sy - 16, 12, 16, 4);
          g.fill();
          g.stroke();
          g.fillStyle = '#DC2626';
          g.fillRect(sx + 13, sy - 20, 6, 5);
        }

        // Chef Mochi seated naturally behind the hinoki sushi counter (sticker: false!)
        ctx.drawPuppet(g, 'capybara', won ? 'hyped' : done ? 'shocked' : phase === 'show' ? 'smug' : 'happy', w * 0.5, barHorizonY - 26, Math.min(118, w * 0.28), {
          bob: Math.sin(t * 5) * 3,
          armWave: phase === 'input' ? t * 8 : 0,
          sticker: false,
        });
        g.restore();

        // 2. 3/4 Perspective Honey-Cedar Sushi Bar Countertop!
        CINE.drawPerspectiveFloor(g, {
          x0: -20,
          x1: w + 20,
          topY: barHorizonY,
          botY: h,
          topInset: w * 0.08,
          vx: w * 0.5,
          vy: barHorizonY - h * 0.45,
          cols: 6,
          rows: 6,
          topColor: '#E5B475',
          botColor: '#B57A3D',
          seamColor: 'rgba(80, 42, 14, 0.22)',
          edgeLipH: 0,
        });

        // 3. Midground: 3/4 Wooden Geta Sushi Serving Board (replaces flat dark HUD bar!)
        const railW = Math.min(440, w - 36);
        const railX = (w - railW) * 0.5;
        const railY = Math.round(h * 0.285);
        const railH = Math.min(88, h * 0.145);

        g.save();
        // Grounded drop shadow + twin wooden geta board feet!
        CINE.drawGroundedShadow(g, w * 0.5, railY + railH + 10, railW * 0.48, 12, 0.3);
        g.fillStyle = '#7C431C';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.fillRect(railX + 26, railY + railH - 4, 22, 14);
        g.strokeRect(railX + 26, railY + railH - 4, 22, 14);
        g.fillRect(railX + railW - 48, railY + railH - 4, 22, 14);
        g.strokeRect(railX + railW - 48, railY + railH - 4, 22, 14);

        // Thick 3/4 bevel wooden geta plank top + front edge
        g.fillStyle = '#9A5726';
        g.beginPath();
        g.roundRect(railX, railY + 7, railW, railH, 12);
        g.fill();
        g.stroke();

        const getaGrad = g.createLinearGradient(0, railY, 0, railY + railH);
        getaGrad.addColorStop(0, '#F6D39C');
        getaGrad.addColorStop(1, '#DDA863');
        g.fillStyle = getaGrad;
        g.strokeStyle = phase === 'input' ? ctx.palette.mint : ctx.palette.ink;
        g.lineWidth = phase === 'input' ? 4.5 : 4;
        g.beginPath();
        g.roundRect(railX, railY, railW, railH - 4, 12);
        g.fill();
        g.stroke();

        // Recessed porcelain saucer slots on the geta board!
        const stepW = railW / seqLen;
        const iconSz = Math.min(44, Math.max(24, stepW * 0.68));
        for (let i = 0; i < seqLen; i++) {
          const cx = railX + stepW * (i + 0.5);
          const cy = railY + railH * 0.52;
          const revealed = (phase === 'show' && i < showIdx) || (phase !== 'show' && i < inputIdx);
          const activeShow = phase === 'show' && i === showIdx - 1;
          const nextInput = phase === 'input' && i === inputIdx;
          const ss = slotSprings[i].v;

          // Mini ceramic soy/sushi plate on geta plank
          g.fillStyle = activeShow ? '#FEF08A' : nextInput ? 'rgba(46, 232, 158, 0.35)' : 'rgba(24, 18, 36, 0.16)';
          g.strokeStyle = nextInput ? ctx.palette.mint : activeShow ? ctx.palette.yellow : 'rgba(18, 16, 26, 0.35)';
          g.lineWidth = nextInput || activeShow ? 3 : 2;
          g.beginPath();
          g.ellipse(cx, cy + 4, Math.min(26, stepW * 0.41), Math.min(18, railH * 0.32), 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          g.save();
          g.translate(cx, cy);
          g.scale(1 + (ss - 1) * 0.22, 1 + (ss - 1) * 0.22);
          if (revealed) {
            const it = items[seq[i]];
            ctx.drawProp(g, it.prop, 0, -2, iconSz, iconSz * 0.9, 0);
          } else {
            ctx.scenes.drawCelText(g, String(i + 1), 0, 4, Math.min(18, Math.max(13, stepW * 0.32)), nextInput ? ctx.palette.mint : '#6B4423');
          }
          g.restore();
        }
        g.restore();

        // 4. Foreground: Woven Green-and-Tan Bamboo Sushi Mat (Makisu) + 3/4 Glossy Vermilion Lacquer Bento Box!
        const rects = getTileRects(w, h);
        const boxPadX = Math.max(14, Math.round(w * 0.04));
        const boxX = boxPadX;
        const boxY = Math.round(h * 0.485);
        const boxW = w - boxPadX * 2;
        const boxH = Math.round(h * 0.475);

        g.save();
        // Woven bamboo mat slightly larger than lacquer box
        g.fillStyle = '#D9B97E';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(boxX - 8, boxY - 6, boxW + 16, boxH + 14, 10);
        g.fill();
        g.stroke();
        g.strokeStyle = 'rgba(120, 82, 34, 0.32)';
        g.lineWidth = 2;
        for (let my = boxY + 2; my < boxY + boxH + 6; my += 10) {
          g.beginPath(); g.moveTo(boxX - 6, my); g.lineTo(boxX + boxW + 6, my); g.stroke();
        }
        // Decorative green mat binding strings
        g.strokeStyle = '#15803D';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(boxX + 12, boxY - 5); g.lineTo(boxX + 12, boxY + boxH + 7);
        g.moveTo(boxX + boxW - 12, boxY - 5); g.lineTo(boxX + boxW - 12, boxY + boxH + 7);
        g.stroke();

        // 3/4 Extruded Thick Glossy Black & Vermilion Lacquer Bento Box Outer Wall!
        g.fillStyle = '#12101A';
        g.beginPath();
        g.roundRect(boxX + 4, boxY + 9, boxW, boxH, 18);
        g.fill();

        const lacGrad = g.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
        lacGrad.addColorStop(0, '#DC2626');
        lacGrad.addColorStop(1, '#7F1D1D');
        g.fillStyle = lacGrad;
        g.strokeStyle = phase === 'input' ? ctx.palette.mint : ctx.palette.ink;
        g.lineWidth = phase === 'input' ? 5 : 4.5;
        g.beginPath();
        g.roundRect(boxX, boxY, boxW, boxH, 18);
        g.fill();
        g.stroke();

        // Glossy top-left lacquer rim highlight
        g.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(boxX + 4, boxY + 4, boxW - 8, boxH - 8, 14);
        g.stroke();
        g.restore();

        // 4 Deep Recessed Glossy Bento Compartments (physical ceramic dishes + baran leaf underneath!)
        for (const r of rects) {
          const lit = flashTimers[r.idx] > 0;
          const ts = tileSprings[r.idx].v;
          const scale = 1 + (ts - 1) * 0.14;
          const rcx = r.x + r.w / 2;
          const rcy = r.y + r.h / 2;

          g.save();
          g.translate(rcx, rcy);
          g.scale(scale, scale);

          // Recessed lacquer compartment well with inner shadow depth!
          g.fillStyle = lit ? r.it.color : '#1E1428';
          g.strokeStyle = lit ? '#FFFFFF' : '#450A0A';
          g.lineWidth = lit ? 5 : 3.5;
          g.beginPath();
          g.roundRect(-r.w / 2, -r.h / 2, r.w, r.h, 13);
          g.fill();
          g.stroke();

          // Inner top depth lip shadow inside compartment
          if (!lit) {
            g.fillStyle = 'rgba(0, 0, 0, 0.38)';
            g.beginPath();
            g.roundRect(-r.w / 2 + 2, -r.h / 2 + 2, r.w - 4, 14, [10, 10, 0, 0]);
            g.fill();
          }

          // Physical ceramic dipping dish resting at the bottom of the lacquer well!
          g.fillStyle = lit ? '#FFFBEB' : '#2C223B';
          g.strokeStyle = lit ? '#FFFFFF' : r.it.color;
          g.lineWidth = 3.5;
          g.beginPath();
          g.ellipse(0, 10, r.w * 0.38, r.h * 0.25, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          // Subtle inner dish rim highlight
          g.strokeStyle = 'rgba(255, 255, 255, 0.22)';
          g.lineWidth = 1.8;
          g.beginPath();
          g.ellipse(0, 9, r.w * 0.29, r.h * 0.17, 0, 0, Math.PI * 2);
          g.stroke();

          // Decorative green baran leaf garnish tucked cleanly onto saucer edge
          g.fillStyle = '#16A34A';
          g.beginPath();
          g.roundRect(-r.w * 0.30, r.h * 0.21, r.w * 0.60, 7, 4);
          g.fill();

          // Grounded contact shadow under the sushi piece
          CINE.drawGroundedShadow(g, 0, 14, r.w * 0.24, 7, 0.28);

          // Giant glossy illustrated sushi/shrimp/onigiri/matcha resting inside the dish!
          const tileIcon = Math.min(r.w * 0.56, r.h * 0.64, 78);
          ctx.drawProp(g, r.it.prop, 0, -2, tileIcon, tileIcon * 0.9, lit ? 0.14 : 0);
          g.restore();
        }

        // Cute tiny wasabi & pickled ginger garnish resting on the center vermilion divider cross!
        if (w < 520) {
          const midX = boxX + boxW * 0.5;
          const midY = boxY + boxH * 0.5;
          g.save();
          g.fillStyle = '#4ADE80';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(midX - 5, midY - 2, 7, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.fillStyle = '#FDA4AF';
          g.beginPath();
          g.ellipse(midX + 6, midY + 3, 8, 5, 0.3, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }

        // Flying sushi props arcing from bento compartment onto Mochi's geta board!
        for (const fi of flyingItems) {
          const u = Math.min(1, fi.t / fi.dur);
          const ease = 1 - (1 - u) * (1 - u);
          const x = fi.sx + (fi.ex - fi.sx) * ease;
          const y = fi.sy + (fi.ey - fi.sy) * ease - Math.sin(u * Math.PI) * 56;
          ctx.drawProp(g, fi.prop, x, y, 44 * (1 - u * 0.2), 40 * (1 - u * 0.2), u * 0.4);
        }

        // 5. Animated Foreground Wooden Chopsticks extending cleanly OFF the bottom-right edge!
        const buttX = w + 54;
        const buttY = h + 68;
        const cx = chopTarget ? chopTarget.x : phase === 'input' ? w * 0.84 : w * 0.5;
        const cy = chopTarget ? chopTarget.y : phase === 'input' ? h * 0.47 + Math.sin(t * 7) * 5 : h * 0.34;
        g.save();
        g.lineCap = 'round';
        // Outer ink outline
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 11;
        g.beginPath();
        g.moveTo(buttX, buttY - 26); g.lineTo(cx + 8, cy - 8);
        g.moveTo(buttX + 10, buttY + 4); g.lineTo(cx + 3, cy + 6);
        g.stroke();
        // Warm bamboo inner shaft
        g.strokeStyle = '#F59E0B';
        g.lineWidth = 5;
        g.stroke();
        // Red lacquer decorative grip bands near bottom-right offscreen entrance
        const bandU = 0.78;
        g.strokeStyle = '#DC2626';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(cx + (buttX - cx) * bandU, cy + (buttY - 26 - cy) * bandU);
        g.lineTo(cx + (buttX - cx) * (bandU + 0.08), cy + (buttY - 26 - cy) * (bandU + 0.08));
        g.moveTo(cx + (buttX + 10 - cx) * bandU, cy + (buttY + 4 - cy) * bandU);
        g.lineTo(cx + (buttX + 10 - cx) * (bandU + 0.08), cy + (buttY + 4 - cy) * (bandU + 0.08));
        g.stroke();
        g.restore();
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
