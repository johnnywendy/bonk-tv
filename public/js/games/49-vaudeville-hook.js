import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 49: HOOK THE BAD ACT! ("HOOK OR KEEP!")
 * Amateur Hour on Channel 88! Acts pop onto center stage:
 *   - Terrible off-key acts (🍅 BOO!) -> tap 🪝 HOOK!
 *   - Talented stars (⭐ SLAY!) -> tap ⭐ KEEP!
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

const GOOD_ACTS = [
  { castId: 'cockatoo', caption: '⭐ DIVA SOLO!!' },
  { castId: 'hippo', caption: '⭐ OPERA MAESTRA!!' },
  { castId: 'capybara', caption: '⭐ SMOOTH JAZZ!!' },
  { castId: 'alpaca', caption: '⭐ GOLDEN TALENT!!' },
];

const BAD_ACTS = [
  { kind: 'prop', propId: 'tvGremlin', caption: '🍅 OFF-KEY SCREECH!!' },
  { kind: 'prop', propId: 'rubberChicken', caption: '🍅 RUBBER CHOIR FAIL!' },
  { kind: 'prop', propId: 'boot', caption: '🍅 STINKY BOOT MIME!' },
  { kind: 'puppet', castId: 'owl', caption: '🍅 HECKLER ON STAGE!' },
];

export const vaudevilleHook = {
  id: 'vaudeville-hook',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let cleared = 0;
    let act = null;
    let yankedAct = null;
    let yankT = 0;
    const YANK_DUR = 0.22;
    let enterSpring = ctx.spring(1, 340, 12);
    const btnSprings = [ctx.spring(1, 360, 12), ctx.spring(1, 360, 12)];
    let sinceAct = 0;
    let streak = 0;
    let audienceProps = [];
    let done = false;
    let won = false;

    function nextAct() {
      sinceAct = 0;
      const badBias = p.twist >= 1 ? 0.52 : 0.45;
      const isBad = rng() > (1 - badBias);
      if (isBad) {
        const pick = BAD_ACTS[Math.floor(rng() * BAD_ACTS.length)];
        act = { isBad: true, ...pick };
      } else {
        const pick = GOOD_ACTS[Math.floor(rng() * GOOD_ACTS.length)];
        act = { isBad: false, kind: 'puppet', ...pick };
      }
      enterSpring.impulse(10);
    }
    nextAct();

    function spawnAudienceToss(isRose) {
      for (let k = 0; k < 4; k++) {
        audienceProps.push({
          x: ctx.w * (0.25 + k * 0.17),
          y: ctx.h * 0.85,
          vx: (0.5 - (0.25 + k * 0.17)) * 220 + (Math.random() - 0.5) * 90,
          vy: -420 - Math.random() * 140,
          rot: Math.random() * 6,
          vrot: (Math.random() - 0.5) * 14,
          emoji: isRose ? '🌹' : '🍅',
        });
      }
    }

    function decide(action) { // 'hook' | 'keep'
      if (done || !act) return;
      btnSprings[action === 'hook' ? 0 : 1].impulse(10);
      const correct = act.isBad ? 'hook' : 'keep';
      if (action === correct) {
        const snappy = sinceAct < 0.55;
        cleared++;
        streak++;
        spawnAudienceToss(action === 'keep');
        if (action === 'hook') {
          yankedAct = { ...act };
          yankT = YANK_DUR;
          ctx.sound.yank();
          ctx.sound.slideWhistle(true);
          ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.52, { count: 16, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.magenta], speed: 270, size: 11 });
        } else {
          ctx.sound.combo(cleared * 2 + (snappy ? 2 : 0));
          ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.52, { count: 16, shape: 'star', colors: [ctx.palette.mint, ctx.palette.yellow, '#FFFFFF'], speed: 270, size: 11 });
        }
        ctx.juice.hitstop(0.035);
        ctx.juice.popWord(
          streak >= 3 && snappy ? `CRITIC PRO ×${streak}!! 🌟` : action === 'hook' ? 'YOINK!! 🪝' : 'ENCORE!! 🌹',
          ctx.w * 0.5,
          ctx.h * 0.42,
          action === 'hook' ? ctx.palette.yellow : ctx.palette.mint,
          30
        );
        ctx.progress((cleared / p.goal) * 100);
        if (cleared >= p.goal) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.sound.crowdCheer();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.complete(true, streak >= p.goal ? 160 : 145);
        } else {
          nextAct();
        }
      } else {
        if (action === 'hook') {
          yankedAct = { ...act };
          yankT = YANK_DUR;
        }
        spawnAudienceToss(false);
        done = true;
        won = false;
        ctx.sound.crowdBoo();
        ctx.sound.bonk();
        ctx.juice.hitstop(0.06);
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord(act.isBad ? 'KEPT A DUD!! 🍅' : 'HOOKED A STAR!! 😱', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 32);
        ctx.complete(false, 0);
      }
    }

    function drawActGraphic(g, target, cx, cy, w, t, alpha = 1) {
      g.save();
      g.globalAlpha = alpha;
      const sz = Math.min(138, w * 0.32);
      if (target.isBad) {
        // Red/magenta stage boo glow behind bad acts
        g.fillStyle = 'rgba(255, 46, 136, 0.26)';
        g.beginPath();
        g.arc(cx, cy, sz * 0.62, 0, Math.PI * 2);
        g.fill();
        if (target.kind === 'puppet') {
          ctx.drawPuppet(g, target.castId, 'smug', cx, cy, sz, {
            sticker: true,
            armWave: t * 20,
            rot: Math.sin(t * 20) * 0.14,
          });
        } else {
          ctx.drawProp(g, target.propId, cx, cy, sz * 0.92, sz * 0.95, Math.sin(t * 22) * 0.18);
        }
        const tomOff = Math.min(82, w * 0.22);
        ctx.drawProp(g, 'tomato', cx - tomOff, cy - 18, 44, 44, t * 4.5);
        ctx.drawProp(g, 'tomato', cx + tomOff, cy - 18, 44, 44, -t * 4.5);
      } else {
        // Golden starlight halo behind talented acts
        g.fillStyle = 'rgba(255, 224, 51, 0.24)';
        g.beginPath();
        g.arc(cx, cy, sz * 0.64, 0, Math.PI * 2);
        g.fill();
        ctx.drawPuppet(g, target.castId, 'hyped', cx, cy, sz * 1.04, {
          sticker: true,
          armWave: t * 14,
          bob: -Math.abs(Math.sin(t * 8)) * 10,
        });
      }
      g.restore();
    }

    function drawBrassHook(g, hookX, hookY, w) {
      g.save();
      g.translate(hookX, hookY);
      // Long gleaming brass shaft extending off stage right
      const shaftLen = Math.max(240, w * 0.65);
      g.lineCap = 'round';
      g.lineJoin = 'round';

      // Bold ink outline for curved vaudeville cane/hook
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 22;
      g.beginPath();
      g.moveTo(shaftLen, 8);
      g.lineTo(24, 8);
      g.arc(-6, -24, 34, Math.PI * 0.48, Math.PI * 1.65, false);
      g.stroke();

      // Rich brass gold fill
      const brassGrad = g.createLinearGradient(-40, -60, 40, 20);
      brassGrad.addColorStop(0, '#FFF2A6');
      brassGrad.addColorStop(0.45, '#FFE033');
      brassGrad.addColorStop(1, '#C4830A');
      g.strokeStyle = brassGrad;
      g.lineWidth = 12;
      g.stroke();

      // Specular gleam highlight along top edge
      g.strokeStyle = '#FFFDF0';
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(shaftLen * 0.6, 4);
      g.lineTo(20, 4);
      g.arc(-6, -24, 30, Math.PI * 0.55, Math.PI * 1.45, false);
      g.stroke();

      // Polished brass tip knob
      g.fillStyle = '#FFE033';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(-20, -54, 8, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.restore();
    }

    return {
      _debugState: () => ({ act, yankedAct, yankT, cleared, goal: p.goal, done, won }),
      onPointerDown(x) { decide(x < ctx.w * 0.5 ? 'hook' : 'keep'); },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') decide('hook');
        if (code === 'ArrowRight' || code === 'KeyD') decide('keep');
      },
      update(dt) {
        sinceAct += dt;
        enterSpring.step(dt);
        btnSprings[0].step(dt);
        btnSprings[1].step(dt);
        for (let i = audienceProps.length - 1; i >= 0; i--) {
          const ap = audienceProps[i];
          ap.vy += 860 * dt;
          ap.x += ap.vx * dt;
          ap.y += ap.vy * dt;
          ap.rot += ap.vrot * dt;
          if (ap.y > (ctx.h || 600) + 60) audienceProps.splice(i, 1);
        }
        if (yankT > 0) {
          yankT = Math.max(0, yankT - dt);
          if (yankT <= 0) yankedAct = null;
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawTheaterBalcony(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'AMATEUR HOUR HIT!! 🌹' : done ? 'SHOW CANCELED!! 🍅' : `JUDGE ACTS: ${cleared} / ${p.goal}`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // Balcony Owl Cameo reacting from upper-left box!
        ctx.drawPuppet(g, 'owl', won ? 'shocked' : done ? 'hyped' : 'smug', Math.max(46, w * 0.12), h * 0.24, Math.min(72, w * 0.17), {
          sticker: true,
          armWave: t * 8,
        });

        const cx = w * 0.5;
        const cy = h * 0.54;

        // Current active act on stage (pops in cleanly while old yankedAct flies off right)
        if (act && !(done && !won && yankedAct)) {
          const sp = enterSpring.v;
          g.save();
          g.translate(cx, cy);
          g.scale(1 + (sp - 1) * 0.12, 1 - (sp - 1) * 0.1);
          drawActGraphic(g, act, 0, 0, w, t, 1);
          g.restore();
          ctx.scenes.drawComicPill(
            g,
            act.caption,
            cx,
            h * 0.29,
            act.isBad ? ctx.palette.magenta : ctx.palette.mint,
            act.isBad ? ctx.palette.cream : ctx.palette.ink,
            14,
            0
          );
        }

        // Cached yankedAct getting dragged off-stage right by the gleaming curved brass hook!
        if (yankT > 0 && yankedAct) {
          const progress = 1 - yankT / YANK_DUR;
          const yankX = cx + progress * (w * 0.62);
          drawActGraphic(g, yankedAct, yankX, cy - progress * 16, w, t, Math.max(0.25, 1 - progress * 0.5));
          drawBrassHook(g, yankX + 12, cy + 4, w);
        }

        // Flying audience roses & tomatoes arcing onto stage!
        for (const ap of audienceProps) {
          g.save();
          g.translate(ap.x, ap.y);
          g.rotate(ap.rot);
          ctx.scenes.drawCelText(g, ap.emoji, 0, 0, 24, ctx.palette.yellow);
          g.restore();
        }

        const pad = 14;
        const bh = 68;
        const bw = (w - pad * 3) / 2;
        const by = h - bh - 12;
        const buttons = [
          [pad, ctx.palette.magenta, '🪝 HOOK!', ctx.palette.cream, btnSprings[0].v],
          [pad * 2 + bw, ctx.palette.mint, '⭐ KEEP!', ctx.palette.ink, btnSprings[1].v],
        ];
        for (const [bx, col, txt, tc, sp] of buttons) {
          g.save();
          g.translate(bx + bw / 2, by + bh / 2);
          g.scale(1 + (sp - 1) * 0.1, 1 - (sp - 1) * 0.08);
          g.fillStyle = ctx.palette.ink;
          g.beginPath(); g.roundRect(-bw / 2 + 4, -bh / 2 + 4, bw, bh, 14); g.fill();
          g.fillStyle = col; g.strokeStyle = ctx.palette.ink; g.lineWidth = 4.5;
          g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, 14); g.fill(); g.stroke();
          ctx.scenes.drawCelText(g, txt, 0, 1, w < 440 ? 18 : 21, tc);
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
