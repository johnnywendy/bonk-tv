import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 15: CAMO PANIC! ("MATCH COLOR!")
 * A giant studio spotlight switches colors!
 * Tap the matching paint bucket to camouflage Chameleon Camo before the camera snaps!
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
      { id: 'cyan', name: 'CYAN', hex: '#1DE9E9', shape: '★' },
      { id: 'magenta', name: 'PINK', hex: '#FF2E88', shape: '●' },
      { id: 'yellow', name: 'GOLD', hex: '#FFE033', shape: '▲' },
      { id: 'orange', name: 'ORANGE', hex: '#FF7A00', shape: '◆' },
    ];
    let bucketOrder = [0, 1, 2, 3];
    const goal = pCfg.goal;
    let round = 0;
    let targetIdx = ctx.seed % 4;
    let camoColor = '#FFF6E5';
    let done = false;
    let won = false;
    let sinceSwitch = 0;
    let paintSplash = null; // { sx, sy, hex, t }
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
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.47, {
          count: fast ? 22 : 18,
          shape: 'circle',
          colors: [chosen.hex, '#FFFFFF', ctx.palette.yellow],
          speed: 280,
          size: 12,
        });
        ctx.juice.popWord(
          round >= goal ? 'GHOST CAMO!! 👻' : fast ? 'NINJA BLEND!! ⚡' : 'BLENDED!!',
          ctx.w * 0.5,
          ctx.h * 0.45,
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
        ctx.juice.popWord('CAUGHT ON CAM!! 📸', ctx.w * 0.5, ctx.h * 0.5, ctx.palette.magenta, 34);
        ctx.complete(false, 0);
      }
    }

    function getBucketRects(w, h) {
      const pad = 12;
      const bw = (w - pad * 5) / 4;
      const bh = 78;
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
        ctx.scenes.drawVarietyStudio(g, w, h, t, { quiet: true });

        const target = swatches[targetIdx];

        // Giant colored studio spotlight cone illuminating center stage!
        g.save();
        g.fillStyle = target.hex;
        g.globalAlpha = 0.44;
        g.beginPath();
        g.moveTo(w * 0.42, 0);
        g.lineTo(w * 0.58, 0);
        g.lineTo(w * 0.84, h * 0.8);
        g.lineTo(w * 0.16, h * 0.8);
        g.closePath();
        g.fill();
        g.globalAlpha = 0.9;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.ellipse(w * 0.5, h * 0.65, Math.min(150, w * 0.36), 34, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // Colorblind-friendly target shape badges stamped onto the spotlight beam & floor!
        ctx.scenes.drawCelText(g, target.shape, w * 0.5, h * 0.21, 30, ctx.palette.cream);
        ctx.scenes.drawCelText(g, target.shape, w * 0.5, h * 0.66, 26, ctx.palette.ink);

        // Top target color + shape pill!
        ctx.scenes.drawComicPill(
          g,
          won ? '100% INVISIBLE!! 👻' : done ? 'BLOWN COVER!! 📸' : `MATCH: ${target.shape} ${target.name} (${round}/${goal})`,
          w * 0.5,
          30,
          target.hex,
          ctx.palette.ink,
          15
        );

        // Paparazzi TV Camera peeking in from top-left + red REC viewfinder brackets around Camo!
        const cs = camoSpring.v;
        const cx = w * 0.5;
        const cy = h * 0.48;

        g.save();
        // Paparazzi camera silhouette in top-left corner
        const camX = Math.max(26, w * 0.11);
        const camY = h * 0.19;
        g.translate(camX, camY);
        g.rotate(0.26 + Math.sin(t * 7) * 0.05);
        g.fillStyle = '#2B243F';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(-22, -14, 38, 28, 7);
        g.fill();
        g.stroke();
        // Camera lens barrel
        g.fillStyle = '#4B5563';
        g.beginPath();
        g.roundRect(14, -9, 14, 18, 4);
        g.fill();
        g.stroke();
        // Blinking red tally REC light
        g.fillStyle = Math.sin(t * 14) > 0 ? '#FF2E88' : '#7F1D1D';
        g.beginPath();
        g.arc(-10, -5, 4.5, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Paparazzi viewfinder corner brackets framing Camo
        g.save();
        g.strokeStyle = done && !won ? ctx.palette.magenta : 'rgba(255, 246, 229, 0.72)';
        g.lineWidth = 3.5;
        const br = 82;
        const bl = 18;
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          g.beginPath();
          g.moveTo(cx + sx * br, cy + sy * (br - bl));
          g.lineTo(cx + sx * br, cy + sy * br);
          g.lineTo(cx + sx * (br - bl), cy + sy * br);
          g.stroke();
        }
        g.restore();

        // Chameleon Camo inside a glowing target-matched camouflage aura + painted splatter coat!
        const matchedNow = camoColor === target.hex || won;
        g.save();
        g.fillStyle = camoColor;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(cx, cy, 74 * (1 + (cs - 1) * 0.12), 0, Math.PI * 2);
        g.fill();
        g.stroke();
        // Paint drip blobs around the camo aura
        for (let d = 0; d < 5; d++) {
          const ang = (d / 5) * Math.PI * 2 + 0.4;
          g.beginPath();
          g.arc(cx + Math.cos(ang) * 74, cy + Math.sin(ang) * 74, 8 + (d % 2) * 4, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();

        // Flying paint brush splatter arc from tapped bucket onto Camo!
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

        // Draw Camo with ghostly translucent blend shimmer when matched/blended!
        g.save();
        if (won) g.globalAlpha = 0.34 + Math.sin(t * 14) * 0.12;
        else if (paintSplash && paintSplash.hex === target.hex) g.globalAlpha = 0.55;
        ctx.drawPuppet(g, 'chameleon', won ? 'smug' : done ? 'shocked' : 'panic', cx, cy, 134, {
          sx: 1 + (cs - 1) * 0.12,
          sy: 1 - (cs - 1) * 0.1,
          bob: Math.sin(t * 7) * 4,
        });
        // Painted camo belly badge matching Camo's current paint coat!
        g.fillStyle = camoColor;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(cx, cy + 28, 17, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        const currentSw = swatches.find((s) => s.hex === camoColor);
        if (currentSw) {
          ctx.scenes.drawCelText(g, currentSw.shape, cx, cy + 29, 15, ctx.palette.cream);
        }
        g.restore();

        // Centered speech/status tag above Camo so it NEVER clips off 390px screens!
        if (won || !done) {
          ctx.scenes.drawComicPill(
            g,
            won ? '👻 100% INVISIBLE!!' : `PAINT ME ${target.shape} ${target.name}!!`,
            cx,
            cy - 86,
            matchedNow ? ctx.palette.mint : ctx.palette.cream,
            ctx.palette.ink,
            12
          );
        }

        // Paparazzi Polaroid bust frame if spotted!
        if (done && !won) {
          g.save();
          g.fillStyle = '#FFFFFF';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 5;
          g.fillRect(cx - 98, cy - 96, 196, 14);
          g.fillRect(cx - 98, cy + 72, 196, 38);
          g.fillRect(cx - 98, cy - 96, 14, 206);
          g.fillRect(cx + 84, cy - 96, 14, 206);
          g.strokeRect(cx - 98, cy - 96, 196, 206);
          ctx.scenes.drawCelText(g, '📸 BUSTED!!', cx, cy + 91, 16, ctx.palette.magenta);
          g.restore();
        }

        // 4 Illustrated Metal Paint Buckets with wire handles, silver rims & dripping paint!
        for (const b of getBucketRects(w, h)) {
          g.save();
          const bx = b.x;
          const by = b.y;
          const bw = b.w;
          const bh = b.h;
          // Curved wire bail handle arcing above rim
          g.strokeStyle = '#CBD5E1';
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(bx + bw / 2, by + 6, bw * 0.34, Math.PI, 0, false);
          g.stroke();
          // Hard shadow
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(bx + 4, by + 6, bw, bh - 2, [8, 8, 14, 14]);
          g.fill();
          // Tapered metal bucket body tinted in swatch color
          g.fillStyle = b.sw.hex;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(bx + 3, by + 8);
          g.lineTo(bx + bw - 3, by + 8);
          g.lineTo(bx + bw - 8, by + bh);
          g.lineTo(bx + 8, by + bh);
          g.closePath();
          g.fill();
          g.stroke();
          // Metallic silver top rim lip
          g.fillStyle = '#E2E8F0';
          g.beginPath();
          g.roundRect(bx, by + 2, bw, 12, 6);
          g.fill();
          g.stroke();
          // Gooey colored paint drips spilling over the rim!
          g.fillStyle = b.sw.hex;
          g.beginPath();
          g.arc(bx + bw * 0.24, by + 16, 6, 0, Math.PI * 2);
          g.arc(bx + bw * 0.74, by + 19, 7, 0, Math.PI * 2);
          g.fill();
          // Prominent colorblind shape + crisp label on bucket front
          ctx.scenes.drawCelText(g, b.sw.shape, bx + bw / 2, by + bh * 0.46, w < 440 ? 22 : 26, ctx.palette.cream);
          ctx.scenes.drawCelText(g, b.sw.name, bx + bw / 2, by + bh * 0.80, w < 440 ? 11 : 14, ctx.palette.ink);
          g.restore();
        }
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
