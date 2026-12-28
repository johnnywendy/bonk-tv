import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 14: NOODLE TUG-O-WAR! ("SLURP WAR!")
 * PERSPECTIVE: ISOMETRIC / TABLETOP DIORAMA (3/4 Midnight Ramen Bar Showdown!)
 * Mochi (YOU, left) vs Greedy Pidge (right) brace across a 3/4 lacquered cedar ramen bar
 * over twin steaming ceramic bowls & one legendary golden noodle. Alternate the foreground
 * left/right wooden chopstick paddles — and FREEZE whenever Pidge slams glowing crimson wings!
 */
const scalingSpec = {
  id: 'noodle-tug',
  control: 'tug-mash',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      rivalPull: DS.lerpLvl(l, 0.12, 0.34),
      altBonus: DS.lerpLvl(l, 0.095, 0.074),
      sameBonus: DS.lerpLvl(l, 0.045, 0.018),
      surgeAmp: l >= 8 ? 0.10 : 0,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.42 / Math.max(0.15, p.altBonus * 7 - p.rivalPull);
  },
};

export const noodleTug = {
  id: 'noodle-tug',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let tug = 0.5; // 0 = Mochi wins (left), 1 = Pidge wins (right)
    let nextSide = 'left';
    let done = false;
    let won = false;
    let slurpCount = 0;
    let braceState = 'open'; // open | warn | brace
    let braceTimer = 1.05 + rng() * 0.45;
    let counterBoostT = 0;
    let braceStrikes = 0;
    const mochiSpring = ctx.spring(1, 320, 12);
    const pidgeSpring = ctx.spring(1, 320, 12);
    const paddleSprings = { left: ctx.spring(1, 380, 12), right: ctx.spring(1, 380, 12) };

    function pull(side) {
      if (done) return;
      paddleSprings[side]?.impulse(10);
      if (braceState === 'brace') {
        braceStrikes += 1;
        tug = Math.min(0.90, tug + 0.14);
        pidgeSpring.impulse(8);
        mochiSpring.impulse(-6);
        ctx.sound.bonk();
        ctx.juice.punch(12, 0, 0.05, 10);
        ctx.juice.popWord(braceStrikes >= 2 ? 'SNAP!!' : 'RED BRACE!!', ctx.w * 0.5, ctx.h * 0.4, ctx.palette.magenta, 30);
        if (braceStrikes >= 3) {
          done = true;
          won = false;
          ctx.complete(false, 0);
        }
        return;
      }

      const mult = counterBoostT > 0 ? 1.45 : 1.0;
      const bonus = (side === nextSide ? pCfg.altBonus : pCfg.sameBonus) * mult;
      nextSide = side === 'left' ? 'right' : 'left';
      tug = Math.max(0, tug - bonus);
      slurpCount++;
      mochiSpring.impulse(7);
      pidgeSpring.impulse(-4);
      ctx.sound.combo(Math.min(10, slurpCount));
      ctx.juice.punch(-7, 0, 0.03, 5);
      ctx.juice.popWord(
        counterBoostT > 0 ? 'MEGA SLURP!!' : slurpCount % 2 === 0 ? 'SLURP!' : 'YOINK!',
        ctx.w * (0.28 + tug * 0.44),
        ctx.h * 0.42,
        counterBoostT > 0 ? ctx.palette.cyan : ctx.palette.yellow,
        26
      );
      ctx.progress(Math.round((1 - tug) * 100));

      if (tug <= 0.08) {
        done = true;
        won = true;
        ctx.sound.airhorn();
        ctx.juice.mangaFlash(3, ctx.palette.yellow);
        ctx.juice.popWord('VACUUM SLURP!! 🍜', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.mint, 36);
        ctx.complete(true, 130);
      }
    }

    function drawRamenBowl(g, bx, by, r, accent, t) {
      CINE.drawGroundedShadow(g, bx, by + r * 0.48, r * 1.08, r * 0.36, 0.38);
      g.save();
      g.translate(bx, by);
      // Ceramic bowl lower body
      g.fillStyle = accent;
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI);
      g.closePath();
      g.fill();
      g.stroke();
      // Gold key rim band
      g.strokeStyle = '#FDE047';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, 2, r * 0.86, 0.2, Math.PI - 0.2);
      g.stroke();
      // Rich miso broth ellipse
      g.fillStyle = '#D97706';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 4;
      g.beginPath();
      g.ellipse(0, 0, r, r * 0.34, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      // Crisp roasted nori seaweed sheet tucked on back rim
      g.fillStyle = '#14532D';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 2.5;
      g.beginPath();
      g.roundRect(-r * 0.72, -r * 0.42, r * 0.42, r * 0.34, 3);
      g.fill();
      g.stroke();
      // Half-boiled Ajitama ramen egg + green scallion rings floating in broth!
      g.fillStyle = '#FFFBEB';
      g.beginPath();
      g.ellipse(r * 0.32, -1, r * 0.24, r * 0.14, 0.1, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#F97316';
      g.beginPath();
      g.arc(r * 0.33, -1, r * 0.1, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#4ADE80';
      for (const [gx, gy] of [[-r * 0.12, 3], [0, -3], [r * 0.05, 5]]) {
        g.beginPath(); g.arc(gx, gy, 3.2, 0, Math.PI * 2); g.fill();
      }
      // Rising cartoon steam wisps
      g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      g.lineWidth = 3;
      g.lineCap = 'round';
      for (const sx of [-r * 0.35, r * 0.35]) {
        g.beginPath();
        g.moveTo(sx, -r * 0.35);
        g.quadraticCurveTo(sx + Math.sin(t * 4 + sx) * 7, -r * 0.9, sx - 2, -r * 1.35);
        g.stroke();
      }
      g.restore();
    }

    return {
      _debugState: () => ({ tug, nextSide, braceState, counterBoostT, done, won }),
      onPointerDown(x) {
        pull(x < ctx.w * 0.5 ? 'left' : 'right');
      },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') pull('left');
        else if (code === 'ArrowRight' || code === 'KeyD') pull('right');
        else if (code === 'Space') pull(nextSide);
      },
      update(dt, t) {
        mochiSpring.step(dt);
        pidgeSpring.step(dt);
        paddleSprings.left.step(dt);
        paddleSprings.right.step(dt);
        if (done) return;
        if (counterBoostT > 0) counterBoostT = Math.max(0, counterBoostT - dt);

        braceTimer -= dt;
        if (braceTimer <= 0) {
          if (braceState === 'open') {
            braceState = 'warn';
            braceTimer = 0.48;
            ctx.sound.pop(0.7);
          } else if (braceState === 'warn') {
            if (ctx.difficulty >= 7 && rng() < 0.25) {
              braceState = 'open';
              braceTimer = 1.1;
              ctx.juice.popWord('FAKE!!', ctx.w * 0.72, ctx.h * 0.34, ctx.palette.cyan, 22);
            } else {
              braceState = 'brace';
              braceTimer = 0.58;
              pidgeSpring.impulse(7);
              ctx.sound.buzzer?.();
            }
          } else {
            braceState = 'open';
            braceTimer = 1.25 + rng() * 0.45;
            counterBoostT = 0.65;
            ctx.juice.popWord('SLURP NOW!! ⚡', ctx.w * 0.5, ctx.h * 0.36, ctx.palette.mint, 24);
          }
        }

        const rivalPull =
          (braceState === 'brace' ? pCfg.rivalPull * 0.35 : pCfg.rivalPull) +
          (pCfg.surgeAmp > 0 ? Math.max(0, Math.sin(t * 5.5)) * pCfg.surgeAmp : 0);
        tug = Math.min(0.95, tug + rivalPull * dt);
        ctx.progress(Math.max(0, Math.round((1 - tug) * 100)));
        if (tug >= 0.92) {
          done = true;
          won = false;
          ctx.sound.bonk();
          ctx.juice.popWord('STOLEN!!', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.magenta, 32);
          ctx.complete(false, 0);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const barY = Math.round(h * 0.46);
        const isBrace = braceState === 'brace';
        const isWarn = braceState === 'warn';

        // 1. Richly Lit Midnight Ramen Yatai Interior (eliminates empty upper void!)
        g.save();
        const wallGrad = g.createLinearGradient(0, 0, 0, barY);
        wallGrad.addColorStop(0, isBrace ? '#450A1F' : '#2C1426');
        wallGrad.addColorStop(1, isBrace ? '#7F1D3A' : '#4C2135');
        g.fillStyle = wallGrad;
        g.fillRect(0, 0, w, barY + 14);

        // Vertical dark wood paneling slats on back wall
        g.strokeStyle = 'rgba(18, 10, 18, 0.35)';
        g.lineWidth = 2;
        for (let sx = 24; sx < w; sx += 32) {
          g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx, barY); g.stroke();
        }

        // Warm Golden Backlit Ramen Kitchen Pass-Through Window centered behind the fighters!
        const kWinW = Math.min(248, w * 0.64);
        const kWinH = Math.max(94, barY - 102);
        const kWinX = (w - kWinW) * 0.5;
        const kWinY = 74;
        const winGrad = g.createLinearGradient(0, kWinY, 0, kWinY + kWinH);
        winGrad.addColorStop(0, isBrace ? '#FCA5A5' : '#FEF3C7');
        winGrad.addColorStop(1, isBrace ? '#EF4444' : '#F59E0B');
        g.fillStyle = winGrad;
        g.strokeStyle = '#3D1A0B';
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(kWinX, kWinY, kWinW, kWinH, 8);
        g.fill();
        g.stroke();

        // Silhouetted hanging wooden menu slats inside the glowing kitchen window!
        const plaqueW = 24;
        const plaqueGap = 36;
        for (let px = kWinX + 18; px < kWinX + kWinW - 26; px += plaqueGap) {
          g.fillStyle = '#FEFCE8';
          g.strokeStyle = '#5B2E16';
          g.lineWidth = 2.5;
          g.fillRect(px, kWinY + 10, plaqueW, 44);
          g.strokeRect(px, kWinY + 10, plaqueW, 44);
          // Stylized red & ink brushstroke menu bars
          g.fillStyle = '#B91C1C';
          g.fillRect(px + 9, kWinY + 16, 6, 8);
          g.fillStyle = '#1E1B2E';
          g.fillRect(px + 6, kWinY + 28, 12, 4);
          g.fillRect(px + 8, kWinY + 36, 8, 10);
        }
        // Soft steam clouds drifting across the warm kitchen pass-through!
        g.fillStyle = 'rgba(255, 255, 255, 0.28)';
        for (let sc = 0; sc < 4; sc++) {
          const cx = kWinX + 34 + sc * (kWinW * 0.24) + Math.sin(t * 2 + sc) * 8;
          const cy = kWinY + kWinH - 14 - ((t * 14 + sc * 18) % 28);
          g.beginPath();
          g.arc(cx, cy, 16, 0, Math.PI * 2);
          g.fill();
        }

        // Twin glowing red ribbed Chochin lanterns hanging from left & right walls!
        for (const side of [-1, 1]) {
          const lx = side < 0 ? 32 : w - 32;
          const ly = 104 + Math.sin(t * 2.6 + side) * 3;
          const lGlow = g.createRadialGradient(lx, ly, 4, lx, ly, 46);
          lGlow.addColorStop(0, 'rgba(255, 224, 120, 0.65)');
          lGlow.addColorStop(1, 'rgba(255, 80, 40, 0)');
          g.fillStyle = lGlow;
          g.beginPath(); g.arc(lx, ly, 46, 0, Math.PI * 2); g.fill();
          g.strokeStyle = '#FACC15';
          g.lineWidth = 2.5;
          g.beginPath(); g.moveTo(lx, 46); g.lineTo(lx, ly - 24); g.stroke();
          g.beginPath(); g.moveTo(lx, ly + 24); g.lineTo(lx, ly + 36); g.stroke();
          g.fillStyle = '#EF4444';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.ellipse(lx, ly, 18, 24, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.fillStyle = '#FEF08A';
          g.fillRect(lx - 5, ly - 12, 10, 24);
          g.fillStyle = '#12101A';
          g.fillRect(lx - 10, ly - 25, 20, 5);
          g.fillRect(lx - 10, ly + 20, 20, 5);
        }

        // Hanging indigo/crimson Japanese Noren curtain flaps across top!
        const flaps = 4;
        const flapW = w / flaps;
        for (let f = 0; f < flaps; f++) {
          const sway = Math.sin(t * 2.4 + f) * 2.5;
          g.fillStyle = isBrace ? '#991B1B' : f % 2 === 0 ? '#1E3A8A' : '#1D4ED8';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.roundRect(f * flapW + 4, -4, flapW - 8, 56 + sway, [0, 0, 10, 10]);
          g.fill();
          g.stroke();
          // Golden ramen bowl crest circle on each noren panel
          g.strokeStyle = 'rgba(255, 224, 51, 0.65)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(f * flapW + flapW * 0.5, 28 + sway * 0.5, 13, 0, Math.PI * 2);
          g.stroke();
        }
        g.restore();

        // 2. Characters Seated Naturally BEHIND the 3/4 Ramen Counter!
        const leftX = w * 0.21;
        const rightX = w * 0.79;
        const pSize = Math.min(144, w * 0.32);
        const charY = barY - 24;

        // Mochi (YOU) on left leaning back hard as you slurp!
        const ms = mochiSpring.v;
        ctx.drawPuppet(g, 'capybara', won ? 'hyped' : done ? 'shocked' : 'panic', leftX, charY, pSize, {
          rot: -0.18 - (1 - tug) * 0.1,
          sx: 1 + (ms - 1) * 0.14,
          sy: 1 - (ms - 1) * 0.1,
          armWave: t * 18,
          sticker: false,
        });
        // Crisp cyan "▼ YOU" triangle marker over Mochi
        ctx.scenes.drawComicPill(g, '▼ YOU', leftX, charY - pSize * 0.56, '#06B6D4', '#FFFFFF', 10, 0);

        // Pidge (Rival) on right — puffs up with glowing amber/crimson shockwaves on Brace!
        if (isBrace || isWarn) {
          g.save();
          const rad = pSize * 0.62 + Math.sin(t * 28) * 6;
          g.fillStyle = isBrace ? 'rgba(239, 68, 68, 0.34)' : 'rgba(255, 224, 51, 0.22)';
          g.strokeStyle = isBrace ? '#EF4444' : ctx.palette.yellow;
          g.lineWidth = isBrace ? 7 : 4;
          g.beginPath();
          g.arc(rightX, charY, rad, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }
        const ps = pidgeSpring.v;
        ctx.drawPuppet(g, 'pigeon', won ? 'shocked' : isBrace ? 'angry' : 'smug', rightX, charY, pSize, {
          flipX: true,
          rot: isBrace ? 0.26 : 0.14,
          sx: (isBrace ? 1.18 : 1) + (ps - 1) * 0.1,
          sy: 1 - (ps - 1) * 0.08,
          armWave: isBrace ? 0 : t * 18,
          sticker: false,
        });

        // 3. 3/4 Perspective Lacquered Cedar Ramen Bar Countertop!
        CINE.drawPerspectiveFloor(g, {
          x0: -24,
          x1: w + 24,
          topY: barY,
          botY: h - 10,
          topInset: w * 0.11,
          vx: w * 0.5,
          vy: barY - h * 0.38,
          cols: 6,
          rows: 5,
          topColor: isBrace ? '#A8323E' : '#C97F42',
          botColor: isBrace ? '#5E1522' : '#7C3E18',
          seamColor: 'rgba(18, 12, 10, 0.28)',
          edgeColor: '#3D1A0B',
          edgeLipH: 14,
        });

        // Inlaid perspective goal lines on the cedar counter (mint left = WIN, crimson right = LOSE)
        const spanStart = w * 0.23;
        const spanLen = w * 0.54;
        const winX = spanStart + 0.08 * spanLen;
        const loseX = spanStart + 0.92 * spanLen;
        for (const [fx, col] of [[winX, ctx.palette.mint], [loseX, ctx.palette.magenta]]) {
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 5;
          g.setLineDash([8, 6]);
          g.beginPath();
          g.moveTo(fx, barY + 6);
          g.lineTo(fx + (fx < w * 0.5 ? -20 : 20), barY + 132);
          g.stroke();
          g.setLineDash([]);
          g.restore();
        }

        // Twin Steaming Ceramic Ramen Bowls resting on left & right counter edges!
        const bowlY = barY + 66;
        drawRamenBowl(g, w * 0.19, bowlY, Math.min(46, w * 0.115), '#0F766E', t);
        drawRamenBowl(g, w * 0.81, bowlY, Math.min(46, w * 0.115), '#BE123C', t);

        // When Pidge is WING-LOCK BRACING, giant armored crimson wings SLAM flat onto the counter!
        if (isBrace) {
          g.save();
          g.fillStyle = '#EF4444';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.ellipse(w * 0.72, barY + 28, 42, 16, -0.18, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, '🛑', w * 0.72, barY + 29, 26, '#FFFFFF');
          g.restore();
        } else if (isWarn) {
          ctx.scenes.drawCelText(g, '❗', rightX, charY - pSize * 0.56, 32, ctx.palette.yellow);
        }

        // 4. Giant Glossy Golden Ramen Noodle arching from Mochi's mouth to Pidge's beak over the bowls!
        const noodleY = barY + 38;
        const knotX = spanStart + tug * spanLen;
        const vib = Math.sin(t * (isBrace ? 72 : 42)) * (isBrace ? 8 : 4.5);

        CINE.drawGroundedShadow(g, knotX, barY + 94, 28, 9, 0.36);

        g.save();
        g.lineCap = 'round';
        // Rising vertical noodle strands dipping into each bowl
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 14;
        g.beginPath();
        g.moveTo(w * 0.19, bowlY - 2); g.lineTo(w * 0.21, charY + 18);
        g.moveTo(w * 0.81, bowlY - 2); g.lineTo(w * 0.79, charY + 18);
        g.stroke();
        g.strokeStyle = '#FCD34D';
        g.lineWidth = 7;
        g.stroke();

        // Main taut horizontal golden ramen noodle stretched between both slurpers!
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 20;
        g.beginPath();
        g.moveTo(w * 0.21, charY + 16);
        g.quadraticCurveTo(knotX, noodleY - 2 + vib, w * 0.79, charY + 16);
        g.stroke();
        g.strokeStyle = isBrace ? '#FF3B5C' : '#FDE047';
        g.lineWidth = 12;
        g.stroke();
        // Glossy creamy broth specular sheen along top edge of noodle!
        g.strokeStyle = isBrace ? '#FCA5A5' : '#FEF9C3';
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(w * 0.23, charY + 13);
        g.quadraticCurveTo(knotX, noodleY - 5 + vib, w * 0.77, charY + 13);
        g.stroke();

        // Flying golden broth droplets when super-slurp counter-boost is active!
        if (counterBoostT > 0 && !isBrace) {
          for (let d = 0; d < 5; d++) {
            const dx = knotX + Math.sin(t * 22 + d * 1.4) * 34;
            const dy = noodleY - 12 - ((t * 90 + d * 18) % 34);
            g.fillStyle = d % 2 === 0 ? '#FEF08A' : '#1DE9E9';
            g.beginPath();
            g.arc(dx, dy, 4, 0, Math.PI * 2);
            g.fill();
          }
        }

        // Spinning pink-swirl Narutomaki fishcake knot in center!
        g.translate(knotX, noodleY + 2 + vib * 0.5);
        g.rotate(tug * 10);
        g.fillStyle = '#FFFFFF';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(0, 0, 24, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = ctx.palette.magenta;
        g.lineWidth = 3.8;
        g.beginPath();
        g.arc(0, 0, 12, 0, Math.PI * 1.6);
        g.arc(0, 0, 6, 0, Math.PI * 1.4);
        g.stroke();
        g.restore();

        // 5. Foreground 3D Lacquered Wooden Alternating Chopstick Paddles on Near Counter Lip!
        const pad = 16;
        const bh = 78;
        const bw = (w - pad * 3) / 2;
        const by = h - bh - 18;
        const leftHot = nextSide === 'left' && !isBrace;
        const rightHot = nextSide === 'right' && !isBrace;

        for (const [side, bx, hot, sp] of [
          ['left', pad, leftHot, paddleSprings.left.v],
          ['right', pad * 2 + bw, rightHot, paddleSprings.right.v],
        ]) {
          const cx = bx + bw * 0.5;
          const cy = by + bh * 0.5;
          const sc = 1 + (sp - 1) * 0.1;
          const isLeft = side === 'left';
          g.save();
          g.translate(cx, cy);
          g.scale(sc, sc);
          // 3D wooden paddle base drop shadow
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(-bw / 2 + 4, -bh / 2 + 7, bw, bh, 18);
          g.fill();
          // Tactile paddle face
          g.fillStyle = isBrace ? '#7F1D1D' : hot ? (counterBoostT > 0 ? '#22D3EE' : '#FACC15') : '#331D42';
          g.strokeStyle = hot ? '#FFFFFF' : ctx.palette.ink;
          g.lineWidth = hot ? 5 : 4;
          g.beginPath();
          g.roundRect(-bw / 2, -bh / 2, bw, bh, 18);
          g.fill();
          g.stroke();
          // Gloss top highlight on active paddle
          if (hot) {
            g.fillStyle = 'rgba(255, 255, 255, 0.28)';
            g.beginPath();
            g.roundRect(-bw / 2 + 6, -bh / 2 + 5, bw - 12, 16, 8);
            g.fill();
          }
          // Chunky drawn cel-shaded wooden chopsticks + crisp directional chevron!
          if (isBrace) {
            ctx.scenes.drawCelText(g, '🛑', 0, 2, 30, '#FFFFFF');
          } else {
            const tilt = isLeft ? -0.45 : 0.45;
            g.save();
            g.translate(isLeft ? 14 : -14, 2);
            g.rotate(tilt + (hot ? Math.sin(t * 20) * 0.08 : 0));
            g.lineCap = 'round';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 9;
            g.beginPath();
            g.moveTo(-22, -6); g.lineTo(24, -3);
            g.moveTo(-22, 6); g.lineTo(24, 3);
            g.stroke();
            g.strokeStyle = hot ? '#DC2626' : '#94A3B8';
            g.lineWidth = 4;
            g.stroke();
            g.restore();
            ctx.scenes.drawCelText(g, isLeft ? '◀' : '▶', isLeft ? -34 : 34, 2, 24, hot ? ctx.palette.ink : 'rgba(255,246,229,0.4)');
          }
          g.restore();
        }

        // 6. Diegetic Peripheral Crimson Alert Vignette during Pidge's Wing-Lock Brace!
        if (isBrace) {
          CINE.drawDangerVignette(g, w, h, 0.72 + Math.sin(t * 24) * 0.12);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(tug < 0.45, 0);
        }
      },
      destroy() {},
    };
  },
};
