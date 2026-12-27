import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 21: RED CARPET FLASH! ("POSE NOW!") — Feint & Shutter Reaction
 * Paparazzi countdown! Hit POSE the instant the GOLDEN SHUTTER flashes!
 * At LVL 2+, watch out for hilarious "WAIT—NOT YET!" fake-out feints!
 */
const scalingSpec = {
  id: 'photo-bomb',
  control: 'feint-pose',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      hasFeint: l >= 2,
      waitSec: DS.lerpLvl(l, 0.92, 0.44),
      feintSec: DS.lerpLvl(l, 0.62, 0.34),
      flashWindow: DS.lerpLvl(l, 1.15, 0.36),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.waitSec + (p.hasFeint ? p.feintSec : 0) + 0.15;
  },
};

export const photoBomb = {
  id: 'photo-bomb',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const hasFeint = pCfg.hasFeint;
    let phase = 'wait'; // wait | feint | flash | done
    let timer = pCfg.waitSec * (0.85 + rng() * 0.3);
    const flashWindow = pCfg.flashWindow;
    let done = false;
    let won = false;
    let posedEarly = false;
    const poseSpring = ctx.spring(1, 340, 12);

    function hitPose() {
      if (done) return;
      done = true;
      poseSpring.impulse(10);
      if (phase === 'flash') {
        won = true;
        ctx.sound.airhorn();
        ctx.sound.slap();
        ctx.juice.flash('#FFFFFF', 0.9);
        ctx.juice.mangaFlash(3, ctx.palette.yellow);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.5, {
          count: 26,
          shape: 'star',
          colors: [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan],
          speed: 350,
          size: 14,
        });
        ctx.juice.popWord('ICONIC!! 📸', ctx.w * 0.5, ctx.h * 0.54, ctx.palette.yellow, 40);
        ctx.progress(100);
        ctx.complete(true, Math.round((timer / flashWindow) * 150));
      } else {
        posedEarly = true;
        won = false;
        ctx.sound.bonk();
        ctx.juice.punch(12, 8, 0.08, 16);
        ctx.juice.popWord(phase === 'feint' ? 'FEINTED!! 🤣' : 'BLINKED!!', ctx.w * 0.5, ctx.h * 0.54, ctx.palette.magenta, 36);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ phase, timer, done, won }),
      onPointerDown() { hitPose(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') hitPose(); },
      update(dt) {
        poseSpring.step(dt);
        if (done) return;
        timer -= dt;
        if (phase === 'wait' && timer <= 0) {
          if (hasFeint && rng() < 0.78) {
            phase = 'feint';
            timer = pCfg.feintSec;
            ctx.sound.tick(false);
            ctx.juice.popWord('WAIT—NOT YET!', ctx.w * 0.5, ctx.h * 0.42, ctx.palette.cyan, 30);
          } else {
            phase = 'flash';
            timer = flashWindow;
            ctx.sound.pop(1.5);
            ctx.juice.flash('#FFF6E5', 0.4);
          }
        } else if (phase === 'feint' && timer <= 0) {
          phase = 'flash';
          timer = flashWindow;
          ctx.sound.pop(1.5);
          ctx.juice.flash('#FFF6E5', 0.45);
        } else if (phase === 'flash') {
          ctx.progress(Math.min(95, 50 + (1 - timer / flashWindow) * 45));
          if (timer <= 0) {
            done = true;
            won = false;
            ctx.sound.bonk();
            ctx.juice.popWord('MISSED SHOT!', ctx.w * 0.5, ctx.h * 0.54, ctx.palette.magenta, 34);
            ctx.complete(false, 0);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawRedCarpet(g, w, h, t);

        const isFlash = phase === 'flash' && !done;
        ctx.scenes.drawComicPill(
          g,
          won
            ? 'COVER MODEL!!'
            : done
            ? posedEarly
              ? 'CAUGHT BLINKING!!'
              : 'TOO SLOW!!'
            : isFlash
            ? '📸 TAP TO POSE NOW!! 📸'
            : phase === 'feint'
            ? 'HOLD IT... FAKE FLASH!'
            : 'WAIT FOR GOLDEN FLASH...',
          w * 0.5,
          30,
          isFlash ? ctx.palette.mint : phase === 'feint' ? ctx.palette.cyan : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        // Red carpet stars flanking Diva Koko!
        const ps = poseSpring.v;
        const pSize = Math.min(168, w * 0.36);
        const expr = won ? 'hyped' : done ? 'shocked' : isFlash ? 'happy' : 'smug';
        ctx.drawPuppet(g, 'alpaca', won ? 'hyped' : 'idle', w * 0.22, h * 0.58, pSize * 0.78, { rot: -0.08 });
        ctx.drawPuppet(g, 'shiba', won ? 'hyped' : 'idle', w * 0.78, h * 0.58, pSize * 0.78, { rot: 0.08, flipX: true });
        ctx.drawPuppet(g, 'cockatoo', expr, w * 0.5, h * 0.54, pSize, {
          sx: 1 + (ps - 1) * 0.16,
          sy: 1 - (ps - 1) * 0.12,
          armWave: won || isFlash ? t * 18 : 0,
        });

        // Golden Camera Viewfinder Brackets!
        const vw = Math.min(440, w - 48);
        const vh = Math.min(280, h * 0.58);
        const vx = (w - vw) / 2;
        const vy = h * 0.52 - vh / 2;
        g.save();
        g.strokeStyle = isFlash ? ctx.palette.yellow : phase === 'feint' ? ctx.palette.cyan : 'rgba(255,246,229,0.7)';
        g.lineWidth = isFlash ? 8 : 4.5;
        const len = 34;
        for (const [cx, cy, sx, sy] of [
          [vx, vy, 1, 1],
          [vx + vw, vy, -1, 1],
          [vx, vy + vh, 1, -1],
          [vx + vw, vy + vh, -1, -1],
        ]) {
          g.beginPath();
          g.moveTo(cx + sx * len, cy);
          g.lineTo(cx, cy);
          g.lineTo(cx, cy + sy * len);
          g.stroke();
        }
        g.restore();

        // Big Bottom Shutter / Pose Button
        if (!done) {
          const bw = Math.min(260, w - 48);
          const bh = 62;
          const bx = (w - bw) / 2;
          const by = h - bh - 14;
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(bx + 4, by + 4, bw, bh, 16);
          g.fill();
          g.fillStyle = isFlash ? ctx.palette.yellow : '#2E2052';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.roundRect(bx, by, bw, bh, 16);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, isFlash ? '📸 POSE NOW!!' : 'WAIT...', w * 0.5, by + bh / 2 + 1, 22, isFlash ? ctx.palette.ink : ctx.palette.cream);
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
