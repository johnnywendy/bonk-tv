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
    return 0.90 + (p.knocks - 1) * p.beatSpacing;
  },
};

export const dressingRoomKnock = {
  id: 'dressing-room-knock',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const firstBeat = 0.90;
    const beatTimes = Array.from({ length: p.knocks }, (_, i) => firstBeat + i * p.beatSpacing);
    const beatStates = beatTimes.map(() => 'pending'); // pending | hit | miss
    const pulseTimes = [
      Math.max(0.18, firstBeat - p.beatSpacing),
      ...beatTimes,
    ];
    let nextPulseIdx = 0;
    let hits = 0;
    let strikes = 0;
    let lockoutT = 0;
    let elapsed = 0;
    let done = false;
    let won = false;
    let peekAmt = 0;
    const doorSpring = ctx.spring(1, 340, 11);

    function knock() {
      if (done || lockoutT > 0) return;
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
        const perfect = bestErr <= p.windowSec * 0.42;
        beatStates[bestIdx] = 'hit';
        hits++;
        ctx.sound.slap();
        ctx.sound.combo(hits * 2 + (perfect ? 2 : 0));
        ctx.juice.hitstop(perfect ? 0.045 : 0.03);
        ctx.juice.punch(0, perfect ? 10 : 8, 0.06, 9);
        ctx.juice.ring(ctx.w * 0.5, ctx.h * 0.47, perfect ? ctx.palette.mint : ctx.palette.yellow, perfect ? 135 : 95);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.47, { count: perfect ? 16 : 9, shape: 'star', colors: [perfect ? ctx.palette.mint : ctx.palette.yellow, '#FFFFFF'], speed: 240, size: 11 });
        ctx.juice.popWord(
          hits >= p.knocks ? 'WAKE UP!! ⏰' : perfect ? 'PERFECT KNOCK!! ⚡' : 'KNOCK!!',
          ctx.w * 0.5,
          ctx.h * 0.44,
          perfect ? ctx.palette.mint : ctx.palette.yellow,
          perfect ? 34 : 30
        );
        ctx.progress((hits / p.knocks) * 100);
        if (hits >= p.knocks) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.complete(true, perfect ? 165 : 145);
        }
      } else {
        strikes++;
        lockoutT = 0.24;
        ctx.sound.bonk();
        ctx.juice.punch(8, 5, 0.06, 10);
        if (strikes >= 2) {
          done = true;
          won = false;
          ctx.sound.fail();
          ctx.juice.mangaFlash(2, ctx.palette.magenta);
          ctx.juice.popWord('STUNG HAND!! 🤕', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 32);
          ctx.complete(false, 0);
        } else {
          ctx.juice.popWord('OFF BEAT! (1/2)', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 25);
        }
      }
    }

    return {
      _debugState: () => ({ elapsed, beatTimes, beatStates, windowSec: p.windowSec, hits, strikes, lockoutT, knocks: p.knocks, done, won }),
      onPointerDown() { knock(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') knock(); },
      update(dt) {
        doorSpring.step(dt);
        if (lockoutT > 0) lockoutT = Math.max(0, lockoutT - dt);
        const targetPeek = won ? 1 : Math.min(0.75, (hits / p.knocks) * 0.72);
        peekAmt += (targetPeek - peekAmt) * Math.min(1, dt * 10);
        if (done) return;
        elapsed += dt;

        // Woodblock tempo pulse tick so player feels the beat!
        while (nextPulseIdx < pulseTimes.length && elapsed >= pulseTimes[nextPulseIdx]) {
          ctx.sound.tick(nextPulseIdx === 0);
          nextPulseIdx++;
        }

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
          won ? 'MOCHI IS ON STAGE!!' : done ? 'MISSED CUE!!' : lockoutT > 0 ? '🤕 HAND STUNG!! WAIT!' : `KNOCK ON BEAT: ${hits} / ${p.knocks}`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done || lockoutT > 0 ? ctx.palette.magenta : ctx.palette.yellow,
          (done && !won) || lockoutT > 0 ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // Cel-shaded Studio Dressing-Room Star Door center stage!
        const ds = doorSpring.v;
        const dw = Math.min(204, w * 0.46);
        const dh = Math.min(238, h * 0.52);
        const dx = w * 0.5;
        const dy = h * 0.47;
        g.save();
        g.translate(dx, dy);
        g.scale(1 + (ds - 1) * 0.1, 1 - (ds - 1) * 0.08);

        // Outer wooden casing frame + drop shadow
        g.fillStyle = ctx.palette.ink;
        g.beginPath();
        g.roundRect(-dw / 2 - 8, -dh / 2 - 8, dw + 22, dh + 20, 16);
        g.fill();

        g.fillStyle = '#3B1F4A';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(-dw / 2 - 10, -dh / 2 - 10, dw + 20, dh + 16, 14);
        g.fill();
        g.stroke();

        // Warm lit interior behind door (revealed as door swings ajar!)
        const roomGrad = g.createLinearGradient(0, -dh / 2, 0, dh / 2);
        roomGrad.addColorStop(0, '#FFF1B8');
        roomGrad.addColorStop(1, '#F59E0B');
        g.fillStyle = won ? '#22183B' : roomGrad;
        g.beginPath();
        g.roundRect(-dw / 2, -dh / 2, dw, dh, 10);
        g.fill();

        // Mochi peeking out from the doorway as knocks land!
        if (won) {
          ctx.drawPuppet(g, 'capybara', 'hyped', 0, 14, Math.min(132, dw * 0.68), {
            armWave: t * 14,
            speech: 'I’M AWAKE!!',
            sticker: true,
          });
        } else if (hits > 0) {
          g.save();
          g.beginPath();
          g.roundRect(-dw / 2, -dh / 2, dw, dh, 10);
          g.clip();
          const peekX = dw * 0.34 - peekAmt * (dw * 0.26);
          ctx.drawPuppet(g, 'capybara', hits >= p.knocks - 1 ? 'shocked' : 'idle', peekX, 16, Math.min(116, dw * 0.58), {
            rot: -0.14,
            sticker: true,
          });
          g.restore();
        }

        // Swinging Studio Star Door Panel (hinged on left, cracks open with hits!)
        if (!won) {
          const swingScale = Math.max(0.28, 1 - peekAmt * 0.58);
          g.save();
          g.translate(-dw / 2, 0);
          g.scale(swingScale, 1);

          // Main lacquered studio plum-teal door body
          const doorGrad = g.createLinearGradient(0, -dh / 2, dw, dh / 2);
          doorGrad.addColorStop(0, '#8B5CF6');
          doorGrad.addColorStop(0.55, '#6D28D9');
          doorGrad.addColorStop(1, '#4C1D95');
          g.fillStyle = doorGrad;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.roundRect(0, -dh / 2, dw, dh, 10);
          g.fill();
          g.stroke();

          // Glossy cel highlight strip
          g.fillStyle = 'rgba(255, 255, 255, 0.16)';
          g.beginPath();
          g.roundRect(10, -dh / 2 + 10, 18, dh - 20, 6);
          g.fill();

          // Recessed molded door panels (top & bottom)
          g.strokeStyle = '#2E1065';
          g.lineWidth = 3.5;
          g.fillStyle = 'rgba(20, 10, 42, 0.22)';
          g.beginPath();
          g.roundRect(18, -dh / 2 + 16, dw - 36, dh * 0.44, 8);
          g.fill();
          g.stroke();
          g.beginPath();
          g.roundRect(18, dh * 0.08, dw - 36, dh * 0.34, 8);
          g.fill();
          g.stroke();

          // Brass hinges on left edge
          g.fillStyle = ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          for (const hy of [-dh * 0.3, dh * 0.3]) {
            g.fillRect(-3, hy - 12, 10, 24);
            g.strokeRect(-3, hy - 12, 10, 24);
          }

          // Brass doorknob on right edge
          g.fillStyle = ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(dw - 22, 12, 10, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.fillStyle = '#FFF7C2';
          g.beginPath();
          g.arc(dw - 25, 9, 3, 0, Math.PI * 2);
          g.fill();

          // Gold Dressing Room Star Plaque + Nameplate
          ctx.scenes.drawCelText(g, '★', dw * 0.5, -dh * 0.2, 52, ctx.palette.yellow);
          g.fillStyle = '#1E1433';
          g.strokeStyle = ctx.palette.yellow;
          g.lineWidth = 3;
          g.beginPath();
          g.roundRect(dw * 0.2, dh * 0.16, dw * 0.6, 30, 8);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, 'MOCHI', dw * 0.5, dh * 0.16 + 16, 17, ctx.palette.cream);

          g.restore();

          if (hits === 0) {
            ctx.scenes.drawCelText(g, 'Zzz...', dw * 0.32, -dh * 0.38 + Math.sin(t * 5) * 6, 18, ctx.palette.cyan);
          }
        }
        g.restore();

        // Off-beat Strike Indicators (2-strike limit)
        if (!done) {
          for (let s = 0; s < 2; s++) {
            const sx = w * 0.5 + (s === 0 ? -24 : 24);
            const sy = h * 0.74;
            g.save();
            g.fillStyle = s < strikes ? ctx.palette.magenta : 'rgba(18, 12, 30, 0.7)';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3;
            g.beginPath();
            g.arc(sx, sy, 11, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            if (s < strikes) ctx.scenes.drawCelText(g, '✕', sx, sy + 1, 13, ctx.palette.cream);
            g.restore();
          }
        }

        // Chunky White-Gloved Stagehand Knocking Fist! Slams onto the star door on tap & throbs red when stung!
        if (!won) {
          const slam = Math.max(0, Math.min(1, (doorSpring.v - 1) * 2.2));
          const stung = lockoutT > 0 || (done && !won);
          const fx = dx + dw * 0.44 - slam * 34 + (stung ? Math.sin(t * 48) * 6 : 0);
          const fy = dy + dh * 0.08 - slam * 18 + Math.sin(t * 6) * 5;
          g.save();
          g.translate(fx, fy);
          g.rotate(-0.32 - slam * 0.25);
          // Glove cuff
          g.fillStyle = '#334155';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(10, 12, 30, 22, 6);
          g.fill();
          g.stroke();
          // Cartoon gloved fist body (throbs crimson on stung hand!)
          g.fillStyle = stung ? '#FF4D6D' : '#FFFDF5';
          g.beginPath();
          g.roundRect(-24, -22, 46, 40, 14);
          g.fill();
          g.stroke();
          // Knuckle ridges
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.8;
          for (const kx of [-12, -2, 8]) {
            g.beginPath();
            g.moveTo(kx, -22);
            g.lineTo(kx, -6);
            g.stroke();
          }
          // Comic impact burst lines when slamming the door!
          if (slam > 0.22) {
            g.strokeStyle = stung ? '#FF2E88' : '#FFE033';
            g.lineWidth = 3.5;
            for (const ang of [-2.4, -2.9, 2.7]) {
              g.beginPath();
              g.moveTo(-26 + Math.cos(ang) * 8, Math.sin(ang) * 8);
              g.lineTo(-26 + Math.cos(ang) * 24, Math.sin(ang) * 24);
              g.stroke();
            }
          }
          g.restore();
        }

        // Scrolling Rhythm Beat Bar at bottom with ‹ ‹ ‹ scroll chevrons & fist target!
        const barW = Math.min(340, w - 40);
        const barX = (w - barW) / 2;
        const barY = h * 0.85;
        const strikeX = barX + barW * 0.25;
        g.save();
        g.fillStyle = ctx.palette.plum950;
        g.strokeStyle = lockoutT > 0 ? ctx.palette.magenta : ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(barX, barY - 22, barW, 44, 14);
        g.fill();
        g.stroke();

        // Subtle leftward scrolling chevrons showing beat direction
        g.fillStyle = 'rgba(255, 246, 229, 0.22)';
        for (let c = 0; c < 4; c++) {
          const cx = barX + barW * (0.45 + c * 0.14);
          ctx.scenes.drawCelText(g, '‹', cx, barY + 1, 18, 'rgba(255, 246, 229, 0.35)');
        }

        // Strike zone circle with tempo pulse + mini fist target icon
        const pulseR = 19 + Math.abs(Math.sin((elapsed / p.beatSpacing) * Math.PI)) * 3;
        g.strokeStyle = lockoutT > 0 ? ctx.palette.magenta : ctx.palette.mint;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(strikeX, barY, pulseR, 0, Math.PI * 2);
        g.stroke();
        ctx.scenes.drawCelText(g, '✊', strikeX, barY + 1, 15, ctx.palette.cream);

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
          ctx.scenes.drawCelText(g, '♪', bx, barY + 1, 13, ctx.palette.ink);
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
