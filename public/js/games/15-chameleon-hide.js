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

        // Chameleon Camo inside a glowing color aura (ghostly shimmer on win!)
        const cs = camoSpring.v;
        const cx = w * 0.5;
        const cy = h * 0.48;
        g.save();
        g.fillStyle = camoColor;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(cx, cy, 78 * (1 + (cs - 1) * 0.12), 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // Flying paint glob arcing from tapped bucket onto Camo!
        if (paintSplash) {
          const u = 1 - paintSplash.t / 0.22;
          const px = paintSplash.sx + (cx - paintSplash.sx) * u;
          const py = paintSplash.sy + (cy - paintSplash.sy) * u - Math.sin(u * Math.PI) * 60;
          g.save();
          g.fillStyle = paintSplash.hex;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(px, py, 16 * (1 - u * 0.3), 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }

        g.save();
        if (won) g.globalAlpha = 0.45 + Math.sin(t * 14) * 0.12;
        ctx.drawPuppet(g, 'chameleon', won ? 'smug' : done ? 'shocked' : 'panic', cx, cy, 138, {
          sx: 1 + (cs - 1) * 0.12,
          sy: 1 - (cs - 1) * 0.1,
          bob: Math.sin(t * 7) * 4,
          speech: won ? 'LITERALLY WALLPAPER.' : `NEED ${target.shape} ${target.name}!!`,
          speechSide: 'right',
        });
        g.restore();

        // Paparazzi Polaroid bust frame if spotted!
        if (done && !won) {
          g.save();
          g.strokeStyle = '#FFFFFF';
          g.lineWidth = 8;
          g.strokeRect(cx - 94, cy - 92, 188, 198);
          ctx.scenes.drawCelText(g, '📸 BUSTED!', cx, cy + 88, 16, ctx.palette.magenta);
          g.restore();
        }

        // 4 Illustrated Splattering Paint Buckets at bottom with colorblind shapes!
        for (const b of getBucketRects(w, h)) {
          g.save();
          // Hard shadow
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(b.x + 4, b.y + 4, b.w, b.h, 14);
          g.fill();
          // Bucket body
          g.fillStyle = b.sw.hex;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(b.x, b.y, b.w, b.h, 14);
          g.fill();
          g.stroke();
          // Dripping paint lip along top of bucket
          g.fillStyle = '#FFFFFF';
          g.globalAlpha = 0.35;
          g.fillRect(b.x + 8, b.y + 8, b.w - 16, 10);
          g.globalAlpha = 1;
          // Prominent colorblind shape + crisp label
          ctx.scenes.drawCelText(g, b.sw.shape, b.x + b.w / 2, b.y + b.h * 0.36, w < 440 ? 22 : 26, ctx.palette.cream);
          ctx.scenes.drawCelText(g, b.sw.name, b.x + b.w / 2, b.y + b.h * 0.74, w < 440 ? 12 : 15, ctx.palette.ink);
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
