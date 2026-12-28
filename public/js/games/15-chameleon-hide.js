import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 15: CAMO PANIC! ("MATCH COLOR!")
 * PERSPECTIVE: DIEGETIC HARDWARE FRAME (Full-Bleed DSLR Paparazzi Camera Viewfinder!)
 * Peer through a matte-black paparazzi DSLR optical viewfinder with studio softbox lights,
 * live shutter/aperture telemetry, and grounded Camo standing on a color-flooded studio cyclorama.
 * Tap the matching 3D paint bucket (with liquid rim & paintbrush!) on the foreground artist shelf!
 */
const scalingSpec = {
  id: 'chameleon-hide',
  control: 'color-match',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [2, 2, 3, 3, 4, 4, 5, 5, 6, 6]),
      shuffleBuckets: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.25;
  },
};

export const chameleonHide = {
  id: 'chameleon-hide',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const swatches = [
      { id: 'cyan', name: 'CYAN', hex: '#1DE9E9', dark: '#0E7490', shape: '★' },
      { id: 'magenta', name: 'PINK', hex: '#FF2E88', dark: '#9D174D', shape: '●' },
      { id: 'yellow', name: 'GOLD', hex: '#FFE033', dark: '#B45309', shape: '▲' },
      { id: 'orange', name: 'ORANGE', hex: '#FF7A00', dark: '#9A3412', shape: '◆' },
    ];
    let bucketOrder = [0, 1, 2, 3];
    const goal = pCfg.goal;
    let round = 0;
    let targetIdx = ctx.seed % 4;
    let camoColor = '#FFF6E5';
    let done = false;
    let won = false;
    let sinceSwitch = 0;
    let paintSplash = null;
    const camoSpring = ctx.spring(1, 320, 13);

    function pickNextTarget() {
      sinceSwitch = 0;
      let next = Math.floor(rng() * 4);
      if (next === targetIdx) next = (next + 1) % 4;
      targetIdx = next;
      if (pCfg.shuffleBuckets) {
        for (let i = bucketOrder.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [bucketOrder[i], bucketOrder[j]] = [bucketOrder[j], bucketOrder[i]];
        }
      }
    }

    function pickBucket(idx) {
      if (done) return;
      const chosen = swatches[idx];
      const src = getBucketRects(ctx.w, ctx.h).find((b) => b.idx === idx);
      if (src) paintSplash = { sx: src.x + src.w * 0.5, sy: src.y, hex: chosen.hex, t: 0.22 };
      camoColor = chosen.hex;
      camoSpring.impulse(8);
      if (idx === targetIdx) {
        const fast = sinceSwitch < 0.5;
        round++;
        ctx.sound.combo(round * 2 + (fast ? 2 : 0));
        ctx.juice.hitstop(0.04);
        ctx.juice.punch(0, -8, 0.06, 8);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.45, {
          count: fast ? 22 : 18,
          shape: 'circle',
          colors: [chosen.hex, '#FFFFFF', ctx.palette.yellow],
          speed: 280,
          size: 12,
        });
        ctx.juice.popWord(
          round >= goal ? 'GHOST CAMO!! 👻' : fast ? 'NINJA BLEND!! ⚡' : 'BLENDED!!',
          ctx.w * 0.5,
          ctx.h * 0.42,
          chosen.hex,
          32
        );
        ctx.progress((round / goal) * 100);
        if (round >= goal) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, chosen.hex);
          ctx.complete(true, fast ? 155 : 135);
        } else {
          pickNextTarget();
        }
      } else {
        done = true;
        won = false;
        ctx.sound.bonk();
        ctx.juice.hitstop(0.06);
        ctx.juice.flash('#FFFFFF', 0.75);
        ctx.juice.punch(10, 8, 0.08, 16);
        ctx.juice.popWord('CAUGHT ON CAM!! 📸', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 34);
        ctx.complete(false, 0);
      }
    }

    function getBucketRects(w, h) {
      const pad = 12;
      const bw = (w - pad * 5) / 4;
      const bh = 80;
      const by = h - bh - 12;
      return bucketOrder.map((swIdx, slot) => ({
        sw: swatches[swIdx],
        idx: swIdx,
        x: pad + slot * (bw + pad),
        y: by,
        w: bw,
        h: bh,
      }));
    }

    return {
      _debugState: () => ({ targetIdx, round, goal, buckets: getBucketRects(ctx.w, ctx.h), done, won }),
      onPointerDown(x, y) {
        if (done) return;
        for (const b of getBucketRects(ctx.w, ctx.h)) {
          if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
            pickBucket(b.idx);
            return;
          }
        }
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
        if (code in map) pickBucket(bucketOrder[map[code]]);
      },
      update(dt) {
        camoSpring.step(dt);
        sinceSwitch += dt;
        if (paintSplash) {
          paintSplash.t -= dt;
          if (paintSplash.t <= 0) paintSplash = null;
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const target = swatches[targetIdx];
        const shelfTopY = h - 108;
        const vfPad = 14;
        const vfX = vfPad;
        const vfY = vfPad;
        const vfW = w - vfPad * 2;
        const vfH = shelfTopY - vfPad - 10;

        // 1. DIEGETIC HARDWARE FRAME: Matte-Black DSLR Paparazzi Camera Body Housing!
        g.save();
        const bodyGrad = g.createLinearGradient(0, 0, w, h);
        bodyGrad.addColorStop(0, '#1F2433');
        bodyGrad.addColorStop(1, '#0F131C');
        g.fillStyle = bodyGrad;
        g.fillRect(0, 0, w, h);

        // Recessed Optical Viewfinder Viewport (clipped cleanly inside DSLR screen bezel!)
        g.save();
        g.beginPath();
        g.roundRect(vfX, vfY, vfW, vfH, 16);
        g.clip();

        // Color-Flooded Studio Cyclorama Backdrop Wall with Repeating Geometric Pattern!
        g.fillStyle = target.hex;
        g.fillRect(vfX, vfY, vfW, vfH);
        const wallShade = g.createRadialGradient(w * 0.5, vfY + vfH * 0.52, 24, w * 0.5, vfY + vfH * 0.52, vfW * 0.80);
        wallShade.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
        wallShade.addColorStop(1, 'rgba(18, 12, 30, 0.44)');
        g.fillStyle = wallShade;
        g.fillRect(vfX, vfY, vfW, vfH);

        // Repeating high-contrast target wallpaper shapes stamped across studio backdrop
        g.save();
        g.globalAlpha = 0.24;
        for (let py = vfY + 62; py < vfY + vfH - 54; py += 52) {
          for (let px = vfX + 26; px < vfX + vfW - 10; px += 52) {
            ctx.scenes.drawCelText(g, target.shape, px + ((py % 104 === 0) ? 0 : 18), py, 21, '#12101A');
          }
        }
        g.restore();

        // Twin Angled Studio Softbox Lighting Rigs hanging in the upper backdrop corners!
        for (const side of [-1, 1]) {
          const sx = side < 0 ? vfX + 36 : vfX + vfW - 36;
          const sy = vfY + 66;
          g.save();
          g.translate(sx, sy);
          g.rotate(side * -0.45);
          // Overhead rigging bar
          g.strokeStyle = '#1E293B';
          g.lineWidth = 5;
          g.beginPath(); g.moveTo(0, -48); g.lineTo(0, -14); g.stroke();
          // Soft light cone from softbox onto Camo
          const sbCone = g.createLinearGradient(0, 0, 0, 140);
          sbCone.addColorStop(0, 'rgba(255, 255, 255, 0.30)');
          sbCone.addColorStop(1, 'rgba(255, 255, 255, 0)');
          g.fillStyle = sbCone;
          g.beginPath(); g.moveTo(-24, 12); g.lineTo(24, 12); g.lineTo(56, 145); g.lineTo(-56, 145); g.closePath(); g.fill();
          // Matte-black softbox hood + bright diffuser glass
          g.fillStyle = '#0F172A';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.moveTo(-16, -16); g.lineTo(16, -16); g.lineTo(28, 12); g.lineTo(-28, 12);
          g.closePath();
          g.fill(); g.stroke();
          g.fillStyle = '#FFFFFF';
          g.fillRect(-23, 6, 46, 7);
          g.restore();
        }

        // 3/4 Perspective Glossy Studio Floor at Bottom of Viewfinder!
        const floorY = vfY + vfH - 84;
        CINE.drawPerspectiveFloor(g, {
          x0: vfX - 10,
          x1: vfX + vfW + 10,
          topY: floorY,
          botY: vfY + vfH + 4,
          topInset: 26,
          vx: w * 0.5,
          vy: floorY - 120,
          cols: 6,
          rows: 3,
          topColor: '#2A1D3D',
          botColor: '#150E22',
          seamColor: 'rgba(255, 255, 255, 0.16)',
        });

        // Glowing Color-Matched Floor Spotlight Rug directly under Camo!
        const cx = w * 0.5;
        const rugY = floorY + 26;
        const cy = rugY - 64; // Physically grounded onto the rug (no floating gap!)
        g.save();
        g.fillStyle = target.hex;
        g.globalAlpha = 0.78;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.ellipse(cx, rugY, Math.min(134, vfW * 0.38), 26, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // Grounded Contact Shadow right beneath Camo's feet!
        const cs = camoSpring.v;
        CINE.drawGroundedShadow(g, cx, rugY - 2, 54, 13, 0.44);

        // Organic Multi-Lobe Wet Paint Splash Aura behind Camo (outer ink pass first = zero seams!)
        g.save();
        const splatR = 62 * (1 + (cs - 1) * 0.12);
        const lobes = [
          [0, 0, splatR],
          [-splatR * 0.78, -splatR * 0.46, 15],
          [splatR * 0.82, -splatR * 0.36, 13],
          [-splatR * 0.74, splatR * 0.44, 12],
          [splatR * 0.78, splatR * 0.48, 14],
          [0, -splatR * 0.92, 11],
        ];
        g.fillStyle = ctx.palette.ink;
        for (const [lx, ly, lr] of lobes) {
          g.beginPath(); g.arc(cx + lx, cy + ly, lr + 4, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = camoColor;
        for (const [lx, ly, lr] of lobes) {
          g.beginPath(); g.arc(cx + lx, cy + ly, lr, 0, Math.PI * 2); g.fill();
        }
        // Wet paint puddle & drips landing onto the spotlight rug!
        g.fillStyle = camoColor;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.5;
        g.beginPath(); g.ellipse(cx, rugY + 4, 42, 7, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.restore();

        // Flying paint splash arc from tapped bucket onto Camo!
        if (paintSplash) {
          const u = 1 - paintSplash.t / 0.22;
          const px = paintSplash.sx + (cx - paintSplash.sx) * u;
          const py = paintSplash.sy + (cy - paintSplash.sy) * u - Math.sin(u * Math.PI) * 65;
          g.save();
          g.fillStyle = paintSplash.hex;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          for (let k = 0; k < 3; k++) {
            g.beginPath();
            g.arc(px - k * 9 * (cx - paintSplash.sx > 0 ? 1 : -1), py + k * 5, (15 - k * 3.5) * (1 - u * 0.25), 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
          g.restore();
        }

        // Cute Chameleon Legs & Curled Tail anchoring Camo physically onto the studio rug!
        g.save();
        if (won) g.globalAlpha = 0.34 + Math.sin(t * 14) * 0.12;
        else if (paintSplash && paintSplash.hex === target.hex) g.globalAlpha = 0.55;
        // Curled chameleon tail peeking out right side onto the rug
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 14;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(cx + 30, rugY - 14);
        g.quadraticCurveTo(cx + 68, rugY - 8, cx + 62, rugY - 30);
        g.quadraticCurveTo(cx + 56, rugY - 40, cx + 48, rugY - 32);
        g.stroke();
        g.strokeStyle = '#22C55E';
        g.lineWidth = 7;
        g.stroke();
        // Little green chameleon feet planted firmly on the spotlight rug
        g.fillStyle = '#22C55E';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        for (const fx of [-22, 22]) {
          g.beginPath(); g.ellipse(cx + fx, rugY - 6, 13, 7, fx < 0 ? -0.15 : 0.15, 0, Math.PI * 2); g.fill(); g.stroke();
        }
        // Chameleon Camo Puppet (sticker: false!)
        ctx.drawPuppet(g, 'chameleon', won ? 'smug' : done ? 'shocked' : 'panic', cx, cy, 136, {
          sx: 1 + (cs - 1) * 0.12,
          sy: 1 - (cs - 1) * 0.1,
          bob: Math.sin(t * 7) * 3,
          sticker: false,
        });
        g.fillStyle = camoColor;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath(); g.arc(cx, cy + 28, 17, 0, Math.PI * 2); g.fill(); g.stroke();
        const currentSw = swatches.find((s) => s.hex === camoColor);
        if (currentSw) {
          ctx.scenes.drawCelText(g, currentSw.shape, cx, cy + 29, 15, ctx.palette.cream);
        }
        g.restore();

        // DSLR Optical Viewfinder HUD: REC Tally, Target Gel Badge, AF Corner Brackets & Bottom Telemetry!
        g.save();
        g.fillStyle = Math.sin(t * 10) > 0 ? '#EF4444' : '#7F1D1D';
        g.beginPath(); g.arc(vfX + 24, vfY + 24, 7, 0, Math.PI * 2); g.fill();
        ctx.scenes.drawCelText(g, 'REC', vfX + 54, vfY + 25, 13, '#FFFFFF');

        // Top-right target color gel badge + shape icon inside optical HUD
        g.fillStyle = '#0F172A';
        g.strokeStyle = '#FFFFFF';
        g.lineWidth = 2.5;
        g.beginPath(); g.roundRect(vfX + vfW - 92, vfY + 11, 80, 28, 7); g.fill(); g.stroke();
        g.fillStyle = target.hex;
        g.beginPath(); g.arc(vfX + vfW - 74, vfY + 25, 8, 0, Math.PI * 2); g.fill();
        ctx.scenes.drawCelText(g, `${target.shape} ${round}/${goal}`, vfX + vfW - 39, vfY + 26, 13, '#FFFFFF');

        // AF Focus Corner Brackets tightly framing Camo!
        g.strokeStyle = done && !won ? ctx.palette.magenta : 'rgba(255, 255, 255, 0.88)';
        g.lineWidth = 3.5;
        const br = 82;
        const bl = 20;
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          g.beginPath();
          g.moveTo(cx + sx * br, cy + sy * (br - bl));
          g.lineTo(cx + sx * br, cy + sy * br);
          g.lineTo(cx + sx * (br - bl), cy + sy * br);
          g.stroke();
        }
        // Subtle optical rule-of-thirds reticle + diagonal lens sheen
        g.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(vfX + vfW * 0.33, vfY); g.lineTo(vfX + vfW * 0.33, vfY + vfH);
        g.moveTo(vfX + vfW * 0.67, vfY); g.lineTo(vfX + vfW * 0.67, vfY + vfH);
        g.stroke();
        g.fillStyle = 'rgba(255, 255, 255, 0.08)';
        g.beginPath();
        g.moveTo(vfX + vfW * 0.1, vfY); g.lineTo(vfX + vfW * 0.25, vfY);
        g.lineTo(vfX, vfY + 140); g.lineTo(vfX, vfY + 80);
        g.closePath();
        g.fill();

        // Bottom DSLR Optical Exposure Telemetry Strip (`1/250  f/1.8  ISO 800  [BAT]`)
        const hudBotY = vfY + vfH - 15;
        g.fillStyle = 'rgba(15, 23, 42, 0.72)';
        g.fillRect(vfX, vfY + vfH - 28, vfW, 28);
        ctx.scenes.drawCelText(g, '1/250', vfX + 36, hudBotY, 11, '#22D3EE');
        ctx.scenes.drawCelText(g, 'f/1.8', vfX + 96, hudBotY, 11, '#FEF08A');
        ctx.scenes.drawCelText(g, 'ISO 800', vfX + vfW - 88, hudBotY, 11, '#FFFFFF');
        // Tiny green battery icon in bottom-right corner
        g.strokeStyle = '#FFFFFF';
        g.lineWidth = 2;
        g.strokeRect(vfX + vfW - 36, hudBotY - 6, 22, 12);
        g.fillStyle = '#4ADE80';
        g.fillRect(vfX + vfW - 34, hudBotY - 4, 16, 8);
        g.fillStyle = '#FFFFFF';
        g.fillRect(vfX + vfW - 14, hudBotY - 3, 3, 6);

        // Paparazzi Polaroid bust frame if spotted!
        if (done && !won) {
          g.fillStyle = '#FFFFFF';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 5;
          g.fillRect(cx - 98, cy - 96, 196, 14);
          g.fillRect(cx - 98, cy + 72, 196, 38);
          g.fillRect(cx - 98, cy - 96, 14, 206);
          g.fillRect(cx + 84, cy - 96, 14, 206);
          g.strokeRect(cx - 98, cy - 96, 196, 206);
          ctx.scenes.drawCelText(g, '📸 BUSTED!!', cx, cy + 91, 16, ctx.palette.magenta);
        }
        g.restore();
        g.restore(); // end viewfinder clip

        // Outer DSLR Viewfinder Bezel Border
        g.strokeStyle = '#475569';
        g.lineWidth = 4;
        g.beginPath(); g.roundRect(vfX, vfY, vfW, vfH, 16); g.stroke();

        // 2. Foreground Wooden Paint-Tray Shelf holding 4 Sculpted 3D Metal Paint Buckets + Brushes!
        g.fillStyle = '#5B2E16';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.fillRect(0, shelfTopY, w, h - shelfTopY);
        g.strokeRect(0, shelfTopY, w, h - shelfTopY);
        g.fillStyle = '#8B4E2A';
        g.fillRect(0, shelfTopY, w, 10);

        for (const b of getBucketRects(w, h)) {
          g.save();
          const bx = b.x;
          const by = b.y;
          const bw = b.w;
          const bh = b.h;
          const cxB = bx + bw * 0.5;

          // Wooden paintbrush handle leaning diagonally out of each bucket!
          g.save();
          g.translate(cxB + bw * 0.16, by + 6);
          g.rotate(0.32);
          g.fillStyle = '#D97706';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.8;
          g.beginPath(); g.roundRect(-4.5, -24, 9, 24, 3); g.fill(); g.stroke();
          g.fillStyle = '#CBD5E1';
          g.fillRect(-5, -5, 10, 6);
          g.restore();

          // Wire bucket handle arching behind rim
          g.strokeStyle = '#CBD5E1';
          g.lineWidth = 3.5;
          g.beginPath(); g.arc(cxB, by + 6, bw * 0.36, Math.PI, 0, false); g.stroke();

          // Bucket drop shadow on shelf
          g.fillStyle = ctx.palette.ink;
          g.beginPath(); g.roundRect(bx + 4, by + 10, bw, bh - 6, [8, 8, 14, 14]); g.fill();

          // Cylindrical tapered metal bucket body with gradient highlight
          const canGrad = g.createLinearGradient(bx, by, bx + bw, by);
          canGrad.addColorStop(0, b.sw.dark);
          canGrad.addColorStop(0.35, b.sw.hex);
          canGrad.addColorStop(0.85, b.sw.hex);
          canGrad.addColorStop(1, b.sw.dark);
          g.fillStyle = canGrad;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(bx + 3, by + 10); g.lineTo(bx + bw - 3, by + 10);
          g.lineTo(bx + bw - 8, by + bh); g.lineTo(bx + 8, by + bh);
          g.closePath();
          g.fill();
          g.stroke();

          // 3D Elliptical Open Metal Rim revealing glossy swirling liquid paint inside!
          g.fillStyle = '#E2E8F0';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath(); g.ellipse(cxB, by + 10, bw * 0.49, 9, 0, 0, Math.PI * 2); g.fill(); g.stroke();
          g.fillStyle = b.sw.hex;
          g.beginPath(); g.ellipse(cxB, by + 10, bw * 0.40, 6, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(255, 255, 255, 0.55)';
          g.beginPath(); g.ellipse(cxB - bw * 0.14, by + 9, bw * 0.12, 2.2, -0.2, 0, Math.PI * 2); g.fill();

          // Glossy thick paint drips spilling over the rim!
          g.fillStyle = b.sw.hex;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.roundRect(bx + bw * 0.16, by + 14, 9, 14, 4);
          g.roundRect(bx + bw * 0.72, by + 14, 10, 19, 5);
          g.fill(); g.stroke();

          // Bold high-contrast colorblind-safe shape emblem on bucket front
          ctx.scenes.drawCelText(g, b.sw.shape, cxB, by + bh * 0.62, w < 440 ? 25 : 29, ctx.palette.cream);
          g.restore();
        }
        g.restore();
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(round >= goal, 0);
        }
      },
      destroy() {},
    };
  },
};
