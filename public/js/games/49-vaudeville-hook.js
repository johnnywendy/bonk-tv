import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 49: HOOK THE BAD ACT! ("HOOK OR KEEP!")
 * Amateur Hour on Channel 88! Acts pop onto center stage:
 *   - Terrible off-key acts (🍅 BOO!) -> tap YANK HOOK!
 *   - Talented stars (⭐ SLAY!) -> tap KEEP / APPLAUD!
 */
const scalingSpec = {
  id: 'vaudeville-hook',
  control: 'hook-yank',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 3, 4, 4, 5, 5, 6, 6, 7, 7]),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.22;
  },
};

export const vaudevilleHook = {
  id: 'vaudeville-hook',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const goodCast = ['cockatoo', 'hippo', 'capybara', 'alpaca'];
    let cleared = 0;
    let act = null;
    let hookAnim = 0;
    let done = false;
    let won = false;

    function nextAct() {
      const isBad = rng() > 0.45;
      act = {
        isBad,
        castId: isBad ? 'tvGremlin' : goodCast[Math.floor(rng() * goodCast.length)],
        caption: isBad ? '🍅 OFF-KEY SCREECH!!' : '⭐ GOLDEN TALENT!!',
      };
    }
    nextAct();

    function decide(action) { // 'hook' | 'keep'
      if (done || !act) return;
      const correct = act.isBad ? 'hook' : 'keep';
      if (action === 'hook') hookAnim = 1;
      if (action === correct) {
        cleared++;
        if (action === 'hook') ctx.sound.yank();
        else ctx.sound.combo(cleared * 2);
        ctx.juice.hitstop(0.03);
        ctx.juice.popWord(action === 'hook' ? 'YOINK!! 🪝' : 'APPLAUSE!! ⭐', ctx.w * 0.5, ctx.h * 0.44, action === 'hook' ? ctx.palette.yellow : ctx.palette.mint, 30);
        ctx.progress((cleared / p.goal) * 100);
        if (cleared >= p.goal) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.complete(true, 145);
        } else {
          nextAct();
        }
      } else {
        done = true;
        won = false;
        ctx.sound.crowdBoo();
        ctx.sound.bonk();
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord(act.isBad ? 'KEPT A DUD!!' : 'HOOKED A STAR!!', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 32);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ act, cleared, goal: p.goal, done, won }),
      onPointerDown(x) { decide(x < ctx.w * 0.5 ? 'hook' : 'keep'); },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') decide('hook');
        if (code === 'ArrowRight' || code === 'KeyD') decide('keep');
      },
      update(dt) {
        if (hookAnim > 0) hookAnim = Math.max(0, hookAnim - dt * 4);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawTheaterBalcony(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'AMATEUR HOUR HIT!!' : done ? 'SHOW CANCELED!!' : `JUDGE ACTS: ${cleared} / ${p.goal}`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        if (act) {
          const cx = w * 0.5;
          const cy = h * 0.5;
          if (act.isBad) {
            ctx.drawProp(g, 'tvGremlin', cx, cy, 132, 132, Math.sin(t * 22) * 0.16);
            ctx.drawProp(g, 'tomato', cx - 84, cy - 20, 48, 48, t * 4);
            ctx.drawProp(g, 'tomato', cx + 84, cy - 20, 48, 48, -t * 4);
          } else {
            ctx.drawPuppet(g, act.castId, 'hyped', cx, cy, 146, { armWave: t * 14, bob: -Math.abs(Math.sin(t * 8)) * 10 });
          }
          ctx.scenes.drawComicPill(g, act.caption, cx, h * 0.30, act.isBad ? ctx.palette.magenta : ctx.palette.mint, act.isBad ? ctx.palette.cream : ctx.palette.ink, 14, 0);
        }

        if (hookAnim > 0) {
          ctx.drawProp(g, 'shepherdHook', w * 0.5 + (1 - hookAnim) * 180, h * 0.5, 190, 96, 0);
        }

        const pad = 16;
        const bh = 68;
        const bw = (w - pad * 3) / 2;
        const by = h - bh - 12;
        for (const [bx, col, txt, tc] of [
          [pad, ctx.palette.magenta, '🪝 YANK BAD ACT', ctx.palette.cream],
          [pad * 2 + bw, ctx.palette.mint, '⭐ KEEP STAR!', ctx.palette.ink],
        ]) {
          g.save();
          g.fillStyle = ctx.palette.ink;
          g.beginPath(); g.roundRect(bx + 4, by + 4, bw, bh, 14); g.fill();
          g.fillStyle = col; g.strokeStyle = ctx.palette.ink; g.lineWidth = 4.5;
          g.beginPath(); g.roundRect(bx, by, bw, bh, 14); g.fill(); g.stroke();
          ctx.scenes.drawCelText(g, txt, bx + bw / 2, by + bh / 2 + 1, w < 440 ? 15 : 19, tc);
          g.restore();
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(cleared >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
