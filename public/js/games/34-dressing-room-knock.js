import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 34: 5 SECONDS TO AIR! ("KNOCK BEAT!")
 * PERSPECTIVE: FIRST-PERSON POV (Backstage Dressing-Room Corridor!)
 * Eye-level hallway POV looking up at Mochi's towering star dressing-room door flanked
 * by receding paneled walls & warm sconces. Concentric golden beat-rings shrink directly
 * onto the Brass Star Plaque — tap to slam your foreground gloved fist on beat and wake Mochi!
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
      doorSpring.impulse(11);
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
        ctx.juice.ring(ctx.w * 0.5, ctx.h * 0.44, perfect ? ctx.palette.mint : ctx.palette.yellow, perfect ? 140 : 95);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.44, { count: perfect ? 16 : 9, shape: 'star', colors: [perfect ? ctx.palette.mint : ctx.palette.yellow, '#FFFFFF'], speed: 240, size: 11 });
        ctx.juice.popWord(
          hits >= p.knocks ? 'AWAKE!! ⏰' : perfect ? 'PERFECT!! ⚡' : 'KNOCK!!',
          ctx.w * 0.5,
          ctx.h * 0.36,
          perfect ? ctx.palette.mint : ctx.palette.yellow,
          perfect ? 34 : 28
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
          ctx.juice.popWord('OUCH!! 🤕', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.magenta, 34);
          ctx.complete(false, 0);
        } else {
          ctx.juice.popWord('OFF BEAT!', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.magenta, 26);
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
            ctx.juice.popWord('SLEPT IN!! 💤', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 34);
            ctx.complete(false, 0);
            return;
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const floorY = Math.round(h * 0.77);
        const doorW = Math.min(238, w * 0.62);
        const doorH = Math.min(358, h * 0.63);
        const doorX = w * 0.5;
        const doorTopY = floorY - doorH;
        const doorBotY = floorY;

        // 1. FIRST-PERSON BACKSTAGE CORRIDOR: Receding Walls + Ceiling + Warm Wall Sconces!
        g.save();
        // End-wall framing the dressing room door
        const endGrad = g.createLinearGradient(0, 0, 0, floorY);
        endGrad.addColorStop(0, '#221336');
        endGrad.addColorStop(1, '#3B2158');
        g.fillStyle = endGrad;
        g.fillRect(0, 0, w, floorY + 8);

        // Converging Left & Right Corridor Perspective Side Walls with Wainscoting & Brass Sconces!
        const wallEdgeL = doorX - doorW * 0.5 - 22;
        const wallEdgeR = doorX + doorW * 0.5 + 22;
        for (const [isLeft, ex] of [[true, wallEdgeL], [false, wallEdgeR]]) {
          g.fillStyle = '#2B1642';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          if (isLeft) {
            g.moveTo(0, 0); g.lineTo(ex, doorTopY - 26); g.lineTo(ex, floorY); g.lineTo(0, h * 0.92);
          } else {
            g.moveTo(w, 0); g.lineTo(ex, doorTopY - 26); g.lineTo(ex, floorY); g.lineTo(w, h * 0.92);
          }
          g.closePath();
          g.fill();
          g.stroke();

          // Perspective wooden chair-rail wainscoting trim along lower side walls!
          g.strokeStyle = 'rgba(255, 224, 120, 0.22)';
          g.lineWidth = 3;
          g.beginPath();
          if (isLeft) {
            g.moveTo(0, h * 0.65); g.lineTo(ex, floorY - 120);
          } else {
            g.moveTo(w, h * 0.65); g.lineTo(ex, floorY - 120);
          }
          g.stroke();

          // Warm glowing Art-Deco hallway brass wall sconce + downward spotlight cone!
          const scX = isLeft ? ex * 0.48 : ex + (w - ex) * 0.52;
          const scY = doorTopY + doorH * 0.34;
          const coneGrad = g.createLinearGradient(scX, scY, scX, scY + 120);
          coneGrad.addColorStop(0, 'rgba(255, 224, 120, 0.28)');
          coneGrad.addColorStop(1, 'rgba(255, 180, 60, 0)');
          g.fillStyle = coneGrad;
          g.beginPath();
          g.moveTo(scX - 8, scY + 6); g.lineTo(scX + 8, scY + 6);
          g.lineTo(scX + 26, scY + 118); g.lineTo(scX - 26, scY + 118);
          g.closePath();
          g.fill();

          const sGlow = g.createRadialGradient(scX, scY, 4, scX, scY, 44);
          sGlow.addColorStop(0, 'rgba(255, 224, 120, 0.6)');
          sGlow.addColorStop(1, 'rgba(255, 180, 60, 0)');
          g.fillStyle = sGlow;
          g.beginPath(); g.arc(scX, scY, 44, 0, Math.PI * 2); g.fill();
          // Brass bracket + frosted sconce globe
          g.fillStyle = '#B45309';
          g.fillRect(scX - 5, scY + 8, 10, 10);
          g.fillStyle = '#FEF08A';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.roundRect(scX - 8, scY - 12, 16, 22, 6);
          g.fill();
          g.stroke();
        }
        g.restore();

        // 2. 1-Point Perspective Backstage Carpet Floor + Spilling Golden Vanity Light Wedge!
        CINE.drawPerspectiveFloor(g, {
          x0: -20,
          x1: w + 20,
          topY: floorY,
          botY: h,
          topInset: Math.max(12, wallEdgeL),
          vx: w * 0.5,
          vy: doorTopY + doorH * 0.25,
          cols: 6,
          rows: 4,
          topColor: '#581C3E',
          botColor: '#360F28',
          seamColor: 'rgba(255, 224, 51, 0.14)',
          checkerColors: ['#581C3E', '#481533'],
        });

        // Golden light spilling out onto the hallway carpet as the door cracks open!
        if (peekAmt > 0.04) {
          g.save();
          const spillGrad = g.createLinearGradient(0, floorY, 0, h);
          spillGrad.addColorStop(0, `rgba(255, 232, 120, ${0.52 * peekAmt})`);
          spillGrad.addColorStop(1, 'rgba(255, 232, 120, 0)');
          g.fillStyle = spillGrad;
          g.beginPath();
          g.moveTo(doorX + doorW * 0.5 - doorW * peekAmt * 0.62, floorY);
          g.lineTo(doorX + doorW * 0.5, floorY);
          g.lineTo(w * 0.96, h);
          g.lineTo(w * 0.20, h);
          g.closePath();
          g.fill();
          g.restore();
        }

        // 3. Illuminated "ON AIR" Transom Box + Diegetic Knock Marquee Bulbs Above the Door!
        const transY = Math.max(10, doorTopY - 50);
        g.save();
        // Glowing red studio "ON AIR" warning halo behind transom
        const onAirGlow = g.createRadialGradient(doorX, transY + 18, 12, doorX, transY + 18, doorW * 0.6);
        onAirGlow.addColorStop(0, 'rgba(239, 68, 68, 0.26)');
        onAirGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
        g.fillStyle = onAirGlow;
        g.fillRect(doorX - doorW * 0.6, transY - 12, doorW * 1.2, 64);

        g.fillStyle = '#181126';
        g.strokeStyle = '#F59E0B';
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(doorX - doorW * 0.46, transY, doorW * 0.92, 36, 10);
        g.fill();
        g.stroke();

        // Row of physical marquee bulbs tracking each knock beat (mint = hit, yellow = pending)
        const bulbGap = Math.min(30, (doorW * 0.72) / Math.max(1, p.knocks));
        const bStart = doorX - ((p.knocks - 1) * bulbGap) * 0.5;
        for (let i = 0; i < p.knocks; i++) {
          const bx = bStart + i * bulbGap;
          const isHit = beatStates[i] === 'hit';
          const isHot = !done && beatStates[i] === 'pending' && Math.abs(elapsed - beatTimes[i]) <= p.windowSec;
          g.fillStyle = isHit ? ctx.palette.mint : isHot ? ctx.palette.yellow : '#33244E';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(bx, transY + 18, 9.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();

        // 4. Towering Eye-Level Dressing Room Star Door!
        const ds = doorSpring.v;
        const doorCy = doorTopY + doorH * 0.5;
        g.save();
        g.translate(doorX, doorCy);
        g.scale(1 + (ds - 1) * 0.08, 1 - (ds - 1) * 0.06);

        // Heavy molded mahogany door frame
        g.fillStyle = '#4A2411';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(-doorW / 2 - 12, -doorH / 2 - 12, doorW + 24, doorH + 14, [16, 16, 4, 4]);
        g.fill();
        g.stroke();

        // Warm glowing vanity-lit dressing room interior behind door!
        const roomGrad = g.createLinearGradient(0, -doorH / 2, 0, doorH / 2);
        roomGrad.addColorStop(0, '#FEF08A');
        roomGrad.addColorStop(1, '#F59E0B');
        g.fillStyle = won ? '#1E1B4B' : roomGrad;
        g.beginPath();
        g.roundRect(-doorW / 2, -doorH / 2, doorW, doorH, [10, 10, 2, 2]);
        g.fill();

        // Sleepy Mochi peeking out from the glowing room as knocks land!
        if (won) {
          ctx.drawPuppet(g, 'capybara', 'hyped', 0, 18, Math.min(156, doorW * 0.72), {
            armWave: t * 14,
            sticker: false,
          });
        } else if (hits > 0) {
          g.save();
          g.beginPath();
          g.roundRect(-doorW / 2, -doorH / 2, doorW, doorH, 10);
          g.clip();
          const peekX = doorW * 0.34 - peekAmt * (doorW * 0.28);
          ctx.drawPuppet(g, 'capybara', hits >= p.knocks - 1 ? 'shocked' : 'idle', peekX, 26, Math.min(138, doorW * 0.64), {
            rot: -0.14,
            sticker: false,
          });
          g.restore();
        }

        // Hinged Turquoise/Teal Glossy Dressing-Room Star Door Panel!
        const starLocalY = -doorH * 0.14;
        if (!won) {
          const swingScale = Math.max(0.24, 1 - peekAmt * 0.62);
          g.save();
          g.translate(-doorW / 2, 0);
          g.scale(swingScale, 1);

          const doorGrad = g.createLinearGradient(0, -doorH / 2, doorW, doorH / 2);
          doorGrad.addColorStop(0, '#0EA5E9');
          doorGrad.addColorStop(0.55, '#0284C7');
          doorGrad.addColorStop(1, '#0369A1');
          g.fillStyle = doorGrad;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.roundRect(0, -doorH / 2, doorW, doorH, [10, 10, 2, 2]);
          g.fill();
          g.stroke();

          // Molded upper & lower door recesses
          g.strokeStyle = '#0C4A6E';
          g.lineWidth = 3.5;
          g.fillStyle = 'rgba(12, 74, 110, 0.22)';
          g.beginPath();
          g.roundRect(18, -doorH / 2 + 20, doorW - 36, doorH * 0.45, 8);
          g.fill();
          g.stroke();
          g.beginPath();
          g.roundRect(18, doorH * 0.08, doorW - 36, doorH * 0.34, 8);
          g.fill();
          g.stroke();

          // Brass hinges & shiny brass doorknob
          g.fillStyle = ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          for (const hy of [-doorH * 0.32, doorH * 0.28]) {
            g.fillRect(-3, hy - 14, 10, 28);
            g.strokeRect(-3, hy - 14, 10, 28);
          }
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(doorW - 22, 18, 11, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          // Giant Beveled Brass Hollywood Star Plaque (THE DIEGETIC RHYTHM TARGET!)
          g.fillStyle = 'rgba(18, 16, 26, 0.35)';
          g.beginPath();
          g.arc(doorW * 0.5 + 4, starLocalY + 5, 45, 0, Math.PI * 2);
          g.fill();
          const brassGrad = g.createLinearGradient(doorW * 0.5 - 40, starLocalY - 40, doorW * 0.5 + 40, starLocalY + 40);
          brassGrad.addColorStop(0, '#FDE047');
          brassGrad.addColorStop(0.5, '#F59E0B');
          brassGrad.addColorStop(1, '#B45309');
          g.fillStyle = brassGrad;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(doorW * 0.5, starLocalY, 44, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.strokeStyle = 'rgba(255, 255, 255, 0.45)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(doorW * 0.5, starLocalY, 37, -Math.PI * 0.85, -Math.PI * 0.15);
          g.stroke();
          ctx.scenes.drawCelText(g, '★', doorW * 0.5, starLocalY + 3, 54, '#FEF08A');

          // Brass "MOCHI" Nameplate beneath star
          g.fillStyle = '#1E1433';
          g.strokeStyle = ctx.palette.yellow;
          g.lineWidth = 3;
          g.beginPath();
          g.roundRect(doorW * 0.22, doorH * 0.16, doorW * 0.56, 30, 8);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, 'MOCHI', doorW * 0.5, doorH * 0.16 + 16, 16, ctx.palette.cream);

          g.restore();

          if (hits === 0) {
            ctx.scenes.drawCelText(g, 'Zzz…', doorW * 0.32, -doorH * 0.38 + Math.sin(t * 5) * 6, 18, ctx.palette.cyan);
          }
        }
        g.restore(); // end door spring transform

        // 5. DIEGETIC CONTRACTING BEAT RINGS CENTERED RIGHT ON THE BRASS STAR PLAQUE! (Kills detached rhythm bar!)
        const starScreenX = doorX - doorW * 0.5 + (doorW * 0.5) * Math.max(0.24, 1 - peekAmt * 0.62);
        const starScreenY = doorCy + starLocalY;
        const targetR = 44;

        if (!done) {
          let anyHot = false;
          for (let i = 0; i < beatTimes.length; i++) {
            if (beatStates[i] !== 'pending') continue;
            const dtBeat = beatTimes[i] - elapsed;
            if (dtBeat > p.beatSpacing * 1.15 || dtBeat < -p.windowSec) continue;
            const hot = Math.abs(dtBeat) <= p.windowSec;
            if (hot) anyHot = true;
            const ringR = Math.max(targetR * 0.72, targetR + Math.max(0, dtBeat) * 145);
            g.save();
            g.strokeStyle = hot ? ctx.palette.mint : ctx.palette.yellow;
            g.lineWidth = hot ? 9 : 6;
            g.globalAlpha = hot ? 1 : Math.max(0.25, 1 - dtBeat / (p.beatSpacing * 1.15));
            g.beginPath();
            g.arc(starScreenX, starScreenY, ringR, 0, Math.PI * 2);
            g.stroke();
            g.restore();
          }

          // Pulsing mint ring halo right around the brass star during the active knock window!
          if (anyHot) {
            g.save();
            g.strokeStyle = '#FFFFFF';
            g.lineWidth = 4;
            g.beginPath();
            g.arc(starScreenX, starScreenY, targetR + 6 + Math.sin(t * 36) * 3, 0, Math.PI * 2);
            g.stroke();
            g.restore();
          }
        }

        // 6. EXTREME FOREGROUND POV: YOUR Oversized Gloved Stagehand Fist Slamming Forward!
        if (!won) {
          const slam = Math.max(0, Math.min(1, (doorSpring.v - 1) * 2.1));
          const stung = lockoutT > 0 || (done && !won);
          const fx = w * 0.74 - slam * (w * 0.22) + (stung ? Math.sin(t * 48) * 8 : 0);
          const fy = h - 56 - slam * (h * 0.30) + Math.sin(t * 6) * 4;
          const fScale = 1.42 - slam * 0.34; // dramatic POV foreshortening as fist lunges forward!

          CINE.drawPOVGlove(g, fx, fy, {
            scale: fScale,
            rot: -0.34 - slam * 0.14,
            pose: 'grab',
            gloveColor: stung ? '#FF4D6D' : '#FFFDF7',
            cuffColor: stung ? '#EF4444' : '#FFE033',
            sleeveColor: '#1E293B',
          });

          // Comic radial impact lines when fist hits the star door!
          if (slam > 0.2) {
            g.save();
            g.translate(starScreenX, starScreenY);
            g.strokeStyle = stung ? '#FF2E88' : '#FFE033';
            g.lineWidth = 5;
            g.lineCap = 'round';
            for (let k = 0; k < 6; k++) {
              const a = (k / 6) * Math.PI * 2 + 0.3;
              g.beginPath();
              g.moveTo(Math.cos(a) * 50, Math.sin(a) * 50);
              g.lineTo(Math.cos(a) * 76, Math.sin(a) * 76);
              g.stroke();
            }
            g.restore();
          }
        }

        // Strike red lamps pinned cleanly to right doorpost if off-beat strike occurs
        if (strikes > 0 && !won) {
          CINE.drawDangerVignette(g, w, h, lockoutT > 0 ? 0.65 : 0.25);
        }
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
