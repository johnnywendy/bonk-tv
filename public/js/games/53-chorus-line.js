import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 53: KICKLINE SYNC! ("KICK ON BEAT!")
 * 4 Broadway animal dancers kick down the line!
 * Tap right when the golden spotlight sweeps onto YOUR star (slot #4) and flashes mint green!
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
    // Dedupe player's cast star from background NPC dancers!
    const myCast = ctx.myCastId || 'shiba';
    const npcPool = ['cockatoo', 'hippo', 'alpaca', 'frog', 'shiba', 'bear'].filter((id) => id !== myCast);
    const dancers = [npcPool[0], npcPool[1], npcPool[2], myCast];
    const mySlot = 3;

    let sweepPos = 0; // 0..3.5 continuous
    let sweepDir = 1;
    let lastTickSlot = 0;
    let kicks = 0;
    let kickAnim = 0;
    let kickedThisPass = false;
    let lockoutT = 0; // 0.35s trip lockout on early/late spam
    let reverseCueT = 0;
    let done = false;
    let won = false;

    function isMyTurn() {
      return Math.abs(sweepPos - mySlot) <= p.windowFrac;
    }

    function slotX(slot, w) {
      return w * (0.16 + slot * 0.226);
    }

    function doKick() {
      if (done || lockoutT > 0) return;
      kickAnim = 1;
      if (isMyTurn() && !kickedThisPass) {
        kickedThisPass = true;
        kicks++;
        ctx.sound.combo(kicks * 2);
        ctx.sound.slap();
        ctx.juice.hitstop(0.035);
        const mx = slotX(mySlot, ctx.w);
        ctx.juice.burst(mx, ctx.h * 0.56, { count: 16, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.mint], speed: 260, size: 12 });
        ctx.juice.popWord('HIGH KICK!! 💃', mx - 12, ctx.h * 0.36, ctx.palette.yellow, 28);
        ctx.progress((kicks / p.kicksNeeded) * 100);
        if (kicks >= p.kicksNeeded) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(3, ctx.palette.yellow);
          ctx.complete(true, 145);
        }
      } else {
        // 0.35s trip lockout prevents mindless spamming!
        lockoutT = 0.35;
        ctx.sound.bonk();
        ctx.juice.punch(7, 5, 0.04, 9);
        ctx.juice.popWord('TRIPPED!!', slotX(mySlot, ctx.w) - 16, ctx.h * 0.42, ctx.palette.magenta, 28);
      }
    }

    return {
      _debugState: () => ({ sweepPos, mySlot, isMyTurn: isMyTurn() && lockoutT <= 0, kickedThisPass, lockoutT, kicks, kicksNeeded: p.kicksNeeded, done, won }),
      onPointerDown() { doKick(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') doKick(); },
      update(dt) {
        if (kickAnim > 0) kickAnim = Math.max(0, kickAnim - dt * 4);
        if (lockoutT > 0) lockoutT = Math.max(0, lockoutT - dt);
        if (reverseCueT > 0) reverseCueT = Math.max(0, reverseCueT - dt);
        if (done) return;

        sweepPos += (sweepDir * dt) / p.beatSec;

        // Play subtle rhythmic beat tick on every slot crossing!
        const curSlot = Math.max(0, Math.min(3, Math.floor(sweepPos + 0.5)));
        if (curSlot !== lastTickSlot) {
          lastTickSlot = curSlot;
          ctx.sound.tick();
        }

        if (p.reverseSweep) {
          if (sweepPos >= 3.32) {
            sweepPos = 3.32;
            sweepDir = -1;
            reverseCueT = 0.3;
          }
          if (sweepPos <= 1.2) {
            sweepPos = 1.2;
            sweepDir = 1;
            kickedThisPass = false;
            reverseCueT = 0.3;
          }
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

        // Spotlight turns mint #2EE89E ONLY when isMyTurn() is actually true!
        const hot = !done && isMyTurn() && !kickedThisPass && lockoutT <= 0;
        ctx.scenes.drawComicPill(
          g,
          won
            ? 'BROADWAY HIT!!'
            : lockoutT > 0
              ? 'TRIPPED! CATCH THE NEXT BEAT!'
              : hot
                ? '⚡ KICK NOW!! ⚡'
                : `TAP ON GREEN SPOTLIGHT! (${kicks}/${p.kicksNeeded})`,
          w * 0.5,
          28,
          lockoutT > 0 ? ctx.palette.magenta : won || hot ? ctx.palette.mint : ctx.palette.yellow,
          lockoutT > 0 ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // Continuous sweeping spotlight beam across dancers!
        const clampedSweep = Math.max(-0.1, Math.min(3.35, sweepPos));
        const spotX = slotX(clampedSweep, w);
        const beamW = Math.min(68, w * 0.16);
        g.save();
        g.fillStyle = hot ? 'rgba(46, 232, 158, 0.34)' : 'rgba(255, 224, 51, 0.22)';
        g.beginPath();
        g.moveTo(spotX - 18, 0);
        g.lineTo(spotX + 18, 0);
        g.lineTo(spotX + beamW, h * 0.84);
        g.lineTo(spotX - beamW, h * 0.84);
        g.closePath();
        g.fill();

        // Glowing spotlight floor ellipse
        g.fillStyle = hot ? 'rgba(46, 232, 158, 0.42)' : 'rgba(255, 224, 51, 0.28)';
        g.strokeStyle = hot ? '#2EE89E' : 'rgba(255, 224, 51, 0.65)';
        g.lineWidth = hot ? 4 : 2;
        g.beginPath();
        g.ellipse(spotX, h * 0.78, beamW * 0.72, 16, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // 4-Beat Overhead Rhythm Cadence Pips (1-2-3-KICK!)
        for (let i = 0; i < 4; i++) {
          const px = slotX(i, w);
          const py = h * 0.24;
          const active = Math.abs(sweepPos - i) < 0.45;
          g.save();
          g.fillStyle = i === mySlot ? (active ? ctx.palette.mint : ctx.palette.yellow) : active ? ctx.palette.yellow : 'rgba(18, 12, 32, 0.72)';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(px, py, active ? 16 : 12, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, i === mySlot ? '★' : String(i + 1), px, py + 1, active ? 15 : 12, active || i === mySlot ? ctx.palette.ink : ctx.palette.cream);
          g.restore();
        }

        // Bouncing giant "▼ YOU!" pointer over your dancer!
        const myX = slotX(mySlot, w);
        if (!done) {
          ctx.scenes.drawComicPill(g, '▼ YOU!', myX, h * 0.34 + Math.sin(t * 10) * 5, hot ? ctx.palette.mint : ctx.palette.yellow, ctx.palette.ink, 12);
        }

        // Target floor marker ring under YOUR star (slot 4)
        g.save();
        g.strokeStyle = hot ? '#2EE89E' : lockoutT > 0 ? ctx.palette.magenta : 'rgba(255, 224, 51, 0.55)';
        g.lineWidth = hot ? 5 : 3;
        g.setLineDash(hot ? [] : [6, 6]);
        g.beginPath();
        g.ellipse(myX, h * 0.78, Math.min(48, w * 0.115), 14, 0, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        g.restore();

        // 4 Broadway Dancers with hilarious cartoon kicking legs & shiny red tap-shoes!
        const dancerSize = Math.min(108, w * 0.22);
        for (let i = 0; i < 4; i++) {
          const dx = slotX(i, w);
          const dy = h * 0.59;
          const isMe = i === mySlot;
          const prox = Math.max(0, 1 - Math.abs(sweepPos - i) / 0.55);
          const kickPower = isMe ? kickAnim : prox;
          const lift = isMe ? kickAnim * 30 : prox * 20;
          const expr = isMe
            ? (won ? 'hyped' : lockoutT > 0 ? 'shocked' : hot ? 'hyped' : 'idle')
            : (prox > 0.4 ? 'happy' : 'idle');

          // Standing leg + high-kicking Broadway leg with red tap shoe & golden swoosh!
          const hipY = dy - lift + dancerSize * 0.36;
          const legLen = dancerSize * 0.48;
          const kickAng = -0.15 - kickPower * (isMe ? 1.55 : 1.25);
          g.save();
          g.lineCap = 'round';
          // Standing leg
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 10;
          g.beginPath(); g.moveTo(dx - 7, hipY); g.lineTo(dx - 10, hipY + legLen); g.stroke();
          g.strokeStyle = '#FFF6E5';
          g.lineWidth = 5;
          g.stroke();
          // Kicking leg!
          const footX = dx + 6 + Math.cos(kickAng + Math.PI * 0.5) * legLen;
          const footY = hipY + Math.sin(kickAng + Math.PI * 0.5) * legLen;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 10;
          g.beginPath(); g.moveTo(dx + 6, hipY); g.lineTo(footX, footY); g.stroke();
          g.strokeStyle = '#FFF6E5';
          g.lineWidth = 5;
          g.stroke();
          // Shiny red Broadway tap-shoes!
          for (const [sx, sy] of [[dx - 10, hipY + legLen], [footX, footY]]) {
            g.fillStyle = '#FF2E88';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3;
            g.beginPath();
            g.ellipse(sx + 5, sy, 10, 6, 0, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
          // Golden kick-arc motion swoosh when kicking high!
          if (kickPower > 0.35) {
            g.strokeStyle = isMe ? '#2EE89E' : '#FFE033';
            g.lineWidth = 3.5;
            g.beginPath();
            g.arc(dx + 6, hipY, legLen * 0.92, 0.25, 1.35, false);
            g.stroke();
          }
          g.restore();

          ctx.drawPuppet(g, dancers[i], expr, dx, dy - lift, dancerSize, {
            sticker: true,
            rot: isMe ? (lockoutT > 0 ? Math.sin(t * 50) * 0.22 : -kickAnim * 0.22) : -prox * 0.14,
            armWave: t * 10 + i,
            label: isMe ? 'YOU ★' : '',
          });
        }

        if (p.reverseSweep && reverseCueT > 0 && !done) {
          ctx.scenes.drawComicPill(g, sweepDir < 0 ? '⬅ REVERSE SWEEP!' : '➡ SWEEP BACK!', w * 0.5, h * 0.89, ctx.palette.cyan, ctx.palette.ink, 12, 0);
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
