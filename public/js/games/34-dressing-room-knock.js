import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 34: 5 SECONDS TO AIR! ("KNOCK BEAT!")
 * Bang the dressing room door on the glowing beat markers to wake sleepy Mochi
 * and shove him onto live TV before the countdown hits zero!
 */
const scalingSpec = {
  id: 'dressing-room-knock',
  control: 'rhythm-knock',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      knocks: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      beatSpacing: DS.lerpLvl(l, 0.72, 0.34),
      windowSec: DS.lerpLvl(l, 0.30, 0.14),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.45 + (p.knocks - 1) * p.beatSpacing;
  },
};

export const dressingRoomKnock = {
  id: 'dressing-room-knock',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const beatTimes = Array.from({ length: p.knocks }, (_, i) => 0.52 + i * p.beatSpacing);
    const beatStates = beatTimes.map(() => 'pending'); // pending | hit | miss
    let hits = 0;
    let elapsed = 0;
    let done = false;
    let won = false;
    const doorSpring = ctx.spring(1, 340, 11);

    function knock() {
      if (done) return;
      doorSpring.impulse(10);
      // Find closest pending beat within window
      let bestIdx = -1;
      let bestErr = p.windowSec;
      for (let i = 0; i < beatTimes.length; i++) {
        if (beatStates[i] !== 'pending') continue;
        const err = Math.abs(elapsed - beatTimes[i]);
        if (err <= bestErr) {
          bestErr = err;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0) {
        beatStates[bestIdx] = 'hit';
        hits++;
        ctx.sound.slap();
        ctx.sound.combo(hits * 2);
        ctx.juice.hitstop(0.03);
        ctx.juice.punch(0, 8, 0.06, 9);
        ctx.juice.popWord(hits >= p.knocks ? 'WAKE UP!!' : 'KNOCK!!', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.yellow, 32);
        ctx.progress((hits / p.knocks) * 100);
        if (hits >= p.knocks) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.complete(true, 145);
        }
      } else {
        ctx.sound.bonk();
        ctx.juice.popWord('OFF BEAT!', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 24);
      }
    }

    return {
      _debugState: () => ({ elapsed, beatTimes, beatStates, windowSec: p.windowSec, hits, knocks: p.knocks, done, won }),
      onPointerDown() { knock(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') knock(); },
      update(dt) {
        doorSpring.step(dt);
        if (done) return;
        elapsed += dt;
        for (let i = 0; i < beatTimes.length; i++) {
          if (beatStates[i] === 'pending' && elapsed > beatTimes[i] + p.windowSec) {
            beatStates[i] = 'miss';
            done = true;
            won = false;
            ctx.sound.fail();
            ctx.juice.popWord('SLEPT IN!! 💤', ctx.w * 0.5, ctx.h * 0.5, ctx.palette.magenta, 34);
            ctx.complete(false, 0);
            return;
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawBackstageHall(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'MOCHI IS ON STAGE!!' : done ? 'MISSED CUE!!' : `KNOCK ON BEAT: ${hits} / ${p.knocks}`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // Star Dressing Room Door center stage!
        const ds = doorSpring.v;
        const dw = Math.min(200, w * 0.44);
        const dh = Math.min(240, h * 0.54);
        const dx = w * 0.5;
        const dy = h * 0.47;
        g.save();
        g.translate(dx, dy);
        g.scale(1 + (ds - 1) * 0.1, 1 - (ds - 1) * 0.08);
        g.fillStyle = won ? '#1B142E' : '#7C4DFF';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(-dw / 2, -dh / 2, dw, dh, 14);
        g.fill();
        g.stroke();

        if (won) {
          ctx.drawPuppet(g, 'capybara', 'hyped', 0, 10, 128, { armWave: t * 14, speech: 'I’M AWAKE!!' });
        } else {
          // Gold Dressing Room Star Plaque
          ctx.scenes.drawCelText(g, '★', 0, -dh * 0.2, 54, ctx.palette.yellow);
          ctx.scenes.drawCelText(g, 'MOCHI', 0, 26, 20, ctx.palette.cream);
          ctx.scenes.drawCelText(g, 'Zzz...', 44, -dh * 0.34 + Math.sin(t * 5) * 6, 18, ctx.palette.cyan);
        }
        g.restore();

        // Scrolling Rhythm Beat Bar at bottom!
        const barW = Math.min(340, w - 40);
        const barX = (w - barW) / 2;
        const barY = h * 0.84;
        const strikeX = barX + barW * 0.25;
        g.save();
        g.fillStyle = ctx.palette.plum950;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(barX, barY - 22, barW, 44, 14);
        g.fill();
        g.stroke();

        // Strike zone circle
        g.strokeStyle = ctx.palette.mint;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(strikeX, barY, 18, 0, Math.PI * 2);
        g.stroke();

        const pxPerSec = (barW * 0.7) / 1.4;
        for (let i = 0; i < beatTimes.length; i++) {
          if (beatStates[i] === 'hit') continue;
          const bx = strikeX + (beatTimes[i] - elapsed) * pxPerSec;
          if (bx < barX - 10 || bx > barX + barW + 10) continue;
          const hot = Math.abs(elapsed - beatTimes[i]) <= p.windowSec;
          g.fillStyle = hot ? ctx.palette.mint : ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(bx, barY, hot ? 16 : 13, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(hits >= p.knocks, 0);
        }
      },
      destroy() {},
    };
  },
};
