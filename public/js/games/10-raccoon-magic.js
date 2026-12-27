import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 10: HAT TRICK! ("FIND BUNNY!")
 * Houdini the Raccoon lifts the real hat to reveal twitching bunny ears,
 * rapidly shuffles all 3 magician top hats, then lets you tap the winner!
 */
const scalingSpec = {
  id: 'raccoon-magic',
  control: 'track',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      revealSec: DS.lerpLvl(l, 0.95, 0.44),
      totalSwaps: DS.stepLvl(l, [3, 4, 5, 6, 7, 7, 8, 8, 9, 10]),
      swapDur: DS.lerpLvl(l, 0.40, 0.14),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.revealSec + p.totalSwaps * p.swapDur + 0.25;
  },
};

export const raccoonMagic = {
  id: 'raccoon-magic',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    function slotX(slot, w) {
      const span = Math.min(260, w * 0.68);
      return w * 0.5 + (slot - 1) * (span * 0.5);
    }

    const hats = [0, 1, 2].map((i) => ({
      id: i,
      slot: i,
      x: slotX(i, ctx.w),
      y: ctx.h * 0.68,
      hasBunny: i === (ctx.seed % 3),
      lift: 0,
    }));

    let phase = 'reveal'; // reveal | shuffle | pick | result
    let timer = pCfg.revealSec;
    const totalSwaps = pCfg.totalSwaps;
    let swapsLeft = totalSwaps;
    let activeSwap = null; // { a, b, slotA, slotB, t, dur }
    let lastSwapPair = '';
    const swapTrails = [];
    let pickedHat = null;
    let done = false;
    let won = false;

    function startNextSwap() {
      if (swapsLeft <= 0) {
        phase = 'pick';
        ctx.sound.pop(1.3);
        ctx.juice.popWord('PICK ONE!!', ctx.w * 0.5, ctx.h * 0.38, ctx.palette.yellow, 32);
        return;
      }
      swapsLeft--;
      const pairs = [
        [0, 1],
        [1, 2],
        [0, 2],
      ].filter(([a, b]) => hats[a].slot !== hats[b].slot && `${a}-${b}` !== lastSwapPair);
      const chosen = pairs[Math.floor(rng() * pairs.length)] || [0, 1];
      const [i, j] = chosen;
      lastSwapPair = `${i}-${j}`;
      activeSwap = {
        a: hats[i],
        b: hats[j],
        slotA: hats[i].slot,
        slotB: hats[j].slot,
        t: 0,
        dur: pCfg.swapDur,
      };
      ctx.sound.scratch();
    }

    function pickHat(hat) {
      if (phase !== 'pick' || done) return;
      pickedHat = hat;
      phase = 'result';
      done = true;
      hat.lift = 1;
      if (hat.hasBunny) {
        won = true;
        ctx.sound.airhorn();
        ctx.juice.mangaFlash(3, ctx.palette.yellow);
        ctx.juice.burst(hat.x, hat.y, {
          count: 24,
          shape: 'star',
          colors: [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan],
          speed: 320,
          size: 13,
        });
        ctx.juice.popWord('TA-DA!!', hat.x, hat.y - 54, ctx.palette.mint, 40);
        ctx.progress(100);
        ctx.complete(true, 140);
      } else {
        won = false;
        const real = hats.find((h) => h.hasBunny);
        if (real) real.lift = 1;
        ctx.sound.quack();
        ctx.sound.bonk();
        ctx.juice.punch(10, 8, 0.08, 14);
        ctx.juice.popWord('POOF!! EMPTY!', hat.x, hat.y - 50, ctx.palette.magenta, 30);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ phase, hats, done, won }),
      onPointerDown(x, y) {
        if (phase !== 'pick' || done) return;
        let best = null;
        let bestD = Math.max(76, Math.min(118, ctx.w * 0.27) * 0.68);
        for (const h of hats) {
          const d = Math.hypot(x - h.x, y - h.y);
          if (d < bestD) {
            bestD = d;
            best = h;
          }
        }
        if (best) pickHat(best);
      },
      onKeyDown(code) {
        if (phase !== 'pick' || done) return;
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2 };
        if (code in map) {
          const target = hats.find((h) => h.slot === map[code]);
          if (target) pickHat(target);
        }
      },
      update(dt, _t, w, h) {
        const baseY = h * 0.68;
        for (let i = swapTrails.length - 1; i >= 0; i--) {
          swapTrails[i].life -= dt * 3.8;
          if (swapTrails[i].life <= 0) swapTrails.splice(i, 1);
        }

        if (phase === 'reveal') {
          timer -= dt;
          const revP = Math.max(0, Math.min(1, (pCfg.revealSec - timer) / Math.max(0.05, pCfg.revealSec)));
          for (const hat of hats) {
            hat.x = slotX(hat.slot, w);
            hat.y = baseY;
            hat.lift = hat.hasBunny ? Math.sin(revP * Math.PI) : 0;
          }
          if (timer <= 0) {
            phase = 'shuffle';
            hats.forEach((ht) => (ht.lift = 0));
            startNextSwap();
          }
        } else if (phase === 'shuffle' && activeSwap) {
          activeSwap.t += dt;
          const p = Math.min(1, activeSwap.t / activeSwap.dur);
          const ease = p * p * (3 - 2 * p);
          const xA0 = slotX(activeSwap.slotA, w);
          const xB0 = slotX(activeSwap.slotB, w);
          activeSwap.a.x = xA0 + (xB0 - xA0) * ease;
          activeSwap.a.y = baseY - Math.sin(p * Math.PI) * 56;
          activeSwap.b.x = xB0 + (xA0 - xB0) * ease;
          activeSwap.b.y = baseY + Math.sin(p * Math.PI) * 44;

          swapTrails.push(
            { x: activeSwap.a.x, y: activeSwap.a.y + 8, color: ctx.palette.yellow, life: 1, r: 9 },
            { x: activeSwap.b.x, y: activeSwap.b.y + 8, color: ctx.palette.cyan, life: 1, r: 8 }
          );
          if (swapTrails.length > 48) swapTrails.splice(0, swapTrails.length - 48);

          for (const hat of hats) {
            if (hat !== activeSwap.a && hat !== activeSwap.b) {
              hat.x = slotX(hat.slot, w);
              hat.y = baseY;
            }
          }

          if (p >= 1) {
            activeSwap.a.slot = activeSwap.slotB;
            activeSwap.b.slot = activeSwap.slotA;
            activeSwap.a.x = slotX(activeSwap.a.slot, w);
            activeSwap.b.x = slotX(activeSwap.b.slot, w);
            activeSwap.a.y = baseY;
            activeSwap.b.y = baseY;
            activeSwap = null;
            ctx.progress(Math.min(70, (1 - swapsLeft / Math.max(1, totalSwaps)) * 70));
            startNextSwap();
          }
        } else {
          for (const hat of hats) {
            hat.x = slotX(hat.slot, w);
            hat.y = baseY;
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        // Keep hats cleanly anchored on pre-roll or resize when not mid-swap
        if (!activeSwap) {
          const baseY = h * 0.68;
          for (const hat of hats) {
            hat.x = slotX(hat.slot, w);
            hat.y = baseY;
          }
        }
        ctx.scenes.drawVarietyStudio(g, w, h, t, { fever: won });

        ctx.scenes.drawComicPill(
          g,
          phase === 'reveal'
            ? 'WATCH THE BUNNY!!'
            : phase === 'shuffle'
            ? 'KEEP YOUR EYES ON IT!!'
            : phase === 'pick'
            ? 'TAP THE WINNING HAT!!'
            : won
            ? 'MAGIC MASTER!!'
            : 'FOOLED BY HOUDINI!!',
          w * 0.5,
          30,
          phase === 'pick' ? ctx.palette.cyan : won ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        // Houdini the Raccoon magician center-back behind the velvet table!
        const rExpr = won ? 'shocked' : done ? 'smug' : phase === 'shuffle' ? 'hyped' : 'smug';
        ctx.drawPuppet(g, 'raccoon', rExpr, w * 0.5, h * 0.38, Math.min(165, w * 0.36), {
          armWave: phase === 'shuffle' ? t * 22 : t * 4,
          speech: phase === 'pick' ? 'WHICH HAT?!' : won ? 'HOW DID YOU?!' : '',
          speechSide: 'right',
        });

        // Crimson velvet magician table with bright gold trim rim contrast!
        const ty = h * 0.72;
        const tableGrad = g.createLinearGradient(0, ty, 0, h);
        tableGrad.addColorStop(0, '#9B1D4E');
        tableGrad.addColorStop(1, '#580D2B');
        g.fillStyle = tableGrad;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.fillRect(w * 0.06, ty, w * 0.88, h - ty);
        g.strokeRect(w * 0.06, ty, w * 0.88, h - ty);
        // Bright gold table top rim + glossy highlight
        g.fillStyle = ctx.palette.yellow;
        g.fillRect(w * 0.06, ty - 2, w * 0.88, 16);
        g.fillStyle = '#FFF7B2';
        g.fillRect(w * 0.08, ty, w * 0.84, 5);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.strokeRect(w * 0.06, ty - 2, w * 0.88, 16);
        // Soft stage glow pad behind dark hats so silhouettes pop cleanly
        g.save();
        g.fillStyle = 'rgba(255, 224, 51, 0.14)';
        g.beginPath();
        g.ellipse(w * 0.5, h * 0.68, Math.min(200, w * 0.44), 48, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Sparkle magic trails left behind shuffling hats!
        for (const tr of swapTrails) {
          g.save();
          g.globalAlpha = Math.max(0, tr.life * 0.85);
          g.translate(tr.x, tr.y);
          g.fillStyle = tr.color;
          const sr = tr.r * tr.life;
          g.beginPath();
          g.moveTo(0, -sr * 1.4);
          g.lineTo(sr * 0.42, -sr * 0.42);
          g.lineTo(sr * 1.4, 0);
          g.lineTo(sr * 0.42, sr * 0.42);
          g.lineTo(0, sr * 1.4);
          g.lineTo(-sr * 0.42, sr * 0.42);
          g.lineTo(-sr * 1.4, 0);
          g.lineTo(-sr * 0.42, -sr * 0.42);
          g.closePath();
          g.fill();
          g.restore();
        }

        // Draw all 3 illustrated magician top hats + twitching white bunny under winner!
        const hatSize = Math.min(118, w * 0.27);
        for (const hat of hats) {
          const liftPx = hat.lift * 66;
          // Bunny ears peeking underneath when lifted!
          if (hat.hasBunny && hat.lift > 0.08) {
            g.save();
            g.translate(hat.x, hat.y + 8);
            const twitch = Math.sin(t * 18) * 0.14;
            // Cute cel-shaded bunny head & long twitching ears
            g.fillStyle = '#FFFFFF';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4;
            g.beginPath();
            g.ellipse(-12, -32, 9, 24, -0.15 + twitch, 0, Math.PI * 2);
            g.ellipse(12, -32, 9, 24, 0.15 - twitch, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.fillStyle = '#FF99C8';
            g.beginPath();
            g.ellipse(-12, -32, 4, 15, -0.15 + twitch, 0, Math.PI * 2);
            g.ellipse(12, -32, 4, 15, 0.15 - twitch, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#FFFFFF';
            g.beginPath();
            g.arc(0, -4, 20, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.fillStyle = ctx.palette.ink;
            g.beginPath();
            g.arc(-7, -7, 3, 0, Math.PI * 2);
            g.arc(7, -7, 3, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#FF5D8F';
            g.beginPath();
            g.arc(0, -1, 4, 0, Math.PI * 2);
            g.fill();
            if (won) ctx.scenes.drawCelText(g, '✨🐰✨', 0, -58, 18, ctx.palette.yellow);
            g.restore();
          } else if (pickedHat === hat && !hat.hasBunny && hat.lift > 0.08) {
            // Comedic gag: picking an empty hat reveals a squeaky rubber ducky mocking you!
            ctx.drawProp(g, 'duck', hat.x, hat.y - 4, 58, 52, Math.sin(t * 16) * 0.22);
            ctx.scenes.drawCelText(g, 'QUACK!!', hat.x, hat.y - 42, 14, ctx.palette.yellow);
          }

          // Pulsing pick-glow ring during pick phase
          if (phase === 'pick') {
            g.save();
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = 3.5;
            g.beginPath();
            g.ellipse(hat.x, hat.y + hatSize * 0.34, hatSize * 0.45, 14, 0, 0, Math.PI * 2);
            g.stroke();
            g.restore();
          }

          ctx.drawProp(g, 'topHat', hat.x, hat.y - liftPx, hatSize, hatSize * 0.92, hat.lift * -0.18);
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
