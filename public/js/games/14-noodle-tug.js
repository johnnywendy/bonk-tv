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
    let tug = 0.5; // 0 = Mochi wins (left), 1 = Pidge wins (right)
    let nextSide = 'left';
    let done = false;
    let won = false;
    let slurpCount = 0;
    const mochiSpring = ctx.spring(1, 320, 12);
    const pidgeSpring = ctx.spring(1, 320, 12);

    function pull(side) {
      if (done) return;
      const bonus = side === nextSide ? pCfg.altBonus : pCfg.sameBonus;
      nextSide = side === 'left' ? 'right' : 'left';
      tug = Math.max(0, tug - bonus);
      slurpCount++;
      mochiSpring.impulse(7);
      pidgeSpring.impulse(-4);
      ctx.sound.combo(Math.min(10, slurpCount));
      ctx.juice.punch(-7, 0, 0.03, 5);
      ctx.juice.popWord(slurpCount % 2 === 0 ? 'SLURP!' : 'YOINK!', ctx.w * (0.28 + tug * 0.44), ctx.h * 0.45, ctx.palette.yellow, 26);
      ctx.progress(Math.round((1 - tug) * 100));

      if (tug <= 0.08) {
        done = true;
        won = true;
        ctx.sound.airhorn();
        ctx.juice.mangaFlash(3, ctx.palette.yellow);
        ctx.juice.popWord('RAMEN CHAMP!!', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.mint, 38);
        ctx.complete(true, 130);
      }
    }

    return {
      _debugState: () => ({ tug, nextSide, done, won }),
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
        const rivalPull = pCfg.rivalPull + (pCfg.surgeAmp > 0 ? Math.max(0, Math.sin(t * 5.5)) * pCfg.surgeAmp : 0);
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
        // Slightly calmer conveyor belt motion so the noodle knot reads cleanly
        ctx.scenes.drawSushiKitchen(g, w, h, t * 0.24);

        // Subtle contrast scrim across the conveyor track behind the noodle
        g.save();
        g.fillStyle = 'rgba(18, 16, 26, 0.26)';
        g.fillRect(0, h * 0.55, w, h * 0.26);
        g.restore();

        ctx.scenes.drawComicPill(
          g,
          won ? 'LEGENDARY SLURP!!' : done ? 'NOODLE STOLEN!!' : 'TAP L ⇄ R FAST!',
          w * 0.5,
          30,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          15
        );

        const leftX = w * 0.17;
        const rightX = w * 0.83;
        const midY = h * 0.54;
        const pSize = Math.min(144, w * 0.28);

        // Clear WIN (left) & LOSE (right) flag markers along the noodle span!
        const spanStart = leftX + 46;
        const spanLen = rightX - leftX - 92;
        const winX = spanStart + 0.08 * spanLen;
        const loseX = spanStart + 0.92 * spanLen;
        for (const [fx, label, fill, txtCol, dir] of [
          [winX, 'WIN', ctx.palette.mint, ctx.palette.ink, 1],
          [loseX, 'LOSE', ctx.palette.magenta, ctx.palette.cream, -1],
        ]) {
          g.save();
          // Dashed goal line across noodle
          g.strokeStyle = fill;
          g.lineWidth = 3.5;
          g.setLineDash([6, 5]);
          g.beginPath();
          g.moveTo(fx, midY - 34);
          g.lineTo(fx, midY + 46);
          g.stroke();
          g.setLineDash([]);
          // Flag pole + pennant badge above noodle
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

        // Capybara Mochi pulling hard on left!
        const ms = mochiSpring.v;
        ctx.drawPuppet(g, 'capybara', won ? 'hyped' : done ? 'shocked' : 'panic', leftX, midY, pSize, {
          rot: -0.14,
          sx: 1 + (ms - 1) * 0.14,
          sy: 1 - (ms - 1) * 0.1,
          armWave: t * 18,
          label: 'YOU!',
        });

        // Greedy Pigeon Pidge tugging on right!
        const ps = pidgeSpring.v;
        ctx.drawPuppet(g, 'pigeon', won ? 'shocked' : 'smug', rightX, midY, pSize, {
          flipX: true,
          rot: 0.14,
          sx: 1 + (ps - 1) * 0.1,
          sy: 1 - (ps - 1) * 0.08,
          armWave: t * 18,
          label: 'PIDGE',
        });

        // Giant 10-foot vibrating golden ramen noodle stretched between them!
        const knotX = spanStart + tug * spanLen;
        const vib = Math.sin(t * 42) * 5;
        g.save();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 18;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(leftX + 32, midY + 12);
        g.quadraticCurveTo(knotX, midY + 16 + vib, rightX - 32, midY + 12);
        g.stroke();
        g.strokeStyle = '#FFE066';
        g.lineWidth = 10;
        g.stroke();

        // Cute Pink-Swirl Narutomaki Fish-Cake Tug Marker in center!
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

        // Big tactile alternating LEFT / RIGHT mash pedals at bottom!
        const pad = 16;
        const bh = 66;
        const bw = (w - pad * 3) / 2;
        const by = h - bh - 12;

        const leftHot = nextSide === 'left';
        const rightHot = nextSide === 'right';
        for (const [bx, label, hot] of [
          [pad, '◀ SLURP L', leftHot],
          [pad * 2 + bw, 'SLURP R ▶', rightHot],
        ]) {
          g.save();
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(bx + 4, by + 4, bw, bh, 14);
          g.fill();
          g.fillStyle = hot ? ctx.palette.yellow : '#2E2052';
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
