import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 52: BOOMERANG FISH! ("FLING & CATCH!")
 * Lew Zealand Tribute! Tap to fling glowing studio trout outward —
 * they loop right back like boomerangs! Tap again right as each trout enters your catch ring!
 */
const scalingSpec = {
  id: 'boomerang-fish',
  control: 'boomerang-catch',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [2, 2, 2, 3, 3, 3, 3, 4, 4, 4]),
      flightSec: DS.lerpLvl(l, 1.32, 0.58),
      catchWindowFrac: DS.lerpLvl(l, 0.24, 0.115),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.goal * p.flightSec * 0.92;
  },
};

export const boomerangFish = {
  id: 'boomerang-fish',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    let caught = 0;
    let state = 'ready'; // ready | flying
    let flightP = 0; // 0 -> 1.18 boomerang loop (1.0 = dead center of catch ring!)
    let lockoutT = 0; // 0.32s whiff lockout so spamming fails
    let done = false;
    let won = false;
    const netSpring = ctx.spring(1, 320, 12);

    function getRing(w, h) {
      const homeX = Math.max(66, w * 0.22);
      const homeY = h * 0.64;
      const ringX = homeX + Math.min(46, w * 0.11);
      const ringY = homeY - 18;
      const ringR = Math.min(52, Math.max(38, w * 0.11));
      return { homeX, homeY, ringX, ringY, ringR };
    }

    function getLoopFlip() {
      // At LVL 7-10 twist, alternate high/low boomerang swoop on odd throws!
      return p.twist >= 1 && caught % 2 === 1 ? -1 : 1;
    }

    function getFishPos(fp, w, h) {
      const { ringX, ringY } = getRing(w, h);
      const reachX = Math.min(w - ringX - 42, w * 0.54);
      const ampY = h * 0.20 * getLoopFlip();
      if (fp <= 1.0) {
        // sin(fp*PI)^2 decelerates naturally into the catch ring at fp = 1.0 (0px desync!)
        const s = Math.sin(fp * Math.PI);
        const arcX = ringX + (s * s) * reachX;
        const arcY = ringY - Math.sin(fp * Math.PI * 2) * ampY * (1 - 0.35 * fp);
        return { x: arcX, y: arcY };
      }
      // Overshoot past the catch ring leftwards when fp > 1.0
      const over = fp - 1.0;
      return {
        x: ringX - over * reachX * 1.15,
        y: ringY + over * ampY * 0.65,
      };
    }

    function isInCatchWindow() {
      if (state !== 'flying' || flightP < 0.64) return false;
      const { ringX, ringY, ringR } = getRing(ctx.w, ctx.h);
      const fish = getFishPos(flightP, ctx.w, ctx.h);
      const dist = Math.hypot(fish.x - ringX, fish.y - ringY);
      const catchR = ringR * (1.02 + p.catchWindowFrac * 1.45);
      return dist <= catchR;
    }

    function action() {
      if (done || lockoutT > 0) return;
      if (state === 'ready') {
        state = 'flying';
        flightP = 0;
        ctx.sound.dash();
        const { ringX, ringY } = getRing(ctx.w, ctx.h);
        ctx.juice.popWord('FLING!! 🐟', ringX + 24, ringY - 34, ctx.palette.cyan, 26);
      } else if (state === 'flying') {
        netSpring.impulse(10);
        const { ringX, ringY } = getRing(ctx.w, ctx.h);
        if (isInCatchWindow()) {
          caught++;
          state = 'ready';
          flightP = 0;
          ctx.sound.splash();
          ctx.sound.catMeow();
          ctx.sound.combo(caught * 2);
          ctx.juice.hitstop(0.035);
          ctx.juice.burst(ringX, ringY, { count: 14, shape: 'star', colors: [ctx.palette.cyan, ctx.palette.yellow], speed: 240, size: 11 });
          ctx.juice.popWord('BOOMERANG!! 🐟', ringX + 22, ringY - 46, ctx.palette.mint, 28);
          ctx.progress((caught / p.goal) * 100);
          if (caught >= p.goal) {
            done = true;
            won = true;
            ctx.sound.trumpetFanfare();
            ctx.juice.mangaFlash(3, ctx.palette.cyan);
            ctx.complete(true, 145);
          }
        } else {
          // 0.32s whiff lockout closes button-spamming exploit!
          lockoutT = 0.32;
          ctx.sound.bonk();
          ctx.juice.punch(6, 5, 0.04, 8);
          ctx.juice.popWord(flightP > 1.0 ? 'TOO LATE!' : 'WHIFF! WAIT!', ringX + 24, ringY - 42, ctx.palette.magenta, 24);
        }
      }
    }

    return {
      _debugState: () => ({ state, flightP, lockoutT, inCatchWindow: isInCatchWindow() && lockoutT <= 0, caught, goal: p.goal, done, won }),
      onPointerDown() { action(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') action(); },
      update(dt) {
        netSpring.step(dt);
        if (lockoutT > 0) lockoutT = Math.max(0, lockoutT - dt);
        if (done) return;
        if (state === 'flying') {
          const speedBoost = p.twist >= 2 && flightP > 0.5 ? 1.08 : 1.0;
          flightP += (dt * speedBoost) / p.flightSec;
          if (flightP > 1.18) {
            state = 'ready';
            flightP = 0;
            ctx.sound.bonk();
            const { ringX, ringY } = getRing(ctx.w, ctx.h);
            ctx.juice.popWord('MISSED FISH!', ringX, ringY - 30, ctx.palette.magenta, 26);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawTheaterBalcony(g, w, h, t);

        const inCatch = isInCatchWindow() && lockoutT <= 0;
        ctx.scenes.drawComicPill(
          g,
          won
            ? 'FISH ACT ENCORE!!'
            : lockoutT > 0
              ? 'NET WHIFFED! HOLD ON!'
              : state === 'ready'
                ? `TAP TO FLING TROUT (${caught}/${p.goal})`
                : inCatch
                  ? '⚡ CATCH IT NOW!! ⚡'
                  : 'WAIT FOR BOOMERANG RETURN!',
          w * 0.5,
          28,
          lockoutT > 0 ? ctx.palette.magenta : won || inCatch ? ctx.palette.mint : ctx.palette.yellow,
          lockoutT > 0 ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const { homeX, homeY, ringX, ringY, ringR } = getRing(w, h);

        // Dashed boomerang flight arc preview so players read the exact return path!
        g.save();
        g.strokeStyle = inCatch ? 'rgba(46, 232, 158, 0.55)' : 'rgba(29, 233, 233, 0.34)';
        g.lineWidth = 3.5;
        g.setLineDash([9, 9]);
        g.lineDashOffset = -t * 50;
        g.beginPath();
        for (let i = 0; i <= 36; i++) {
          const pt = getFishPos(i / 36, w, h);
          if (i === 0) g.moveTo(pt.x, pt.y);
          else g.lineTo(pt.x, pt.y);
        }
        g.stroke();
        g.setLineDash([]);
        g.restore();

        // Croak the Frog with white die-cut sticker outline!
        const sp = netSpring.v;
        ctx.drawPuppet(g, 'frog', won ? 'hyped' : lockoutT > 0 ? 'shocked' : inCatch ? 'happy' : 'smug', homeX - 10, homeY + 18, Math.min(120, w * 0.28), {
          sticker: true,
          sx: 1 + (sp - 1) * 0.12,
          armWave: state === 'flying' ? t * 14 : 0,
        });

        // Cel-shaded Frog Catch Net + Glowing Return Catch Ring!
        g.save();
        g.translate(ringX, ringY);
        g.scale(1 + (sp - 1) * 0.14, 1 - (sp - 1) * 0.12);

        // Net handle back toward Croak
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 10;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-ringR * 0.72, ringR * 0.52);
        g.lineTo(-ringR * 1.35, ringR * 1.15);
        g.stroke();
        g.strokeStyle = '#C98A4B';
        g.lineWidth = 5;
        g.stroke();

        // Translucent mesh bag behind hoop
        g.fillStyle = inCatch ? 'rgba(46, 232, 158, 0.25)' : lockoutT > 0 ? 'rgba(255, 46, 136, 0.28)' : 'rgba(255, 246, 229, 0.12)';
        g.beginPath();
        g.arc(0, 0, ringR, 0, Math.PI * 2);
        g.fill();

        // Criss-cross catch net lines clipped inside hoop
        g.save();
        g.beginPath();
        g.arc(0, 0, ringR - 2, 0, Math.PI * 2);
        g.clip();
        g.strokeStyle = 'rgba(255, 246, 229, 0.28)';
        g.lineWidth = 1.5;
        for (let k = -ringR; k <= ringR; k += 14) {
          g.beginPath();
          g.moveTo(k, -ringR); g.lineTo(k + 16, ringR);
          g.moveTo(k + 16, -ringR); g.lineTo(k, ringR);
          g.stroke();
        }
        g.restore();

        // Outer glowing catch ring pulse
        if (inCatch) {
          g.strokeStyle = ctx.palette.mint;
          g.lineWidth = 5;
          g.globalAlpha = 0.65;
          g.beginPath();
          g.arc(0, 0, ringR + 10 + Math.sin(t * 24) * 5, 0, Math.PI * 2);
          g.stroke();
          g.globalAlpha = 1;
        }

        // Main net hoop rim
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 9;
        g.beginPath();
        g.arc(0, 0, ringR, 0, Math.PI * 2);
        g.stroke();

        g.strokeStyle = lockoutT > 0 ? ctx.palette.magenta : inCatch ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = inCatch ? 5.5 : 4;
        g.setLineDash(inCatch ? [] : [10, 7]);
        g.beginPath();
        g.arc(0, 0, ringR, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);

        if (lockoutT > 0) {
          ctx.scenes.drawCelText(g, '✖', 0, 2, 26, ctx.palette.magenta);
        }
        g.restore();

        // Boomerang Trout arcing across the theater!
        const troutW = Math.min(104, w * 0.24);
        const troutH = troutW * 0.61;
        if (state === 'flying') {
          const fish = getFishPos(flightP, w, h);
          ctx.drawProp(g, 'trout', fish.x, fish.y, troutW, troutH, flightP * Math.PI * 6);
        } else if (!won) {
          ctx.drawProp(g, 'trout', ringX + 6, ringY, troutW * 0.88, troutH * 0.88, -0.2);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(caught >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
