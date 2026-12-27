import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 14: NOODLE TUG-O-WAR! ("SLURP WAR!")
 * Capybara Mochi vs Greedy Pigeon Pidge over one legendary 10-foot golden ramen noodle!
 * Mash LEFT & RIGHT alternating buttons to slurp the narutomaki knot home!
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

    function pull(side) {
      if (done) return;
      // Pulling while Pidge is red Wing-Lock Bracing snaps the noodle back!
      if (braceState === 'brace') {
        braceStrikes += 1;
        tug = Math.min(0.90, tug + 0.14);
        pidgeSpring.impulse(8);
        mochiSpring.impulse(-6);
        ctx.sound.bonk();
        ctx.juice.punch(12, 0, 0.05, 10);
        ctx.juice.popWord(braceStrikes >= 2 ? 'NOODLE SNAP!!' : 'HOLD IT!! RED!!', ctx.w * 0.5, ctx.h * 0.42, ctx.palette.magenta, 30);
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
        ctx.h * 0.45,
        counterBoostT > 0 ? ctx.palette.cyan : ctx.palette.yellow,
        26
      );
      ctx.progress(Math.round((1 - tug) * 100));

      if (tug <= 0.08) {
        done = true;
        won = true;
        ctx.sound.airhorn();
        ctx.juice.mangaFlash(3, ctx.palette.yellow);
        ctx.juice.popWord('VACUUM SLURP!! 🍜', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.mint, 38);
        ctx.complete(true, 130);
      }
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
        if (done) return;
        if (counterBoostT > 0) counterBoostT = Math.max(0, counterBoostT - dt);

        // Pidge Wing-Lock Brace rhythm cycle (telegraphed warn -> brief red brace -> counter-slurp window!)
        braceTimer -= dt;
        if (braceTimer <= 0) {
          if (braceState === 'open') {
            braceState = 'warn';
            braceTimer = 0.48;
            ctx.sound.pop(0.7);
          } else if (braceState === 'warn') {
            // LVL 7+ occasionally fakes out the brace!
            if (ctx.difficulty >= 7 && rng() < 0.25) {
              braceState = 'open';
              braceTimer = 1.1;
              ctx.juice.popWord('FAKE BRACE!!', ctx.w * 0.72, ctx.h * 0.36, ctx.palette.cyan, 22);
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
            ctx.juice.popWord('PULL NOW!! ⚡', ctx.w * 0.5, ctx.h * 0.38, ctx.palette.mint, 24);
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
          ctx.juice.popWord('PIDGE STOLE IT!', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 32);
          ctx.complete(false, 0);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawSushiKitchen(g, w, h, t * 0.24);

        g.save();
        g.fillStyle = braceState === 'brace' ? 'rgba(239, 68, 68, 0.28)' : 'rgba(18, 16, 26, 0.26)';
        g.fillRect(0, h * 0.55, w, h * 0.26);
        g.restore();

        ctx.scenes.drawComicPill(
          g,
          won
            ? 'LEGENDARY VACUUM SLURP!!'
            : done
            ? 'NOODLE SNAPPED!!'
            : braceState === 'brace'
            ? '🛑 STOP!! PIDGE BRACING!!'
            : braceState === 'warn'
            ? '⚠️ PIDGE PUFFING UP…'
            : counterBoostT > 0
            ? '⚡ COUNTER-SLURP L ⇄ R!!'
            : 'TAP L ⇄ R FAST!',
          w * 0.5,
          30,
          won
            ? ctx.palette.mint
            : done || braceState === 'brace'
            ? ctx.palette.magenta
            : counterBoostT > 0
            ? ctx.palette.cyan
            : ctx.palette.yellow,
          done && !won || braceState === 'brace' ? ctx.palette.cream : ctx.palette.ink,
          15
        );

        const leftX = w * 0.17;
        const rightX = w * 0.83;
        const midY = h * 0.54;
        const pSize = Math.min(144, w * 0.28);

        const spanStart = leftX + 46;
        const spanLen = rightX - leftX - 92;
        const winX = spanStart + 0.08 * spanLen;
        const loseX = spanStart + 0.92 * spanLen;
        for (const [fx, label, fill, txtCol, dir] of [
          [winX, 'WIN', ctx.palette.mint, ctx.palette.ink, 1],
          [loseX, 'LOSE', ctx.palette.magenta, ctx.palette.cream, -1],
        ]) {
          g.save();
          g.strokeStyle = fill;
          g.lineWidth = 3.5;
          g.setLineDash([6, 5]);
          g.beginPath();
          g.moveTo(fx, midY - 34);
          g.lineTo(fx, midY + 46);
          g.stroke();
          g.setLineDash([]);
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(fx, midY - 58);
          g.lineTo(fx, midY - 12);
          g.stroke();
          g.fillStyle = fill;
          g.beginPath();
          g.roundRect(dir > 0 ? fx - 2 : fx - 44, midY - 62, 46, 22, 6);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, label, dir > 0 ? fx + 21 : fx - 21, midY - 50, 12, txtCol);
          g.restore();
        }

        const ms = mochiSpring.v;
        ctx.drawPuppet(g, 'capybara', won ? 'hyped' : done ? 'shocked' : 'panic', leftX, midY, pSize, {
          rot: -0.14,
          sx: 1 + (ms - 1) * 0.14,
          sy: 1 - (ms - 1) * 0.1,
          armWave: t * 18,
          label: 'YOU!',
        });

        // Glowing crimson shield aura behind Pidge when Wing-Lock Bracing!
        if (braceState === 'brace' || braceState === 'warn') {
          g.save();
          g.strokeStyle = braceState === 'brace' ? '#EF4444' : ctx.palette.yellow;
          g.lineWidth = braceState === 'brace' ? 7 : 4;
          g.beginPath();
          g.arc(rightX, midY, pSize * 0.56 + Math.sin(t * 28) * 5, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }

        const ps = pidgeSpring.v;
        ctx.drawPuppet(g, 'pigeon', won ? 'shocked' : braceState === 'brace' ? 'angry' : 'smug', rightX, midY, pSize, {
          flipX: true,
          rot: braceState === 'brace' ? 0.24 : 0.14,
          sx: (braceState === 'brace' ? 1.15 : 1) + (ps - 1) * 0.1,
          sy: 1 - (ps - 1) * 0.08,
          armWave: t * 18,
          label: braceState === 'brace' ? '🛑 BRACE!' : 'PIDGE',
        });

        const knotX = spanStart + tug * spanLen;
        const vib = Math.sin(t * (braceState === 'brace' ? 72 : 42)) * (braceState === 'brace' ? 9 : 5);
        g.save();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 18;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(leftX + 32, midY + 12);
        g.quadraticCurveTo(knotX, midY + 16 + vib, rightX - 32, midY + 12);
        g.stroke();
        g.strokeStyle = braceState === 'brace' ? '#FF4D6D' : '#FFE066';
        g.lineWidth = 10;
        g.stroke();

        g.translate(knotX, midY + 14 + vib * 0.5);
        g.rotate(tug * 10);
        g.fillStyle = '#FFFFFF';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(0, 0, 22, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = ctx.palette.magenta;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(0, 0, 12, 0, Math.PI * 1.6);
        g.arc(0, 0, 6, 0, Math.PI * 1.4);
        g.stroke();
        g.restore();

        const pad = 16;
        const bh = 66;
        const bw = (w - pad * 3) / 2;
        const by = h - bh - 12;

        const leftHot = nextSide === 'left' && braceState !== 'brace';
        const rightHot = nextSide === 'right' && braceState !== 'brace';
        for (const [bx, label, hot] of [
          [pad, braceState === 'brace' ? '🛑 HOLD!!' : '◀ SLURP L', leftHot],
          [pad * 2 + bw, braceState === 'brace' ? '🛑 HOLD!!' : 'SLURP R ▶', rightHot],
        ]) {
          g.save();
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(bx + 4, by + 4, bw, bh, 14);
          g.fill();
          g.fillStyle = braceState === 'brace' ? '#991B1B' : hot ? (counterBoostT > 0 ? ctx.palette.cyan : ctx.palette.yellow) : '#2E2052';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(bx, by, bw, bh, 14);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, label, bx + bw / 2, by + bh / 2 + 1, 20, hot ? ctx.palette.ink : ctx.palette.cream);
          g.restore();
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
