import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 29: SILENCE THE BALCONY! ("SWAT HECKLES!")
 * Perspective: Dollhouse Diagonal Theater Cutaway — Gilded Box Seat #88 overhanging spotlighted opera stage.
 * Tap/slap the heckle bubbles mid-air (AVOID golden applause hearts!) before they tank ratings!
 * LVL 9-10 Kaizo twist: twin-box crossfire & fake golden-tinted "BOO?" bubbles!
 */
const scalingSpec = {
  id: 'heckler-mute',
  control: 'swat',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 4, 4, 5, 5, 6, 6, 7, 7, 8]),
      spawnInterval: DS.lerpLvl(l, 0.72, 0.25),
      projSpeedFrac: DS.lerpLvl(l, 0.26, 0.56),
      heartChance: l >= 3 ? DS.lerpLvl(l, 0.16, 0.30) : 0,
      twinBox: l >= 9,
      hitRRef: DS.lerpLvl(l, 64, 48),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.2 + p.goal * p.spawnInterval * 0.9;
  },
};

const INSULTS = ['BOO!!', 'BORING!', 'YAWN!', 'HOOK EM!', 'TERRIBLE!', 'SNOOZE!'];

export const hecklerMute = {
  id: 'heckler-mute',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let swatted = 0;
    let stars = 3;
    let done = false;
    let won = false;
    let spawnT = 0.12;
    let bubbles = [];
    let slapFx = null;
    const owlSpring = ctx.spring(1, 300, 12);

    const BUBBLE_HALF_W = 58;
    const BUBBLE_HALF_H = 26;

    function pushBubble(w, h, isHeart) {
      const fromRight = !p.twinBox || rng() > 0.45;
      const startX = fromRight ? w * 0.80 : w * 0.20;
      const startY = h * 0.28;
      const targetX = w * (0.28 + rng() * 0.44);
      const targetY = h * 0.86;
      const dx = targetX - startX;
      const dy = targetY - startY;
      const mag = Math.max(1, Math.hypot(dx, dy));
      const spd = Math.max(w, h) * p.projSpeedFrac;
      bubbles.push({
        id: Math.floor(rng() * 1e9),
        x: startX,
        y: startY,
        vx: (dx / mag) * spd,
        vy: (dy / mag) * spd,
        fromRight,
        isHeart,
        fakeGold: !isHeart && p.twinBox && rng() < 0.35,
        text: isHeart ? '★ LOVE!' : INSULTS[Math.floor(rng() * INSULTS.length)],
        wobble: rng() * 6.28,
      });
      if (!isHeart) ctx.sound.crowdBoo();
    }

    function spawnBubble(w, h) {
      pushBubble(w, h, false);
      if (rng() < p.heartChance && bubbles.filter((b) => b.isHeart).length < 2) {
        pushBubble(w, h, true);
      }
    }

    function swatAt(x, y) {
      if (done) return;
      const scale = Math.max(0.78, DS.viewportScale(ctx.w, ctx.h).s);
      const rectPad = 16 * scale;

      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        if (b.isHeart) continue;
        if (Math.abs(x - b.x) <= BUBBLE_HALF_W + rectPad && Math.abs(y - b.y) <= BUBBLE_HALF_H + rectPad) {
          bubbles.splice(i, 1);
          swatted++;
          slapFx = { x: b.x, y: b.y, t: 0.22 };
          owlSpring.impulse(7);
          ctx.sound.slap();
          ctx.sound.combo(swatted);
          ctx.juice.hitstop(0.03);
          ctx.juice.punch(0, -6, 0.04, 7);
          ctx.juice.burst(b.x, b.y, { count: 12, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.cyan, ctx.palette.magenta], speed: 240, size: 11 });
          ctx.juice.popWord('QUIET!!', b.x, b.y - 18, ctx.palette.mint, 26);
          ctx.progress((swatted / p.goal) * 100);
          if (swatted >= p.goal) {
            done = true;
            won = true;
            ctx.sound.trumpetFanfare();
            ctx.juice.mangaFlash(3, ctx.palette.mint);
            ctx.juice.popWord('BALCONY SILENCED!!', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.yellow, 32);
            ctx.complete(true, 145);
          }
          return;
        }
      }

      const heartR = 34 * scale;
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        if (!b.isHeart) continue;
        if (Math.hypot(x - b.x, y - b.y) <= heartR) {
          bubbles.splice(i, 1);
          done = true;
          won = false;
          ctx.sound.bonk();
          ctx.juice.mangaFlash(2, ctx.palette.magenta);
          ctx.juice.popWord('SLAPPED A FAN!!', b.x, b.y, ctx.palette.magenta, 30);
          ctx.complete(false, 0);
          return;
        }
      }
    }

    return {
      _debugState: () => ({ bubbles, swatted, stars, goal: p.goal, done, won }),
      onPointerDown(x, y) { swatAt(x, y); },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          const target = [...bubbles].sort((a, b) => b.y - a.y)[0];
          if (target) swatAt(target.x, target.y);
        }
      },
      update(dt, _t, w, h) {
        owlSpring.step(dt);
        if (slapFx) {
          slapFx.t -= dt;
          if (slapFx.t <= 0) slapFx = null;
        }
        if (done) return;
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnBubble(w, h);
          spawnT = p.spawnInterval;
        }
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.y > h * 0.88) {
            bubbles.splice(i, 1);
            if (!b.isHeart) {
              stars = Math.max(0, stars - 1);
              ctx.sound.bonk();
              ctx.juice.punch(0, 10, 0.06, 10);
              ctx.juice.popWord(stars > 0 ? `★ LOST! (${stars}/3)` : 'RATINGS TANKED!!', w * 0.5, h * 0.70, ctx.palette.magenta, 25);
              if (stars <= 0) {
                done = true;
                won = false;
                ctx.sound.fail();
                ctx.juice.mangaFlash(2, ctx.palette.magenta);
                ctx.juice.popWord('SHOW CANCELLED!!', w * 0.5, h * 0.5, ctx.palette.magenta, 34);
                ctx.complete(false, 0);
                return;
              }
            }
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;

        // 1. GRAND OPERA HOUSE INTERIOR CUTAWAY BACKDROP
        g.save();
        const wallGrad = g.createLinearGradient(0, 0, 0, h * 0.78);
        wallGrad.addColorStop(0, '#1D091D');
        wallGrad.addColorStop(0.5, '#4A1030');
        wallGrad.addColorStop(1, '#290B24');
        g.fillStyle = wallGrad;
        g.fillRect(0, 0, w, h);

        // Damask architectural wallpaper paneling & gilded moldings
        g.strokeStyle = 'rgba(255, 210, 110, 0.14)';
        g.lineWidth = 2;
        for (let px = 28; px < w; px += 52) {
          g.beginPath();
          g.moveTo(px, 0);
          g.lineTo(px, h * 0.75);
          g.stroke();
        }
        // Receding velvet theater orchestra arches with brass wall sconces & plush balcony trim!
        for (let a = 0; a < 3; a++) {
          const ax = w * (0.2 + a * 0.3);
          g.fillStyle = 'rgba(20, 6, 24, 0.52)';
          g.strokeStyle = 'rgba(250, 204, 21, 0.28)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(ax, h * 0.56, 46, Math.PI, 0);
          g.lineTo(ax + 46, h * 0.74);
          g.lineTo(ax - 46, h * 0.74);
          g.closePath();
          g.fill();
          g.stroke();
          // Warm golden sconce glow flanking arches
          const scX = ax - 46;
          const scY = h * 0.56;
          g.fillStyle = 'rgba(253, 224, 71, 0.16)';
          g.beginPath();
          g.arc(scX, scY, 18, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#FDE047';
          g.strokeStyle = INK;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(scX, scY, 5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        // Draped left-edge crimson velvet opera house wing curtain for framing depth!
        if (!p.twinBox) {
          g.fillStyle = '#7A0D32';
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(42, 0);
          g.quadraticCurveTo(32, h * 0.34, 18, h * 0.74);
          g.lineTo(0, h * 0.74);
          g.closePath();
          g.fill();
          g.stroke();
          // Gold velvet curtain tieback cord
          g.strokeStyle = '#FACC15';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(0, h * 0.42);
          g.quadraticCurveTo(20, h * 0.44, 29, h * 0.40);
          g.stroke();
        }
        // Ornate Multi-Tier Crystal Opera Chandelier (hangs cleanly beneath marquee!)
        const chX = p.twinBox ? w * 0.5 : w * 0.36;
        const chY = h * 0.17;
        g.strokeStyle = '#D4AF37';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(chX, 52);
        g.lineTo(chX, chY);
        g.stroke();
        g.fillStyle = 'rgba(255, 232, 130, 0.22)';
        g.beginPath();
        g.arc(chX, chY + 10, 48, 0, Math.PI * 2);
        g.fill();
        // Curved brass chandelier arms & glowing candle bulbs
        g.strokeStyle = '#FACC15';
        g.lineWidth = 3;
        for (const side of [-1, 1]) {
          g.beginPath();
          g.moveTo(chX, chY + 4);
          g.quadraticCurveTo(chX + side * 22, chY + 20, chX + side * 34, chY + 4);
          g.stroke();
          g.beginPath();
          g.moveTo(chX, chY + 8);
          g.quadraticCurveTo(chX + side * 12, chY + 24, chX + side * 18, chY + 12);
          g.stroke();
        }
        // Crystal bead garlands & lower teardrop finial
        g.fillStyle = '#E0F2FE';
        g.strokeStyle = INK;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(chX - 7, chY + 14);
        g.lineTo(chX + 7, chY + 14);
        g.lineTo(chX, chY + 30);
        g.closePath();
        g.fill();
        g.stroke();
        // 5 glowing white-gold chandelier candles
        for (const [cxOff, cyOff] of [[-34, 0], [-18, 8], [0, -2], [18, 8], [34, 0]]) {
          g.fillStyle = '#FFFBEB';
          g.strokeStyle = INK;
          g.lineWidth = 1.8;
          g.beginPath();
          g.arc(chX + cxOff, chY + cyOff, 4.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();

        // 2. PERSPECTIVE WOODEN OPERA STAGE BELOW + VOLUMETRIC GOLDEN SPOTLIGHT ON ALFONSO!
        const stageTop = h * 0.73;
        g.fillStyle = '#4B2412';
        g.fillRect(0, stageTop, w, h - stageTop);
        CINE.drawPerspectiveFloor(g, {
          x0: -50,
          x1: w + 50,
          topY: stageTop,
          botY: h - 22,
          topInset: 40,
          cols: 7,
          rows: 4,
          topColor: '#BA7236',
          botColor: '#7A3E18',
          seamColor: 'rgba(18, 12, 24, 0.35)',
          edgeColor: '#3A190C',
          edgeLipH: 24,
        });

        // Radiant diagonal golden stage spotlight onto Alfonso's podium
        g.save();
        const spot = g.createLinearGradient(w * 0.28, 0, w * 0.5, h * 0.86);
        spot.addColorStop(0, 'rgba(255, 244, 170, 0.28)');
        spot.addColorStop(0.75, 'rgba(255, 224, 90, 0.14)');
        spot.addColorStop(1, 'rgba(255, 224, 90, 0.0)');
        g.fillStyle = spot;
        g.beginPath();
        g.moveTo(w * 0.22, 0);
        g.lineTo(w * 0.42, 0);
        g.lineTo(w * 0.74, h * 0.88);
        g.lineTo(w * 0.26, h * 0.88);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(255, 240, 145, 0.28)';
        g.beginPath();
        g.ellipse(w * 0.5, h * 0.85, 78, 16, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // 3. ARCHITECTURAL DOLLHOUSE CUTAWAY: GILDED BOX SEAT #88 BALCONY!
        const drawBoxCutaway = (bx, isRight) => {
          const boxW = Math.min(134, w * 0.36);
          const x0 = isRight ? w - boxW : 0;
          const deckY = h * 0.29;
          g.save();
          // Recessed plush velvet alcove behind Grump & Hoot
          g.fillStyle = '#2B081B';
          g.strokeStyle = INK;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(x0 - (isRight ? 0 : 12), h * 0.08, boxW + 12, deckY - h * 0.08 + 6, 14);
          g.fill();
          g.stroke();

          // Draped crimson velvet box curtains framing alcove
          g.fillStyle = '#9D174D';
          g.beginPath();
          g.moveTo(x0, h * 0.08);
          g.lineTo(x0 + boxW, h * 0.08);
          g.lineTo(x0 + boxW, h * 0.14);
          g.quadraticCurveTo(x0 + boxW * 0.5, h * 0.18, x0, h * 0.14);
          g.closePath();
          g.fill();
          g.stroke();

          // Grump/Hoot Owl leaning out over the box rail (sticker: false, behind parapet!)
          ctx.drawPuppet(g, 'owl', won ? 'shocked' : 'smug', bx, deckY - 22, 86, {
            flipX: isRight,
            sx: 1 + (owlSpring.v - 1) * 0.12,
            armWave: t * 12,
            sticker: false,
          });

          // Plush red velvet railing + gilded carved balustrade front
          g.fillStyle = '#7F1238';
          g.strokeStyle = INK;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(x0 - (isRight ? 0 : 12), deckY - 10, boxW + 12, 34, 8);
          g.fill();
          g.stroke();
          // Gold trim molding + rail cushion
          g.fillStyle = '#FACC15';
          g.fillRect(x0 - (isRight ? 0 : 10), deckY - 12, boxW + 10, 9);
          g.strokeRect(x0 - (isRight ? 0 : 10), deckY - 12, boxW + 10, 9);

          // Exposed architectural timber cutaway floor slab underneath balcony!
          CINE.drawCutawaySlab(g, x0 - (isRight ? 0 : 10), deckY + 22, boxW + 10, 18, {
            topColor: '#D4AF37',
            beamColor: '#5B2A18',
            joistColor: '#3B190C',
          });

          // Brass BOX #88 plaque
          g.fillStyle = '#1E1128';
          g.strokeStyle = '#FACC15';
          g.lineWidth = 2.5;
          g.beginPath();
          g.roundRect(bx - 34, deckY + 1, 68, 18, 5);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, 'BOX #88', bx, deckY + 10.5, 10.5, '#FDE047', 'center');
          g.restore();
        };
        drawBoxCutaway(w - Math.min(68, w * 0.18), true);
        if (p.twinBox) drawBoxCutaway(Math.min(68, w * 0.18), false);

        // 4. ALFONSO ON STAGE BEHIND ORNATE BROADCAST PODIUM + FOOTLIGHTS!
        CINE.drawGroundedShadow(g, w * 0.5, h * 0.87, 50, 12, 0.42);
        ctx.drawPuppet(g, 'alpaca', won ? 'hyped' : done ? 'shocked' : 'panic', w * 0.5, h * 0.79, Math.min(108, w * 0.25), {
          armWave: t * 10,
          sticker: false,
        });
        g.save();
        const podX = w * 0.5;
        const podY = h * 0.84;
        g.fillStyle = '#6B2D16';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(podX - 30, podY);
        g.lineTo(podX + 30, podY);
        g.lineTo(podX + 24, podY + 42);
        g.lineTo(podX - 24, podY + 42);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = '#B46930';
        g.beginPath();
        g.roundRect(podX - 36, podY - 6, 72, 11, 4);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(g, '88', podX, podY + 21, 13, '#FDE047', 'center');
        g.strokeStyle = '#CBD5E1';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(podX + 18, podY - 6);
        g.quadraticCurveTo(podX + 22, podY - 24, podX + 8, podY - 26);
        g.stroke();
        g.fillStyle = '#E2E8F0';
        g.strokeStyle = INK;
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(podX + 6, podY - 26, 6, 4.5, -0.3, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // Foreground Velvet Orchestra Rail & Glowing Footlights along bottom edge
        g.save();
        for (let f = 0; f < 7; f++) {
          const fx = w * (0.08 + f * 0.14);
          const fy = h - 14;
          g.fillStyle = '#475569';
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(fx, fy, 11, Math.PI, 0);
          g.fill();
          g.stroke();
          g.fillStyle = '#FEF08A';
          g.beginPath();
          g.arc(fx, fy - 2, 5.5, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();

        // 5. DIEGETIC GILDED PROSCENIUM MARQUEE HEADER (CHASE BULBS + 3-STAR RATINGS HP + SWAT PIPS!)
        g.save();
        const mqW = Math.min(244, w * 0.66);
        const mqH = 44;
        const mqX = p.twinBox ? (w - mqW) * 0.5 : 14;
        const mqY = 8;
        g.fillStyle = '#2A0B24';
        g.strokeStyle = '#FACC15';
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(mqX, mqY, mqW, mqH, 10);
        g.fill();
        g.stroke();
        // Warm Broadway chase bulbs along top/bottom trim of marquee!
        for (let b = 0; b < 8; b++) {
          const bx = mqX + 16 + b * ((mqW - 32) / 7);
          const lit = (b + Math.floor(t * 5)) % 2 === 0;
          g.fillStyle = lit ? '#FEF08A' : '#92400E';
          g.beginPath();
          g.arc(bx, mqY + 2, 2.6, 0, Math.PI * 2);
          g.arc(bx, mqY + mqH - 2, 2.6, 0, Math.PI * 2);
          g.fill();
        }

        // Left half of marquee: 3 giant glowing Rating Stars (HP!)
        for (let s = 0; s < 3; s++) {
          const sx = mqX + 26 + s * 28;
          const sy = mqY + 23;
          const alive = s < stars;
          ctx.scenes.drawCelText(g, alive ? '★' : '☆', sx, sy, 22, alive ? '#FDE047' : '#4C3058', 'center');
        }
        g.strokeStyle = 'rgba(250, 204, 21, 0.45)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(mqX + 106, mqY + 8);
        g.lineTo(mqX + 106, mqY + mqH - 8);
        g.stroke();
        const bulbSpace = mqW - 124;
        const bGap = Math.min(20, bulbSpace / Math.max(1, p.goal));
        const bStart = mqX + 115 + (bulbSpace - (p.goal - 1) * bGap) * 0.5;
        for (let i = 0; i < p.goal; i++) {
          const lit = i < swatted;
          g.fillStyle = lit ? ctx.palette.mint : '#1A0A22';
          g.strokeStyle = lit ? '#FFFFFF' : '#7E5A8A';
          g.lineWidth = 2;
          g.beginPath();
          g.arc(bStart + i * bGap, mqY + 22, 6, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();

        // 6. ARCING COMIC HECKLE BUBBLES & GOLDEN APPLAUSE HEARTS!
        for (const b of bubbles) {
          if (b.isHeart) {
            g.save();
            // Warm radiant fan-love halo so players instantly spare golden hearts!
            g.fillStyle = 'rgba(255, 224, 51, 0.25)';
            g.beginPath();
            g.arc(b.x, b.y, 40 + Math.sin(t * 9) * 3, 0, Math.PI * 2);
            g.fill();
            ctx.drawProp(g, 'applauseHeart', b.x, b.y, 64, 64, Math.sin(t * 8 + b.wobble) * 0.15);
            g.restore();
          } else {
            g.save();
            g.translate(b.x, b.y);
            g.rotate(Math.sin(t * 10 + b.wobble) * 0.08);
            const hw = BUBBLE_HALF_W;
            const hh = BUBBLE_HALF_H;
            const tailSide = b.fromRight ? 1 : -1;

            g.fillStyle = 'rgba(12, 6, 22, 0.65)';
            g.beginPath();
            g.roundRect(-hw + 5, -hh + 6, hw * 2, hh * 2, 15);
            g.fill();

            g.fillStyle = b.fakeGold ? '#FFF1B8' : '#FFFFFF';
            g.strokeStyle = INK;
            g.lineWidth = 4.5;
            g.beginPath();
            g.moveTo(tailSide * (hw * 0.35), -hh + 3);
            g.lineTo(tailSide * (hw * 0.68), -hh - 14);
            g.lineTo(tailSide * (hw * 0.62), -hh + 5);
            g.closePath();
            g.fill();
            g.stroke();

            g.fillStyle = b.fakeGold ? '#FFF1B8' : '#FFFFFF';
            g.strokeStyle = INK;
            g.lineWidth = 4.5;
            g.beginPath();
            g.roundRect(-hw, -hh, hw * 2, hh * 2, 15);
            g.fill();
            g.stroke();

            g.strokeStyle = b.fakeGold ? '#FF9F1C' : '#FF2E88';
            g.lineWidth = 2.5;
            g.beginPath();
            g.roundRect(-hw + 5, -hh + 5, hw * 2 - 10, hh * 2 - 10, 10);
            g.stroke();

            g.fillStyle = b.fakeGold ? '#5A2B00' : '#C90D4A';
            g.font = '900 17px "Fredoka", "Nunito", system-ui, sans-serif';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(b.text, 0, 1);
            g.restore();
          }
        }

        // Crisp comic slap starburst impact when player swats an insult!
        if (slapFx) {
          const f = slapFx.t / 0.22;
          g.save();
          g.translate(slapFx.x, slapFx.y);
          g.globalAlpha = f;
          g.fillStyle = '#FFE033';
          g.strokeStyle = INK;
          g.lineWidth = 3;
          g.beginPath();
          for (let k = 0; k < 12; k++) {
            const a = (k * Math.PI) / 6;
            const r = (k % 2 === 0 ? 44 : 22) * (1.25 - f * 0.25);
            if (k === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          g.closePath();
          g.fill();
          g.stroke();
          g.restore();
        }

        if (stars <= 1 && !won) {
          CINE.drawDangerVignette(g, w, h, 0.55, '255, 46, 136');
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(swatted >= p.goal && stars > 0, 0);
        }
      },
      destroy() {},
    };
  },
};
