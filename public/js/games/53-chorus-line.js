import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 53: KICKLINE SYNC! ("KICK ON BEAT!")
 * 4 Broadway animal dancers kick down the line!
 * Tap right when the golden spotlight sweeps onto YOUR star (slot #4 or highlighted slot) to nail the kick!
 */
const scalingSpec = {
  id: 'chorus-line',
  control: 'kickline-sync',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      kicksNeeded: DS.stepLvl(l, [2, 2, 2, 2, 3, 3, 3, 3, 3, 3]),
      beatSec: DS.lerpLvl(l, 0.36, 0.16),
      windowFrac: DS.lerpLvl(l, 0.42, 0.24),
      reverseSweep: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.kicksNeeded * p.beatSec * 3.0;
  },
};

export const chorusLine = {
  id: 'chorus-line',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const dancers = ['cockatoo', 'hippo', 'alpaca', ctx.myCastId || 'shiba'];
    const mySlot = 3;
    let sweepPos = 0; // 0..3.99 continuous
    let sweepDir = 1;
    let kicks = 0;
    let kickAnim = 0;
    let kickedThisPass = false;
    let done = false;
    let won = false;

    function isMyTurn() {
      return Math.abs(sweepPos - mySlot) <= p.windowFrac;
    }

    function doKick() {
      if (done) return;
      kickAnim = 1;
      if (isMyTurn() && !kickedThisPass) {
        kickedThisPass = true;
        kicks++;
        ctx.sound.combo(kicks * 2);
        ctx.sound.slap();
        ctx.juice.hitstop(0.035);
        ctx.juice.burst(ctx.w * 0.82, ctx.h * 0.56, { count: 16, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.mint], speed: 260, size: 12 });
        ctx.juice.popWord('HIGH KICK!! 💃', ctx.w * 0.8, ctx.h * 0.36, ctx.palette.yellow, 28);
        ctx.progress((kicks / p.kicksNeeded) * 100);
        if (kicks >= p.kicksNeeded) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(3, ctx.palette.yellow);
          ctx.complete(true, 145);
        }
      } else {
        ctx.sound.bonk();
        ctx.juice.popWord('TRIPPED!!', ctx.w * 0.8, ctx.h * 0.44, ctx.palette.magenta, 28);
      }
    }

    return {
      _debugState: () => ({ sweepPos, mySlot, isMyTurn: isMyTurn(), kickedThisPass, kicks, kicksNeeded: p.kicksNeeded, done, won }),
      onPointerDown() { doKick(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') doKick(); },
      update(dt) {
        if (kickAnim > 0) kickAnim = Math.max(0, kickAnim - dt * 4);
        if (done) return;
        sweepPos += (sweepDir * dt) / p.beatSec;
        if (p.reverseSweep) {
          if (sweepPos >= 3.30) { sweepPos = 3.30; sweepDir = -1; }
          if (sweepPos <= 1.25) { sweepPos = 1.25; sweepDir = 1; kickedThisPass = false; }
          if (sweepPos < 2.2) kickedThisPass = false;
        } else if (sweepPos >= 3.5) {
          sweepPos = 0.2;
          kickedThisPass = false;
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawTheaterBalcony(g, w, h, t);

        const hot = !done && isMyTurn() && !kickedThisPass;
        ctx.scenes.drawComicPill(
          g,
          won ? 'BROADWAY HIT!!' : hot ? '⚡ KICK NOW!! ⚡' : `TAP ON YOUR SPOTLIGHT! (${kicks}/${p.kicksNeeded})`,
          w * 0.5,
          28,
          won || hot ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        const activeSlot = Math.max(0, Math.min(3, Math.round(sweepPos)));
        for (let i = 0; i < 4; i++) {
          const dx = w * (0.16 + i * 0.226);
          const dy = h * 0.62;
          const lit = i === activeSlot;
          const isMe = i === mySlot;
          if (lit) {
            g.save();
            g.fillStyle = isMe ? 'rgba(46, 232, 158, 0.28)' : 'rgba(255, 224, 51, 0.22)';
            g.beginPath();
            g.moveTo(dx - 16, 0); g.lineTo(dx + 16, 0);
            g.lineTo(dx + 68, h * 0.85); g.lineTo(dx - 68, h * 0.85);
            g.closePath();
            g.fill();
            g.restore();
          }
          const lift = isMe ? kickAnim * 36 : lit ? 24 : 0;
          ctx.drawPuppet(g, dancers[i], isMe && won ? 'hyped' : lit ? 'happy' : 'idle', dx, dy - lift, Math.min(118, w * 0.23), {
            rot: isMe ? -kickAnim * 0.24 : lit ? -0.14 : 0,
            armWave: t * 10 + i,
            label: isMe ? 'YOU ★' : '',
          });
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(kicks >= p.kicksNeeded, 0);
        }
      },
      destroy() {},
    };
  },
};
